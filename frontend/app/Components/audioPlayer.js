import React from 'react';
import { ScrollingText } from './scrollingText';
import { colors } from '../theme';

// a song shown as plain text: click it to play, click again to pause (the actual audio is in usePlayer)
// isCurrent: this is the song loaded in the player (the row gets a pink background in page.js)
// isPlaying: the current song is playing right now
// onPlayPause: called when the song is clicked
// title + author scroll sideways if they don't fit: always for the current song,
// otherwise while the row is hovered (the row in page.js has className="marquee-host")
export const AudioPlayer = ({ song, isCurrent = false, isPlaying = false, onPlayPause }) => {
    const { songTitle: trackTitle, author } = song;
    const label = isCurrent && isPlaying ? `Pause ${trackTitle}` : `Play ${trackTitle}`;

    return (
        // a <button> so it works with the keyboard too, styled to look like plain text
        // hover:underline is a tailwind class (hover can't be done with inline styles)
        <button
            onClick={onPlayPause}
            title={label}
            aria-label={label}
            className="hover:underline"
            style={{
                display: 'block',
                width: '100%',
                minWidth: 0,
                padding: 0,
                border: 'none',
                background: 'transparent',
                textAlign: 'left',
                cursor: 'pointer',
                fontFamily: 'inherit',
                letterSpacing: 'inherit',
                color: colors.ink
            }}
        >
            <ScrollingText mode={isCurrent ? 'always' : 'hover'}>
                <span style={{ fontSize: '16px', fontWeight: 700 }}>{trackTitle}</span>
                {author && <span style={{ fontSize: '13px', color: colors.text, marginLeft: '10px' }}>{author}</span>}
            </ScrollingText>
        </button>
    )
}
