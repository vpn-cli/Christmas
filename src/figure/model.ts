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

// How sharply a lock turns: straight at first, then round into its curl.
const BEND = 3.1;
// How far down the head a lock gets for its length, given how far it turns in all.
function fall(turned: number, bend: number) {
  let lowest = 0;
  let sum = 0;
  for (let i = 0; i < 32; i++) {
    sum += Math.cos(turned * Math.pow((i + 0.5) / 32, bend)) / 32;
    lowest = Math.max(lowest, sum);
  }
  return lowest;
}

// Roughly how far the hair's surface is from the middle of the head.
const RADIUS = 1.3;
// Where hair that hangs leaves the head, as an angle from the crown.
const BRIM = 1.5;

function buildCurls(spec: Curls) {
  const reachAt = (turn: number) => read(spec.reach, facing(turn));
  const hangAt = (turn: number) => (spec.hang ? read(spec.hang, facing(turn)) : 0);
  const [leastTurn, moreTurn] = spec.loose?.turn ?? [3.4, 1.4];
  const bend = spec.loose?.bend ?? BEND;
  const long = spec.loose?.long ?? 0.5;
  // How far the hair stands off the head: most on top, easing to its edge.
  const fullness = (polar: number, turn: number) =>
    THREE.MathUtils.lerp(
      spec.top,
      read(spec.edge, facing(turn)),
      THREE.MathUtils.smoothstep(polar / reachAt(turn), 0.55, 1)
    );
  // A point in the hair: over the head as far as the brim, and straight down from there if it hangs.
  const place = (polar: number, turn: number, lift: number) => {
    if (!spec.hang || polar <= BRIM) return onScalp(aim(polar, turn), lift);
    const point = onScalp(aim(BRIM, turn), lift);
    point.y -= (polar - BRIM) * RADIUS;
    return point;
  };
  // How wide the ring round the head is there.
  const ring = (polar: number) => Math.sin(spec.hang ? Math.min(polar, BRIM) : polar);

  const random = seeded(spec.seed);
  const mass: THREE.BufferGeometry[] = [];
  const locks: THREE.BufferGeometry[] = [];

  // The mass sits a little under the curls, so it reads as the shadow between them.
  for (let polar = 0; polar < (spec.hang ? 2.3 : 2); polar += 0.19) {
    const count = Math.max(1, Math.round(ring(polar) * 26));
    for (let i = 0; i < count; i++) {
      const turn = ((i + random() * 0.5) / count) * Math.PI * 2;
      if (polar > reachAt(turn) + hangAt(turn) - 0.17) continue;
      const radius = 0.22;
      const ball = new THREE.SphereGeometry(radius, 14, 10);
      const centre = place(polar, turn, fullness(polar, turn) - 0.1 - radius);
      ball.translate(centre.x, centre.y, centre.z);
      mass.push(ball);
    }
  }

  const STEPS = 22;
  let row = 0;
  for (let start = 0.04; start < 1.72; start += 0.21, row++) {
    const count = Math.round(19 * Math.sin(start + 0.25) + 3);
    const offset = random() * Math.PI * 2;
    // Each row curls the other way from the one above, with a few strays.
    const way = row % 2 ? -1 : 1;
    for (let i = 0; i < count; i++) {
      const turn = offset + ((i + (random() - 0.5) * 0.5) / count) * Math.PI * 2;
      const end = Math.min(start + long, reachAt(turn) + hangAt(turn) + (random() - 0.5) * 0.06);
      const wide = (spec.wide - row * 0.003) * (0.86 + random() * 0.28);
      let turned = (random() < 0.3 ? -way : way) * (leastTurn + random() * moreTurn);
      let lean = (random() - 0.5) * 1.1;
      // The curls on the crown lie closer, so the top stays round.
      const flick = (0.1 + random() * 0.17) * Math.min(1, 0.55 + row * 0.15);
      if (end - start < 0.24) continue;

      // Beside a parting, the locks at the front fall away from it and curl outward.
      const parted = (spec.part ?? 0) * THREE.MathUtils.smoothstep(Math.sin(turn), 0.2, 0.75);
      if (parted > 0) {
        const away = Math.cos(turn) > 0 ? -1 : 1;
        lean = THREE.MathUtils.lerp(lean, away * 0.8, parted);
        if (parted > 0.45) turned = away * Math.abs(turned);
      }

      const length = ((end - start) * RADIUS) / fall(Math.abs(turned), bend);
      const points: THREE.Vector3[] = [];
      let polar = start;
      let heading = turn;
      for (let j = 0; j <= STEPS; j++) {
        const u = j / STEPS;
        const lift =
          fullness(polar, heading) - wide * 0.45 + (0.09 - row * 0.011) + flick * THREE.MathUtils.smoothstep(u, 0.35, 1);
        points.push(place(polar, heading, lift));
        const angle = lean * Math.cos(u * Math.PI) + turned * Math.pow((j + 0.5) / STEPS, bend);
        const step = length / STEPS / RADIUS;
        polar += Math.cos(angle) * step;
        heading += (Math.sin(angle) * step) / Math.max(0.4, ring(polar));
      }
      locks.push(
        lockOf(
          points,
          (t) => {
            const root = Math.sqrt(Math.min(1, t / 0.1));
            const point = Math.pow(1 - t, 0.5);
            return wide * Math.max(0.03, root * point);
          },
          36,
          9
        )
      );
    }
  }

  return { mass: mergeGeometries(mass), locks: mergeGeometries(locks), reachAt, top: spec.top };
}

