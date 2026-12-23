import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      // `server-only` is a Next build-time marker with no runtime module; Vitest needs a stub.
      "server-only": path.resolve(__dirname, "src/test/server-only.ts"),
      "@": path.resolve(__dirname, "src"),
    },
  },
});
