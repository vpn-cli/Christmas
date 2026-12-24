import * as THREE from "three";
import { clearSea, layCountries, outward } from "../scene/atlas";
import { APART, FEATURES, RADIUS } from "../scene/places";

const DEG = Math.PI / 180;

// Smooth noise in space: a lattice of random values, blended between its points.
function lattice(x: number, y: number, z: number) {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
}
function noise(x: number, y: number, z: number) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fy = y - iy;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const uz = fz * fz * (3 - 2 * fz);
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  return mix(
    mix(
      mix(lattice(ix, iy, iz), lattice(ix + 1, iy, iz), ux),
      mix(lattice(ix, iy + 1, iz), lattice(ix + 1, iy + 1, iz), ux),
      uy
    ),
    mix(
      mix(lattice(ix, iy, iz + 1), lattice(ix + 1, iy, iz + 1), ux),
      mix(lattice(ix, iy + 1, iz + 1), lattice(ix + 1, iy + 1, iz + 1), ux),
      uy
    ),
    uz
  );
}
const rough = (x: number, y: number, z: number) =>
  noise(x, y, z) * 0.55 + noise(x * 2.1, y * 2.1, z * 2.1) * 0.3 + noise(x * 4.3, y * 4.3, z * 4.3) * 0.15;

// The map of the planet, painted point by point: across the picture is round the planet, and down it
// is from the planet's right side to its left.
export function paintMap(fine: number) {
  const width = 1024;
  const height = 512;
  const draft = document.createElement("canvas");
  draft.width = width;
  draft.height = height;
  const sketch = draft.getContext("2d")!;
  const image = sketch.createImageData(width, height);
  const stands = FEATURES.map(outward);

  const deep = new THREE.Color("#2b7f99");
  const shallow = new THREE.Color("#63b9c9");
  const ice = new THREE.Color("#c4e6ee");
  const snow = new THREE.Color("#fffdf8");
  const drift = new THREE.Color("#dcecf0");
  const wood = new THREE.Color("#74b590");
  const color = new THREE.Color();
  const sea = new THREE.Color();

  for (let row = 0; row < height; row++) {
    const polar = ((row + 0.5) / height) * Math.PI;
    for (let column = 0; column < width; column++) {
      const round = ((column + 0.5) / width) * Math.PI * 2;
      const x = Math.cos(polar);
      const y = Math.sin(polar) * Math.cos(round);
      const z = Math.sin(polar) * Math.sin(round);

      // Land rises where the noise is high, and under everything that stands on the planet. Round
      // the two real countries the sea is kept clear.
      let land = rough(x * 1.7 + 5, y * 1.7 + 9, z * 1.7 + 2) - 0.53;
      land = THREE.MathUtils.lerp(land, Math.min(land, -0.05), clearSea(x, y, z));
      const aside = Math.abs(Math.asin(x)) / DEG;
      for (const stand of stands) {
        const near = stand.x * x + stand.y * y + stand.z * z;
        if (near > 0.93) land += 0.34 * THREE.MathUtils.smoothstep(near, 0.93, 0.985);
      }

      if (land > 0) {
        // Snow, with pale drifts at the shore and woodland inland.
        const shade = rough(x * 5 + 1, y * 5 + 4, z * 5 + 7);
        color.copy(drift).lerp(snow, THREE.MathUtils.smoothstep(land, 0, 0.05));
        const wooded =
          THREE.MathUtils.smoothstep(shade, 0.5, 0.6) * THREE.MathUtils.smoothstep(aside, 27, 36) * 0.8;
        color.lerp(wood, wooded);
      } else {
        // Where the friends' path crosses the sea, the sea is frozen, so nobody runs on water.
        sea.copy(shallow).lerp(deep, THREE.MathUtils.smoothstep(-land, 0, 0.14));
        const frost = rough(x * 7 + 3, y * 7 + 1, z * 7 + 8);
        color.copy(ice).lerp(snow, THREE.MathUtils.smoothstep(frost, 0.55, 0.75) * 0.6);
        color.lerp(sea, THREE.MathUtils.smoothstep(aside, 26, 33));
      }

      const index = (row * width + column) * 4;
      image.data[index] = Math.round(color.r * 255);
      image.data[index + 1] = Math.round(color.g * 255);
      image.data[index + 2] = Math.round(color.b * 255);
      image.data[index + 3] = 255;
    }
  }
  sketch.putImageData(image, 0, 0);

  // The finished map is that many times finer, so the countries laid on it are sharp.
  const canvas = document.createElement("canvas");
  canvas.width = width * fine;
  canvas.height = height * fine;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(draft, 0, 0, canvas.width, canvas.height);

  // The three trails of footprints the friends have left on earlier laps.
  ctx.fillStyle = "rgba(142, 182, 200, 0.8)";
  const steps = 30;
  for (const across of [-APART, 0, APART]) {
    const polar = Math.acos(across / RADIUS);
    for (let step = 0; step < steps; step++) {
      const foot = step % 2 ? 1 : -1;
      const footPolar = polar - (foot * 0.19) / RADIUS;
      ctx.beginPath();
      ctx.ellipse(
        ((step + 0.5) / steps) * canvas.width,
        (footPolar / Math.PI) * canvas.height,
        3.6 * fine,
        2.2 * fine,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }

  // The countries last, so that no footprint falls on their names.
  layCountries(ctx);
  return canvas;
}
