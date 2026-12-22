-- One like per device per creation. device_id is a random ID made by the browser.
CREATE TABLE IF NOT EXISTS creation_likes (
  creation_id TEXT NOT NULL,
  device_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (creation_id, device_id)
);
