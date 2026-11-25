import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, Volume2, VolumeX } from 'lucide-react';
import { be_url } from '../config';

export const AudioPlayer = ({ song }) => {
    const { songTitle: trackTitle, author, audioUrl, thumbnailUrl } = song;
    const audioSrc = `${be_url}${audioUrl}`;
    const thumbnailSrc = thumbnailUrl ? `${be_url}${thumbnailUrl}` : null;

    const AudioRef = useRef(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [volume, setVolume] = useState(1);
    const previousVolumeRef = useRef(1);

    const togglePlayPause = () => {
        if(isPlaying){
            AudioRef.current.pause()
        }else{
            AudioRef.current.play()
        }
        setIsPlaying(!isPlaying)
    }

    // update progress bar as audio plays
    const handleTimeUpdate = () => {
        setCurrentTime(AudioRef.current.currentTime);
    };

    // capture total duration from metadata
    const handleLoadedMetadata = () => {
        setDuration(AudioRef.current.duration);
    };

    // handle manual time change
    const handleTimeChange = (e) => {
        const newTime = Number(e.target.value);
        AudioRef.current.currentTime = newTime;
        setCurrentTime(newTime);
    };

    // handle volume slider change
    const handleVolumeChange = (e) => {
        const newVolume = Number(e.target.value);
        if (newVolume > 0) {
            previousVolumeRef.current = newVolume;
        }
        AudioRef.current.volume = newVolume;
        setVolume(newVolume);
    };

    // toggle mute by clicking the volume icon
    const toggleMute = () => {
        const newVolume = volume === 0 ? previousVolumeRef.current : 0;
        AudioRef.current.volume = newVolume;
        setVolume(newVolume);
    };

    // helper to format time into min/sec
    const formatTime = (time) => {
        if (isNaN(time)) return "0:00";
        const minutes = Math.floor(time / 60);
        const seconds = Math.floor(time % 60);
        return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
    };

    return (
        <div
            style={{
                display: 'flex',
                alignItems: 'center',
                gap: '16px',
                padding: '12px',
                borderRadius: '16px',
                background: '#F5F7FA',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)'
            }}
        >
            <audio
                ref={AudioRef}
                src={audioSrc}
                onTimeUpdate={handleTimeUpdate}
                onLoadedMetadata={handleLoadedMetadata}
                onCanPlay={() => { AudioRef.current.volume = volume; }}
            />
            {thumbnailSrc && (
                <img
                    src={thumbnailSrc}
                    alt={trackTitle}
                    style={{
                        width: '96px',
                        height: '96px',
                        borderRadius: '12px',
                        objectFit: 'cover',
                        flexShrink: 0
                    }}
                />
            )}
            <div style={{ flex: 1, minWidth: 0 }}>
                <h2
                    style={{
                        margin: 0,
                        fontSize: '20px',
                        fontWeight: 600,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                    }}
                >
                    {trackTitle}
                </h2>
                {author && (
                    <p
                        style={{
                            margin: 0,
                            fontSize: '15px',
                            color: '#666',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                        }}
                    >
                        {author}
                    </p>
                )}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px' }}>
                    <input
                        type="range"
                        min={0}
                        max={duration || 0}
                        value={currentTime}
                        onChange={handleTimeChange}
                        style={{ flex: 1, accentColor: '#4A90D9', cursor: 'pointer' }}
                    />
                    <span style={{ 
                        fontSize: '14px', 
                        color: '#666', 
                        whiteSpace: 'nowrap' 
                    }}>
                        {formatTime(currentTime)} / {formatTime(duration)}
                    </span>
                </div>
            </div>
            
            <button
                onClick={togglePlayPause}
                style={{
                    background: "#AACCEE",
                    width: '48px',
                    height: '48px',
                    borderRadius: '50%',
                    border: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    flexShrink: 0
                }}
            >
                {isPlaying ? <Pause /> : <Play />}
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                <button
                    onClick={toggleMute}
                    style={{
                        background: 'transparent',
                        border: 'none',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        padding: 0,
                        color: '#666'
                    }}
                >
                    {volume === 0 ? <VolumeX size={20} /> : <Volume2 size={20} />}
                </button>
                <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={volume}
                    onChange={handleVolumeChange}
                    style={{ 
                        width: '80px', 
                        accentColor: '#4A90D9', 
                        cursor: 'pointer' 
                    }}
                />
            </div>
        </div>
    )
}