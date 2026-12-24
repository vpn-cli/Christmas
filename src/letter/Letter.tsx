import { useEffect, useRef, useState } from "react";
import { beatLength, beatNow } from "../audio/music";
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
      const count = Math.floor(beatNow() ?? performance.now() / 1000 / beatLength());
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

// The letter inside the card: a sticker of the three on one side, and what Vipin writes on the other.
export function Letter({
  people,
  still,
  onClose,
}: {
  // Left to right, as on the card.
  people: { id: string; name: string; look: Look }[];
  still: boolean;
  onClose: () => void;
}) {
  const [text, setText] = useState(kept);
  const [writing, setWriting] = useState(false);
  const close = useRef<HTMLButtonElement>(null);
  const page = useRef<HTMLTextAreaElement>(null);
  const drawing = useDrawing(still);

  useEffect(() => {
    close.current?.focus();
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  useEffect(() => {
    if (!writing || !page.current) return;
    page.current.focus();
    page.current.setSelectionRange(page.current.value.length, page.current.value.length);
  }, [writing]);

  const write = (value: string) => {
    setText(value);
    try {
      window.localStorage.setItem(KEY, value);
    } catch {
      // Private windows may refuse. The letter still shows what was typed until it is closed.
    }
  };

  // A long letter is written smaller, so more of it fits the page.
  const size = text.length > 700 ? "1.3rem" : text.length > 380 ? "1.52rem" : "1.82rem";

  return (
    <div className="letter" role="dialog" aria-modal="true" aria-label={`A letter from ${LETTER.from}`}>
      <div className="letter__shade" onClick={onClose} />
      <article className="letter__card">
        <section className="letter__page letter__page--picture">
          <span className="letter__tape letter__tape--left" />
          <span className="letter__tape letter__tape--right" />
          <div className="letter__sticker">
            <Trio looks={[people[0].look, people[1].look, people[2].look]} frame={drawing} />
            {people.map((person, index) => (
              <span key={person.id} className="letter__name" style={{ left: `${UNDER[index]}%` }}>
                {person.name}
              </span>
            ))}
          </div>
        </section>

        <section className="letter__page letter__page--words" style={{ "--size": size } as React.CSSProperties}>
          <Stamp />
          <p className="letter__greeting">{LETTER.greeting}</p>
          {writing ? (
            <textarea
              ref={page}
              className="letter__body"
              aria-label="Your letter"
              placeholder="Write your Christmas wish here."
              value={text}
              onChange={(event) => write(event.target.value)}
            />
          ) : text.trim() ? (
            <p className="letter__body">{text}</p>
          ) : (
            <p className="letter__body letter__body--empty">Nothing is written yet. Press Write and type your wish.</p>
          )}
          <div className="letter__foot">
            <button type="button" className="letter__write" onClick={() => setWriting(!writing)}>
              {writing ? "Done" : text.trim() ? "Edit" : "Write"}
            </button>
            <p className="letter__from">{LETTER.from}</p>
          </div>
        </section>

        <button ref={close} type="button" className="letter__close" aria-label="Close the letter" onClick={onClose}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </article>
    </div>
  );
}
