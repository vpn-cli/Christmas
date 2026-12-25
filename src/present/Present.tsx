import { STICKERS } from "../letter/Mail";

// The cover: a present, wrapped, tied with a ribbon and labelled. The card is made ready inside it, and
// how far along that is shows in how far Snoopy has come along the ribbon. Opened, he drives off with the
// ribbon and the bow, the label drops, and the paper tears down the middle.

// How long after it is opened the paper is far enough apart for the friends to jump out, and when all of
// it is gone, in milliseconds.
export const OUT = 640;
export const GONE = 1900;

// Bits of paper that fly off where it tears: how far each goes, how far it turns, how large it is, how
// high up the tear it comes from, and when it leaves.
const SCRAPS = [
  [-190, 210, -260, 30, 12, 0],
  [150, 260, 300, 24, 16, 30],
  [-90, 330, 220, 20, 24, 60],
  [230, 190, -340, 28, 30, 50],
  [-260, 280, 380, 22, 38, 90],
  [110, 350, -200, 32, 44, 80],
  [-140, 240, 290, 26, 52, 120],
  [270, 300, 250, 20, 58, 110],
  [-60, 270, -310, 28, 66, 150],
  [180, 220, 330, 24, 74, 140],
].map(([x, y, turn, size, from, wait]) => ({
  "--x": `${x}px`,
  "--y": `${y}px`,
  "--turn": `${turn}deg`,
  "--size": `${size}px`,
  "--from": `${from}%`,
  "--wait": `${wait}ms`,
})) as React.CSSProperties[];

// The bow: two loops, two tails, and the knot that holds them.
function Bow() {
  const loop = (
    <>
      <path
        d="M150 78C132 46 92 12 54 13 22 14 10 45 12 77c2 33 23 57 51 55 36-2 67-27 87-54Z"
        fill="#f6c453"
      />
      <path d="M136 78c-22-20-50-38-73-36-20 2-26 19-25 36 2 19 14 31 32 29 25-3 47-14 66-29Z" fill="#c4841f" stroke="none" />
      <path d="M28 52c5-14 15-22 30-22" stroke="#ffe7a9" strokeWidth="7" />
      <path d="M138 69c-13-12-28-21-42-26M139 88c-13 8-27 14-42 17" strokeWidth="3.4" />
    </>
  );
  const tail = (
    <>
      <path d="M140 90c-14 28-39 59-72 86l27 1 5 27c32-32 53-68 60-106Z" fill="#eeb53d" />
      <path d="M143 104c-10 24-26 47-46 68" strokeWidth="3" opacity="0.55" />
    </>
  );
  return (
    // What is towed off is the box round the drawing. The drawing throws the shadow.
    <div className="cover__bow">
      <svg viewBox="0 0 300 210" aria-hidden="true" fill="none" stroke="#4a1714" strokeWidth="4.6" strokeLinejoin="round" strokeLinecap="round">
        {tail}
        <g transform="translate(300 0) scale(-1 1)">{tail}</g>
        {loop}
        <g transform="translate(300 0) scale(-1 1)">{loop}</g>
        <path d="M126 57c13-5 35-5 48 0 6 13 6 30 0 43-13 5-35 5-48 0-6-13-6-30 0-43Z" fill="#f9cf69" />
        <path d="M139 64c-3 9-3 20 0 29M161 64c3 9 3 20 0 29" strokeWidth="3" opacity="0.7" />
      </svg>
    </div>
  );
}

export function Present({
  to,
  from,
  along,
  ready,
  asked,
  open,
  onOpen,
}: {
  to: string;
  from: string;
  // How far along it is with getting ready, from 0 to 1, and whether it is.
  along: number;
  ready: boolean;
  // Someone would not wait: it opens as soon as it is ready.
  asked: boolean;
  open: boolean;
  onOpen: () => void;
}) {
  return (
    // All of it can be tapped. The label is the button, for the keyboard and for screen readers.
    <div className={ready ? "cover is-ready" : "cover"} inert={open} onClick={onOpen} style={{ "--along": ready ? 1 : along } as React.CSSProperties}>
      <div className="cover__half cover__half--left" />
      <div className="cover__half cover__half--right" />
      {SCRAPS.map((scrap, index) => (
        <i key={index} className="cover__scrap" style={scrap} />
      ))}

      <div className="cover__down" />
      {/* The ribbon that runs across is Snoopy's road. */}
      <div className="cover__road">
        <div className="cover__lane" />
      </div>
      <Bow />

      <button type="button" className="cover__tag" autoFocus>
        <svg className="cover__label" viewBox="0 0 260 200" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
          {/* The string, from the knot down through the hole */}
          {[
            ["#4a1714", 7, undefined],
            ["#fffaf0", 3.6, undefined],
            ["#c63a32", 3.6, "4 7"],
          ].map(([color, thick, dashes]) => (
            <path key={color} d="M128-28c-7 20-8 42 2 62 11-20 11-42 4-62" stroke={color as string} strokeWidth={thick as number} strokeDasharray={dashes as string} />
          ))}
          <path
            d="M62 5h136c6 0 11 3 15 7l34 38c4 5 7 10 7 17v112c0 9-7 16-16 16H22c-9 0-16-7-16-16V67c0-7 3-12 7-17l34-38c4-4 9-7 15-7Z"
            fill="#fff3dc"
            stroke="#4a1714"
            strokeWidth="4"
          />
          <path d="M64 13h132c4 0 8 2 11 5l33 37c3 4 5 7 5 12v110c0 6-4 10-10 10H25c-6 0-10-4-10-10V67c0-5 2-8 5-12l33-37c3-3 7-5 11-5Z" stroke="#c63a32" strokeWidth="2" strokeDasharray="7 7" opacity="0.6" />
          <circle cx="130" cy="34" r="12" fill="#c63a32" stroke="#4a1714" strokeWidth="3" />
          <circle cx="130" cy="34" r="4.6" fill="#4a1714" />
          <path d="M127 34c1-9 2-18 1-28M133 34c0-9 0-18-1-28" stroke="#fffaf0" strokeWidth="3" />
        </svg>
        <span className="cover__to">
          <small>To</small> {to}
        </span>
        <span className="cover__from">
          <small>From</small> {from}
        </span>
        <span className="cover__open" role="status">
          {ready ? "Unwrap to open" : asked ? "Unwrapping in a moment" : "On its way"}
        </span>
      </button>

      <span className="cover__rider" aria-hidden="true">
        <img src={`${STICKERS}snoopy-v1/r5c2.png`} alt="" draggable={false} />
      </span>
    </div>
  );
}
