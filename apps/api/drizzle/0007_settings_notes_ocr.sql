CREATE TABLE "user_settings" (
	"user_id" text PRIMARY KEY NOT NULL,
	"answer_length" text DEFAULT 'balanced' NOT NULL,
	"rich_answers" boolean DEFAULT true NOT NULL,
	"follow_ups" boolean DEFAULT true NOT NULL,
	"language" text DEFAULT 'en' NOT NULL,
	"personal_instructions" text DEFAULT '' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "note" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"document_id" uuid NOT NULL,
	"version_id" uuid,
	"kind" text NOT NULL,
	"language" text DEFAULT 'en' NOT NULL,
	"title" text NOT NULL,
	"status" text DEFAULT 'generating' NOT NULL,
	"error" text,
	"content" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "message" ADD COLUMN "visual" jsonb;--> statement-breakpoint
ALTER TABLE "message" ADD COLUMN "research" jsonb;--> statement-breakpoint
ALTER TABLE "message" ADD COLUMN "mode" text DEFAULT 'documents' NOT NULL;--> statement-breakpoint
ALTER TABLE "document_version" ADD COLUMN "ocr_pages" integer;--> statement-breakpoint
ALTER TABLE "document_version" ADD COLUMN "notice" text;--> statement-breakpoint
ALTER TABLE "user_settings" ADD CONSTRAINT "user_settings_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "note" ADD CONSTRAINT "note_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "note" ADD CONSTRAINT "note_document_id_document_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."document"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "note" ADD CONSTRAINT "note_version_id_document_version_id_fk" FOREIGN KEY ("version_id") REFERENCES "public"."document_version"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "note_user_created_idx" ON "note" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "note_document_idx" ON "note" USING btree ("document_id");--> statement-breakpoint
-- Row Level Security, same policy as every other user table (see 0002).
ALTER TABLE "user_settings" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "user_settings" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "user_settings_owner" ON "user_settings"
  USING (user_id = current_setting('app.user_id', true) OR current_setting('app.system', true) = 'on')
  WITH CHECK (user_id = current_setting('app.user_id', true) OR current_setting('app.system', true) = 'on');--> statement-breakpoint
ALTER TABLE "note" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "note" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "note_owner" ON "note"
  USING (user_id = current_setting('app.user_id', true) OR current_setting('app.system', true) = 'on')
  WITH CHECK (user_id = current_setting('app.user_id', true) OR current_setting('app.system', true) = 'on');--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON "user_settings", "note" TO viq_app;
