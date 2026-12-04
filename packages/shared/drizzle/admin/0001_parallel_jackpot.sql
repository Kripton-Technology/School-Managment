CREATE TABLE "platform_payment_settings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"mode" text DEFAULT 'test' NOT NULL,
	"test_public_key" text,
	"test_secret_key_encrypted" text,
	"test_secret_key_masked" text,
	"live_public_key" text,
	"live_secret_key_encrypted" text,
	"live_secret_key_masked" text,
	"updated_by_admin_id" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "platform_payment_settings" ADD CONSTRAINT "platform_payment_settings_updated_by_admin_id_admin_users_id_fk" FOREIGN KEY ("updated_by_admin_id") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;