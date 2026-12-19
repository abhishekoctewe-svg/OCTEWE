-- Apply only to the dedicated, empty OCTEWE-STAGING project's app schema.
-- Existing production waitlist tables and policies are outside this procedure.
BEGIN;

CREATE TABLE public.waitlist (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email text NOT NULL UNIQUE,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT waitlist_normalized_email CHECK (
        char_length(email) <= 254
        AND email = lower(btrim(email))
        AND email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]{2,}$'
    )
);

ALTER TABLE public.waitlist ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.waitlist FROM PUBLIC, anon, authenticated, service_role;
GRANT INSERT (email) ON TABLE public.waitlist TO anon, authenticated;

CREATE POLICY staging_waitlist_insert ON public.waitlist
AS PERMISSIVE FOR INSERT TO anon, authenticated WITH CHECK (true);

COMMIT;
