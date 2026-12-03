#!/bin/sh
# Runs once, when the database volume is first created. Passwords come from the environment, never from Git.
set -eu

psql -v ON_ERROR_STOP=1 -U postgres -d weblka \
  -v cms_pw="$CMS_DB_PASSWORD" -v analytics_pw="$ANALYTICS_DB_PASSWORD" <<'SQL'
-- Nobody but the named roles below may connect or create anything.
REVOKE ALL ON DATABASE weblka FROM PUBLIC;
REVOKE ALL ON SCHEMA public FROM PUBLIC;

-- The CMS owns its own schema and can touch nothing else.
CREATE ROLE cms LOGIN PASSWORD :'cms_pw';
-- CREATE lets its migrations make sure the schema exists; it gives no access to other schemas' contents.
GRANT CONNECT, CREATE ON DATABASE weblka TO cms;
CREATE SCHEMA cms AUTHORIZATION cms;

-- Visitor statistics: the same arrangement. The service asks for this extension when it first starts and
-- may not create it itself, so it is prepared here.
CREATE ROLE analytics LOGIN PASSWORD :'analytics_pw';
GRANT CONNECT ON DATABASE weblka TO analytics;
CREATE SCHEMA analytics AUTHORIZATION analytics;
CREATE EXTENSION IF NOT EXISTS pgcrypto SCHEMA analytics;
SQL

# Forms: tables, functions and the two roles with their narrow rights (apps/forms/sql/001_init.sql).
psql -v ON_ERROR_STOP=1 -U postgres -d weblka -f /sql/forms/001_init.sql

psql -v ON_ERROR_STOP=1 -U postgres -d weblka \
  -v api_pw="$FORMS_API_DB_PASSWORD" -v reader_pw="$FORMS_READER_DB_PASSWORD" <<'SQL'
ALTER ROLE forms_api LOGIN PASSWORD :'api_pw';
ALTER ROLE forms_reader LOGIN PASSWORD :'reader_pw';
GRANT CONNECT ON DATABASE weblka TO forms_api, forms_reader;
SQL
