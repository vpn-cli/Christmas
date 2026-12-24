import * as THREE from "three";

// Small sculpting helpers for the hero's characters: a body described by its cross-sections,
// and tapered strands for hair, brows and frames.

// How finely shapes are cut, as a share of what they are drawn with. Whoever builds them sets it to
// suit the screen: on a phone a figure is a few hundred points tall, and fewer facets do.
let fineness = 1;
export function setFineness(share: number) {
  fineness = share;
}
export const facets = (count: number, least = 6) => Math.max(least, Math.round(count * fineness));

// One cross-section: height, half width, depth in front, depth behind, and how square it is (2 = round).
export type Section = [y: number, width: number, front: number, back: number, square: number];

// Smooth interpolation through the sections (cubic Hermite on uneven steps).
function sample(sections: Section[], y: number): [number, number, number, number] {
  const last = sections.length - 1;
  let i = 0;
  while (i < last - 1 && y < sections[i + 1][0]) i++;
  const a = sections[i];
  const b = sections[i + 1];
  const span = b[0] - a[0];
  const t = Math.min(1, Math.max(0, (y - a[0]) / span));
  const before = sections[Math.max(0, i - 1)];
  const after = sections[Math.min(last, i + 2)];
  const value = (k: 1 | 2 | 3 | 4) => {
    const slopeA = (b[k] - before[k]) / (b[0] - before[0]);
    const slopeB = (after[k] - a[k]) / (after[0] - a[0]);
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      (2 * t3 - 3 * t2 + 1) * a[k] +
      (t3 - 2 * t2 + t) * span * slopeA +
      (-2 * t3 + 3 * t2) * b[k] +
      (t3 - t2) * span * slopeB
    );
  };
  return [value(1), value(2), value(3), value(4)];
}

// A swelling on the front of a body: where it is, how far across, and how far it stands out.
export type Bump = { x: number; y: number; size: number; push: number };

// Sections run from top to bottom. Bumps push the surface forward around a point.
export function sculpt(sections: Section[], { closed = false, bumps = [] as Bump[] } = {}) {
  const top = sections[0][0];
  const bottom = sections[sections.length - 1][0];
  const rows = facets(96);
  const columns = facets(96);

  // With closed ends, the widths are multiplied by a rounded cap so the surface meets in a point.
  const cap = (y: number) => {
    if (!closed) return 1;
    const s = Math.abs(((y - bottom) / (top - bottom)) * 2 - 1);
    return Math.pow(Math.max(0, 1 - Math.pow(s, 3)), 1 / 3);
  };

  const pushAt = (x: number, y: number) =>
    bumps.reduce(
      (sum, bump) =>
        sum + bump.push * Math.exp(-((x - bump.x) ** 2 + (y - bump.y) ** 2) / (bump.size * bump.size)),
      0
    );

  const frontAt = (x: number, y: number) => {
    const [width, front, , square] = sample(sections, y);
    const ratio = Math.min(1, Math.abs(x) / (width * cap(y)));
    return front * cap(y) * Math.pow(1 - Math.pow(ratio, square), 1 / square) + pushAt(x, y);
  };

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let row = 0; row <= rows; row++) {
    const v = row / rows;
    const y = closed
      ? (top + bottom) / 2 + ((top - bottom) / 2) * Math.cos(v * Math.PI)
      : top + (bottom - top) * v;
    const [width, front, back, square] = sample(sections, y);
    const round = cap(y);
    for (let column = 0; column <= columns; column++) {
      // Start at the back, so the seam is never seen.
      const angle = -Math.PI / 2 + (column / columns) * Math.PI * 2;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const x = width * round * Math.sign(cos) * Math.pow(Math.abs(cos), 2 / square);
      let z = (sin > 0 ? front : back) * round * Math.sign(sin) * Math.pow(Math.abs(sin), 2 / square);
      if (sin > 0) z += pushAt(x, y);
      positions.push(x, y, z);
      uvs.push(column / columns, 1 - v);
      if (row < rows && column < columns) {
        const a = row * (columns + 1) + column;
        const b = a + columns + 1;
        indices.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return { geometry, frontAt };
}

// The same kind of body, left open down the front as a jacket is. `gap` is half the width of the
// opening at a height. Also returns the two front edges and the bottom edge, to trim them.
export function shell(sections: Section[], gap: (y: number) => number, bumps: Bump[] = []) {
  const top = sections[0][0];
  const bottom = sections[sections.length - 1][0];
  const rows = facets(64);
  const columns = facets(96);
  const positions: number[] = [];
  const indices: number[] = [];
  const edges: [THREE.Vector3[], THREE.Vector3[]] = [[], []];
  const rim: THREE.Vector3[] = [];
  const pushAt = (x: number, y: number) =>
    bumps.reduce(
      (sum, bump) =>
        sum + bump.push * Math.exp(-((x - bump.x) ** 2 + (y - bump.y) ** 2) / (bump.size * bump.size)),
      0
    );

  for (let row = 0; row <= rows; row++) {
    const y = top + (bottom - top) * (row / rows);
    const [width, front, back, square] = sample(sections, y);
    // How far round from straight ahead the edge of the opening lies.
    const open = Math.asin(Math.pow(Math.min(1, gap(y) / width), square / 2));
    for (let column = 0; column <= columns; column++) {
      const angle = Math.PI / 2 + open + (column / columns) * (Math.PI * 2 - open * 2);
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const point = new THREE.Vector3(
        width * Math.sign(cos) * Math.pow(Math.abs(cos), 2 / square),
        y,
        (sin > 0 ? front : back) * Math.sign(sin) * Math.pow(Math.abs(sin), 2 / square)
      );
      if (sin > 0) point.z += pushAt(point.x, y);
      positions.push(point.x, point.y, point.z);
      if (column === 0) edges[0].push(point);
      if (column === columns) edges[1].push(point);
      if (row === rows) rim.push(point);
      if (row < rows && column < columns) {
        const a = row * (columns + 1) + column;
        const b = a + columns + 1;
        indices.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }

  const frontAt = (x: number, y: number) => {
    const [width, front, , square] = sample(sections, y);
    const ratio = Math.min(1, Math.abs(x) / width);
    return front * Math.pow(1 - Math.pow(ratio, square), 1 / square) + pushAt(x, y);
  };

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return { geometry, edges, rim, frontAt };
}

// A tube whose thickness changes along its length, closed to a point at both ends.
export function strand(
  points: THREE.Vector3[],
  thickness: (t: number) => number,
  { steps: most = 28, sides: round = 12, loop = false } = {}
) {
  const steps = facets(most, Math.min(most, 16));
  const sides = facets(round, 8);
  const curve = new THREE.CatmullRomCurve3(points, loop);
  const frames = curve.computeFrenetFrames(steps, loop);
  const positions: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const centre = curve.getPointAt(t);
    const radius = thickness(t);
    for (let j = 0; j < sides; j++) {
      const angle = (j / sides) * Math.PI * 2;
      const offset = frames.normals[i]
        .clone()
        .multiplyScalar(Math.cos(angle) * radius)
        .addScaledVector(frames.binormals[i], Math.sin(angle) * radius);
      positions.push(centre.x + offset.x, centre.y + offset.y, centre.z + offset.z);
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

// A repeatable stand-in for Math.random, so the hair looks the same on every visit.
export function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}
