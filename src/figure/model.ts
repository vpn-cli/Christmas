import * as THREE from "three";
import { TessellateModifier } from "three/examples/jsm/modifiers/TessellateModifier.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { sculpt, seeded, shell, strand, type Bump, type Section } from "./sculpt";

// The figures' shapes, worked out in code. The body and face are shared by everyone; the hair is
// built for each person. Grown from the figure on the portfolio's home page.

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// The head, crown to chin: a tall forehead, full cheeks and a small round chin.
const HEAD: Section[] = [
  [1.3, 0.8, 0.78, 0.88, 2.1],
  [1.1, 0.8, 0.78, 0.88, 2.1],
  [0.9, 0.84, 0.775, 0.92, 2.15],
  [0.6, 0.864, 0.81, 0.95, 2.2],
  [0.2, 0.88, 0.85, 0.93, 2.25],
  [-0.2, 0.93, 0.875, 0.82, 2.3],
  [-0.5, 0.93, 0.885, 0.68, 2.4],
  [-0.7, 0.84, 0.83, 0.52, 2.5],
  [-0.8, 0.76, 0.8, 0.45, 2.4],
  [-0.9, 0.66, 0.8, 0.4, 2.3],
];

// The jumper, neck to hem. A little fuller than a shirt, as knitwear is.
const JUMPER: Section[] = [
  [-0.98, 0.3, 0.26, 0.3, 2],
  [-1.05, 0.47, 0.32, 0.35, 2.1],
  [-1.14, 0.585, 0.365, 0.385, 2.2],
  [-1.3, 0.64, 0.405, 0.415, 2.3],
  [-1.6, 0.655, 0.44, 0.43, 2.4],
  [-2, 0.66, 0.455, 0.435, 2.4],
  [-2.42, 0.67, 0.46, 0.44, 2.4],
];

// A jacket over the jumper: a little fuller all round, and long enough to cover its hem.
const JACKET: Section[] = [
  [-1, 0.36, 0.3, 0.33, 2],
  [-1.06, 0.53, 0.37, 0.4, 2.1],
  [-1.15, 0.64, 0.415, 0.435, 2.2],
  [-1.3, 0.695, 0.455, 0.465, 2.3],
  [-1.6, 0.71, 0.49, 0.48, 2.4],
  [-2, 0.715, 0.505, 0.485, 2.4],
  [-2.42, 0.725, 0.51, 0.49, 2.4],
  [-2.6, 0.72, 0.505, 0.485, 2.4],
];

// The ribbed band at the jumper's hem.
const HEM: Section[] = [
  [-2.36, 0.662, 0.452, 0.432, 2.4],
  [-2.43, 0.69, 0.478, 0.458, 2.4],
  [-2.54, 0.69, 0.478, 0.458, 2.4],
  [-2.6, 0.655, 0.445, 0.425, 2.4],
];

// A short jumper ends this much higher, at the waist, with its band there.
const SHORT = 0.26;
const SHORT_JUMPER: Section[] = [...JUMPER.slice(0, -1), [-2.42 + SHORT, 0.665, 0.4575, 0.4375, 2.4]];
const SHORT_HEM: Section[] = HEM.map(([y, ...rest]) => [y + SHORT, ...rest] as Section);

// The seat of the shorts or trousers, waist to where the legs part.
const HIPS: Section[] = [
  [-2.36, 0.6, 0.4, 0.4, 2.4],
  [-2.6, 0.66, 0.43, 0.42, 2.4],
  [-2.8, 0.69, 0.43, 0.42, 2.4],
  [-2.95, 0.69, 0.42, 0.41, 2.4],
];

// A trainer, from its opening down to the sole: short behind the ankle, long and low over the toes.
const TRAINER: Section[] = [
  [0.37, 0.2, 0.2, 0.21, 2.2],
  [0.3, 0.215, 0.25, 0.225, 2.2],
  [0.22, 0.24, 0.42, 0.245, 2.3],
  [0.14, 0.255, 0.52, 0.255, 2.4],
  [0.05, 0.26, 0.55, 0.26, 2.5],
];
const SOLE: Section[] = [
  [0.08, 0.262, 0.552, 0.262, 2.5],
  [0.07, 0.274, 0.568, 0.274, 2.6],
  [0, 0.274, 0.568, 0.274, 2.6],
];

// Where the soles stand.
export const FLOOR = -3.98;

export const EYE_X = 0.44;
export const EYE_Y = 0.08;

// The top of the head, set a little back, and its middle.
const CROWN = v(0.05, 1, -0.15).normalize();
const HEAD_CENTRE = v(0, 0.2, -0.04);

// Tables that run around the head, from straight ahead (0) to the back (π).
export type Table = [facing: number, value: number][];

