-- How many requests failed through the server's own fault, by day: a number, and nothing of
-- what was asked or by whom. Kept for 30 days (cleanup.ts), read by the daily warning.
CREATE TABLE failures (
  day TEXT PRIMARY KEY,
  count INTEGER NOT NULL
);
