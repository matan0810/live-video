-- Use of the site: on how many devices each thing happened in a day (shared/usage.ts). Sums
-- alone: no channel, account, address or device. Kept for 400 days (cleanup.ts).
CREATE TABLE uses (
  day TEXT NOT NULL,
  use TEXT NOT NULL,
  devices INTEGER NOT NULL,
  PRIMARY KEY (day, use)
);

-- The admin's message to every viewer: at most one, deleted when its time is over.
CREATE TABLE site_message (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  he TEXT NOT NULL,
  en TEXT,
  until INTEGER NOT NULL
);
