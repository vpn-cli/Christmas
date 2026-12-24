import { useMemo } from "react";
import * as THREE from "three";
import { Clay } from "../figure/kit";
import { Flag, displayFace, paintBoard } from "./college";
import { RADIUS } from "./places";
import { UNDER, ball, block, joined, standing, type Solid } from "./solids";

// The main building of the Institute of Science Tokyo, at Ōokayama, as a small model, after
// photographs of its front. In the middle a cream block, with two rows of windows in five bays set
// back into it and a pair of windows on every floor to each side; the rough stone porch with its
// five round arches; the clock tower, which steps in twice on its way up and has four arched
// openings at the top; and the long low wings, each with a taller end. In front are the walk, with
// its boards and yellow line, and the cherry trees along it. The wings are shorter here than they
// are. For Christmas its windows are lit, there is snow on its roofs and a wreath over the porch.
// The front faces +z, and the ground is at y = 0.

// How large it is on the planet.
export const TOKYO_SIZE = 1.12;

const BODY = { wide: 1, tall: 0.6, deep: 0.42 };
// The front of the block, and of the wall that is set back into it.
const FRONT = 0.245;
const RECESS = 0.21;
// The part that is set back: its sides, its foot and its top.
const BAYS = { half: 0.247, foot: 0.24, top: 0.505 };
const PORCH = { half: 0.345, tall: 0.24, front: 0.43 };
const ARCH = { apart: 0.124, half: 0.041, spring: 0.112 };
const TOWER = { z: -0.03, wide: 0.28, shoulder: 1.08, upper: 0.242, neck: 1.225, top: 1.285 };
const CLOCK = 0.985;
const POLE = 0.3;
const BOARD = { wide: 0.94, tall: 0.214 };

// The ground in front, which falls away as the planet does.
const GROUND = RADIUS / TOKYO_SIZE;
const fall = (x: number, z: number) => Math.sqrt(GROUND * GROUND - x * x - z * z) - GROUND;

// A strip laid on the ground, from the porch out toward the friends.
function laid(wide: number, x: number, from: number, to: number, lift: number): Solid {
  const strip = new THREE.PlaneGeometry(wide, to - from, 2, 10).rotateX(-Math.PI / 2).translate(x, 0, (from + to) / 2);
  const position = strip.getAttribute("position");
  for (let i = 0; i < position.count; i++) {
    position.setY(i, fall(position.getX(i), position.getZ(i)) + 0.03 + lift);
  }
  strip.computeVertexNormals();
  return strip;
}

// A round-headed opening, as a path.
function arch<Shape extends THREE.Path>(path: Shape, x: number, half: number, foot: number, spring: number) {
  path.moveTo(x - half, foot);
  path.lineTo(x - half, spring);
  path.absarc(x, spring, half, Math.PI, 0, true);
  path.lineTo(x + half, foot);
  path.closePath();
  return path;
}

// Snow lying on a flat roof: an even layer, and a little heaped in the middle.
const drift = (wide: number, deep: number, x: number, y: number, z: number) => [
  block(wide, 0.014, deep, x, y, z),
  ball(wide * 0.86, 0.05, deep * 0.8, x, y + 0.01, z),
];

