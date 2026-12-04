import { useReducer } from "react";
import type { QuestionFeedback } from "@meridiani/components";
import type {
  CountryGuessQuestion,
  CurriculumTopic,
  LngLat,
  Question,
  QuestionCategory,
  QuestionSelection,
} from "@/api/types";
import { WORLD_MAP_VIEWS, type WorldMapDisplay, type WorldMapView } from "@meridiani/components";
import { gameText } from "./gameText";

// Učenje: z namigi in brez časovne omejitve. Preverjanje: brez namigov, z omejenim časom.
export type StudyStyle = "learn" | "exam";
export const EXAM_DURATION_MS = 5 * 60 * 1000;

// Igra na zemljevidu z vprašanji iz izbranega sklopa učnega načrta
export type TopicGameMode = {
  kind: "map";
  id: string;
  name: string;
  style: StudyStyle;
  selection: QuestionSelection;
  mapView: WorldMapView;
  display: WorldMapDisplay;
};

export type CountryGuessGameMode = {
  kind: "countryGuess";
  id: string;
  name: string;
  description: string;
  icon: string;
  mapView: WorldMapView;
  display: WorldMapDisplay;
};

// Ponavljanje napak iz vseh sklopov
export type ReviewGameMode = {
  kind: "review";
  id: string;
  name: string;
  style: StudyStyle;
  mapView: WorldMapView;
  display: WorldMapDisplay;
};

// Dnevni izziv: isti nabor vprašanj za vse dijake
export type DailyGameMode = Omit<ReviewGameMode, "kind"> & { kind: "daily" };

export type GameMode = TopicGameMode | CountryGuessGameMode | ReviewGameMode | DailyGameMode;

export const DAILY_MODE: DailyGameMode = {
  kind: "daily",
  id: "daily",
  name: gameText.daily.name,
  style: "learn",
  mapView: "World",
  display: { country: true },
};

export const REVIEW_MODE: ReviewGameMode = {
  kind: "review",
  id: "review",
  name: gameText.review.name,
  style: "learn",
  mapView: "World",
  display: { country: true },
};

export const COUNTRY_GUESS_MODE: CountryGuessGameMode = {
  kind: "countryGuess",
  id: "country-guess",
  ...gameText.modes.guessCountry,
  mapView: "Europe",
  display: {},
};

const isWorldMapView = (value: string): value is WorldMapView => Object.hasOwn(WORLD_MAP_VIEWS, value);

export const topicGameMode = (
  topic: CurriculumTopic,
  category: QuestionCategory | null,
  style: StudyStyle = "learn",
): TopicGameMode => ({
  kind: "map",
  id: `${topic.id}:${category ?? "all"}:${style}`,
  name: [topic.name, category && gameText.categories[category].name, style === "exam" && gameText.study.examShort]
    .filter(Boolean)
    .join(" · "),
  style,
  selection: { topicId: topic.id, category, exam: style === "exam" },
  // Neznan pogled iz API-ja ne sme podreti zemljevida
  mapView: isWorldMapView(topic.mapView) ? topic.mapView : "World",
  display: { country: true },
});

export type GamePhase = "ready" | "selecting" | "started" | "paused" | "completed";

export type QuestionResult = {
  prompt: string;
  submittedAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  pointsEarned: number;
  quality: 'good' | 'medium' | 'bad';
  distanceKm?: number;
  // Kraj klimograma ipd., ki se pokaže šele po odgovoru
  place?: string;
};

export type GameData = {
  phase: GamePhase;
  activeMode: GameMode | null;
  questions: (Question | CountryGuessQuestion)[];
  points: number;
  correctAnswers: number;
  questionResults: QuestionResult[];
  answerFeedbacks: QuestionFeedback[];
  selectedAnswer: string | null;
  selectedCoordinates: LngLat | null;
  questionIndex: number;
  loadingModeId: string | null;
  error: string | null;
  elapsedMs: number;
  countryGuessGameId: string | null;
};

export type GameAction =
  | { type: "reset"; phase: GamePhase }
  | { type: "phase"; phase: GamePhase }
  | { type: "error"; message: string | null }
  | { type: "loading"; modeId: string | null }
  | { type: "modeLoaded"; mode: GameMode; questions: GameData["questions"]; countryGuessGameId?: string }
  | { type: "selectAnswer"; coordinates: LngLat; answer: string }
  | {
      type: "submitAnswer";
      result: QuestionResult;
      feedback: QuestionFeedback;
    }
  | { type: "selectChoice"; answer: string }
  | { type: "wrongGuess"; answer: string }
  | { type: "tick"; milliseconds: number }
  | {
      type: "countryGuessFinished";
      hits: number;
      elapsedMs: number;
      questionResults: QuestionResult[];
    }
  | { type: "nextQuestion" };

export const initialGameData = (phase: GamePhase = "ready"): GameData => ({
  phase,
  activeMode: null,
  questions: [],
  points: 0,
  correctAnswers: 0,
  questionResults: [],
  answerFeedbacks: [],
  selectedAnswer: null,
  selectedCoordinates: null,
  questionIndex: 0,
  loadingModeId: null,
  error: null,
  elapsedMs: 0,
  countryGuessGameId: null,
});

export const gameReducer = (state: GameData, action: GameAction): GameData => {
  switch (action.type) {
    case "reset":
      return initialGameData(action.phase);
    case "phase":
      return { ...state, phase: action.phase };
    case "error":
      return { ...state, error: action.message };
    case "loading":
      return { ...state, loadingModeId: action.modeId };
    case "modeLoaded":
      return {
        ...state,
        phase: "started",
        activeMode: action.mode,
        questions: action.questions,
        countryGuessGameId: action.countryGuessGameId ?? null,
      };
    case "selectAnswer":
      return {
        ...state,
        selectedCoordinates: action.coordinates,
        selectedAnswer: action.answer,
      };
    case "submitAnswer":
      return {
        ...state,
        questionResults: [...state.questionResults, action.result],
        answerFeedbacks: [...state.answerFeedbacks, action.feedback],
        points: state.points + action.result.pointsEarned,
        correctAnswers:
          state.correctAnswers + Number(action.result.isCorrect),
      };
    case "selectChoice":
      return { ...state, selectedAnswer: action.answer };
    case "wrongGuess":
      return { ...state, selectedAnswer: action.answer };
    case "tick":
      return { ...state, elapsedMs: state.elapsedMs + action.milliseconds };
    case "countryGuessFinished":
      return {
        ...state,
        phase: "completed",
        points: action.hits,
        correctAnswers: action.hits,
        elapsedMs: action.elapsedMs,
        questionResults: action.questionResults,
      };
    case "nextQuestion":
      return {
        ...state,
        questionIndex: state.questionIndex + 1,
        selectedAnswer: null,
        selectedCoordinates: null,
      };
  }
};

export function useGame() {
  return useReducer(gameReducer, initialGameData());
}
