CREATE TABLE "chat_log" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"asked_at" timestamp with time zone DEFAULT now() NOT NULL,
	"question" text NOT NULL,
	"tools" text DEFAULT '' NOT NULL,
	"input_tokens" integer DEFAULT 0 NOT NULL,
	"output_tokens" integer DEFAULT 0 NOT NULL,
	"ok" boolean
);
--> statement-breakpoint
ALTER TABLE "chat_log" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE INDEX "chat_log_user_asked_idx" ON "chat_log" USING btree ("user_id","asked_at");