import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Clay } from "../figure/kit";
import { Merged } from "../figure/Merged";
import { frame, outward, type Place } from "./atlas";
import { College } from "./college";
import { FEATURES, FUJI, KANSAI, KHARAGPUR, OOKAYAMA, RADIUS, type Feature } from "./places";
import { Bulbs, Gift, Snowman, Tree } from "./props";
import { Fuji, Torii } from "./japan";
import { ScienceTokyo, TOKYO_SIZE } from "./tokyo";

// A ball whose map wraps round the way the planet turns, with its seams at the two sides.
function buildBall() {
  const rows = 56;
  const columns = 112;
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

// Stands something on the planet at a place, upright to the ground there. What is on a map can be
// turned with it, so that it looks south, which is toward the friends as it comes over the top.
function Stand({
  place,
  sink = 0.04,
  south = false,
  children,
}: {
  place: Place;
  sink?: number;
  south?: boolean;
  children: React.ReactNode;
}) {
  const { position, quaternion } = useMemo(() => {
    const { out, east, north } = frame(place);
    return {
      position: out.clone().multiplyScalar(RADIUS - sink),
      quaternion: south
        ? new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(east, out, north.negate()))
        : new THREE.Quaternion().setFromUnitVectors(UP, out),
    };
  }, [place, sink, south]);
  return (
    <group position={position} quaternion={quaternion}>
      {children}
    </group>
  );
}

// A small fir with snow on its boughs.
function Fir() {
  return (
    <group>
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

function Thing({ feature, cane }: { feature: Feature; cane: ReturnType<typeof buildCane> }) {
  const { kind, size = 1, turn = 0 } = feature;
  return (
    <Stand place={feature}>
      <group rotation={[0, turn, 0]} scale={size}>
        {kind === "tree" && <Tree />}
        {kind === "fir" && <Fir />}
        {kind === "snowman" && <Snowman position={[0, 0, 0]} />}
        {kind === "gifts" && <Gifts />}
        {kind === "cane" && <Cane cane={cane} />}
      </group>
    </Stand>
  );
}

// Everything on the planet that stands within a slice of it, as you go round: drawn together, and
// not drawn at all while the slice is round the back, where the planet hides it.
const SLICES = 6;
const SLICE = 360 / SLICES;
// How far over the top, away from you, the middle of a slice may be with anything on it still in
// sight, and how far down in front of you, in degrees.
const BEHIND = -92;
const BELOW = 150;

function Slice({ index, children }: { index: number; children: React.ReactNode }) {
  const group = useRef<THREE.Group>(null);
  const middle = useMemo(() => outward({ round: (index + 0.5) * SLICE, aside: 0 }), [index]);
  const seen = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const node = group.current;
    if (!node) return;
    seen.copy(middle).transformDirection(node.matrixWorld);
    const round = THREE.MathUtils.radToDeg(Math.atan2(seen.z, seen.y));
    node.visible = round > BEHIND && round < BELOW;
  });
  return (
    <group ref={group}>
      <Merged>{children}</Merged>
    </group>
  );
}

export function Planet({ map }: { map: THREE.Texture }) {
  const ball = useMemo(buildBall, []);
  const cane = useMemo(buildCane, []);

  // What stands on the planet, by the slice it is in.
  const slices = useMemo(() => {
    const slices: React.ReactNode[][] = Array.from({ length: SLICES }, () => []);
    const put = (place: Place, thing: React.ReactNode) => slices[Math.floor(place.round / SLICE)].push(thing);
    for (const feature of FEATURES) {
      put(feature, <Thing key={`${feature.kind}-${feature.round}`} feature={feature} cane={cane} />);
    }
    // The college at Kharagpur, large, and turned a little toward the friends as they pass.
    put(
      KHARAGPUR,
      <Stand key="kharagpur" place={KHARAGPUR} sink={0.03}>
        <group rotation={[0, -0.3, 0]} scale={1.05}>
          <College />
        </group>
      </Stand>
    );
    // The one at Ōokayama, on the other side of the path, is turned the other way.
    put(
      OOKAYAMA,
      <Stand key="ookayama" place={OOKAYAMA} sink={0.03} south>
        <group rotation={[0, 0.3, 0]} scale={TOKYO_SIZE}>
          <ScienceTokyo />
        </group>
      </Stand>
    );
    put(
      FUJI,
      <Stand key="fuji" place={FUJI} sink={0.05} south>
        <group scale={2.3}>
          <Fuji />
        </group>
      </Stand>
    );
    put(
      KANSAI,
      <Stand key="kansai" place={KANSAI} south>
        <group rotation={[0, 0.5, 0]} scale={1.2}>
          <Torii />
        </group>
      </Stand>
    );
    return slices;
  }, [cane]);

  return (
    <>
      <mesh receiveShadow geometry={ball}>
        <meshStandardMaterial map={map} roughness={0.96} />
      </mesh>
      {slices.map((things, index) => (
        <Slice key={index} index={index}>
          {things}
        </Slice>
      ))}
      {/* The lights on the two trees twinkle, so they are drawn by themselves. */}
      {FEATURES.filter((feature) => feature.kind === "tree").map((feature) => (
        <Stand key={feature.round} place={feature}>
          <group scale={feature.size}>
            <Bulbs />
          </group>
        </Stand>
      ))}
    </>
  );
}
