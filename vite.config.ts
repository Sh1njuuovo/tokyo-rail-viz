import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "./",
  plugins: [react()],
  build: {
    // MapLibre is isolated so the application chunk stays small; its renderer is intentionally large.
    chunkSizeWarningLimit: 1100,
    rollupOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "maplibre",
              test: /node_modules[\\/]maplibre-gl/
            }
          ]
        }
      }
    }
  },
  server: {
    port: 5173
  }
});
