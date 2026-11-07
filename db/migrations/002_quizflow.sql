CREATE TABLE activities (
 id uuid PRIMARY KEY, owner_id uuid NOT NULL, name text NOT NULL,
 join_code text NOT NULL UNIQUE, phase text NOT NULL DEFAULT 'WAITING' CHECK(phase IN ('WAITING','ACTIVE','ENDED')),
 event_seq bigint NOT NULL DEFAULT 0, end_seq bigint,
 source bytea, source_hash text, source_name text, plan jsonb,
 mapping_confirmed boolean NOT NULL DEFAULT false, mapping_hash text,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE activity_groups (
 id uuid PRIMARY KEY, activity_id uuid NOT NULL REFERENCES activities(id), name text NOT NULL,
 password_hash text NOT NULL, password_cipher text NOT NULL,
 UNIQUE(activity_id,name), UNIQUE(activity_id,id)
);
CREATE TABLE questions (
 id uuid PRIMARY KEY, activity_id uuid NOT NULL REFERENCES activities(id), UNIQUE(activity_id,id)
);
CREATE TABLE sessions (
 token_hash text PRIMARY KEY, role text NOT NULL CHECK(role IN ('teacher','member')), owner_id uuid,
 activity_id uuid, group_id uuid, issued_at timestamptz NOT NULL DEFAULT now(), last_seen timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(activity_id,group_id) REFERENCES activity_groups(activity_id,id),
 CHECK((role='teacher' AND owner_id IS NOT NULL AND activity_id IS NULL AND group_id IS NULL)
 OR (role='member' AND owner_id IS NULL AND activity_id IS NOT NULL AND group_id IS NOT NULL))
);
CREATE TABLE submissions (
 id uuid PRIMARY KEY, activity_id uuid NOT NULL, question_id uuid NOT NULL, group_id uuid NOT NULL,
 request_id uuid NOT NULL, answers jsonb NOT NULL, event_seq bigint NOT NULL, rank integer NOT NULL CHECK(rank>0),
 accepted_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(activity_id,question_id) REFERENCES questions(activity_id,id),
 FOREIGN KEY(activity_id,group_id) REFERENCES activity_groups(activity_id,id),
 UNIQUE(activity_id,question_id,group_id), UNIQUE(activity_id,question_id,rank), UNIQUE(activity_id,event_seq)
);
CREATE TABLE activity_events (
 activity_id uuid NOT NULL REFERENCES activities(id), event_seq bigint NOT NULL, kind text NOT NULL,
 PRIMARY KEY(activity_id,event_seq)
);
CREATE TABLE login_failures (key text NOT NULL, occurred_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE login_blocks (key text PRIMARY KEY, until_at timestamptz NOT NULL);
CREATE INDEX login_failures_key_time ON login_failures(key,occurred_at);
CREATE FUNCTION protect_activity() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
 IF NOT(OLD.phase=NEW.phase OR (OLD.phase='WAITING' AND NEW.phase='ACTIVE') OR (OLD.phase='ACTIVE' AND NEW.phase='ENDED')) THEN RAISE EXCEPTION 'invalid phase'; END IF;
 IF OLD.phase<>'WAITING' AND (OLD.source_hash IS DISTINCT FROM NEW.source_hash OR OLD.source IS DISTINCT FROM NEW.source OR OLD.plan IS DISTINCT FROM NEW.plan OR OLD.mapping_hash IS DISTINCT FROM NEW.mapping_hash) THEN RAISE EXCEPTION 'mapping frozen'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER protect_activity_before_update BEFORE UPDATE ON activities FOR EACH ROW EXECUTE FUNCTION protect_activity();
CREATE FUNCTION immutable_submission() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'accepted submissions are immutable'; END $$;
CREATE TRIGGER immutable_submission_before_change BEFORE UPDATE OR DELETE ON submissions FOR EACH ROW EXECUTE FUNCTION immutable_submission();
