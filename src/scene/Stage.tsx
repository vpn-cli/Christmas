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
