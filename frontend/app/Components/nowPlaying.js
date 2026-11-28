import React from 'react';
import { Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, Music, Shuffle, Repeat, Repeat1 } from 'lucide-react';
import { be_url } from '../config';
import { formatTime } from '../utils/formatTime';
import { colors } from '../theme';
import { ScrollingText } from './scrollingText';

const REPEAT_TITLES = { off: 'Repeat: off', all: 'Repeat: all', one: 'Repeat: one song' };

const iconButton = {
    background: 'transparent',
    border: 'none',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    padding: 0,
    color: colors.ink
};

// bar stuck to the top of the screen with the current song, controls, progress and master volume
// player is what usePlayer() returns
// always shown; before anything plays it says "Nothing playing" and the song controls are disabled
// onOpen: called when the song name is clicked, opens the big cassette player
export const NowPlaying = ({ player, onOpen }) => {
    const { currentSong: song, isPlaying, currentTime, duration, volume, hasNext, shuffle, repeat } = player;
    const thumbnailSrc = song?.thumbnailUrl ? `${be_url}${song.thumbnailUrl}` : null;
    // fall back to the duration from the backend until the audio has loaded
    const total = song ? (duration || song.duration || 0) : 0;
    const disabledStyle = (enabled) => ({ opacity: enabled ? 1 : 0.35, cursor: enabled ? 'pointer' : 'default' });
    // shuffle / repeat are red when on, grey when off
    const toggleColor = (on) => ({ color: on ? colors.red : colors.muted });

    return (
        <div
            style={{
                position: 'sticky',
                top: 0,
                display: 'flex',
                alignItems: 'center',
                gap: '16px',
                padding: '10px 16px',
                background: colors.panel,
                borderBottom: `2px solid ${colors.line}`,
                color: colors.ink,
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
                        objectFit: 'cover',
                        border: `2px solid ${colors.ink}`,
                        flexShrink: 0
                    }}
                />
            ) : (
                // placeholder so the bar doesn't change size when a song starts
                <div
                    style={{
                        width: '48px',
                        height: '48px',
                        background: colors.ink,
                        color: colors.panel,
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
                {/* np-optional: hidden in narrower windows (globals.css), shuffle/repeat are also on the big player */}
                <button
                    className="np-optional"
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
                        background: colors.red,
                        color: colors.panel,
                        width: '40px',
                        height: '40px',
                        boxShadow: '0 2px 0 rgba(0, 0, 0, 0.15)'
                    }}
                >
                    {isPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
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
                    className="np-optional"
                    onClick={player.cycleRepeat}
                    title={REPEAT_TITLES[repeat]}
                    style={{ ...iconButton, ...toggleColor(repeat !== 'off') }}
                >
                    {repeat === 'one' ? <Repeat1 size={18} /> : <Repeat size={18} />}
                </button>
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
                {/* "NOW PLAYING" and the song name on one line; baseline lines up the different font sizes */}
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px' }}>
                <div style={{ flexShrink: 0, fontSize: '12px', color: colors.red, letterSpacing: '0.12em' }}>
                    {!song ? 'NOTHING PLAYING' : isPlaying ? 'NOW PLAYING' : 'PAUSED'}
                </div>
                {/* clicking the song name opens the big cassette player */}
                <div
                    onClick={song ? onOpen : undefined}
                    title={song ? 'Open the cassette player' : undefined}
                    className={song ? 'hover:underline' : undefined}
                    style={{
                        flex: 1,
                        minWidth: 0,
                        fontSize: '15px',
                        fontWeight: 700,
                        cursor: song ? 'pointer' : 'default'
                    }}
                >
                    {/* scrolls sideways if the name doesn't fit */}
                    <ScrollingText>
                        {song ? (
                            <>
                                {song.songTitle}
                                {song.author && <span style={{ fontWeight: 400, color: colors.text }}> - {song.author}</span>}
                            </>
                        ) : (
                            <span style={{ fontWeight: 400, color: colors.muted }}>pick a song to start listening</span>
                        )}
                    </ScrollingText>
                </div>
                </div>
                {/* progress bar, drag to seek */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px' }}>
                    <span style={{ fontSize: '12px', color: colors.muted }}>{formatTime(currentTime)}</span>
                    <input
                        type="range"
                        min={0}
                        max={total}
                        step={0.1}
                        value={Math.min(currentTime, total)}
                        disabled={!song}
                        onChange={(e) => player.seek(Number(e.target.value))}
                        style={{ flex: 1, accentColor: colors.red, cursor: 'pointer' }}
                    />
                    <span style={{ fontSize: '12px', color: colors.muted }}>{formatTime(total)}</span>
                </div>
            </div>

            {/* master volume */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                <button onClick={player.toggleMute} style={{ ...iconButton, color: colors.text }}>
                    {volume === 0 ? <VolumeX size={20} /> : <Volume2 size={20} />}
                </button>
                <input
                    className="np-volume"
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={volume}
                    onChange={(e) => player.setVolume(Number(e.target.value))}
                    style={{
                        width: '100px',
                        accentColor: colors.red,
                        cursor: 'pointer'
                    }}
                />
            </div>
        </div>
    )
}