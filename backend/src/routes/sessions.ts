import { and, asc, count, desc, eq, isNotNull, isNull, ne } from "drizzle-orm";
import { Router } from "express";
import { requireAuth } from "../auth.js";
import { db } from "../db/index.js";
import { answers, gameSessions, questionCategory, questions, sessionMode, themes, topics } from "../db/schema.js";
import { EXAM_DURATION_MS } from "../exam.js";
import { computeProgress } from "../progress.js";
import { isSessionId } from "../gameHistory.js";
import { topicExists } from "./topics.js";

const HISTORY_LIMIT = 20;

type Category = (typeof questionCategory.enumValues)[number];
const isCategory = (value: unknown): value is Category =>
  typeof value === "string" && (questionCategory.enumValues as readonly string[]).includes(value);

type SessionMode = (typeof sessionMode.enumValues)[number];
const isSessionMode = (value: unknown): value is SessionMode =>
  typeof value === "string" && (sessionMode.enumValues as readonly string[]).includes(value);

const publicSession = (session: typeof gameSessions.$inferSelect) => ({
  id: session.id,
  topicId: session.topicId,
  category: session.category,
  mode: session.mode,
  // Pri preverjanju znanja frontend iz tega izračuna preostali čas
  timeLimitMs: session.mode === "exam" ? EXAM_DURATION_MS : null,
  startedAt: session.startedAt,
  finishedAt: session.finishedAt,
  points: session.points,
  correctCount: session.correctCount,
  answerCount: session.answerCount,
});

export const sessionsRouter = Router();
sessionsRouter.use(requireAuth);

// Začne igro za prijavljenega uporabnika; odgovori z njenim id se shranijo v zgodovino
sessionsRouter.post("/", async (req, res) => {
  const { topicId, category, mode = "practice" } = (req.body ?? {}) as Record<string, unknown>;
  if (!isSessionMode(mode)) {
    res.status(400).json({ error: `Parameter mode mora biti eden od: ${sessionMode.enumValues.join(", ")}` });
    return;
  }
  // Ponavljanje napak in dnevni izziv mešata vprašanja iz vseh sklopov, zato sklopa nimata
  const needsTopic = mode !== "review" && mode !== "daily";
  if (needsTopic && (typeof topicId !== "string" || !(await topicExists(topicId)))) {
    res.status(400).json({ error: "Telo zahteve mora vsebovati obstoječ topicId" });
    return;
  }
  if (category !== undefined && category !== null && !isCategory(category)) {
    res.status(400).json({ error: "Neveljavna kategorija" });
    return;
  }

  const [session] = await db
    .insert(gameSessions)
    .values({
      userId: res.locals.userId,
      topicId: needsTopic ? (topicId as string) : null,
      category: category ?? null,
      mode,
    })
    .returning();
  res.status(201).json(publicSession(session));
});

// Konča igro; ponovni klic vrne isti rezultat
sessionsRouter.post("/:sessionId/finish", async (req, res) => {
  const { sessionId } = req.params;
  if (!isSessionId(sessionId)) {
    res.status(404).json({ error: "Igra ne obstaja" });
    return;
  }

  const owned = and(eq(gameSessions.id, sessionId), eq(gameSessions.userId, res.locals.userId));
  await db
    .update(gameSessions)
    .set({ finishedAt: new Date() })
    .where(and(owned, isNull(gameSessions.finishedAt)));
  const [session] = await db.select().from(gameSessions).where(owned);
  if (!session) {
    res.status(404).json({ error: "Igra ne obstaja" });
    return;
  }
  res.json(publicSession(session));
});

export const meRouter = Router();
meRouter.use(requireAuth);

// Zadnje igre prijavljenega uporabnika z imenom sklopa
meRouter.get("/history", async (_req, res) => {
  const rows = await db
    .select({ session: gameSessions, topicName: topics.name })
    .from(gameSessions)
    .leftJoin(topics, eq(gameSessions.topicId, topics.id))
    .where(eq(gameSessions.userId, res.locals.userId))
    .orderBy(desc(gameSessions.startedAt))
    .limit(HISTORY_LIMIT);

  res.json(rows.map(({ session, topicName }) => ({ ...publicSession(session), topicName })));
});

// Obvladanost po sklopih, šibke točke in pripravljenost na maturo (uporabljajo jo tudi značke)
export const loadProgress = async (userId: string) => {
  const [topicRows, latestAnswers] = await Promise.all([
    db
      .select({
        id: topics.id,
        name: topics.name,
        themeId: themes.id,
        themeName: themes.name,
        questionCount: count(questions.id),
      })
      .from(topics)
      .innerJoin(themes, eq(topics.themeId, themes.id))
      .innerJoin(questions, and(eq(questions.topicId, topics.id), ne(questions.category, "guess_country")))
      .groupBy(topics.id, themes.id)
      .orderBy(asc(themes.sortOrder), asc(topics.sortOrder)),
    // Zadnji odgovor na vsako vprašanje
    db
      .selectDistinctOn([answers.questionId], { topicId: questions.topicId, correctness: answers.correctness })
      .from(answers)
      .innerJoin(questions, eq(answers.questionId, questions.id))
      .where(and(eq(answers.userId, userId), isNotNull(questions.topicId)))
      .orderBy(answers.questionId, desc(answers.answeredAt)),
  ]);

  return computeProgress(
    topicRows,
    latestAnswers.map(({ topicId, correctness }) => ({ topicId: topicId!, correctness })),
  );
};

meRouter.get("/progress", async (_req, res) => {
  res.json(await loadProgress(res.locals.userId));
});
