BEGIN;

CREATE TABLE public.api_usage_counters (
    user_id uuid NOT NULL
        REFERENCES auth.users(id) ON DELETE CASCADE,

    operation text NOT NULL
        CHECK (
            operation IN (
                'catalog_generate',
                'image_plan',
                'image_generate'
            )
        ),

    minute_bucket timestamptz NOT NULL,
    minute_count integer NOT NULL DEFAULT 0
        CHECK (minute_count >= 0),

    day_bucket date NOT NULL,
    day_count integer NOT NULL DEFAULT 0
        CHECK (day_count >= 0),

    updated_at timestamptz NOT NULL DEFAULT now(),

    PRIMARY KEY (user_id, operation)
);

ALTER TABLE public.api_usage_counters
ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.api_usage_counters
FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.consume_api_quota(
    p_operation text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user uuid := auth.uid();
    v_now timestamptz := clock_timestamp();
    v_minute timestamptz;
    v_day date;
    v_minute_limit integer;
    v_day_limit integer;
    v_allowed boolean;
BEGIN
    IF v_user IS NULL THEN
        RAISE EXCEPTION 'Authentication required'
            USING ERRCODE = '42501';
    END IF;

    CASE p_operation
        WHEN 'catalog_generate' THEN
            v_minute_limit := 5;
            v_day_limit := 100;

        WHEN 'image_plan' THEN
            v_minute_limit := 3;
            v_day_limit := 20;

        WHEN 'image_generate' THEN
            v_minute_limit := 10;
            v_day_limit := 50;

        ELSE
            RAISE EXCEPTION 'Invalid API operation'
                USING ERRCODE = '22023';
    END CASE;

    v_minute := date_trunc('minute', v_now);
    v_day := (v_now AT TIME ZONE 'UTC')::date;

    INSERT INTO public.api_usage_counters AS c (
        user_id,
        operation,
        minute_bucket,
        minute_count,
        day_bucket,
        day_count,
        updated_at
    )
    VALUES (
        v_user,
        p_operation,
        v_minute,
        1,
        v_day,
        1,
        v_now
    )
    ON CONFLICT (user_id, operation)
    DO UPDATE SET
        minute_bucket = GREATEST(
            c.minute_bucket, v_minute
        ),
        minute_count = CASE
            WHEN c.minute_bucket >= v_minute
                THEN c.minute_count + 1
            ELSE 1
        END,
        day_bucket = GREATEST(
            c.day_bucket, v_day
        ),
        day_count = CASE
            WHEN c.day_bucket >= v_day
                THEN c.day_count + 1
            ELSE 1
        END,
        updated_at = GREATEST(c.updated_at, v_now)
    WHERE
        (
            c.minute_bucket < v_minute
            OR c.minute_count < v_minute_limit
        )
        AND
        (
            c.day_bucket < v_day
            OR c.day_count < v_day_limit
        )
    RETURNING true INTO v_allowed;

    RETURN COALESCE(v_allowed, false);
END;
$$;

REVOKE ALL ON FUNCTION public.consume_api_quota(text)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.consume_api_quota(text)
TO authenticated;

COMMIT;
