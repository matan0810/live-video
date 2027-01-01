-- The links a signed-in person set for themselves: their own for channels of the list, and the
-- address and key of a server that gives more. Only they get them back (worker/src/sources.ts),
-- and they go with the account (me.ts). No row: nothing was set.
CREATE TABLE user_sources (
  user TEXT PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
  -- {"<channel id>": ["https://…"]}, as shared/userSources.ts checked it.
  overrides TEXT NOT NULL,
  provider_url TEXT,
  -- Encrypted with a key of the Worker's own (seal.ts).
  provider_token TEXT
);
