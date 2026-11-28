'use client'
import { useEffect, useRef } from 'react';
import { colors } from '../theme';

// the theme red as r, g, b so it can be drawn with different see-through amounts
const RED = '211, 49, 58';

// the halo visualizer style, drawn on a plain 2D canvas (the "bars" style is the three.js one in audioVisualizer.js)
// each one gets the canvas context, its size, and this frame's audio:
//   freq  - loudness per frequency (0-255), low to high
//   bass / energy - 0 to 1, how loud the low end / everything is right now
//   t     - seconds since the visualizer started, for slow movement
//   state - an object kept between frames, for styles that need to remember things
const STYLES = {
    // a ring in the middle that pulses with the bass, with spokes for each frequency, slowly turning
    halo(ctx, { w, h, freq, bass, t }) {
        fade(ctx, w, h, 0.25);
        const cx = w / 2;
        const cy = h / 2;
        const size = Math.min(w, h);
        const radius = size * 0.16 * (1 + bass * 0.45);
        const used = 48; // the higher bins are usually near silent, so only use the lower 48
        const spokes = used * 2; // mirrored so the ring is symmetric
        ctx.lineCap = 'round';
        for (let i = 0; i < spokes; i++) {
            const bin = 1 + (i < used ? i : spokes - 1 - i);
            const level = freq[bin] / 255;
            const angle = (i / spokes) * Math.PI * 2 + t * 0.15;
            const length = size * 0.04 + level * size * 0.3;
            ctx.beginPath();
            ctx.lineWidth = 3;
            ctx.strokeStyle = `rgba(${RED}, ${0.35 + level * 0.65})`;
            ctx.moveTo(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
            ctx.lineTo(cx + Math.cos(angle) * (radius + length), cy + Math.sin(angle) * (radius + length));
            ctx.stroke();
        }
        ctx.beginPath();
        ctx.lineWidth = 4;
        ctx.strokeStyle = colors.red;
        ctx.arc(cx, cy, radius * 0.92, 0, Math.PI * 2);
        ctx.stroke();
    },
};

// fades what's already on the canvas a bit each frame, which leaves short trails behind moving things
// (destination-out erases toward see-through, so the page background shows through instead of a solid color)
function fade(ctx, w, h, amount) {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = `rgba(0, 0, 0, ${amount})`;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
}

// average loudness of a range of frequency bins, 0 to 1
function band(freq, from, to) {
    let sum = 0;
    for (let i = from; i <= to; i++) sum += freq[i];
    return sum / (to - from + 1) / 255;
}

export const CANVAS_STYLES = Object.keys(STYLES);

// fills its parent; draws `style` (a key of STYLES) from the analyser every frame
export function CanvasVisualizer({ analyser, style }) {
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        const draw = STYLES[style];
        const freq = new Uint8Array(analyser.frequencyBinCount);
        const state = {};
        const start = performance.now();
        let w = 0;
        let h = 0;
        let frame;

        // match the canvas to its on-screen size (times the screen's pixel density so it isn't blurry)
        const resize = () => {
            const dpr = window.devicePixelRatio || 1;
            w = canvas.clientWidth;
            h = canvas.clientHeight;
            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        const observer = new ResizeObserver(resize);
        observer.observe(canvas);
        resize();

        const tick = () => {
            analyser.getByteFrequencyData(freq);
            draw(ctx, {
                w, h, freq, state,
                bass: band(freq, 1, 4),
                energy: band(freq, 1, 40),
                t: (performance.now() - start) / 1000,
            });
            frame = requestAnimationFrame(tick);
        };
        tick();

        return () => {
            cancelAnimationFrame(frame);
            observer.disconnect();
        };
    }, [analyser, style]);

    return <canvas ref={canvasRef} style={{ display: 'block', width: '100%', height: '100%' }} />;
}
