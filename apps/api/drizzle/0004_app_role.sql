-- Neon's owner role has BYPASSRLS, so policies never apply to it (found by an isolation test).
-- viq_app is a NOLOGIN role without BYPASSRLS. withUser() runs `SET LOCAL ROLE viq_app`
-- inside each transaction, so every user-data query is subject to Row Level Security.
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'viq_app') THEN
    CREATE ROLE viq_app NOLOGIN NOBYPASSRLS;
  END IF;
END
$$;--> statement-breakpoint
GRANT viq_app TO CURRENT_USER;--> statement-breakpoint
GRANT USAGE ON SCHEMA public TO viq_app;--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO viq_app;--> statement-breakpoint
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO viq_app;--> statement-breakpoint
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO viq_app;--> statement-breakpoint
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO viq_app;
