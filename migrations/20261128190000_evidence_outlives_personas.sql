-- migrate:up
-- Regenerating segments replaces every persona. Quotes behind action points
-- keep the speaker's name instead of disappearing with the persona.
ALTER TABLE action_point_evidence ADD COLUMN persona_name text;
UPDATE action_point_evidence e SET persona_name = p.persona_name FROM personas p WHERE p.id = e.persona_id;
ALTER TABLE action_point_evidence ALTER COLUMN persona_name SET NOT NULL;
ALTER TABLE action_point_evidence ALTER COLUMN persona_id DROP NOT NULL;
ALTER TABLE action_point_evidence DROP CONSTRAINT action_point_evidence_persona_id_fkey;
ALTER TABLE action_point_evidence ADD CONSTRAINT action_point_evidence_persona_id_fkey
  FOREIGN KEY (persona_id) REFERENCES personas(id) ON DELETE SET NULL;

-- migrate:down
DELETE FROM action_point_evidence WHERE persona_id IS NULL;
ALTER TABLE action_point_evidence DROP CONSTRAINT action_point_evidence_persona_id_fkey;
ALTER TABLE action_point_evidence ADD CONSTRAINT action_point_evidence_persona_id_fkey
  FOREIGN KEY (persona_id) REFERENCES personas(id) ON DELETE CASCADE;
ALTER TABLE action_point_evidence ALTER COLUMN persona_id SET NOT NULL;
ALTER TABLE action_point_evidence DROP COLUMN persona_name;
