import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Clay } from "../figure/kit";
import { DISPLAY_FACE } from "./atlas";

// The main building of IIT Kharagpur as a small model, after photographs of its front: the white
// frame with its row of tall pillars and the institute's name across the top, the porch in front,
// the tower behind on the left with its stair block and open top, a wing to each side, and the
// round lawn with the bust in front. For Christmas its windows are lit, there is snow on its roofs
// and a wreath on the tower, and its name is on a board on the roof.
// One unit is half the width of the frame; the front faces +z and the ground is at y = 0.

type Solid = THREE.BufferGeometry;

// A block: how wide, tall and deep it is, and where the middle of its base is.
function block(wide: number, tall: number, deep: number, x: number, y: number, z: number): Solid {
  return new THREE.BoxGeometry(wide, tall, deep).translate(x, y + tall / 2, z);
}
// A block that stands on the ground. The planet is round, so the ground falls away from under a
// building: what stands on it goes on down this far, and reaches it everywhere.
const UNDER = 0.44;
function standing(wide: number, tall: number, deep: number, x: number, z: number): Solid {
  return block(wide, tall + UNDER, deep, x, -UNDER, z);
}
// A ball, squashed to a size.
function ball(wide: number, tall: number, deep: number, x: number, y: number, z: number): Solid {
  return new THREE.SphereGeometry(0.5, 16, 12).scale(wide, tall, deep).translate(x, y, z);
}

// Where the front of the frame is, and of the wall set back behind its pillars.
const FRONT = 0.35;
const RECESS = 0.21;
// The tower, and the stair block beside it.
const TOWER = { x: -0.588, z: -0.2, wide: 0.35, tall: 2 };
const STAIR = { x: -0.85, z: -0.17, wide: 0.405, deep: 0.36, tall: 1.57 };
// How tall the flagpole on the roof is, and where on the roof the board with the college's name
// stands: between the tower and the flag, at the front.
const POLE = 0.74;
const BOARD = { x: 0.13, y: 1.34, z: 0.26, wide: 1.04, tall: 0.29 };

