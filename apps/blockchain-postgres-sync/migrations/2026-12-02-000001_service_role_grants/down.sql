DO $$
DECLARE
    r text;
BEGIN
    IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'dcc_pairs') THEN
        REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.pairs FROM dcc_pairs;
    END IF;

    FOREACH r IN ARRAY ARRAY['dcc_ro', 'dcc_pairs'] LOOP
        IF EXISTS (SELECT FROM pg_roles WHERE rolname = r) THEN
            EXECUTE format(
                'ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE SELECT ON TABLES FROM %I', r);
            EXECUTE format('REVOKE SELECT ON ALL TABLES IN SCHEMA public FROM %I', r);
            EXECUTE format('REVOKE USAGE ON SCHEMA public FROM %I', r);
        END IF;
    END LOOP;
END
$$;
