BEGIN;
DO $$
DECLARE
    account uuid := 'ca000000-0000-0000-0000-000000000001';
    initial_session uuid := 'cb000000-0000-0000-0000-000000000001';
    other_session uuid := 'cb000000-0000-0000-0000-000000000002';
    google_session uuid := 'cb000000-0000-0000-0000-000000000003';
    id text := 'email-fixture@example.invalid';
    code text := repeat('a', 64);
BEGIN
    INSERT INTO auth.users (id, email, email_confirmed_at, raw_user_meta_data) VALUES (account, id, now(), '{}');
    INSERT INTO auth.sessions (id, user_id) VALUES (initial_session, account), (other_session, account), (google_session, account);
    IF has_function_privilege('authenticated', 'public.octewe_confirm_signup_session(uuid,uuid,text)', 'EXECUTE')
       OR has_function_privilege('anon', 'public.octewe_issue_email_challenge(uuid,uuid,text,text,text)', 'EXECUTE')
       OR has_function_privilege('authenticated', 'public.consume_api_quota_verified_impl(text)', 'EXECUTE') THEN
        RAISE EXCEPTION 'A privileged verification function is exposed';
    END IF;
    PERFORM set_config('request.jwt.claims', json_build_object('sub', account, 'session_id', initial_session)::text, true);
    IF public.octewe_email_session_status() <> 'missing' THEN RAISE EXCEPTION 'An unverified session has access'; END IF;
    BEGIN
        PERFORM public.consume_api_quota('catalog_generate');
        RAISE EXCEPTION 'An unverified session used the quota';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
    IF public.octewe_issue_email_challenge(initial_session, account, id, 'password', code) <> 0
        OR public.octewe_issue_email_challenge(initial_session, account, id, 'password', code) < 58 THEN
        RAISE EXCEPTION 'Challenge or cooldown failed';
    END IF;
    IF public.octewe_redeem_email_challenge(other_session, account, id, 'password', code)
        OR public.octewe_redeem_email_challenge(initial_session, account, id, 'google', code)
        OR public.octewe_redeem_email_challenge(initial_session, account, 'wrong@example.invalid', 'password', code) THEN
        RAISE EXCEPTION 'A code was accepted in the wrong context';
    END IF;
    FOR i IN 1..5 LOOP
        IF public.octewe_redeem_email_challenge(initial_session, account, id, 'password', repeat('b', 64)) THEN
            RAISE EXCEPTION 'An incorrect code was accepted';
        END IF;
    END LOOP;
    IF public.octewe_redeem_email_challenge(initial_session, account, id, 'password', code) THEN
        RAISE EXCEPTION 'Attempt limit was bypassed';
    END IF;
    UPDATE public.octewe_email_sessions SET issued_at = clock_timestamp() - interval '6 minutes'
      WHERE session_id = initial_session;
    IF public.octewe_issue_email_challenge(initial_session, account, id, 'password', code) <> 0 THEN RAISE EXCEPTION 'Resend failed'; END IF;
    UPDATE public.octewe_email_sessions SET issued_at = clock_timestamp() - interval '6 minutes'
      WHERE session_id = initial_session;
    IF public.octewe_redeem_email_challenge(initial_session, account, id, 'password', code) THEN RAISE EXCEPTION 'Expired code was accepted'; END IF;
    IF public.octewe_issue_email_challenge(initial_session, account, id, 'password', code) <> 0
        OR NOT public.octewe_redeem_email_challenge(initial_session, account, id, 'password', code)
        OR public.octewe_redeem_email_challenge(initial_session, account, id, 'password', code) THEN
        RAISE EXCEPTION 'Single-use code failed';
    END IF;
    IF public.octewe_email_session_status() <> 'verified' OR NOT public.consume_api_quota('catalog_generate') THEN
        RAISE EXCEPTION 'Verified session cannot access workspace quota';
    END IF;
    PERFORM set_config('request.jwt.claims', json_build_object('sub', account, 'session_id', other_session)::text, true);
    IF public.octewe_email_session_status() <> 'missing' THEN RAISE EXCEPTION 'Verification leaked to another session'; END IF;
    IF NOT public.octewe_confirm_signup_session(other_session, account, id) THEN
        RAISE EXCEPTION 'Signup proof was not recorded';
    END IF;
    IF public.octewe_email_session_status() <> 'verified' THEN
        RAISE EXCEPTION 'Signup verification did not authorize its session';
    END IF;
    IF public.octewe_issue_email_challenge(google_session, account, id, 'google', code) <> 0
        OR NOT public.octewe_redeem_email_challenge(google_session, account, id, 'google', code) THEN
        RAISE EXCEPTION 'Google email verification failed';
    END IF;
    PERFORM set_config('request.jwt.claims', json_build_object('sub', account, 'session_id', google_session)::text, true);
    IF public.octewe_email_session_status() <> 'profile' THEN RAISE EXCEPTION 'Google profile check missing'; END IF;
    UPDATE auth.users AS u SET raw_user_meta_data = '{"full_name":"Email Fixture","contact_phone":"+12025550102"}' WHERE u.id = account;
    IF public.octewe_email_session_status() <> 'verified' THEN RAISE EXCEPTION 'Completed profile was rejected'; END IF;
    UPDATE auth.users AS u SET email = 'changed@example.invalid' WHERE u.id = account;
    IF public.octewe_email_session_status() <> 'missing' THEN RAISE EXCEPTION 'Proof survived an email change'; END IF;
    DELETE FROM auth.sessions AS s WHERE s.id = google_session;
    IF EXISTS (SELECT 1 FROM public.octewe_email_sessions WHERE session_id = google_session) THEN
        RAISE EXCEPTION 'Revoked session retained proof';
    END IF;
END
$$;
SELECT 'Email challenge, expiry, replay, profile and direct quota gates passed' AS result;
ROLLBACK;
