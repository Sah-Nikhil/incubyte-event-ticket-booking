CREATE TABLE request_limits (
  key text PRIMARY KEY,
  attempts integer NOT NULL,
  expires_at timestamptz NOT NULL
);
CREATE INDEX limit_expiry ON request_limits(expires_at);
