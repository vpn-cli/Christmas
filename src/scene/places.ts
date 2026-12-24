import { INDIA, JAPAN, placeOf, type Place } from "./atlas";

// A small Earth in winter: snowy land, cold seas, and Christmas things standing on it. India and
// Japan are on it as they really are, larger than anything else there, each with a college on it
// where that college is: IIT Kharagpur, and the Institute of Science Tokyo at Ōokayama.
// It turns about the line through its sides, so the ground runs under the friends' feet.
export const RADIUS = 3.6;

// Where the three run: how far apart they stand.
export const APART = 1.28;

export type Feature = Place & {
  kind: "tree" | "fir" | "snowman" | "gifts" | "cane";
  size?: number;
  turn?: number;
};

// The Christmas things stand to the sides, so that nothing crosses the friends' path, and in the two
// stretches between the countries: while India or Japan is in sight, only a fir far out on the other
// side stands with it.
export const FEATURES: Feature[] = [
  { kind: "fir", round: 66, aside: -60, size: 0.9 },
  { kind: "fir", round: 102, aside: 62, size: 0.9 },
  { kind: "gifts", round: 108, aside: -45 },
  { kind: "snowman", round: 122, aside: 45, size: 0.8, turn: -0.5 },
  { kind: "fir", round: 128, aside: -64, size: 1.1 },
  { kind: "cane", round: 142, aside: 43 },
  { kind: "tree", round: 160, aside: 47, size: 0.48 },
  { kind: "fir", round: 162, aside: -60, size: 1 },
  { kind: "fir", round: 238, aside: 60, size: 1.15 },
  { kind: "gifts", round: 270, aside: 56 },
  { kind: "snowman", round: 272, aside: -46, size: 0.72, turn: 0.5 },
  { kind: "cane", round: 298, aside: -43 },
  { kind: "tree", round: 302, aside: 46, size: 0.5 },
  { kind: "fir", round: 330, aside: 63, size: 0.95 },
  { kind: "fir", round: 338, aside: -62, size: 0.95 },
];

// The colleges, each where it is: Kharagpur in the east of India, and Ōokayama in the south of Tokyo.
export const KHARAGPUR = placeOf(INDIA, [87.3, 22.35]);
export const OOKAYAMA = placeOf(JAPAN, [139.68, 35.6]);
// A building is far larger here than the ground it stands on, so what is near Tokyo makes room for
// it: Mount Fuji looks over its west wing, and a shrine gate stands down the coast.
export const FUJI = placeOf(JAPAN, [136.4, 37.05]);
export const KANSAI = placeOf(JAPAN, [133.6, 34]);
