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

// Washed denim, for one leg of a pair of jeans. Across the picture is round the leg, starting at
// its front, and down it is from the waist to the hem. The wash is palest down the front of the
// thigh and over the knee; there is a seam down each side, and a line of stitching above the hem.
export function denim(color: string) {
  const width = 128;
  const height = 256;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  const base = new THREE.Color(color);
  const tone = (toward: string, amount: number, alpha = 1) => {
    const mixed = base.clone().lerp(new THREE.Color(toward), amount);
    return `rgb(${Math.round(mixed.r * 255)} ${Math.round(mixed.g * 255)} ${Math.round(mixed.b * 255)} / ${alpha})`;
  };
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, width, height);

  // Darker toward the hem, where the cloth gathers.
  const down = ctx.createLinearGradient(0, 0, 0, height);
  down.addColorStop(0.5, tone("#1c2740", 0.16, 0));
  down.addColorStop(1, tone("#1c2740", 0.16, 0.9));
  ctx.fillStyle = down;
  ctx.fillRect(0, 0, width, height);

  // The pale wash, on the front and a little on the back. The front is at both edges of the picture.
  for (const [x, strength] of [
    [0, 0.8],
    [width, 0.8],
    [width / 2, 0.4],
  ]) {
    ctx.save();
    ctx.translate(x, height * 0.42);
    ctx.scale(1, 3.6);
    const wash = ctx.createRadialGradient(0, 0, 0, 0, 0, width * 0.24);
    wash.addColorStop(0, tone("#ffffff", 0.5, strength));
    wash.addColorStop(1, tone("#ffffff", 0.5, 0));
    ctx.fillStyle = wash;
    ctx.fillRect(-width * 0.25, -height, width * 0.5, height * 2);
    ctx.restore();
  }

  // The weave: fine streaks that run down the leg.
  for (let x = 0; x < width; x += 2) {
    const streak = Math.sin(x * 12.9898) * 43758.5453;
    const light = streak - Math.floor(streak);
    ctx.fillStyle = light > 0.5 ? "rgb(255 255 255 / 0.022)" : "rgb(20 30 60 / 0.022)";
    ctx.fillRect(x, 0, 1, height);
  }

  // A seam down each side, and the stitching round the hem.
  ctx.fillStyle = tone("#1c2740", 0.3, 0.75);
  for (const x of [width * 0.25, width * 0.75]) ctx.fillRect(x - 1, 0, 2, height);
  ctx.fillStyle = tone("#ffffff", 0.45, 0.8);
  for (const x of [width * 0.25, width * 0.75]) ctx.fillRect(x + 2, 0, 1, height);
  ctx.fillStyle = tone("#1c2740", 0.28, 0.7);
  ctx.fillRect(0, height * 0.9, width, 2);

  return finish(canvas, 1, 1);
}

// Woven straw: rows that run round a hat, crossed by the strands they are plaited from.
export function straw(color: string) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 32;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 32, 32);
  ctx.fillStyle = "rgb(120 78 20 / 0.2)";
  ctx.fillRect(0, 0, 32, 5);
  ctx.fillStyle = "rgb(255 255 255 / 0.16)";
  ctx.fillRect(0, 14, 32, 6);
  ctx.fillStyle = "rgb(120 78 20 / 0.1)";
  ctx.fillRect(0, 0, 4, 32);
  ctx.fillRect(16, 0, 3, 32);
  return finish(canvas, 30, 15);
}

// A round patch that fades out to its edge.
export function fade() {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, "#ffffff");
  gradient.addColorStop(0.45, "#9a9a9a");
  gradient.addColorStop(1, "#000000");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}
