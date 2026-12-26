-- What was done in the admin area: when, what and to what. Who did it is not recorded, by the
-- owner's decision: no account and no name. Kept for a year or 1,000 lines (shared/limits.ts).
CREATE TABLE admin_log (
  id INTEGER PRIMARY KEY,
  at INTEGER NOT NULL,
  action TEXT NOT NULL,
  subject TEXT NOT NULL
);
