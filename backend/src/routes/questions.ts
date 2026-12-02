import { and, eq, ne, sql } from "drizzle-orm";
import { Router } from "express";
import { db } from "../db/index.js";
import { questionCategory, questions } from "../db/schema.js";
import { publicQuestionColumns, toPublicQuestion } from "../publicQuestions.js";
import { optionalAuth } from "../auth.js";
import { isSessionId, recordAnswer } from "../gameHistory.js";
import { topicExists } from "./topics.js";
import { MAX_POINTS, scoreAnswer, scoreCountryAnswer, scoreGeometryAnswer, type LngLat } from "../scoring.js";

const QUESTIONS_PER_GAME = 10;

// Stari načini igre na frontendu in kategorija vprašanj, ki jo uporabljajo
const gameModeCategories = {
  cities: "capitals",
  countries: "countries",
} as const;

const isGameMode = (value: unknown): value is keyof typeof gameModeCategories =>
  typeof value === "string" && Object.hasOwn(gameModeCategories, value);

const isLngLat = (value: unknown): value is LngLat => {
  const { lng, lat } = (value ?? {}) as Record<string, unknown>;
  return (
    typeof lng === "number" &&
    typeof lat === "number" &&
    Math.abs(lng) <= 180 &&
    Math.abs(lat) <= 90
  );
};

const MAX_CHOICE_LENGTH = 200;


// Odgovor se shrani samo, če je uporabnik prijavljen in pošlje id svoje igre; sicer igra deluje kot prej
// Vrne, ali je bil odgovor shranjen (npr. ne po izteku časa pri preverjanju znanja)
const saveAnswer = async (
  userId: string | null,
  sessionId: unknown,
  questionId: number,
  score: Parameters<typeof recordAnswer>[3],
) => (userId && isSessionId(sessionId) ? recordAnswer(userId, sessionId, questionId, score) : false);

export const questionsRouter = Router();

const PLAYABLE_CATEGORIES = questionCategory.enumValues.filter((category) => category !== "guess_country");
type PlayableCategory = (typeof PLAYABLE_CATEGORIES)[number];

const isPlayableCategory = (value: unknown): value is PlayableCategory =>
  typeof value === "string" && (PLAYABLE_CATEGORIES as string[]).includes(value);

// Pogoj za izbiro vprašanj: po sklopu učnega načrta (in po želji kategoriji) ali po starem načinu igre
const questionFilter = async (query: Record<string, unknown>) => {
  const { topic, category, type } = query;

  if (topic !== undefined) {
    if (typeof topic !== "string" || !(await topicExists(topic))) {
      return { error: `Sklop ${String(topic)} ne obstaja` };
    }
    if (category !== undefined && !isPlayableCategory(category)) {
      return { error: `Parameter category mora biti eden od: ${PLAYABLE_CATEGORIES.join(", ")}` };
    }
    return {
      where: and(
        eq(questions.topicId, topic),
        category === undefined ? ne(questions.category, "guess_country") : eq(questions.category, category),
      ),
    };
  }

  if (isGameMode(type)) {
    return { where: eq(questions.category, gameModeCategories[type]) };
  }

  return { error: `Podaj parameter topic ali type (${Object.keys(gameModeCategories).join(", ")})` };
};

questionsRouter.get("/", async (req, res) => {
  const filter = await questionFilter(req.query);
  if ("error" in filter) {
    res.status(400).json({ error: filter.error });
    return;
  }

  // Brez lng in lat, da pravilni odgovor ni viden pred oddajo
  const rows = await db
    .select(publicQuestionColumns)
    .from(questions)
    .where(filter.where)
    .orderBy(sql`random()`)
    .limit(QUESTIONS_PER_GAME);

  // Pri preverjanju znanja strežnik namigov sploh ne pošlje
  const withoutHints = req.query.mode === "exam";
  res.json(rows.map((row) => toPublicQuestion(withoutHints ? { ...row, hint: "" } : row)));
});

questionsRouter.post("/check", optionalAuth, async (req, res) => {
  const { questionId, answer, choice, sessionId } = (req.body ?? {}) as Record<string, unknown>;
  const hasChoice = typeof choice === "string" && choice.length > 0 && choice.length <= MAX_CHOICE_LENGTH;
  if (!Number.isInteger(questionId) || (!isLngLat(answer) && !hasChoice)) {
    res.status(400).json({ error: "Telo zahteve mora vsebovati questionId in answer z lng in lat ali choice" });
    return;
  }

  const [question] = await db
    .select({
      lng: questions.lng,
      lat: questions.lat,
      country: questions.country,
      answerKind: questions.answerKind,
      answerGeometry: questions.answerGeometry,
      correctChoice: questions.answer,
      media: questions.media,
    })
    .from(questions)
    .where(eq(questions.id, questionId as number));

  if (!question) {
    res.status(404).json({ error: `Vprašanje ${questionId} ne obstaja` });
    return;
  }

  const { country, answerKind, answerGeometry, correctChoice, media, ...correctAnswer } = question;

  // Pri izbiri šteje samo, ali je izbrana prava možnost; kraj se po odgovoru pokaže na zemljevidu
  if (answerKind === "choice") {
    if (!hasChoice) {
      res.status(400).json({ error: "Pri tem vprašanju mora telo zahteve vsebovati choice" });
      return;
    }
    const isCorrect = choice === correctChoice;
    const points = isCorrect ? MAX_POINTS : 0;
    const recorded = await saveAnswer(res.locals.userId, sessionId, questionId as number, {
      correctness: isCorrect ? "yes" : "no",
      points,
      distanceKm: null,
    });
    res.json({
      correctAnswer,
      answerKind,
      answerGeometry: null,
      correctChoice,
      // Kraj klimograma in podobno se pokaže po odgovoru
      place: media?.type === "climateChart" ? media.place : null,
      distanceKm: null,
      correctness: isCorrect ? "yes" : "no",
      points,
      recorded,
    });
    return;
  }

  if (!isLngLat(answer)) {
    res.status(400).json({ error: "Pri tem vprašanju mora telo zahteve vsebovati answer z lng in lat" });
    return;
  }

  const score =
    (answerKind === "area" || answerKind === "line") && answerGeometry
      ? scoreGeometryAnswer(answer, answerGeometry)
      : answerKind === "country" && country
        ? scoreCountryAnswer(answer, correctAnswer, country)
        : scoreAnswer(answer, correctAnswer);

  const recorded = await saveAnswer(res.locals.userId, sessionId, questionId as number, score);

  // correctAnswer ostane točka za oznako na zemljevidu, oblika pa omogoča prikaz celega območja ali reke
  res.json({ correctAnswer, answerKind, answerGeometry: answerGeometry ?? null, ...score, recorded });
});