function buildSmooth(spec: Smooth) {
  const reachAt = (turn: number) => read(spec.reach, facing(turn));
  const smooth = THREE.MathUtils.smoothstep;
  const AROUND = 128;
  // Rows over the head, rows hanging below it, and rows closing the edge back to the head.
  const CAP = 22;
  const HANG = 12;
  const TUCK = 3;
  const rows = CAP + HANG + TUCK;
  const positions: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= rows; i++) {
    for (let j = 0; j < AROUND; j++) {
      const turn = (j / AROUND) * Math.PI * 2;
      const front = facing(turn);
      const reach = reachAt(turn);
      const count = spec.strands ?? 38;
      // Wavy hair ends in scallops, a wave to every two strands, and no two quite the same length.
      const ragged = spec.wave?.ragged ?? 0.07;
      const hang =
        (spec.hang ? read(spec.hang, front) : 0) *
        (spec.wave ? 1 + ragged * (0.7 * Math.sin(turn * count * 0.5) + 0.3 * Math.sin(turn * 7 + 1)) : 1);
      const along = Math.min(1, i / CAP);
      const polar = along * reach;
      const down = Math.min(1, Math.max(0, (i - CAP) / HANG));
      // How far along the strand this is, from the crown.
      const run = polar + hang * down;
      const sway = spec.wave ? spec.wave.sway * Math.sin(run * spec.wave.rate + Math.sin(turn * 3) * 1.3) : 0;
      const loosen = 1 + down * (spec.wave?.curl ?? 0);
      const strands = Math.sin(turn * count + polar * 1.4 + sway) * spec.grain * smooth(polar, 0.2, 0.7) * loosen;
      const swell = spec.wave
        ? (spec.wave.body ?? 0.04) * Math.sin(run * spec.wave.rate * 0.9 + turn * 2) * smooth(run, 0.9, 1.5) * loosen
        : 0;
      const quiff =
        (spec.quiff ?? 0) * Math.exp(-Math.pow((polar - 0.85) / 0.36, 2)) * Math.exp(-Math.pow(front / 0.8, 2));
      const part =
        (spec.part ?? 0) *
        Math.exp(-Math.pow((turn - Math.PI / 2) / 0.07, 2)) *
        smooth(polar, 0.08, 0.3) *
        (1 - smooth(along, 0.8, 1));
      const lift =
        THREE.MathUtils.lerp(spec.top, spec.edge, smooth(along, 0.45, 1)) + strands + swell + quiff - part;
      const point = onScalp(aim(polar, turn), lift);

      if (i > CAP) {
        // Below the hairline it hangs straight down, and its ends turn in a little, or flick out.
        const turnIn = 1 - (spec.ends ?? 0.1) * smooth(down, 0.55, 1) * Math.min(1, hang);
        point.y -= hang * down;
        point.x = HEAD_CENTRE.x + (point.x - HEAD_CENTRE.x) * turnIn;
        point.z = HEAD_CENTRE.z + (point.z - HEAD_CENTRE.z) * turnIn;
        if (i > CAP + HANG) {
          const inner = onScalp(aim(reach, turn), 0);
          inner.y -= hang;
          point.lerp(inner, (i - CAP - HANG) / TUCK);
        }
      }
      positions.push(point.x, point.y, point.z);

      if (i < rows) {
        const a = i * AROUND + j;
        const b = i * AROUND + ((j + 1) % AROUND);
        indices.push(a, b, a + AROUND, b, b + AROUND, a + AROUND);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return { locks: geometry, reachAt, top: spec.top + (spec.quiff ?? 0) * 0.4 };
}

// Paints the scalp in the hair's colour, so no skin shows through the hair.
function paintScalp(geometry: THREE.BufferGeometry, reachAt: (turn: number) => number, skinTone: string, hairTone: string) {
  const position = geometry.getAttribute("position");
  const skin = new THREE.Color(skinTone);
  const hair = new THREE.Color(hairTone);
  const direction = new THREE.Vector3();
  const colors: number[] = [];
  for (let i = 0; i < position.count; i++) {
    direction
      .set(
        (position.getX(i) - HEAD_CENTRE.x) / 0.88,
        (position.getY(i) - HEAD_CENTRE.y) / 1.1,
        (position.getZ(i) - HEAD_CENTRE.z) / 0.9
      )
      .normalize();
    const polar = Math.acos(THREE.MathUtils.clamp(direction.dot(CROWN), -1, 1));
    direction.addScaledVector(CROWN, -direction.dot(CROWN));
    const haired = polar < reachAt(Math.atan2(direction.z, direction.x)) - 0.13;
    const color = haired ? hair : skin;
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  return geometry;
}

// The outline of one lens: a soft rectangle, a little narrower along the bottom.
const LENS: [number, number][] = [
  [-0.335, 0.09],
  [-0.3, 0.215],
  [-0.12, 0.258],
  [0.12, 0.258],
  [0.31, 0.215],
  [0.352, 0.08],
  [0.338, -0.09],
  [0.262, -0.222],
  [0.06, -0.262],
  [-0.16, -0.248],
  [-0.298, -0.15],
];

function buildFrame() {
  return strand(
    LENS.map(([x, y]) => v(x, y, 0)),
    () => 0.03,
    { steps: 96, sides: 14, loop: true }
  );
}

// A round frame, as thick as that, and the lens that fits it.
function buildRoundFrame(thick: number) {
  return strand(
    Array.from({ length: 20 }, (_, i) => {
      const angle = (i / 20) * Math.PI * 2;
      return v(Math.cos(angle) * 0.3, Math.sin(angle) * 0.29, 0);
    }),
    () => thick,
    { steps: 96, sides: 14, loop: true }
  );
}

function buildRoundLens() {
  const lens = new THREE.CircleGeometry(0.29, 48);
  lens.scale(1, 0.29 / 0.3, 1);
  return lens;
}

// A moustache: full over the lip, its ends coming down past the corners of the mouth.
function buildMoustache(surface: Surface) {
  const shape = new THREE.Shape();
  shape.moveTo(-0.39, -0.5);
  shape.quadraticCurveTo(-0.3, -0.27, 0, -0.3);
  shape.quadraticCurveTo(0.3, -0.27, 0.39, -0.5);
  shape.quadraticCurveTo(0.33, -0.385, 0, -0.392);
  shape.quadraticCurveTo(-0.33, -0.385, -0.39, -0.5);
  return pressed(shape, surface, 0.014, 0.004);
}

// A short beard: thick on the chin, with a tuft under the lip, and thin where it runs up the jaw
// and up beside the mouth to meet the moustache.
function buildBeard(surface: Surface) {
  const chin = new THREE.Shape();
  chin.moveTo(-0.37, -0.63);
  chin.quadraticCurveTo(-0.34, -0.86, 0, -0.878);
  chin.quadraticCurveTo(0.34, -0.86, 0.37, -0.63);
  chin.quadraticCurveTo(0.22, -0.755, 0, -0.755);
  chin.quadraticCurveTo(-0.22, -0.755, -0.37, -0.63);

  // The line of the jaw: one edge down from beside the ear to the chin and up again, the other back.
  const outer: [number, number][] = [
    [0.79, -0.2],
    [0.8, -0.44],
    [0.69, -0.63],
    [0.54, -0.75],
    [0.36, -0.83],
    [0.16, -0.868],
  ];
  const inner: [number, number][] = [
    [0.66, -0.36],
    [0.54, -0.53],
    [0.41, -0.635],
    [0.29, -0.7],
    [0.14, -0.74],
  ];
  const point = ([x, y]: [number, number]) => new THREE.Vector2(x, y);
  const mirrored = ([x, y]: [number, number]) => new THREE.Vector2(-x, y);
  const jaw = new THREE.Shape();
  jaw.moveTo(...outer[0]);
  jaw.splineThru([...outer.slice(1).map(point), new THREE.Vector2(0, -0.874), ...outer.map(mirrored).reverse()]);
  jaw.splineThru([...inner.map(mirrored), new THREE.Vector2(0, -0.75), ...inner.map(point).reverse(), point(outer[0])]);

  // Up beside the mouth, from the chin to the end of the moustache.
  const beside = (side: number) => {
    const shape = new THREE.Shape();
    shape.moveTo(side * 0.345, -0.46);
    shape.quadraticCurveTo(side * 0.47, -0.58, side * 0.38, -0.71);
    shape.lineTo(side * 0.3, -0.69);
    shape.quadraticCurveTo(side * 0.37, -0.58, side * 0.33, -0.48);
    return pressed(shape, surface, 0.004, 0.002);
  };

  return {
    chin: mergeGeometries([pressed(chin, surface, 0.008, 0.004), pressed(oval(0, -0.73, 0.07, 0.036), surface, 0.008, 0.004)]),
    stubble: mergeGeometries([pressed(jaw, surface, 0.004, 0.002), beside(1), beside(-1)]),
  };
}

// A soft smile with the lips together: a line that turns up at its ends.
function buildSoftSmile(surface: Surface) {
  const geometry = strand(
    [
      [-0.3, -0.468],
      [-0.2, -0.545],
      [0, -0.588],
      [0.2, -0.545],
      [0.3, -0.468],
    ].map(([x, y]) => v(x, y, surface(x, y))),
    (t) => 0.028 * Math.sqrt(Math.max(0.04, Math.sin(t * Math.PI))),
    { steps: 48, sides: 12 }
  );
  const position = geometry.getAttribute("position");
  for (let i = 0; i < position.count; i++) {
    const skin = surface(position.getX(i), position.getY(i));
    position.setZ(i, skin + 0.004 + Math.max(0, position.getZ(i) - skin) * 0.3);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function buildLens() {
  const rim = new THREE.CatmullRomCurve3(
    LENS.map(([x, y]) => v(x * 0.97, y * 0.97, 0)),
    true
  ).getPoints(64);
  return new THREE.ShapeGeometry(new THREE.Shape(rim.map((p) => new THREE.Vector2(p.x, p.y))));
}

// For shapes that should read as painted on.
const FLAT_EDGE = { bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2, curveSegments: 48 };

// An open smile: corners at the top, the upper line dipping between them, and a full lower curve.
function smileShape(width: number, top: number, drop: number, depth: number) {
  const shape = new THREE.Shape();
  shape.moveTo(-width, top);
  shape.quadraticCurveTo(0, top - drop, width, top);
  shape.bezierCurveTo(width * 0.8, top - depth * 0.9, width * 0.4, top - depth, 0, top - depth);
  shape.bezierCurveTo(-width * 0.4, top - depth, -width * 0.8, top - depth * 0.9, -width, top);
  return shape;
}

function oval(x: number, y: number, width: number, height: number) {
  const shape = new THREE.Shape();
  shape.absellipse(x, y, width, height, 0, Math.PI * 2);
  return shape;
}

type Surface = (x: number, y: number) => number;

// Cuts a shape's flat faces into small pieces, so that it can bend.
const fine = new TessellateModifier(0.045, 12);

// Presses a flat shape onto a curved surface, such as the face.
function pressed(shape: THREE.Shape, surface: Surface, depth: number, lift: number, edge = FLAT_EDGE) {
  const geometry = fine.modify(new THREE.ExtrudeGeometry(shape, { ...edge, depth }));
  const position = geometry.getAttribute("position");
  for (let i = 0; i < position.count; i++) {
    position.setZ(i, position.getZ(i) + surface(position.getX(i), position.getY(i)) + lift);
  }
  geometry.computeVertexNormals();
  return geometry;
}

// The right eye: a round white, a big dark iris that lightens toward the bottom, and the line of the lid.
// The left eye is its mirror.
function buildEye(surface: Surface) {
  const iris = pressed(oval(EYE_X, EYE_Y - 0.006, 0.152, 0.152), surface, 0.004, 0.006);
  const position = iris.getAttribute("position");
  const dark = new THREE.Color("#150b08");
  const light = new THREE.Color("#54311e");
  const colors: number[] = [];
  const color = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    color.copy(light).lerp(dark, THREE.MathUtils.smoothstep(position.getY(i), EYE_Y - 0.15, EYE_Y + 0.03));
    colors.push(color.r, color.g, color.b);
  }
  iris.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));

  const lid = new THREE.Shape();
  const arc = (width: number, height: number, degrees: number) => {
    const angle = THREE.MathUtils.degToRad(degrees);
    return [EYE_X + Math.cos(angle) * width, EYE_Y + Math.sin(angle) * height] as const;
  };
  // Over the top of the eye, then back along its underside.
  lid.moveTo(...arc(0.214, 0.202, 6));
  for (let degrees = 12; degrees <= 174; degrees += 6) lid.lineTo(...arc(0.214, 0.202, degrees));
  for (let degrees = 174; degrees >= 6; degrees -= 6) lid.lineTo(...arc(0.202, 0.172, degrees));

  return {
    white: pressed(oval(EYE_X, EYE_Y, 0.202, 0.186), surface, 0.004, 0),
    iris,
    pupil: pressed(oval(EYE_X, EYE_Y - 0.004, 0.078, 0.078), surface, 0.004, 0.012),
    lid: pressed(lid, surface, 0.005, 0.014),
  };
}

// The points of light in an eye. Both eyes catch the light on the same side.
function buildGlints(surface: Surface, x: number) {
  return mergeGeometries([
    pressed(oval(x - 0.052, EYE_Y + 0.058, 0.042, 0.042), surface, 0.003, 0.02),
    pressed(oval(x + 0.058, EYE_Y - 0.064, 0.017, 0.017), surface, 0.003, 0.02),
  ]);
}

// A bold brow: blunt toward the nose, arched, and tapering to its outer end. It lies flat against the face.
function buildBrow(surface: Surface, weight: number) {
  const geometry = strand(
    [
      [0.215, 0.492],
      [0.37, 0.566],
      [0.55, 0.572],
      [0.73, 0.485],
    ].map(([x, y]) => v(x, y, surface(x, y))),
    (t) => weight * Math.sqrt(Math.min(1, t / 0.07)) * (1 - 0.82 * THREE.MathUtils.smoothstep(t, 0.4, 1)),
    { steps: 40, sides: 14 }
  );
  const position = geometry.getAttribute("position");
  for (let i = 0; i < position.count; i++) {
    const skin = surface(position.getX(i), position.getY(i));
    position.setZ(i, skin + 0.004 + Math.max(0, position.getZ(i) - skin) * 0.3);
  }
  geometry.computeVertexNormals();
  return geometry;
}

// Two lashes at the outer corner of the right eye, flicking up and out. The left eye's are their mirror.
function buildLashes(surface: Surface) {
  const lash = (degrees: number, length: number, flick: number) => {
    const angle = THREE.MathUtils.degToRad(degrees);
    const x = EYE_X + Math.cos(angle) * 0.205;
    const y = EYE_Y + Math.sin(angle) * 0.19;
    const tipX = x + Math.cos(angle + flick) * length;
    const tipY = y + Math.sin(angle + flick) * length;
    // Half its width, along the lid.
    const wx = -Math.sin(angle) * 0.032;
    const wy = Math.cos(angle) * 0.032;
    const shape = new THREE.Shape();
    shape.moveTo(x - wx, y - wy);
    shape.quadraticCurveTo((x + tipX) / 2 - wx * 0.5, (y + tipY) / 2 - wy * 0.5, tipX, tipY);
    shape.quadraticCurveTo((x + tipX) / 2 + wx, (y + tipY) / 2 + wy, x + wx, y + wy);
    shape.closePath();
    return pressed(shape, surface, 0.005, 0.014);
  };
  return mergeGeometries([lash(10, 0.125, 0.38), lash(38, 0.11, 0.22)]);
}

// A soft round patch of colour on one cheek.
function buildBlush(surface: Surface) {
  const geometry = new THREE.CircleGeometry(0.16, 40);
  geometry.translate(0.55, -0.31, 0);
  const position = geometry.getAttribute("position");
  for (let i = 0; i < position.count; i++) {
    position.setZ(i, surface(position.getX(i), position.getY(i)) + 0.006);
  }
  geometry.computeVertexNormals();
  return geometry;
}

// A round form turned from its outline, which runs from bottom to top.
const turned = (points: [number, number][], around = 48) =>
  new THREE.LatheGeometry(new THREE.SplineCurve(points.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(72), around);

// Makes a smooth form look like wool or fur: every point is pushed out a little, unevenly.
function fluffed(geometry: THREE.BufferGeometry, amount: number, grain: number) {
  const position = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);
    const push =
      amount *
      (Math.sin(x * grain + y * grain * 1.7) * Math.cos(z * grain * 1.3 - y * grain * 0.6) +
        0.5 * Math.sin((x - z) * grain * 2.3 + y * grain));
    position.setXYZ(i, x + normal.getX(i) * push, y + normal.getY(i) * push, z + normal.getZ(i) * push);
  }
  geometry.computeVertexNormals();
  return geometry;
}

// A small Father Christmas hat, to perch on the hair. Its band lies around the origin.
function buildHat() {
  const band = new THREE.TorusGeometry(0.5, 0.15, 20, 72);
  band.rotateX(Math.PI / 2);
  const bobble = new THREE.SphereGeometry(0.17, 28, 20);
  return {
    band: fluffed(band, 0.022, 17),
    // The cap stands up, then flops over to one side.
    cap: strand(
      [v(0, 0, 0), v(0.02, 0.4, 0), v(0.2, 0.78, 0.02), v(0.52, 0.88, 0.05), v(0.8, 0.7, 0.09), v(0.9, 0.44, 0.12)],
      (t) => THREE.MathUtils.lerp(0.49, 0.075, Math.pow(t, 0.82)),
      { steps: 48, sides: 28 }
    ),
    bobble: fluffed(bobble, 0.02, 19),
    bobbleAt: [0.9, 0.38, 0.12] as [number, number, number],
  };
}

// How much further apart the shoulders of someone well built are.
export const STRONG = 1.13;

// The muscles of the chest, which show through what is worn over them.
const CHEST: Bump[] = [-1, 1].map((side) => ({ x: side * 0.31, y: -1.46, size: 0.24, push: 0.05 }));

// A piece of clothing for the body, recut for someone well built: broad across the shoulders and
// deep in the chest, narrowing to the waist.
function recut(geometry: THREE.BufferGeometry) {
  const copy = geometry.clone();
  const position = copy.getAttribute("position");
  const { lerp, smoothstep } = THREE.MathUtils;
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i);
    const chest = smoothstep(y, -2.35, -1.5);
    // The neck stays as it was, so the collar still fits.
    const neck = smoothstep(y, -1.14, -0.98);
    position.setX(i, position.getX(i) * lerp(lerp(1.02, STRONG + 0.01, chest), 1.06, neck));
    position.setZ(i, position.getZ(i) * lerp(lerp(1, 1.06, chest), 1.02, neck));
  }
  copy.computeVertexNormals();
  return copy;
}

