CREATE TABLE "space" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"instructions" text DEFAULT '' NOT NULL,
	"suggested_questions" jsonb,
	"suggestions_key" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "space_document" (
	"space_id" uuid NOT NULL,
	"document_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"added_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "space_document_space_id_document_id_pk" PRIMARY KEY("space_id","document_id")
);
--> statement-breakpoint
ALTER TABLE "conversation" ADD COLUMN "space_id" uuid;--> statement-breakpoint
ALTER TABLE "message" ADD COLUMN "follow_ups" jsonb;--> statement-breakpoint
ALTER TABLE "document" ADD COLUMN "source_url" text;--> statement-breakpoint
ALTER TABLE "space" ADD CONSTRAINT "space_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "space_document" ADD CONSTRAINT "space_document_space_id_space_id_fk" FOREIGN KEY ("space_id") REFERENCES "public"."space"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "space_document" ADD CONSTRAINT "space_document_document_id_document_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."document"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "space_document" ADD CONSTRAINT "space_document_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "space_user_updated_idx" ON "space" USING btree ("user_id","updated_at");--> statement-breakpoint
CREATE INDEX "space_document_document_idx" ON "space_document" USING btree ("document_id");--> statement-breakpoint
CREATE INDEX "space_document_user_idx" ON "space_document" USING btree ("user_id");--> statement-breakpoint
ALTER TABLE "conversation" ADD CONSTRAINT "conversation_space_id_space_id_fk" FOREIGN KEY ("space_id") REFERENCES "public"."space"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "conversation_space_idx" ON "conversation" USING btree ("space_id");--> statement-breakpoint
-- Row Level Security, same policy as every other user table (see 0002).
ALTER TABLE "space" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "space" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "space_owner" ON "space"
  USING (user_id = current_setting('app.user_id', true) OR current_setting('app.system', true) = 'on')
  WITH CHECK (user_id = current_setting('app.user_id', true) OR current_setting('app.system', true) = 'on');--> statement-breakpoint
ALTER TABLE "space_document" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "space_document" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "space_document_owner" ON "space_document"
  USING (user_id = current_setting('app.user_id', true) OR current_setting('app.system', true) = 'on')
  WITH CHECK (user_id = current_setting('app.user_id', true) OR current_setting('app.system', true) = 'on');--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON "space", "space_document" TO viq_app;
