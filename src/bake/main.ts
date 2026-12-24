import "@fontsource-variable/dynapuff";
import { DISPLAY_FACE } from "../scene/atlas";
import { paintMap } from "./paint";

// Paints the planet's map and saves it into public/world, at two sizes: one for large screens, and
// one for phones. Painting it takes seconds, so the card is given the finished picture instead. Run
// the dev server and open /bake.html after changing anything that is on the map.
const MAPS = [
  { name: "map.webp", fine: 4 },
  { name: "map-small.webp", fine: 2 },
];

async function bake() {
  const say = document.querySelector("p")!;
  await Promise.all(["JAPAN", "Ōokayama"].map((text) => document.fonts.load(DISPLAY_FACE, text)));
  for (const { name, fine } of MAPS) {
    say.textContent = `Painting ${name}`;
    const canvas = paintMap(fine);
    document.body.append(canvas);
    const file = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.86));
    const saved = file && (await fetch(`/__bake/${name}`, { method: "POST", body: file }));
    if (!saved || !saved.ok) throw new Error(`${name} was not saved.`);
  }
  say.textContent = "Saved";
}

bake().catch((error: Error) => {
  document.querySelector("p")!.textContent = `Not saved: ${error.message}`;
});