// A jacket, worn open over the jumper: its body, the rolled edges down the front and round the
// bottom, a collar that stands at the back of the neck, lapels turned back on the chest with a
// stud on each, and the two halves of its zip. `fitted` is cut for someone well built.
function buildJacket(fitted = false) {
  // Half the width of the opening: widest at the chest, where the lapels are turned back.
  const gap = (y: number) => 0.2 + 0.08 * Math.exp(-Math.pow((y + 1.22) / 0.32, 2));
  const body = shell(JACKET, gap, fitted ? CHEST : []);
  const cut = (geometry: THREE.BufferGeometry) => (fitted ? recut(geometry) : geometry);
  const every = (points: THREE.Vector3[], step: number) => points.filter((_, index) => index % step === 0);
  const rolled = (points: THREE.Vector3[], thick: number) =>
    strand(points, (t) => thick * Math.min(1, 0.5 + Math.min(t, 1 - t) * 9), { steps: 80, sides: 10 });

  const lapel = (side: number) => {
    const shape = new THREE.Shape();
    shape.moveTo(side * 0.19, -1.03);
    shape.lineTo(side * 0.54, -1.15);
    shape.lineTo(side * 0.43, -1.3);
    shape.lineTo(side * 0.5, -1.38);
    shape.lineTo(side * 0.215, -1.78);
    return pressed(shape, body.frontAt, 0.03, 0.012, {
      bevelEnabled: true,
      bevelSize: 0.014,
      bevelThickness: 0.014,
      bevelSegments: 3,
      curveSegments: 8,
    });
  };

  // Stands round the back of the neck, and stops short at the front.
  const front = 0.8;
  const collar = new THREE.TorusGeometry(0.4, 0.07, 14, 64, Math.PI * 2 - front * 2);
  collar.rotateZ(Math.PI / 2 + front);
  collar.rotateX(Math.PI / 2);
  collar.scale(1, 1.9, 0.98);
  collar.translate(0, -1.01, -0.03);

  // The zip runs down each edge, below the lapels.
  const zip = (edge: THREE.Vector3[], side: number) =>
    strand(
      every(edge, 3)
        .filter((point) => point.y < -1.74)
        .map((point) => v(point.x + side * 0.05, point.y, point.z + 0.03)),
      () => 0.016,
      { steps: 40, sides: 8 }
    );

  const stud = (side: number) => {
    const geometry = new THREE.SphereGeometry(0.026, 14, 12);
    geometry.scale(1, 1, 0.6);
    geometry.translate(side * 0.47, -1.37, body.frontAt(0.47, -1.37) + 0.052);
    return geometry;
  };

  return {
    body: cut(body.geometry),
    edges: cut(
      mergeGeometries([
        rolled(every(body.edges[0], 4), 0.036),
        rolled(every(body.edges[1], 4), 0.036),
        rolled(every(body.rim, 4), 0.042),
      ])
    ),
    lapels: cut(mergeGeometries([lapel(1), lapel(-1)])),
    collar,
    zip: cut(mergeGeometries([zip(body.edges[0], -1), zip(body.edges[1], 1)])),
    studs: cut(mergeGeometries([stud(1), stud(-1)])),
  };
}

