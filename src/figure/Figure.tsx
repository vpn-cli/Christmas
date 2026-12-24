import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Clay, LEG, RunContext, STRIDE, StillContext, springTo, type Arm } from "./kit";
import { banded, denim, fade as buildFade, knit, rib, straw, stripes } from "./cloth";
import { EYE_X, EYE_Y, FLOOR, HIP, STRONG, type Hair, type Kit } from "./model";
import type { Look } from "./people";

// x, y, length and lean of each finger, then the thumb.
const FINGERS = [
  [-0.145, 0.2, 0.11, 0.2],
  [-0.05, 0.24, 0.14, 0.06],
  [0.05, 0.235, 0.13, -0.08],
  [0.145, 0.19, 0.1, -0.24],
  [-0.21, 0.03, 0.11, 0.85],
];

const SIDES = [-1, 1];

// The figure's size in the scene. Its soles stand at y = 0.
export const SIZE = 0.54;
// Where the shoulders are, across and up from the soles, and how long the two parts of an arm
// are: shoulder to elbow, and elbow to the middle of the hand.
export const SHOULDER = { x: 0.63 * SIZE, y: (-1.35 - FLOOR) * SIZE };
export const UPPER_ARM = 0.6 * SIZE;
export const FOREARM = 0.69 * SIZE;

// How long a wave lasts, in seconds.
const WAVE = 2.6;

const lerp = THREE.MathUtils.lerp;
