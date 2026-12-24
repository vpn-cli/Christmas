import type { HairSpec } from "./hair";
import { buildHair, buildKit, type Hair, type Kit } from "./model";
import { setFineness } from "./sculpt";

// What is asked for: how finely to cut the shapes, and each person's hair.
export type Order = { fineness: number; heads: { id: string; spec: HairSpec; skin: string; deep: string }[] };
export type Shapes = { kit: Kit; hairs: Record<string, Hair> };

export function build({ fineness, heads }: Order): Shapes {
  setFineness(fineness);
  const kit = buildKit();
  return {
    kit,
    hairs: Object.fromEntries(heads.map(({ id, spec, skin, deep }) => [id, buildHair(kit, spec, skin, deep)])),
  };
}
