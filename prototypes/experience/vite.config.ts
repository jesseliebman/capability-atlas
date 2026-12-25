import { defineConfig } from "vite";

/** The second version, kept working at second-version/ inside the site. */
export default defineConfig({ root: import.meta.dirname, base: "./", build: { outDir: "../../dist/second-version", emptyOutDir: true } });
