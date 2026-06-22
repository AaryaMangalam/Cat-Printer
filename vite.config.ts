import { defineConfig } from "vite";

// `base: "./"` keeps asset paths relative so the same build works when served
// from a GitHub Pages project subpath (e.g. /Cat-Printer/) or from root.
export default defineConfig({
  base: "./",
});
