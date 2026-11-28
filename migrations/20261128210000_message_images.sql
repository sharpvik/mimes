-- migrate:up
-- Images the founder attaches to an interview message or a panel question.
-- An image is uploaded as soon as it's picked, before the message exists, so
-- it starts unattached and is claimed by the message or round it's sent with.
CREATE TABLE attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  key text NOT NULL,
  content_type text NOT NULL,
  width int NOT NULL,
  height int NOT NULL,
  message_id bigint REFERENCES interview_messages(id) ON DELETE CASCADE,
  panel_round_id bigint REFERENCES panel_rounds(id) ON DELETE CASCADE,
  position smallint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (message_id IS NULL OR panel_round_id IS NULL)
);
CREATE INDEX attachments_message ON attachments (message_id) WHERE message_id IS NOT NULL;
CREATE INDEX attachments_panel_round ON attachments (panel_round_id) WHERE panel_round_id IS NOT NULL;
CREATE INDEX attachments_unclaimed ON attachments (project_id, created_at) WHERE message_id IS NULL AND panel_round_id IS NULL;

-- migrate:down
DROP TABLE attachments;