// A short flared skirt, pleated all the way round. Its waist is at the origin.
function buildSkirt() {
  const skirt = turned(
    [
      [0.86, -0.62],
      [0.77, -0.33],
      [0.65, -0.07],
      [0.6, 0.04],
    ],
    112
  );
  const position = skirt.getAttribute("position");
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const z = position.getZ(i);
    const pleat = 1 + 0.05 * Math.sin(Math.atan2(z, x) * 16) * THREE.MathUtils.smoothstep(-position.getY(i), 0, 0.5);
    position.setX(i, x * pleat);
    position.setZ(i, z * pleat);
  }
  skirt.computeVertexNormals();
  return skirt;
}

// Earmuffs: a fluffy pad to go over each ear, and the band over the top of the head between them.
function buildMuffs() {
  const rise: [number, number][] = [
    [1.1, 0.12],
    [1.02, 0.86],
    [0.64, 1.39],
  ];
  return {
    // A long soft ear, for earmuffs that are a rabbit's.
    ear: fluffed(new THREE.SphereGeometry(0.3, 26, 20), 0.02, 15),
    pad: fluffed(new THREE.SphereGeometry(0.31, 30, 22), 0.022, 15),
    band: strand(
      [
        ...rise.map(([x, y]) => v(-x, y, -0.07)),
        v(0, 1.61, -0.1),
        ...rise.map(([x, y]) => v(x, y, -0.07)).reverse(),
      ],
      () => 0.048,
      { steps: 72, sides: 12 }
    ),
  };
}

