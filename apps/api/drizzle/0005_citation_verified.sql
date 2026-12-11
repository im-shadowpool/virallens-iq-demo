ALTER TABLE "citation" ADD COLUMN "verified" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "citation" ADD COLUMN "page_end" integer;