function build() {
  const white: Solid[] = [];
  const shade: Solid[] = [];
  const tan: Solid[] = [];
  const porch: Solid[] = [];
  const glass: Solid[] = [];
  const green: Solid[] = [];
  const bed: Solid[] = [];
  const red: Solid[] = [];
  const gold: Solid[] = [];
  const snow: Solid[] = [];
  const bronze: Solid[] = [];

  // The frame: the body of the building, a block to each side of the pillars, the band across
  // the top, an edge that stands a little proud all round, and the roof.
  white.push(standing(2, 1.1, 0.56, 0, -0.07));
  white.push(block(2, 0.16, 0.16, 0, 0.94, 0.29));
  white.push(block(2.06, 0.035, 0.78, 0, 1.1, 0.01));
  snow.push(ball(1.94, 0.1, 0.68, 0, 1.14, 0.01));
  for (const side of [-1, 1]) {
    white.push(standing(0.36, 1.1, 0.14, side * 0.82, 0.28));
    white.push(standing(0.05, 1.1, 0.06, side * 0.995, 0.36));
    // A strip of windows up each side block
    tan.push(block(0.11, 0.94, 0.008, side * 0.82, 0.06, FRONT + 0.004));
    for (const y of [0.16, 0.41, 0.66, 0.91]) glass.push(block(0.07, 0.11, 0.008, side * 0.82, y - 0.055, FRONT + 0.008));
  }

  // Six pillars, and the wall behind them with three floors of windows.
  shade.push(block(1.28, 0.6, 0.012, 0, 0.34, RECESS + 0.004));
  for (let bay = 0; bay < 7; bay++) {
    const x = -0.64 + (1.28 * (bay + 0.5)) / 7;
    for (const y of [0.45, 0.64, 0.83]) glass.push(block(0.085, 0.11, 0.01, x, y - 0.055, RECESS + 0.012));
    if (bay) white.push(block(0.05, 0.6, 0.06, -0.64 + (1.28 * bay) / 7, 0.34, 0.32));
  }

  // The porch, with its five openings and its plants along the top.
  porch.push(standing(1.48, 0.34, 0.27, 0, FRONT + 0.135));
  tan.push(block(1.52, 0.02, 0.3, 0, 0.34, FRONT + 0.14));
  for (let opening = -2; opening <= 2; opening++) glass.push(block(0.15, 0.2, 0.008, opening * 0.21, 0.03, FRONT + 0.272));
  for (let plant = 0; plant < 9; plant++) {
    const x = -0.64 + plant * 0.16;
    green.push(ball(0.075, 0.07, 0.07, x, 0.39, FRONT + 0.22));
    (plant % 2 ? red : gold).push(ball(0.028, 0.028, 0.028, x + 0.02, 0.425, FRONT + 0.235));
  }

  // The tower: a tall plain shaft, a ledge, and the open top under its flat roof.
  white.push(standing(TOWER.wide, TOWER.tall, TOWER.wide, TOWER.x, TOWER.z));
  white.push(block(0.4, 0.02, 0.4, TOWER.x, TOWER.tall, TOWER.z));
  shade.push(block(0.25, 0.1, 0.25, TOWER.x, TOWER.tall + 0.02, TOWER.z));
  for (const x of [-0.16, 0.16]) {
    for (const z of [-0.16, 0.16]) white.push(block(0.03, 0.1, 0.03, TOWER.x + x, TOWER.tall + 0.02, TOWER.z + z));
  }
  tan.push(block(0.42, 0.028, 0.42, TOWER.x, TOWER.tall + 0.12, TOWER.z));
  snow.push(ball(0.36, 0.07, 0.36, TOWER.x, TOWER.tall + 0.15, TOWER.z));

  // A wreath high on the tower, with a red bow.
  const face = TOWER.z + TOWER.wide / 2;
  green.push(new THREE.TorusGeometry(0.085, 0.032, 10, 28).translate(TOWER.x, 1.64, face + 0.012));
  for (const side of [-1, 1]) red.push(ball(0.07, 0.05, 0.04, TOWER.x + side * 0.038, 1.548, face + 0.045));
  gold.push(ball(0.03, 0.03, 0.03, TOWER.x, 1.548, face + 0.06));

  // The stair block beside it, lower, with small windows and a balcony at each landing.
  white.push(standing(STAIR.wide, STAIR.tall, STAIR.deep, STAIR.x, STAIR.z));
  white.push(block(STAIR.wide + 0.025, 0.02, STAIR.deep + 0.025, STAIR.x, STAIR.tall, STAIR.z));
  for (const y of [1.44, 1.31, 1.18]) glass.push(block(0.12, 0.035, 0.008, -0.93, y, STAIR.z + STAIR.deep / 2 + 0.002));
  for (const y of [1.42, 1.18, 0.94, 0.7]) {
    white.push(block(0.06, 0.02, 0.2, -1.08, y, STAIR.z));
    white.push(block(0.012, 0.05, 0.2, -1.105, y, STAIR.z));
  }

  // The wings: two floors, each with a row of windows in a band.
  for (const side of [-1, 1]) {
    white.push(standing(0.3, 0.56, 0.55, side * 1.15, -0.025));
    white.push(block(0.33, 0.025, 0.59, side * 1.16, 0.56, -0.025));
    snow.push(ball(0.24, 0.05, 0.4, side * 1.16, 0.59, -0.03));
    for (const y of [0.14, 0.4]) {
      tan.push(block(0.3, 0.14, 0.006, side * 1.15, y - 0.07, 0.253));
      for (const x of [1.06, 1.15, 1.24]) glass.push(block(0.055, 0.085, 0.008, side * x, y - 0.0425, 0.258));
    }
  }

  // The round lawn in front, a low bed with flowers round the bust in its middle.
  const LAWN = 0.94;
  bed.push(new THREE.CylinderGeometry(0.21, 0.21, 0.02 + UNDER, 32).translate(0, 0.01 - UNDER / 2, LAWN));
  shade.push(new THREE.TorusGeometry(0.21, 0.018, 8, 32).rotateX(Math.PI / 2).translate(0, 0.018, LAWN));
  shade.push(block(0.05, 0.1, 0.05, 0, 0.02, LAWN));
  bronze.push(ball(0.066, 0.075, 0.066, 0, 0.155, LAWN));
  for (let flower = 0; flower < 10; flower++) {
    const turn = (flower / 10) * Math.PI * 2;
    (flower % 2 ? red : gold).push(ball(0.04, 0.036, 0.04, Math.sin(turn) * 0.13, 0.035, LAWN + Math.cos(turn) * 0.13));
  }

  // Small trees by the wings, with snow on their tips. The ground is lower out there.
  for (const [x, z] of [
    [-1.24, 0.5],
    [1.1, 0.5],
    [1.36, 0.46],
  ]) {
    green.push(new THREE.ConeGeometry(0.1, 0.42, 16).translate(x, 0.05, z));
    snow.push(new THREE.ConeGeometry(0.042, 0.13, 16).translate(x, 0.21, z));
  }

  // The flagpole on the roof.
  shade.push(new THREE.CylinderGeometry(0.011, 0.011, POLE, 8).translate(0.76, 1.135 + POLE / 2, 0));

  const merged = (solids: Solid[]) => mergeGeometries(solids.map((solid) => (solid.index ? solid.toNonIndexed() : solid)));
  return {
    white: merged(white),
    shade: merged(shade),
    tan: merged(tan),
    porch: merged(porch),
    glass: merged(glass),
    green: merged(green),
    bed: merged(bed),
    red: merged(red),
    gold: merged(gold),
    snow: merged(snow),
    bronze: merged(bronze),
  };
}

