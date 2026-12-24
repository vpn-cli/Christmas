import { ARNANA_HAIR, NPC_HAIR, VIPIN_CURLS, type HairSpec } from "./model";
import type { Knit, Motif } from "./cloth";

// What makes each figure that person: colouring, hair, and what they are wearing for Christmas.
export type Look = {
  skin: string;
  // The hollow of the ear, and the warm tint the skin catches at its edges.
  skinDeep: string;
  skinSheen: string;
  blush: number;
  hair: { spec: HairSpec; color: string; deep: string };
  brow: string;
  lashes?: boolean;
  // The mouth: a wide open smile unless it is a soft one, with the lips together.
  smile?: "open" | "soft";
  moustache?: boolean;
  // A short beard: thick on the chin, thin along the jaw and beside the mouth.
  beard?: boolean;
  // Glasses: a soft rectangle, a round frame, or a thin round wire one.
  glasses?: { color: string; style: "soft" | "round" | "wire" };
  // Someone well built: broad shoulders, a full chest and arms with muscle on them.
  strong?: boolean;
  // What is worn on top: a Christmas jumper, or with the `plain` motif a T-shirt. A short one ends
  // at the waist, so a skirt sits under it there.
  jumper: Knit & { motif: Motif; trim: string; short?: boolean };
  // A jacket, worn open over the jumper, with its zip and studs in metal: smooth leather, or soft
  // suede. `fleece` is the colour of a woolly collar and lapels.
  jacket?: { kind: "leather" | "suede"; color: string; metal: string; fleece?: string };
  // Shorts, trousers (baggy ones are wide and long), or a skirt, which has a band of another colour
  // near its hem and may be worn with stockings to above the knee, banded at the top.
  bottoms: {
    kind: "shorts" | "trousers" | "skirt";
    color: string;
    baggy?: boolean;
    stripe?: string;
    stockings?: { color: string; band: string };
  };
  shoes: { upper: string; sole: string; laces: string };
  // The side each is worn to: 1 is the figure's left, on the right as you look at it.
  hat?: { cap: string; fur: string; side: 1 | -1 };
  // A round straw hat with a wide brim and a ribbon round its crown, worn on top of the hair.
  strawHat?: { straw: string; band: string };
  scarf?: { a: string; b: string; side: 1 | -1 };
  // Earmuffs. With `ears`, they have a rabbit's ears, lined in that colour.
  muffs?: { fur: string; band: string; ears?: string };
  // A clip in the hair at the front, to one side: a picture file, shown as it is.
  clip?: { image: string; side: 1 | -1 };
};

const TRAINERS = { upper: "#f6f4ef", sole: "#e6e1d8", laces: "#d9d5cd" };

export const VIPIN: Look = {
  skin: "#e7b08b",
  skinDeep: "#d2906c",
  skinSheen: "#ff9c78",
  blush: 0.4,
  hair: { spec: VIPIN_CURLS, color: "#1d1819", deep: "#151112" },
  brow: "#1a1718",
  glasses: { color: "#17161a", style: "soft" },
  // Well built, in a black leather jacket open over a plain white T-shirt, with oversized jeans in
  // a faded blue wash and white trainers.
  strong: true,
  jumper: { motif: "plain", base: "#f7f3ea", band: "#f7f3ea", figure: "#f7f3ea", line: "#f7f3ea", trim: "#f7f3ea" },
  jacket: { kind: "leather", color: "#2b2625", metal: "#d5d8dc" },
  bottoms: { kind: "trousers", color: "#7997c1", baggy: true },
  shoes: TRAINERS,
  hat: { cap: "#cf3a34", fur: "#fffaf2", side: -1 },
};
