// playlist logic used by the routes, no fastify/http code in here
import type { Playlist, NewPlaylist, UpdatePlaylistDto, PlaylistSongReference } from "./playlist-types.ts";
import type { Song } from "../songs/song-types.ts";
import { findOne as findSong } from "../songs/song-service.ts";
import { db } from "../db/database.ts";
import { NotFoundError, ConflictError } from "../utils/errors.ts";

// playlist columns plus songCount and totalDuration, counted from the links each time
// so they can never get out of sync when songs are added, removed or deleted
const SELECT_PLAYLIST = `
    SELECT playlist.*,
        COUNT(song.id) AS songCount,
        COALESCE(SUM(song.duration), 0) AS totalDuration
    FROM playlist
    LEFT JOIN playlist_song_reference ref ON ref.playlistId = playlist.id
    LEFT JOIN song ON song.id = ref.songId
`

// throws NotFoundError if no playlist has that id
export function findOne(id : number): Playlist {
    const playlist = db.prepare(`${SELECT_PLAYLIST} WHERE playlist.id = ? GROUP BY playlist.id`).get(id) as Playlist | undefined

    if (!playlist) {
        throw new NotFoundError(`Playlist ${id} not found`)
    }

    return playlist
}

// returns [] when there are no playlists
export function findAll(): Playlist[] {
    return db.prepare(`${SELECT_PLAYLIST} GROUP BY playlist.id`).all() as Playlist[]
}

// songs in the playlist in the order they were added
// an empty playlist returns [], only a missing playlist throws
export function getSongs(id : number): Song[] {
    findOne(id)

    return db.prepare(`
        SELECT song.* FROM song
        JOIN playlist_song_reference ref ON ref.songId = song.id
        WHERE ref.playlistId = ?
        ORDER BY ref.addedAt, ref.id
    `).all(id) as Song[]
}

// inserts a playlist and returns it with its new id and createdAt
export function createPlaylist(playlist : NewPlaylist): Playlist {
    const result = db.prepare(`
        INSERT INTO playlist (playlistTitle, thumbnailUrl)
        VALUES (@playlistTitle, @thumbnailUrl)
    `).run({
        playlistTitle: playlist.playlistTitle,
        thumbnailUrl: playlist.thumbnailUrl ?? null
    })

    return findOne(Number(result.lastInsertRowid))
}

// updates the title and/or thumbnail, fields left undefined keep their current value
// thumbnailUrl can be set to null to remove it, so it uses a flag instead of COALESCE (which would treat null as "keep")
export function updatePlaylist(id : number, changes : UpdatePlaylistDto): Playlist {
    const result = db.prepare(`
        UPDATE playlist
        SET playlistTitle = COALESCE(@playlistTitle, playlistTitle),
            thumbnailUrl = CASE WHEN @setThumbnail THEN @thumbnailUrl ELSE thumbnailUrl END
        WHERE id = @id
    `).run({
        id,
        playlistTitle: changes.playlistTitle ?? null,
        setThumbnail: changes.thumbnailUrl !== undefined ? 1 : 0,
        thumbnailUrl: changes.thumbnailUrl ?? null
    })

    if (result.changes == 0) {
        throw new NotFoundError(`Playlist ${id} not found`)
    }

    return findOne(id)
}

// deletes the playlist, its song links are removed by the ON DELETE CASCADE in the schema
// the songs themselves are kept
export function deletePlaylist(id : number){
    const result = db.prepare('DELETE FROM playlist WHERE id = ?').run(id)

    if (result.changes == 0) {
        throw new NotFoundError(`Playlist ${id} not found`)
    }
}

// links a song to a playlist, throws NotFoundError if either is missing
// and ConflictError if the song is already in the playlist
export function addPlaylistSong(playlistId: number, songId: number): PlaylistSongReference {
    findOne(playlistId)
    findSong(songId)

    const existing = db.prepare('SELECT 1 FROM playlist_song_reference WHERE playlistId = ? AND songId = ?').get(playlistId, songId)
    if (existing) {
        throw new ConflictError(`Song ${songId} is already in playlist ${playlistId}`)
    }

    const result = db.prepare('INSERT INTO playlist_song_reference (playlistId, songId) VALUES (?, ?)').run(playlistId, songId)

    return db.prepare('SELECT * FROM playlist_song_reference WHERE id = ?').get(result.lastInsertRowid) as PlaylistSongReference
}

// removes a song from a playlist, the song itself is kept
export function deletePlaylistSong(playlistId: number, songId: number){
    const result = db.prepare('DELETE FROM playlist_song_reference WHERE playlistId = ? AND songId = ?').run(playlistId, songId)

    if (result.changes == 0) {
        throw new NotFoundError(`Song ${songId} is not in playlist ${playlistId}`)
    }
}
