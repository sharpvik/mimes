-- migrate:up
-- How severe the project's problem is, scored by the engine against
-- complaints it finds online (POST /api/problem-severity/enhance). Runs after
-- each analysis, in the background, like segments.
ALTER TABLE projects
  ADD COLUMN severity jsonb,
  ADD COLUMN severity_status text NOT NULL DEFAULT 'none',
  ADD COLUMN severity_error text,
  ADD COLUMN severity_started_at timestamptz;

-- migrate:down
ALTER TABLE projects
  DROP COLUMN severity,
  DROP COLUMN severity_status,
  DROP COLUMN severity_error,
  DROP COLUMN severity_started_at;
