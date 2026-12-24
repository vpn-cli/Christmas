import { useMemo } from "react";
import * as THREE from "three";
import { Clay } from "../figure/kit";

// Mount Fuji's shape: sides that sweep up hollow to a flat top, and a cap of snow with a ragged edge.
function buildFuji() {
  const tall = 0.3;
  const wide = (up: number) => 0.042 + 0.21 * Math.pow(1 - up / tall, 1.7);
  const side: THREE.Vector2[] = [];
  for (let step = 0; step <= 18; step++) side.push(new THREE.Vector2(wide((step / 18) * tall), (step / 18) * tall));
  side.push(new THREE.Vector2(0, tall));
  const mountain = new THREE.LatheGeometry(side, 44);

  // The snow lies a little proud of the mountain, down to a line that dips and rises round it.
  const around = 44;
  const rows = 5;
  const positions: number[] = [];
  const indices: number[] = [];
  for (let step = 0; step <= around; step++) {
    const turn = (step / around) * Math.PI * 2;
    const low = tall * (0.6 + (step % 2 ? 0.075 : -0.06));
    for (let row = 0; row <= rows; row++) {
      const up = low + ((tall - low) * row) / rows;
      const radius = wide(up) + 0.006;
      positions.push(Math.cos(turn) * radius, up + 0.004, Math.sin(turn) * radius);
      if (step < around && row < rows) {
        const a = step * (rows + 1) + row;
        const b = a + rows + 1;
        indices.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }
  const middle = positions.length / 3;
  positions.push(0, tall + 0.006, 0);
  for (let step = 0; step < around; step++) {
    indices.push(step * (rows + 1) + rows, middle, (step + 1) * (rows + 1) + rows);
  }
  const snow = new THREE.BufferGeometry();
  snow.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  snow.setIndex(indices);
  snow.computeVertexNormals();
  return { mountain, snow };
}

// Mount Fuji, small.
export function Fuji() {
  const shapes = useMemo(buildFuji, []);
  return (
    <group>
      <mesh castShadow receiveShadow geometry={shapes.mountain}>
        <meshPhysicalMaterial color="#6f8fc7" roughness={0.75} clearcoat={0.05} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={shapes.snow}>
        <meshStandardMaterial color="#fffdf8" roughness={1} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

// A red shrine gate, with a little snow along its top.
export function Torii() {
  return (
    <group>
      {[-1, 1].map((side) => (
        <mesh key={side} castShadow position={[side * 0.2, 0.19, 0]} rotation={[0, 0, side * 0.05]}>
          <cylinderGeometry args={[0.028, 0.034, 0.54, 14]} />
          <Clay color="#d2352f" roughness={0.45} />
        </mesh>
      ))}
      <mesh castShadow position={[0, 0.33, 0]}>
        <boxGeometry args={[0.5, 0.045, 0.04]} />
        <Clay color="#d2352f" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.39, 0]}>
        <boxGeometry args={[0.05, 0.08, 0.03]} />
        <Clay color="#d2352f" roughness={0.45} />
      </mesh>
      <mesh castShadow position={[0, 0.455, 0]}>
        <boxGeometry args={[0.66, 0.055, 0.07]} />
        <Clay color="#d2352f" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.497, 0]}>
        <boxGeometry args={[0.72, 0.03, 0.085]} />
        <Clay color="#2b2629" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.515, 0]} scale={[0.66, 0.035, 0.08]}>
        <sphereGeometry args={[0.5, 16, 10]} />
        <meshStandardMaterial color="#fffdf8" roughness={1} />
      </mesh>
    </group>
  );
}
