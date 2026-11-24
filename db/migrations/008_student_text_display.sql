-- Display-only override; do not unfreeze a round's mode, source or mapping.
-- Existing rounds retain their saved behavior until the teacher enables display.
ALTER TABLE activities ADD COLUMN student_text_enabled boolean;
