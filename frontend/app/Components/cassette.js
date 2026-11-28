'use client'
import { useId } from 'react'
import { ScrollingText } from './scrollingText'

// colors used by the cassette drawing
const cream = '#F2ECE2'
const ink = '#141414'
const red = '#D3313A'
const windowTint = '#2E2A27'  // smoky see-through plastic of the reel window
const tapeBrown = '#6B4630'   // wound tape

// radius of the wound tape on a reel: empty (just past the hub, which is r=30) to full
const PACK_MIN = 33
const PACK_MAX = 58

// the little "+" screws in each corner
function Screw({ x, y }) {
  return (
    <g>
      <circle cx={x} cy={y} r={11} fill={cream} />
      <path d={`M${x - 6} ${y}h12M${x} ${y - 6}v12`} stroke={ink} strokeWidth={3} />
    </g>
  )
}

// one tape reel, spins while the song is playing
// animate-spin is tailwind's spin animation, transformBox makes it turn around the reel's own center
function Reel({ x, y, spinning }) {
  return (
    <g
      className={spinning ? 'animate-spin' : undefined}
      style={{ transformBox: 'fill-box', transformOrigin: 'center', animationDuration: '2.4s' }}
    >
      <circle cx={x} cy={y} r={30} fill={cream} />
      <circle cx={x} cy={y} r={24} fill={ink} />
      <circle cx={x} cy={y} r={19} fill={cream} />
      {[0, 60, 120, 180, 240, 300].map(a => (
        <rect key={a} x={x - 3} y={y - 18} width={6} height={8} rx={1.5} fill={ink} transform={`rotate(${a} ${x} ${y})`} />
      ))}
      <circle cx={x} cy={y} r={6} fill={ink} />
    </g>
  )
}

// the tape wound around a hub: a plain brown disc
// r is how much tape is on this reel, it doesn't need to spin since it's round
function TapePack({ x, y, r }) {
  return <circle cx={x} cy={y} r={r} fill={tapeBrown} />
}

// cassette drawing from the mockup
// label: the text on the cream strip at the top
// side: the letter on the badge on the left, 'A' or 'B'
// spinning: turns the reels (pass player.isPlaying)
// progress: 0 to 1, how far through the song; the tape moves from the left reel to the right one
// controls: buttons shown in the cream window at the bottom (the big player), leave out for the small decorative one
export function Cassette({ label, side = 'A', spinning = false, progress = 0, controls, style }) {
  // unique id for the window clip, in case two cassettes are on the page at once
  const windowClipId = `cassette-window-${useId().replace(/:/g, '')}`
  // tape pack sizes: just bigger than the hub when empty, filling past the window edge when full
  const p = Math.min(1, Math.max(0, progress || 0))
  const leftPack = PACK_MIN + (1 - p) * (PACK_MAX - PACK_MIN)
  const rightPack = PACK_MIN + p * (PACK_MAX - PACK_MIN)

  return (
    // containerType lets the label text scale with the cassette's width
    <div style={{ position: 'relative', width: '100%', aspectRatio: '640 / 420', containerType: 'inline-size', ...style }}>
      <svg viewBox="0 0 640 420" style={{ display: 'block', width: '100%', height: '100%' }} aria-hidden="true">
        {/* shell */}
        <rect x={4} y={4} width={632} height={412} rx={22} fill={ink} />
        <rect x={14} y={14} width={612} height={392} rx={16} fill="none" stroke={cream} strokeWidth={2.5} />

        {/* label card with angled shoulders */}
        <path d="M34 300 V92 L92 52 H548 L606 92 V300 Q606 312 594 312 H46 Q34 312 34 300Z" fill={ink} stroke={cream} strokeWidth={2.5} />
        <rect x={110} y={38} width={420} height={42} fill={cream} />

        {/* red band with thin stripes */}
        <rect x={34} y={100} width={572} height={156} fill={red} />
        <rect x={34} y={108} width={572} height={2.5} fill={ink} />
        <rect x={34} y={246} width={572} height={2.5} fill={ink} />

        {/* reel window: smoky see-through window with the wound tape (brown) around each hub */}
        <defs>
          <clipPath id={windowClipId}>
            <rect x={172} y={131} width={296} height={90} rx={45} />
          </clipPath>
        </defs>
        <rect x={160} y={120} width={320} height={112} rx={56} fill={ink} />
        <rect x={172} y={131} width={296} height={90} rx={45} fill={windowTint} />
        {/* the tape packs, cut off by the window like on a real cassette */}
        <g clipPath={`url(#${windowClipId})`}>
          <TapePack x={230} y={176} r={leftPack} />
          <TapePack x={410} y={176} r={rightPack} />
        </g>
        <rect x={172} y={131} width={296} height={90} rx={45} fill="none" stroke={cream} strokeWidth={3} />
        <Reel x={230} y={176} spinning={spinning} />
        <Reel x={410} y={176} spinning={spinning} />

        {/* side badge, shows which side of the list is open / playing */}
        <rect x={50} y={152} width={46} height={50} rx={6} fill={cream} />
        <text x={73} y={190} textAnchor="middle" fontSize={34} fontWeight={700} fill={ink} fontFamily="Arial, sans-serif">{side}</text>

        {/* bottom window: a cream panel for the controls, or the holes */}
        <path d="M150 412 L192 318 H448 L490 412" fill={ink} stroke={cream} strokeWidth={2.5} />
        {controls ? (
          <rect x={206} y={330} width={228} height={70} fill={cream} />
        ) : (
          // like a real cassette: one straight row, mirrored around the middle,
          // round capstan holes on the outside and square guide-pin holes on the inside
          <g fill="none" stroke={cream} strokeWidth={4}>
            <circle cx={228} cy={372} r={10} />
            <rect x={267} y={363} width={18} height={18} />
            <rect x={355} y={363} width={18} height={18} />
            <circle cx={412} cy={372} r={10} />
          </g>
        )}

        <Screw x={38} y={38} />
        <Screw x={602} y={38} />
        <Screw x={38} y={382} />
        <Screw x={602} y={382} />
      </svg>

      {/* label text sits on top of the cream strip, scrolls sideways if it's too long */}
      <div
        title={label}
        style={{
          position: 'absolute', left: '18.5%', width: '63%', top: '9.3%', height: '9.8%',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '4.2cqi', color: ink, letterSpacing: '0.06em',
        }}
      >
        {/* maxWidth keeps short labels centered, long ones fill the strip and scroll */}
        <ScrollingText style={{ maxWidth: '100%' }}>{label}</ScrollingText>
      </div>

      {/* controls sit on top of the cream panel in the bottom window */}
      {controls && (
        <div
          style={{
            position: 'absolute', left: '32.2%', width: '35.6%', top: '78.6%', height: '16.7%',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '9%',
          }}
        >
          {controls}
        </div>
      )}
    </div>
  )
}