import { useContext, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { seeded } from "../figure/sculpt";
import { Clay, StillContext } from "../figure/kit";

// A box with its edges rounded off.
function Box({ size, radius, children }: { size: [number, number, number]; radius: number; children: React.ReactNode }) {
  const [wide, tall, deep] = size;
  const shape = useMemo(() => new RoundedBoxGeometry(wide, tall, deep, 3, radius), [wide, tall, deep, radius]);
  return (
    <mesh castShadow receiveShadow geometry={shape}>
      {children}
    </mesh>
  );
}

// A wrapped present with a ribbon both ways and a bow on top. It stands on its base.
export function Gift({
  size,
  paper,
  ribbon,
  position,
  turn = 0,
  bow = true,
}: {
  size: [number, number, number];
  paper: string;
  ribbon: string;
  position: [number, number, number];
  turn?: number;
  bow?: boolean;
}) {
  const [width, height, depth] = size;
  const band = Math.min(width, depth) * 0.17;
  const loop = Math.min(width, depth) * 0.2;
  return (
    <group position={position} rotation={[0, turn, 0]}>
      <group position={[0, height / 2, 0]}>
        <Box size={[width, height, depth]} radius={0.05}>
          <Clay color={paper} roughness={0.62} clearcoat={0.12} />
        </Box>
        <Box size={[band, height + 0.03, depth + 0.03]} radius={0.015}>
          <Clay color={ribbon} roughness={0.4} clearcoat={0.4} />
        </Box>
        <Box size={[width + 0.03, height + 0.03, band]} radius={0.015}>
          <Clay color={ribbon} roughness={0.4} clearcoat={0.4} />
        </Box>
      </group>
      {bow && (
        <group position={[0, height + loop * 0.5, 0]}>
          {[-1, 1].map((side) => (
            <mesh key={side} castShadow position={[side * loop * 0.85, 0, 0]} rotation={[0, 0, side * 0.5]} scale={[1, 0.62, 0.7]}>
              <torusGeometry args={[loop * 0.7, loop * 0.3, 14, 32]} />
              <Clay color={ribbon} roughness={0.4} clearcoat={0.4} />
            </mesh>
          ))}
          <mesh castShadow scale={[1, 0.85, 1]}>
            <sphereGeometry args={[loop * 0.42, 20, 16]} />
            <Clay color={ribbon} roughness={0.4} clearcoat={0.4} />
          </mesh>
        </group>
      )}
    </group>
  );
}

// The tree's tiers, from the bottom: where each starts, how wide it is and how tall.
const TIERS: [base: number, radius: number, height: number][] = [
  [0.42, 1.3, 1.5],
  [1.28, 1.08, 1.34],
  [2.04, 0.84, 1.18],
  [2.7, 0.6, 1.05],
];
const BAUBLES = ["#d8413a", "#f3b53a", "#fff3dc"];

function starShape(outer: number, inner: number) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 ? inner : outer;
    const angle = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

// Where the baubles hang on the tree, and its small lights. The tree is seen from every side as the
// planet turns, so it is decorated all the way round.
function decorate() {
  const random = seeded(12);
  const baubles: { at: [number, number, number]; color: string }[] = [];
  const bulbs: { at: THREE.Vector3; phase: number }[] = [];
  TIERS.forEach(([base, radius, height], tier) => {
    const count = 12 - tier * 2;
    for (let i = 0; i < count; i++) {
      const angle = ((i + random() * 0.6) / count) * Math.PI * 2;
      const up = 0.12 + random() * 0.42;
      const reach = radius * (1 - up) + 0.03;
      baubles.push({
        at: [Math.cos(angle) * reach, base + height * up, Math.sin(angle) * reach],
        color: BAUBLES[(i + tier) % BAUBLES.length],
      });
    }
    for (let i = 0; i < count + 2; i++) {
      const angle = ((i + 0.5 + random() * 0.4) / (count + 2)) * Math.PI * 2;
      const up = 0.03 + (i % 2) * 0.05;
      const reach = radius * (1 - up) + 0.02;
      bulbs.push({
        at: new THREE.Vector3(Math.cos(angle) * reach, base + height * up, Math.sin(angle) * reach),
        phase: random() * Math.PI * 2,
      });
    }
  });
  return { baubles, bulbs };
}
const { baubles: HUNG, bulbs: LIGHTS } = decorate();

// A Christmas tree in tiers, hung with baubles, with a star on top. Its lights are apart, in Bulbs.
export function Tree() {
  const star = useMemo(() => {
    const star = new THREE.ExtrudeGeometry(starShape(0.34, 0.15), {
      depth: 0.1,
      bevelEnabled: true,
      bevelSize: 0.03,
      bevelThickness: 0.03,
      bevelSegments: 2,
    });
    star.translate(0, 0, -0.05);
    return star;
  }, []);
  const top = TIERS[TIERS.length - 1];

  return (
    <group>
      <mesh castShadow position={[0, 0.25, 0]}>
        <cylinderGeometry args={[0.17, 0.2, 0.6, 16]} />
        <Clay color="#7a4a2b" roughness={0.85} clearcoat={0} />
      </mesh>
      {TIERS.map(([base, radius, height]) => (
        <mesh key={base} castShadow receiveShadow position={[0, base + height / 2, 0]}>
          <coneGeometry args={[radius, height, 36]} />
          <Clay color="#23704e" roughness={0.78} clearcoat={0.08} />
        </mesh>
      ))}
      {HUNG.map(({ at, color }, index) => (
        <mesh key={index} castShadow position={at}>
          <sphereGeometry args={[0.105, 14, 10]} />
          <Clay color={color} roughness={0.25} clearcoat={0.8} />
        </mesh>
      ))}
      <mesh castShadow geometry={star} position={[0, top[0] + top[2] + 0.22, 0]}>
        <Clay color="#f6c453" roughness={0.3} clearcoat={0.7} />
      </mesh>
    </group>
  );
}

const LIT = new THREE.Color("#ffe9a8");
const DIM = new THREE.Color("#b9812c");

// The tree's small lights, which twinkle.
export function Bulbs() {
  const still = useContext(StillContext);
  const lights = useRef<THREE.InstancedMesh>(null);
  // Which of them were on when last looked at.
  const last = useRef<boolean[]>([]);

  useLayoutEffect(() => {
    const matrix = new THREE.Matrix4();
    LIGHTS.forEach(({ at }, index) => {
      lights.current!.setMatrixAt(index, matrix.makeTranslation(at.x, at.y, at.z));
      lights.current!.setColorAt(index, LIT);
    });
  }, []);

  useFrame(({ clock }) => {
    const mesh = lights.current;
    if (!mesh?.instanceColor) return;
    LIGHTS.forEach((bulb, index) => {
      // Each bulb is on for most of its turn, then off for a moment.
      const on = still || Math.sin(clock.elapsedTime * 1.7 + bulb.phase) > -0.35;
      if (last.current[index] === on) return;
      last.current[index] = on;
      mesh.setColorAt(index, on ? LIT : DIM);
      mesh.instanceColor!.needsUpdate = true;
    });
  });

  return (
    <instancedMesh ref={lights} args={[undefined, undefined, LIGHTS.length]} frustumCulled={false}>
      <sphereGeometry args={[0.05, 8, 6]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
}

// A small snowman with a carrot nose, a scarf and twig arms.
export function Snowman({ position, turn = 0 }: { position: [number, number, number]; turn?: number }) {
  return (
    <group position={position} rotation={[0, turn, 0]}>
      {[
        [0.5, 0.62],
        [1.3, 0.46],
        [1.92, 0.33],
      ].map(([y, radius]) => (
        <mesh key={y} castShadow receiveShadow position={[0, y, 0]}>
          <sphereGeometry args={[radius, 36, 28]} />
          <meshStandardMaterial color="#fffdf9" roughness={0.95} />
        </mesh>
      ))}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.12, 1.99, 0.29]}>
          <sphereGeometry args={[0.04, 12, 10]} />
          <Clay color="#2a2220" roughness={0.4} />
        </mesh>
      ))}
      <mesh castShadow position={[0, 1.9, 0.42]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.055, 0.26, 16]} />
        <Clay color="#ee8a35" roughness={0.6} clearcoat={0.1} />
      </mesh>
      {[0, 1, 2].map((button) => (
        <mesh key={button} position={[0, 1.12 + button * 0.17, 0.43 - Math.abs(button - 1) * 0.045]}>
          <sphereGeometry args={[0.04, 12, 10]} />
          <Clay color="#2a2220" roughness={0.4} />
        </mesh>
      ))}
      <mesh castShadow position={[0, 1.66, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.8]}>
        <torusGeometry args={[0.3, 0.085, 14, 40]} />
        <meshStandardMaterial color="#d8413a" roughness={0.95} />
      </mesh>
      <mesh castShadow position={[0.2, 1.42, 0.3]} rotation={[0.2, 0, -0.2]} scale={[1, 1, 0.5]}>
        <capsuleGeometry args={[0.08, 0.32, 6, 14]} />
        <meshStandardMaterial color="#d8413a" roughness={0.95} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} castShadow position={[side * 0.62, 1.45, 0]} rotation={[0, 0, side * -1.05]}>
          <capsuleGeometry args={[0.022, 0.55, 4, 8]} />
          <Clay color="#7a4a2b" roughness={0.85} clearcoat={0} />
        </mesh>
      ))}
    </group>
  );
}

