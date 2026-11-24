-- Reversible list deletion; retain all rounds, answers, files and sessions.
ALTER TABLE activities ADD COLUMN deleted_at timestamptz;
CREATE INDEX activity_trash_owner ON activities(owner_id,deleted_at) WHERE class_id=id;
