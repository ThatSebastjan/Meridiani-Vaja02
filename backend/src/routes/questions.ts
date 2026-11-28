import { and, eq, ne, sql } from "drizzle-orm";
import { Router } from "express";
import { db } from "../db/index.js";
import { questionCategory, questions } from "../db/schema.js";
import { topicExists } from "./topics.js";
import { scoreAnswer, scoreCountryAnswer, scoreGeometryAnswer, type LngLat } from "../scoring.js";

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
    .select({
      id: questions.id,
      prompt: questions.prompt,
      hint: questions.hint,
      fact: questions.fact,
      category: questions.category,
      maturaOnly: questions.maturaOnly,
    })
    .from(questions)
    .where(filter.where)
    .orderBy(sql`random()`)
    .limit(QUESTIONS_PER_GAME);

  res.json(rows);
});

questionsRouter.post("/check", async (req, res) => {
  const { questionId, answer } = (req.body ?? {}) as Record<string, unknown>;
  if (!Number.isInteger(questionId) || !isLngLat(answer)) {
    res.status(400).json({ error: "Telo zahteve mora vsebovati questionId in answer z lng in lat" });
    return;
  }

  const [question] = await db
    .select({
      lng: questions.lng,
      lat: questions.lat,
      country: questions.country,
      answerKind: questions.answerKind,
      answerGeometry: questions.answerGeometry,
    })
    .from(questions)
    .where(eq(questions.id, questionId as number));

  if (!question) {
    res.status(404).json({ error: `Vprašanje ${questionId} ne obstaja` });
    return;
  }

  const { country, answerKind, answerGeometry, ...correctAnswer } = question;
  const score =
    (answerKind === "area" || answerKind === "line") && answerGeometry
      ? scoreGeometryAnswer(answer, answerGeometry)
      : answerKind === "country" && country
        ? scoreCountryAnswer(answer, correctAnswer, country)
        : scoreAnswer(answer, correctAnswer);

  // correctAnswer ostane točka za oznako na zemljevidu, oblika pa omogoča prikaz celega območja ali reke
  res.json({ correctAnswer, answerKind, answerGeometry: answerGeometry ?? null, ...score });
});
