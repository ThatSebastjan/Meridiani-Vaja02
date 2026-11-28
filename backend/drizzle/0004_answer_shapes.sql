CREATE TYPE "public"."answer_kind" AS ENUM('point', 'country', 'area', 'line');--> statement-breakpoint
ALTER TABLE "questions" ADD COLUMN "answer_kind" "answer_kind" DEFAULT 'point' NOT NULL;--> statement-breakpoint
ALTER TABLE "questions" ADD COLUMN "answer_geometry" jsonb;--> statement-breakpoint
-- Obstoječa vprašanja z državo se točkujejo po obrisu države
UPDATE "questions" SET "answer_kind" = 'country' WHERE "country" IS NOT NULL;
