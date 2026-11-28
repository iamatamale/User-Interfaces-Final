import React, { useEffect, useRef } from 'react';
import { colors } from '../theme';

// which frequency bins each bar listens to (the analyser has 64 bins with fftSize 128):
// left = bass, middle = mids, right = highs. bin 0 is skipped, it's mostly rumble
const BANDS = [[1, 4], [5, 16], [17, 40]];
// the shortest a bar gets, as a fraction of the full height, so they never disappear completely
const MIN = 0.15;

// the three little red bars next to "now playing" in the sidebar
// analyser: player.analyser (a Web Audio AnalyserNode). each bar's height follows the loudness of its band.
// if there's no analyser (the browser blocked it or setup failed) they bounce with a css animation instead
export const LevelBars = ({ analyser }) => {
    const barRefs = useRef([]);

    useEffect(() => {
        if (!analyser) return;
        const data = new Uint8Array(analyser.frequencyBinCount);
        let frame;

        // every animation frame: read the frequencies and set each bar's height straight on the element
        // (not through state, so React doesn't re-render 60 times a second)
        const tick = () => {
            analyser.getByteFrequencyData(data);
            BANDS.forEach(([from, to], i) => {
                let sum = 0;
                for (let b = from; b <= to; b++) sum += data[b];
                const level = sum / (to - from + 1) / 255;
                const bar = barRefs.current[i];
                if (bar) bar.style.height = `${(MIN + level * (1 - MIN)) * 100}%`;
            });
            frame = requestAnimationFrame(tick);
        };
        tick();
        return () => cancelAnimationFrame(frame);
    }, [analyser]);

    return (
        <span
            aria-hidden="true"
            className={analyser ? undefined : 'level-bars-fallback'}
            style={{ display: 'flex', alignItems: 'flex-end', gap: '3px', height: '16px' }}
        >
            {[0.6, 1, 0.4].map((startHeight, i) => (
                <span
                    key={i}
                    ref={el => { barRefs.current[i] = el; }}
                    style={{
                        width: '4px',
                        height: `${startHeight * 100}%`,
                        background: colors.red,
                        // smooths the jumps between frames a little
                        transition: 'height 90ms linear'
                    }}
                />
            ))}
        </span>
    );
};
