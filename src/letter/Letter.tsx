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
