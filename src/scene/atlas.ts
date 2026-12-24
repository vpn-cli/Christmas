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

// A point on the real map: its longitude and latitude, in degrees.
type Spot = [number, number];

export type Country = {
  // Where its middle lies on the planet, and which point of the real map that is.
  at: Place;
  middle: Spot;
  // How many degrees of the planet one degree of the real map covers.
  scale: number;
  // How far its picture reaches from its middle to the north, south, east and west, and how far
  // round its middle the sea is kept clear of other land, both in degrees of the planet.
  reach: number;
  clear: number;
  // Its coasts and borders, each a closed line.
  coasts: Spot[][];
  // Woodland: where, and how many degrees of the real map across.
  woods: [number, number, number][];
  // Grass, where something stands: where, and how many degrees wide and tall.
  grass?: [number, number, number, number][];
};
