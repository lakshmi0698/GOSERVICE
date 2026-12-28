-- GoServices — initial schema (Cloudflare D1 / SQLite)
-- Apply with: npm run db:migrate:local   |   npm run db:migrate:remote
-- Never edit this file after it has been applied to production; add 0002_*.sql instead.

CREATE TABLE IF NOT EXISTS bookings (
  id                  TEXT PRIMARY KEY,                       -- UUID
  booking_reference   TEXT NOT NULL UNIQUE,                   -- e.g. GS-260131-K7M2QX
  idempotency_key     TEXT NOT NULL UNIQUE,                   -- makes client retries safe
  customer_name       TEXT NOT NULL,
  customer_phone      TEXT NOT NULL,                          -- normalised 10-digit
  customer_email      TEXT,
  service_id          TEXT NOT NULL,
  service_name        TEXT NOT NULL,
  property_type       TEXT NOT NULL,
  service_area        TEXT NOT NULL,
  customer_address    TEXT NOT NULL,
  preferred_date      TEXT NOT NULL,                          -- YYYY-MM-DD (IST)
  preferred_time_slot TEXT NOT NULL,                          -- e.g. 10-12
  customer_notes      TEXT,
  estimated_price     INTEGER,                                -- INR, from server-side config
  price_is_estimate   INTEGER NOT NULL DEFAULT 1 CHECK (price_is_estimate IN (0, 1)),
  consent_given_at    TEXT NOT NULL,                          -- ISO timestamp of privacy consent
  booking_status      TEXT NOT NULL DEFAULT 'PENDING'
    CHECK (booking_status IN ('PENDING','CONFIRMED','ASSIGNED','IN_PROGRESS','COMPLETED','CANCELLED')),
  created_at          TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at          TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE INDEX IF NOT EXISTS idx_bookings_phone      ON bookings (customer_phone);
CREATE INDEX IF NOT EXISTS idx_bookings_date       ON bookings (preferred_date);
CREATE INDEX IF NOT EXISTS idx_bookings_status     ON bookings (booking_status);
CREATE INDEX IF NOT EXISTS idx_bookings_created_at ON bookings (created_at);
CREATE INDEX IF NOT EXISTS idx_bookings_service    ON bookings (service_id);
CREATE INDEX IF NOT EXISTS idx_bookings_area       ON bookings (service_area);
