import React from 'react';

// a song shown as plain text: click it to play, click again to pause (the actual audio is in usePlayer)
// isCurrent: this is the song loaded in the now playing bar (shown in blue)
// isPlaying: the current song is playing right now
// onPlayPause: called when the song is clicked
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
                // title and author on one line; if it's too long the title gets the "..." first
                display: 'flex',
                alignItems: 'baseline',
                gap: '8px',
                width: '100%',
                minWidth: 0,
                padding: 0,
                border: 'none',
                background: 'transparent',
                textAlign: 'left',
                cursor: 'pointer',
                color: isCurrent ? '#1F5FA0' : 'inherit'
            }}
        >
            <span
                style={{
                    minWidth: 0,
                    fontSize: '16px',
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                }}
            >
                {trackTitle}
            </span>
            {author && (
                <span
                    style={{
                        flexShrink: 0,
                        maxWidth: '40%',
                        fontSize: '13px',
                        color: isCurrent ? '#4A90D9' : '#666',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                    }}
                >
                    {author}
                </span>
            )}
        </button>
    )
}
