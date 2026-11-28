# Side A

A retro, cassette-themed music player for your own library. Paste a YouTube link, and the backend downloads it as an mp3 with its thumbnail. Then organize your songs into playlists and play them back with an audio visualizer behind the page.

- **Frontend:** Next.js (App Router) + React 19 + antd, on `http://localhost:3000`
- **Backend:** Fastify + SQLite, with yt-dlp and ffmpeg for downloading, on `http://localhost:3001`

## Features

- **Download songs** from a YouTube URL as an mp3 and thumbnail. Pasting a link you've already downloaded returns the existing song instead of downloading it again.
- **Library:** all songs, split into side A and side B like a tape. Sort by date added, title, artist or length, and edit a song's title and artist.
- **Playlists:** create, rename, delete, and add or remove songs from the sidebar.
- **Player:**
  - play/pause, previous/next, shuffle, and repeat (off / all / one)
  - a seekable progress bar
  - a master volume that's remembered between visits
- **Big cassette player:** a cassette whose reels spin while music plays.
- **Visualizer:** sits behind the page, in two styles (bars or halo). Switch styles or hide it from the bottom-right corner. The sidebar's "now playing" bars also bounce with the music.
- **Long names scroll** instead of being cut off.
- **Narrower laptop windows** are supported. Phones aren't.

## Requirements

- **Node.js 22.18 or newer** (24 recommended). The backend runs its TypeScript files directly with Node, which needs a version with built-in TypeScript support.
- **An internet connection on first start.** The backend downloads yt-dlp into `backend/bin/` the first time it runs. ffmpeg comes from the `ffmpeg-static` npm package, so you don't need to install either one yourself.

## Getting started

From the repo root:

```bash
npm install          # root tools (concurrently, used by npm run dev)
npm run install:all  # frontend and backend packages
npm run dev          # starts both: frontend on :3000, backend on :3001
```

Then open http://localhost:3000.

To run just one side:

```bash
npm run dev --prefix frontend
npm run dev --prefix backend
```

**After pulling changes**, run `npm install && npm run install:all` again if any `package.json` changed. Otherwise you'll get errors like `concurrently: command not found` or `Module not found: Can't resolve 'three'`.

## Project structure

```
├── package.json        root scripts: install:all, dev (runs both apps with concurrently)
├── frontend/           Next.js app
│   └── app/
│       ├── page.js         the page: songs/playlists state + backend calls
│       ├── config.js       backend URL
│       ├── theme.js        colors + antd theme for the retro look
│       ├── hooks/          usePlayer (all playback), useStoredNumber, useWindowWidth
│       ├── Components/     now playing bar, sidebar, cassette, visualizers, ...
│       └── utils/          time formatting
├── backend/            Fastify API (see backend/README.md for every route)
│   └── src/
│       ├── server.ts       app setup, CORS, static /media files
│       ├── songs/          download / list / edit / delete songs
│       ├── playlists/      playlists and the songs in them
│       ├── db/             SQLite connection + schema
│       └── utils/          yt-dlp, ffmpeg, paths, errors
├── data/               SQLite database (app.db), created on first run, not committed
└── media/              downloaded mp3s and thumbnails, created on first run, not committed
```

`data/`, `media/` and `backend/bin/` are in `.gitignore`, so everyone has their own local library.

## How it works

1. You paste a YouTube URL. The frontend sends it to `POST /api/songs/download`.
2. The backend runs yt-dlp to download the audio as an mp3 and the thumbnail into `media/`, and saves the song in SQLite (`data/app.db`).
3. The frontend plays songs straight from the backend's `/media/...` URLs, through a single `<audio>` element managed by the `usePlayer` hook. That's why music keeps playing while you switch playlists.
4. A Web Audio analyser on that `<audio>` element feeds the visualizer and the sidebar's bouncing bars.

The full API (songs, playlists, request and response shapes, errors) is documented in [backend/README.md](backend/README.md).

## Troubleshooting

| Problem | Fix |
| ------- | --- |
| `concurrently: command not found` | Run `npm install` in the repo root. |
| `Module not found: Can't resolve '...'` | Run `npm run install:all`; a pull probably added a package. |
| Page loads but shows no songs / an error | Make sure the backend is running on port 3001. |
| `Port 3000/3001 is already in use` | Stop the other process using it, such as an old `npm run dev`. |
| Backend takes a while to start the first time | It's downloading yt-dlp into `backend/bin/`. This only happens once. |
| Next.js warns about "multiple lockfiles" | Harmless. It sees both the root and `frontend/` lockfiles. |
