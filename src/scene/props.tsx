import { useContext, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { seeded } from "../figure/sculpt";
import { Clay, StillContext } from "../figure/kit";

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
        <RoundedBox castShadow receiveShadow args={[width, height, depth]} radius={0.05} smoothness={4}>
          <Clay color={paper} roughness={0.62} clearcoat={0.12} />
        </RoundedBox>
        <RoundedBox castShadow args={[band, height + 0.03, depth + 0.03]} radius={0.015} smoothness={2}>
          <Clay color={ribbon} roughness={0.4} clearcoat={0.4} />
        </RoundedBox>
        <RoundedBox castShadow args={[width + 0.03, height + 0.03, band]} radius={0.015} smoothness={2}>
          <Clay color={ribbon} roughness={0.4} clearcoat={0.4} />
        </RoundedBox>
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
