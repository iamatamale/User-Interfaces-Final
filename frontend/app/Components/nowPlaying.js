import React from 'react';
import { Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, Music, Shuffle, Repeat, Repeat1 } from 'lucide-react';
import { be_url } from '../config';
import { formatTime } from '../utils/formatTime';

const REPEAT_TITLES = { off: 'Repeat: off', all: 'Repeat: all', one: 'Repeat: one song' };

const iconButton = {
    background: 'transparent',
    border: 'none',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    padding: 0,
    color: '#333'
};

// bar stuck to the top of the screen with the current song, controls, progress and master volume
// player is what usePlayer() returns
// always shown; before anything plays it says "Nothing playing" and the song controls are disabled
export const NowPlaying = ({ player }) => {
    const { currentSong: song, isPlaying, currentTime, duration, volume, hasNext, shuffle, repeat } = player;
    const thumbnailSrc = song?.thumbnailUrl ? `${be_url}${song.thumbnailUrl}` : null;
    // fall back to the duration from the backend until the audio has loaded
    const total = song ? (duration || song.duration || 0) : 0;
    const disabledStyle = (enabled) => ({ opacity: enabled ? 1 : 0.35, cursor: enabled ? 'pointer' : 'default' });
    // shuffle / repeat are blue when on, grey when off
    const toggleColor = (on) => ({ color: on ? '#4A90D9' : '#999' });

    return (
        <div
            style={{
                position: 'sticky',
                top: 0,
                display: 'flex',
                alignItems: 'center',
                gap: '16px',
                padding: '10px 16px',
                background: '#FFFFFF',
                borderBottom: '1px solid #E3E8EF',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)',
                color: 'black',
                zIndex: 10
            }}
        >
            {thumbnailSrc ? (
                <img
                    src={thumbnailSrc}
                    alt={song.songTitle}
                    style={{
                        width: '48px',
                        height: '48px',
                        borderRadius: '8px',
                        objectFit: 'cover',
                        flexShrink: 0
                    }}
                />
            ) : (
                // placeholder so the bar doesn't change size when a song starts
                <div
                    style={{
                        width: '48px',
                        height: '48px',
                        borderRadius: '8px',
                        background: '#E3E8EF',
                        color: '#999',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                    }}
                >
                    <Music size={20} />
                </div>
            )}

            {/* shuffle / previous / play-pause / next / repeat */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
                <button
                    onClick={player.toggleShuffle}
                    title={shuffle ? 'Shuffle: on' : 'Shuffle: off'}
                    aria-pressed={shuffle}
                    style={{ ...iconButton, ...toggleColor(shuffle) }}
                >
                    <Shuffle size={18} />
                </button>
                <button onClick={player.previous} disabled={!song} style={{ ...iconButton, ...disabledStyle(!!song) }} title="Previous">
                    <SkipBack size={20} />
                </button>
                <button
                    onClick={player.togglePlay}
                    disabled={!song}
                    title={isPlaying ? 'Pause' : 'Play'}
                    style={{
                        ...iconButton,
                        ...disabledStyle(!!song),
                        background: '#AACCEE',
                        width: '40px',
                        height: '40px',
                        borderRadius: '50%'
                    }}
                >
                    {isPlaying ? <Pause size={20} /> : <Play size={20} />}
                </button>
                <button
                    onClick={player.next}
                    disabled={!hasNext}
                    title="Next"
                    style={{ ...iconButton, ...disabledStyle(hasNext) }}
                >
                    <SkipForward size={20} />
                </button>
                <button
                    onClick={player.cycleRepeat}
                    title={REPEAT_TITLES[repeat]}
                    style={{ ...iconButton, ...toggleColor(repeat !== 'off') }}
                >
                    {repeat === 'one' ? <Repeat1 size={18} /> : <Repeat size={18} />}
                </button>
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '12px', color: '#4A90D9', fontWeight: 600 }}>
                    {!song ? 'Nothing playing' : isPlaying ? 'Now Playing' : 'Paused'}
                </div>
                <div
                    style={{
                        fontSize: '15px',
                        fontWeight: 600,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                    }}
                >
                    {song ? (
                        <>
                            {song.songTitle}
                            {song.author && <span style={{ fontWeight: 400, color: '#666' }}> · {song.author}</span>}
                        </>
                    ) : (
                        <span style={{ fontWeight: 400, color: '#888' }}>Pick a song to start listening</span>
                    )}
                </div>
                {/* progress bar, drag to seek */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px' }}>
                    <span style={{ fontSize: '12px', color: '#666' }}>{formatTime(currentTime)}</span>
                    <input
                        type="range"
                        min={0}
                        max={total}
                        step={0.1}
                        value={Math.min(currentTime, total)}
                        disabled={!song}
                        onChange={(e) => player.seek(Number(e.target.value))}
                        style={{ flex: 1, accentColor: '#4A90D9', cursor: 'pointer' }}
                    />
                    <span style={{ fontSize: '12px', color: '#666' }}>{formatTime(total)}</span>
                </div>
            </div>

            {/* master volume */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                <button onClick={player.toggleMute} style={{ ...iconButton, color: '#666' }}>
                    {volume === 0 ? <VolumeX size={20} /> : <Volume2 size={20} />}
                </button>
                <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={volume}
                    onChange={(e) => player.setVolume(Number(e.target.value))}
                    style={{
                        width: '100px',
                        accentColor: '#4A90D9',
                        cursor: 'pointer'
                    }}
                />
            </div>
        </div>
    )
}
