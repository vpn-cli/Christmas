import * as THREE from "three";

// Patterns for the figures' clothes, drawn on small canvases.

function finish(canvas: HTMLCanvasElement, repeatX: number, repeatY: number) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

// The jumper's wool, the band across its chest, the figure knitted into the band, and the narrow rows.
export type Knit = { base: string; band: string; figure: string; line: string };
export type Motif = "tree" | "flake" | "heart" | "mystery" | "plain";

// A Christmas jumper: one wide patterned band across the chest, with narrow rows above and below.
// One tile holds one motif; it repeats around the body. A plain one has no pattern at all, as a
// T-shirt has none.
export function knit({ base, band, figure: motif, line }: Knit, kind: Motif) {
  const width = 128;
  const height = 640;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, width, height);
  if (kind === "plain") return finish(canvas, 11, 1);

  // A row of knitted zigzag, two stitches thick.
  const zigzag = (y: number, color: string, tall = 20) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 9;
    ctx.lineJoin = "miter";
    ctx.beginPath();
    for (let x = -32; x <= width + 32; x += 32) {
      ctx.lineTo(x, y + tall);
      ctx.lineTo(x + 16, y);
    }
    ctx.stroke();
  };
  const dots = (y: number, color: string, size = 7) => {
    ctx.fillStyle = color;
    for (let x = 16; x < width; x += 32) ctx.fillRect(x - size / 2, y - size / 2, size, size);
  };
  const rule = (y: number, color: string, thick = 8) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, y, width, thick);
  };

  // Shoulders
  dots(118, line);
  zigzag(140, line);

  // The chest band
  const top = 205;
  const tall = 190;
  ctx.fillStyle = band;
  ctx.fillRect(0, top, width, tall);
  rule(top - 16, line);
  rule(top + tall + 8, line);
  dots(top + 20, motif, 8);
  dots(top + tall - 20, motif, 8);

  const cx = width / 2;
  const cy = top + tall / 2;
  ctx.fillStyle = motif;
  ctx.strokeStyle = motif;
  if (kind === "tree") {
    // Three tiers and a trunk, in steps as stitches would make them.
    for (const [y, half] of [
      [-44, 12],
      [-30, 22],
      [-16, 12],
      [-2, 30],
      [12, 18],
      [26, 38],
    ]) {
      ctx.fillRect(cx - half, cy + y, half * 2, 14);
    }
    ctx.fillRect(cx - 7, cy + 40, 14, 14);
  } else if (kind === "flake") {
    ctx.lineWidth = 9;
    ctx.lineCap = "square";
    for (let i = 0; i < 4; i++) {
      const angle = (i * Math.PI) / 4;
      const reach = i % 2 ? 30 : 44;
      ctx.beginPath();
      ctx.moveTo(cx - Math.cos(angle) * reach, cy - Math.sin(angle) * reach);
      ctx.lineTo(cx + Math.cos(angle) * reach, cy + Math.sin(angle) * reach);
      ctx.stroke();
    }
    for (const [x, y] of [
      [0, -44],
      [0, 44],
      [-44, 0],
      [44, 0],
    ]) {
      ctx.fillRect(cx + x - 9, cy + y - 9, 18, 18);
    }
  } else if (kind === "mystery") {
    // A question mark, for someone not yet known.
    ctx.font = "900 150px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    // The cloth is seen from outside, which turns the pattern round, so it is drawn back to front.
    ctx.save();
    ctx.translate(cx, cy + 8);
    ctx.scale(-1, 1);
    ctx.fillText("?", 0, 0);
    ctx.restore();
  } else {
    // A stepped heart.
    for (const [y, from, to] of [
      [-30, -34, -8],
      [-30, 8, 34],
      [-18, -42, 42],
      [-6, -42, 42],
      [6, -32, 32],
      [18, -22, 22],
      [30, -10, 10],
    ]) {
      ctx.fillRect(cx + from, cy + y, to - from, 13);
    }
  }

  // Waist
  zigzag(470, line);
  dots(512, line);

  return finish(canvas, 11, 1);
}

// Ribbing, for cuffs, hems and collars.
export function rib(color: string, repeat: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 32;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 32, 32);
  ctx.fillStyle = "rgba(0, 0, 0, 0.16)";
  ctx.fillRect(0, 0, 11, 32);
  return finish(canvas, repeat, 1);
}

// Two colours in bands. `along` is the direction the bands follow each other in.
export function stripes(a: string, b: string, repeat: number, along: "u" | "v") {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 32;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = a;
  ctx.fillRect(0, 0, 32, 32);
  ctx.fillStyle = b;
  if (along === "u") ctx.fillRect(0, 0, 16, 32);
  else ctx.fillRect(0, 0, 32, 16);
  return along === "u" ? finish(canvas, repeat, 1) : finish(canvas, 1, repeat);
}

// One colour with a narrow band of another near the bottom, as round a skirt's hem.
export function banded(color: string, band: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 8;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 8, 128);
  ctx.fillStyle = band;
  ctx.fillRect(0, 100, 8, 9);
  ctx.fillRect(0, 113, 8, 4);
  return finish(canvas, 1, 1);
}
