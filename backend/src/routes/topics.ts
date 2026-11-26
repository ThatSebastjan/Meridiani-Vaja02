import { and, asc, count, eq, isNotNull, ne } from "drizzle-orm";
import { Router } from "express";
import { db } from "../db/index.js";
import { questionCategory, questions, themes, topics } from "../db/schema.js";

export const topicsRouter = Router();

// Teme s sklopi, v katerih so vprašanja, in koliko vprašanj je v posamezni kategoriji
topicsRouter.get("/", async (_req, res) => {
  const [themeRows, topicRows, countRows] = await Promise.all([
    db.select().from(themes).orderBy(asc(themes.sortOrder)),
    db.select().from(topics).orderBy(asc(topics.sortOrder)),
    db
      .select({ topicId: questions.topicId, category: questions.category, questionCount: count() })
      .from(questions)
      .where(and(isNotNull(questions.topicId), ne(questions.category, "guess_country")))
      .groupBy(questions.topicId, questions.category),
  ]);

  const categoriesByTopic = new Map<string, { category: string; questionCount: number }[]>();
  for (const { topicId, category, questionCount } of countRows) {
    categoriesByTopic.set(topicId!, [...(categoriesByTopic.get(topicId!) ?? []), { category, questionCount }]);
  }

  const result = themeRows
    .map((theme) => ({
      id: theme.id,
      name: theme.name,
      topics: topicRows
        .filter((topic) => topic.themeId === theme.id && categoriesByTopic.has(topic.id))
        .map((topic) => {
          // Vrstni red kategorij kot v shemi, da se izbira na frontendu ne premeša
          const categories = categoriesByTopic
            .get(topic.id)!
            .sort(
              (first, second) =>
                questionCategory.enumValues.indexOf(first.category as never) -
                questionCategory.enumValues.indexOf(second.category as never),
            );
          return {
            id: topic.id,
            name: topic.name,
            mapView: topic.mapView,
            questionCount: categories.reduce((sum, { questionCount }) => sum + questionCount, 0),
            categories,
          };
        }),
    }))
    // Teme brez vprašanj bi bile v izbiri samo prazne kartice
    .filter((theme) => theme.topics.length > 0);

  res.json(result);
});

export const topicExists = async (topicId: string) =>
  (await db.$count(topics, eq(topics.id, topicId))) > 0;