// Everything the figures share: the body, the face and what they wear.
export function buildKit() {
  const head = sculpt(HEAD, { closed: true });
  const face = head.frontAt;
  const frameFront = face(EYE_X, EYE_Y) + 0.1;

  return {
    head: head.geometry,
    frameFront,
    nose: face(0, -0.13),
    brow: buildBrow(face, 0.056),
    eye: buildEye(face),
    glints: mergeGeometries([buildGlints(face, EYE_X), buildGlints(face, -EYE_X)]),
    frame: buildFrame(),
    lens: buildLens(),
    roundFrame: buildRoundFrame(0.03),
    wireFrame: buildRoundFrame(0.015),
    roundLens: buildRoundLens(),
    moustache: buildMoustache(face),
    beard: buildBeard(face),
    // The arm of the glasses, from the hinge back to the ear.
    temple: strand(
      [v(0.86, EYE_Y + 0.12, frameFront - 0.085), v(0.875, EYE_Y + 0.12, 0.5), v(0.885, EYE_Y + 0.1, 0.08)],
      () => 0.02
    ),
    blush: buildBlush(face),
    lashes: buildLashes(face),
    muffs: buildMuffs(),
    softSmile: buildSoftSmile(face),
    mouth: pressed(smileShape(0.3, -0.43, 0.075, 0.27), face, 0.006, 0),
    teeth: pressed(smileShape(0.268, -0.447, 0.07, 0.115), face, 0.006, 0.006),
    tongue: pressed(oval(0, -0.632, 0.13, 0.048), face, 0.006, 0.005),

    jumper: sculpt(JUMPER).geometry,
    hem: sculpt(HEM).geometry,
    shortJumper: sculpt(SHORT_JUMPER).geometry,
    shortHem: sculpt(SHORT_HEM).geometry,
    hips: sculpt(HIPS).geometry,
    trainer: sculpt(TRAINER).geometry,
    sole: sculpt(SOLE).geometry,
    neck: turned([
      [0.25, -0.4],
      [0.235, -0.2],
      [0.235, 0.05],
    ]),
    // Limbs hang from their own joint, at y = 0.
    // The jumper's sleeve over the upper arm, closed round the shoulder and open at the elbow.
    sleeve: turned([
      [0.205, -0.68],
      [0.215, -0.5],
      [0.228, -0.2],
      [0.218, -0.02],
      [0.2, 0.05],
      [0.16, 0.11],
      [0.09, 0.145],
      [0, 0.155],
    ]),
    // The sleeve over the forearm, from the wrist up to a round elbow.
    foreSleeve: turned([
      [0.15, -0.47],
      [0.172, -0.4],
      [0.19, -0.2],
      [0.2, -0.02],
      [0.19, 0.08],
      [0.12, 0.15],
      [0, 0.17],
    ]),
    // The ribbed cuff, at the wrist.
    cuff: turned(
      [
        [0.12, -0.085],
        [0.168, -0.07],
        [0.176, 0],
        [0.168, 0.07],
        [0.12, 0.085],
      ],
      32
    ),
    // The arm at rest runs on down into the pocket.
    pocketSleeve: turned([
      [0, -0.82],
      [0.11, -0.8],
      [0.15, -0.72],
      [0.165, -0.45],
      [0.185, -0.2],
      [0.2, -0.02],
      [0.19, 0.08],
      [0.12, 0.15],
      [0, 0.17],
    ]),
    // One leg of the shorts, with a turned-up cuff.
    shortsLeg: turned([
      [0.3, -0.45],
      [0.362, -0.45],
      [0.366, -0.34],
      [0.35, -0.33],
      [0.35, -0.1],
      [0.34, 0.02],
    ]),
    // One leg of a pair of trousers, down to a turned-up cuff at the ankle.
    trouserLeg: turned([
      [0.2, -0.93],
      [0.268, -0.93],
      [0.272, -0.83],
      [0.256, -0.82],
      [0.3, -0.45],
      [0.345, -0.1],
      [0.34, 0.02],
    ]),
    leg: turned([
      [0.165, -0.62],
      [0.175, -0.4],
      [0.2, -0.1],
      [0.21, 0.05],
    ]),
    // A whole bare leg, from under a skirt down into the shoe.
    bareLeg: turned([
      [0.165, -0.95],
      [0.18, -0.7],
      [0.215, -0.4],
      [0.26, -0.1],
      [0.27, 0.02],
    ]),
    // A stocking over it, to above the knee, and the band round its top.
    stocking: turned([
      [0.176, -0.95],
      [0.191, -0.7],
      [0.214, -0.52],
      [0.223, -0.45],
    ]),
    stockingBand: turned(
      [
        [0.22, -0.512],
        [0.234, -0.498],
        [0.238, -0.47],
        [0.236, -0.448],
        [0.224, -0.436],
      ],
      36
    ),
    skirt: buildSkirt(),
    jacket: buildJacket(),
    // The same clothes cut for someone well built, with the chest showing through them. The arm is
    // fuller, most of all in the upper arm, and one smooth line from the shoulder to the wrist.
    strong: {
      jumper: recut(sculpt(JUMPER, { bumps: CHEST }).geometry),
      hem: recut(sculpt(HEM).geometry),
      jacket: buildJacket(true),
      sleeve: turned([
        [0.214, -0.68],
        [0.232, -0.52],
        [0.252, -0.34],
        [0.258, -0.2],
        [0.25, -0.06],
        [0.228, 0.045],
        [0.178, 0.115],
        [0.095, 0.155],
        [0, 0.166],
      ]),
      foreSleeve: turned([
        [0.154, -0.47],
        [0.18, -0.4],
        [0.203, -0.22],
        [0.214, -0.05],
        [0.2, 0.075],
        [0.13, 0.15],
        [0, 0.172],
      ]),
    },
    // One leg of a pair of oversized jeans: wide all the way down, and so long that the cloth
    // gathers in folds above the hem and sits on the shoe.
    baggyLeg: turned(
      [
        [0.3, -1.05],
        [0.395, -1.06],
        [0.425, -1.01],
        [0.404, -0.94],
        [0.43, -0.86],
        [0.408, -0.78],
        [0.42, -0.67],
        [0.412, -0.45],
        [0.392, -0.2],
        [0.36, 0.02],
      ],
      48
    ),
    hat: buildHat(),
    // A straw hat, from the edge of its wide brim up over its round crown, and the ribbon round
    // the foot of the crown. Its brim is at y = 0.
    strawHat: {
      hat: turned(
        [
          [1.5, -0.035],
          [1.53, -0.01],
          [1.5, 0.02],
          [1.2, 0.045],
          [0.92, 0.06],
          [0.86, 0.1],
          [0.845, 0.22],
          [0.82, 0.4],
          [0.72, 0.57],
          [0.52, 0.69],
          [0.26, 0.745],
          [0, 0.76],
        ],
        64
      ),
      band: turned(
        [
          [0.9, 0.075],
          [0.878, 0.1],
          [0.868, 0.2],
          [0.858, 0.3],
          [0.835, 0.315],
        ],
        64
      ),
    },
    // A scarf's tail, hanging from its knot.
    scarfTail: turned(
      [
        [0, -0.78],
        [0.1, -0.775],
        [0.125, -0.74],
        [0.125, -0.3],
        [0.115, -0.04],
        [0.07, 0.02],
        [0, 0.03],
      ],
      28
    ),
  };
}

