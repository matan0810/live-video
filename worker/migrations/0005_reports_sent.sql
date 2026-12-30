-- How many reports were sent in a day by everyone together: a sum, for the daily limit
-- (shared/limits.ts), and nothing of what was sent or by whom. Gone when the day is (cleanup.ts).
CREATE TABLE reports_sent (
  day TEXT PRIMARY KEY,
  count INTEGER NOT NULL
);
