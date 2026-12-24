import * as THREE from "three";

// The two real countries on the planet, India and Japan, drawn from their own outlines. Each is
// laid flat on the ground where it lies, north pointing the way the ground runs away from the
// friends, so it reads the right way up as it comes over the top toward them.

const DEG = Math.PI / 180;

// A place on the planet: how far round it is, and how far to one side of the friends' path
// (to the right as you look at it), both in degrees.
export type Place = { round: number; aside: number };

// The direction out from the planet's middle at a place, before it has turned.
export function outward({ round, aside }: Place) {
  const a = aside * DEG;
  const r = round * DEG;
  return new THREE.Vector3(Math.sin(a), Math.cos(a) * Math.cos(r), Math.cos(a) * Math.sin(r));
}
