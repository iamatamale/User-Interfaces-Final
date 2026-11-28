import React, { useState, useRef, useEffect } from 'react';
import { be_url } from '../config';
import { useStoredNumber } from './useStoredNumber';

// repeat cycles through these when the repeat button is clicked
const REPEAT_MODES = ['off', 'all', 'one'];

// the list in a random order, with `first` at the front so the current song keeps playing
function shuffledWithFirst(list, first) {
    const rest = list.filter(s => !first || s.id !== first.id);
    // Fisher-Yates shuffle
    for (let i = rest.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [rest[i], rest[j]] = [rest[j], rest[i]];
    }
    return first ? [first, ...rest] : rest;
}

// all playback lives here, using a single <audio> element for the whole page
// so the song keeps playing when you switch playlists in the sidebar
// the page renders {player.audioElement} once, somewhere on the page
export function usePlayer() {
    // the <audio> element, only touched in effects and event handlers
    const audioRef = useRef(null);
    // the list the current song was started from, in its original order
    const [originalQueue, setOriginalQueue] = useState([]);
    // the order songs actually play in: originalQueue, or a shuffled copy when shuffle is on
    const [queue, setQueue] = useState([]);
    const [shuffle, setShuffle] = useState(false);
    // 'off' = stop at the end, 'all' = loop the list, 'one' = loop the current song
    const [repeat, setRepeat] = useState('off');
    const [currentSong, setCurrentSong] = useState(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    // master volume (0 to 1), and the volume to go back to when unmuting
    // saved in the browser, so the volume is remembered after a reload
    const [storedVolume, setVolumeState] = useStoredNumber('volume', 1);
    // keep a saved value between 0 and 1 in case it was edited by hand
    const volume = Math.min(1, Math.max(0, storedVolume));
    const previousVolumeRef = useRef(1);
    // web audio analyser for the background visualizer, made on the first play
    const audioCtxRef = useRef(null);
    const [analyser, setAnalyser] = useState(null);

    // browsers only let an AudioContext start after the user has clicked something, and
    // createMediaElementSource can only be called once per <audio>, so this runs once on the first play
    // the context is never closed: closing it would cut the audio, and the audio element lives as long as the page
    // in a try/catch so if it fails the song still plays, just without the visualizer
    const ensureAnalyser = () => {
        if (audioCtxRef.current) {
            if (audioCtxRef.current.state === 'suspended') audioCtxRef.current.resume();
            return;
        }
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            const audioCtx = new AudioContext();
            const source = audioCtx.createMediaElementSource(audioRef.current);
            const analyserNode = audioCtx.createAnalyser();
            analyserNode.fftSize = 128;
            // sensitivity: a sound this loud (in dB) fills a bar to the top. the default is -30,
            // higher = less sensitive (bars need louder sound to max out), lower = more sensitive
            analyserNode.maxDecibels = -20;
            // audio -> analyser -> speakers
            source.connect(analyserNode);
            analyserNode.connect(audioCtx.destination);
            audioCtxRef.current = audioCtx;
            setAnalyser(analyserNode);
        } catch (err) {
            console.error('Audio visualizer setup failed, continuing without it:', err);
        }
    };

    const currentSrc = currentSong ? `${be_url}${currentSong.audioUrl}` : null;

    // load and start the new song whenever the current song changes
    useEffect(() => {
        const audio = audioRef.current;
        if (!currentSrc) {
            audio.pause();
            audio.removeAttribute('src');
            return;
        }
        audio.src = currentSrc;
        // play() can be rejected (ex: the browser blocks autoplay), the play button still works after that
        audio.play().catch(() => {});
    }, [currentSrc]);

    // apply the master volume whenever it changes
    useEffect(() => {
        audioRef.current.volume = volume;
    }, [volume]);

    // switch to a song in the queue, or restart it if it's already the current one
    const goTo = (song) => {
        if (currentSong && song.id === currentSong.id) {
            audioRef.current.currentTime = 0;
            audioRef.current.play().catch(() => {});
            return;
        }
        setCurrentSong(song);
        setCurrentTime(0);
        setDuration(song.duration);
    };

    // start a song from a list (all songs, or a playlist); that list becomes the queue
    const playSong = (song, list) => {
        setOriginalQueue(list);
        setQueue(shuffle ? shuffledWithFirst(list, song) : list);
        if (currentSong && song.id === currentSong.id) {
            audioRef.current.play().catch(() => {});
        } else {
            goTo(song);
        }
    };

    const togglePlay = () => {
        if (!currentSong) return;
        if (audioRef.current.paused) {
            audioRef.current.play().catch(() => {});
        } else {
            audioRef.current.pause();
        }
    };

    const currentIndex = currentSong ? queue.findIndex(s => s.id === currentSong.id) : -1;
    // which side of the tape the current song is on, in the list it was started from (side B = second half)
    // ignores shuffle, so it matches the SIDE A / SIDE B tabs on the page
    const originalIndex = currentSong ? originalQueue.findIndex(s => s.id === currentSong.id) : -1;
    const currentSide = originalIndex >= Math.ceil(originalQueue.length / 2) ? 'B' : 'A';
    const isLast = currentIndex === queue.length - 1;
    // with repeat all, the last song wraps around to the first, so there's always a next song
    const hasNext = currentIndex !== -1 && (!isLast || repeat === 'all');

    // next song in the queue (wrapping around with repeat all), or stop at the end
    const next = () => {
        if (currentIndex === -1) {
            audioRef.current.pause();
        } else if (!isLast) {
            goTo(queue[currentIndex + 1]);
        } else if (repeat === 'all') {
            goTo(queue[0]);
        } else {
            audioRef.current.pause();
        }
    };

    // a few seconds in: restart the song, otherwise go to the previous one
    // (from the first song, repeat all wraps around to the last one)
    const previous = () => {
        if (!currentSong) return;
        if (audioRef.current.currentTime > 3 || currentIndex === -1) {
            audioRef.current.currentTime = 0;
        } else if (currentIndex > 0) {
            goTo(queue[currentIndex - 1]);
        } else if (repeat === 'all') {
            goTo(queue[queue.length - 1]);
        } else {
            audioRef.current.currentTime = 0;
        }
    };

    // song finished: replay it with repeat one, otherwise move on
    const handleEnded = () => {
        if (repeat === 'one') {
            audioRef.current.currentTime = 0;
            audioRef.current.play().catch(() => {});
        } else {
            next();
        }
    };

    // shuffle the rest of the queue (current song stays first), or put it back in the original order
    // either way the current song keeps playing, next/previous just follow the new order
    const toggleShuffle = () => {
        const turningOn = !shuffle;
        setShuffle(turningOn);
        setQueue(turningOn ? shuffledWithFirst(originalQueue, currentSong) : originalQueue);
    };

    // off -> all -> one -> off
    const cycleRepeat = () => {
        setRepeat(REPEAT_MODES[(REPEAT_MODES.indexOf(repeat) + 1) % REPEAT_MODES.length]);
    };

    const seek = (time) => {
        audioRef.current.currentTime = time;
        setCurrentTime(time);
    };

    const setVolume = (newVolume) => {
        if (newVolume > 0) {
            previousVolumeRef.current = newVolume;
        }
        setVolumeState(newVolume);
    };

    // mute, or restore the volume from before muting
    const toggleMute = () => {
        setVolumeState(volume === 0 ? previousVolumeRef.current : 0);
    };

    // a song's title/author was edited, swap in the new version so the now playing bar updates
    // the audio file didn't change, so playback isn't interrupted
    const updateSong = (updated) => {
        const swap = (list) => list.map(s => s.id === updated.id ? updated : s);
        setOriginalQueue(swap);
        setQueue(swap);
        setCurrentSong(prev => prev && prev.id === updated.id ? updated : prev);
    };

    // a song was deleted, take it out of the queue and stop it if it was playing
    const removeSong = (id) => {
        const remove = (list) => list.filter(s => s.id !== id);
        setOriginalQueue(remove);
        setQueue(remove);
        if (currentSong && currentSong.id === id) {
            setCurrentSong(null);
        }
    };

    // the page's one <audio> element
    const audioElement = (
        <audio
            ref={audioRef}
            // the songs come from the backend on another port, the analyser can only read them with cors
            crossOrigin="anonymous"
            onPlay={() => { ensureAnalyser(); setIsPlaying(true); }}
            onPause={() => setIsPlaying(false)}
            onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
            onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
            onEnded={handleEnded}
        />
    );

    return {
        audioElement,
        analyser,
        currentSong,
        isPlaying,
        currentTime,
        duration,
        volume,
        hasNext,
        currentSide,
        shuffle,
        repeat,
        playSong,
        togglePlay,
        next,
        previous,
        seek,
        setVolume,
        toggleMute,
        toggleShuffle,
        cycleRepeat,
        updateSong,
        removeSong,
    };
}
