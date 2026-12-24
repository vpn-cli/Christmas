import { useEffect, useRef, useState } from "react";
import { BEAT, beatNow } from "../audio/jingle";
import { LETTER } from "../card";
import type { Look } from "../figure/people";
import { Trio } from "./Toon";

// Where what is written on the letter is kept, in this browser.
const KEY = "merry-christmas-letter";
// Getting ready, a jump, getting ready, the other jump: one drawing to each beat of the tune.
const ORDER = [0, 1, 0, 2];
// Where each of the three is across the sticker, as a share of its width.
const UNDER = [23.9, 50, 76.1];

function kept() {
  try {
    return window.localStorage.getItem(KEY) ?? LETTER.body;
  } catch {
    return LETTER.body;
  }
}

// Which drawing of the sticker to show. It keeps time with the tune, or with the clock while the
// tune is off, and holds the jump when movement is turned down.
function useDrawing(still: boolean) {
  const [step, setStep] = useState(1);

  useEffect(() => {
    if (still) {
      setStep(1);
      return;
    }
    let request = 0;
    let last = -1;
    const tick = () => {
      const count = Math.floor(beatNow() ?? performance.now() / 1000 / BEAT);
      if (count !== last) {
        last = count;
        setStep(((count % ORDER.length) + ORDER.length) % ORDER.length);
      }
      request = requestAnimationFrame(tick);
    };
    request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, [still]);

  return ORDER[step];
}

function Stamp() {
  return (
    <svg className="letter__stamp" viewBox="0 0 128 84" aria-hidden="true">
      <g fill="none" stroke="#4a1714" strokeWidth="2.6" strokeLinecap="round" opacity="0.34">
        <path d="M4 22q8-7 16 0t16 0 16 0 16 0M4 38q8-7 16 0t16 0 16 0 16 0M4 54q8-7 16 0t16 0 16 0 16 0" />
        <circle cx="34" cy="38" r="27" />
      </g>
      <rect x="66" y="6" width="56" height="72" rx="3" fill="#fffaf0" stroke="#4a1714" strokeWidth="2.6" />
      {/* Its edge is cut into small bites, as a stamp's is. */}
      <rect x="66" y="6" width="56" height="72" rx="3" fill="none" stroke="#fff3dc" strokeWidth="6" strokeLinecap="round" strokeDasharray="0.1 8" />
      <rect x="74" y="14" width="40" height="56" rx="2" fill="#c63a32" />
      <path d="M94 22l11 14h-5.6l8.6 12h-10.6v10h-6.8v-10h-10.6l8.6-12h-5.6z" fill="#fff3dc" />
    </svg>
  );
}
