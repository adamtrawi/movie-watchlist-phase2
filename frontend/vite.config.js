import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// base: "./" ensures assets load cleanly on GitHub Pages under any repository name
export default defineConfig({
  base: "./",
  plugins: [react()],
});
