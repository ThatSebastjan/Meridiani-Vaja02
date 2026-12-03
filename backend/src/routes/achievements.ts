import { and, eq, inArray, ne } from "drizzle-orm";
import { Router } from "express";
import { requireAuth } from "../auth.js";
import {
  computeStreak,
  dailyQuestionIds,
  dayKey,
  EXAM_PASS_RATE,
  evaluateBadges,
  MASTERED_TOPIC,
  PERFECT_GAME_MIN_ANSWERS,
} from "../achievements.js";
import { db } from "../db/index.js";
import { gameSessions, questions } from "../db/schema.js";
import { publicQuestionColumns, toPublicQuestion } from "../publicQuestions.js";
import { loadProgress } from "./sessions.js";

export const dailyRouter = Router();

// Dnevni izziv: 5 vprašanj, ki so isti dan enaka za vse dijake
dailyRouter.get("/", async (_req, res) => {
  const day = dayKey(new Date());
  const playable = await db
    .select({ id: questions.id })
    .from(questions)
    .where(ne(questions.category, "guess_country"));
  const ids = dailyQuestionIds(
    day,
    playable.map(({ id }) => id),
  );

  const rows = await db.select(publicQuestionColumns).from(questions).where(inArray(questions.id, ids));
  // Vrstni red kot v izzivu, ne kot v bazi
  const ordered = ids.map((id) => rows.find((row) => row.id === id)).filter((row) => row !== undefined);
  res.json({ date: day, questions: ordered.map(toPublicQuestion) });
});

export const achievementsRouter = Router();
achievementsRouter.use(requireAuth);

// Niz dni, značke in ali je današnji dnevni izziv že opravljen
achievementsRouter.get("/", async (_req, res) => {
  const userId = res.locals.userId;
  const [sessions, progress] = await Promise.all([
    db
      .select({
        mode: gameSessions.mode,
        topicId: gameSessions.topicId,
        startedAt: gameSessions.startedAt,
        correctCount: gameSessions.correctCount,
        answerCount: gameSessions.answerCount,
      })
      .from(gameSessions)
      // Igre brez odgovora ne štejejo za niz ali značke
      .where(and(eq(gameSessions.userId, userId), ne(gameSessions.answerCount, 0))),
    loadProgress(userId),
  ]);

  const today = dayKey(new Date());
  const streak = computeStreak(
    sessions.map(({ startedAt }) => dayKey(startedAt)),
    today,
  );
  const dailyDays = new Set(sessions.filter(({ mode }) => mode === "daily").map(({ startedAt }) => dayKey(startedAt)));

  const badges = evaluateBadges({
    finishedGames: sessions.length,
    perfectGames: sessions.filter(
      ({ correctCount, answerCount }) => answerCount >= PERFECT_GAME_MIN_ANSWERS && correctCount === answerCount,
    ).length,
    bestStreak: streak.best,
    dailyChallenges: dailyDays.size,
    topicsPlayed: new Set(sessions.flatMap(({ topicId }) => (topicId ? [topicId] : []))).size,
    masteredTopics: progress.themes
      .flatMap((theme) => theme.topics)
      .filter(({ mastery }) => mastery >= MASTERED_TOPIC).length,
    passedExams: sessions.filter(
      ({ mode, correctCount, answerCount }) =>
        mode === "exam" && answerCount > 0 && correctCount / answerCount >= EXAM_PASS_RATE,
    ).length,
  });

  res.json({ streak, dailyDoneToday: dailyDays.has(today), badges });
});
