import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { beatNow, flourish, startTune, stopTune, wakeTune } from "./audio/jingle";
import { FRIENDS, HOST } from "./card";
import { Letter } from "./letter/Letter";
import { Stickers } from "./stickers/Stickers";
import { Clip, type ClipHandle } from "./video/Clip";

// How long the video has to start, in milliseconds, before the music box plays in its place. It
// takes about three and a half seconds when all is well, so four would be too few.
const PATIENCE = 6000;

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

export default function App() {
  const still = useReducedMotion();
  const [opened, setOpened] = useState(false);
  const [sound, setSound] = useState(false);
  const [pokes, setPokes] = useState<Record<string, number>>({});
  const [note, setNote] = useState<{ name: string; text: string } | null>(null);
  const [letter, setLetter] = useState(false);
  const envelope = useRef<HTMLButtonElement>(null);
  const noteTimer = useRef<number | undefined>(undefined);
  // The scene keeps each name tag at its figure's feet.
  const tags = useRef(new Map<string, HTMLElement>());

  const people = useMemo(() => [FRIENDS[0], HOST, FRIENDS[1]], []);
  const names = `${FRIENDS[0].name} & ${FRIENDS[1].name}`;

  // The card's sound is the video, or the music box where the video cannot play. Only one of the
  // two is ever heard. `wanted` is what the sound button says, for what happens later to read.
  const clip = useRef<ClipHandle>(null);
  const source = useRef<"video" | "box">("box");
  const wanted = useRef(false);
  const patience = useRef<number | undefined>(undefined);

  const hear = useCallback((on: boolean) => {
    wanted.current = on;
    setSound(on);
  }, []);

  // The music box takes over, so that the card is never silent. A video that cannot play is left
  // alone. One that is only `late` is still wanted, and takes the tune back when it starts.
  const giveUp = useCallback((late = false) => {
    window.clearInterval(patience.current);
    if (source.current === "box") return;
    source.current = "box";
    if (!late) clip.current?.pause();
    if (wanted.current) startTune();
  }, []);
  const videoFailed = useCallback(() => giveUp(), [giveUp]);

  const askVideo = useCallback(() => {
    clip.current?.play();
    window.clearInterval(patience.current);
    // The wait is counted a quarter of a second at a time, which only happens while the page is
    // free to count. Building the scene can hold the page up, and that is not the video's doing.
    let left = PATIENCE / 250;
    patience.current = window.setInterval(() => {
      if (--left > 0) return;
      window.clearInterval(patience.current);
      if (!clip.current?.playing()) giveUp(true);
    }, 250);
  }, [giveUp]);

  // The video is playing, whether the card started it or its own button did.
  const videoPlaying = useCallback(() => {
    window.clearInterval(patience.current);
    source.current = "video";
    stopTune();
    hear(true);
  }, [hear]);

  const videoPaused = useCallback(() => {
    if (source.current === "video") hear(false);
  }, [hear]);

  useEffect(() => () => window.clearInterval(patience.current), []);

  const open = () => {
    setOpened(true);
    hear(true);
    // The tap that opens the card is what lets either of them make a sound.
    wakeTune();
    // With movement turned down the video waits to be asked, and the music box plays.
    if (!still && clip.current?.fits()) {
      source.current = "video";
      askVideo();
    } else {
      source.current = "box";
      startTune();
    }
  };

  const toggleSound = () => {
    const on = !sound;
    hear(on);
    if (!on) {
      // Off is off for both, so that a video still on its way does not start by itself later.
      window.clearInterval(patience.current);
      clip.current?.pause();
      stopTune();
    } else if (source.current === "video") askVideo();
    else startTune();
  };

  const poke = useCallback(
    (id: string) => {
      setPokes((counts) => ({ ...counts, [id]: (counts[id] ?? 0) + 1 }));
      flourish();
      const person = people.find((candidate) => candidate.id === id);
      window.clearTimeout(noteTimer.current);
      if (person?.note) {
        setNote({ name: person.name, text: person.note });
        noteTimer.current = window.setTimeout(() => setNote(null), 7000);
      } else {
        setNote(null);
      }
    },
    [people]
  );

  useEffect(() => () => window.clearTimeout(noteTimer.current), []);

  const openLetter = () => {
    setLetter(true);
    flourish();
  };
  const closeLetter = useCallback(() => setLetter(false), []);
  // Behind the open letter the scene is blurred and dimmed, so it is drawn small and only a few
  // times a second there, which costs the machine very little. It waits until the shade is down.
  const [quiet, setQuiet] = useState(false);
  useEffect(() => {
    if (!letter) {
      setQuiet(false);
      return;
    }
    const timer = window.setTimeout(() => setQuiet(true), 350);
    return () => window.clearTimeout(timer);
  }, [letter]);
  // Closing the letter puts the keyboard back on the envelope it came out of.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (wasOpen.current && !letter) envelope.current?.focus();
    wasOpen.current = letter;
  }, [letter]);

  return (
    <main className={opened ? "card is-open" : "card"}>
      {/* The front of the card is out of reach while the letter is open over it. */}
      <div className="card__front" inert={letter}>
      <div className="stage">
        <Suspense fallback={null}>
          <Stage
            guests={people}
            shown={opened}
            still={still}
            quiet={quiet}
            beat={beatNow}
            pokes={pokes}
            onPoke={poke}
            tags={tags}
          />
        </Suspense>
      </div>

      <div className="nametags">
        {people.map((person) => (
          <button
            key={person.id}
            type="button"
            className="nametag"
            ref={(node) => {
              if (node) tags.current.set(person.id, node);
              else tags.current.delete(person.id);
            }}
            onClick={() => poke(person.id)}
          >
            {person.name}
          </button>
        ))}
      </div>

      <Garland />

      {/* The white edge the greeting's letters are cut out with: their outline, grown and filled. */}
      <svg className="defs" aria-hidden="true" width="0" height="0">
        <filter id="word-edge" x="-6%" y="-30%" width="112%" height="160%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceAlpha" stdDeviation="4.2" />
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

      <header className="wish">
        <h1 aria-label="Merry Christmas">
          <Word text="Merry" />
          <Word text="Christmas" />
        </h1>
        <p className="wish__names">{names}</p>
        <p className="wish__from">from {HOST.name}</p>
        <button type="button" className="envelope" ref={envelope} onClick={openLetter}>
          <Envelope />
          <span className="envelope__label">Open your letter</span>
        </button>
      </header>

      <Stickers />

      <Clip ref={clip} shown={opened} onPlaying={videoPlaying} onPaused={videoPaused} onFailed={videoFailed} />

      {note && (
        <aside className="note" role="status">
          <p className="note__to">{note.name},</p>
          <p className="note__text">{note.text}</p>
        </aside>
      )}

      <p className="hint">
        <span>Tap anyone to make us jump</span>
      </p>

      <button
        type="button"
        className="sound"
        aria-pressed={sound}
        aria-label={sound ? "Turn the music off" : "Turn the music on"}
        onClick={toggleSound}
      >
        <SoundIcon on={sound} />
      </button>

      <div className="cover" inert={opened}>
        <div className="cover__half cover__half--left" />
        <div className="cover__half cover__half--right" />
        <button type="button" className="cover__tag" onClick={open} autoFocus>
          <span className="cover__for">A card for</span>
          <span className="cover__names">{names}</span>
          <span className="cover__open">Tap to open</span>
        </button>
      </div>
      </div>

      {letter && <Letter people={people} still={still} onClose={closeLetter} />}
    </main>
  );
}
