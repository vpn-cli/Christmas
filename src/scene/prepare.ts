import * as THREE from "three";
import type { Shapes } from "../figure/build";
import type { Look } from "../figure/people";
import { loadShapes } from "../figure/shapes";
import { DISPLAY_FACE } from "./atlas";
import { loadMap } from "./world";

export type World = Shapes & { map: THREE.Texture };

type Who = { id: string; look: Look; initial: { picture?: string } };

// A picture that will be needed, fetched ahead. If it does not come, the scene does without it.
function fetched(file: string) {
  const image = new Image();
  image.src = file;
  return image.decode().catch(() => undefined);
}

let coming: Promise<World> | null = null;
let done = 0;
let tell: (share: number) => void = () => {};

// Everything the scene is made of, all at once: the figures' shapes, the planet's map, the letters
// and clips that are pictures, and the faces that names are written in. `report` is told how much
// of it has come, from 0 to 1.
export function prepare(people: Who[], small: boolean, report: (share: number) => void) {
  tell = report;
  tell(done / 4);
  coming ??= (async () => {
    const pictures = people.flatMap(({ look, initial }) =>
      [look.clip?.image, initial.picture].filter((file) => file !== undefined)
    );
    const jobs = <Job>(job: Promise<Job>) => job.then((result) => (tell(++done / 4), result));
    const [shapes, map] = await Promise.all([
      jobs(
        loadShapes({
          fineness: small ? 0.5 : 0.75,
          heads: people.map(({ id, look }) => ({ id, spec: look.hair.spec, skin: look.skin, deep: look.hair.deep })),
        })
      ),
      jobs(loadMap(small)),
      jobs(Promise.all(pictures.map(fetched))),
      jobs(
        Promise.all([DISPLAY_FACE, '800 46px "Nunito Variable"'].map((face) => document.fonts.load(face))).catch(() => [])
      ),
    ]);
    return { ...shapes, map };
  })();
  return coming;
}

const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

const wait = (time: number) => new Promise<void>((resolve) => setTimeout(resolve, time));

// The longest that the compiling is waited for, in milliseconds. What is left then is compiled when
// it is first drawn.
const COMPILING = 9000;

// How many points are handed to the graphics card in one go.
const HANDFUL = 90_000;

// Makes the scene ready to be drawn without a stutter, while the cover still hides it: the programs
// that draw it are compiled, which the browser does on the side, and then its shapes and pictures
// are handed over a few at a time, with a frame between.
export async function rehearse(
  gl: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  report: (share: number) => void
) {
  await frame();
  await Promise.race([gl.compileAsync(scene, camera).catch(() => undefined), wait(COMPILING)]);
  report(0.5);

  const handfuls: THREE.Object3D[][] = [[]];
  let points = 0;
  scene.traverse((node) => {
    const count = (node as THREE.Mesh).geometry?.getAttribute("position")?.count ?? 0;
    if (!count) return;
    if (points + count > HANDFUL && points) {
      handfuls.push([]);
      points = 0;
    }
    handfuls[handfuls.length - 1].push(node);
    points += count;
  });

  for (const [index, handful] of handfuls.entries()) {
    await frame();
    const before = new Map<THREE.Object3D, [visible: boolean, culled: boolean]>();
    const chosen = new Set(handful);
    scene.traverse((node) => {
      before.set(node, [node.visible, node.frustumCulled]);
      node.visible = !(node as THREE.Mesh).geometry || chosen.has(node);
      node.frustumCulled = false;
    });
    gl.shadowMap.needsUpdate = true;
    gl.render(scene, camera);
    before.forEach(([visible, culled], node) => {
      node.visible = visible;
      node.frustumCulled = culled;
    });
    report(0.5 + (0.5 * (index + 1)) / handfuls.length);
  }
  await frame();
}
