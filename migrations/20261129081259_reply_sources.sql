-- migrate:up
-- The complaints a reply retells (lib/complaints.ts), kept with the reply so
-- the chat can show where it came from. A copy, not a reference: complaints
-- are matched again when the score or the profile changes, and a message
-- keeps what it was actually based on. Null when it drew on none.
ALTER TABLE interview_messages ADD COLUMN sources jsonb;
ALTER TABLE panel_answers ADD COLUMN sources jsonb;

-- migrate:down
ALTER TABLE panel_answers DROP COLUMN sources;
ALTER TABLE interview_messages DROP COLUMN sources;
