import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { Clay } from "../figure/kit";
import { INDIA, JAPAN, clearSea, layCountries, outward, placeOf, type Place } from "./atlas";
import { College, Flag, Fuji, Sakura, Torii, useDisplayFace } from "./college";
import { Gift, Snowman, Tree } from "./props";

// A small Earth in winter: snowy land, cold seas, and Christmas things standing on it. India and
// Japan are on it as they really are, larger than anything else there: the friends' college stands
// where it stands in India, and Mount Fuji, a shrine gate and a cherry tree in Japan.
// It turns about the line through its sides, so the ground runs under the friends' feet.
export const RADIUS = 3.6;

// Where the three run: how far apart they stand.
export const APART = 1.28;

const DEG = Math.PI / 180;

type Feature = Place & {
  kind: "tree" | "fir" | "snowman" | "gifts" | "cane";
  size?: number;
  turn?: number;
};

// The Christmas things stand to the sides, so that nothing crosses the friends' path, and in the two
// stretches between the countries: while India or Japan is in sight, only a fir far out on the other
// side stands with it.
const FEATURES: Feature[] = [
  { kind: "fir", round: 66, aside: -60, size: 0.9 },
  { kind: "fir", round: 102, aside: 62, size: 0.9 },
  { kind: "gifts", round: 108, aside: -45 },
  { kind: "snowman", round: 122, aside: 45, size: 0.8, turn: -0.5 },
  { kind: "fir", round: 128, aside: -64, size: 1.1 },
  { kind: "cane", round: 142, aside: 43 },
  { kind: "tree", round: 160, aside: 47, size: 0.48 },
  { kind: "fir", round: 162, aside: -60, size: 1 },
  { kind: "fir", round: 238, aside: 60, size: 1.15 },
  { kind: "gifts", round: 270, aside: 56 },
  { kind: "snowman", round: 272, aside: -46, size: 0.72, turn: 0.5 },
  { kind: "cane", round: 298, aside: -43 },
  { kind: "tree", round: 302, aside: 46, size: 0.5 },
  { kind: "fir", round: 330, aside: 63, size: 0.95 },
  { kind: "fir", round: 338, aside: -62, size: 0.95 },
];

