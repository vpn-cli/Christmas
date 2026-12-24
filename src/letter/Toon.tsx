import type { Look } from "../figure/people";

// The three friends as a drawn sticker, in a few poses that are shown in turn: getting ready,
// then two jumps. Each is drawn from the same looks as the figures on the card.

const INK = "#3b1d17";
const LINE = 3;

type Point = [number, number];
type Face = "ready" | "joy" | "wow";

// How one of them stands in one drawing.
type Stance = {
  // How far off the ground they are, and how high their hips are above their feet.
  lift: number;
  hip: number;
  // How far the head tips, in degrees.
  tilt: number;
  face: Face;
  // Each leg's knee and foot, from the middle of the hips: the left as seen, then the right.
  legs: [[Point, Point], [Point, Point]];
  // Where each hand is in the picture, and which way its elbow hangs from the straight line.
  hands: [Point, Point];
  elbows: [Point, Point];
};

type Drawing = { stances: [Stance, Stance, Stance]; shadow: number; extras: "none" | "hearts" | "stars" };
