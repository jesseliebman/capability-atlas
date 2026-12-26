import { defineConfig } from "vite";

/** The whole site. The old addresses under public/ only send people to the right screen. */
export default defineConfig({ root: import.meta.dirname, base: "./", build: { outDir: "../../dist", emptyOutDir: true } });