function build() {
  const cream: Solid[] = [];
  const pale: Solid[] = [];
  const dark: Solid[] = [];
  const stone: Solid[] = [];
  const glass: Solid[] = [];
  const shadow: Solid[] = [];
  const snow: Solid[] = [];
  const walk: Solid[] = [];
  const boards: Solid[] = [];
  const line: Solid[] = [];
  const green: Solid[] = [];
  const fir: Solid[] = [];
  const red: Solid[] = [];
  const gold: Solid[] = [];
  const blossom: Solid[] = [];
  const blush: Solid[] = [];
  const bark: Solid[] = [];

  // Two tall windows side by side, on a wall that looks the way it is turned: `x` is along that wall
  // and `z` is out from it.
  const pair = (x: number, y: number, z: number, wide = 0.03, tall = 0.056, gap = 0.021, turn = 0) => {
    for (const side of [-1, 1]) {
      shadow.push(block(wide + 0.008, tall + 0.008, 0.004, x + side * gap, y - tall / 2 - 0.004, z + 0.001).rotateY(turn));
      glass.push(block(wide, tall, 0.006, x + side * gap, y - tall / 2, z + 0.002).rotateY(turn));
    }
  };

  // The block in the middle: its body, and the front laid over it round the part that is set back.
  cream.push(standing(BODY.wide, BODY.tall, BODY.deep, 0, 0));
  const thick = FRONT - RECESS;
  const cheek = BODY.wide / 2 - BAYS.half;
  for (const side of [-1, 1]) {
    cream.push(standing(cheek, BODY.tall, thick, side * (BAYS.half + cheek / 2), RECESS + thick / 2));
    for (const y of [0.455, 0.327, 0.2, 0.076]) pair(side * 0.372, y, FRONT);
  }
  cream.push(block(BAYS.half * 2, BODY.tall - BAYS.top, thick, 0, BAYS.top, RECESS + thick / 2));
  cream.push(standing(BAYS.half * 2, BAYS.foot, thick, 0, RECESS + thick / 2));
  // The five bays, between piers.
  const bay = (BAYS.half * 2) / 5;
  for (let index = 0; index < 5; index++) {
    const x = (index - 2) * bay;
    for (const y of [0.455, 0.327]) pair(x, y, RECESS);
    pale.push(block(0.036, 0.02, 0.012, x, 0.382, RECESS + 0.004));
    if (index) pale.push(block(0.016, BAYS.top - BAYS.foot, 0.024, x - bay / 2, BAYS.foot, RECESS + 0.012));
  }
  // The dark line of the eaves, and snow on the roof.
  dark.push(block(BODY.wide + 0.03, 0.017, BODY.deep + thick + 0.03, 0, BODY.tall, thick / 2));
  snow.push(...drift(BODY.wide + 0.014, BODY.deep + thick + 0.014, 0, BODY.tall + 0.017, thick / 2));

  // The porch: a front of rough stone with five round arches, its sides and its roof.
  const front = new THREE.Shape();
  front.moveTo(-PORCH.half, -0.1);
  front.lineTo(-PORCH.half, PORCH.tall);
  front.lineTo(PORCH.half, PORCH.tall);
  front.lineTo(PORCH.half, -0.1);
  front.closePath();
  for (let index = -2; index <= 2; index++) {
    const x = index * ARCH.apart;
    front.holes.push(arch(new THREE.Path(), x, ARCH.half, -0.09, ARCH.spring));
    // The doors inside, lit.
    glass.push(
      new THREE.ShapeGeometry(arch(new THREE.Shape(), x, 0.027, 0.006, ARCH.spring - 0.012), 10).translate(0, 0, FRONT + 0.008)
    );
  }
  stone.push(new THREE.ExtrudeGeometry(front, { depth: 0.045, bevelEnabled: false, curveSegments: 12 }).translate(0, 0, PORCH.front - 0.045));
  shadow.push(block(PORCH.half * 2 - 0.02, 0.2, 0.004, 0, 0, FRONT + 0.003));
  for (const side of [-1, 1]) {
    stone.push(standing(0.045, PORCH.tall, PORCH.front - FRONT, side * (PORCH.half - 0.0225), (PORCH.front + FRONT) / 2));
  }
  stone.push(block(PORCH.half * 2, 0.03, PORCH.front - FRONT, 0, PORCH.tall - 0.03, (PORCH.front + FRONT) / 2));
  dark.push(block(PORCH.half * 2 + 0.024, 0.014, PORCH.front - FRONT + 0.012, 0, PORCH.tall, (PORCH.front + FRONT) / 2 + 0.006));
  snow.push(...drift(PORCH.half * 2 + 0.01, PORCH.front - FRONT, 0, PORCH.tall + 0.014, (PORCH.front + FRONT) / 2));
  pale.push(standing(PORCH.half * 2 + 0.05, 0.012, 0.09, 0, PORCH.front + 0.03));
  pale.push(standing(PORCH.half * 2, 0.014, PORCH.front - FRONT, 0, (PORCH.front + FRONT) / 2));

  // A wreath over the middle arch, with a red bow.
  green.push(new THREE.TorusGeometry(0.03, 0.0125, 8, 22).translate(0, 0.196, PORCH.front + 0.012));
  for (const side of [-1, 1]) red.push(ball(0.028, 0.02, 0.018, side * 0.015, 0.166, PORCH.front + 0.024));
  gold.push(ball(0.013, 0.013, 0.013, 0, 0.166, PORCH.front + 0.031));

  // The clock tower. It steps in at its shoulders, and again under its flat top.
  const face = TOWER.z + TOWER.wide / 2;
  cream.push(block(TOWER.wide, TOWER.shoulder - BODY.tall, TOWER.wide, 0, BODY.tall, TOWER.z));
  cream.push(block(TOWER.upper, TOWER.neck - TOWER.shoulder, TOWER.upper, 0, TOWER.shoulder, TOWER.z));
  cream.push(block(TOWER.upper - 0.034, TOWER.top - TOWER.neck, TOWER.upper - 0.034, 0, TOWER.neck, TOWER.z));
  for (const side of [-1, 1]) {
    // A buttress runs up each side, and stops a little below the shoulders.
    cream.push(block(0.03, TOWER.shoulder - BODY.tall - 0.05, 0.16, side * (TOWER.wide / 2 + 0.01), BODY.tall, TOWER.z));
    shadow.push(block(0.011, 0.034, 0.006, side * 0.1, CLOCK - 0.034, face + 0.001));
  }
  snow.push(...drift(TOWER.upper - 0.03, TOWER.upper - 0.03, 0, TOWER.top, TOWER.z));
  // A strip is set into its front below the clock, with a pair of windows on each floor.
  pale.push(block(0.088, CLOCK - BODY.tall - 0.05, 0.006, 0, BODY.tall, face + 0.001));
  pair(0, 0.87, face + 0.004, 0.024, 0.062, 0.018);
  // Four arched openings at the top, on every side.
  const lofty = [-1.5, -0.5, 0.5, 1.5].map((step) =>
    new THREE.ShapeGeometry(arch(new THREE.Shape(), step * 0.044, 0.012, TOWER.shoulder + 0.03, TOWER.shoulder + 0.092), 8)
  );
  for (let turn = 0; turn < 4; turn++) {
    for (const opening of lofty) {
      glass.push(opening.clone().translate(0, 0, TOWER.upper / 2 + 0.002).rotateY((turn * Math.PI) / 2).translate(0, 0, TOWER.z));
    }
  }
  dark.push(new THREE.CylinderGeometry(0.006, 0.006, POLE, 8).translate(0, TOWER.top + POLE / 2, TOWER.z));

  // The wings: three floors of windows, and a taller block at each end that stands forward.
  for (const side of [-1, 1]) {
    cream.push(standing(0.42, 0.43, 0.3, side * 0.7, -0.05));
    dark.push(block(0.42, 0.014, 0.33, side * 0.7, 0.43, -0.05));
    snow.push(...drift(0.4, 0.31, side * 0.69, 0.444, -0.05));
    for (const x of [0.548, 0.64, 0.732, 0.824]) {
      for (const y of [0.35, 0.225, 0.1]) pair(side * x, y, 0.1, 0.026, 0.05, 0.018);
    }
    cream.push(standing(0.19, 0.485, 0.42, side * 0.985, -0.01));
    dark.push(block(0.21, 0.014, 0.44, side * 0.985, 0.485, -0.01));
    snow.push(...drift(0.194, 0.424, side * 0.985, 0.499, -0.01));
    for (const y of [0.4, 0.27, 0.14]) {
      pair(side * 0.985, y, 0.2, 0.034, 0.056, 0.03);
      for (const along of [-0.12, 0, 0.12]) pair(along + side * 0.01, y, 1.08, 0.028, 0.056, 0.02, (side * Math.PI) / 2);
    }
  }

  // The walk up to the porch: pale stone in the middle with a yellow line on it, and boards beside it.
  walk.push(laid(0.2, 0, PORCH.front, 0.98, 0.012));
  line.push(laid(0.014, 0.03, PORCH.front + 0.06, 0.98, 0.016));
  for (const side of [-1, 1]) boards.push(laid(0.17, side * 0.185, PORCH.front + 0.02, 0.98, 0.009));

  // Tall cedars in front of the wings, with snow on them.
  for (const [x, z, tall] of [
    [-0.66, 0.34, 0.5],
    [0.68, 0.34, 0.46],
    [-0.93, 0.42, 0.36],
    [0.94, 0.4, 0.38],
  ]) {
    const foot = fall(x, z);
    bark.push(new THREE.CylinderGeometry(0.014, 0.017, 0.14, 8).translate(x, foot + 0.05, z));
    for (let tier = 0; tier < 3; tier++) {
      const wide = 0.125 - tier * 0.032;
      const high = tall * 0.44;
      const y = foot + 0.08 + tall * (0.2 + tier * 0.25);
      fir.push(new THREE.ConeGeometry(wide, high, 14).translate(x, y, z));
      snow.push(new THREE.ConeGeometry(wide * 0.42, high * 0.4, 14).translate(x, y + high * 0.31, z));
    }
  }

  // The cherry trees along the walk.
  for (const [x, z, size] of [
    [-0.4, 0.62, 1],
    [0.42, 0.6, 0.94],
    [-0.42, 0.9, 0.9],
    [0.41, 0.9, 1],
  ]) {
    const foot = fall(x, z);
    bark.push(new THREE.CylinderGeometry(0.014, 0.024, 0.2, 8).translate(x, foot + 0.08, z));
    [
      [0, 0.235, 0, 0.2],
      [-0.075, 0.19, 0.02, 0.145],
      [0.075, 0.2, -0.02, 0.15],
      [0.01, 0.185, 0.07, 0.135],
      [-0.01, 0.195, -0.07, 0.135],
    ].forEach(([dx, y, dz, wide], index) => {
      (index % 2 ? blossom : blush).push(
        ball(wide * size, wide * size * 0.86, wide * size, x + dx * size, foot + y * size, z + dz * size)
      );
    });
  }

  return {
    cream: joined(cream),
    pale: joined(pale),
    dark: joined(dark),
    stone: joined(stone),
    glass: joined(glass),
    shadow: joined(shadow),
    snow: joined(snow),
    walk: joined(walk),
    boards: joined(boards),
    line: joined(line),
    green: joined(green),
    fir: joined(fir),
    red: joined(red),
    gold: joined(gold),
    blossom: joined(blossom),
    blush: joined(blush),
    bark: joined(bark),
  };
}

