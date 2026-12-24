import * as THREE from "three";

// Small sculpting helpers for the hero's characters: a body described by its cross-sections,
// and tapered strands for hair, brows and frames.

// One cross-section: height, half width, depth in front, depth behind, and how square it is (2 = round).
export type Section = [y: number, width: number, front: number, back: number, square: number];

// Smooth interpolation through the sections (cubic Hermite on uneven steps).
function sample(sections: Section[], y: number): [number, number, number, number] {
  const last = sections.length - 1;
  let i = 0;
  while (i < last - 1 && y < sections[i + 1][0]) i++;
  const a = sections[i];
  const b = sections[i + 1];
  const span = b[0] - a[0];
  const t = Math.min(1, Math.max(0, (y - a[0]) / span));
  const before = sections[Math.max(0, i - 1)];
  const after = sections[Math.min(last, i + 2)];
  const value = (k: 1 | 2 | 3 | 4) => {
    const slopeA = (b[k] - before[k]) / (b[0] - before[0]);
    const slopeB = (after[k] - a[k]) / (after[0] - a[0]);
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      (2 * t3 - 3 * t2 + 1) * a[k] +
      (t3 - 2 * t2 + t) * span * slopeA +
      (-2 * t3 + 3 * t2) * b[k] +
      (t3 - t2) * span * slopeB
    );
  };
  return [value(1), value(2), value(3), value(4)];
}
