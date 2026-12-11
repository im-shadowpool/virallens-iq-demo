-- Row Level Security: the database's own lock on user data (second to the app's userId filters).
-- The API sets `app.user_id` at the start of every transaction (see src/db/with-user.ts).
-- A row is visible or writable only when its user_id matches. No setting = no rows.
-- FORCE makes the policy apply to the table owner too (the role the API connects as).
-- `app.system` = 'on' is set only by trusted maintenance jobs (e.g. the orphan-file sweep).
ALTER TABLE "document" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "document" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "document_owner" ON "document"
  USING (user_id = current_setting('app.user_id', true) OR current_setting('app.system', true) = 'on')
  WITH CHECK (user_id = current_setting('app.user_id', true) OR current_setting('app.system', true) = 'on');--> statement-breakpoint
ALTER TABLE "document_version" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "document_version" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "document_version_owner" ON "document_version"
  USING (user_id = current_setting('app.user_id', true) OR current_setting('app.system', true) = 'on')
  WITH CHECK (user_id = current_setting('app.user_id', true) OR current_setting('app.system', true) = 'on');--> statement-breakpoint
ALTER TABLE "chunk" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "chunk" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "chunk_owner" ON "chunk"
  USING (user_id = current_setting('app.user_id', true) OR current_setting('app.system', true) = 'on')
  WITH CHECK (user_id = current_setting('app.user_id', true) OR current_setting('app.system', true) = 'on');--> statement-breakpoint
ALTER TABLE "conversation" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "conversation" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "conversation_owner" ON "conversation"
  USING (user_id = current_setting('app.user_id', true) OR current_setting('app.system', true) = 'on')
  WITH CHECK (user_id = current_setting('app.user_id', true) OR current_setting('app.system', true) = 'on');--> statement-breakpoint
ALTER TABLE "message" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "message" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "message_owner" ON "message"
  USING (user_id = current_setting('app.user_id', true) OR current_setting('app.system', true) = 'on')
  WITH CHECK (user_id = current_setting('app.user_id', true) OR current_setting('app.system', true) = 'on');--> statement-breakpoint
ALTER TABLE "citation" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "citation" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "citation_owner" ON "citation"
  USING (user_id = current_setting('app.user_id', true) OR current_setting('app.system', true) = 'on')
  WITH CHECK (user_id = current_setting('app.user_id', true) OR current_setting('app.system', true) = 'on');