// Words on a strip, as a picture to lay on the building. With no paper, only the letters show.
function lettering(text: string, ink: string, paper: string | null, style: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  if (paper) {
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, 1024, 64);
  }
  ctx.fillStyle = ink;
  ctx.font = `${style} 46px "Nunito Variable", system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 512, 35, 984);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

// Whether the card's display face is ready to draw with. A picture painted before it is ready gets
// another face, so whoever paints one paints it again when this turns true.
export function useDisplayFace() {
  const [ready, setReady] = useState(() => document.fonts.check(DISPLAY_FACE));
  useEffect(() => {
    if (ready) return;
    let live = true;
    const done = () => live && setReady(true);
    document.fonts.load(DISPLAY_FACE).then(done, done);
    return () => {
      live = false;
    };
  }, [ready]);
  return ready;
}

// The board with the college's name: red letters on cream.
function paintBoard() {
  const canvas = document.createElement("canvas");
  canvas.width = 880;
  canvas.height = 240;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff7e6";
  ctx.fillRect(0, 0, 880, 240);
  ctx.fillStyle = "#c63a32";
  ctx.font = `${DISPLAY_FACE.replace("100px", "118px")}, "Nunito Variable", system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("IIT Kharagpur", 440, 128, 810);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

// A flag's picture. Both are three wide to two tall.
function paintFlag(kind: "india" | "japan") {
  const canvas = document.createElement("canvas");
  canvas.width = 192;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 192, 128);
  if (kind === "japan") {
    ctx.fillStyle = "#bc002d";
    ctx.beginPath();
    ctx.arc(96, 64, 38.4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Saffron, white and green, with the wheel of twenty-four spokes in navy on the white.
    ctx.fillStyle = "#ff9933";
    ctx.fillRect(0, 0, 192, 128 / 3);
    ctx.fillStyle = "#138808";
    ctx.fillRect(0, (128 * 2) / 3, 192, 128 / 3);
    ctx.strokeStyle = "#000080";
    ctx.fillStyle = "#000080";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(96, 64, 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1;
    for (let spoke = 0; spoke < 24; spoke++) {
      const turn = (spoke / 24) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(96, 64);
      ctx.lineTo(96 + Math.cos(turn) * 15, 64 + Math.sin(turn) * 15);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(96, 64, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

// The cloth of a flag, flying from its left edge with a ripple in it.
function buildCloth() {
  const cloth = new THREE.PlaneGeometry(1.5, 1, 14, 1).translate(0.75, 0, 0);
  const position = cloth.getAttribute("position");
  for (let i = 0; i < position.count; i++) {
    const along = position.getX(i) / 1.5;
    position.setZ(i, Math.sin(along * 7.5) * 0.09 * along);
  }
  cloth.computeVertexNormals();
  return cloth;
}

// A flag flying at a height, from a pole that is drawn if `pole` is its height.
export function Flag({ kind, size = 0.2, pole }: { kind: "india" | "japan"; size?: number; pole?: number }) {
  const picture = useMemo(() => paintFlag(kind), [kind]);
  const cloth = useMemo(buildCloth, []);
  return (
    <group>
      {pole !== undefined && (
        <>
          <mesh castShadow position={[0, pole / 2, 0]}>
            <cylinderGeometry args={[0.014, 0.018, pole, 10]} />
            <Clay color="#f3ead8" roughness={0.5} />
          </mesh>
          <mesh position={[0, pole + 0.012, 0]}>
            <sphereGeometry args={[0.03, 12, 10]} />
            <Clay color="#e9b949" roughness={0.35} clearcoat={0.6} />
          </mesh>
        </>
      )}
      <mesh castShadow geometry={cloth} position={[0.012, (pole ?? 0) - size * 0.56, 0]} scale={size}>
        <meshStandardMaterial map={picture} roughness={0.8} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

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

// A cherry tree in blossom.
export function Sakura() {
  return (
    <group>
      <mesh castShadow position={[0, 0.1, 0]} rotation={[0, 0, 0.08]}>
        <cylinderGeometry args={[0.03, 0.048, 0.34, 10]} />
        <Clay color="#6b4a36" roughness={0.85} clearcoat={0} />
      </mesh>
      {[
        [0, 0.42, 0, 0.2],
        [-0.14, 0.33, 0.04, 0.14],
        [0.14, 0.35, -0.03, 0.15],
        [0.02, 0.32, 0.13, 0.13],
        [-0.02, 0.34, -0.13, 0.13],
      ].map(([x, y, z, radius], index) => (
        <mesh key={index} castShadow position={[x, y, z]}>
          <sphereGeometry args={[radius, 16, 12]} />
          <Clay color={index % 2 ? "#ffc3d8" : "#f7a3c2"} roughness={0.8} clearcoat={0.05} />
        </mesh>
      ))}
    </group>
  );
}

export function College() {
  const parts = useMemo(build, []);
  const name = useMemo(() => lettering("INDIAN  INSTITUTE  OF  TECHNOLOGY", "#3a3530", null, "800"), []);
  const motto = useMemo(() => lettering("Dedicated to the service of the Nation", "#4a3a30", "#f1e6d2", "italic 700"), []);
  const face = useDisplayFace();
  const board = useMemo(paintBoard, [face]);
  useEffect(() => () => board.dispose(), [board]);

  return (
    <group>
      <mesh castShadow receiveShadow geometry={parts.white}>
        <Clay color="#fbf7ee" roughness={0.6} clearcoat={0.1} />
      </mesh>
      <mesh receiveShadow geometry={parts.shade}>
        <Clay color="#e6decd" roughness={0.7} clearcoat={0} />
      </mesh>
      <mesh geometry={parts.tan}>
        <Clay color="#c9a87e" roughness={0.75} clearcoat={0} />
      </mesh>
      <mesh castShadow receiveShadow geometry={parts.porch}>
        <Clay color="#cb8d6c" roughness={0.75} clearcoat={0} />
      </mesh>
      {/* The windows are lit */}
      <mesh geometry={parts.glass}>
        <meshStandardMaterial color="#ffd27a" emissive="#ffae42" emissiveIntensity={0.55} roughness={0.4} />
      </mesh>
      <mesh castShadow geometry={parts.green}>
        <Clay color="#3f8c5d" roughness={0.85} clearcoat={0} />
      </mesh>
      <mesh receiveShadow geometry={parts.bed}>
        <meshStandardMaterial color="#95d184" roughness={0.95} />
      </mesh>
      <mesh geometry={parts.red}>
        <Clay color="#e0483e" roughness={0.6} />
      </mesh>
      <mesh geometry={parts.gold}>
        <Clay color="#f6c443" roughness={0.6} />
      </mesh>
      <mesh geometry={parts.bronze}>
        <Clay color="#6b4a36" roughness={0.45} clearcoat={0.4} />
      </mesh>
      <mesh geometry={parts.snow}>
        <meshStandardMaterial color="#fffdf8" roughness={1} />
      </mesh>

      {/* The institute's name across the top of the frame, and the motto over the porch */}
      <mesh position={[0, 1.02, 0.3725]}>
        <planeGeometry args={[1.16, 0.0725]} />
        <meshStandardMaterial map={name} transparent roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.275, FRONT + 0.2725]}>
        <planeGeometry args={[0.8, 0.05]} />
        <meshStandardMaterial map={motto} roughness={0.8} />
      </mesh>

      {/* The college's name, on a board that stands on the roof */}
      <group position={[BOARD.x, BOARD.y, BOARD.z]}>
        <mesh castShadow>
          <boxGeometry args={[BOARD.wide, BOARD.tall, 0.03]} />
          <Clay color="#4a1714" roughness={0.6} clearcoat={0} />
        </mesh>
        <mesh position={[0, 0, 0.0165]}>
          <planeGeometry args={[BOARD.wide - 0.02, BOARD.tall - 0.02]} />
          <meshStandardMaterial map={board} roughness={0.8} />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh key={side} castShadow position={[side * 0.4, -BOARD.tall / 2 - 0.03, -0.03]}>
            <boxGeometry args={[0.03, 0.08, 0.03]} />
            <Clay color="#e6decd" roughness={0.7} clearcoat={0} />
          </mesh>
        ))}
      </group>

      {/* The national flag, from the pole on the roof */}
      <group position={[0.76, 1.135 + POLE, 0]}>
        <Flag kind="india" size={0.34} />
      </group>
    </group>
  );
}
