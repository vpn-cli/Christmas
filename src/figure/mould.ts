import * as THREE from "three";

// Shapes that flow into one another, as the parts of a hand do. Each is a field: for any point, how
// far that is outside the shape, or inside it where it is less than nothing. Fields are put together,
// and the skin where a field is nothing is then turned into triangles.
export type Field = (x: number, y: number, z: number) => number;
type Point = [x: number, y: number, z: number];

// A round limb through some points, as thick at each as it says there.
export function limb(...joints: [...Point, thick: number][]): Field {
  // Each stretch of it: where it starts, which way it goes, one over its length squared, and how thick it
  // is at its start and how much thicker at its end. A field is asked about a great many points, so this
  // is worked out once.
  const stretches = new Float64Array((joints.length - 1) * 9);
  for (let i = 1; i < joints.length; i++) {
    const [ax, ay, az, from] = joints[i - 1];
    const [bx, by, bz, to] = joints[i];
    const [dx, dy, dz] = [bx - ax, by - ay, bz - az];
    stretches.set([ax, ay, az, dx, dy, dz, 1 / (dx * dx + dy * dy + dz * dz), from, to - from], (i - 1) * 9);
  }
  return (x, y, z) => {
    let nearest = Infinity;
    for (let at = 0; at < stretches.length; at += 9) {
      const px = x - stretches[at];
      const py = y - stretches[at + 1];
      const pz = z - stretches[at + 2];
      const dx = stretches[at + 3];
      const dy = stretches[at + 4];
      const dz = stretches[at + 5];
      const along = (px * dx + py * dy + pz * dz) * stretches[at + 6];
      const t = along < 0 ? 0 : along > 1 ? 1 : along;
      const ex = px - dx * t;
      const ey = py - dy * t;
      const ez = pz - dz * t;
      const far = Math.sqrt(ex * ex + ey * ey + ez * ez) - stretches[at + 7] - stretches[at + 8] * t;
      if (far < nearest) nearest = far;
    }
    return nearest;
  };
}

// An egg: its middle, and how far it reaches each way.
export function egg([cx, cy, cz]: Point, [rx, ry, rz]: Point): Field {
  const least = Math.min(rx, ry, rz);
  return (x, y, z) => {
    const px = x - cx;
    const py = y - cy;
    const pz = z - cz;
    const k = Math.sqrt((px / rx) ** 2 + (py / ry) ** 2 + (pz / rz) ** 2);
    // Near its surface this is close to the true distance, which is all that is asked of it.
    const slope = Math.sqrt((px / (rx * rx)) ** 2 + (py / (ry * ry)) ** 2 + (pz / (rz * rz)) ** 2);
    return slope > 1e-6 ? (k * (k - 1)) / slope : -least;
  };
}

// Several shapes as one. The larger `soft` is, the more they run together where they meet.
export function joined(soft: number, ...fields: Field[]): Field {
  return (x, y, z) => {
    let sum = fields[0](x, y, z);
    for (let i = 1; i < fields.length; i++) {
      const next = fields[i](x, y, z);
      const apart = sum > next ? sum - next : next - sum;
      if (next < sum) sum = next;
      if (apart < soft) {
        const near = (soft - apart) / soft;
        sum -= near * near * soft * 0.25;
      }
    }
    return sum;
  };
}

// Several shapes side by side, each keeping its own edge.
export function beside(...fields: Field[]): Field {
  return (x, y, z) => {
    let nearest = fields[0](x, y, z);
    for (let i = 1; i < fields.length; i++) {
      const next = fields[i](x, y, z);
      if (next < nearest) nearest = next;
    }
    return nearest;
  };
}

// A shape with room pressed into it for another, and that much space between the two. The larger `soft`
// is, the rounder the edge that leaves.
export const pressedBy = (field: Field, other: Field, space: number, soft: number): Field => {
  const outside: Field = (x, y, z) => -field(x, y, z);
  const room: Field = (x, y, z) => other(x, y, z) - space;
  const both = joined(soft, outside, room);
  return (x, y, z) => -both(x, y, z);
};

// A shape that takes long to work out, worked out only within `reach` of a simpler one that it is cut
// from. Farther off than that the simpler one is near enough.
export const within =
  (reach: number, simple: Field, whole: Field): Field =>
  (x, y, z) => {
    const far = simple(x, y, z);
    return far > reach ? far : whole(x, y, z);
  };

const STEP = 0.004;
// Which way is straight out from the skin.
function outward(field: Field, x: number, y: number, z: number): Point {
  const gx = field(x + STEP, y, z) - field(x - STEP, y, z);
  const gy = field(x, y + STEP, z) - field(x, y - STEP, z);
  const gz = field(x, y, z + STEP) - field(x, y, z - STEP);
  const length = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1;
  return [gx / length, gy / length, gz / length];
}

