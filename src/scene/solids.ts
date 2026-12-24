import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// The plain solids the colleges are put together from. Those of one colour are joined into one.
export type Solid = THREE.BufferGeometry;

// A block: how wide, tall and deep it is, and where the middle of its base is.
export function block(wide: number, tall: number, deep: number, x: number, y: number, z: number): Solid {
  return new THREE.BoxGeometry(wide, tall, deep).translate(x, y + tall / 2, z);
}
// A block that stands on the ground. The planet is round, so the ground falls away from under a
// building: what stands on it goes on down this far, and reaches it everywhere.
export const UNDER = 0.44;
export function standing(wide: number, tall: number, deep: number, x: number, z: number): Solid {
  return block(wide, tall + UNDER, deep, x, -UNDER, z);
}
// A ball, squashed to a size.
export function ball(wide: number, tall: number, deep: number, x: number, y: number, z: number): Solid {
  return new THREE.SphereGeometry(0.5, 16, 12).scale(wide, tall, deep).translate(x, y, z);
}

export const joined = (solids: Solid[]) =>
  mergeGeometries(solids.map((solid) => (solid.index ? solid.toNonIndexed() : solid)));
