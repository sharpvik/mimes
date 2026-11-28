-- migrate:up

-- IF NOT EXISTS so databases created before migrations existed (the app used
-- to create its own tables) adopt this as their starting point. Later
-- migrations don't need it.

CREATE TABLE IF NOT EXISTS projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  business_idea text NOT NULL,
  region text NOT NULL,
  development_stage text NOT NULL,
  test_focus text[] NOT NULL DEFAULT '{}',
  analysis jsonb,
  analysis_error text,
  analysis_ms integer,
  segments_status text NOT NULL DEFAULT 'none',
  segments_error text,
  segments_started_at timestamptz,
  segments jsonb,
  panel_persona_ids uuid[] NOT NULL DEFAULT '{}',
  logo_key text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS personas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  rank integer NOT NULL,
  segment_id text NOT NULL,
  segment_name text NOT NULL,
  persona_name text NOT NULL,
  segment_type text NOT NULL DEFAULT 'Consumer',
  segment jsonb NOT NULL,
  preview jsonb,
  full_profile jsonb,
  full_status text NOT NULL DEFAULT 'none',
  full_error text,
  full_started_at timestamptz,
  portrait_key text,
  portrait_status text NOT NULL DEFAULT 'none',
  portrait_error text,
  portrait_started_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (project_id, segment_id)
);

CREATE TABLE IF NOT EXISTS interview_messages (
  id bigserial PRIMARY KEY,
  persona_id uuid NOT NULL REFERENCES personas(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user', 'persona')),
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS interview_messages_persona ON interview_messages (persona_id, id);

CREATE TABLE IF NOT EXISTS panel_rounds (
  id bigserial PRIMARY KEY,
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  question text NOT NULL,
  persona_ids uuid[] NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS panel_answers (
  round_id bigint NOT NULL REFERENCES panel_rounds(id) ON DELETE CASCADE,
  persona_id uuid NOT NULL REFERENCES personas(id) ON DELETE CASCADE,
  content text,
  error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (round_id, persona_id)
);

-- migrate:down

DROP TABLE panel_answers;
DROP TABLE panel_rounds;
DROP TABLE interview_messages;
DROP TABLE personas;
DROP TABLE projects;
