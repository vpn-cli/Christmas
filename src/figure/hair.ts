// Each person's hair, described in numbers. The shapes are made from these in model.ts; this file has
// no three.js in it, so the front of the card can know who is who without loading the whole scene.

// Tables that run around the head, from straight ahead (0) to the back (π).
export type Table = [facing: number, value: number][];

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
