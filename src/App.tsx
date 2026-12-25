import { Component, Suspense, lazy, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { allowSound, beatLength, beatNow, flourish, loadMusic, startMusic, stopMusic } from "./audio/music";
import { FRIENDS, HOST } from "./card";
import { Letter } from "./letter/Letter";
import { Envelope, STICKERS } from "./letter/Mail";
import type { Room } from "./scene/Stage";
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

// Where on an upright card the friends go: in the space the page leaves between the greeting and the letter.
// On a wide one there is no such space, and the scene has a place of its own.
function useRoom() {
  const node = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState<Room | null>(null);
  useLayoutEffect(() => {
    const space = node.current;
    if (!space) return;
    const observer = new ResizeObserver(() => {
      const { top, bottom, height } = space.getBoundingClientRect();
      const page = space.parentElement!.getBoundingClientRect();
      setRoom(height ? { top: (page.bottom - top) / page.height, bottom: (page.bottom - bottom) / page.height } : null);
    });
    observer.observe(space);
    return () => observer.disconnect();
  }, []);
  return [node, room] as const;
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

// Where the scene cannot be drawn, the card does without it.
class Without extends Component<{ onFail: () => void; children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

// The longest the cover waits for the scene, in milliseconds. After that the card opens without it,
// and the scene joins in when it can.
const PATIENCE = 20000;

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
  // The scene is made ready behind the cover: how far along that is, and whether it is done. A tap
  // before then is kept, and opens the card as soon as it can.
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [asked, setAsked] = useState(false);
  const [sound, setSound] = useState(false);
  const [pokes, setPokes] = useState<Record<string, number>>({});
  const [note, setNote] = useState<{ name: string; text: string } | null>(null);
  const [letter, setLetter] = useState(false);
  const [space, room] = useRoom();
  const envelope = useRef<HTMLButtonElement>(null);
  const noteTimer = useRef<number | undefined>(undefined);
  // The scene keeps each name tag at its figure's feet.
  const tags = useRef(new Map<string, HTMLElement>());

  const people = useMemo(() => [FRIENDS[0], HOST, FRIENDS[1]], []);
  const names = `${FRIENDS[0].name} & ${FRIENDS[1].name}`;

  const handleProgress = useCallback((share: number) => setProgress((before) => Math.max(before, share)), []);
  const handleReady = useCallback(() => setReady(true), []);
  useEffect(() => {
    const timer = window.setTimeout(handleReady, PATIENCE);
    return () => window.clearTimeout(timer);
  }, [handleReady]);

  // The song comes after the scene, so the two do not hold each other up, or at once if it is asked for.
  useEffect(() => {
    if (progress >= 0.55 || ready || asked) void loadMusic();
  }, [progress, ready, asked]);

  useEffect(() => {
    if (!asked || !ready || opened) return;
    setOpened(true);
    startMusic();
    setSound(true);
  }, [asked, ready, opened]);

  const ask = () => {
    allowSound();
    setAsked(true);
  };

  const toggleSound = () => {
    if (sound) stopMusic();
    else startMusic();
    setSound(!sound);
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
          <Without onFail={handleReady}>
            <Suspense fallback={null}>
              <Stage
                guests={people}
                room={room}
                shown={opened}
                still={still}
                quiet={quiet}
                beat={beatNow}
                beatLength={beatLength}
                pokes={pokes}
                onPoke={poke}
                tags={tags}
                onProgress={handleProgress}
                onReady={handleReady}
              />
            </Suspense>
          </Without>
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
          <div className="wish__room" ref={space} />
          <div className="wish__post">
            {/* Until someone has done it */}
            <p className={Object.keys(pokes).length ? "hint is-known" : "hint"}>
              <span>Tap anyone to make us jump</span>
            </p>
            <Envelope to={names} from={HOST.name} ref={envelope} onOpen={openLetter} />
          </div>
        </header>

        <Stickers still={still} quiet={quiet} />

        {note && (
          <aside className="note" role="status">
            <p className="note__to">{note.name},</p>
            <p className="note__text">{note.text}</p>
          </aside>
        )}

        <button
          type="button"
          className="sound"
          aria-pressed={sound}
          aria-label={sound ? "Turn the music off" : "Turn the music on"}
          onClick={toggleSound}
        >
          <SoundIcon on={sound} />
        </button>

        <div
          className={ready ? "cover is-ready" : "cover"}
          inert={opened}
          style={{ "--along": ready ? 1 : progress } as React.CSSProperties}
        >
          <div className="cover__half cover__half--left" />
          <div className="cover__half cover__half--right" />
          {/* The ribbon is a road, and the card is on its way along it while the scene is made ready. */}
          <div className="cover__road" aria-hidden="true">
            <span className="cover__rider">
              <img src={`${STICKERS}snoopy-v1/r5c2.png`} alt="" draggable={false} />
            </span>
          </div>
          <button type="button" className="cover__tag" onClick={ask} autoFocus>
            <span className="cover__for">Speed mail for</span>
            <span className="cover__names">{names}</span>
            <span className="cover__open" role="status">
              {ready ? "Tap to open" : asked ? "Opening in a moment" : "On its way"}
            </span>
          </button>
        </div>
      </div>

      {letter && <Letter people={people} still={still} onClose={closeLetter} />}
    </main>
  );
}
