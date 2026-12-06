ALTER TABLE "assessments" ADD COLUMN "homework_id" uuid;--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "pin_used" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "last_login_at" timestamp with time zone;