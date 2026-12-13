# Use PostgreSQL across environments

Use Supabase for managed PostgreSQL. Express owns the REST API, authorization and booking transactions. Only the API connects to the database. Use separate databases for development and production, and isolate automated tests from both.

SQLite would simplify setup, but its single writer would serialize competing bookings differently. Using PostgreSQL for tests and deployment lets us exercise the same transaction behavior when two users request the last seat. Local reviewers can use a standard PostgreSQL connection without a Supabase account.
