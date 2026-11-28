'use client'
import Image from "next/image";
import { useState, useEffect, useRef } from "react";
import { Input, Button, Popconfirm, Dropdown } from "antd";
import { AudioPlayer } from "./Components/audioPlayer";
import { NowPlaying } from "./Components/nowPlaying";
import { Sidebar } from "./Components/sidebar";
import { EditSongModal } from "./Components/editSongModal";
import { usePlayer } from "./hooks/usePlayer";
import { formatTime, formatTotalDuration } from "./utils/formatTime";
import { be_url } from "./config";

// append api for apis
const be_api_url = be_url+'/api'

// calls the backend and returns the json, throws with the backend's { error } message on failure
// err.status is the http status so callers can check for things like 404
async function api(path, options) {
  const res = await fetch(`${be_api_url}${path}`, options)
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`)
    err.status = res.status
    throw err
  }
  return data
}

const jsonBody = (body) => ({
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})

export default function Home() {

  const [youtubeURL, setYoutubeURL] = useState('')
  const [songs, setSongs] = useState([])
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  // download errors show inside the import section instead of at the top
  const [downloadError, setDownloadError] = useState(null)
  // id of the song currently being deleted, so only that button spins
  const [deletingId, setDeletingId] = useState(null)
  // the song open in the edit popup, null when it's closed
  const [editingSong, setEditingSong] = useState(null)

  // playlists for the sidebar, and which one is open (null = All Songs)
  const [playlists, setPlaylists] = useState([])
  const [selectedPlaylistId, setSelectedPlaylistId] = useState(null)
  const [playlistSongs, setPlaylistSongs] = useState([])
  // latest selected playlist, so a slow response for an old playlist doesn't overwrite the new one
  const selectedRef = useRef(null)

  // playback for the whole page (one <audio>, queue, next/previous, volume)
  const player = usePlayer()

  // load every downloaded song and every playlist once when the page first opens
  useEffect(() => {
    api('/songs/all').then(setSongs).catch(err => setError(err.message))
    api('/playlists/all').then(setPlaylists).catch(err => setError(err.message))
  }, [])

  // song counts change when songs are added/removed/deleted, so reload the list
  const refreshPlaylists = () => {
    api('/playlists/all').then(setPlaylists).catch(err => setError(err.message))
  }

  // open a playlist in the main area (or All Songs with null)
  const selectPlaylist = async (id) => {
    selectedRef.current = id
    setSelectedPlaylistId(id)
    setError(null)
    if (id === null) return

    setPlaylistSongs([])
    try {
      const data = await api(`/playlists/${id}/songs`)
      if (selectedRef.current === id) setPlaylistSongs(data)
    } catch (err) {
      setError(err.message)
    }
  }

  // returns true on success so the sidebar knows to clear its input
  const createPlaylist = async (playlistTitle) => {
    setError(null)
    try {
      const playlist = await api('/playlists', { method: 'POST', ...jsonBody({ playlistTitle }) })
      setPlaylists(prev => [...prev, playlist])
      return true
    } catch (err) {
      setError(err.message)
      return false
    }
  }

  // deletes the playlist only, its songs are kept
  const deletePlaylist = async (id) => {
    setError(null)
    try {
      await api(`/playlists/${id}`, { method: 'DELETE' })
      setPlaylists(prev => prev.filter(p => p.id !== id))
      if (selectedRef.current === id) selectPlaylist(null)
    } catch (err) {
      setError(err.message)
    }
  }

  const addToPlaylist = async (playlistId, song) => {
    setError(null)
    try {
      await api(`/playlists/${playlistId}/songs`, { method: 'POST', ...jsonBody({ songId: song.id }) })
      if (selectedRef.current === playlistId) setPlaylistSongs(prev => [...prev, song])
      refreshPlaylists()
    } catch (err) { // 409 = already in that playlist
      setError(err.message)
    }
  }

  // takes the song out of the open playlist, the song itself is kept
  const removeFromPlaylist = async (song) => {
    const playlistId = selectedRef.current
    setError(null)
    try {
      await api(`/playlists/${playlistId}/songs/${song.id}`, { method: 'DELETE' })
      if (selectedRef.current === playlistId) setPlaylistSongs(prev => prev.filter(s => s.id !== song.id))
      refreshPlaylists()
    } catch (err) {
      setError(err.message)
    }
  }

  //download youtube url
  const handleVideoDownload = async () => {
    setLoading(true)
    setDownloadError(null)
    try {
      const data = await api('/songs/download', { method: 'POST', ...jsonBody({ video_url: youtubeURL }) })
      // a url that was already downloaded returns the existing song, so don't add it twice
      setSongs(prev => prev.some(s => s.id === data.id) ? prev : [...prev, data])
    } catch (err) { // bad url, or backend not running
      setDownloadError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // save the edit popup, then swap the updated song in everywhere it shows up
  // errors are thrown back to the popup so it can show them
  const saveSong = async (changes) => {
    const updated = await api(`/songs/${editingSong.id}`, { method: 'PATCH', ...jsonBody(changes) })
    const swap = (list) => list.map(s => s.id === updated.id ? updated : s)
    setSongs(swap)
    setPlaylistSongs(swap)
    player.updateSong(updated)
    setEditingSong(null)
  }

  // delete a song (and its files) by id, then remove it everywhere it shows up
  const handleDelete = async (id) => {
    setDeletingId(id)
    setError(null)
    try {
      await api(`/songs/${id}`, { method: 'DELETE' })
    } catch (err) {
      // 404 means it's already gone, so still drop it from the lists
      if (err.status !== 404) {
        setError(err.message)
        setDeletingId(null)
        return
      }
    }
    setSongs(prev => prev.filter(s => s.id !== id))
    setPlaylistSongs(prev => prev.filter(s => s.id !== id))
    player.removeSong(id)
    refreshPlaylists()
    setDeletingId(null)
  }

  const selectedPlaylist = playlists.find(p => p.id === selectedPlaylistId)
  // the songs shown in the main area, and the queue when you press play on one
  const visibleSongs = selectedPlaylistId === null ? songs : playlistSongs

  return (
    <div className="flex flex-col flex-1" style={{ color: 'black' }}>
      {/* the one audio element for the whole page, controlled by usePlayer */}
      {player.audioElement}

      <NowPlaying player={player} />

      <div className="flex flex-1">
        <Sidebar
          playlists={playlists}
          selectedId={selectedPlaylistId}
          onSelect={selectPlaylist}
          onCreate={createPlaylist}
          onDelete={deletePlaylist}
        />

        {/* items-start lines the songs up on the left */}
        <main className="flex flex-col flex-1 items-start gap-4" style={{ padding: '24px', minWidth: 0 }}>
          {/* api result */}
          {error && <div style={{ color: 'red' }}>{error}</div>}

          {/* heading + song count / total length, with a line under it separating it from the songs */}
          <div style={{ width: '100%', paddingBottom: '12px', borderBottom: '1px solid #D5DCE5' }}>
            <h1 style={{ margin: 0, fontSize: '22px', fontWeight: 700 }}>
              {selectedPlaylistId === null ? 'All Songs' : selectedPlaylist?.playlistTitle}
            </h1>
            {/* worked out from the songs on screen so it updates right away when songs are added/removed */}
            <div style={{ fontSize: '13px', color: '#666', marginTop: '2px' }}>
              {visibleSongs.length} {visibleSongs.length === 1 ? 'song' : 'songs'} · {formatTotalDuration(visibleSongs.reduce((total, s) => total + (s.duration || 0), 0))}
            </div>
          </div>

          {/* the songs in the open list, each with its own buttons */}
          {visibleSongs.length === 0 ? (
            <div>{selectedPlaylistId === null ? 'No songs yet' : 'No songs in this playlist yet'}</div>
          ) : (
            <div style={{ width: '100%' }}>
            {visibleSongs.map((s, index) => {
              const isCurrent = player.currentSong?.id === s.id
              return (
                // full-width row: the song card stretches, the buttons stay their natural size on the right
                // every row after the first gets a line above it, so there's a line between each song
                <div
                  key={s.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    width: '100%',
                    padding: '10px 0',
                    borderTop: index > 0 ? '1px solid #E3E8EF' : 'none'
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <AudioPlayer
                      song={s}
                      isCurrent={isCurrent}
                      isPlaying={player.isPlaying}
                      onPlayPause={() => isCurrent ? player.togglePlay() : player.playSong(s, visibleSongs)}
                    />
                  </div>
                  {/* song length, tabular-nums keeps the digits lined up between rows */}
                  <span style={{ fontSize: '13px', color: '#666', fontVariantNumeric: 'tabular-nums', marginRight: '8px' }}>
                    {formatTime(s.duration)}
                  </span>
                  <Dropdown
                    trigger={['click']}
                    disabled={playlists.length === 0}
                    menu={{
                      items: playlists.map(p => ({ key: String(p.id), label: p.playlistTitle })),
                      onClick: ({ key }) => addToPlaylist(Number(key), s),
                    }}
                  >
                    <Button title={playlists.length === 0 ? 'Create a playlist first' : undefined}>Add to playlist</Button>
                  </Dropdown>
                  <Button onClick={() => setEditingSong(s)}>Edit</Button>
                  {selectedPlaylistId !== null && (
                    <Button onClick={() => removeFromPlaylist(s)}>Remove</Button>
                  )}
                  <Popconfirm title="Delete this song?" onConfirm={() => handleDelete(s.id)}>
                    <Button danger loading={deletingId === s.id}>Delete</Button>
                  </Popconfirm>
                </div>
              )
            })}
            </div>
          )}

          {/* import a song from a youtube url, pushed to the bottom of the page */}
          <section
            style={{
              marginTop: 'auto',
              // the negative margins cancel main's 24px padding so the bar runs edge to edge along the bottom
              marginLeft: '-24px',
              marginRight: '-24px',
              marginBottom: '-24px',
              width: 'calc(100% + 48px)',
              boxSizing: 'border-box',
              // inner padding lines the label up with the songs above
              padding: '16px 24px',
              borderTop: '1px solid #E3E8EF',
              background: '#FAFBFC',
              textAlign: 'left'
            }}
          >
            {/* label on the left, then the url box and button */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 600, whiteSpace: 'nowrap' }}>Import a song</h2>
              {/* input box for URL */}
              <Input
                style={{ flex: 1 }}
                value={youtubeURL}
                allowClear
                onChange={(e) => setYoutubeURL(e.target.value)}
                onPressEnter={handleVideoDownload}
                placeholder="https://www.youtube.com/watch?v=...."
              />
              {/* download video button */}
              <Button
                onClick={handleVideoDownload}
                loading={loading}
              >
                Download
              </Button>
            </div>
            {downloadError && <div style={{ color: 'red', marginTop: '8px' }}>{downloadError}</div>}
          </section>
        </main>
      </div>

      {/* key resets the popup's inputs whenever a different song is opened */}
      <EditSongModal
        key={editingSong?.id ?? 'closed'}
        song={editingSong}
        onSave={saveSong}
        onCancel={() => setEditingSong(null)}
      />
    </div>
  );
}
