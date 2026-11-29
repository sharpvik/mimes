-- migrate:up
-- Complaints the severity run found online, matched to the personas who would
-- say them about their own lives (lib/complaint-runs.ts). Null until matched;
-- an empty array when none fit. They go with the persona when segments are
-- regenerated, and the new personas are matched again.
ALTER TABLE personas ADD COLUMN complaints jsonb;

-- migrate:down
ALTER TABLE personas DROP COLUMN complaints;
