CREATE TYPE "public"."admin_role" AS ENUM('owner', 'finance', 'support');--> statement-breakpoint
CREATE TYPE "public"."collection_mode" AS ENUM('platform', 'school');--> statement-breakpoint
CREATE TYPE "public"."migration_status" AS ENUM('pending', 'up_to_date', 'failed');--> statement-breakpoint
CREATE TYPE "public"."school_status" AS ENUM('setting_up', 'live', 'suspended', 'archived');--> statement-breakpoint
CREATE TABLE "admin_audit_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_id" uuid,
	"action" text NOT NULL,
	"target_type" text NOT NULL,
	"target_id" text,
	"details" jsonb,
	"ip_address" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "admin_rate_limits" (
	"key" text PRIMARY KEY NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	"reset_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "admin_users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"name" text NOT NULL,
	"password_hash" text NOT NULL,
	"role" "admin_role" DEFAULT 'support' NOT NULL,
	"totp_secret_encrypted" text,
	"totp_enabled" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"session_version" integer DEFAULT 1 NOT NULL,
	"ip_allowlist" jsonb,
	"last_login_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fee_config_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"result_fee_pesewas" integer NOT NULL,
	"platform_share_pct" integer NOT NULL,
	"school_share_pct" integer NOT NULL,
	"currency" text DEFAULT 'GHS' NOT NULL,
	"effective_from_term_name" text,
	"changed_by_admin_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "school_payouts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"term_name" text NOT NULL,
	"amount_pesewas" integer NOT NULL,
	"reference" text NOT NULL,
	"paid_by_admin_id" uuid,
	"paid_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "school_settlements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"term_name" text NOT NULL,
	"expected_platform_pesewas" integer DEFAULT 0 NOT NULL,
	"paid_pesewas" integer DEFAULT 0 NOT NULL,
	"reference" text,
	"proof_url" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"settled_by_admin_id" uuid,
	"settled_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "schools" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"short_name" text NOT NULL,
	"domain" text,
	"deployment_url" text,
	"status" "school_status" DEFAULT 'setting_up' NOT NULL,
	"collection_mode" "collection_mode" DEFAULT 'platform' NOT NULL,
	"encrypted_connection_string" text,
	"paystack_subaccount_code" text,
	"subaccount_status" text DEFAULT 'not_configured',
	"settlement_bank" text,
	"settlement_account" text,
	"result_fee_pesewas" integer DEFAULT 15000 NOT NULL,
	"platform_share_pct" integer DEFAULT 55 NOT NULL,
	"school_share_pct" integer DEFAULT 45 NOT NULL,
	"currency" text DEFAULT 'GHS' NOT NULL,
	"contact_name" text,
	"contact_phone" text,
	"contact_email" text,
	"onboarding_step" integer DEFAULT 1 NOT NULL,
	"migration_status" "migration_status" DEFAULT 'pending' NOT NULL,
	"last_migrated_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "webhook_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"provider" text DEFAULT 'paystack' NOT NULL,
	"event_type" text NOT NULL,
	"reference" text NOT NULL,
	"school_id" uuid,
	"status" text DEFAULT 'processed' NOT NULL,
	"error_message" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "admin_audit_logs" ADD CONSTRAINT "admin_audit_logs_actor_id_admin_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fee_config_versions" ADD CONSTRAINT "fee_config_versions_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fee_config_versions" ADD CONSTRAINT "fee_config_versions_changed_by_admin_id_admin_users_id_fk" FOREIGN KEY ("changed_by_admin_id") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "school_payouts" ADD CONSTRAINT "school_payouts_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "school_payouts" ADD CONSTRAINT "school_payouts_paid_by_admin_id_admin_users_id_fk" FOREIGN KEY ("paid_by_admin_id") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "school_settlements" ADD CONSTRAINT "school_settlements_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "school_settlements" ADD CONSTRAINT "school_settlements_settled_by_admin_id_admin_users_id_fk" FOREIGN KEY ("settled_by_admin_id") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "admin_audit_actor_idx" ON "admin_audit_logs" USING btree ("actor_id");--> statement-breakpoint
CREATE INDEX "admin_audit_created_idx" ON "admin_audit_logs" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "admin_users_email_idx" ON "admin_users" USING btree ("email");--> statement-breakpoint
CREATE INDEX "fee_config_school_idx" ON "fee_config_versions" USING btree ("school_id");--> statement-breakpoint
CREATE INDEX "payouts_school_idx" ON "school_payouts" USING btree ("school_id");--> statement-breakpoint
CREATE INDEX "settlements_school_idx" ON "school_settlements" USING btree ("school_id");--> statement-breakpoint
CREATE UNIQUE INDEX "schools_slug_idx" ON "schools" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "schools_status_idx" ON "schools" USING btree ("status");--> statement-breakpoint
CREATE INDEX "schools_domain_idx" ON "schools" USING btree ("domain");--> statement-breakpoint
CREATE INDEX "webhook_events_ref_idx" ON "webhook_events" USING btree ("reference");--> statement-breakpoint
CREATE INDEX "webhook_events_created_idx" ON "webhook_events" USING btree ("created_at");