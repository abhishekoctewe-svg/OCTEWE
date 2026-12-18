BEGIN;

CREATE TABLE public.auth_otp_counters (
    bucket text PRIMARY KEY,
    window_started_at timestamptz NOT NULL,
    request_count integer NOT NULL,
    last_request_at timestamptz NOT NULL
);

CREATE INDEX auth_otp_last_request_idx ON public.auth_otp_counters (last_request_at);

ALTER TABLE public.auth_otp_counters ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.auth_otp_counters FROM PUBLIC, anon, authenticated, service_role;

CREATE FUNCTION public.consume_auth_otp_quota(p_subject text, p_operation text)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_subject_bucket text;
    v_global_bucket text;
    v_global_limit integer;
    v_subject_limit integer;
    v_now timestamptz;
    v_subject public.auth_otp_counters%ROWTYPE;
    v_global public.auth_otp_counters%ROWTYPE;
    v_retry integer := 0;
BEGIN
    IF p_subject IS NULL OR p_subject !~ '^[0-9a-f]{64}$'
       OR p_operation IS NULL OR p_operation NOT IN ('send', 'verify') THEN
        RAISE EXCEPTION 'Invalid quota request' USING ERRCODE = '22023';
    END IF;

    -- Serialize each operation across instances. The lock order is always global, then subject.
    PERFORM pg_catalog.pg_advisory_xact_lock(483072, CASE WHEN p_operation = 'send' THEN 1 ELSE 2 END);
    v_now := pg_catalog.clock_timestamp();
    DELETE FROM public.auth_otp_counters WHERE
        bucket LIKE (p_operation || ':%') AND last_request_at < v_now - interval '1 day';

    v_global_bucket := p_operation || ':global';
    v_subject_bucket := p_operation || ':' || p_subject;
    v_global_limit := CASE WHEN p_operation = 'send' THEN 25 ELSE 150 END;
    v_subject_limit := CASE WHEN p_operation = 'send' THEN 4 ELSE 5 END;

    SELECT * INTO v_global FROM public.auth_otp_counters WHERE bucket = v_global_bucket;
    SELECT * INTO v_subject FROM public.auth_otp_counters WHERE bucket = v_subject_bucket;

    IF v_global.request_count >= v_global_limit AND v_global.window_started_at > v_now - interval '1 hour' THEN
        v_retry := greatest(v_retry, ceil(EXTRACT(EPOCH FROM v_global.window_started_at + interval '1 hour' - v_now))::integer);
    END IF;
    IF v_subject.request_count >= v_subject_limit AND v_subject.window_started_at > v_now - interval '15 minutes' THEN
        v_retry := greatest(v_retry, ceil(EXTRACT(EPOCH FROM v_subject.window_started_at + interval '15 minutes' - v_now))::integer);
    END IF;
    IF p_operation = 'send' AND v_subject.last_request_at > v_now - interval '60 seconds' THEN
        v_retry := greatest(v_retry, ceil(EXTRACT(EPOCH FROM v_subject.last_request_at + interval '60 seconds' - v_now))::integer);
    END IF;
    IF v_retry > 0 THEN RETURN v_retry; END IF;

    INSERT INTO public.auth_otp_counters AS c VALUES (v_global_bucket, v_now, 1, v_now)
    ON CONFLICT (bucket) DO UPDATE SET
        window_started_at = CASE WHEN c.window_started_at <= v_now - interval '1 hour' THEN v_now ELSE c.window_started_at END,
        request_count = CASE WHEN c.window_started_at <= v_now - interval '1 hour' THEN 1 ELSE c.request_count + 1 END,
        last_request_at = v_now;
    INSERT INTO public.auth_otp_counters AS c VALUES (v_subject_bucket, v_now, 1, v_now)
    ON CONFLICT (bucket) DO UPDATE SET
        window_started_at = CASE WHEN c.window_started_at <= v_now - interval '15 minutes' THEN v_now ELSE c.window_started_at END,
        request_count = CASE WHEN c.window_started_at <= v_now - interval '15 minutes' THEN 1 ELSE c.request_count + 1 END,
        last_request_at = v_now;
    RETURN 0;
END;
$$;

REVOKE ALL ON FUNCTION public.consume_auth_otp_quota(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_auth_otp_quota(text, text) TO service_role;

COMMIT;
