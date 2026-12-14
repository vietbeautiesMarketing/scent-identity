CREATE TABLE IF NOT EXISTS creations (
  id TEXT PRIMARY KEY,
  room_id TEXT NOT NULL,
  creator_name TEXT NOT NULL,
  challenge_id TEXT,
  challenge_score INTEGER,
  created_at INTEGER NOT NULL,
  payload_json TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_creations_created_at
  ON creations (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_creations_challenge
  ON creations (challenge_id, challenge_score DESC);