function read(table: Table, facing: number) {
  for (let i = 1; i < table.length; i++) {
    if (facing <= table[i][0]) {
      return THREE.MathUtils.mapLinear(facing, table[i - 1][0], table[i][0], table[i - 1][1], table[i][1]);
    }
  }
  return table[table.length - 1][1];
}

const side = new THREE.Vector3();
// A direction on the head, by its angle from the crown and its turn around it.
function aim(polar: number, turn: number) {
  side.set(Math.cos(turn), 0, Math.sin(turn));
  side.addScaledVector(CROWN, -side.dot(CROWN)).normalize();
  return CROWN.clone().multiplyScalar(Math.cos(polar)).addScaledVector(side, Math.sin(polar));
}
// The point that far off the scalp in a direction.
const onScalp = (direction: THREE.Vector3, lift: number) =>
  v(
    HEAD_CENTRE.x + direction.x * (0.88 + lift),
    HEAD_CENTRE.y + direction.y * (1.1 + lift),
    HEAD_CENTRE.z + direction.z * (0.9 + lift)
  );
// A turn around the head, as an angle from straight ahead.
const facing = (turn: number) => Math.acos(THREE.MathUtils.clamp(Math.sin(turn), -1, 1));

// Chunky curls: rows of fat hooked locks over a dark mass.
export type Curls = {
  style: "curls";
  seed: number;
  // How far down the hair comes, as an angle from the crown.
  reach: Table;
  // How far it hangs below the head from there, straight down. Short curls have none.
  hang?: Table;
  // How far it stands off the head at its lower edge, and on top.
  edge: Table;
  top: number;
  // Half the width of a lock.
  wide: number;
  // Looser curls: how far a lock turns in all (at least, and how much more at most), how early
  // along itself it starts to turn (lower is earlier), and how far down the head one lock runs.
  loose?: { turn: [least: number, more: number]; bend: number; long: number };
  // A parting down the middle of the front: how firmly the locks there fall away from it.
  part?: number;
  // Hair that comes down over the ears hides them.
  overEars?: boolean;
};

// Smooth hair: one soft shell over the head, cut to a hairline, which can hang below it.
export type Smooth = {
  style: "smooth";
  // How far down the head the hair lies against it, as an angle from the crown.
  reach: Table;
  // How far it hangs below that, straight down. Short hair has none.
  hang?: Table;
  // How far it stands off the head on top, and at its edge.
  top: number;
  edge: number;
  // How much it lifts at the front.
  quiff?: number;
  // How deep a parting runs down the middle of the front.
  part?: number;
  // How many strands show around the head, and how deeply they are marked.
  strands?: number;
  grain: number;
  // Wavy hair: how far a strand sways from side to side as it runs, and how often; how far the
  // waves stand in and out of the hair, how uneven its ends are, and how much more it all shows
  // by the ends, where wavy hair breaks into loose curls.
  wave?: { sway: number; rate: number; body?: number; ragged?: number; curl?: number };
  // How the ends finish: turned in toward the neck, or (below zero) flicked out.
  ends?: number;
  // Hair that comes down over the ears hides them.
  overEars?: boolean;
};

// A bare head, for a figure that is still a blank.
export type Bare = { style: "bare" };

export type HairSpec = Curls | Smooth | Bare;

// One curl: a fat round lock swept along a path, rounded at the root and drawn out to a point.
function lockOf(points: THREE.Vector3[], half: (t: number) => number, steps = 44, sides = 10) {
  const curve = new THREE.CatmullRomCurve3(points);
  const positions: number[] = [];
  const indices: number[] = [];
  const tangent = new THREE.Vector3();
  const across = new THREE.Vector3();
  const inward = new THREE.Vector3();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const centre = curve.getPointAt(t);
    curve.getTangentAt(t, tangent);
    // The width starts along the scalp and is carried down the lock, so it never flips in a curl.
    if (i === 0) across.crossVectors(tangent, centre.clone().sub(HEAD_CENTRE)).normalize();
    else across.addScaledVector(tangent, -across.dot(tangent)).normalize();
    inward.crossVectors(tangent, across);
    const width = half(t);
    const depth = width * 0.86;
    for (let j = 0; j < sides; j++) {
      const angle = (j / sides) * Math.PI * 2;
      const x = Math.cos(angle) * width;
      const y = Math.sin(angle) * depth;
      positions.push(
        centre.x + across.x * x + inward.x * y,
        centre.y + across.y * x + inward.y * y,
        centre.z + across.z * x + inward.z * y
      );
      if (i < steps) {
        const a = i * sides + j;
        const b = i * sides + ((j + 1) % sides);
        indices.push(a, a + sides, b, b, a + sides, b + sides);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
