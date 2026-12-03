import { sql } from "drizzle-orm";
import type { AnswerGeometry } from "../geometry.js";
import type { QuestionMedia } from "../questionMedia.js";
import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: varchar("email", { length: 255 }).notNull(),
    username: varchar("username", { length: 50 }).notNull(),
    // Nikoli gesla, samo hash (bcrypt ali argon2), ki ga naredi API ob registraciji
    passwordHash: text("password_hash").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  // Unikatnost ne loči velikih in malih črk, da Luka@... in luka@... nista dva računa
  (t) => [
    uniqueIndex("users_email_lower_idx").on(sql`lower(${t.email})`),
    uniqueIndex("users_username_lower_idx").on(sql`lower(${t.username})`),
  ],
);

export const questionCategory = pgEnum("question_category", [
  "capitals",
  "countries",
  "cities",
  "landforms",
  "seas",
  "islands",
  "lakes",
  "rivers",
  "basins",
  "guess_country",
  // Vprašanja z izbiro odgovora
  "climate",
  "soils",
  "population",
  "concepts",
]);

// Teme in sklopi po učnem načrtu za geografijo v gimnaziji (2026), npr. Geografija Evrope → Južna Evropa
export const themes = pgTable("themes", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  sortOrder: integer("sort_order").notNull(),
});

export const topics = pgTable("topics", {
  id: text("id").primaryKey(),
  themeId: text("theme_id")
    .notNull()
    .references(() => themes.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  sortOrder: integer("sort_order").notNull(),
  // Pogled zemljevida, ki ga frontend nastavi ob izbiri sklopa (npr. Europe, Asia, Slovenia)
  mapView: text("map_view").notNull(),
});

// Kako se odgovor točkuje: razdalja do točke, klik v državo, v območje (gorovje, otok) ali ob črto (reka)
// choice: izbira med ponujenimi odgovori, pravilni je v stolpcu answer
export const answerKind = pgEnum("answer_kind", ["point", "country", "area", "line", "choice"]);

export const questions = pgTable("questions", {
  // Brez samodejnega štetja, ker seed določi stalne številke vprašanj
  id: integer("id").primaryKey(),
  category: questionCategory("category").notNull(),
  prompt: text("prompt").notNull(),
  hint: text("hint").notNull(),
  fact: text("fact").notNull(),
  // Besedilni odgovor pri guess_country in pravilna možnost pri vprašanjih z izbiro
  answer: text("answer"),
  // Ponujeni odgovori pri vprašanjih z izbiro (vključno s pravilnim)
  options: text("options").array(),
  // Klimogram, starostna piramida, profil prsti ali označeno območje
  media: jsonb("media").$type<QuestionMedia>(),
  // Pravilni odgovor, ki ga API razkrije šele po oddanem odgovoru
  lng: doublePrecision("lng").notNull(),
  lat: doublePrecision("lat").notNull(),
  // Ime v world.geo.json, nastavljeno samo, ko je odgovor država
  country: text("country"),
  // Sklop učnega načrta; prazen samo pri vprašanjih za igro Ugotovi državo
  topicId: text("topic_id").references(() => topics.id, { onDelete: "set null" }),
  answerKind: answerKind("answer_kind").notNull().default("point"),
  // GeoJSON oblika pri odgovorih area in line, API jo razkrije šele po oddaji
  answerGeometry: jsonb("answer_geometry").$type<AnswerGeometry>(),
  // Snov, ki je obvezna samo za maturo (315 ur namesto 210)
  maturaOnly: boolean("matura_only").notNull().default(false),
});

export const guessCountries = pgTable("guess_countries", {
  // Brez samodejnega štetja, ker seed določi stalne številke držav
  id: integer("id").primaryKey(),
  name: text("name").notNull(),
  // Imena v world.geo.json, nekatere države so tam razdeljene na več delov
  mapCountries: text("map_countries").array().notNull(),
  // Druga sprejeta imena poleg name
  aliases: text("aliases").array().notNull().default(sql`'{}'::text[]`),
});

export const countryGuessGames = pgTable("country_guess_games", {
  id: uuid("id").primaryKey().defaultRandom(),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  // Nastavljen, dokler je igra začasno ustavljena
  pausedAt: timestamp("paused_at", { withTimezone: true }),
  // Skupen čas prejšnjih pavz, ki se ne šteje v čas igre
  pausedMs: integer("paused_ms").notNull().default(0),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
});

export const countryGuessRoundStatus = pgEnum("country_guess_round_status", ["pending", "correct", "skipped"]);

export const countryGuessRounds = pgTable(
  "country_guess_rounds",
  {
    gameId: uuid("game_id")
      .notNull()
      .references(() => countryGuessGames.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    countryId: integer("country_id")
      .notNull()
      .references(() => guessCountries.id, { onDelete: "cascade" }),
    status: countryGuessRoundStatus("status").notNull().default("pending"),
    // Pravilen ali zadnji napačen odgovor igralca
    lastAnswer: text("last_answer"),
  },
  (t) => [primaryKey({ columns: [t.gameId, t.position] })],
);

// practice: običajna igra po sklopu, review: ponavljanje napak, exam: preverjanje znanja s časovno omejitvijo,
// daily: dnevni izziv, ki je za vse dijake isti
export const sessionMode = pgEnum("session_mode", ["practice", "review", "exam", "daily"]);

// Ena odigrana igra prijavljenega uporabnika (sklop in po želji kategorija)
export const gameSessions = pgTable("game_sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  topicId: text("topic_id").references(() => topics.id, { onDelete: "set null" }),
  category: questionCategory("category"),
  mode: sessionMode("mode").notNull().default("practice"),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
  // Seštevki se posodobijo ob vsakem odgovoru, da zgodovina ne potrebuje dodatnega računanja
  points: integer("points").notNull().default(0),
  correctCount: integer("correct_count").notNull().default(0),
  answerCount: integer("answer_count").notNull().default(0),
});

export const answerCorrectness = pgEnum("answer_correctness", ["yes", "partially", "no"]);

// Vsak odgovor posebej, kar potrebujeta ponavljanje napak in napredek po sklopih
export const answers = pgTable(
  "answers",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => gameSessions.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    questionId: integer("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    correctness: answerCorrectness("correctness").notNull(),
    points: integer("points").notNull(),
    distanceKm: doublePrecision("distance_km"),
    answeredAt: timestamp("answered_at", { withTimezone: true }).notNull().defaultNow(),
  },
  // Na isto vprašanje se v eni igri šteje samo prvi odgovor
  (t) => [uniqueIndex("answers_session_question_idx").on(t.sessionId, t.questionId)],
);

// Stanje ponavljanja za vsako vprašanje, na katero je uporabnik že odgovoril
export const reviewItems = pgTable(
  "review_items",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    questionId: integer("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    // Predalček 1–5: višji pomeni bolje naučeno in redkejše ponavljanje
    box: integer("box").notNull(),
    dueAt: timestamp("due_at", { withTimezone: true }).notNull(),
    lastAnsweredAt: timestamp("last_answered_at", { withTimezone: true }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.questionId] })],
);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Question = typeof questions.$inferSelect;
export type NewQuestion = typeof questions.$inferInsert;
export type NewGuessCountry = typeof guessCountries.$inferInsert;
export type NewTheme = typeof themes.$inferInsert;
export type NewTopic = typeof topics.$inferInsert;
