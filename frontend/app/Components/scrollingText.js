import React, { useState, useRef, useEffect } from 'react';

// gap between the end of the text and the start of the repeat while it scrolls
const GAP_PX = 48;

// text that scrolls sideways (like a marquee) when it doesn't fit, and sits still when it does
// mode:
//   'always' - keeps scrolling (now playing bar, cassette label)
//   'hover'  - only scrolls while hovered, or while a parent with className="marquee-host" is hovered (song rows, sidebar)
// speed: pixels per second
// the animation itself is the "marquee" keyframes + classes in globals.css
export function ScrollingText({ children, mode = 'always', speed = 40, style, title }) {
    const boxRef = useRef(null);
    const textRef = useRef(null);
    // widths measured from the page, 0 until the first measurement
    const [boxWidth, setBoxWidth] = useState(0);
    const [textWidth, setTextWidth] = useState(0);

    // re-measure whenever the box or the text changes size (window resize, text edited, font loaded...)
    // ResizeObserver also runs once right away, so this covers the first measurement too
    useEffect(() => {
        const box = boxRef.current;
        const text = textRef.current;
        const observer = new ResizeObserver(() => {
            setBoxWidth(box.clientWidth);
            setTextWidth(text.scrollWidth);
        });
        observer.observe(box);
        observer.observe(text);
        return () => observer.disconnect();
    }, []);

    // 1px of slack so rounding doesn't make text that fits scroll
    const overflowing = textWidth > boxWidth + 1;
    // one loop moves the text left by its own width plus the gap, then the repeat is exactly where the text started
    const distance = textWidth + GAP_PX;
    // the extra 1.5s is the pause at the start of each loop (see the keyframes)
    const duration = distance / speed + 1.5;

    return (
        <span
            ref={boxRef}
            title={title}
            className={overflowing ? `marquee marquee-${mode}` : undefined}
            style={{
                display: 'block',
                minWidth: 0,
                overflow: 'hidden',
                whiteSpace: 'nowrap',
                // fade the right edge so it's clear the text continues
                maskImage: overflowing ? 'linear-gradient(to right, black calc(100% - 24px), transparent)' : undefined,
                ...style,
            }}
        >
            <span
                className="marquee-track"
                style={{
                    display: 'inline-flex',
                    gap: `${GAP_PX}px`,
                    '--marquee-distance': `${distance}px`,
                    '--marquee-duration': `${duration}s`,
                }}
            >
                <span ref={textRef} style={{ display: 'inline-block' }}>{children}</span>
                {/* the repeat that scrolls in behind the text; hidden from screen readers so it's only read once */}
                {overflowing && <span aria-hidden="true">{children}</span>}
            </span>
        </span>
    );
}
