CREATE TABLE "user_settings" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"alert_mode" text DEFAULT 'now' NOT NULL,
	"last_daily_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "user_settings" ENABLE ROW LEVEL SECURITY;