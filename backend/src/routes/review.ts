import { and, asc, count, eq, lte } from "drizzle-orm";
import { Router } from "express";
import { requireAuth } from "../auth.js";
import { db } from "../db/index.js";
import { questions, reviewItems } from "../db/schema.js";
import { publicQuestionColumns, toPublicQuestion } from "../publicQuestions.js";

const REVIEW_SIZE = 10;

const dueForUser = (userId: string) => and(eq(reviewItems.userId, userId), lte(reviewItems.dueAt, new Date()));

export const reviewRouter = Router();
reviewRouter.use(requireAuth);

// Vprašanja, ki jih je treba ponoviti: najprej najslabše naučena in najdlje čakajoča
reviewRouter.get("/", async (_req, res) => {
  const rows = await db
    .select(publicQuestionColumns)
    .from(reviewItems)
    .innerJoin(questions, eq(reviewItems.questionId, questions.id))
    .where(dueForUser(res.locals.userId))
    .orderBy(asc(reviewItems.box), asc(reviewItems.dueAt))
    .limit(REVIEW_SIZE);

  res.json(rows.map(toPublicQuestion));
});

// Koliko vprašanj čaka na ponovitev, za značko na začetnem zaslonu
reviewRouter.get("/count", async (_req, res) => {
  const [{ due }] = await db.select({ due: count() }).from(reviewItems).where(dueForUser(res.locals.userId));
  res.json({ due });
});
