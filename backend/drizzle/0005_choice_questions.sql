ALTER TYPE "public"."answer_kind" ADD VALUE 'choice';--> statement-breakpoint
ALTER TYPE "public"."question_category" ADD VALUE 'climate';--> statement-breakpoint
ALTER TYPE "public"."question_category" ADD VALUE 'soils';--> statement-breakpoint
ALTER TYPE "public"."question_category" ADD VALUE 'population';--> statement-breakpoint
ALTER TYPE "public"."question_category" ADD VALUE 'concepts';--> statement-breakpoint
ALTER TABLE "questions" ADD COLUMN "options" text[];--> statement-breakpoint
ALTER TABLE "questions" ADD COLUMN "media" jsonb;