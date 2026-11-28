-- migrate:up

-- Interviews keep their verbatim tail plus a running summary of everything
-- older, so a long conversation costs the same per turn as a short one.
ALTER TABLE personas ADD COLUMN interview_summary text;
ALTER TABLE personas ADD COLUMN interview_summary_through bigint;

-- A panel round's action points are pulled once, when its last answer lands.
ALTER TABLE panel_rounds ADD COLUMN points_status text NOT NULL DEFAULT 'none';

-- Token usage of every model call the app makes, for cost tracking.
CREATE TABLE ai_usage (
  id bigserial PRIMARY KEY,
  project_id uuid REFERENCES projects(id) ON DELETE SET NULL,
  kind text NOT NULL,
  model text NOT NULL,
  input_tokens integer NOT NULL,
  cached_tokens integer NOT NULL DEFAULT 0,
  output_tokens integer NOT NULL,
  reasoning_tokens integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ai_usage_project ON ai_usage (project_id, created_at);

-- What the founder should do about what they heard, collected as interviews
-- and panels happen. Each point keeps the quotes that back it.
CREATE TABLE action_points (
  id bigserial PRIMARY KEY,
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title text NOT NULL,
  detail text NOT NULL,
  category text NOT NULL,
  impact smallint NOT NULL CHECK (impact BETWEEN 1 AND 3),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'done', 'dismissed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX action_points_project ON action_points (project_id, status);

CREATE TABLE action_point_evidence (
  id bigserial PRIMARY KEY,
  action_point_id bigint NOT NULL REFERENCES action_points(id) ON DELETE CASCADE,
  persona_id uuid NOT NULL REFERENCES personas(id) ON DELETE CASCADE,
  quote text NOT NULL,
  message_id bigint REFERENCES interview_messages(id) ON DELETE SET NULL,
  panel_round_id bigint REFERENCES panel_rounds(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX action_point_evidence_point ON action_point_evidence (action_point_id);

-- migrate:down

DROP TABLE action_point_evidence;
DROP TABLE action_points;
DROP TABLE ai_usage;
ALTER TABLE panel_rounds DROP COLUMN points_status;
ALTER TABLE personas DROP COLUMN interview_summary_through;
ALTER TABLE personas DROP COLUMN interview_summary;
