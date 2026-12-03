-- Forms database objects. Run once as the database owner (see docs/forms.md).
-- The API role (forms_api) gets EXECUTE on six functions and nothing else: it cannot read, update or delete rows.
-- Safe to run again: after an update of the code, run it once more as the database owner.

CREATE SCHEMA IF NOT EXISTS forms;

DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'forms_api') THEN
    CREATE ROLE forms_api NOLOGIN;  -- operations enable login and set the password outside Git
  END IF;
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'forms_reader') THEN
    CREATE ROLE forms_reader NOLOGIN;  -- used only by the registrations export tool
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS forms.registration (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at   timestamptz NOT NULL DEFAULT now(),
  delete_after timestamptz NOT NULL,
  locale       text NOT NULL CHECK (locale IN ('lt', 'en')),
  sealed       bytea NOT NULL  -- encrypted to the registrations public key; unreadable without the private key
);
CREATE INDEX IF NOT EXISTS registration_delete_after ON forms.registration (delete_after);

CREATE TABLE IF NOT EXISTS forms.newsletter_subscription (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at   timestamptz NOT NULL DEFAULT now(),
  email        text NOT NULL,
  lists        text[] NOT NULL CHECK (lists <@ ARRAY['applicants', 'readers', 'alumni']),
  locale       text NOT NULL CHECK (locale IN ('lt', 'en')),
  token_hash   bytea NOT NULL,
  confirmed_at timestamptz,
  delete_after timestamptz  -- set while unconfirmed; cleared on confirmation
);
CREATE UNIQUE INDEX IF NOT EXISTS newsletter_email ON forms.newsletter_subscription (lower(email));
CREATE INDEX IF NOT EXISTS newsletter_token ON forms.newsletter_subscription (token_hash);

CREATE TABLE IF NOT EXISTS forms.contact_message (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at   timestamptz NOT NULL DEFAULT now(),
  delete_after timestamptz NOT NULL,
  locale       text NOT NULL CHECK (locale IN ('lt', 'en')),
  topic        text NOT NULL CHECK (topic IN ('general', 'admissions', 'accessibility', 'other')),
  sealed       bytea NOT NULL  -- name, address and message, encrypted to the contact public key
);
CREATE INDEX IF NOT EXISTS contact_message_delete_after ON forms.contact_message (delete_after);

-- Service ratings are counts per day. There is no row per vote and nothing about the voter.
CREATE TABLE IF NOT EXISTS forms.service_rating (
  service text NOT NULL CHECK (service ~ '^[a-z0-9-]{1,60}$'),
  day     date NOT NULL,
  helpful boolean NOT NULL,
  votes   integer NOT NULL DEFAULT 0,
  PRIMARY KEY (service, day, helpful)
);

CREATE OR REPLACE FUNCTION forms.add_contact_message(p_locale text, p_topic text, p_sealed bytea, p_retention_days int)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = forms, pg_temp AS $$
  INSERT INTO forms.contact_message (locale, topic, sealed, delete_after)
  VALUES (p_locale, p_topic, p_sealed, now() + make_interval(days => p_retention_days));
$$;

CREATE OR REPLACE FUNCTION forms.add_rating(p_service text, p_helpful boolean)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = forms, pg_temp AS $$
  INSERT INTO forms.service_rating (service, day, helpful, votes)
  VALUES (p_service, (now() AT TIME ZONE 'Europe/Vilnius')::date, p_helpful, 1)
  ON CONFLICT (service, day, helpful) DO UPDATE SET votes = service_rating.votes + 1;
$$;

CREATE OR REPLACE FUNCTION forms.add_registration(p_locale text, p_sealed bytea, p_retention_days int)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = forms, pg_temp AS $$
  INSERT INTO forms.registration (locale, sealed, delete_after)
  VALUES (p_locale, p_sealed, now() + make_interval(days => p_retention_days));
$$;

CREATE OR REPLACE FUNCTION forms.add_newsletter_request(
  p_email text, p_lists text[], p_locale text, p_token_hash bytea, p_pending_days int
) RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = forms, pg_temp AS $$
  INSERT INTO forms.newsletter_subscription (email, lists, locale, token_hash, delete_after)
  VALUES (p_email, p_lists, p_locale, p_token_hash, now() + make_interval(days => p_pending_days))
  ON CONFLICT (lower(email)) DO UPDATE SET
    -- A confirmed subscriber keeps the lists they have; the new ones apply too once they confirm again.
    lists = CASE
      WHEN newsletter_subscription.confirmed_at IS NULL THEN EXCLUDED.lists
      ELSE ARRAY(SELECT DISTINCT unnest(newsletter_subscription.lists || EXCLUDED.lists))
    END,
    locale = EXCLUDED.locale,
    token_hash = EXCLUDED.token_hash,
    delete_after = CASE WHEN newsletter_subscription.confirmed_at IS NULL THEN EXCLUDED.delete_after END;
$$;

CREATE OR REPLACE FUNCTION forms.confirm_newsletter(p_token_hash bytea)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = forms, pg_temp AS $$
DECLARE n int;
BEGIN
  UPDATE forms.newsletter_subscription
     SET confirmed_at = COALESCE(confirmed_at, now()), delete_after = NULL
   WHERE token_hash = p_token_hash AND (delete_after IS NULL OR delete_after > now());
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n > 0;
END $$;

CREATE OR REPLACE FUNCTION forms.purge_expired()
RETURNS int LANGUAGE plpgsql SECURITY DEFINER SET search_path = forms, pg_temp AS $$
DECLARE a int; b int; c int;
BEGIN
  DELETE FROM forms.registration WHERE delete_after <= now();
  GET DIAGNOSTICS a = ROW_COUNT;
  DELETE FROM forms.newsletter_subscription WHERE confirmed_at IS NULL AND delete_after <= now();
  GET DIAGNOSTICS b = ROW_COUNT;
  DELETE FROM forms.contact_message WHERE delete_after <= now();
  GET DIAGNOSTICS c = ROW_COUNT;
  RETURN a + b + c;
END $$;

REVOKE ALL ON SCHEMA forms FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA forms FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA forms FROM PUBLIC;
GRANT USAGE ON SCHEMA forms TO forms_api, forms_reader;
GRANT EXECUTE ON FUNCTION forms.add_registration(text, bytea, int) TO forms_api;
GRANT EXECUTE ON FUNCTION forms.add_newsletter_request(text, text[], text, bytea, int) TO forms_api;
GRANT EXECUTE ON FUNCTION forms.confirm_newsletter(bytea) TO forms_api;
GRANT EXECUTE ON FUNCTION forms.purge_expired() TO forms_api;
GRANT SELECT ON forms.registration TO forms_reader;
GRANT EXECUTE ON FUNCTION forms.add_contact_message(text, text, bytea, int) TO forms_api;
GRANT EXECUTE ON FUNCTION forms.add_rating(text, boolean) TO forms_api;
GRANT SELECT ON forms.contact_message, forms.service_rating TO forms_reader;
