import * as THREE from "three";

// The two real countries on the planet, India and Japan, drawn from their own outlines as stickers:
// green land with an inked coast, a white edge and a hard shadow, and its name beside it. Each is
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
  // How far its picture reaches from its middle to the north, south, east and west, name and all,
  // and how far round its middle the sea is kept clear of other land, both in degrees of the planet.
  reach: number;
  clear: number;
  // Its coasts and borders, each a closed line.
  coasts: Spot[][];
  // Woodland, and snow on its mountains: where, and how many degrees of the real map across.
  woods: [number, number, number][];
  snows: [number, number, number][];
  // Its name, written on the sea: where the middle of the word is, how tall its letters are in
  // degrees of the planet, and how far it is tilted, as a sticker stuck on by hand is.
  name: { text: string; at: Spot; tall: number; tilt: number };
  // A place on it to pick out: a ring of light on the ground round it, that wide and deep in
  // degrees of the planet, and its own name.
  mark?: { at: Spot; wide: number; deep: number; name: { text: string; at: Spot; tall: number; tilt: number } };
};

// India, by its own official outline. It lies to the right of the friends' path, which crosses its
// west, large enough that Kharagpur in its east is well clear of them. Its name is on the Arabian
// Sea, in the middle of the path.
export const INDIA: Country = {
  at: { round: 36, aside: 44 },
  middle: [82.75, 22.6],
  scale: 2.2,
  reach: 50,
  clear: 37,
  name: { text: "INDIA", at: [66.9, 13.3], tall: 5.8, tilt: -4 },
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
    [93.6, 25.6, 2.2],
  ],
  // The Himalaya, from Ladakh to Arunachal
  snows: [
    [76.6, 34.6, 4.4],
    [79.3, 31.6, 2.4],
    [88.4, 27.6, 1.1],
    [94.6, 28.4, 2.4],
  ],
};

// Japan: its four main islands, and Sado. It lies to the left of the path, on the far side of the
// planet from India, so that one of the two is in sight most of the time, and far enough out that
// the college at Ōokayama is clear of the friends. Its name is on the Pacific.
export const JAPAN: Country = {
  at: { round: 216, aside: -51 },
  middle: [137.7, 38.3],
  scale: 3.9,
  reach: 46,
  clear: 40,
  name: { text: "JAPAN", at: [144.4, 28.35], tall: 5.4, tilt: 4 },
  mark: {
    at: [139.68, 35.45],
    wide: 21,
    deep: 11,
    name: { text: "Ōokayama", at: [142.9, 30.7], tall: 3, tilt: 3 },
  },
  coasts: [
    // Hokkaido
    [
      [141.94, 45.52], [141.65, 45.3], [141.75, 44.9], [141.65, 43.95], [141.35, 43.25], [141.0, 43.2],
      [140.45, 43.35], [140.35, 43.0], [139.85, 42.45], [139.8, 42.0], [140.1, 41.42], [140.75, 41.72],
      [141.18, 41.8], [140.55, 42.15], [140.4, 42.5], [140.97, 42.32], [141.6, 42.62], [142.4, 42.3],
      [143.25, 41.93], [143.35, 42.4], [144.4, 42.95], [145.2, 43.15], [145.8, 43.38], [145.2, 43.6],
      [145.35, 44.33], [144.3, 43.95], [143.3, 44.4], [142.6, 44.95],
    ],
    // Honshu: down the Pacific coast, and back up the coast of the Sea of Japan
    [
      [140.9, 41.5], [141.45, 41.4], [141.4, 40.9], [141.5, 40.55], [141.95, 39.65], [141.9, 39.2],
      [141.6, 38.9], [141.5, 38.3], [141.05, 38.3], [140.95, 37.8], [141.0, 37.0], [140.6, 36.3],
      [140.85, 35.75], [140.4, 35.2], [139.9, 34.9], [139.75, 35.3], [139.2, 35.25], [138.85, 34.6],
      [138.6, 35.1], [138.2, 34.6], [137.7, 34.65], [137.05, 34.58], [136.9, 34.25], [136.3, 34.1],
      [135.76, 33.45], [135.15, 33.9], [135.15, 34.3], [135.4, 34.65], [135.0, 34.63], [134.2, 34.7],
      [133.95, 34.5], [133.4, 34.4], [132.5, 34.3], [132.2, 33.95], [131.5, 33.98], [130.92, 34.02],
      [130.9, 34.35], [131.4, 34.42], [132.05, 34.9], [132.65, 35.43], [133.1, 35.6], [134.2, 35.55],
      [135.2, 35.75], [135.75, 35.5], [136.05, 35.7], [135.97, 36.0], [136.6, 36.7], [136.72, 37.15],
      [137.3, 37.52], [137.05, 37.1], [137.2, 36.78], [137.85, 37.05], [138.25, 37.2], [139.05, 37.95],
      [139.45, 38.35], [139.83, 38.95], [140.05, 39.6], [139.72, 39.95], [140.0, 40.2], [139.9, 40.65],
      [140.3, 41.2], [140.65, 41.15], [140.75, 40.9], [141.15, 40.95], [141.2, 41.2], [140.8, 41.15],
      [140.8, 41.45],
    ],
    // Shikoku
    [
      [132.05, 33.35], [132.7, 33.85], [133.0, 34.1], [133.6, 34.25], [134.05, 34.35], [134.65, 34.2],
      [134.75, 33.83], [134.2, 33.25], [133.55, 33.45], [133.02, 32.75], [132.7, 32.95], [132.45, 33.2],
    ],
    // Kyushu
    [
      [130.95, 33.85], [131.72, 33.68], [131.5, 33.3], [131.9, 33.25], [131.7, 32.6], [131.48, 31.9],
      [131.35, 31.37], [131.05, 31.45], [130.7, 31.0], [130.55, 31.2], [130.25, 31.3], [130.2, 32.0],
      [130.0, 32.2], [130.45, 32.55], [130.2, 32.7], [129.75, 32.58], [129.85, 32.8], [129.7, 33.15],
      [129.55, 33.35], [129.95, 33.5], [130.4, 33.6], [130.5, 33.85],
    ],
    // Sado
    [[138.25, 38.3], [138.55, 38.3], [138.5, 37.85], [138.25, 37.8]],
  ],
  woods: [
    [133, 34.9, 1.1],
    [131, 32.5, 1],
    [140.2, 37.5, 1],
    [135.7, 34.3, 0.8],
  ],
  // Hokkaido, the north of Honshu, and the Japan Alps
  snows: [
    [142.9, 43.5, 2.2],
    [140.5, 39.8, 1.1],
    [137.6, 36.4, 1.1],
  ],
};

