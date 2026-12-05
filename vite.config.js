import { resolve } from "node:path";
import { defineConfig } from "vite";

export default defineConfig({
  root: "src",
  // .env lives beside package.json, not inside src
  envDir: "..",
  build: {
    outDir: "../dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, "src/index.html"),
        routine: resolve(import.meta.dirname, "src/routine/index.html"),
      },
    },
  },
});
