-- OAuth state must not prevent teacher logout; deleting the bound session invalidates the flow.
ALTER TABLE google_oauth_states DROP CONSTRAINT google_oauth_states_session_hash_fkey;
ALTER TABLE google_oauth_states ADD CONSTRAINT google_oauth_states_session_hash_fkey FOREIGN KEY(session_hash) REFERENCES sessions(token_hash) ON DELETE CASCADE;