export const COUNTRIES = [INDIA, JAPAN];

// The ground at a place: the way out, the way east, and the way north, as its country's map has them.
export function frame(at: Place) {
  const a = at.aside * DEG;
  const r = at.round * DEG;
  return {
    out: outward(at),
    east: new THREE.Vector3(Math.cos(a), -Math.sin(a) * Math.cos(r), -Math.sin(a) * Math.sin(r)),
    north: new THREE.Vector3(0, Math.sin(r), -Math.cos(r)),
  };
}

// Where a point of the real map falls on the flat picture of its country: how far east and north of
// the middle, measured over the planet's ground, as angles.
function flat(country: Country, [longitude, latitude]: Spot) {
  const [middleLongitude, middleLatitude] = country.middle;
  return [
    (longitude - middleLongitude) * Math.cos(middleLatitude * DEG) * country.scale * DEG,
    (latitude - middleLatitude) * country.scale * DEG,
  ];
}

// Where on the planet a point of a country's real map is: that far from the country's middle, in
// that direction.
export function placeOf(country: Country, spot: Spot): Place {
  const { out, east, north } = frame(country.at);
  const [x, y] = flat(country, spot);
  const far = Math.hypot(x, y);
  const way = out.multiplyScalar(Math.cos(far));
  if (far > 1e-9) {
    way.addScaledVector(east, (x / far) * Math.sin(far)).addScaledVector(north, (y / far) * Math.sin(far));
  }
  return { aside: Math.asin(way.x) / DEG, round: (Math.atan2(way.z, way.y) / DEG + 360) % 360 };
}

// How much the sea is kept clear round the countries, at a point of the planet: 1 near one, so its
// coast is its own and no other land runs into it, and 0 far from both.
const clearings = COUNTRIES.map((country) => ({
  out: outward(country.at),
  inner: Math.cos(country.clear * DEG),
  outer: Math.cos((country.clear + 11) * DEG),
}));
export function clearSea(x: number, y: number, z: number) {
  let clear = 0;
  for (const { out, inner, outer } of clearings) {
    clear = Math.max(clear, THREE.MathUtils.smoothstep(out.x * x + out.y * y + out.z * z, outer, inner));
  }
  return clear;
}

// The card's ink and paper, as its stickers have them, and the face its greeting is set in.
const INK = "#4a1714";
const PAPER = "#fffaf0";
export const DISPLAY_FACE = '700 100px "DynaPuff Variable"';

// How fine a country's picture is: points to a degree of the planet.
const FINE = 14;
// A sticker's white edge, its inked line and how far its shadow falls, in degrees of the planet.
const EDGE = 1.45;
const LINE = 0.5;
const DROP = 0.85;

