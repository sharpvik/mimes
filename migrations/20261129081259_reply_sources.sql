-- migrate:up
-- The complaints a reply retells (lib/complaints.ts), kept with the reply so
-- the chat can show where it came from. A copy, not a reference: complaints
-- are matched again when the score or the profile changes, and a message
-- keeps what it was actually based on. Null when it drew on none.
ALTER TABLE interview_messages ADD COLUMN sources jsonb;
ALTER TABLE panel_answers ADD COLUMN sources jsonb;

-- A quote now goes to one persona, not to everyone it fits. Clearing the old
-- matches has them made again the next time a persona, interview or panel is opened.
UPDATE personas SET complaints = NULL;
UPDATE projects SET complaints_started_at = NULL;

-- migrate:down
ALTER TABLE panel_answers DROP COLUMN sources;
ALTER TABLE interview_messages DROP COLUMN sources;
