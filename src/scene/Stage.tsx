import { memo, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { BEAT } from "../audio/jingle";
import { FOREARM, Figure, SHOULDER, SIZE, UPPER_ARM } from "../figure/Figure";
import { BeatContext, LEG, RunContext, STRIDE, StillContext, springTo, type Arm, type Run } from "../figure/kit";
import { STRONG, buildHair, buildKit, type Hair, type Kit } from "../figure/model";
import type { Look } from "../figure/people";
import { APART, Planet, RADIUS } from "./planet";
import { Snowfall } from "./props";

export type Guest = { id: string; name: string; look: Look };

// The name tags on the page, by whose they are.
export type Tags = { current: Map<string, HTMLElement> };

const FOV = 28;
// How far the camera looks down.
const PITCH = 0.13;
// The top of the tallest thing in the scene: the hat of the one in the middle.
const CEILING = 3.95;
// How far round the planet from its top the two outer friends stand, in radians. They stand
// upright to the ground there, so they lean a little apart, as people on a small planet would.
const FAN = APART / RADIUS;
// How long after the card opens the three set off.
const START = 2.3;
// The ground's speed under a full run, slowed a little: a small planet would spin too fast otherwise.
const PACE = ((2 * LEG * SIZE * Math.sin(STRIDE)) / BEAT) * 0.8;

// How the card is laid out for a screen of this shape: how far right of the middle the scene sits
// (as a share of the width), how high the friends' feet and the top of the scene come (as shares of
// the height, from the bottom), and how far to each side the friends may reach.
export function layoutFor(aspect: number) {
  // On a wide screen the greeting takes the left, and the scene the rest.
  if (aspect >= 1.25) return { shift: 0.13, feet: 0.385, top: 0.875, reach: 0.5 };
  if (aspect >= 0.8) return { shift: 0, feet: 0.34, top: 0.66, reach: 0.96 };
  return { shift: 0, feet: 0.3, top: 0.615, reach: 0.96 };
}

// Sets the camera so the friends fill their part of the card, whatever the screen's shape.
function Frame() {
  const camera = useThree((state) => state.camera) as THREE.PerspectiveCamera;
  const size = useThree((state) => state.size);

  useLayoutEffect(() => {
    const aspect = size.width / size.height;
    const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const cos = Math.cos(PITCH);
    const sin = Math.sin(PITCH);
    const { shift, feet, top, reach } = layoutFor(aspect);
    const halfWidth = APART + 1.55;

    // Where a point lands on the screen: across (-1 to 1) and up (0 to 1).
    const seen = (x: number, y: number, z: number, height: number, distance: number) => {
      const qy = y - height;
      const qz = z - distance;
      const depth = -(qy * sin + qz * cos);
      return { across: x / (depth * tan * aspect), up: ((qy * cos - qz * sin) / (depth * tan) + 1) / 2 };
    };
    // The camera's height that puts the top of the planet where the friends' feet should be.
    const heightFor = (distance: number) => {
      let low = -10;
      let high = 40;
      for (let i = 0; i < 40; i++) {
        const middle = (low + high) / 2;
        if (seen(0, 0, 0, middle, distance).up > feet) low = middle;
        else high = middle;
      }
      return (low + high) / 2;
    };
    const fits = (distance: number) => {
      const height = heightFor(distance);
      return seen(0, CEILING, 0, height, distance).up <= top && seen(halfWidth, 2.4, 0, height, distance).across <= reach;
    };
    let near = 6;
    let far = 90;
    for (let i = 0; i < 40; i++) {
      const middle = (near + far) / 2;
      if (fits(middle)) far = middle;
      else near = middle;
    }
    camera.fov = FOV;
    camera.position.set(0, heightFor(far), far);
    camera.rotation.set(-PITCH, 0, 0);
    if (shift) camera.setViewOffset(size.width, size.height, -shift * size.width, 0, size.width, size.height);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }, [camera, size]);

  return null;
}

// The whole scene leans a little toward the pointer.
function Lean({ children }: { children: React.ReactNode }) {
  const group = useRef<THREE.Group>(null);
  const pointer = useRef(0);

  useEffect(() => {
    const handleMove = (event: PointerEvent) => {
      if (event.pointerType === "mouse") pointer.current = (event.clientX / window.innerWidth) * 2 - 1;
    };
    window.addEventListener("pointermove", handleMove, { passive: true });
    return () => window.removeEventListener("pointermove", handleMove);
  }, []);

  useFrame((_, delta) => {
    if (!group.current) return;
    group.current.rotation.y += (pointer.current * 0.07 - group.current.rotation.y) * (1 - Math.exp(-delta * 3));
  });

  return <group ref={group}>{children}</group>;
}

// A soft studio built from light panels, so no image has to be downloaded.
const Studio = memo(function Studio() {
  return (
    <Environment resolution={256} environmentIntensity={1.1}>
      <Lightformer intensity={2.4} position={[0, 5, 3]} scale={[8, 4, 1]} color="#fff6e8" />
      <Lightformer intensity={1.5} position={[-5, 1, 3]} scale={[3, 6, 1]} color="#ffffff" />
      <Lightformer intensity={1.1} position={[5, 0, 2]} scale={[3, 6, 1]} color="#ffe9d6" />
      <Lightformer intensity={1.3} position={[0, -5, 3]} scale={[9, 4, 1]} color="#fff0dc" />
      <Lightformer intensity={1} position={[0, 0.5, 8]} scale={[8, 5, 1]} color="#ffffff" />
    </Environment>
  );
});

// An unseen shape around a figure that takes the taps, so the pointer is never tested against
// the figure's many small pieces.
function Target({ onPoke }: { onPoke: () => void }) {
  return (
    <mesh
      position={[0, 1.75, 0]}
      onPointerDown={(event) => {
        event.stopPropagation();
        onPoke();
      }}
      onPointerOver={() => (document.body.style.cursor = "pointer")}
      onPointerOut={() => (document.body.style.cursor = "")}
    >
      <capsuleGeometry args={[0.72, 2.1, 4, 12]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
    </mesh>
  );
}

// Keeps someone's name tag, which is a button on the page, at a point in the scene.
function Anchor({ tag, at }: { tag: () => HTMLElement | null | undefined; at: [number, number, number] }) {
  const point = useRef<THREE.Group>(null);
  const seen = useMemo(() => new THREE.Vector3(), []);
  const last = useRef("");

  useFrame(({ camera, size }) => {
    const node = tag();
    if (!node || !point.current) return;
    point.current.getWorldPosition(seen).project(camera);
    const place = `${(((seen.x + 1) / 2) * size.width).toFixed(1)}px ${(((1 - seen.y) / 2) * size.height).toFixed(1)}px`;
    if (place !== last.current) {
      node.style.translate = place;
      last.current = place;
    }
  });

  return <group ref={point} position={at} />;
}
