CREATE TABLE "themes" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"sort_order" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "topics" (
	"id" text PRIMARY KEY NOT NULL,
	"theme_id" text NOT NULL,
	"name" text NOT NULL,
	"sort_order" integer NOT NULL,
	"map_view" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "questions" ADD COLUMN "topic_id" text;--> statement-breakpoint
ALTER TABLE "questions" ADD COLUMN "matura_only" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "topics" ADD CONSTRAINT "topics_theme_id_themes_id_fk" FOREIGN KEY ("theme_id") REFERENCES "public"."themes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "questions" ADD CONSTRAINT "questions_topic_id_topics_id_fk" FOREIGN KEY ("topic_id") REFERENCES "public"."topics"("id") ON DELETE set null ON UPDATE no action;