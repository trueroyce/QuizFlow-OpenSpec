ALTER TABLE activities ADD COLUMN source_pending uuid;
CREATE TABLE google_clients (owner_id uuid PRIMARY KEY, configuration_cipher text NOT NULL, updated_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE google_connections (owner_id uuid PRIMARY KEY REFERENCES google_clients(owner_id), credentials_cipher text NOT NULL, updated_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE google_oauth_states (state_hash text PRIMARY KEY, owner_id uuid NOT NULL REFERENCES google_clients(owner_id), session_hash text NOT NULL REFERENCES sessions(token_hash), verifier_cipher text NOT NULL, expires_at timestamptz NOT NULL, consumed boolean NOT NULL DEFAULT false, cancelled boolean NOT NULL DEFAULT false, client_fingerprint text NOT NULL);
CREATE TABLE google_operations (
 id uuid PRIMARY KEY, activity_id uuid NOT NULL REFERENCES activities(id), owner_id uuid NOT NULL,
 kind text NOT NULL CHECK(kind IN ('snapshot','completed')), status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','verified','failed','unknown')),
 operation_key text NOT NULL, source_id text NOT NULL, folder_id text NOT NULL, copy_id text,
 copy_attempted boolean NOT NULL DEFAULT false, write_attempted boolean NOT NULL DEFAULT false,
 source_fingerprint text, frozen jsonb, expected_writes jsonb, mapping_hash text, error_code text,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(activity_id,kind,operation_key)
);
CREATE INDEX google_operations_activity ON google_operations(activity_id,kind,created_at);
CREATE TABLE google_sources (
 activity_id uuid PRIMARY KEY REFERENCES activities(id), operation_id uuid NOT NULL REFERENCES google_operations(id),
 original_id text NOT NULL, snapshot_id text NOT NULL, folder_id text NOT NULL, source_fingerprint text NOT NULL,
 derived_hash text NOT NULL, frozen jsonb NOT NULL, CHECK(original_id<>snapshot_id)
);
