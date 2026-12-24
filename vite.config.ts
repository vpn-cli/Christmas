import { mkdir, writeFile } from "node:fs/promises";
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

// A relative base, so the built card works from any folder or host.
export default defineConfig({
  base: "./",
  plugins: [react(), saveMaps()],
});
