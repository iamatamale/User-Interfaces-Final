-- database schema, run on every server start by initDatabase()
-- use CREATE TABLE IF NOT EXISTS so re-running it doesn't fail or wipe data

CREATE TABLE IF NOT EXISTS song (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    songTitle TEXT NOT NULL,
    author TEXT NOT NULL,
    audioUrl TEXT NOT NULL UNIQUE,
    thumbnailUrl TEXT NOT NULL,
    videoId TEXT NOT NULL UNIQUE,
    duration INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS playlist (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    playlistTitle TEXT NOT NULL,
    thumbnailUrl TEXT,
    createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- links songs to playlists, rows are removed automatically when either side is deleted
CREATE TABLE IF NOT EXISTS playlist_song_reference (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    playlistId INTEGER NOT NULL REFERENCES playlist(id) ON DELETE CASCADE,
    songId INTEGER NOT NULL REFERENCES song(id) ON DELETE CASCADE,
    addedAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (playlistId, songId)
);