export type Kit = ReturnType<typeof buildKit>;

// One person's hair, and their head with the scalp painted to match.
export type Hair = {
  mass: THREE.BufferGeometry | null;
  locks: THREE.BufferGeometry | null;
  head: THREE.BufferGeometry;
  // How high the hair stands above the middle of the head.
  crown: number;
  // Whether it comes down over the ears.
  overEars: boolean;
};

export function buildHair(kit: Kit, spec: HairSpec, skin: string, deep: string): Hair {
  if (spec.style === "bare") {
    return {
      mass: null,
      locks: null,
      head: paintScalp(kit.head.clone(), () => -1, skin, deep),
      crown: 1.1,
      overEars: false,
    };
  }
  if (spec.style === "smooth") {
    const hair = buildSmooth(spec);
    return {
      mass: null,
      locks: hair.locks,
      head: paintScalp(kit.head.clone(), hair.reachAt, skin, deep),
      crown: 1.1 + hair.top,
      overEars: spec.overEars ?? false,
    };
  }
  const hair = buildCurls(spec);
  return {
    mass: hair.mass,
    locks: hair.locks,
    head: paintScalp(kit.head.clone(), hair.reachAt, skin, deep),
    crown: 1.1 + hair.top,
    overEars: spec.overEars ?? false,
  };
}

