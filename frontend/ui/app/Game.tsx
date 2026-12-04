'use client';

import { useEffect, useRef, useState } from 'react';
import type {
  QuestionFeedback,
  WorldMapClickEvent,
  WorldMapDisplay,
  WorldMapRefHandle,
} from '@meridiani/components';
import {
  CardsModal,
  ChoicePanel,
  CountryGuessPanel,
  FloatingPanel,
  GameButton,
  GameplayInstructions,
  LoadingSpinner,
  Overlay,
  PlayerScore,
  QuestionPanel,
  ResultSummary,
  WorldMap,
} from '@meridiani/components';
import type {
  ResultSummaryContent,
} from '@meridiani/components';
import { EMPTY_MAP_GEO_DATA } from '@/api/apiGeoService';
import {
  createGameSession,
  finishGameSession,
  getReviewCount,
  getReviewQuestions,
} from '@/api/apiSessionService';
import {
  checkCountryGuess,
  createCountryGuessGame,
  finishCountryGuessGame,
  pauseCountryGuessGame,
  resumeCountryGuessGame,
  skipCountry,
} from '@/service/countryGuessService';
import { getMapGeoData } from '@/service/geoService';
import { checkQuestionAnswer, getQuestionsForTopic, getTopics } from '@/service/questionsService';
import type { CurriculumTheme, CurriculumTopic, QuestionCategory } from '@/api/types';
import { formatCoordinates, formatPlaceName, formatTime, gameText } from './gameText';
import {
  COUNTRY_GUESS_MODE,
  DAILY_MODE,
  EXAM_DURATION_MS,
  REVIEW_MODE,
  topicGameMode,
  type StudyStyle,
  type GameMode,
  type GamePhase,
  type QuestionResult,
  useGame,
} from './useGame';
import QuestionMedia from './QuestionMedia';
import TopicPicker from './TopicPicker';
import { useAuth } from './useAuth';
import AccountControls from './AccountControls';
import AuthDialog from './AuthDialog';
import Dashboard from './Dashboard';
import AchievementsDialog from './AchievementsDialog';
import { getAchievements, getDailyChallenge, type Achievements } from '@/api/apiAchievementsService';
import PointsAward from './PointsAward';
import styles from './page.module.css';

import { LngLat as MapLngLat, Marker, setWorkerUrl } from 'maplibre-gl';
setWorkerUrl('maplibre-gl-worker.mjs');

const RESULT_SUMMARY_CONTENT: ResultSummaryContent = {
  ...gameText.results,
  correctAnswerLabel: (answer) => gameText.results.correctAnswerLabel(String(answer)),
};
const COUNTRY_GUESS_SUMMARY_CONTENT: ResultSummaryContent = {
  ...RESULT_SUMMARY_CONTENT,
  ...gameText.countryGuess.results,
};

const maxPointsPerQuestion = 1000;
const pointsPerCountryHit = 1;
const STOPWATCH_INTERVAL_MS = 100;
const DEFAULT_DISPLAY: WorldMapDisplay = { country: true };

const errorMessage = (error: unknown) => (error instanceof Error ? error.message : gameText.errors.unknown);

