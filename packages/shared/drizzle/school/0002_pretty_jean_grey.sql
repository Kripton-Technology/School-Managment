ALTER TABLE "school_profile" ALTER COLUMN "primary_color" SET DEFAULT '#0A2B3D';--> statement-breakpoint
ALTER TABLE "students" ALTER COLUMN "must_change_pin" SET DEFAULT true;--> statement-breakpoint
ALTER TABLE "school_profile" ADD COLUMN "accent_color" text DEFAULT '#E8A838' NOT NULL;