const FLAKES = 420;
// The box the snow falls through.
const SNOW_WIDTH = 22;
const SNOW_HEIGHT = 13;
const SNOW_DEPTH = 13;

const SNOW_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uScale;
  attribute vec4 aSeed;
  varying float vAlpha;
  void main() {
    vec3 p = position;
    p.y = mod(position.y - uTime * (0.45 + aSeed.x * 0.55), ${SNOW_HEIGHT.toFixed(1)});
    p.x += sin(uTime * (0.35 + aSeed.w * 0.5) + aSeed.y) * 0.4;
    p.z += cos(uTime * 0.3 + aSeed.y) * 0.25;
    vec4 seen = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * seen;
    gl_PointSize = uScale * (0.055 + aSeed.z * 0.085) / -seen.z;
    // Flakes melt away just above the ground.
    vAlpha = smoothstep(0.0, 0.9, p.y) * (0.65 + aSeed.z * 0.35);
  }
`;
const SNOW_FRAGMENT = /* glsl */ `
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float alpha = smoothstep(0.5, 0.3, d) * vAlpha;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(1.0, 0.99, 0.97, alpha);
  }
`;

// Snow, falling through the whole scene: in front of the figures and behind them.
export function Snowfall() {
  const still = useContext(StillContext);
  const material = useRef<THREE.ShaderMaterial>(null);
  const size = useThree((state) => state.size);
  const dpr = useThree((state) => state.viewport.dpr);

  const geometry = useMemo(() => {
    const random = seeded(7);
    const positions = new Float32Array(FLAKES * 3);
    const seeds = new Float32Array(FLAKES * 4);
    for (let i = 0; i < FLAKES; i++) {
      positions[i * 3] = (random() - 0.5) * SNOW_WIDTH;
      positions[i * 3 + 1] = random() * SNOW_HEIGHT;
      positions[i * 3 + 2] = (random() - 0.5) * SNOW_DEPTH;
      seeds.set([random(), random() * Math.PI * 2, random(), random()], i * 4);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 4));
    return geometry;
  }, []);

  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uScale: { value: 1 } }), []);

  useFrame(({ clock, camera }) => {
    if (!material.current) return;
    const fov = (camera as THREE.PerspectiveCamera).fov;
    const { uScale, uTime } = material.current.uniforms;
    // A flake's size on screen, for its size in the scene.
    uScale.value = (size.height * dpr) / (2 * Math.tan(THREE.MathUtils.degToRad(fov / 2)));
    uTime.value = still ? 3 : clock.elapsedTime;
  });

  return (
    <points geometry={geometry} frustumCulled={false} position={[0, -0.2, 0]}>
      <shaderMaterial
        ref={material}
        uniforms={uniforms}
        vertexShader={SNOW_VERTEX}
        fragmentShader={SNOW_FRAGMENT}
        transparent
        depthWrite={false}
      />
    </points>
  );
}
