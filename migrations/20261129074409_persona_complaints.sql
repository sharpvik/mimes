-- migrate:up
-- Complaints the severity run found online, matched to the personas who would
-- say them about their own lives (lib/complaint-runs.ts). Null until matched;
-- an empty array when none fit. They go with the persona when segments are
-- regenerated, and the new personas are matched again.
ALTER TABLE personas ADD COLUMN complaints jsonb;
-- When a match last started for personas that had none: projects scored
-- before this column existed, and matches that failed, are retried from it.
ALTER TABLE projects ADD COLUMN complaints_started_at timestamptz;

-- migrate:down
ALTER TABLE projects DROP COLUMN complaints_started_at;
ALTER TABLE personas DROP COLUMN complaints;