function Game() {
  const [game, dispatch] = useGame();
  const auth = useAuth();
  const currentPlayer = auth.user?.username ?? gameText.playerName;
  const mapRef = useRef<WorldMapRefHandle>(null);
  const gameStateRef = useRef(game.phase);
  const selectedMarker = useRef<Marker | null>(null);
  const checkingAnswer = useRef(false);
  const modeRequestId = useRef(0);
  // Igra prijavljenega uporabnika na strežniku; brez prijave ostane null in igra deluje kot prej
  const sessionIdRef = useRef<string | null>(null);
  const answerRequestId = useRef(0);
  const [geojson, setGeojson] = useState(EMPTY_MAP_GEO_DATA);
  const [mapDataVersion, setMapDataVersion] = useState(0);
  const [isMapLoaded, setIsMapLoaded] = useState(false);
  // Igra se lahko začne šele, ko so na zemljevidu obrisi držav, sicer odgovorov ne bi bilo mogoče označiti
  const isMapReady = isMapLoaded && geojson.features.length > 0;
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isProgressOpen, setIsProgressOpen] = useState(false);
  const [isAchievementsOpen, setIsAchievementsOpen] = useState(false);
  const [achievements, setAchievements] = useState<Achievements | null>(null);
  const [mapError, setMapError] = useState<string | null>(null);
  const [themes, setThemes] = useState<CurriculumTheme[] | null>(null);
  const [topicsError, setTopicsError] = useState<string | null>(null);
  // Sklop, za katerega igralec izbira kategorijo (drugi korak izbire)
  const [selectedTopic, setSelectedTopic] = useState<CurriculumTopic | null>(null);
  const [studyStyle, setStudyStyle] = useState<StudyStyle>('learn');
  const [reviewCount, setReviewCount] = useState(0);
  const gameState = game.phase;
  const display = game.activeMode?.display ?? DEFAULT_DISPLAY;
  const currentQuestion = game.questions[game.questionIndex];
  const isAnswerSubmitted = game.questionResults[game.questionIndex] !== undefined;
  const feedback = game.answerFeedbacks[game.questionIndex];
  const isQuizComplete = game.phase === 'completed';
  const isPaused = game.phase === 'paused';
  const isModalOpen = game.phase === 'selecting' || isPaused;
  const isCountryGuess = game.activeMode?.kind === 'countryGuess';
  const isCountryGuessRunning = isCountryGuess && game.phase === 'started';
  const isExam = game.activeMode !== null && 'style' in game.activeMode && game.activeMode.style === 'exam';
  const isExamRunning = isExam && game.phase === 'started';
  const examTimeLeftMs = Math.max(0, EXAM_DURATION_MS - game.elapsedMs);
  const choiceOptions = currentQuestion && 'options' in currentQuestion ? currentQuestion.options : null;
  const isChoiceQuestion = Boolean(choiceOptions) && currentQuestion?.answerKind === 'choice';
  const currentResult = game.questionResults[game.questionIndex];
  const questionShape =
    gameState === 'started' && currentQuestion && 'media' in currentQuestion && currentQuestion.media?.type === 'mapHighlight'
      ? currentQuestion.media.geometry
      : null;
  const highlightedCountries =
    (isCountryGuessRunning || (isCountryGuess && isPaused)) && currentQuestion && 'mapCountries' in currentQuestion
      ? currentQuestion.mapCountries
      : null;
  const lastResult = game.questionResults[game.questionResults.length - 1];
  const mapView =
    game.activeMode?.mapView ?? (selectedTopic ? topicGameMode(selectedTopic, null).mapView : COUNTRY_GUESS_MODE.mapView);
  const notices = [mapError, topicsError, game.error].filter(
    (notice): notice is string => notice !== null,
  );

  useEffect(() => {
    gameStateRef.current = game.phase;
  }, [game.phase]);

  const clearMap = () => {
    selectedMarker.current = null;
    mapRef.current?.clear();
  };

  // Napaka pri shranjevanju ne sme ustaviti igre, zato jo samo zabeležimo
  const finishSession = () => {
    const sessionId = sessionIdRef.current;
    sessionIdRef.current = null;
    if (sessionId) {
      void finishGameSession(sessionId).catch((error: unknown) => console.warn(error));
    }
  };

  const resetGame = (phase: GamePhase) => {
    finishSession();
    modeRequestId.current += 1;
    answerRequestId.current += 1;
    checkingAnswer.current = false;
    clearMap();
    dispatch({ type: 'reset', phase });
  };

  const start = () => {
    dispatch({ type: 'error', message: null });
    dispatch({ type: 'phase', phase: 'selecting' });
  };

  const back = () => {
    setSelectedTopic(null);
    resetGame('ready');
  };
  const backFromSelection = () => (selectedTopic ? setSelectedTopic(null) : back());
  const stop = () => {
    if (isCountryGuess) {
      void finishCountryGuess();
      return;
    }
    resetGame('ready');
  };
  const newGame = () => resetGame('selecting');
  const pause = async () => {
    dispatch({ type: 'phase', phase: 'paused' });
    if (!game.countryGuessGameId) return;
    try {
      await pauseCountryGuessGame(game.countryGuessGameId);
    } catch (error) {
      dispatch({ type: 'error', message: gameText.errors.updateGame(errorMessage(error)) });
    }
  };
  const resume = async () => {
    try {
      if (game.countryGuessGameId) {
        await resumeCountryGuessGame(game.countryGuessGameId);
      }
      dispatch({ type: 'error', message: null });
      dispatch({ type: 'phase', phase: 'started' });
    } catch (error) {
      dispatch({ type: 'error', message: gameText.errors.updateGame(errorMessage(error)) });
    }
  };

  const selectMode = async (mode: GameMode) => {
    resetGame('selecting');
    const requestId = ++modeRequestId.current;
    dispatch({ type: 'loading', modeId: mode.id });
    try {
      const countryGuessGame = mode.kind === 'countryGuess' ? await createCountryGuessGame() : null;
      const questions =
        mode.kind === 'countryGuess'
          ? (countryGuessGame?.questions ?? [])
          : mode.kind === 'review'
            ? await getReviewQuestions()
            : mode.kind === 'daily'
              ? (await getDailyChallenge()).questions
              : await getQuestionsForTopic(mode.selection);
      if (requestId !== modeRequestId.current) return;
      if (questions.length === 0) {
        dispatch({ type: 'error', message: gameText.errors.noQuestions });
        return;
      }
      if (mode.kind !== 'countryGuess' && auth.user) {
        sessionIdRef.current = await createGameSession(
          mode.kind === 'review' || mode.kind === 'daily'
            ? { mode: mode.kind }
            : { mode: mode.style === 'exam' ? 'exam' : 'practice', topicId: mode.selection.topicId, category: mode.selection.category },
        )
          .then(({ id }) => id)
          .catch(() => null);
        if (requestId !== modeRequestId.current) return;
      }
      dispatch({ type: 'modeLoaded', mode, questions, countryGuessGameId: countryGuessGame?.id });
    } catch (error) {
      if (requestId === modeRequestId.current) {
        dispatch({
          type: 'error',
          message: gameText.errors.loadQuestions(errorMessage(error)),
        });
      }
    } finally {
      if (requestId === modeRequestId.current) {
        dispatch({ type: 'loading', modeId: null });
      }
    }
  };

  // Iz pregleda napredka odpre izbiro kategorije za šibki sklop
  const practiceTopic = (topicId: string) => {
    const topic = themes?.flatMap((theme) => theme.topics).find(({ id }) => id === topicId);
    setIsProgressOpen(false);
    if (!topic) return;
    setSelectedTopic(topic);
    start();
  };

  const selectCategory = (topic: CurriculumTopic, category: QuestionCategory | null) =>
    void selectMode(topicGameMode(topic, category, studyStyle));

  const selectMapLocation = (data: WorldMapClickEvent) => {
    if (
      game.phase !== 'started' ||
      isCountryGuess ||
      isChoiceQuestion ||
      isAnswerSubmitted ||
      checkingAnswer.current
    ) {
      return;
    }
    const coordinates = { lng: data.lngLat.lng, lat: data.lngLat.lat };
    const answer = formatPlaceName(data.city, data.country, coordinates);
    if (selectedMarker.current) {
      mapRef.current?.remove(selectedMarker.current);
    }
    selectedMarker.current = mapRef.current?.addMarker(data.lngLat) ?? null;
    dispatch({ type: 'selectAnswer', coordinates, answer });
  };

  // Brez choice je odgovor klik na zemljevidu, s choice pa izbrana možnost
  const submitAnswer = async (answer: string, choice?: string) => {
    if (
      game.phase !== 'started' ||
      !currentQuestion ||
      (!choice && !game.selectedCoordinates) ||
      !answer ||
      isAnswerSubmitted ||
      checkingAnswer.current
    ) {
      return;
    }

    checkingAnswer.current = true;
    const requestId = ++answerRequestId.current;
    dispatch({ type: 'error', message: null });
    try {
      const result = await checkQuestionAnswer(
        choice
          ? { questionId: currentQuestion.id, choice, sessionId: sessionIdRef.current ?? undefined }
          : {
              questionId: currentQuestion.id,
              answer: game.selectedCoordinates!,
              sessionId: sessionIdRef.current ?? undefined,
            },
      );
    if (requestId !== answerRequestId.current) return;

  const correctLocation = new MapLngLat(
    result.correctAnswer.lng,
    result.correctAnswer.lat,
  );

  const guessedLocation = selectedMarker.current?.getLngLat();

  if (result.answerKind === 'choice') {
    // Po izbiri pokaže kraj, na katerega se vprašanje nanaša (npr. kraj klimograma)
    mapRef.current?.showAnswerLocation(correctLocation);
  } else if (result.answerGeometry) {
    // Pri gorovjih, nižinah, otokih in rekah pokaže celo območje ali tok, razdalja je merjena do njega
    mapRef.current?.showAnswerShape(result.answerGeometry);
  } else {
    if (guessedLocation) {
      mapRef.current?.addDottedLine(guessedLocation, correctLocation);
    }
    mapRef.current?.showAnswerLocation(correctLocation);
  }
  mapRef.current?.addAnswerMarker(correctLocation);

  const distance = result.distanceKm;

  const distanceLabel =
    distance === null
      ? result.correctness === 'yes'
        ? gameText.feedback.correctChoice
        : gameText.feedback.incorrectChoice
      : result.answerKind === 'area' && distance === 0
      ? gameText.feedback.insideArea
      : result.answerKind === 'line' && distance < 1
        ? gameText.feedback.onRiver
        : distance < 1
          ? `${Math.round(distance * 1000)} m`
          : `${Math.round(distance)} km`;

  const locationName =
    result.place ??
    result.correctChoice ??
    currentQuestion.locationName ??
    currentQuestion.prompt.replace(/^Poišči\s+/i, '').trim();

  mapRef.current?.addAnswerPopup(
    correctLocation,
    locationName,
    currentQuestion.fact,
    distanceLabel,
    result.correctness === 'yes'
      ? 'good'
      : result.correctness === 'partially'
        ? 'medium'
        : 'far',
  );

      const answerFeedback: QuestionFeedback =
        result.correctness === 'yes' ? 'correct' : result.correctness === 'partially' ? 'close' : 'incorrect';
      const feedbackMessage =
        result.correctness === 'yes'
          ? gameText.feedback.correct
          : result.correctness === 'partially'
            ? gameText.feedback.partiallyCorrect
            : gameText.feedback.correctLocation(formatCoordinates(result.correctAnswer));

      const questionResult: QuestionResult = {
        prompt: currentQuestion.prompt,
        submittedAnswer: answer,
        correctAnswer: result.correctChoice ?? formatCoordinates(result.correctAnswer),
        isCorrect: result.correctness === 'yes',
        pointsEarned: result.points,
        quality:
          result.correctness === 'yes'
            ? 'good'
            : result.correctness === 'partially'
              ? 'medium'
              : 'bad',
        distanceKm: result.distanceKm ?? undefined,
        place: result.place ?? undefined,
      };
      dispatch({
        type: 'submitAnswer',
        feedback: answerFeedback,
        result: questionResult,
      });
    } catch (error) {
      if (requestId === answerRequestId.current) {
        dispatch({
          type: 'error',
          message: gameText.errors.checkAnswer(errorMessage(error)),
        });
      }
    } finally {
      if (requestId === answerRequestId.current) {
        checkingAnswer.current = false;
      }
    }
  };

  const nextQuestion = () => {
    if (!isAnswerSubmitted || checkingAnswer.current) return;
    if (game.questionIndex === game.questions.length - 1) {
      finishSession();
      dispatch({ type: 'phase', phase: 'completed' });
      return;
    }
    clearMap();
    dispatch({ type: 'nextQuestion' });
  };

  const showCountryGuessResult = async (gameId: string, requestId: number) => {
    const result = await finishCountryGuessGame(gameId);
    if (requestId !== answerRequestId.current) return;
    dispatch({
      type: 'countryGuessFinished',
      hits: result.hits,
      elapsedMs: result.elapsedMs,
      questionResults: result.rounds.map((round) => ({
        prompt: gameText.countryGuess.prompt,
        submittedAnswer: round.submittedAnswer
          ? gameText.countryGuess.submittedAnswer(round.submittedAnswer)
          : gameText.countryGuess.skippedAnswer,
        correctAnswer: round.correctAnswer,
        isCorrect: round.isCorrect,
        pointsEarned: round.isCorrect ? pointsPerCountryHit : 0,
        quality: round.isCorrect ? 'good' : 'bad',
      })),
    });
  };

  // Brez odgovora je to preskok države
  const answerCountryGuess = async (answer?: string) => {
    const gameId = game.countryGuessGameId;
    if (!isCountryGuessRunning || !gameId || !currentQuestion || checkingAnswer.current) return;

    checkingAnswer.current = true;
    const requestId = ++answerRequestId.current;
    dispatch({ type: 'error', message: null });
    try {
      const round = { gameId, questionId: currentQuestion.id };
      const result = answer ? await checkCountryGuess({ ...round, answer }) : await skipCountry(round);
      if (requestId !== answerRequestId.current) return;

      // Napačen poskus ne konča vprašanja; igralec lahko poskuša znova ali gre naprej
      if (answer && !result.isCorrect) {
        dispatch({ type: 'wrongGuess', answer });
        return;
      }

      dispatch({
        type: 'submitAnswer',
        feedback: result.isCorrect ? 'correct' : 'incorrect',
        result: {
          prompt: currentQuestion.prompt,
          submittedAnswer: answer ?? '',
          correctAnswer: result.correctAnswer ?? '',
          isCorrect: result.isCorrect,
          pointsEarned: result.isCorrect ? pointsPerCountryHit : 0,
          quality: result.isCorrect ? 'good' : 'bad',
        },
      });
      if (result.finished) {
        await showCountryGuessResult(gameId, requestId);
      } else {
        dispatch({ type: 'nextQuestion' });
      }
    } catch (error) {
      if (requestId === answerRequestId.current) {
        dispatch({
          type: 'error',
          message: gameText.errors.checkAnswer(errorMessage(error)),
        });
      }
    } finally {
      if (requestId === answerRequestId.current) {
        checkingAnswer.current = false;
      }
    }
  };

  const finishCountryGuess = async () => {
    const gameId = game.countryGuessGameId;
    if (!gameId || checkingAnswer.current) return;

    checkingAnswer.current = true;
    const requestId = ++answerRequestId.current;
    dispatch({ type: 'error', message: null });
    try {
      await showCountryGuessResult(gameId, requestId);
    } catch (error) {
      if (requestId === answerRequestId.current) {
        dispatch({
          type: 'error',
          message: gameText.errors.updateGame(errorMessage(error)),
        });
      }
    } finally {
      if (requestId === answerRequestId.current) {
        checkingAnswer.current = false;
      }
    }
  };

  // Število vprašanj za ponovitev osvežimo ob prijavi in ob vsakem odpiranju izbire sklopa
  useEffect(() => {
    if (!auth.user || game.phase !== 'selecting') return;
    let isCurrent = true;
    void getReviewCount()
      .then((count) => {
        if (isCurrent) setReviewCount(count);
      })
      .catch(() => undefined);
    return () => {
      isCurrent = false;
    };
  }, [auth.user, game.phase]);

  // Niz in značke osvežimo ob prijavi in po vsaki končani igri
  useEffect(() => {
    if (!auth.user || (game.phase !== 'ready' && game.phase !== 'completed')) return;
    let isCurrent = true;
    void getAchievements()
      .then((loaded) => {
        if (isCurrent) setAchievements(loaded);
      })
      .catch(() => undefined);
    return () => {
      isCurrent = false;
    };
  }, [auth.user, game.phase]);

  // Ko pri preverjanju znanja poteče čas, se igra konča z dosedanjimi odgovori
  useEffect(() => {
    if (isExamRunning && examTimeLeftMs === 0) {
      finishSession();
      clearMap();
      dispatch({ type: 'phase', phase: 'completed' });
    }
  });

  useEffect(() => {
    if (!isCountryGuessRunning && !isExamRunning) return;
    let lastTick = Date.now();
    const interval = setInterval(() => {
      const now = Date.now();
      dispatch({ type: 'tick', milliseconds: now - lastTick });
      lastTick = now;
    }, STOPWATCH_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [isCountryGuessRunning, isExamRunning, dispatch]);

  useEffect(() => {
    mapRef.current?.highlightCountries(highlightedCountries);
  }, [highlightedCountries]);

  useEffect(() => {
    mapRef.current?.highlightQuestionShape(questionShape);
  }, [questionShape]);

  useEffect(() => {
    let isCurrent = true;
    void getTopics()
      .then((loadedThemes) => {
        if (isCurrent) setThemes(loadedThemes);
      })
      .catch((error: unknown) => {
        if (isCurrent) setTopicsError(gameText.errors.loadTopics(errorMessage(error)));
      });
    return () => {
      isCurrent = false;
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void getMapGeoData(controller.signal)
      .then((mapData) => {
        if (gameStateRef.current !== 'ready') {
          return;
        }
        setIsMapLoaded(false);
        setGeojson(mapData);
        setMapDataVersion((version) => version + 1);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setMapError(gameText.errors.mapUnavailable(errorMessage(error)));
        }
      });

    return () => controller.abort();
  }, []);

  return (
    <main className={styles.shell}>
      <div className={styles.map}>
        <WorldMap
          key={mapDataVersion}
          ref={mapRef}
          geojson={geojson}
          display={display}
          view={mapView}
          style={{ width: '100vw', height: '100vh' }}
          onClick={selectMapLocation}
          onLoaded={() => setIsMapLoaded(true)}
        />
      </div>
      {gameState !== 'started' && (
        <Overlay blur className={styles.mapBlurOverlay}>
          {gameState === 'ready' && !isHelpOpen && (
            <div className={styles.startButton}>
              <GameButton
                type="start"
                disabled={!isMapReady}
                onClick={() => {
                  setIsHelpOpen(false);
                  start();
                }}
              />
              {!isMapReady && !mapError && (
                <LoadingSpinner
                  className={styles.startSpinner}
                  role="status"
                  aria-label={gameText.map.loadingState}
                />
              )}
            </div>
          )}
          {isQuizComplete && (
            <ResultSummary
              points={game.points}
              correctAnswers={game.correctAnswers}
              totalQuestions={game.questions.length}
              maxPointsPerQuestion={isCountryGuess ? pointsPerCountryHit : maxPointsPerQuestion}
              questionResults={game.questionResults}
              onReplay={newGame}
              content={isCountryGuess ? COUNTRY_GUESS_SUMMARY_CONTENT : RESULT_SUMMARY_CONTENT}
              stat={
                isCountryGuess
                  ? { label: gameText.countryGuess.timeLabel, value: formatTime(game.elapsedMs) }
                  : undefined
              }
            />
          )}
        </Overlay>
      )}
      <GameplayInstructions
        isOpen={gameState === 'ready' && isHelpOpen}
        onClose={() => setIsHelpOpen(false)}
        backLabel={gameText.instructions.backLabel}
        eyebrow={gameText.instructions.eyebrow}
        title={gameText.instructions.title}
        description={gameText.instructions.description}
        steps={[...gameText.instructions.steps]}
      />
      {notices.length > 0 && (
        <div className={styles.notices}>
          {notices.map((notice) => (
            <p key={notice}>{notice}</p>
          ))}
        </div>
      )}
      {gameState === 'ready' && !isHelpOpen && (
        <FloatingPanel position="top-left" priority="high" className={styles.readyControls}>
          <GameButton
            type="help"
            label={gameText.instructions.eyebrow}
            hover
            onClick={() => setIsHelpOpen(true)}
          />
          <AccountControls
            user={auth.user}
            onLogin={() => setIsAuthOpen(true)}
            onLogout={auth.logout}
            onOpenProgress={() => setIsProgressOpen(true)}
          />
          {auth.user && achievements && (
            <button type="button" className={styles.streak} onClick={() => setIsAchievementsOpen(true)}>
              <span aria-hidden="true">🔥</span>
              {gameText.achievements.streakLabel(achievements.streak.current)}
            </button>
          )}
        </FloatingPanel>
      )}
      {gameState === 'started' && (
        <FloatingPanel position="top-left" priority="high" className={styles.gameControls}>
          <span className={styles.activeMode}>{game.activeMode?.name}</span>
          {isCountryGuess && (
            <span className={styles.stopwatch} role="timer" aria-label={gameText.countryGuess.timeLabel}>
              {formatTime(game.elapsedMs)}
            </span>
          )}
          {isExam && (
            <span className={styles.stopwatch} role="timer" aria-label={gameText.study.timeLeftLabel}>
              {formatTime(examTimeLeftMs)}
            </span>
          )}
          <GameButton type="pause" label={gameText.controls.pause} hover onClick={() => void pause()} />
          <GameButton type="stop" label={gameText.controls.stop} hover onClick={stop} />
        </FloatingPanel>
      )}
      {game.activeMode && (
        <>
          {!isQuizComplete && (
            <PlayerScore
              name={currentPlayer}
              points={game.points}
              pointsLabel={isCountryGuess ? gameText.countryGuess.hitsLabel : gameText.playerPointsLabel}
            />
          )}
          {isAnswerSubmitted && !isCountryGuess && (
            <PointsAward points={game.questionResults[game.questionIndex].pointsEarned} />
          )}
          {isCountryGuessRunning && currentQuestion && (
            <FloatingPanel position="left-center" mobilePosition="bottom-center">
              <CountryGuessPanel
                key={currentQuestion.id}
                prompt={currentQuestion.prompt}
                questionLabel={gameText.countryGuess.label(game.questionIndex + 1, game.questions.length)}
                inputLabel={gameText.countryGuess.inputLabel}
                placeholder={gameText.countryGuess.placeholder}
                skipLabel={gameText.countryGuess.skipLabel}
                wrongAnswer={game.selectedAnswer}
                wrongAnswerMessage={gameText.countryGuess.wrongAnswer}
                previousResult={
                  lastResult && {
                    isCorrect: lastResult.isCorrect,
                    message: lastResult.isCorrect
                      ? gameText.countryGuess.previousCorrect(String(lastResult.correctAnswer))
                      : gameText.countryGuess.previousSkipped(String(lastResult.correctAnswer)),
                  }
                }
                onSubmit={(answer) => void answerCountryGuess(answer)}
                onSkip={() => void answerCountryGuess()}
              />
            </FloatingPanel>
          )}
          {gameState === 'started' && !isCountryGuess && isChoiceQuestion && currentQuestion && (
            <FloatingPanel position="left-center" mobilePosition="bottom-center">
              <ChoicePanel
                key={currentQuestion.id}
                questionLabel={gameText.question.label(game.questionIndex + 1, game.questions.length)}
                prompt={currentQuestion.prompt}
                hint={isExam ? undefined : currentQuestion.hint || undefined}
                media={
                  currentQuestion.media && (
                    <QuestionMedia
                      media={currentQuestion.media}
                      isAnswered={isAnswerSubmitted}
                      revealedPlace={currentResult?.place}
                    />
                  )
                }
                options={choiceOptions ?? []}
                selectedOption={game.selectedAnswer}
                onSelect={(option) => dispatch({ type: 'selectChoice', answer: option })}
                onSubmit={(option) => void submitAnswer(option, option)}
                correctOption={currentResult?.correctAnswer}
                feedback={feedback === 'close' ? 'incorrect' : feedback}
                fact={currentQuestion.fact}
                onNext={nextQuestion}
                submitLabel={gameText.question.submitLabel}
                nextLabel={gameText.question.nextLabel}
              />
            </FloatingPanel>
          )}
          {gameState === 'started' && !isCountryGuess && !isChoiceQuestion && (
            <FloatingPanel position="left-center" mobilePosition="bottom-center">
              <QuestionPanel
                question={isExam && currentQuestion ? { ...currentQuestion, hint: '' } : currentQuestion}
                selectedAnswer={game.selectedAnswer ?? undefined}
                onSubmit={submitAnswer}
                feedback={feedback}
                onNext={nextQuestion}
                questionLabel={gameText.question.label(game.questionIndex + 1, game.questions.length)}
              />
            </FloatingPanel>
          )}
        </>
      )}
      <CardsModal
        isOpen={isModalOpen}
        backButton={
          gameState === 'selecting'
            ? {
                onClick: backFromSelection,
                label: gameText.controls.back,
              }
            : undefined
        }
        eyebrow={isPaused ? gameText.controls.pausedEyebrow : gameText.controls.readyEyebrow}
        title={
          isPaused
            ? gameText.controls.pausedTitle
            : selectedTopic
              ? gameText.topics.categoryTitle(selectedTopic.name)
              : gameText.controls.chooseModeTitle
        }
        description={
          isPaused
            ? gameText.controls.pausedDescription
            : selectedTopic
              ? gameText.topics.categoryDescription
              : gameText.controls.chooseModeDescription
        }
        footer={
          game.activeMode && (
            <div className={styles.pauseActions}>
              <GameButton type="resume" label={gameText.controls.resume} onClick={() => void resume()} />
              <GameButton type="new-game" label={gameText.controls.newGame} onClick={newGame} />
            </div>
          )
        }
      >
        {!game.activeMode && (
          <TopicPicker
            themes={themes}
            selectedTopic={selectedTopic}
            loadingModeId={game.loadingModeId}
            onSelectTopic={setSelectedTopic}
            onSelectCategory={selectCategory}
            onSelectCountryGuess={() => void selectMode(COUNTRY_GUESS_MODE)}
            countryGuessModeId={COUNTRY_GUESS_MODE.id}
            studyStyle={studyStyle}
            onStudyStyleChange={setStudyStyle}
            reviewCount={auth.user ? reviewCount : 0}
            onSelectReview={() => void selectMode(REVIEW_MODE)}
            reviewModeId={REVIEW_MODE.id}
            dailyDone={Boolean(auth.user && achievements?.dailyDoneToday)}
            onSelectDaily={() => void selectMode(DAILY_MODE)}
            dailyModeId={DAILY_MODE.id}
          />
        )}
      </CardsModal>
      {isProgressOpen && auth.user && (
        <Dashboard onClose={() => setIsProgressOpen(false)} onPractice={practiceTopic} />
      )}
      {isAchievementsOpen && auth.user && (
        <AchievementsDialog achievements={achievements} onClose={() => setIsAchievementsOpen(false)} />
      )}
      {isAuthOpen && (
        <AuthDialog onClose={() => setIsAuthOpen(false)} onLogin={auth.login} onRegister={auth.register} />
      )}
      <footer className={styles.projectFooter}>
        <strong>{gameText.footer.name}</strong>
        <span>{gameText.footer.description}</span>
      </footer>
    </main>
  );
}

export default Game;
