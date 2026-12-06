-- Schema for the invitation site. Safe to re-run.

CREATE SCHEMA IF NOT EXISTS wedding;
SET search_path TO wedding, public;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- One row per guest. One invite admits one person.
CREATE TABLE IF NOT EXISTS guests (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code            text UNIQUE NOT NULL,
  name            text NOT NULL,
  email           text,
  phone           text,
  -- Where their day starts. Everything from here runs on.
  entry_point     text NOT NULL CHECK (entry_point IN ('church', 'reception', 'afterparty')),
  -- The after party detaches on its own: some guests are at the church and the
  -- reception and are not invited onward.
  afterparty      boolean NOT NULL DEFAULT true,
  rsvp            text NOT NULL DEFAULT 'pending' CHECK (rsvp IN ('pending', 'yes', 'no')),
  rsvp_events     text[] NOT NULL DEFAULT '{}',
  rsvp_at         timestamptz,
  invite_sent_at  timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS guests_entry_point_idx ON guests (entry_point);
CREATE INDEX IF NOT EXISTS guests_rsvp_idx ON guests (rsvp);

-- The gift list, editable by the couple without a rebuild.
CREATE TABLE IF NOT EXISTS gifts (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name        text NOT NULL,
  price       integer NOT NULL CHECK (price > 0),   -- naira, whole units
  note        text,
  model       text,                                  -- 3D model name, or null for list-only
  sort_order  integer NOT NULL DEFAULT 0,
  active      boolean NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- Money that actually arrived. Written only after Paystack confirms the
-- reference; the unique constraint makes the webhook idempotent.
CREATE TABLE IF NOT EXISTS contributions (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  gift_id       uuid REFERENCES gifts (id) ON DELETE SET NULL,
  amount        integer NOT NULL CHECK (amount > 0),
  giver_name    text,
  message       text,
  paystack_ref  text UNIQUE,
  status        text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'failed')),
  is_test       boolean NOT NULL DEFAULT true,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS contributions_gift_idx ON contributions (gift_id) WHERE status = 'paid';

-- One row per scan, including refusals and overrides.
CREATE TABLE IF NOT EXISTS checkins (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  guest_id   uuid REFERENCES guests (id) ON DELETE CASCADE,
  door       text NOT NULL CHECK (door IN ('church', 'reception', 'afterparty')),
  result     text NOT NULL CHECK (result IN ('admitted', 'refused')),
  override   boolean NOT NULL DEFAULT false,
  scanned_by text,
  at         timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS checkins_door_idx ON checkins (door, guest_id);

-- The two logins. Passwords are hashed here, replacing the ones currently
-- hardcoded in the front end.
CREATE TABLE IF NOT EXISTS staff (
  role           text PRIMARY KEY CHECK (role IN ('couple', 'usher')),
  username       text UNIQUE NOT NULL,
  password_hash  text NOT NULL,
  updated_at     timestamptz NOT NULL DEFAULT now()
);
