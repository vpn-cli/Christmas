import { createContext } from "react";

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

// What an arm is doing: holding a neighbour's hand, or free. An arm that holds hangs out from the
// body at `hold`, bends that much at the elbow, and its hand lies in front of the other or behind it.
export type Arm = { hold: number; bend: number; front: boolean } | "free";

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
