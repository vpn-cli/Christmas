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
