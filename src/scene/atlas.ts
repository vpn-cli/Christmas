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

// India, by its own official outline. It lies to the right of the friends' path, which crosses its
// west, large enough that Kharagpur in its east is clear of them.
export const INDIA: Country = {
  at: { round: 36, aside: 38 },
  middle: [82.75, 22.6],
  scale: 2,
  reach: 30,
  clear: 34,
  grass: [[87.3, 22.1, 13, 6.5]],
  coasts: [
    [
      // From Sir Creek, north along the western border
      [68.2, 23.6], [68.8, 24.3], [70.0, 24.2], [71.0, 24.6], [70.7, 25.7], [70.1, 26.5], [69.5, 27.0],
      [70.4, 28.0], [71.9, 27.95], [72.4, 28.5], [72.9, 29.0], [73.4, 29.95], [73.9, 30.2], [74.5, 31.0],
      [74.6, 31.9], [75.3, 32.3], [74.7, 32.8], [74.0, 33.1], [73.6, 33.6], [73.5, 34.4], [73.9, 35.0],
      [73.2, 35.7], [72.6, 36.3], [73.2, 36.9], [74.5, 37.05], [75.4, 36.95],
      // East along the north, and down the Himalaya
      [76.0, 36.3], [76.8, 35.7], [77.8, 35.5], [78.6, 35.9], [79.6, 35.85], [80.3, 35.4], [80.2, 34.6],
      [79.55, 34.4], [79.0, 33.75], [79.45, 32.7], [78.9, 32.3], [78.75, 31.8], [79.0, 31.1], [79.9, 30.9],
      [80.3, 30.5], [81.03, 30.23], [80.1, 29.0], [80.5, 28.6], [81.2, 28.35], [81.9, 27.9], [82.7, 27.5],
      [83.3, 27.35], [84.0, 27.45], [84.65, 27.1], [85.2, 26.75], [85.9, 26.6], [86.7, 26.45], [87.3, 26.4],
      [88.0, 26.4], [88.15, 26.75], [88.05, 27.2], [88.1, 27.9], [88.6, 28.1], [88.85, 27.9], [88.9, 27.3],
      [88.8, 26.9], [89.4, 26.75], [89.9, 26.7], [91.0, 26.8], [92.1, 26.85], [92.1, 27.3], [91.65, 27.8],
      // The north-east
      [92.5, 27.85], [93.3, 28.4], [94.2, 28.9], [94.9, 29.25], [95.6, 29.2], [96.2, 29.4], [96.6, 28.8],
      [97.35, 28.25], [97.0, 27.75], [97.15, 27.1], [96.2, 27.35], [95.4, 26.7], [95.1, 26.1], [94.7, 25.5],
      [94.6, 25.1], [94.75, 24.7], [94.3, 24.1], [94.15, 23.85], [93.35, 24.05], [93.4, 23.4], [93.2, 22.6],
      [93.0, 22.1], [92.6, 21.95], [92.35, 22.5], [92.3, 23.2], [91.95, 23.05], [91.73, 22.98], [91.4, 23.1],
      [91.15, 23.6], [91.2, 24.1], [91.6, 24.2], [92.2, 24.4], [92.25, 24.9], [91.6, 25.15], [90.4, 25.15],
      [89.85, 25.3], [89.8, 25.75], [89.85, 26.0], [89.1, 26.15], [88.75, 26.3], [88.4, 26.6], [88.15, 26.2],
      [88.1, 25.8], [88.45, 25.6], [88.95, 25.3], [88.85, 25.15], [88.4, 24.95], [88.1, 24.75], [88.15, 24.5],
      [88.7, 24.3], [88.75, 23.6], [88.6, 23.2], [88.95, 22.95], [89.0, 22.3], [89.05, 21.65],
      // Down the east coast to Kanyakumari
      [88.3, 21.55], [87.75, 21.65], [87.2, 21.5], [86.95, 21.2], [86.95, 20.75], [86.7, 20.3], [86.4, 19.95],
      [85.85, 19.8], [85.1, 19.35], [84.75, 19.1], [84.1, 18.3], [83.3, 17.7], [82.3, 16.95], [82.3, 16.5],
      [81.3, 16.3], [81.15, 15.95], [80.6, 15.85], [80.1, 15.4], [80.15, 14.4], [80.3, 13.2], [80.2, 12.5],
      [79.85, 11.9], [79.85, 10.3], [79.3, 10.25], [78.95, 9.3], [78.2, 8.8], [77.55, 8.08],
      // Up the west coast, round Saurashtra and Kutch
      [76.95, 8.4], [76.55, 8.9], [76.25, 9.95], [75.75, 11.3], [75.2, 12.1], [74.8, 12.9], [74.4, 14.3],
      [74.1, 14.85], [73.8, 15.5], [73.45, 16.3], [73.25, 17.0], [73.0, 18.2], [72.8, 19.0], [72.7, 19.9],
      [72.85, 20.5], [72.75, 21.15], [72.6, 21.7], [72.55, 22.25], [72.25, 22.1], [72.2, 21.7], [71.5, 20.9],
      [71.0, 20.72], [70.35, 20.9], [69.6, 21.6], [68.97, 22.25], [69.1, 22.5], [70.0, 22.6], [70.3, 22.95],
      [69.75, 22.85], [69.2, 22.85], [68.55, 23.4],
    ],
    // The Andaman and Nicobar Islands
    [[92.7, 13.55], [93.05, 13.3], [92.95, 12.0], [92.75, 11.55], [92.5, 12.3]],
    [[92.4, 10.85], [92.6, 10.75], [92.55, 10.5], [92.4, 10.55]],
    [[93.7, 7.25], [93.95, 7.1], [93.85, 6.8], [93.65, 6.95]],
  ],
  woods: [
    [75.6, 13.2, 2.6],
    [74.3, 16.8, 2],
    [80.5, 21.5, 3.4],
    [78.6, 31, 2.6],
    [94, 27.2, 3],
    [76.5, 34.2, 3],
  ],
};
