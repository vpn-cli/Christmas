import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { beatNow, flourish, startTune, stopTune } from "./audio/jingle";
import { FRIENDS, HOST } from "./card";
import { Letter } from "./letter/Letter";
import { Stickers } from "./stickers/Stickers";

// The scene is the heavy part, so the cover is shown first and the scene loads behind it.
const Stage = lazy(() => import("./scene/Stage"));

function useReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handleChange = () => setReduced(query.matches);
    query.addEventListener("change", handleChange);
    return () => query.removeEventListener("change", handleChange);
  }, []);
  return reduced;
}

const BULBS = ["#fff3dc", "#f3b53a", "#7fd0a4", "#ffb9ae"];
const SWAG = 168;

// A string of lights along the top of the card, in swags.
function Garland() {
  const [swags, setSwags] = useState(() => Math.ceil(window.innerWidth / SWAG) + 1);
  useEffect(() => {
    const handleResize = () => setSwags(Math.ceil(window.innerWidth / SWAG) + 1);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <div className="garland" aria-hidden="true">
      {Array.from({ length: swags }, (_, swag) => (
        <svg key={swag} viewBox={`0 0 ${SWAG} 70`} width={SWAG} height={70}>
          <path d={`M0 6Q${SWAG / 2} 54 ${SWAG} 6`} fill="none" stroke="#5c1512" strokeWidth="2.5" />
          {[0.14, 0.38, 0.62, 0.86].map((along, bulb) => {
            const x = SWAG * along;
            const y = 6 + 96 * along * (1 - along);
            const lean = (Math.atan((96 * (1 - 2 * along)) / SWAG) * 180) / Math.PI;
            const order = swag * 4 + bulb;
            return (
              <g key={along} transform={`translate(${x} ${y}) rotate(${lean})`}>
                <rect x="-3.2" y="-1" width="6.4" height="6" rx="1.5" fill="#5c1512" />
                <ellipse
                  className="garland__bulb"
                  style={{ "--order": order % 5 } as React.CSSProperties}
                  cx="0"
                  cy="12.5"
                  rx="6.4"
                  ry="8.6"
                  fill={BULBS[order % BULBS.length]}
                />
              </g>
            );
          })}
        </svg>
      ))}
    </div>
  );
}

// One word of the greeting, as letters cut out one by one and stuck down a little unevenly.
function Word({ text }: { text: string }) {
  return (
    <span className="word" aria-hidden="true">
      {text.split("").map((letter, index) => (
        <span key={index} className="word__letter">
          {letter}
        </span>
      ))}
    </span>
  );
}

// The envelope the letter comes in: airmail edging, and a heart to seal it.
function Envelope() {
  return (
    <svg className="envelope__art" viewBox="0 0 120 88" aria-hidden="true">
      <rect x="4" y="6" width="112" height="76" rx="9" fill="#fff7e6" stroke="#4a1714" strokeWidth="3.4" />
      <g fill="none" strokeWidth="4" strokeDasharray="9 9">
        <rect x="10.5" y="12.5" width="99" height="63" rx="5" stroke="#c63a32" />
        <rect x="10.5" y="12.5" width="99" height="63" rx="5" stroke="#23684a" strokeDashoffset="9" />
      </g>
      <path d="M6 9.5 60 51 114 9.5Z" fill="#fdebc8" stroke="#4a1714" strokeWidth="3.4" strokeLinejoin="round" />
      <path
        transform="translate(60 51) scale(1.9)"
        d="M0 7C-9-1.5-6.5-9-2-9-0.8-9 0-7.8 0-6.4 0-7.8 0.8-9 2-9 6.5-9 9-1.5 0 7Z"
        fill="#c63a32"
        stroke="#4a1714"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SoundIcon({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" />
      {on ? <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" /> : <path d="M16 9.5l5 5M21 9.5l-5 5" />}
    </svg>
  );
}
