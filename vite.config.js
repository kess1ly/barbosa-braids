import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";

// Duas páginas: o site (index.html) e o painel (painel-admin.html).
export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL("./index.html", import.meta.url)),
        admin: fileURLToPath(new URL("./painel-admin.html", import.meta.url))
      }
    }
  }
});