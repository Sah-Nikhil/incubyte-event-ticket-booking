CREATE TABLE bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES accounts(id),
  event_id uuid NOT NULL REFERENCES events(id),
  tickets integer NOT NULL CHECK (tickets > 0),
  unit_price_paise integer NOT NULL CHECK (unit_price_paise >= 0),
  total_paise bigint GENERATED ALWAYS AS (unit_price_paise::bigint * tickets) STORED,
  booked_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled'))
);
CREATE INDEX booking_history ON bookings(user_id, booked_at DESC);
CREATE INDEX confirmed_bookings ON bookings(event_id) WHERE status='confirmed';
