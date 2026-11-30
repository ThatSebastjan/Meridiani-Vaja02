import { and, eq, isNull, sql } from "drizzle-orm";
import { db } from "./db/index.js";
import { answers, gameSessions } from "./db/schema.js";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isSessionId = (value: unknown): value is string => typeof value === "string" && UUID_PATTERN.test(value);

type ScoredAnswer = {
  correctness: "yes" | "partially" | "no";
  points: number;
  distanceKm: number | null;
};

// Shrani odgovor v igro, ki pripada uporabniku in še ni končana. Vrne false, če igre ni ali je že končana.
export const recordAnswer = (userId: string, sessionId: string, questionId: number, score: ScoredAnswer) =>
  db.transaction(async (tx) => {
    const [session] = await tx
      .select({ id: gameSessions.id })
      .from(gameSessions)
      .where(and(eq(gameSessions.id, sessionId), eq(gameSessions.userId, userId), isNull(gameSessions.finishedAt)))
      .for("update");
    if (!session) {
      return false;
    }

    // Ponovna oddaja istega vprašanja v isti igri ne šteje dvakrat
    const inserted = await tx
      .insert(answers)
      .values({ sessionId, userId, questionId, ...score })
      .onConflictDoNothing()
      .returning({ id: answers.id });
    if (inserted.length > 0) {
      await tx
        .update(gameSessions)
        .set({
          points: sql`${gameSessions.points} + ${score.points}`,
          correctCount: sql`${gameSessions.correctCount} + ${score.correctness === "yes" ? 1 : 0}`,
          answerCount: sql`${gameSessions.answerCount} + 1`,
        })
        .where(eq(gameSessions.id, sessionId));
    }
    return true;
  });
