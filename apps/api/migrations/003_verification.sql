ALTER TABLE accounts
  ADD COLUMN verification_hash text UNIQUE,
  ADD COLUMN verification_expires timestamptz;
