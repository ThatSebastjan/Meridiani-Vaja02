import { notInArray, sql } from "drizzle-orm";
import { db, pool } from "./index.js";
import { guessCountries, questions, themes, topics } from "./schema.js";
import { seedGuessCountries } from "./seedGuessCountries.js";
import { seedQuestions } from "./seedQuestions.js";
import { seedThemes, seedTopics } from "./seedTopics.js";

// Ob ponovnem zagonu obstoječa vprašanja posodobi in odstrani tista, ki jih ni več v seznamu
try {
  await db.transaction(async (tx) => {
    // Najprej teme in sklopi, ker se vprašanja nanje sklicujejo
    await tx.delete(themes).where(notInArray(themes.id, seedThemes.map(({ id }) => id)));
    await tx
      .insert(themes)
      .values(seedThemes)
      .onConflictDoUpdate({
        target: themes.id,
        set: { name: sql`excluded.name`, sortOrder: sql`excluded.sort_order` },
      });

    await tx.delete(topics).where(notInArray(topics.id, seedTopics.map(({ id }) => id)));
    await tx
      .insert(topics)
      .values(seedTopics)
      .onConflictDoUpdate({
        target: topics.id,
        set: {
          themeId: sql`excluded.theme_id`,
          name: sql`excluded.name`,
          sortOrder: sql`excluded.sort_order`,
          mapView: sql`excluded.map_view`,
        },
      });

    await tx.delete(questions).where(
      notInArray(
        questions.id,
        seedQuestions.map(({ id }) => id),
      ),
    );
    await tx
      .insert(questions)
      .values(seedQuestions)
      .onConflictDoUpdate({
        target: questions.id,
        set: {
          category: sql`excluded.category`,
          prompt: sql`excluded.prompt`,
          hint: sql`excluded.hint`,
          fact: sql`excluded.fact`,
          answer: sql`excluded.answer`,
          lng: sql`excluded.lng`,
          lat: sql`excluded.lat`,
          country: sql`excluded.country`,
          topicId: sql`excluded.topic_id`,
          answerKind: sql`excluded.answer_kind`,
          answerGeometry: sql`excluded.answer_geometry`,
          options: sql`excluded.options`,
          media: sql`excluded.media`,
          maturaOnly: sql`excluded.matura_only`,
        },
      });

    await tx.delete(guessCountries).where(
      notInArray(
        guessCountries.id,
        seedGuessCountries.map(({ id }) => id),
      ),
    );
    await tx
      .insert(guessCountries)
      .values(seedGuessCountries)
      .onConflictDoUpdate({
        target: guessCountries.id,
        set: {
          name: sql`excluded.name`,
          mapCountries: sql`excluded.map_countries`,
          aliases: sql`excluded.aliases`,
        },
      });
  });

  const count = await db.$count(questions);
  const countryCount = await db.$count(guessCountries);
  const topicCount = await db.$count(topics);
  console.log(`Seed uspešen, vprašanj v bazi: ${count}, sklopov: ${topicCount}, držav za ugibanje: ${countryCount}`);
} catch (error) {
  console.error("Seed ni uspel:", error instanceof Error ? error.message : error);
  console.error("Ali baza teče (docker compose up -d db) in ali so migracije izvedene (npm run db:migrate)?");
  process.exitCode = 1;
} finally {
  await pool.end();
}
