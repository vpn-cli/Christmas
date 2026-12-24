import { useEffect, useRef, useState } from "react";
import { ting } from "../audio/music";
import { Cat, FRAME, type CatId } from "../cats/Cat";
import { ART, type StickerId } from "./art";

// Where a sticker is stuck: its middle, as a share of the card, its width as a share of the card's
// width, and its tilt. A sticker is one of the card's own drawings (`art`), one of the sticker pictures
// in public/stickers (`file`), which are shown just as they are, or a bongo cat (`cat`).
type Spot = { x: number; y: number; size: number; tilt: number } & (
  | { art: StickerId }
  | { file: string; label: string }
  | { cat: CatId; label: string }
);

// A phone held upright has room for a few, in the corners and beside the scene.
const UPRIGHT: Spot[] = [
  { art: "star", x: 12, y: 9, size: 15, tilt: -14 },
  { file: "snoopy-v1/r2c3.png", label: "Snoopy in a bobble hat", x: 86, y: 13.5, size: 19, tilt: 10 },
  { art: "holly", x: 30, y: 44.5, size: 11, tilt: -20 },
  { file: "snoopy-winter/happy-dance.webp", label: "Snoopy dancing", x: 70, y: 44.5, size: 15, tilt: 10 },
  { cat: "drums", label: "Bongo Cat on the bongos", x: 18.5, y: 86.5, size: 31, tilt: -3 },
  { cat: "tune", label: "Bongo Cat on the marimba", x: 51, y: 88, size: 33.9, tilt: 2 },
  { cat: "shaker", label: "Bongo Cat on the tambourine", x: 82.5, y: 86.5, size: 26.9, tilt: -2 },
];

// On a wide screen the greeting is on the left, so they gather above and below it, and down the right.
const WIDE: Spot[] = [
  { file: "snoopy-winter/blue-puffer.webp", label: "Snoopy in a blue coat", x: 5.3, y: 12.4, size: 5.3, tilt: -10 },
  { art: "star", x: 13, y: 10.5, size: 3.5, tilt: 12 },
  { file: "snoopy-v1/r2c3.png", label: "Snoopy in a bobble hat", x: 20.5, y: 13, size: 5.6, tilt: 8 },
  { art: "holly", x: 28.5, y: 11.5, size: 3.4, tilt: -14 },
  { file: "hello-kitty/hello-kitty-peeking.webp", label: "Hello Kitty peeking", x: 35.5, y: 18.5, size: 5.2, tilt: 6 },
  { file: "snoopy-winter/happy-dance.webp", label: "Snoopy dancing", x: 43, y: 15, size: 5, tilt: -8 },

  { file: "snoopy-v2/hug-bow.webp", label: "Snoopy hugging Woodstock", x: 28.8, y: 24.5, size: 4.6, tilt: -10 },
  { art: "bauble", x: 40.8, y: 48.5, size: 3.1, tilt: 10 },
  { file: "snoopy-winter/skating.webp", label: "Snoopy skating", x: 87, y: 50, size: 5, tilt: 6 },
  { file: "snoopy-winter/snowman.webp", label: "Snoopy snowman", x: 41.5, y: 63, size: 5, tilt: -8 },

  // The band plays along the bottom, under the greeting.
  { cat: "drums", label: "Bongo Cat on the bongos", x: 9.4, y: 85, size: 12.6, tilt: -3 },
  { cat: "shaker", label: "Bongo Cat on the tambourine", x: 21.8, y: 87, size: 10.9, tilt: 2 },
  { cat: "tune", label: "Bongo Cat on the marimba", x: 34.4, y: 84.4, size: 13.8, tilt: -1 },

  { art: "bell", x: 86, y: 13, size: 3.4, tilt: -12 },
  { file: "snoopy-winter/pompoms.webp", label: "Snoopy with pompoms", x: 93.5, y: 22, size: 6, tilt: 8 },
  { file: "snoopy-winter/pink-puffer-woodstock.webp", label: "Snoopy and Woodstock in a pink coat", x: 94.5, y: 43, size: 6, tilt: -6 },
  { file: "snoopy-v1/r2c1.png", label: "Snoopy hugging a star", x: 94, y: 63.5, size: 5.4, tilt: 10 },
  { file: "snoopy-winter/pink-puffer-heart.webp", label: "Snoopy in a pink coat", x: 94, y: 84.5, size: 6, tilt: -8 },
  { file: "hello-kitty.png", label: "Hello Kitty", x: 86.5, y: 33, size: 4.4, tilt: 8 },
];

