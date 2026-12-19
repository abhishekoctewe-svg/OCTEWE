-- Staging-only verification. All synthetic rows are rolled back.
BEGIN;

DO $$
DECLARE
    role_name text;
    object_name text;
BEGIN
    FOREACH object_name IN ARRAY ARRAY['api_usage_counters','auth_otp_counters','octewe_email_sessions','waitlist'] LOOP
        IF NOT EXISTS (
            SELECT FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
            WHERE n.nspname='public' AND c.relname=object_name AND c.relrowsecurity
        ) THEN RAISE EXCEPTION 'Expected RLS on %', object_name; END IF;
    END LOOP;

    FOREACH role_name IN ARRAY ARRAY['anon','authenticated'] LOOP
        FOREACH object_name IN ARRAY ARRAY['api_usage_counters','auth_otp_counters','octewe_email_sessions'] LOOP
            IF has_any_column_privilege(role_name, 'public.' || object_name, 'SELECT,INSERT,UPDATE,REFERENCES')
               OR has_table_privilege(role_name, 'public.' || object_name, 'DELETE,TRUNCATE') THEN
                RAISE EXCEPTION 'Direct access to private table % is granted', object_name;
            END IF;
        END LOOP;
        IF NOT has_column_privilege(role_name, 'public.waitlist', 'email', 'INSERT')
           OR has_column_privilege(role_name, 'public.waitlist', 'id', 'INSERT')
           OR has_column_privilege(role_name, 'public.waitlist', 'created_at', 'INSERT')
           OR has_any_column_privilege(role_name, 'public.waitlist', 'SELECT,UPDATE')
           OR has_table_privilege(role_name, 'public.waitlist', 'DELETE') THEN
            RAISE EXCEPTION 'Waitlist must allow email-only insertion';
        END IF;
    END LOOP;

    FOREACH object_name IN ARRAY ARRAY[
        'consume_auth_otp_quota(text,text)',
        'octewe_issue_email_challenge(uuid,uuid,text,text,text)',
        'octewe_redeem_email_challenge(uuid,uuid,text,text,text)',
        'octewe_confirm_signup_session(uuid,uuid,text)'
    ] LOOP
        IF has_function_privilege('anon', 'public.' || object_name, 'EXECUTE')
           OR has_function_privilege('authenticated', 'public.' || object_name, 'EXECUTE')
           OR NOT has_function_privilege('service_role', 'public.' || object_name, 'EXECUTE') THEN
            RAISE EXCEPTION 'Unexpected privileged RPC grants for %', object_name;
        END IF;
    END LOOP;

    IF has_function_privilege('anon','public.octewe_email_session_status()','EXECUTE')
       OR has_function_privilege('anon','public.consume_api_quota(text)','EXECUTE')
       OR NOT has_function_privilege('authenticated','public.octewe_email_session_status()','EXECUTE')
       OR NOT has_function_privilege('authenticated','public.consume_api_quota(text)','EXECUTE')
       OR has_function_privilege('authenticated','public.consume_api_quota_verified_impl(text)','EXECUTE')
       OR NOT EXISTS (
           SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='api_usage_counters'
           AND permissive='RESTRICTIVE' AND roles=ARRAY['authenticated']::name[]
           AND qual LIKE '%octewe_email_session_status%' AND with_check LIKE '%octewe_email_session_status%'
       ) THEN RAISE EXCEPTION 'Authenticated quota or proof grants differ from the intended gate'; END IF;
END
$$;

SET LOCAL ROLE anon;
INSERT INTO public.waitlist (email) VALUES ('staging-fixture@example.invalid');
DO $$
BEGIN
    BEGIN
        PERFORM email FROM public.waitlist;
        RAISE EXCEPTION 'Anonymous waitlist reads are exposed';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
END
$$;
RESET ROLE;

INSERT INTO auth.users (id,email,email_confirmed_at,raw_user_meta_data) VALUES
('cc000000-0000-0000-0000-000000000001','staging-a@example.invalid',now(),'{}'),
('cc000000-0000-0000-0000-000000000002','staging-b@example.invalid',now(),'{}');
INSERT INTO auth.sessions (id,user_id) VALUES
('cd000000-0000-0000-0000-000000000001','cc000000-0000-0000-0000-000000000001'),
('cd000000-0000-0000-0000-000000000002','cc000000-0000-0000-0000-000000000001'),
('cd000000-0000-0000-0000-000000000003','cc000000-0000-0000-0000-000000000002');
SET LOCAL ROLE service_role;
DO $$
BEGIN
    IF NOT public.octewe_confirm_signup_session(
        'cd000000-0000-0000-0000-000000000001',
        'cc000000-0000-0000-0000-000000000001',
        'staging-a@example.invalid'
    ) THEN RAISE EXCEPTION 'The service role could not grant session proof'; END IF;
END
$$;
RESET ROLE;

SET LOCAL ROLE authenticated;
DO $$
DECLARE
    account_a text := 'cc000000-0000-0000-0000-000000000001';
    account_b text := 'cc000000-0000-0000-0000-000000000002';
    proof_session text := 'cd000000-0000-0000-0000-000000000001';
BEGIN
    PERFORM set_config('request.jwt.claims',json_build_object('sub',account_a,'session_id',proof_session)::text,true);
    IF public.octewe_email_session_status() <> 'verified'
       OR NOT public.consume_api_quota('catalog_generate') THEN
        RAISE EXCEPTION 'The verified session was blocked';
    END IF;
    PERFORM set_config('request.jwt.claims',json_build_object(
        'sub',account_a,'session_id','cd000000-0000-0000-0000-000000000002')::text,true);
    IF public.octewe_email_session_status() <> 'missing' THEN RAISE EXCEPTION 'Proof crossed sessions'; END IF;
    PERFORM set_config('request.jwt.claims',json_build_object('sub',account_b,'session_id',proof_session)::text,true);
    IF public.octewe_email_session_status() <> 'missing' THEN RAISE EXCEPTION 'Proof crossed accounts'; END IF;
    PERFORM set_config('request.jwt.claims',json_build_object(
        'sub',account_b,'session_id','cd000000-0000-0000-0000-000000000003')::text,true);
    BEGIN
        PERFORM public.consume_api_quota('catalog_generate');
        RAISE EXCEPTION 'An unverified account used the application quota';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
END
$$;
RESET ROLE;

SELECT 'Explicit API grants, RLS, privileged RPCs, and account/session isolation passed.';
ROLLBACK;
