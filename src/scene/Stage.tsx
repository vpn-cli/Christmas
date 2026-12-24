import { useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { FOREARM, Figure, SHOULDER, SIZE, UPPER_ARM } from "../figure/Figure";
import { BeatContext, LEG, RunContext, STRIDE, StillContext, springTo, type Arm, type Run } from "../figure/kit";
import { STRONG } from "../figure/measures";
import type { Look } from "../figure/people";
import { INITIAL_REACH, Initial, type Letter } from "./initials";
import { APART, RADIUS } from "./places";
import { Planet } from "./planet";
import { prepare, rehearse, type World } from "./prepare";
import { Snowfall } from "./props";
import { Studio } from "./Studio";

export type Guest = {
  id: string;
  name: string;
  initial: { letter: Letter; color: string; picture?: string };
  look: Look;
};

// The name tags on the page, by whose they are.
export type Tags = { current: Map<string, HTMLElement> };

const FOV = 28;
// How far the camera looks down.
const PITCH = 0.13;
// How high each friend reaches, hat and all, and how far over that their initial floats.
const topOf = (look: Look) => (look.hat ? 3.72 : look.muffs?.ears ? 3.4 : look.strawHat ? 3.34 : 3.05);
const OVER = 0.12;
// How far round the planet from its top the two outer friends stand, in radians. They stand
// upright to the ground there, so they lean a little apart, as people on a small planet would.
const FAN = APART / RADIUS;
// How long after the card opens the three set off.
const START = 2.3;
// How far the ground goes by at each step of a full run. That is a little less than the legs reach:
// a small planet would spin too fast otherwise.
const STEP = 2 * LEG * SIZE * Math.sin(STRIDE) * 0.8;

// How the card is laid out for a screen of this shape: how far right of the middle the scene sits
// (as a share of the width), how high the friends' feet and the top of the scene come (as shares of
// the height, from the bottom), how far to each side the friends may reach, and how large the
// initials over their heads are.
export function layoutFor(aspect: number) {
  // On a wide screen the greeting takes the left, and the scene the rest.
  if (aspect >= 1.25) return { shift: 0.13, feet: 0.38, top: 0.925, reach: 0.5, marks: 1 };
  if (aspect >= 0.8) return { shift: 0, feet: 0.33, top: 0.665, reach: 0.96, marks: 0.9 };
  // A phone has the envelope just over their heads, so the initials are small there.
  return { shift: 0, feet: 0.285, top: 0.582, reach: 0.96, marks: 0.7 };
}

// Sets the camera so the friends fill their part of the card, whatever the screen's shape.
function Frame({ tallest }: { tallest: number }) {
  const camera = useThree((state) => state.camera) as THREE.PerspectiveCamera;
  const size = useThree((state) => state.size);

  useLayoutEffect(() => {
    const aspect = size.width / size.height;
    const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const cos = Math.cos(PITCH);
    const sin = Math.sin(PITCH);
    const { shift, feet, top, reach, marks } = layoutFor(aspect);
    const halfWidth = APART + 1.55;
    // The top of the tallest thing in the scene: the initial over the tallest friend.
    const ceiling = tallest + (OVER + INITIAL_REACH * 2) * marks;

    // Where a point lands on the screen: across (-1 to 1) and up (0 to 1).
    const seen = (x: number, y: number, z: number, height: number, distance: number) => {
      const qy = y - height;
      const qz = z - distance;
      const depth = -(qy * sin + qz * cos);
      return { across: x / (depth * tan * aspect), up: ((qy * cos - qz * sin) / (depth * tan) + 1) / 2 };
    };
    // The camera's height that puts the top of the planet where the friends' feet should be.
    const heightFor = (distance: number) => {
      let low = -10;
      let high = 40;
      for (let i = 0; i < 40; i++) {
        const middle = (low + high) / 2;
        if (seen(0, 0, 0, middle, distance).up > feet) low = middle;
        else high = middle;
      }
      return (low + high) / 2;
    };
    const fits = (distance: number) => {
      const height = heightFor(distance);
      return seen(0, ceiling, 0, height, distance).up <= top && seen(halfWidth, 2.4, 0, height, distance).across <= reach;
    };
    let near = 6;
    let far = 90;
    for (let i = 0; i < 40; i++) {
      const middle = (near + far) / 2;
      if (fits(middle)) far = middle;
      else near = middle;
    }
    camera.fov = FOV;
    camera.position.set(0, heightFor(far), far);
    camera.rotation.set(-PITCH, 0, 0);
    if (shift) camera.setViewOffset(size.width, size.height, -shift * size.width, 0, size.width, size.height);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }, [camera, size, tallest]);

  return null;
}

// The whole scene leans a little toward the pointer.
function Lean({ children }: { children: React.ReactNode }) {
  const group = useRef<THREE.Group>(null);
  const pointer = useRef(0);

  useEffect(() => {
    const handleMove = (event: PointerEvent) => {
      if (event.pointerType === "mouse") pointer.current = (event.clientX / window.innerWidth) * 2 - 1;
    };
    window.addEventListener("pointermove", handleMove, { passive: true });
    return () => window.removeEventListener("pointermove", handleMove);
  }, []);

  useFrame((_, delta) => {
    if (!group.current) return;
    group.current.rotation.y += (pointer.current * 0.07 - group.current.rotation.y) * (1 - Math.exp(-delta * 3));
  });

  return <group ref={group}>{children}</group>;
}

// An unseen shape around a figure that takes the taps, so the pointer is never tested against
// the figure's many small pieces.
function Target({ onPoke }: { onPoke: () => void }) {
  return (
    <mesh
      position={[0, 1.75, 0]}
      onPointerDown={(event) => {
        event.stopPropagation();
        onPoke();
      }}
      onPointerOver={() => (document.body.style.cursor = "pointer")}
      onPointerOut={() => (document.body.style.cursor = "")}
    >
      <capsuleGeometry args={[0.72, 2.1, 4, 12]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
    </mesh>
  );
}

// Keeps someone's name tag, which is a button on the page, at a point in the scene.
function Anchor({ tag, at }: { tag: () => HTMLElement | null | undefined; at: [number, number, number] }) {
  const point = useRef<THREE.Group>(null);
  const seen = useMemo(() => new THREE.Vector3(), []);
  const last = useRef("");

  useFrame(({ camera, size }) => {
    const node = tag();
    if (!node || !point.current) return;
    point.current.getWorldPosition(seen).project(camera);
    const place = `${(((seen.x + 1) / 2) * size.width).toFixed(1)}px ${(((1 - seen.y) / 2) * size.height).toFixed(1)}px`;
    if (place !== last.current) {
      node.style.translate = place;
      last.current = place;
    }
  });

  return <group ref={point} position={at} />;
}

// Where each of the three stands on the planet, and how far they lean with the ground.
const SPOTS = [-FAN, 0, FAN].map((angle) => ({
  position: [RADIUS * Math.sin(angle), RADIUS * Math.cos(angle) - RADIUS, 0] as [number, number, number],
  lean: -angle,
}));

// How an arm is held for its hand to be that far out from its shoulder, and that far below it:
// how far the upper arm hangs out from the body, and how much the elbow bends. The elbow hangs low.
function reachFor(across: number, down: number) {
  const far = Math.min(Math.hypot(across, down), UPPER_ARM + FOREARM - 1e-4);
  const inside = Math.acos((UPPER_ARM * UPPER_ARM + far * far - FOREARM * FOREARM) / (2 * UPPER_ARM * far));
  const elbow = Math.acos((UPPER_ARM * UPPER_ARM + FOREARM * FOREARM - far * far) / (2 * UPPER_ARM * FOREARM));
  return { hold: Math.atan2(across, down) - inside, bend: Math.PI - elbow };
}

// How two neighbours hold hands. Their arms are a little short of straight, so the elbows are soft,
// and each hand stops just short of the other's, so the two lie side by side.
const SLACK = 0.955;
const BESIDE = 0.062;

// `broad` and `beside` are how broad the middle friend and the outer one are built: their shoulders
// are that much further apart.
function clasp(broad: number, beside: number) {
  // The middle friend's shoulder, and the near shoulder of the friend on the right.
  const cos = Math.cos(FAN);
  const sin = Math.sin(FAN);
  const ax = SHOULDER.x * broad;
  const ay = SHOULDER.y;
  const [fx, fy] = SPOTS[2].position;
  const out = SHOULDER.x * beside;
  const bx = fx - out * cos + SHOULDER.y * sin;
  const by = fy + out * sin + SHOULDER.y * cos;
  const span = Math.hypot(bx - ax, by - ay);
  const ux = (bx - ax) / span;
  const uy = (by - ay) / span;
  // Where the hands meet: below the line between the two shoulders.
  const reach = (UPPER_ARM + FOREARM) * SLACK;
  const sag = Math.sqrt(Math.max(0, reach * reach - (span / 2) * (span / 2)));
  const mx = (ax + bx) / 2 + uy * sag;
  const my = (ay + by) / 2 - ux * sag;

  // The middle friend's hand, on the near side of that point.
  const px = mx - ux * BESIDE;
  const py = my - uy * BESIDE;
  // The outer friend's, on the far side, measured from where that friend stands: upright there
  // leans with the ground.
  const qx = mx + ux * BESIDE - fx;
  const qy = my + uy * BESIDE - fy;
  const lx = qx * cos - qy * sin;
  const ly = qx * sin + qy * cos;

  return {
    middle: { ...reachFor(px - ax, ay - py), front: true },
    outer: { ...reachFor(-out - lx, SHOULDER.y - ly), front: false },
  };
}

function Scene({
  guests,
  shown,
  pokes,
  onPoke,
  tags,
  beatLength,
  world,
}: {
  // Left to right, as seen.
  guests: Guest[];
  shown: boolean;
  pokes: Record<string, number>;
  onPoke: (id: string) => void;
  tags: Tags;
  beatLength: () => number;
  world: World;
}) {
  const still = useContext(StillContext);
  const beat = useContext(BeatContext);
  const marks = useThree((state) => layoutFor(state.size.width / state.size.height).marks);

  const arms = useMemo<[Arm, Arm][]>(() => {
    // The two sides are each other's mirror, so one sum does for both.
    const [first, middle, last] = guests.map((guest) => (guest.look.strong ? STRONG : 1));
    const left = clasp(middle, first);
    const right = clasp(middle, last);
    return [
      ["free", left.outer],
      [left.middle, right.middle],
      [right.outer, "free"],
    ];
  }, [guests]);

  const planet = useRef<THREE.Group>(null);
  const run = useRef<Run>({ phase: 0, go: 0, lift: 0, squash: 0 });
  const drive = useRef({ age: 0, rise: 0, squash: { value: 0, velocity: 0 }, jumps: 0, count: null as number | null });
  const jumps = Object.values(pokes).reduce((sum, count) => sum + count, 0);

  useFrame((_, delta) => {
    const r = run.current;
    const d = drive.current;
    if (still) return;
    const dt = Math.min(delta, 1 / 30);
    if (shown) d.age += dt;

    // They set off a moment after they arrive, and the planet turns as fast as they run.
    r.go += ((shown && d.age > START ? 1 : 0) - r.go) * (1 - Math.exp(-dt * 1.8));
    // While the music plays it is the music that moves their feet, and each lands on a beat: the
    // left one on the boom of the drum, the right one on the clap. Without it they keep the same pace.
    const count = beat();
    const before = r.phase;
    if (count === null || d.count === null || count < d.count) r.phase += (Math.PI / beatLength()) * dt;
    else r.phase += Math.PI * (count - d.count);
    d.count = count;
    if (count !== null) {
      // Out of step, as when the music has just begun, they fall in with it within a few steps.
      const turn = 2 * Math.PI;
      let late = (Math.PI * count - r.phase) % turn;
      if (late > Math.PI) late -= turn;
      if (late < -Math.PI) late += turn;
      r.phase += late * (1 - Math.exp(-dt * 4));
    }
    if (planet.current) {
      planet.current.rotation.x -= (STEP / RADIUS) * r.go * (Math.max(0, r.phase - before) / Math.PI);
    }

    // A tap on anyone: all three jump together, so their hands stay joined.
    if (jumps !== d.jumps) {
      d.jumps = jumps;
      if (r.lift <= 0) d.rise = 3.4;
    }
    if (d.rise !== 0 || r.lift > 0) {
      r.lift += d.rise * dt;
      d.rise -= 15 * dt;
      if (r.lift <= 0) {
        r.lift = 0;
        d.rise = 0;
        d.squash.velocity = -2.6;
      }
    }
    // They give a little at each landing.
    const give = 0.035 * r.go * Math.exp(-4 * ((((r.phase / Math.PI) % 1) + 1) % 1));
    r.squash = springTo(d.squash, 0, dt, 320, 16) + d.rise * 0.02 - give;
  });

  return (
    <RunContext.Provider value={run}>
      <Lean>
        <group ref={planet} position={[0, -RADIUS, 0]}>
          <Planet map={world.map} />
        </group>

        {guests.map((guest, index) => {
          const { position, lean } = SPOTS[index];
          return (
            <group key={guest.id} position={position} rotation={[0, 0, lean]}>
              <Figure
                kit={world.kit}
                hair={world.hairs[guest.id]}
                look={guest.look}
                shown={shown}
                arms={arms[index]}
                delay={0.3 + index * 0.16}
                phase={index * 2.1}
                poked={pokes[guest.id] ?? 0}
              />
              {/* Their initial, over whatever they wear on their head, upright however they lean */}
              <group
                position={[0, topOf(guest.look) + (OVER + INITIAL_REACH) * marks, 0]}
                rotation={[0, 0, -lean]}
                scale={marks}
              >
                <Initial
                  letter={guest.initial.letter}
                  color={guest.initial.color}
                  picture={guest.initial.picture}
                  shown={shown}
                  delay={1.3 + index * 0.18}
                  phase={index * 1.9}
                />
              </group>
              <Target onPoke={() => onPoke(guest.id)} />
              <Anchor tag={() => tags.current.get(guest.id)} at={[0, -0.5, 1.1]} />
            </group>
          );
        })}

        <Snowfall />
      </Lean>
    </RunContext.Provider>
  );
}

// How often the scene is drawn while it is in the background, in pictures a second.
const QUIET_RATE = 12;
// A machine that takes longer than this over a picture, in milliseconds, is given an easier one.
// It is judged on that many pictures at a time, from a moment after the card has opened.
const SLOW = 23;
const JUDGED = 50;
const SETTLED = 2600;

// Draws the scene: on every frame, or only a few times a second while it is quiet. Everything in it
// keeps moving at its own pace either way, so it is in step when the full picture comes back.
function Paint({
  quiet,
  shown,
  thrifty,
  onSlow,
}: {
  quiet: boolean;
  shown: boolean;
  // Shadows are drawn anew at every other picture.
  thrifty: boolean;
  onSlow: () => void;
}) {
  const last = useRef(0);
  const pictures = useRef(0);
  const judged = useRef({ since: 0, count: 0, spent: 0 });

  useFrame(({ gl, scene, camera }) => {
    if (!shown) return;
    const now = performance.now();
    const took = now - last.current;
    if (quiet && took < 1000 / QUIET_RATE) return;
    last.current = now;
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = !thrifty || pictures.current % 2 === 0;
    pictures.current++;
    gl.render(scene, camera);

    const j = judged.current;
    if (quiet || took > 400) {
      // The letter was open, or the card was out of sight: begin again.
      j.since = 0;
      return;
    }
    if (!j.since) Object.assign(j, { since: now, count: 0, spent: 0 });
    if (now - j.since < SETTLED) return;
    j.count++;
    j.spent += took;
    if (j.count < JUDGED) return;
    if (j.spent / j.count > SLOW) onSlow();
    Object.assign(j, { count: 0, spent: 0 });
  }, 1);
  return null;
}

// Gets the scene ready behind the cover, and then says so.
function Rehearsal({ onProgress, onReady }: { onProgress: (share: number) => void; onReady: () => void }) {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  useEffect(() => {
    let live = true;
    rehearse(gl, scene, camera, (share) => live && onProgress(share)).then(() => live && onReady());
    return () => {
      live = false;
    };
  }, [gl, scene, camera, onProgress, onReady]);
  return null;
}

// How sharply the scene is drawn at first, in points to a point of the screen, on a large screen
// and on a phone; and the share of that it goes down to, step by step, on a machine that is slow.
const SHARP = { large: 1.75, small: 1.5 };
const EASIER = [1, 0.8, 0.64, 0.5];

export default function Stage({
  guests,
  shown,
  still,
  quiet,
  beat,
  beatLength,
  pokes,
  onPoke,
  tags,
  onProgress,
  onReady,
}: {
  guests: Guest[];
  shown: boolean;
  still: boolean;
  // In the background, behind the letter: drawn small and seldom.
  quiet: boolean;
  beat: () => number | null;
  // Seconds to a beat, for when there is no music.
  beatLength: () => number;
  pokes: Record<string, number>;
  onPoke: (id: string) => void;
  tags: Tags;
  // How far along it is with getting ready, from 0 to 1, and when it is.
  onProgress: (share: number) => void;
  onReady: () => void;
}) {
  const [small] = useState(() => Math.min(window.innerWidth, window.innerHeight) < 560);
  const [visible, setVisible] = useState(true);
  const [world, setWorld] = useState<World | null>(null);
  const [ready, setReady] = useState(false);
  const [ease, setEase] = useState(0);

  useEffect(() => {
    const handleVisibility = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  useEffect(() => {
    let live = true;
    prepare(guests, small, (share) => live && onProgress(share * 0.55)).then((made) => live && setWorld(made));
    return () => {
      live = false;
    };
  }, [guests, small, onProgress]);

  const handleRehearsed = useCallback((share: number) => onProgress(0.55 + share * 0.45), [onProgress]);
  const handleReady = useCallback(() => {
    setReady(true);
    onReady();
  }, [onReady]);
  const handleSlow = useCallback(() => setEase((step) => Math.min(step + 1, EASIER.length - 1)), []);

  const sharp = Math.min(window.devicePixelRatio, small ? SHARP.small : SHARP.large) * EASIER[ease];
  const thrifty = small || ease > 0;
  const shadow = small ? 1024 : 2048;

  return (
    <Canvas
      shadows
      dpr={quiet ? 0.5 : sharp}
      camera={{ position: [0, 4, 20], fov: FOV }}
      // Once it is ready it waits, without drawing, until the cover opens.
      frameloop={visible && (shown || !ready) ? "always" : "never"}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance", toneMapping: THREE.NeutralToneMapping }}
    >
      <Paint quiet={quiet} shown={shown} thrifty={thrifty} onSlow={handleSlow} />
      <Frame tallest={Math.max(...guests.map((guest) => topOf(guest.look)))} />
      <Studio />
      <ambientLight intensity={0.5} />
      <directionalLight
        position={[4, 9, 8]}
        intensity={1.9}
        color="#fff4e4"
        castShadow
        shadow-mapSize={[shadow, shadow]}
        shadow-bias={-0.0006}
        shadow-normalBias={0.03}
        shadow-radius={6}
      >
        <orthographicCamera attach="shadow-camera" args={[-7, 7, 7, -7, 0.1, 34]} />
      </directionalLight>

      <StillContext.Provider value={still}>
        <BeatContext.Provider value={beat}>
          {world && (
            <>
              <Scene
                guests={guests}
                shown={shown}
                pokes={pokes}
                onPoke={onPoke}
                tags={tags}
                beatLength={beatLength}
                world={world}
              />
              <Rehearsal onProgress={handleRehearsed} onReady={handleReady} />
            </>
          )}
        </BeatContext.Provider>
      </StillContext.Provider>
    </Canvas>
  );
}
