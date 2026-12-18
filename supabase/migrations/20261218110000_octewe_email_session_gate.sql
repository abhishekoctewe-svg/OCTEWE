BEGIN;

CREATE TABLE public.octewe_email_sessions (
    session_id uuid PRIMARY KEY REFERENCES auth.sessions(id) ON DELETE CASCADE,
    user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    email text NOT NULL,
    operation text NOT NULL CHECK (operation IN ('signup', 'password', 'google')),
    code_digest text,
    issued_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    attempts smallint NOT NULL DEFAULT 0,
    verified_at timestamptz
);

ALTER TABLE public.octewe_email_sessions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.octewe_email_sessions FROM PUBLIC, anon, authenticated, service_role;

CREATE FUNCTION public.octewe_email_session_status()
RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
    SELECT COALESCE((
        SELECT CASE
            WHEN verification.verified_at IS NULL THEN 'pending'
            WHEN verification.operation = 'google' AND NOT (
                COALESCE(NULLIF(btrim(u.raw_user_meta_data->>'full_name'), ''),
                         NULLIF(btrim(u.raw_user_meta_data->>'name'), ''), '') <> ''
                AND (COALESCE(u.raw_user_meta_data->>'contact_phone', '') ~ '^\+[1-9][0-9]{7,14}$'
                     OR (u.phone_confirmed_at IS NOT NULL AND COALESCE(u.phone, '') <> ''))
            ) THEN 'profile'
            ELSE 'verified' END
        FROM public.octewe_email_sessions AS verification
        JOIN auth.sessions AS s ON s.id = verification.session_id AND s.user_id = verification.user_id
        JOIN auth.users AS u ON u.id = verification.user_id
        WHERE verification.session_id = CASE
                  WHEN auth.jwt()->>'session_id' ~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
                  THEN (auth.jwt()->>'session_id')::uuid END
          AND verification.user_id = auth.uid()
          AND lower(u.email) = verification.email
          AND u.email_confirmed_at IS NOT NULL
    ), 'missing')
$$;
REVOKE ALL ON FUNCTION public.octewe_email_session_status() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.octewe_email_session_status() TO authenticated;

CREATE FUNCTION public.octewe_issue_email_challenge(p_session uuid, p_user uuid, p_email text, p_operation text, p_digest text)
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
    existing public.octewe_email_sessions%ROWTYPE;
    current_time_value timestamptz;
BEGIN
    IF p_operation IS NULL OR p_operation NOT IN ('password', 'google')
       OR p_digest IS NULL OR p_digest !~ '^[0-9a-f]{64}$' THEN RETURN -1; END IF;
    PERFORM 1 FROM auth.sessions AS s JOIN auth.users AS u ON u.id = s.user_id
    WHERE s.id = p_session AND u.id = p_user AND lower(u.email) = p_email AND u.email_confirmed_at IS NOT NULL
    FOR UPDATE OF s;
    IF NOT FOUND THEN RETURN -1; END IF;
    SELECT * INTO existing FROM public.octewe_email_sessions WHERE session_id = p_session FOR UPDATE;
    current_time_value := clock_timestamp();
    IF existing.session_id IS NOT NULL THEN
        IF existing.verified_at IS NOT NULL OR existing.email <> p_email OR existing.operation <> p_operation THEN RETURN -1; END IF;
        IF existing.issued_at > current_time_value - interval '60 seconds' THEN
            RETURN ceil(EXTRACT(epoch FROM existing.issued_at + interval '60 seconds' - current_time_value))::integer;
        END IF;
    END IF;
    INSERT INTO public.octewe_email_sessions (session_id, user_id, email, operation, code_digest, issued_at)
    VALUES (p_session, p_user, p_email, p_operation, p_digest, current_time_value)
    ON CONFLICT (session_id) DO UPDATE SET code_digest = EXCLUDED.code_digest, issued_at = EXCLUDED.issued_at, attempts = 0;
    RETURN 0;
END
$$;

CREATE FUNCTION public.octewe_redeem_email_challenge(p_session uuid, p_user uuid, p_email text, p_operation text, p_digest text)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
    existing public.octewe_email_sessions%ROWTYPE;
BEGIN
    SELECT verification.* INTO existing
    FROM public.octewe_email_sessions AS verification
    JOIN auth.sessions AS s ON s.id = verification.session_id AND s.user_id = p_user
    JOIN auth.users AS u ON u.id = p_user AND lower(u.email) = p_email AND u.email_confirmed_at IS NOT NULL
    WHERE verification.session_id = p_session AND verification.user_id = p_user
      AND verification.email = p_email AND verification.operation = p_operation
    FOR UPDATE OF verification;
    IF NOT FOUND OR existing.verified_at IS NOT NULL OR existing.attempts >= 5
       OR existing.issued_at <= clock_timestamp() - interval '5 minutes' THEN RETURN false; END IF;
    IF existing.code_digest IS NULL OR p_digest IS NULL OR existing.code_digest <> p_digest THEN
        UPDATE public.octewe_email_sessions SET attempts = attempts + 1 WHERE session_id = p_session;
        RETURN false;
    END IF;
    UPDATE public.octewe_email_sessions SET verified_at = clock_timestamp(), code_digest = NULL WHERE session_id = p_session;
    RETURN true;
END
$$;

CREATE FUNCTION public.octewe_confirm_signup_session(p_session uuid, p_user uuid, p_email text)
RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path = ''
AS $$
    WITH granted AS (
        INSERT INTO public.octewe_email_sessions (session_id, user_id, email, operation, verified_at)
        SELECT s.id, u.id, lower(u.email), 'signup', clock_timestamp()
        FROM auth.sessions AS s JOIN auth.users AS u ON u.id = s.user_id
        WHERE s.id = p_session AND u.id = p_user AND lower(u.email) = p_email AND u.email_confirmed_at IS NOT NULL
        ON CONFLICT DO NOTHING RETURNING 1
    ) SELECT EXISTS(SELECT 1 FROM granted)
$$;

REVOKE ALL ON FUNCTION public.octewe_issue_email_challenge(uuid, uuid, text, text, text),
    public.octewe_redeem_email_challenge(uuid, uuid, text, text, text),
    public.octewe_confirm_signup_session(uuid, uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.octewe_issue_email_challenge(uuid, uuid, text, text, text),
    public.octewe_redeem_email_challenge(uuid, uuid, text, text, text),
    public.octewe_confirm_signup_session(uuid, uuid, text) TO service_role;

CREATE POLICY octewe_usage_requires_email_verification
ON public.api_usage_counters AS RESTRICTIVE TO authenticated
USING ((SELECT public.octewe_email_session_status()) = 'verified')
WITH CHECK ((SELECT public.octewe_email_session_status()) = 'verified');

ALTER FUNCTION public.consume_api_quota(text) RENAME TO consume_api_quota_verified_impl;
REVOKE ALL ON FUNCTION public.consume_api_quota_verified_impl(text) FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.consume_api_quota(p_operation text)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
    IF public.octewe_email_session_status() <> 'verified' THEN
        RAISE EXCEPTION 'Email verification required' USING ERRCODE = '42501';
    END IF;
    RETURN public.consume_api_quota_verified_impl(p_operation);
END
$$;
REVOKE ALL ON FUNCTION public.consume_api_quota(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.consume_api_quota(text) TO authenticated;

COMMIT;
