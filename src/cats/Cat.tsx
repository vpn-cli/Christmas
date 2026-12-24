import { useEffect, useRef } from "react";
import { beatNow, songNow } from "../audio/music";
import { BEAT, DRUMS, FIRST, SHAKES, STEPS, TUNE } from "./score";

// Bongo Cat, cut out as a sticker, playing along with the song: one on the bongos, one on the
// melody and one on the tambourine. All three sing it. The cat is StrayRogue's drawing, and its
// pictures come from bongo.cat. tools/cats.py cuts them out, into public/cats.
export type CatId = "drums" | "tune" | "shaker";

// How large a frame of each cat's picture is. They are all drawn to one scale.
export const FRAME: Record<CatId, { wide: number; high: number }> = {
  drums: { wide: 468, high: 409 },
  tune: { wide: 512, high: 435 },
  shaker: { wide: 409, high: 335 },
};

// A picture holds eight frames: 1 for the left paw down, 2 for the right paw down, 4 for singing.
const LEFT = 1;
const RIGHT = 2;
const SINGING = 4;
const FRAMES = 8;

// The longest a paw stays down, in seconds.
const DOWN = 0.14;

// When one of those things begins and ends, in seconds from the start of the song.
type Part = { bit: number; from: number[]; to: number[] };

const when = (step: number) => FIRST + (step * BEAT) / STEPS;

// A paw that strikes at each of these steps, and is up again in good time for its next stroke.
function paw(bit: number, steps: number[]): Part {
  const from = steps.map(when);
  return { bit, from, to: from.map((at, i) => at + Math.min(DOWN, ((from[i + 1] ?? Infinity) - at) * 0.6)) };
}

// The melody, sung: the mouth is open for as long as a note is held, nearly.
const SONG: Part = {
  bit: SINGING,
  from: TUNE.map(([step]) => when(step)),
  to: TUNE.map(([step, held]) => when(step + held) - Math.min(0.07, (held * BEAT) / STEPS / 2)),
};

const PARTS: Record<CatId, Part[]> = {
  drums: [SONG, ...[LEFT, RIGHT].map((bit) => paw(bit, DRUMS.filter((hit) => hit[1] === bit).map(([step]) => step)))],
  // The paws take the notes in turn.
  tune: [SONG, ...[LEFT, RIGHT].map((bit, turn) => paw(bit, TUNE.filter((_, i) => i % 2 === turn).map(([step]) => step)))],
  shaker: [SONG, paw(RIGHT, SHAKES)],
};

// The frame a cat is on, that far into the song.
export function frameAt(id: CatId, time: number) {
  let frame = 0;
  for (const { bit, from, to } of PARTS[id]) {
    // The last one to have begun by then.
    let low = 0;
    let high = from.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (from[middle] <= time) low = middle + 1;
      else high = middle;
    }
    if (low > 0 && time < to[low - 1]) frame |= bit;
  }
  return frame;
}

export function Cat({
  id,
  still,
  quiet,
}: {
  id: CatId;
  // With movement turned down it sits with its paws up.
  still: boolean;
  // Behind the open letter only its paws and mouth move, which costs the machine less.
  quiet: boolean;
}) {
  const node = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const cat = node.current;
    if (!cat) return;
    const show = (frame: number) => (cat.style.backgroundPositionX = `${(frame / (FRAMES - 1)) * 100}%`);
    show(0);
    cat.style.transform = "";
    if (still) return;

    let request = 0;
    let last = 0;
    const tick = () => {
      request = requestAnimationFrame(tick);
      const time = songNow();
      const frame = time === null ? 0 : frameAt(id, time);
      if (frame !== last) show((last = frame));
      if (quiet) return;
      // It rocks from side to side, a beat each way, and gives a little at each beat.
      const beat = beatNow();
      if (beat === null) cat.style.transform = "";
      else {
        const give = Math.exp(-7 * (beat % 1));
        cat.style.transform = `rotate(${(Math.cos(Math.PI * beat) * 1.6).toFixed(2)}deg) scale(${(1 + give * 0.025).toFixed(4)}, ${(1 - give * 0.04).toFixed(4)})`;
      }
    };
    request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, [id, still, quiet]);

  return <span ref={node} className="cat" style={{ backgroundImage: `url("${import.meta.env.BASE_URL}cats/${id}.webp")` }} />;
}
