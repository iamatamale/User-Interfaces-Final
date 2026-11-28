'use client'
import Image from "next/image";
import { useState, useEffect, useRef } from "react";
import { Input, Button, Popconfirm, Dropdown, ConfigProvider, Select } from "antd";
import { AudioPlayer } from "./Components/audioPlayer";
import { NowPlaying } from "./Components/nowPlaying";
import { CassettePlayer } from "./Components/cassettePlayer";
import { Sidebar } from "./Components/sidebar";
import { EditSongModal } from "./Components/editSongModal";
import { Cassette } from "./Components/cassette";
import { AudioVisualizer, VISUALIZER_MODES } from "./Components/audioVisualizer";
import { useStoredNumber } from "./hooks/useStoredNumber";
import { useWindowWidth } from "./hooks/useWindowWidth";
import { Eye, EyeOff, MoreHorizontal } from "lucide-react";
import { usePlayer } from "./hooks/usePlayer";
import { formatTime, formatTotalDuration } from "./utils/formatTime";
import { be_url } from "./config";
import { colors, retroTheme } from "./theme";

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

// ways the song list can be sorted, used by the sort menu next to the side A / side B tabs
// 'added' keeps the backend's order: download order for all songs, the order songs were added for a playlist
const byText = (key) => (a, b) => (a[key] || '').localeCompare(b[key] || '', undefined, { sensitivity: 'base' })
const SORTS = {
  added: { label: 'date added', compare: null },
  title: { label: 'title', compare: byText('songTitle') },
  artist: { label: 'artist', compare: byText('author') },
  length: { label: 'length', compare: (a, b) => (a.duration || 0) - (b.duration || 0) },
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
  // which half of the open list is shown, like the two sides of a tape
  const [side, setSide] = useState('A')
  // how the song list is sorted, a key of SORTS
  const [sortBy, setSortBy] = useState('added')
  // true when the big cassette player is showing instead of a list
  const [playerOpen, setPlayerOpen] = useState(false)
  // the eye button in the bottom right shows/hides the background visualizer
  const [showVisualizer, setShowVisualizer] = useState(true)
  // which visualizer style is showing (an index into VISUALIZER_MODES), remembered after a reload
  // the button next to the eye cycles through them
  const [storedModeIndex, setModeIndex] = useStoredNumber('visualizerMode', 0)
  const modeIndex = Math.abs(Math.round(storedModeIndex)) % VISUALIZER_MODES.length
  const visualizerMode = VISUALIZER_MODES[modeIndex]

  // narrower laptop windows: the song row buttons (+ playlist / edit / remove / delete) move into a "⋯" menu
  // so the song names keep enough room. 1000px is about where the names started getting squeezed
  const compactRows = useWindowWidth() < 1000
  // the song whose "delete" was picked from the ⋯ menu, its "Delete this song?" confirm is showing
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)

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
    setSide('A')
    setPlayerOpen(false)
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

  // returns true on success so the sidebar knows to close its rename box
  // the heading and cassette label read the name from playlists, so they update too
  const renamePlaylist = async (id, playlistTitle) => {
    setError(null)
    try {
      const updated = await api(`/playlists/${id}`, { method: 'PATCH', ...jsonBody({ playlistTitle }) })
      setPlaylists(prev => prev.map(p => p.id === id ? updated : p))
      return true
    } catch (err) {
      setError(err.message)
      return false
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
      const newSongs = songs.some( s => s.id === data.id) ? songs : [...songs, data]
      setSongs(newSongs)
      // clear the input box so the next url can be pasted straight in
      setYoutubeURL('')

      //jump to all songs, on whichever side the new song landed
      const index = newSongs.findIndex(s => s.id === data.id) 

      //start playing downloaded song
      player.playSong(data , newSongs)
      selectPlaylist(null)
      setSide(index >= Math.ceil(newSongs.length / 2) ? 'B' : 'A')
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
  // the songs shown in the main area (sorted), and the queue when you press play on one
  // so next / previous follow the order you see
  const listSongs = selectedPlaylistId === null ? songs : playlistSongs
  const sortCompare = SORTS[sortBy].compare
  const visibleSongs = sortCompare ? [...listSongs].sort(sortCompare) : listSongs

  // the ⋯ menu on each song row in narrower windows (same actions as the separate buttons on wide screens)
  const rowMenuItems = [
    playlists.length > 0
      ? { key: 'playlist', label: 'add to playlist', children: playlists.map(p => ({ key: `playlist-${p.id}`, label: p.playlistTitle })) }
      : { key: 'playlist', label: 'add to playlist (create one first)', disabled: true },
    { key: 'edit', label: 'edit' },
    ...(selectedPlaylistId !== null ? [{ key: 'remove', label: 'remove from playlist' }] : []),
    { type: 'divider' },
    { key: 'delete', label: 'delete', danger: true },
  ]
  const handleRowMenu = (key, song) => {
    if (key.startsWith('playlist-')) addToPlaylist(Number(key.slice('playlist-'.length)), song)
    else if (key === 'edit') setEditingSong(song)
    else if (key === 'remove') removeFromPlaylist(song)
    else if (key === 'delete') setConfirmDeleteId(song.id)
  }

  // side A is the first half of the list, side B the second half
  const half = Math.ceil(visibleSongs.length / 2)
  const sideSongs = side === 'A' ? visibleSongs.slice(0, half) : visibleSongs.slice(half)
  const sideOffset = side === 'A' ? 0 : half
  const listTitle = selectedPlaylistId === null ? 'all songs' : selectedPlaylist?.playlistTitle

  // for the heading cassette: the reels only turn while a song from this list is playing
  const currentInList = visibleSongs.some(s => s.id === player.currentSong?.id)

  return (
    <ConfigProvider theme={retroTheme}>
    <div className="flex flex-col flex-1">
      {/* the one audio element for the whole page, controlled by usePlayer */}
      {player.audioElement}

      {/* the slim bar at the top is hidden while the big cassette player is open, it has the same controls */}
      {!playerOpen && <NowPlaying player={player} onOpen={() => setPlayerOpen(true)} />}

      <div className="flex flex-1" style={{ gap: '28px', padding: '28px' }}>
        <Sidebar
          playlists={playlists}
          selectedId={selectedPlaylistId}
          onSelect={selectPlaylist}
          onCreate={createPlaylist}
          onDelete={deletePlaylist}
          onRename={renamePlaylist}
          playerOpen={playerOpen}
          onOpenPlayer={() => setPlayerOpen(true)}
          isPlaying={player.isPlaying}
          analyser={player.analyser}
        />

        {/* everything right of the sidebar, with the audio visualizer behind it */}
        <div className="flex flex-1" style={{ position: 'relative', minWidth: 0 }}>
        {/* -28px stretches it over the page padding and the gap, so it runs from the sidebar's edge to the window's edge */}
        {showVisualizer && <AudioVisualizer analyser={player.analyser} mode={visualizerMode} style={{ inset: '-28px' }} />}

        {/* switches to the next visualizer style, sits just left of the eye toggle */}
        {showVisualizer && (
          <button
            onClick={() => setModeIndex((modeIndex + 1) % VISUALIZER_MODES.length)}
            title="Next visualizer style"
            aria-label={`Visualizer style: ${visualizerMode}. Click for the next one`}
            className="hover:underline"
            style={{
              position: 'absolute', right: '22px', bottom: '-12px', zIndex: 2,
              background: 'transparent', border: 'none', cursor: 'pointer', padding: '6px',
              fontFamily: 'inherit', fontSize: '14px', letterSpacing: 'inherit', color: colors.red,
            }}
          >
            {visualizerMode} ›
          </button>
        )}

        {/* eye toggle for the visualizer, pinned to the bottom right corner (12px from the window's edge) */}
        <button
          onClick={() => setShowVisualizer(v => !v)}
          aria-pressed={showVisualizer}
          title={showVisualizer ? 'Hide visualizer' : 'Show visualizer'}
          aria-label={showVisualizer ? 'Hide visualizer' : 'Show visualizer'}
          style={{
            position: 'absolute', right: '-16px', bottom: '-16px', zIndex: 2,
            display: 'flex', padding: '6px', background: 'transparent', border: 'none', cursor: 'pointer',
            color: showVisualizer ? colors.red : colors.muted,
          }}
        >
          {showVisualizer ? <Eye size={22} /> : <EyeOff size={22} />}
        </button>

        <main className="flex flex-col flex-1 gap-4" style={{ position: 'relative', zIndex: 1, minWidth: 0, maxWidth: '820px', margin: '0 auto' }}>
          {/* import a song from a youtube url, centered at the top like the mockup */}
          <section>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', marginTop: '35px' }}>
              {/* input box for URL */}
              <Input
                style={{ maxWidth: '420px', textAlign: 'center', fontSize: '16px' }}
                variant="filled"
                value={youtubeURL}
                allowClear
                onChange={(e) => setYoutubeURL(e.target.value)}
                onPressEnter={handleVideoDownload}
                placeholder="input youtube url..."
              />
              {/* download video button */}
              <Button type="primary" onClick={handleVideoDownload} loading={loading} style={{ fontSize: '16px', padding: '0 24px' }}>
                download
              </Button>
            </div>
            {/* thin bar under the box while a download runs. the backend only answers once the download is done,
                so there's no real percentage to show: the red piece just keeps sliding across (see .download-bar in globals.css).
                the 4px space is always there so the page doesn't jump when the bar appears */}
            <div style={{ width: 'min(560px, 100%)', height: '4px', margin: '10px auto 0' }}>
              {loading && (
                <div role="progressbar" aria-label="Downloading song" className="download-bar" style={{ height: '100%', background: colors.line, overflow: 'hidden' }}>
                  <div style={{ width: '30%', height: '100%', background: colors.red }} />
                </div>
              )}
            </div>
            {downloadError && <div style={{ color: colors.red, marginTop: '8px', textAlign: 'center' }}>{downloadError}</div>}
          </section>

          {/* api result */}
          {error && <div style={{ color: colors.red, borderLeft: `5px solid ${colors.red}`, padding: '6px 12px', background: 'rgba(211,49,58,0.08)' }}>{error}</div>}

          {playerOpen ? (
            // the big cassette player, from the top half of the mockup
            <div style={{ marginTop: '120px' }}>
              <CassettePlayer player={player} />
            </div>
          ) : (
          <>
          {/* heading: tilted cassette on the left, title + song count / total length on the right */}
          {/* the gap, cassette and title all shrink a bit in narrower windows (clamp = between a min and a max) */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 'clamp(20px, 4vw, 48px)', marginTop: '8px' }}>
            {/* clicking the cassette opens the big player. it can shrink down to 170px wide */}
            <div onClick={() => setPlayerOpen(true)} title="Open the cassette player" style={{ flex: '0 1 300px', minWidth: '170px', transform: 'rotate(-2.5deg)', cursor: 'pointer' }}>
              {/* shows the open side, and the reels turn while a song from this list is playing */}
              <Cassette
                label={listTitle}
                side={side}
                spinning={player.isPlaying && currentInList}
              />
            </div>
            <div style={{ minWidth: 0 }}>
              {/* break-word only splits a word if it can't fit on a line by itself, so "all songs" wraps between words */}
              <h1 style={{ margin: 0, fontSize: 'clamp(28px, 3.6vw, 42px)', fontWeight: 700, fontStyle: 'italic', color: colors.ink, lineHeight: 1.15, overflowWrap: 'break-word' }}>
                {listTitle}
              </h1>
              {/* worked out from the songs on screen so it updates right away when songs are added/removed */}
              <div style={{ fontSize: '18px', color: colors.ink, margin: '4px 0 12px' }}>
                {/* nowrap on each part so a narrow window wraps at the bullet, never in the middle of "31 min" */}
                <span style={{ whiteSpace: 'nowrap' }}>{visibleSongs.length} {visibleSongs.length === 1 ? 'track' : 'tracks'}</span>
                {' • '}
                <span style={{ whiteSpace: 'nowrap' }}>{formatTotalDuration(visibleSongs.reduce((total, s) => total + (s.duration || 0), 0))}</span>
              </div>
              {/* plays the open list from the top */}
              <Button type="primary" disabled={visibleSongs.length === 0} onClick={() => player.playSong(visibleSongs[0], visibleSongs)} style={{ fontSize: '16px', padding: '0 24px' }}>
                play
              </Button>
            </div>
          </div>

          {/* side A / side B tabs, with a line above and below */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '60px', padding: '12px 4px', borderTop: `2px solid ${colors.line}`, borderBottom: `2px solid ${colors.line}` }}>
            {['A', 'B'].map(letter => (
              <button
                key={letter}
                onClick={() => setSide(letter)}
                // side B is empty when there's only one song
                disabled={letter === 'B' && visibleSongs.length <= half}
                style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', fontFamily: 'inherit', fontSize: '19px', letterSpacing: 'inherit', color: colors.red, opacity: side === letter ? 1 : 0.5 }}
              >
                SIDE {letter}
              </button>
            ))}
            {/* sort menu, pushed to the right end of the tabs */}
            <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '6px', color: colors.muted, fontSize: '14px' }}>
              sort by
              <Select
                size="small"
                variant="borderless"
                value={sortBy}
                onChange={setSortBy}
                options={Object.entries(SORTS).map(([value, { label }]) => ({ value, label }))}
                popupMatchSelectWidth={false}
                aria-label="Sort songs by"
                style={{ minWidth: '110px' }}
              />
            </div>
          </div>

          {/* the songs on this side of the list, each with its own buttons */}
          {visibleSongs.length === 0 ? (
            <div style={{ color: colors.muted }}>{selectedPlaylistId === null ? 'No songs yet' : 'No songs in this playlist yet'}</div>
          ) : (
            <div style={{ width: '100%' }}>
            {sideSongs.map((s, index) => {
              const isCurrent = player.currentSong?.id === s.id
              return (
                // full-width row: number, then the song card stretches, the buttons stay their natural size on the right
                // the song that's playing gets a pink background and a red bar on the left
                // marquee-host: hovering anywhere on the row scrolls a song name that doesn't fit
                <div
                  key={s.id}
                  className="marquee-host"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    width: '100%',
                    padding: '8px 12px',
                    fontSize: '17px',
                    background: isCurrent ? colors.redSoft : 'transparent',
                    boxShadow: isCurrent ? `inset 6px 0 0 ${colors.red}` : 'none',
                  }}
                >
                  {/* track number, counted across both sides */}
                  <span style={{ fontVariantNumeric: 'tabular-nums', width: '36px', flex: 'none' }}>
                    {String(sideOffset + index + 1).padStart(2, '0')}
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <AudioPlayer
                      song={s}
                      isCurrent={isCurrent}
                      isPlaying={player.isPlaying}
                      onPlayPause={() => isCurrent ? player.togglePlay() : player.playSong(s, visibleSongs)}
                    />
                  </div>
                  {compactRows ? (
                    // narrow window: one ⋯ button with everything in a menu.
                    // the delete confirm is opened by the menu (confirmDeleteId), not by clicking the button itself
                    <Popconfirm
                      title="Delete this song?"
                      open={confirmDeleteId === s.id}
                      onOpenChange={(open) => { if (!open) setConfirmDeleteId(null) }}
                      onConfirm={() => { setConfirmDeleteId(null); handleDelete(s.id) }}
                    >
                      <Dropdown trigger={['click']} menu={{ items: rowMenuItems, onClick: ({ key }) => handleRowMenu(key, s) }}>
                        <Button type="text" size="small" loading={deletingId === s.id} aria-label={`More actions for ${s.songTitle}`} title="More actions">
                          <MoreHorizontal size={18} />
                        </Button>
                      </Dropdown>
                    </Popconfirm>
                  ) : (
                  <>
                  <Dropdown
                    trigger={['click']}
                    disabled={playlists.length === 0}
                    menu={{
                      items: playlists.map(p => ({ key: String(p.id), label: p.playlistTitle })),
                      onClick: ({ key }) => addToPlaylist(Number(key), s),
                    }}
                  >
                    <Button type="text" size="small" title={playlists.length === 0 ? 'Create a playlist first' : undefined}>+ playlist</Button>
                  </Dropdown>
                  <Button type="text" size="small" onClick={() => setEditingSong(s)}>edit</Button>
                  {selectedPlaylistId !== null && (
                    <Button type="text" size="small" onClick={() => removeFromPlaylist(s)}>remove</Button>
                  )}
                  <Popconfirm title="Delete this song?" onConfirm={() => handleDelete(s.id)}>
                    <Button type="text" size="small" danger loading={deletingId === s.id}>delete</Button>
                  </Popconfirm>
                  </>
                  )}
                  {/* song length, tabular-nums keeps the digits lined up between rows */}
                  <span style={{ fontVariantNumeric: 'tabular-nums', marginLeft: '8px' }}>
                    {formatTime(s.duration)}
                  </span>
                </div>
              )
            })}
            </div>
          )}
          </>
          )}
        </main>
        </div>
      </div>

      {/* key resets the popup's inputs whenever a different song is opened */}
      <EditSongModal
        key={editingSong?.id ?? 'closed'}
        song={editingSong}
        onSave={saveSong}
        onCancel={() => setEditingSong(null)}
      />
    </div>
    </ConfigProvider>
  );
}