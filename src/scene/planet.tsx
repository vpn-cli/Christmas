import { useMemo } from "react";
import * as THREE from "three";
import { Clay } from "../figure/kit";
import { INDIA, JAPAN, clearSea, layCountries, outward, placeOf, type Place } from "./atlas";
import { College, Flag, Fuji } from "./college";
import { Gift, Snowman, Tree } from "./props";

// A small Earth in winter: snowy land, cold seas, and Christmas things standing on it. India and
// Japan are on it as they really are, with the friends' college standing where it stands in India.
// It turns about the line through its sides, so the ground runs under the friends' feet.
export const RADIUS = 3.6;

// Where the three run: how far apart they stand.
export const APART = 1.28;

const DEG = Math.PI / 180;

type Feature = Place & {
  kind: "tree" | "fir" | "snowman" | "gifts" | "cane";
  size?: number;
  turn?: number;
};

// Everything stands to the sides, so that nothing crosses the friends' path. India has a stretch
// of the right side to itself, and Japan a stretch of the left.
const FEATURES: Feature[] = [
  { kind: "tree", round: 28, aside: -46, size: 0.5 },
  { kind: "fir", round: 66, aside: -60, size: 0.9 },
  { kind: "fir", round: 100, aside: 62, size: 0.9 },
  { kind: "gifts", round: 104, aside: -45 },
  { kind: "snowman", round: 120, aside: 45, size: 0.8, turn: -0.5 },
  { kind: "fir", round: 124, aside: -64, size: 1.1 },
  { kind: "cane", round: 148, aside: 43 },
  { kind: "fir", round: 160, aside: -60, size: 1 },
  { kind: "tree", round: 176, aside: 47, size: 0.48 },
  { kind: "gifts", round: 208, aside: 44 },
  { kind: "fir", round: 238, aside: 60, size: 1.15 },
  { kind: "snowman", round: 270, aside: -46, size: 0.72, turn: 0.5 },
  { kind: "gifts", round: 272, aside: 56 },
  { kind: "cane", round: 298, aside: -43 },
  { kind: "tree", round: 302, aside: 46, size: 0.5 },
  { kind: "fir", round: 328, aside: 63, size: 0.95 },
  { kind: "fir", round: 338, aside: -62, size: 0.95 },
];

// Kharagpur, in the east of India, where the college is; and in Japan, Mount Fuji, and the west of
// Honshu for the flag.
const KHARAGPUR = placeOf(INDIA, [87.3, 22.35]);
const FUJI = placeOf(JAPAN, [138.73, 35.36]);
const HONSHU = placeOf(JAPAN, [133.3, 34.95]);

// Smooth noise in space: a lattice of random values, blended between its points.
function lattice(x: number, y: number, z: number) {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
}
function noise(x: number, y: number, z: number) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fy = y - iy;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const uz = fz * fz * (3 - 2 * fz);
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  return mix(
    mix(
      mix(lattice(ix, iy, iz), lattice(ix + 1, iy, iz), ux),
      mix(lattice(ix, iy + 1, iz), lattice(ix + 1, iy + 1, iz), ux),
      uy
    ),
    mix(
      mix(lattice(ix, iy, iz + 1), lattice(ix + 1, iy, iz + 1), ux),
      mix(lattice(ix, iy + 1, iz + 1), lattice(ix + 1, iy + 1, iz + 1), ux),
      uy
    ),
    uz
  );
}
const rough = (x: number, y: number, z: number) =>
  noise(x, y, z) * 0.55 + noise(x * 2.1, y * 2.1, z * 2.1) * 0.3 + noise(x * 4.3, y * 4.3, z * 4.3) * 0.15;
