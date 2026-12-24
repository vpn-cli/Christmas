import * as THREE from "three";
import { WRIST } from "./measures";
import { egg, joined, limb, mould, pressedBy, type Field } from "./mould";
import { facets } from "./sculpt";

// The hands. A free one hangs from its wrist, half open. Two that hold each other are made as one piece
// of work, so that they fit: the nearer hand lays its fingers over the other, whose thumb closes over
// them, and each has the room it needs, so that neither runs into the other.

const CREASE = new THREE.Color("#8f5140");

const near =
  (...fields: Field[]): Field =>
  (x, y, z) =>
    Math.min(...fields.map((field) => field(x, y, z)));

export function buildHands() {
  // Finer on a large screen than on a phone.
  const cell = 1.6 / facets(107);

  // Index to little finger: how high it leaves the hand, how far across it reaches, and how thick it is.
  const laid = [
    [0.1, 0.125, 0.05],
    [0.012, 0.155, 0.051],
    [-0.074, 0.135, 0.048],
    [-0.15, 0.085, 0.042],
  ].map(([y, reach, thick]) =>
    limb([-0.12, y, 0.07, thick * 1.04], [0.01, y - 0.018, 0.155, thick], [reach, y - 0.05, 0.13, thick * 0.9])
  );
  const nearer = joined(
    0.03,
    limb([-WRIST.x - 0.05, WRIST.y + 0.03, 0, 0.1], [-WRIST.x, WRIST.y, 0, 0.1], [-0.15, 0.01, 0.005, 0.145]),
    joined(0.006, ...laid)
  );

  const thumb = limb([0.2, 0.12, 0.04, 0.068], [0.1, 0.165, 0.13, 0.058], [-0.025, 0.156, 0.18, 0.05]);
  const farther = joined(
    0.05,
    limb([WRIST.x + 0.05, WRIST.y + 0.03, 0, 0.1], [WRIST.x, WRIST.y, 0, 0.1], [0.15, 0, -0.005, 0.155], [0.03, 0.01, -0.05, 0.15], [0.03, -0.08, -0.03, 0.14]),
    thumb
  );

  const over = pressedBy(nearer, thumb, 0.012, 0.03);
  const under = pressedBy(farther, over, 0.012, 0.03);
  const hold = near(over, under);

  // Hanging, with the palm to the front: the fingers bend a little that way.
  const open = joined(
    0.03,
    joined(0.08, limb([0, 0.05, 0, 0.1], [0, -0.05, 0, 0.1]), egg([0, -0.14, 0], [0.172, 0.15, 0.092])),
    joined(
      0.006,
      ...[
        [-0.126, -0.39, 0.047, 0.041],
        [-0.045, -0.465, 0.05, 0.045],
        [0.041, -0.475, 0.05, 0.046],
        [0.122, -0.425, 0.049, 0.045],
      ].map(([x, tip, thick, end]) =>
        limb([x * 0.9, -0.19, 0, thick], [x * 1.12, tip * 0.8, 0.012, thick], [x * 1.22, tip, 0.05, end])
      )
    ),
    limb([0.09, -0.09, 0.02, 0.062], [0.2, -0.16, 0.05, 0.055], [0.262, -0.235, 0.075, 0.048])
  );

  return {
    nearer: mould(over, hold, [[-0.48, -0.26, -0.2], [0.24, 0.34, 0.26]], cell, CREASE),
    farther: mould(under, hold, [[-0.14, -0.28, -0.22], [0.48, 0.34, 0.28]], cell, CREASE),
    open: mould(open, open, [[-0.24, -0.56, -0.14], [0.36, 0.18, 0.16]], cell, CREASE),
  };
}
