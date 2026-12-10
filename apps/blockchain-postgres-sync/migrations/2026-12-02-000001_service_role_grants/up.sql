-- Grants for the data-service roles (ECO-2119).
--
-- `dcc_ro` (data-service, read only) and `dcc_pairs` (the pairs daemon: read plus write of the
-- `pairs` table only) are created by the host bootstrap (infra terraform/scripts/bootstrap.sh).
-- Roles are cluster-wide and survive DROP DATABASE; grants and default privileges are per database
-- and do not, so a reset (infra runbooks/reset-bps-testnet.md) would otherwise leave the API with
-- "permission denied". Applying them here makes every migrated database correct.
--
-- Each role is optional: a database without it (local dev, CI) migrates unchanged.
DO $$
DECLARE
    r text;
BEGIN
    FOREACH r IN ARRAY ARRAY['dcc_ro', 'dcc_pairs'] LOOP
        IF EXISTS (SELECT FROM pg_roles WHERE rolname = r) THEN
            EXECUTE format('GRANT USAGE ON SCHEMA public TO %I', r);
            EXECUTE format('GRANT SELECT ON ALL TABLES IN SCHEMA public TO %I', r);
            -- Tables the migrating role creates later (the next migration, a re-created table).
            EXECUTE format(
                'ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO %I', r);
        END IF;
    END LOOP;

    IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'dcc_pairs') THEN
        GRANT INSERT, UPDATE, DELETE, TRUNCATE ON public.pairs TO dcc_pairs;
    END IF;
END
$$;
