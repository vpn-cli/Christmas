import { useContext, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { RunContext, type Joints } from "../figure/kit";
import { FLOOR, FOREARM, SHOULDER, SIZE, UPPER_ARM, WRIST } from "../figure/measures";

// Someone who holds a hand: their joints, where they stand and how they lean there, and how broad
// they are built.
export type Holder = { joints: Joints; position: [number, number, number]; lean: number; broad: number };

// How far the arms are let straighten, as a share of their length, so that the elbows stay soft.
const REACH = 0.965;
// How far the held hands hang to the front, and how far they swing each way with the run, in radians.
const FORWARD = 0.1;
const SWING = 0.16;
// Which way an elbow points: down, and a little to the back.
const ELBOW = new THREE.Vector3(0, -1, -0.35).normalize();

const DOWN = new THREE.Vector3(0, -1, 0);
const BODY = new THREE.Matrix4().makeTranslation(0, -FLOOR * SIZE, 0).scale(new THREE.Vector3(SIZE, SIZE, SIZE));

// The shoulder of one arm, in its body. `side` is 1 for the left arm and -1 for the right.
const shoulderOf = ({ broad }: Holder, side: number) => new THREE.Vector3(side * SHOULDER.x * broad, SHOULDER.y, 0);

function stand({ position, lean }: Holder) {
  const turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), lean);
  return { turn, place: new THREE.Matrix4().compose(new THREE.Vector3(...position), turn, new THREE.Vector3(1, 1, 1)) };
}

// How the two hold hands when they stand still: with their arms not quite straight, and the hold in the
// middle, hanging from both. It is kept as each of the two has it, so that it can go where they go.
function settle(left: Holder, right: Holder) {
  const holders = [left, right].map((holder, index) => {
    const { turn, place } = stand(holder);
    const body = place.clone().multiply(BODY);
    const shoulder = shoulderOf(holder, index ? -1 : 1);
    return { holder, turn, place, body, shoulder, at: shoulder.clone().applyMatrix4(body) };
  });
  const [a, b] = holders;
  const along = b.at.clone().sub(a.at);
  const run = along.length() / 2 - WRIST.x * SIZE;
  along.normalize();
  const reach = (UPPER_ARM + FOREARM) * SIZE * REACH;
  const drop = Math.sqrt(Math.max(0, reach * reach - run * run)) + WRIST.y * SIZE;
  const middle = a.at.clone().add(b.at).multiplyScalar(0.5);
  const hold = new THREE.Vector3(middle.x + along.y * drop, middle.y - along.x * drop, middle.z);
  const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), along);
  return holders.map((one) => ({
    ...one,
    hold: hold.clone().applyMatrix4(one.body.clone().invert()),
    held: one.turn.clone().invert().multiply(turn),
    now: { body: new THREE.Matrix4(), turn: new THREE.Quaternion() },
  }));
}

const at = [new THREE.Vector3(), new THREE.Vector3()];
const tops = [new THREE.Vector3(), new THREE.Vector3()];
const turns = [new THREE.Quaternion(), new THREE.Quaternion()];
const middle = new THREE.Vector3();
const hold = new THREE.Vector3();
const holdTurn = new THREE.Quaternion();
const along = new THREE.Vector3();
const swing = new THREE.Quaternion();
const wrist = new THREE.Vector3();
const way = new THREE.Vector3();
const bent = new THREE.Vector3();
const upper = new THREE.Vector3();
const fore = new THREE.Vector3();
const back = new THREE.Matrix4();
const upperTurn = new THREE.Quaternion();
const foreTurn = new THREE.Quaternion();

// Two neighbours hand in hand, the one on the left as they are seen first. Where their hands are comes
// from both of them, as they run and as they jump, and each arm is bent so that its wrist is just
// there. This comes after the figures, so that they have moved when it looks at them.
export function Hold({ left, right }: { left: Holder; right: Holder }) {
  const run = useContext(RunContext);
  const pair = useMemo(() => settle(left, right), [left, right]);

  useFrame(() => {
    if (pair.some(({ holder }) => !holder.joints.root?.visible)) return;

    let size = 0;
    pair.forEach(({ holder, place, turn, shoulder, held, now, hold: mine }, index) => {
      const root = holder.joints.root!;
      root.updateMatrix();
      now.body.multiplyMatrices(place, root.matrix).multiply(BODY);
      now.turn.copy(turn).multiply(root.quaternion);
      at[index].copy(mine).applyMatrix4(now.body);
      tops[index].copy(shoulder).applyMatrix4(now.body);
      turns[index].copy(now.turn).multiply(held);
      size += (root.scale.y * SIZE) / 2;
    });

    // It swings about the line through the two shoulders.
    middle.addVectors(tops[0], tops[1]).multiplyScalar(0.5);
    along.subVectors(tops[1], tops[0]).normalize();
    const { phase, go } = run.current;
    swing.setFromAxisAngle(along, -FORWARD - Math.sin(phase) * SWING * go);
    hold.addVectors(at[0], at[1]).multiplyScalar(0.5).sub(middle).applyQuaternion(swing).add(middle);
    holdTurn.slerpQuaternions(turns[0], turns[1], 0.5).premultiply(swing);

    pair.forEach(({ holder: { joints }, shoulder, now }, index) => {
      // The one on the left holds with the left arm, and the other with the right.
      const side = index ? -1 : 1;
      const arm = index ? 0 : 1;
      wrist.set(-side * WRIST.x, WRIST.y, 0).multiplyScalar(size).applyQuaternion(holdTurn).add(hold);
      // From here on, everything is as the body has it.
      way.copy(wrist).applyMatrix4(back.copy(now.body).invert()).sub(shoulder);
      const far = THREE.MathUtils.clamp(way.length(), Math.abs(UPPER_ARM - FOREARM) + 0.01, UPPER_ARM + FOREARM - 0.001);
      way.normalize();
      const cos = (UPPER_ARM * UPPER_ARM + far * far - FOREARM * FOREARM) / (2 * UPPER_ARM * far);
      bent.copy(ELBOW).addScaledVector(way, -ELBOW.dot(way)).normalize();
      upper.copy(way).multiplyScalar(cos).addScaledVector(bent, Math.sqrt(Math.max(0, 1 - cos * cos)));
      fore.copy(way).multiplyScalar(far).addScaledVector(upper, -UPPER_ARM).normalize();

      upperTurn.setFromUnitVectors(DOWN, upper);
      foreTurn.setFromUnitVectors(DOWN, fore);
      joints.shoulders[arm]?.quaternion.copy(upperTurn);
      joints.elbows[arm]?.quaternion.copy(upperTurn.invert()).multiply(foreTurn);
      // The hand is turned as the hold is, whichever way its arm comes to it.
      joints.wrists[arm]?.quaternion.copy(foreTurn.invert()).multiply(now.turn.invert()).multiply(holdTurn);
    });
  });
  return null;
}
