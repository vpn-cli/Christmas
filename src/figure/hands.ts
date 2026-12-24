import * as THREE from "three";
import { WRIST } from "./measures";
import { beside, egg, joined, limb, mould, pressedBy, within, type Field } from "./mould";
import { facets } from "./sculpt";

// The hands. A free one hangs from its wrist, half open. Two that hold each other lie palm to palm and
// across each other, as hands do when two walk side by side. The nearer one has its back to whoever
// looks: the fingers of the other come round between its thumb and its palm and lie on its back, and its
// own fingers go round the far edge of the other. Each is the hand of its own side, so the thumb of the
// nearer one is toward the body it belongs to, and the thumb of the farther one is away from its own.

const CREASE = new THREE.Color("#8f5140");

// How far a holding hand leans in from straight down, toward the one it holds.
const LEAN = THREE.MathUtils.degToRad(52);

// Index to little finger: how far across the hand it leaves it, toward the thumb, how thick it is, and
// how long.
const FINGERS = [
  [0.112, 0.041, 0.95],
  [0.038, 0.043, 1],
  [-0.036, 0.041, 0.96],
  [-0.106, 0.037, 0.86],
];

export function buildHands() {
  // Finer on a large screen than on a phone. The hold is cut finer than a free hand: its fingers lie close,
  // and a coarse cut would run them together.
  const cell = 1.6 / facets(107);
  const fine = 1.25 / facets(107);

  // A holding hand is shaped as it lies: along it from the wrist, across it, and out of its back. Then it
  // is put where the nearer hand is in a hold, which is on the left of it. The farther hand is made there
  // too, and turned about the middle of the hold to where it belongs.
  const sin = Math.sin(LEAN);
  const cos = Math.cos(LEAN);
  const placed =
    (field: Field): Field =>
    (x, y, z) => {
      const px = x + WRIST.x;
      const py = y - WRIST.y;
      return field(px * sin - py * cos, px * cos + py * sin, z);
    };
  const turned =
    (field: Field): Field =>
    (x, y, z) =>
      field(-x, y, -z);

  const palm = joined(
    0.07,
    limb([-0.09, 0, 0, 0.1], [0, 0, 0, 0.1], [0.1, 0, 0.035, 0.108]),
    egg([0.2, 0, 0.078], [0.182, 0.152, 0.08])
  );
  // The fingers lie over the palm of the other hand, and go round its edge to its back. `thumb` is the side
  // of the hand that the thumb is on: 1 for up, toward the wrist of the other hand, and -1 for down.
  const fingers = (thumb: number) =>
    FINGERS.map(([across, thick, long]) =>
      limb(
        [0.29, across * thumb, 0.07, thick],
        [0.29 + 0.07 * long, across * thumb, 0.04, thick],
        [0.29 + 0.135 * long, across * thumb, -0.075, thick * 0.97],
        [0.29 + 0.115 * long, across * thumb, -0.155, thick * 0.94],
        [0.29 + 0.05 * long, across * thumb, -0.19, thick * 0.9]
      )
    );

  // The nearer hand: its thumb is on the lower side, toward its own body. The fingers of the other hand
  // come round the edge there, and the thumb closes on the outside of them.
  const nearerFingers = fingers(-1);
  const nearerThumb = limb([0, -0.08, 0.03, 0.066], [0.04, -0.2, 0.065, 0.056], [0.115, -0.245, 0.1, 0.048]);
  // The farther hand: its thumb is on the upper side, and lies behind the heel of the nearer hand.
  const fartherFingers = fingers(1);
  const fartherThumb = limb([0.06, 0.11, 0.05, 0.06], [0.15, 0.17, 0.075, 0.052], [0.235, 0.16, 0.115, 0.046]);

  const hand = (fingers: Field[]) => placed(joined(0.03, palm, joined(0.016, ...fingers)));
  const grip = (...parts: Field[]) => turned(placed(beside(...parts)));
  // Where the fingers of the other lie on a hand, it gives, and its skin stands a little clear of them.
  // The thumb of the nearer hand closes on those fingers. There it is the thumb alone that gives, and it
  // lies right against them: if both gave, or it stood clear, the red behind would be seen between them.
  const closing = placed(nearerThumb);
  const nearer = joined(
    0.02,
    pressedBy(hand(nearerFingers), grip(...fartherFingers, fartherThumb), 0.012, 0.03),
    within(0.05, closing, pressedBy(closing, grip(...fartherFingers), 0.004, 0.008))
  );
  const farther = pressedBy(joined(0.03, hand(fartherFingers), placed(fartherThumb)), grip(...nearerFingers), 0.012, 0.03);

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
    nearer: mould(nearer, beside(nearer, turned(farther)), [[-0.37, -0.28, -0.25], [0.31, 0.34, 0.19]], fine, CREASE),
    farther: mould(farther, beside(farther, turned(nearer)), [[-0.37, -0.28, -0.25], [0.31, 0.34, 0.19]], fine, CREASE),
    open: mould(open, open, [[-0.24, -0.56, -0.14], [0.36, 0.18, 0.16]], cell, CREASE),
  };
}
