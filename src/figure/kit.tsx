import { createContext } from "react";
import type { Group } from "three";

// Reduced motion shows everything in its finished pose.
export const StillContext = createContext(false);

// The music's beat, counted from when it started, or null while it is off.
export const BeatContext = createContext<() => number | null>(() => null);

// The run the three share, so that they keep step and their joined hands stay together:
// where the stride is, how fully they are running (0 to 1), and the jump they make when tapped.
export type Run = { phase: number; go: number; lift: number; squash: number };
export const RunContext = createContext<{ current: Run }>({ current: { phase: 0, go: 0, lift: 0, squash: 0 } });

// How far a leg swings each way, in radians, and how long it is from hip to sole.
export const STRIDE = 0.6;
export const LEG = 1.23;

// What an arm is doing: free, or holding a neighbour's hand, with the nearer hand of the two as they
// are seen or with the farther one.
export type Arm = "free" | "nearer" | "farther";

// A figure's joints, the right of a pair first. A free arm is moved by the figure itself, and one that
// holds by the hold, which has two figures' joints.
export type Joints = {
  root: Group | null;
  shoulders: [Group | null, Group | null];
  elbows: [Group | null, Group | null];
  wrists: [Group | null, Group | null];
};

export function Clay({
  color,
  roughness = 0.5,
  clearcoat = 0.25,
}: {
  color: string;
  roughness?: number;
  clearcoat?: number;
}) {
  return <meshPhysicalMaterial color={color} roughness={roughness} clearcoat={clearcoat} clearcoatRoughness={0.35} />;
}

// Follows a target with an overshooting spring.
export function springTo(
  spring: { value: number; velocity: number },
  target: number,
  dt: number,
  stiffness = 150,
  damping = 12.5
) {
  spring.velocity += (stiffness * (target - spring.value) - damping * spring.velocity) * dt;
  spring.value += spring.velocity * dt;
  return spring.value;
}
