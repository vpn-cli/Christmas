import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { BeatContext, RunContext, StillContext, springTo } from "../figure/kit";

// A friend's initial, floating over their head. It is a sticker picture of the letter where the
// card has one. Where it has none, it is a puffy letter made of rounded strokes, with a white edge
// and an inked line round it, as the card's stickers have.

export type Letter = "A" | "V";

// How tall and wide a letter is, from the middle of its strokes, and how thick a stroke is.
const TALL = 0.54;
const WIDE = 0.23;
const THICK = 0.08;
// How big a picture is: the side of the square that would hold as much as it does. A wide picture
// is that much wider and less tall, so that the three look one size.
const PICTURE = 1.25;
// The tallest a picture is let be, for its width.
const UPRIGHT = 1.2;
// How far an initial reaches above and below its middle, with its bobbing: the taller of the two
// kinds, a picture at its most upright.
export const INITIAL_REACH = (PICTURE * Math.sqrt(UPRIGHT)) / 2 + 0.07;

// A stroke: from one point to another, and how thick it is beside the others.
type Stroke = [ax: number, ay: number, bx: number, by: number, thick?: number];

const STROKES: Record<Letter, Stroke[]> = {
  A: [
    [0, TALL / 2, -WIDE, -TALL / 2],
    [0, TALL / 2, WIDE, -TALL / 2],
    [-WIDE * 0.62, -TALL * 0.12, WIDE * 0.62, -TALL * 0.12, 0.82],
  ],
  V: [
    [-WIDE, TALL / 2, 0, -TALL / 2],
    [WIDE, TALL / 2, 0, -TALL / 2],
  ],
};

// A letter, with its strokes that much thicker than they are drawn.
function buildLetter(letter: Letter, grow = 0) {
  return mergeGeometries(
    STROKES[letter].map(([ax, ay, bx, by, thick = 1]) =>
      new THREE.CapsuleGeometry(THICK * thick + grow, Math.hypot(bx - ax, by - ay), 8, 20)
        .rotateZ(Math.atan2(ax - bx, by - ay))
        .translate((ax + bx) / 2, (ay + by) / 2, 0)
    )
  );
}

// The letter the card makes of its own. The edge and the line are the same letter, thicker. They
// are painted first, the line and then the edge over it, and the letter last, so only their rims
// show.
function Puffy({ letter, color }: { letter: Letter; color: string }) {
  const shapes = useMemo(
    () => ({ body: buildLetter(letter), edge: buildLetter(letter, 0.036), line: buildLetter(letter, 0.056) }),
    [letter]
  );
  return (
    <>
      <mesh geometry={shapes.line} renderOrder={10}>
        <meshBasicMaterial color="#4a1714" side={THREE.BackSide} depthWrite={false} />
      </mesh>
      <mesh geometry={shapes.edge} renderOrder={11}>
        <meshBasicMaterial color="#fffaf0" side={THREE.BackSide} depthWrite={false} />
      </mesh>
      <mesh geometry={shapes.body} renderOrder={12}>
        <meshPhysicalMaterial color={color} roughness={0.3} clearcoat={0.85} clearcoatRoughness={0.22} />
      </mesh>
    </>
  );
}

// A letter's picture: its texture and its size once it has come, `null` while it is on its way,
// and `false` where there is none to be had.
function usePicture(file?: string) {
  const [art, setArt] = useState<{ map: THREE.Texture; wide: number; tall: number } | null | false>(file ? null : false);
  useEffect(() => {
    if (!file) {
      setArt(false);
      return;
    }
    let gone = false;
    setArt(null);
    const map = new THREE.TextureLoader().load(
      file,
      (loaded) => {
        const image = loaded.image as HTMLImageElement;
        const upright = image.height / image.width;
        const tall = PICTURE * Math.sqrt(Math.min(upright, UPRIGHT));
        if (!gone) setArt({ map: loaded, wide: tall / upright, tall });
      },
      undefined,
      () => {
        if (!gone) setArt(false);
      }
    );
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    return () => {
      gone = true;
      map.dispose();
    };
  }, [file]);
  return art;
}

export function Initial({
  letter,
  color,
  picture,
  shown,
  delay = 0,
  phase = 0,
}: {
  letter: Letter;
  color: string;
  // The picture of the letter, if the card has one: a file among its sticker pictures.
  picture?: string;
  // Pops in once shown, after its delay.
  shown: boolean;
  delay?: number;
  // Sets this letter's bobbing apart from its neighbours'.
  phase?: number;
}) {
  const still = useContext(StillContext);
  const beat = useContext(BeatContext);
  const run = useContext(RunContext);
  const art = usePicture(picture);
  const node = useRef<THREE.Group>(null);
  const motion = useRef({ age: 0, pop: { value: 0, velocity: 0 } });

  useFrame((_, delta) => {
    const group = node.current;
    if (!group) return;
    const m = motion.current;
    const dt = Math.min(delta, 1 / 30);
    if (shown && !still) m.age += dt;
    const arrived = shown && (still || m.age > delay);
    const pop = still ? (arrived ? 1 : 0) : springTo(m.pop, arrived ? 1 : 0, dt);
    group.visible = pop > 0.015;
    if (!group.visible) return;

    // It swells a little on each beat of the tune, bobs and turns, and jumps when its friend does.
    const count = still ? null : beat();
    const swell = count === null ? 0 : 0.08 * Math.exp(-5 * (count % 1));
    const time = m.age + phase;
    group.scale.setScalar(Math.max(0.001, pop) * (1 + swell));
    group.position.y = run.current.lift + (still ? 0 : Math.sin(time * 1.7) * 0.05);
    // A picture is flat, so it turns less far than a letter with a back to it.
    const swing = art ? 0.3 : 0.42;
    group.rotation.set(0, still ? 0 : Math.sin(time * 0.9) * swing, still ? 0 : Math.sin(time * 1.3) * 0.1);
  });

  return (
    <group ref={node} visible={false}>
      {art && (
        // The picture as it is, in its own colours, whatever the light on the scene.
        <mesh scale={[art.wide, art.tall, 1]} renderOrder={12}>
          <planeGeometry />
          <meshBasicMaterial map={art.map} transparent alphaTest={0.02} toneMapped={false} side={THREE.DoubleSide} forceSinglePass />
        </mesh>
      )}
      {art === false && <Puffy letter={letter} color={color} />}
    </group>
  );
}