// The height of the hips, where the legs swing from.
export const HIP = -2.75;

// The portfolio figure's curls.
export const VIPIN_CURLS: Curls = {
  style: "curls",
  seed: 47,
  reach: [
    [0, 1.15],
    [0.5, 1.18],
    [0.9, 1.4],
    [1.25, 1.53],
    [1.57, 1.47],
    [2, 1.58],
    [2.5, 1.83],
    [Math.PI, 1.83],
  ],
  edge: [
    [0, 0.24],
    [0.6, 0.26],
    [1, 0.3],
    [1.57, 0.32],
    [Math.PI, 0.3],
  ],
  top: 0.48,
  wide: 0.178,
};

// Arnana's hair, from her photos: very long, parted in the middle with no fringe, smooth over the
// head and breaking into loose waves and curls lower down, where it is at its fullest.
export const ARNANA_HAIR: Smooth = {
  style: "smooth",
  reach: [
    [0, 1],
    [0.3, 1.08],
    [0.55, 1.34],
    [0.8, 1.52],
    [1.05, 1.56],
    [Math.PI, 1.56],
  ],
  hang: [
    [0, 0],
    [0.5, 0],
    [0.8, 0.55],
    [1.05, 1.32],
    [1.7, 1.45],
    [2.3, 1.9],
    [Math.PI, 2],
  ],
  top: 0.2,
  edge: 0.15,
  part: 0.06,
  strands: 20,
  grain: 0.024,
  wave: { sway: 1.9, rate: 3.6, body: 0.06, ragged: 0.16, curl: 1.3 },
  ends: -0.14,
  overEars: true,
};

// NPC's hair, from his photos: a thick mop of loose, tousled curls, parted in the middle so the
// forehead shows, standing well off the head and coming down over the ears.
export const NPC_HAIR: Curls = {
  style: "curls",
  seed: 23,
  reach: [
    [0, 0.9],
    [0.35, 0.98],
    [0.6, 1.2],
    [0.8, 1.4],
    [1.05, 1.5],
    [Math.PI, 1.5],
  ],
  hang: [
    [0, 0],
    [0.8, 0],
    [1.05, 0.2],
    [1.3, 0.32],
    [1.57, 0.36],
    [Math.PI, 0.38],
  ],
  edge: [
    [0, 0.22],
    [0.6, 0.26],
    [1, 0.31],
    [1.57, 0.33],
    [Math.PI, 0.3],
  ],
  top: 0.44,
  wide: 0.172,
  loose: { turn: [1.7, 1.5], bend: 2.2, long: 0.72 },
  part: 0.9,
  overEars: true,
};