// The skin of a shape, cut as finely as `cell`. `near` is everything around it, itself too: where that
// closes in, as between two fingers, the skin is given the color of the crease.
export function mould(field: Field, near: Field, [min, max]: [min: Point, max: Point], cell: number, crease: THREE.Color) {
  const count = [0, 1, 2].map((axis) => Math.ceil((max[axis] - min[axis]) / cell) + 1);
  const [nx, ny, nz] = count;
  const values = new Float32Array(nx * ny * nz);
  for (let k = 0, at = 0; k < nz; k++) {
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++, at++) values[at] = field(min[0] + i * cell, min[1] + j * cell, min[2] + k * cell);
    }
  }

  // Every cell that the skin passes through has one point, in the middle of where it crosses the
  // cell's edges.
  const strides = [1, nx, nx * ny];
  const points = new Int32Array(values.length).fill(-1);
  const positions: number[] = [];
  const sum = [0, 0, 0];
  for (let k = 0; k < nz - 1; k++) {
    for (let j = 0; j < ny - 1; j++) {
      for (let i = 0; i < nx - 1; i++) {
        const at = i + j * nx + k * nx * ny;
        let crossed = 0;
        sum[0] = sum[1] = sum[2] = 0;
        for (let axis = 0; axis < 3; axis++) {
          const u = (axis + 1) % 3;
          const w = (axis + 2) % 3;
          for (let side = 0; side < 4; side++) {
            const from = at + (side & 1 ? strides[u] : 0) + (side & 2 ? strides[w] : 0);
            const a = values[from];
            const b = values[from + strides[axis]];
            if (a < 0 === b < 0) continue;
            sum[axis] += a / (a - b);
            sum[u] += side & 1 ? 1 : 0;
            sum[w] += side & 2 ? 1 : 0;
            crossed++;
          }
        }
        if (!crossed) continue;
        points[at] = positions.length / 3;
        positions.push(
          min[0] + (i + sum[0] / crossed) * cell,
          min[1] + (j + sum[1] / crossed) * cell,
          min[2] + (k + sum[2] / crossed) * cell
        );
      }
    }
  }

  // Where the skin crosses an edge of the grid, the points of the four cells around that edge are the
  // corners of a square.
  const indices: number[] = [];
  for (let k = 1; k < nz - 1; k++) {
    for (let j = 1; j < ny - 1; j++) {
      for (let i = 1; i < nx - 1; i++) {
        const at = i + j * nx + k * nx * ny;
        for (let axis = 0; axis < 3; axis++) {
          const inside = values[at] < 0;
          if (inside === values[at + strides[axis]] < 0) continue;
          const u = strides[(axis + 1) % 3];
          const w = strides[(axis + 2) % 3];
          const [a, b, c, d] = [points[at], points[at - u], points[at - u - w], points[at - w]];
          if (inside) indices.push(a, b, c, a, c, d);
          else indices.push(a, c, b, a, d, c);
        }
      }
    }
  }

  const normals: number[] = [];
  const colors: number[] = [];
  const open = new THREE.Color(1, 1, 1);
  const color = new THREE.Color();
  for (let i = 0; i < positions.length; i += 3) {
    let [x, y, z] = [positions[i], positions[i + 1], positions[i + 2]];
    let [a, b, c] = outward(field, x, y, z);
    // The middle of a cell is only near the skin, so the point is moved the rest of the way.
    const off = field(x, y, z);
    x -= a * off;
    y -= b * off;
    z -= c * off;
    positions[i] = x;
    positions[i + 1] = y;
    positions[i + 2] = z;
    // It has not moved far, so which way is out is nearly the same there. Where the skin is sharply
    // bent, as in a crease, it is looked at again.
    if (Math.abs(off) > cell * 0.2) [a, b, c] = outward(field, x, y, z);
    normals.push(a, b, c);
    // How closed in it is here: going out from the skin, how soon something else is met.
    let closed = 0;
    for (const [out, weight] of CLOSENESS) {
      closed += weight * Math.max(0, 1 - near(x + a * out, y + b * out, z + c * out) / out);
    }
    color.copy(open).lerp(crease, Math.min(1, closed));
    colors.push(color.r, color.g, color.b);
  }

  // A crease runs across the grid as it likes, so its color is evened out between neighbours: a soft line,
  // and not a row of dark and light points.
  const skin = positions.length / 3;
  const shade = Float32Array.from(colors);
  const total = new Float32Array(skin * 3);
  const among = new Uint16Array(skin);
  for (let pass = 0; pass < 2; pass++) {
    total.fill(0);
    among.fill(0);
    for (let i = 0; i < indices.length; i += 3) {
      for (let corner = 0; corner < 3; corner++) {
        const a = indices[i + corner];
        const b = indices[i + ((corner + 1) % 3)];
        for (let channel = 0; channel < 3; channel++) {
          total[a * 3 + channel] += shade[b * 3 + channel];
          total[b * 3 + channel] += shade[a * 3 + channel];
        }
        among[a]++;
        among[b]++;
      }
    }
    for (let i = 0; i < skin; i++) {
      if (!among[i]) continue;
      for (let channel = 0; channel < 3; channel++) {
        shade[i * 3 + channel] = (shade[i * 3 + channel] + total[i * 3 + channel] / among[i]) / 2;
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(shade, 3));
  geometry.setIndex(indices);
  return geometry;
}

const CLOSENESS: [out: number, weight: number][] = [
  [0.018, 0.55],
  [0.04, 0.4],
  [0.08, 0.25],
];
