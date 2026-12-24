import { Fragment, useEffect, useRef, useState } from "react";
import { beatLength, beatNow } from "../audio/music";
import { LETTER } from "../card";
import type { Look } from "../figure/people";
import { Postmark, STICKERS, Stamp } from "./Mail";
import { Trio } from "./Toon";

// Getting ready, a jump, getting ready, the other jump: one drawing to each beat of the tune.
const ORDER = [0, 1, 0, 2];
// Where each of the three is across the sticker, which is this wide.
const UNDER = [114, 238, 362];
const WIDE = 476;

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

// What is written, with the words that are picked out in it set apart: a stroke of a marker, words
// said louder, or the three letters over the friends' heads, each in its own colour.
function Written({ text }: { text: string }) {
  const phrases = LETTER.marks.map(({ words }) => words);
  // The words are looked for as they are, so what stands for something else in a pattern is escaped.
  const pattern = new RegExp(`(${phrases.map((words) => words.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "g");
  return text.split(pattern).map((piece, index) => {
    const mark = LETTER.marks.find(({ words }) => words === piece);
    if (!mark) return <Fragment key={index}>{piece}</Fragment>;
    if (mark.as === "letters") {
      return (
        <b key={index} className="letter__letters">
          {piece.split("").map((letter, at) => (
            <span key={at}>{letter}</span>
          ))}
        </b>
      );
    }
    return (
      <b key={index} className={`letter__${mark.as}`}>
        {piece}
      </b>
    );
  });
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
  const close = useRef<HTMLButtonElement>(null);
  const drawing = useDrawing(still);

  useEffect(() => {
    close.current?.focus();
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  return (
    <div className="letter" role="dialog" aria-modal="true" aria-label={`A letter from ${LETTER.from}`}>
      <div className="letter__shade" onClick={onClose} />
      <article className="letter__card">
        <section className="letter__page letter__page--picture">
          <span className="letter__tape letter__tape--left" />
          <span className="letter__tape letter__tape--right" />
          <div className="letter__sticker">
            <Trio looks={[people[0].look, people[1].look, people[2].look]} frame={drawing} />
            <svg className="letter__names" viewBox={`0 0 ${WIDE} 44`}>
              {people.map((person, index) => (
                <text key={person.id} x={UNDER[index]} y="31">
                  {person.name}
                </text>
              ))}
            </svg>
          </div>
        </section>

        <section className="letter__page letter__page--words">
          <header className="letter__top">
            <p className="letter__greeting">
              {LETTER.greeting} <b>{people[0].name}</b> &amp; <b>{people[2].name}</b>,
            </p>
            <Stamp image="snoopy-v1/r1c2.png" price="12" className="letter__stamp letter__stamp--snoopy" />
            <Stamp image="hello-kitty.png" price="25" className="letter__stamp letter__stamp--kitty" />
          </header>
          <div className="letter__body" tabIndex={0} role="group" aria-label="The letter">
            {LETTER.body.split("\n").map((paragraph, index) => (
              <p key={index}>
                <Written text={paragraph} />
              </p>
            ))}
          </div>
          <footer className="letter__foot">
            <Postmark id="letter-postmark" />
            <p className="letter__from">{LETTER.from}</p>
            <img src={`${STICKERS}snoopy-v1/r3c3.png`} alt="Snoopy holding a big red heart" draggable={false} />
          </footer>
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