// The porch's stones: rough blocks in greys and mauves, laid in courses.
function paintStone() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#7d6b6b";
  ctx.fillRect(0, 0, 256, 256);
  const tones = ["#a08f8c", "#8f7c7d", "#b0a097", "#97868a", "#a7948a", "#877477"];
  const courses = 8;
  let next = 5;
  for (let course = 0; course < courses; course++) {
    const tall = 256 / courses;
    // Each course starts at another place, and wraps round, so the picture can be repeated.
    let x = (course % 2) * -22;
    while (x < 256) {
      next = (next * 31 + 7) % 97;
      const wide = 34 + (next % 5) * 7;
      ctx.fillStyle = tones[next % tones.length];
      ctx.fillRect(x + 1.5, course * tall + 1.5, wide - 3, tall - 3);
      x += wide;
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  // The stones are measured on the building: one picture to a third of its width.
  texture.repeat.set(3, 3);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// The clock on the tower: a pale square with its twelve marks. It is twenty-five past twelve.
function paintClock() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#f7efdd";
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = "#3a2c28";
  ctx.lineWidth = 5;
  ctx.strokeRect(2.5, 2.5, 123, 123);
  ctx.translate(64, 64);
  ctx.lineCap = "round";
  for (let hour = 0; hour < 12; hour++) {
    ctx.lineWidth = hour % 3 ? 5 : 8;
    ctx.beginPath();
    ctx.moveTo(0, -48);
    ctx.lineTo(0, -41);
    ctx.stroke();
    ctx.rotate(Math.PI / 6);
  }
  const hand = (turn: number, long: number, wide: number) => {
    ctx.lineWidth = wide;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.sin(turn) * long, -Math.cos(turn) * long);
    ctx.stroke();
  };
  hand(((12 + 25 / 60) / 12) * Math.PI * 2, 24, 9);
  hand((25 / 60) * Math.PI * 2, 36, 6);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function ScienceTokyo() {
  const parts = useMemo(build, []);
  const stone = useMemo(paintStone, []);
  const clock = useMemo(paintClock, []);
  const board = useMemo(
    () =>
      paintBoard((ctx) => {
        ctx.font = displayFace(56);
        ctx.fillText("Institute of", 440, 52, 810);
        ctx.font = displayFace(122);
        ctx.fillText("Science Tokyo", 440, 150, 830);
      }),
    []
  );

  return (
    <group>
      <mesh castShadow receiveShadow geometry={parts.cream}>
        <Clay color="#f6ead2" roughness={0.7} clearcoat={0} />
      </mesh>
      <mesh receiveShadow geometry={parts.pale}>
        <Clay color="#fbf4e4" roughness={0.7} clearcoat={0} />
      </mesh>
      <mesh castShadow geometry={parts.dark}>
        <Clay color="#5b4a45" roughness={0.75} clearcoat={0} />
      </mesh>
      <mesh castShadow receiveShadow geometry={parts.stone}>
        <meshStandardMaterial map={stone} roughness={0.9} />
      </mesh>
      {/* The windows are lit */}
      <mesh geometry={parts.glass}>
        <meshStandardMaterial color="#ffd27a" emissive="#ffae42" emissiveIntensity={0.55} roughness={0.4} />
      </mesh>
      <mesh geometry={parts.shadow}>
        <Clay color="#6b4b3c" roughness={0.8} clearcoat={0} />
      </mesh>
      <mesh geometry={parts.snow}>
        <meshStandardMaterial color="#fffdf8" roughness={1} />
      </mesh>
      <mesh receiveShadow geometry={parts.walk}>
        <Clay color="#efe3d3" roughness={0.9} clearcoat={0} />
      </mesh>
      <mesh receiveShadow geometry={parts.boards}>
        <Clay color="#b58c74" roughness={0.9} clearcoat={0} />
      </mesh>
      <mesh receiveShadow geometry={parts.line}>
        <Clay color="#f3bd3f" roughness={0.9} clearcoat={0} />
      </mesh>
      <mesh castShadow geometry={parts.green}>
        <Clay color="#3f8c5d" roughness={0.85} clearcoat={0} />
      </mesh>
      <mesh castShadow geometry={parts.fir}>
        <Clay color="#2f7a55" roughness={0.85} clearcoat={0} />
      </mesh>
      <mesh geometry={parts.red}>
        <Clay color="#e0483e" roughness={0.6} />
      </mesh>
      <mesh geometry={parts.gold}>
        <Clay color="#f6c443" roughness={0.6} />
      </mesh>
      <mesh castShadow geometry={parts.blossom}>
        <Clay color="#ffc3d8" roughness={0.8} clearcoat={0} />
      </mesh>
      <mesh castShadow geometry={parts.blush}>
        <Clay color="#f7a3c2" roughness={0.8} clearcoat={0} />
      </mesh>
      <mesh castShadow geometry={parts.bark}>
        <Clay color="#6b4a36" roughness={0.85} clearcoat={0} />
      </mesh>

      <mesh position={[0, CLOCK, TOWER.z + TOWER.wide / 2 + 0.003]}>
        <planeGeometry args={[0.092, 0.092]} />
        <meshStandardMaterial map={clock} roughness={0.8} />
      </mesh>

      {/* The institute's name, on a board that stands on the edge of the roof */}
      <group position={[0, BODY.tall + 0.03 + BOARD.tall / 2, FRONT - 0.03]}>
        <mesh castShadow>
          <boxGeometry args={[BOARD.wide, BOARD.tall, 0.026]} />
          <Clay color="#4a1714" roughness={0.6} clearcoat={0} />
        </mesh>
        <mesh position={[0, 0, 0.0145]}>
          <planeGeometry args={[BOARD.wide - 0.018, BOARD.tall - 0.018]} />
          <meshStandardMaterial map={board} roughness={0.8} />
        </mesh>
      </group>

      {/* The flag on the tower, where one flew when the building was new */}
      <group position={[0, TOWER.top + POLE, TOWER.z]}>
        <Flag kind="japan" size={0.24} />
      </group>
    </group>
  );
}
