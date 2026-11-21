-- Retain every existing activity as its classroom's first round.
ALTER TABLE activities ADD COLUMN class_id uuid REFERENCES activities(id);
UPDATE activities SET class_id=id;
ALTER TABLE activities ADD COLUMN round_number integer NOT NULL DEFAULT 1 CHECK(round_number>0);
ALTER TABLE activities ADD COLUMN mode text NOT NULL DEFAULT 'speed' CHECK(mode IN ('speed','correctness'));
ALTER TABLE activities ADD COLUMN show_text boolean NOT NULL DEFAULT false;
ALTER TABLE activities ADD COLUMN released boolean NOT NULL DEFAULT true;
ALTER TABLE activities ADD COLUMN published boolean NOT NULL DEFAULT false;
ALTER TABLE activities ADD COLUMN published_result jsonb;
UPDATE activities SET published=true WHERE phase='ENDED';
CREATE UNIQUE INDEX classroom_round_number ON activities(class_id,round_number);
CREATE UNIQUE INDEX classroom_one_waiting ON activities(class_id) WHERE phase='WAITING';
CREATE UNIQUE INDEX classroom_one_active ON activities(class_id) WHERE phase='ACTIVE';
CREATE FUNCTION assign_classroom() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
 IF NEW.class_id IS NULL THEN NEW.class_id=NEW.id; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER assign_classroom_before_insert BEFORE INSERT ON activities FOR EACH ROW EXECUTE FUNCTION assign_classroom();
ALTER TABLE submissions DROP CONSTRAINT submissions_activity_id_group_id_fkey;
ALTER TABLE submissions ADD CONSTRAINT submissions_class_group_fkey FOREIGN KEY(group_id) REFERENCES activity_groups(id);
CREATE FUNCTION check_submission_classroom() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM activities a JOIN activity_groups g ON g.activity_id=a.class_id WHERE a.id=NEW.activity_id AND g.id=NEW.group_id) THEN RAISE EXCEPTION 'wrong classroom group'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER check_submission_classroom_before_insert BEFORE INSERT ON submissions FOR EACH ROW EXECUTE FUNCTION check_submission_classroom();
CREATE TABLE judgements (
 submission_id uuid NOT NULL REFERENCES submissions(id), part_id uuid NOT NULL,
 correct boolean NOT NULL, PRIMARY KEY(submission_id,part_id)
);
CREATE FUNCTION protect_judgement() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM submissions s JOIN activities a ON a.id=s.activity_id WHERE s.id=NEW.submission_id AND a.phase='ENDED' AND a.mode='correctness' AND NOT a.published AND EXISTS(SELECT 1 FROM jsonb_array_elements(a.plan->'questions') q,jsonb_array_elements(q->'parts') p WHERE q->>'id'=s.question_id::text AND p->>'id'=NEW.part_id::text)) THEN RAISE EXCEPTION 'judgement locked or wrong part'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER protect_judgement_before_change BEFORE INSERT OR UPDATE ON judgements FOR EACH ROW EXECUTE FUNCTION protect_judgement();
CREATE OR REPLACE FUNCTION protect_activity() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
 IF NOT(OLD.phase=NEW.phase OR (OLD.phase='WAITING' AND NEW.phase='ACTIVE') OR (OLD.phase='ACTIVE' AND NEW.phase='ENDED')) THEN RAISE EXCEPTION 'invalid phase'; END IF;
 IF OLD.phase<>'WAITING' AND (OLD.source_hash IS DISTINCT FROM NEW.source_hash OR OLD.source IS DISTINCT FROM NEW.source OR OLD.plan IS DISTINCT FROM NEW.plan OR OLD.mapping_hash IS DISTINCT FROM NEW.mapping_hash OR OLD.mode IS DISTINCT FROM NEW.mode OR OLD.show_text IS DISTINCT FROM NEW.show_text) THEN RAISE EXCEPTION 'round frozen'; END IF;
 IF OLD.published AND (NOT NEW.published OR OLD.published_result IS DISTINCT FROM NEW.published_result) THEN RAISE EXCEPTION 'publication frozen'; END IF;
 IF OLD.class_id IS DISTINCT FROM NEW.class_id OR OLD.round_number<>NEW.round_number THEN RAISE EXCEPTION 'round identity frozen'; END IF;
 RETURN NEW;
END $$;
