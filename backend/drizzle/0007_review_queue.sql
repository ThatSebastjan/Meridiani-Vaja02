CREATE TYPE "public"."session_mode" AS ENUM('practice', 'review');--> statement-breakpoint
CREATE TABLE "review_items" (
	"user_id" uuid NOT NULL,
	"question_id" integer NOT NULL,
	"box" integer NOT NULL,
	"due_at" timestamp with time zone NOT NULL,
	"last_answered_at" timestamp with time zone NOT NULL,
	CONSTRAINT "review_items_user_id_question_id_pk" PRIMARY KEY("user_id","question_id")
);
--> statement-breakpoint
ALTER TABLE "game_sessions" ADD COLUMN "mode" "session_mode" DEFAULT 'practice' NOT NULL;--> statement-breakpoint
ALTER TABLE "review_items" ADD CONSTRAINT "review_items_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_items" ADD CONSTRAINT "review_items_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
-- Odgovori, shranjeni pred uvedbo ponavljanja: zadnji odgovor določi začetni predalček
INSERT INTO "review_items" ("user_id", "question_id", "box", "due_at", "last_answered_at")
SELECT DISTINCT ON (a."user_id", a."question_id")
  a."user_id",
  a."question_id",
  1,
  CASE WHEN a."correctness" = 'yes' THEN a."answered_at" + interval '1 day' ELSE a."answered_at" END,
  a."answered_at"
FROM "answers" a
ORDER BY a."user_id", a."question_id", a."answered_at" DESC;
