import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { join, relative } from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

// While developing, /bake.html paints the planet's map, and this saves the pictures it sends.
function saveMaps(): Plugin {
  const folder = new URL("./public/world/", import.meta.url);
  return {
    name: "save-maps",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use("/__bake", async (request, response) => {
        const name = (request.url ?? "").slice(1);
        if (request.method !== "POST" || !["map.webp", "map-small.webp"].includes(name)) {
          response.writeHead(404).end();
          return;
        }
        const pieces: Buffer[] = [];
        for await (const piece of request) pieces.push(piece as Buffer);
        await mkdir(folder, { recursive: true });
        await writeFile(new URL(name, folder), Buffer.concat(pieces));
        response.writeHead(204).end();
      });
    },
  };
}

// The sticker folder holds more pictures than the card shows. Only the ones its code names go into the
// built card.
function onlyShownStickers(): Plugin {
  let built = "";
  return {
    name: "only-shown-stickers",
    apply: "build",
    configResolved: (config) => void (built = join(config.root, config.build.outDir)),
    async closeBundle() {
      const folder = join(built, "stickers");
      const files = await readdir(folder, { recursive: true, withFileTypes: true }).catch(() => []);
      const scripts = (await readdir(join(built, "assets"))).filter((name) => name.endsWith(".js"));
      const code = (await Promise.all(scripts.map((name) => readFile(join(built, "assets", name), "utf8")))).join("");
      for (const file of files) {
        if (!file.isFile()) continue;
        const path = join(file.parentPath, file.name);
        if (!code.includes(relative(folder, path).replaceAll("\\", "/"))) await rm(path);
      }
    },
  };
}

// A relative base, so the built card works from any folder or host.
export default defineConfig({
  base: "./",
  plugins: [react(), saveMaps(), onlyShownStickers()],
});
