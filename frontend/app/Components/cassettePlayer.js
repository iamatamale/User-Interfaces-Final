import React from 'react';
import { Shuffle, Repeat, Repeat1, Volume2, VolumeX } from 'lucide-react';
import { Cassette } from './cassette';
import { formatTime } from '../utils/formatTime';
import { colors } from '../theme';

const REPEAT_TITLES = { off: 'Repeat: off', all: 'Repeat: all', one: 'Repeat: one song' };

// chunky previous / play / pause / next icons like the mockup
const PrevIcon = () => <svg viewBox="0 0 40 40" width="100%" height="100%" fill={colors.ink}><rect x="4" y="6" width="5" height="28" /><path d="M36 6 V34 L11 20Z" /></svg>
const NextIcon = () => <svg viewBox="0 0 40 40" width="100%" height="100%" fill={colors.ink}><path d="M4 6 V34 L29 20Z" /><rect x="31" y="6" width="5" height="28" /></svg>
const PlayIcon = () => <svg viewBox="0 0 40 40" width="100%" height="100%" fill={colors.red}><path d="M9 5 V35 L35 20Z" /></svg>
const PauseIcon = () => <svg viewBox="0 0 40 40" width="100%" height="100%" fill={colors.red}><rect x="7" y="5" width="9" height="30" /><rect x="24" y="5" width="9" height="30" /></svg>

const controlButton = (enabled) => ({
    width: '18%',
    aspectRatio: '1',
    display: 'flex',
    background: 'transparent',
    border: 'none',
    padding: 0,
    cursor: enabled ? 'pointer' : 'default',
    opacity: enabled ? 1 : 0.35,
});

// small text-style toggle under the cassette, red when on
const toggleButton = (on) => ({
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    background: 'transparent',
    border: 'none',
    padding: 0,
    cursor: 'pointer',
    fontFamily: 'inherit',
    fontSize: '14px',
    letterSpacing: 'inherit',
    color: on ? colors.red : colors.muted,
});

// the big "now playing" screen: cassette with the controls in its bottom window, progress bar under it
// player is what usePlayer() returns (same as NowPlaying)
export const CassettePlayer = ({ player }) => {
    const { currentSong: song, isPlaying, currentTime, duration, volume, hasNext, shuffle, repeat, currentSide } = player;
    // fall back to the duration from the backend until the audio has loaded
    const total = song ? (duration || song.duration || 0) : 0;
    const percent = total ? Math.min(100, (currentTime / total) * 100) : 0;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
            <Cassette
                label={song ? `${song.songTitle}${song.author ? ` - ${song.author}` : ''}` : '-- no tape --'}
                side={currentSide}
                spinning={isPlaying}
                progress={percent / 100}
                style={{ maxWidth: '620px' }}
                controls={
                    <>
                        <button onClick={player.previous} disabled={!song} title="Previous" style={controlButton(!!song)}>
                            <PrevIcon />
                        </button>
                        <button onClick={player.togglePlay} disabled={!song} title={isPlaying ? 'Pause' : 'Play'} style={controlButton(!!song)}>
                            {isPlaying ? <PauseIcon /> : <PlayIcon />}
                        </button>
                        <button onClick={player.next} disabled={!hasNext} title="Next" style={controlButton(hasNext)}>
                            <NextIcon />
                        </button>
                    </>
                }
            />

            {/* progress bar, drag to seek. the red fill is a background gradient up to the current position */}
            <div style={{ width: 'min(450px, 80%)', marginTop: '34px' }}>
                <input
                    type="range"
                    min={0}
                    max={total}
                    step={0.1}
                    value={Math.min(currentTime, total)}
                    disabled={!song}
                    onChange={(e) => player.seek(Number(e.target.value))}
                    style={{
                        width: '100%',
                        height: '12px',
                        borderRadius: '999px',
                        appearance: 'none',
                        cursor: song ? 'pointer' : 'default',
                        accentColor: colors.red,
                        background: `linear-gradient(to right, ${colors.red} ${percent}%, #CFC5B8 ${percent}%)`,
                    }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '6px', fontSize: '18px', color: colors.muted }}>
                    <span>{formatTime(currentTime)}</span>
                    <span>{formatTime(total)}</span>
                </div>
            </div>

            {/* shuffle / repeat / master volume */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '22px', marginTop: '22px' }}>
                <button onClick={player.toggleShuffle} aria-pressed={shuffle} title={shuffle ? 'Shuffle: on' : 'Shuffle: off'} style={toggleButton(shuffle)}>
                    <Shuffle size={16} /> shuffle
                </button>
                <button onClick={player.cycleRepeat} title={REPEAT_TITLES[repeat]} style={toggleButton(repeat !== 'off')}>
                    {repeat === 'one' ? <Repeat1 size={16} /> : <Repeat size={16} />} repeat{repeat === 'one' ? ' one' : ''}
                </button>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <button onClick={player.toggleMute} title={volume === 0 ? 'Unmute' : 'Mute'} style={toggleButton(false)}>
                        {volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
                    </button>
                    <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.01}
                        value={volume}
                        onChange={(e) => player.setVolume(Number(e.target.value))}
                        style={{ width: '110px', accentColor: colors.red, cursor: 'pointer' }}
                    />
                </div>
            </div>
        </div>
    )
}