function Sticker({ spot, order, still, quiet }: { spot: Spot; order: number; still: boolean; quiet: boolean }) {
  const button = useRef<HTMLButtonElement>(null);
  const drag = useRef({ x: 0, y: 0, fromX: 0, fromY: 0, moved: false, held: false });
  const [wiggle, setWiggle] = useState(0);
  const drawn = "art" in spot ? ART[spot.art] : null;
  const label = drawn ? drawn.label : (spot as { label: string }).label;

  return (
    <button
      ref={button}
      type="button"
      className={"cat" in spot ? "sticker sticker--cat" : "sticker"}
      aria-label={`${label} sticker`}
      style={
        {
          left: `${spot.x}%`,
          top: `${spot.y}%`,
          "--size": `min(${spot.size}vw, ${(spot.size * 2.1).toFixed(1)}vh)`,
          "--tilt": `${spot.tilt}deg`,
          "--order": order,
          ...("cat" in spot && { "--ratio": FRAME[spot.cat].wide / FRAME[spot.cat].high }),
        } as React.CSSProperties
      }
      onPointerDown={(event) => {
        const d = drag.current;
        d.held = true;
        d.moved = false;
        d.fromX = event.clientX - d.x;
        d.fromY = event.clientY - d.y;
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        const d = drag.current;
        if (!d.held) return;
        const x = event.clientX - d.fromX;
        const y = event.clientY - d.fromY;
        // A small slip of the finger is still a tap.
        if (!d.moved && Math.hypot(x - d.x, y - d.y) < 6) return;
        d.moved = true;
        d.x = x;
        d.y = y;
        if (button.current) button.current.style.translate = `${x}px ${y}px`;
      }}
      onPointerUp={() => (drag.current.held = false)}
      onPointerCancel={() => (drag.current.held = false)}
      onClick={() => {
        if (drag.current.moved) return;
        setWiggle((count) => count + 1);
        ting(order);
      }}
    >
      {drawn ? (
        // Remounting the drawing restarts its wiggle.
        <svg key={wiggle} className={wiggle ? "sticker__art is-wiggling" : "sticker__art"} viewBox="-9 -9 118 118" aria-hidden="true">
          <g filter="url(#sticker-edge)">
            <drawn.Art />
          </g>
        </svg>
      ) : "cat" in spot ? (
        <span key={wiggle} className={wiggle ? "sticker__art is-wiggling" : "sticker__art"}>
          <Cat id={spot.cat} still={still} quiet={quiet} />
        </span>
      ) : (
        <img className="sticker__art" src={`${import.meta.env.BASE_URL}stickers/${(spot as { file: string }).file}`} alt="" draggable={false} />
      )}
    </button>
  );
}

// Stickers around the edges of the card. Each can be tapped, and dragged somewhere else.
export function Stickers({ still, quiet }: { still: boolean; quiet: boolean }) {
  const [upright, setUpright] = useState(() => window.matchMedia("(max-aspect-ratio: 5/4)").matches);

  useEffect(() => {
    const query = window.matchMedia("(max-aspect-ratio: 5/4)");
    const handleChange = () => setUpright(query.matches);
    query.addEventListener("change", handleChange);
    return () => query.removeEventListener("change", handleChange);
  }, []);

  const spots = upright ? UPRIGHT : WIDE;

  return (
    <div className="stickers">
      {/* The white border a drawn sticker is cut out with: its outline, grown and filled. */}
      <svg className="stickers__defs" aria-hidden="true" width="0" height="0">
        <filter id="sticker-edge" x="-30%" y="-30%" width="160%" height="160%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceAlpha" stdDeviation="3.4" />
          <feComponentTransfer result="edge">
            <feFuncA type="linear" slope="30" intercept="-1.2" />
          </feComponentTransfer>
          <feFlood floodColor="#fffaf0" />
          <feComposite in2="edge" operator="in" result="paper" />
          <feMerge>
            <feMergeNode in="paper" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </svg>
      {spots.map((spot, index) => (
        <Sticker key={`${upright}-${index}`} spot={spot} order={index} still={still} quiet={quiet} />
      ))}
    </div>
  );
}