// Kharagpur, in the east of India, where the college is. In Japan, all on the side away from the
// path: Mount Fuji, a shrine gate in Kansai, a cherry tree by the Sea of Japan and a flag on Kyushu.
const KHARAGPUR = placeOf(INDIA, [87.3, 22.35]);
const FUJI = placeOf(JAPAN, [138.73, 35.36]);
const KANSAI = placeOf(JAPAN, [135.2, 34.7]);
const NIIGATA = placeOf(JAPAN, [138.4, 37]);
const KYUSHU = placeOf(JAPAN, [131.1, 32.9]);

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
function paintMap() {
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

  // The finished map is finer than that, so the countries laid on it are sharp: four times as fine,
  // or twice on a small screen.
  const fine = Math.min(window.innerWidth, window.innerHeight) < 560 ? 2 : 4;
  const canvas = document.createElement("canvas");
  canvas.width = width * fine;
  canvas.height = height * fine;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(draft, 0, 0, canvas.width, canvas.height);
  layCountries(ctx);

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

  // The picture was painted in display colours, which is what the canvas holds.
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

// A ball whose map wraps round the way the planet turns, with its seams at the two sides.
function buildBall() {
  const rows = 64;
  const columns = 128;
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let row = 0; row <= rows; row++) {
    const polar = (row / rows) * Math.PI;
    for (let column = 0; column <= columns; column++) {
      const round = (column / columns) * Math.PI * 2;
      const x = Math.cos(polar);
      const y = Math.sin(polar) * Math.cos(round);
      const z = Math.sin(polar) * Math.sin(round);
      positions.push(x * RADIUS, y * RADIUS, z * RADIUS);
      normals.push(x, y, z);
      uvs.push(column / columns, 1 - row / rows);
      if (row < rows && column < columns) {
        const a = row * (columns + 1) + column;
        const b = a + columns + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  return geometry;
}

const UP = new THREE.Vector3(0, 1, 0);

// Stands something on the planet at a place, upright to the ground there.
function Stand({ place, sink = 0.04, children }: { place: Place; sink?: number; children: React.ReactNode }) {
  const { position, quaternion } = useMemo(() => {
    const out = outward(place);
    return {
      position: out.clone().multiplyScalar(RADIUS - sink),
      quaternion: new THREE.Quaternion().setFromUnitVectors(UP, out),
    };
  }, [place, sink]);
  return (
    <group position={position} quaternion={quaternion}>
      {children}
    </group>
  );
}

// A small fir with snow on its boughs.
function Fir({ size = 1 }: { size?: number }) {
  return (
    <group scale={size}>
      <mesh castShadow position={[0, 0.14, 0]}>
        <cylinderGeometry args={[0.07, 0.085, 0.3, 12]} />
        <Clay color="#7a4a2b" roughness={0.85} clearcoat={0} />
      </mesh>
      {[
        [0.5, 0.46, 0.62],
        [0.86, 0.36, 0.54],
        [1.18, 0.25, 0.46],
      ].map(([y, radius, height]) => (
        <group key={y} position={[0, y, 0]}>
          <mesh castShadow>
            <coneGeometry args={[radius, height, 28]} />
            <Clay color="#2a7a55" roughness={0.8} clearcoat={0.05} />
          </mesh>
          {/* Snow on the tip of each bough */}
          <mesh position={[0, height * 0.31, 0]}>
            <coneGeometry args={[radius * 0.42, height * 0.4, 28]} />
            <meshStandardMaterial color="#fffdf8" roughness={1} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function buildCane() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fffaf2";
  ctx.fillRect(0, 0, 64, 64);
  ctx.strokeStyle = "#cf3a34";
  ctx.lineWidth = 18;
  for (let offset = -64; offset <= 64; offset += 64) {
    ctx.beginPath();
    ctx.moveTo(offset, 64);
    ctx.lineTo(offset + 64, 0);
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(9, 1);
  texture.colorSpace = THREE.SRGBColorSpace;
  // The hook: straight up, then over in a half circle.
  const path = new THREE.CurvePath<THREE.Vector3>();
  path.add(new THREE.LineCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.95, 0)));
  const bend = new THREE.EllipseCurve(0.24, 0.95, 0.24, 0.24, Math.PI, 0, true).getPoints(24);
  path.add(new THREE.CatmullRomCurve3(bend.map((point) => new THREE.Vector3(point.x, point.y, 0))));
  return { texture, geometry: new THREE.TubeGeometry(path, 60, 0.075, 14, false) };
}

// A candy cane, standing in the snow as tall as a signpost.
function Cane({ cane }: { cane: ReturnType<typeof buildCane> }) {
  return (
    <group rotation={[0, 0.5, 0]}>
      <mesh castShadow geometry={cane.geometry}>
        <meshPhysicalMaterial map={cane.texture} roughness={0.3} clearcoat={0.7} clearcoatRoughness={0.25} />
      </mesh>
      <mesh position={[0.48, 0.95, 0]}>
        <sphereGeometry args={[0.075, 14, 10]} />
        <Clay color="#fffaf2" roughness={0.3} clearcoat={0.7} />
      </mesh>
    </group>
  );
}

// A few presents, stacked.
function Gifts() {
  return (
    <group>
      <Gift size={[0.62, 0.46, 0.56]} paper="#f3b53a" ribbon="#cf3a34" position={[-0.2, 0, 0.05]} turn={0.3} />
      <Gift size={[0.5, 0.4, 0.5]} paper="#fff3dc" ribbon="#23684a" position={[0.42, 0, -0.1]} turn={-0.4} />
      <Gift size={[0.36, 0.3, 0.36]} paper="#cf3a34" ribbon="#fff3dc" position={[0.08, 0, 0.52]} turn={0.7} />
    </group>
  );
}

export function Planet() {
  // The countries' names are written in the card's display face, so the map waits for it.
  const face = useDisplayFace();
  const map = useMemo(paintMap, [face]);
  useEffect(() => () => map.dispose(), [map]);
  const ball = useMemo(buildBall, []);
  const cane = useMemo(buildCane, []);

  return (
    <>
      <mesh receiveShadow geometry={ball}>
        <meshStandardMaterial map={map} roughness={0.96} />
      </mesh>
      {FEATURES.map((feature) => (
        <Stand key={`${feature.kind}-${feature.round}`} place={feature}>
          <group rotation={[0, feature.turn ?? 0, 0]}>
            {feature.kind === "tree" && <Tree position={[0, 0, 0]} scale={feature.size} />}
            {feature.kind === "fir" && <Fir size={feature.size} />}
            {feature.kind === "snowman" && <group scale={feature.size}><Snowman position={[0, 0, 0]} /></group>}
            {feature.kind === "gifts" && <Gifts />}
            {feature.kind === "cane" && <Cane cane={cane} />}
          </group>
        </Stand>
      ))}

      {/* The college at Kharagpur, large, and turned a little toward the friends as they pass */}
      <Stand place={KHARAGPUR} sink={0.03}>
        <group rotation={[0, -0.3, 0]} scale={1.05}>
          <College />
        </group>
      </Stand>

      <Stand place={FUJI} sink={0.05}>
        <group scale={1.75}>
          <Fuji />
        </group>
      </Stand>
      <Stand place={KANSAI}>
        <group rotation={[0, 0.5, 0]} scale={1.4}>
          <Torii />
        </group>
      </Stand>
      <Stand place={NIIGATA}>
        <group scale={1.1}>
          <Sakura />
        </group>
      </Stand>
      <Stand place={KYUSHU}>
        <Flag kind="japan" pole={0.95} size={0.34} />
      </Stand>
    </>
  );
}
