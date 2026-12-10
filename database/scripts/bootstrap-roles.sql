\set ON_ERROR_STOP on
\getenv app_password DATABASE_PASSWORD
\getenv migration_password MIGRATION_PASSWORD

SELECT format('CREATE ROLE gowhere_app LOGIN PASSWORD %L', :'app_password')
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'gowhere_app')
\gexec
SELECT format('CREATE ROLE gowhere_migrate LOGIN PASSWORD %L', :'migration_password')
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'gowhere_migrate')
\gexec

REVOKE CREATE ON SCHEMA public FROM PUBLIC;
CREATE SCHEMA IF NOT EXISTS gowhere AUTHORIZATION gowhere_migrate;
GRANT USAGE ON SCHEMA gowhere TO gowhere_app;
