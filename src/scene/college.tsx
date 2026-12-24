import { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Clay } from "../figure/kit";

// The main building of IIT Kharagpur as a small model, after photographs of its front: the white
// frame with its row of tall pillars and the institute's name across the top, the porch in front,
// the tower behind on the left with its stair block and open top, a wing to each side, and the
// round lawn with the bust in front, with a little snow on it.
// One unit is half the width of the frame; the front faces +z and the ground is at y = 0.

type Solid = THREE.BufferGeometry;

// A block: how wide, tall and deep it is, and where the middle of its base is.
function block(wide: number, tall: number, deep: number, x: number, y: number, z: number): Solid {
  return new THREE.BoxGeometry(wide, tall, deep).translate(x, y + tall / 2, z);
}
// A block that stands on the ground. The planet is round, so the ground falls away from under a
// building: what stands on it goes on down this far, and reaches it everywhere.
const UNDER = 0.36;
function standing(wide: number, tall: number, deep: number, x: number, z: number): Solid {
  return block(wide, tall + UNDER, deep, x, -UNDER, z);
}
// A ball, squashed to a size.
function ball(wide: number, tall: number, deep: number, x: number, y: number, z: number): Solid {
  return new THREE.SphereGeometry(0.5, 16, 12).scale(wide, tall, deep).translate(x, y, z);
}
