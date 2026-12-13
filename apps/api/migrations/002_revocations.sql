CREATE TABLE revoked_sessions (
  id uuid PRIMARY KEY,
  expires_at timestamptz NOT NULL
);
