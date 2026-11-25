# Backend

Fastify + SQLite API for downloading songs from video URLs (via yt-dlp + ffmpeg) and organizing them into playlists.

## Running

```bash
npm install
npm run dev        # starts the server on http://localhost:3001 (restarts on file changes)
npm run typecheck  # runs tsc
```

- Base URL: `http://localhost:3001`
- CORS only allows the frontend at `http://localhost:3000`.
- The SQLite database is stored at `../data/app.db`. Downloaded files go in `../media/` (both are next to `backend/` and `frontend/`).

## Endpoints

### Songs

`POST` | `http://localhost:3001/api/songs/download`
Download a video as an mp3 + thumbnail and save it as a song

`GET` | `http://localhost:3001/api/songs/all`
Get all songs

`GET` | `http://localhost:3001/api/songs/:id`
Get one song

`PATCH` | `http://localhost:3001/api/songs/:id`
Update a song's title and/or author

`DELETE` | `http://localhost:3001/api/songs/:id`
Delete a song and its mp3/thumbnail files

### Playlists

`GET` | `http://localhost:3001/api/playlists/all`
Get all playlists

`GET` | `http://localhost:3001/api/playlists/:id`
Get one playlist

`POST` | `http://localhost:3001/api/playlists`
Create a playlist

`PATCH` | `http://localhost:3001/api/playlists/:id`
Update a playlist's title and/or thumbnail

`DELETE` | `http://localhost:3001/api/playlists/:id`
Delete a playlist (its songs are kept)

`GET` | `http://localhost:3001/api/playlists/:id/songs`
Get the songs in a playlist, in the order they were added

`POST` | `http://localhost:3001/api/playlists/:id/songs`
Add a song to a playlist

`DELETE` | `http://localhost:3001/api/playlists/:id/songs/:songId`
Remove a song from a playlist (the song is kept) |

### Media (static files)

`GET` | `http://localhost:3001/media/*`
Serves downloaded mp3s and thumbnails. A song's `audioUrl` and `thumbnailUrl` are paths under here, so you can use them as `<audio>`/`<img>` sources by prefixing the base URL

## Request and response details

### Song object

```json
{
  "id": 1,
  "songTitle": "Song Name",
  "author": "Channel Name",
  "audioUrl": "/media/songs/Song Name [abc123].mp3",
  "thumbnailUrl": "/media/thumbnails/Song Name [abc123].jpg",
  "videoId": "abc123",
  "duration": 215
}
```

`duration` is in seconds (`0` if unknown, for example a livestream).

### Playlist object

```json
{
  "id": 1,
  "playlistTitle": "Gym",
  "thumbnailUrl": null,
  "createdAt": "2026-11-16 12:00:00",
  "songCount": 3,
  "totalDuration": 645
}
```

`songCount` and `totalDuration` (seconds) are calculated each time, not stored.

### `POST /api/songs/download`

Body:

```json
{ "video_url": "https://www.youtube.com/watch?v=abc123" }
```

Returns the song object. If a song with the same video ID already exists, the existing song is returned and nothing is downloaded again. Playlist links (`&list=...`) are ignored, so only the single video is downloaded.

- `400` if `video_url` is missing, not an http(s) URL, or yt-dlp can't download it

### `PATCH /api/songs/:id`

Body (at least one field, each a non-empty string):

```json
{ "songTitle": "New Title", "author": "New Author" }
```

Returns the updated song. Only the database row changes; the files on disk keep their original names.

### `DELETE /api/songs/:id`

Returns `{ "success": true }`. The song is also removed from every playlist it was in.

### `POST /api/playlists`

Body:

```json
{ "playlistTitle": "Gym", "thumbnailUrl": "/media/thumbnails/..." }
```

`thumbnailUrl` is optional and can be `null`. Returns `201` with the playlist object.

### `PATCH /api/playlists/:id`

Body (at least one field):

```json
{ "playlistTitle": "New Name", "thumbnailUrl": null }
```

Set `thumbnailUrl` to `null` or `""` to remove the thumbnail. Returns the updated playlist.

### `POST /api/playlists/:id/songs`

Body:

```json
{ "songId": 3 }
```

Returns `201` with the link:

```json
{ "id": 7, "playlistId": 1, "songId": 3, "addedAt": "2026-11-16 12:00:00" }
```

- `404` if the playlist or song doesn't exist
- `409` if the song is already in the playlist

### `DELETE /api/playlists/:id` and `DELETE /api/playlists/:id/songs/:songId`

Both return `{ "success": true }`.

## Errors

Every error response has the same shape:

```json
{ "error": "Song 5 not found" }
```

| Status | When 
| ------ | ---- 
| `400`  | Invalid ID, missing or invalid body fields, a bad video URL, or malformed JSON |
| `404`  | The song, playlist, or route doesn't exist |
| `409`  | Adding a song that's already in the playlist |
| `500`  | Unexpected server error (logged by the server)  |
