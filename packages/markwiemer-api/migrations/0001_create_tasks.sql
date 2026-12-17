-- One row per todo task per user. Deleted tasks stay as tombstones so other devices learn about deletes.
CREATE TABLE tasks (
  user_iss TEXT NOT NULL,
  user_sub TEXT NOT NULL,
  id TEXT NOT NULL,
  -- Task JSON, opaque to the API. NULL for tombstones.
  data TEXT,
  -- Client time in ms since epoch, for last-write-wins
  updated_at INTEGER NOT NULL,
  deleted INTEGER NOT NULL DEFAULT 0,
  -- Per-user server revision, the sync cursor
  rev INTEGER NOT NULL,
  PRIMARY KEY (user_iss, user_sub, id)
);

CREATE INDEX tasks_user_rev ON tasks (user_iss, user_sub, rev);
