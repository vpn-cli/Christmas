import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// A relative base, so the built card works from any folder or host.
export default defineConfig({
  base: "./",
  plugins: [react()],
});
