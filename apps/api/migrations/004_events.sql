CREATE TABLE events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE CHECK (code = upper(trim(code))),
  name text NOT NULL,
  venue text NOT NULL,
  category text NOT NULL,
  "startsAt" timestamptz NOT NULL,
  "basePricePaise" integer NOT NULL CHECK ("basePricePaise" BETWEEN 0 AND 1000000000),
  capacity integer NOT NULL CHECK (capacity >= 0),
  "seatsAvailable" integer NOT NULL CHECK ("seatsAvailable" BETWEEN 0 AND capacity),
  description text NOT NULL DEFAULT '',
  "imageUrl" text NOT NULL DEFAULT '',
  "dynamicPricing" boolean NOT NULL DEFAULT false
);
CREATE INDEX upcoming_events ON events ("startsAt");