// A country's picture, as a sticker: green land from coast to coast, paler at the shore, with
// woodland and snowy mountains, an inked coast, a white edge and a hard shadow, and its name.
function draw(country: Country) {
  const size = Math.round(country.reach * 2 * FINE);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const half = country.reach * DEG;
  const point = (spot: Spot) => {
    const [x, y] = flat(country, spot);
    return [(0.5 + x / (2 * half)) * size, (0.5 - y / (2 * half)) * size];
  };

  // Each coast is rounded off a little, as the rest of the planet's land is: the line runs
  // between the middles of its stretches, bending at each point.
  const land = new Path2D();
  for (const coast of country.coasts) {
    const points = coast.map(point);
    const between = (index: number) => {
      const [ax, ay] = points[index % points.length];
      const [bx, by] = points[(index + 1) % points.length];
      return [ax + (bx - ax) / 2, ay + (by - ay) / 2];
    };
    const [startX, startY] = between(0);
    land.moveTo(startX, startY);
    for (let index = 1; index <= points.length; index++) {
      const [cornerX, cornerY] = points[index % points.length];
      const [x, y] = between(index);
      land.quadraticCurveTo(cornerX, cornerY, x, y);
    }
    land.closePath();
  }

  // The names, each set so its capitals are as tall as asked.
  const names = [country.name, ...(country.mark ? [country.mark.name] : [])].map((name) => {
    const [x, y] = point(name.at);
    ctx.font = `${DISPLAY_FACE}, "Nunito Variable", system-ui, sans-serif`;
    const face = ctx.font;
    const rise = ctx.measureText("A").actualBoundingBoxAscent || 70;
    const grown = (name.tall * FINE) / rise;
    // A smaller name has a finer edge.
    const weight = Math.sqrt(name.tall / country.name.tall) * 0.9;
    return {
      text: name.text,
      rise,
      edge: (EDGE * weight * 2 * FINE) / grown,
      line: (LINE * weight * 2 * FINE) / grown,
      write(pen: CanvasRenderingContext2D, paint: () => void) {
        pen.save();
        pen.translate(x, y);
        pen.rotate(name.tilt * DEG);
        pen.scale(grown, grown);
        pen.font = face;
        pen.textAlign = "center";
        pen.lineJoin = "round";
        paint();
        pen.restore();
      },
    };
  });

  // The ring of light, under everything: a soft warm patch with a bright rim.
  if (country.mark) {
    const { at, wide, deep } = country.mark;
    const [x, y] = point(at);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, deep / wide);
    const light = ctx.createRadialGradient(0, 0, wide * 0.55 * FINE, 0, 0, wide * FINE);
    light.addColorStop(0, "rgb(255 226 130 / 0.95)");
    light.addColorStop(0.72, "rgb(255 214 98 / 0.62)");
    light.addColorStop(1, "rgb(255 214 98 / 0)");
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.arc(0, 0, wide * FINE, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // The shadow first: the land and the name with their edges, cut out in one flat tone and laid a
  // little down and to the right.
  const cut = document.createElement("canvas");
  cut.width = cut.height = size;
  const pen = cut.getContext("2d")!;
  pen.fillStyle = pen.strokeStyle = "#1c4f66";
  pen.lineJoin = "round";
  pen.lineWidth = EDGE * 2 * FINE;
  pen.fill(land);
  pen.stroke(land);
  for (const { write, text, rise, edge } of names) {
    write(pen, () => {
      pen.lineWidth = edge;
      pen.strokeText(text, 0, rise / 2);
      pen.fillText(text, 0, rise / 2);
    });
  }
  ctx.globalAlpha = 0.36;
  ctx.drawImage(cut, DROP * 0.6 * FINE, DROP * FINE);
  ctx.globalAlpha = 1;

  ctx.lineJoin = "round";
  ctx.fillStyle = ctx.strokeStyle = PAPER;
  ctx.lineWidth = EDGE * 2 * FINE;
  ctx.fill(land);
  ctx.stroke(land);
  // The inked line lies under the land, so only the half of it outside the coast shows.
  ctx.strokeStyle = INK;
  ctx.lineWidth = LINE * 2 * FINE;
  ctx.stroke(land);
  ctx.fillStyle = "#67b983";
  ctx.fill(land);

  ctx.save();
  ctx.clip(land);
  ctx.filter = `blur(${(0.5 * FINE).toFixed(1)}px)`;
  ctx.strokeStyle = "rgb(160 222 162 / 0.85)";
  ctx.lineWidth = 2.4 * FINE;
  ctx.stroke(land);
  // How many points of the picture a degree of the real map is.
  const degree = country.scale * FINE;
  const dab = (dabs: [number, number, number][], tone: string) => {
    ctx.fillStyle = tone;
    for (const [longitude, latitude, wide] of dabs) {
      const [x, y] = point([longitude, latitude]);
      ctx.beginPath();
      ctx.ellipse(x, y, wide * degree * 0.42, wide * degree * 0.6, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  dab(country.woods, "rgb(58 140 96 / 0.75)");
  dab(country.snows, "rgb(255 253 248 / 0.95)");
  if (country.mark) {
    const { at, wide, deep } = country.mark;
    const [x, y] = point(at);
    ctx.fillStyle = "rgb(255 217 104 / 0.6)";
    ctx.beginPath();
    ctx.ellipse(x, y, wide * 0.8 * FINE, deep * 0.8 * FINE, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  for (const { write, text, rise, edge, line } of names) {
    write(ctx, () => {
      ctx.strokeStyle = PAPER;
      ctx.lineWidth = edge;
      ctx.strokeText(text, 0, rise / 2);
      ctx.strokeStyle = INK;
      ctx.lineWidth = line;
      ctx.strokeText(text, 0, rise / 2);
      ctx.fillStyle = text === country.name.text ? "#d2352f" : "#f6c453";
      ctx.fillText(text, 0, rise / 2);
    });
  }

  return ctx.getImageData(0, 0, size, size);
}

// Lays the countries onto the planet's map. Across the map is round the planet, and down it is from
// the planet's right side to its left, as it is painted.
export function layCountries(ctx: CanvasRenderingContext2D) {
  const { width, height } = ctx.canvas;
  const whole = ctx.getImageData(0, 0, width, height);
  const data = whole.data;
  // The way round the planet, for each column of the map.
  const cosines = new Float64Array(width);
  const sines = new Float64Array(width);
  for (let column = 0; column < width; column++) {
    const round = ((column + 0.5) / width) * Math.PI * 2;
    cosines[column] = Math.cos(round);
    sines[column] = Math.sin(round);
  }

  for (const country of COUNTRIES) {
    const { data: picture, width: size } = draw(country);
    const { out, east, north } = frame(country.at);
    const half = country.reach * DEG;
    // Nothing of the picture is further from its middle than its corners.
    const least = Math.cos(Math.min(Math.PI, half * Math.SQRT2));
    const level = Math.hypot(out.y, out.z);

    for (let row = 0; row < height; row++) {
      const polar = ((row + 0.5) / height) * Math.PI;
      const x = Math.cos(polar);
      const ring = Math.sin(polar);
      // The nearest any point of this row comes to the country.
      if (out.x * x + ring * level < least) continue;
      for (let column = 0; column < width; column++) {
        const y = ring * cosines[column];
        const z = ring * sines[column];
        const near = out.x * x + out.y * y + out.z * z;
        if (near < least) continue;
        // How far this point is from the country's middle over the ground, east and north.
        const eastward = east.x * x + east.y * y + east.z * z;
        const northward = north.x * x + north.y * y + north.z * z;
        const sine = Math.hypot(eastward, northward);
        const stretch = sine > 1e-9 ? Math.acos(Math.min(1, near)) / sine : 1;
        const across = eastward * stretch;
        const up = northward * stretch;
        if (Math.abs(across) >= half || Math.abs(up) >= half) continue;

        // The picture's colour here, blended between its four nearest points.
        const px = Math.min(size - 1.001, Math.max(0, (0.5 + across / (2 * half)) * size - 0.5));
        const py = Math.min(size - 1.001, Math.max(0, (0.5 - up / (2 * half)) * size - 0.5));
        const left = Math.floor(px);
        const top = Math.floor(py);
        const fx = px - left;
        const fy = py - top;
        let red = 0;
        let green = 0;
        let blue = 0;
        let cover = 0;
        for (let corner = 0; corner < 4; corner++) {
          const at = ((top + (corner >> 1)) * size + left + (corner & 1)) * 4;
          const weight = (corner & 1 ? fx : 1 - fx) * (corner >> 1 ? fy : 1 - fy) * (picture[at + 3] / 255);
          red += picture[at] * weight;
          green += picture[at + 1] * weight;
          blue += picture[at + 2] * weight;
          cover += weight;
        }
        if (cover < 0.004) continue;
        const index = (row * width + column) * 4;
        data[index] = red + data[index] * (1 - cover);
        data[index + 1] = green + data[index + 1] * (1 - cover);
        data[index + 2] = blue + data[index + 2] * (1 - cover);
      }
    }
  }
  ctx.putImageData(whole, 0, 0);
}
