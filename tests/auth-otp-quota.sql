BEGIN;
DO $$
DECLARE
  subject text := repeat('a',64);
  another text := repeat('b',64);
  r integer;
BEGIN
  IF has_function_privilege('anon','public.consume_auth_otp_quota(text,text)','EXECUTE')
    OR has_function_privilege('authenticated','public.consume_auth_otp_quota(text,text)','EXECUTE')
    OR NOT has_function_privilege('service_role','public.consume_auth_otp_quota(text,text)','EXECUTE')
    OR has_table_privilege('service_role','public.auth_otp_counters','SELECT') THEN
    RAISE EXCEPTION 'Incorrect privileges';
  END IF;
  IF public.consume_auth_otp_quota(subject,'send') <> 0 OR public.consume_auth_otp_quota(subject,'send') < 58 THEN
    RAISE EXCEPTION 'Send cooldown failure';
  END IF;
  IF public.consume_auth_otp_quota(another,'send') <> 0 THEN RAISE EXCEPTION 'Subjects not isolated'; END IF;
  FOR i IN 1..5 LOOP
    IF public.consume_auth_otp_quota(subject,'verify') <> 0 THEN RAISE EXCEPTION 'Verification allowance failed'; END IF;
  END LOOP;
  IF public.consume_auth_otp_quota(subject,'verify') < 890 THEN RAISE EXCEPTION 'Verification limit not enforced'; END IF;
  UPDATE public.auth_otp_counters SET window_started_at = now() - interval '16 minutes'
    WHERE bucket = 'verify:' || subject;
  IF public.consume_auth_otp_quota(subject,'verify') <> 0 THEN RAISE EXCEPTION 'Verification window did not reset'; END IF;
  FOR i IN 1..3 LOOP
    UPDATE public.auth_otp_counters SET last_request_at = now() - interval '61 seconds' WHERE bucket = 'send:' || subject;
    IF public.consume_auth_otp_quota(subject,'send') <> 0 THEN RAISE EXCEPTION 'Resend window did not reset'; END IF;
  END LOOP;
  IF public.consume_auth_otp_quota(subject,'send') < 890 THEN RAISE EXCEPTION 'Send limit not enforced'; END IF;
  UPDATE public.auth_otp_counters SET request_count = 25 WHERE bucket = 'send:global';
  IF public.consume_auth_otp_quota(repeat('c',64),'send') < 3590 THEN RAISE EXCEPTION 'Global limit not enforced'; END IF;
  UPDATE public.auth_otp_counters SET window_started_at = now() - interval '61 minutes' WHERE bucket = 'send:global';
  r := public.consume_auth_otp_quota(repeat('c',64),'send');
  IF r <> 0 THEN RAISE EXCEPTION 'Global window did not reset'; END IF;
  BEGIN
    PERFORM public.consume_auth_otp_quota('raw phone','send');
    RAISE EXCEPTION 'Invalid bucket accepted';
  EXCEPTION WHEN invalid_parameter_value THEN NULL;
  END;
END $$;
SELECT 'PostgreSQL quota migration, grants, cooldown, limits and expiry passed.' AS result;
ROLLBACK;
