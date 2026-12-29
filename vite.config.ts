import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  devtools: true,
  plugins: [react(), babel({ presets: [reactCompilerPreset()] })],
  server: {
    proxy: {
      "/api": {
        target: "http://192.168.3.9:8000",
        rewrite: (p) => p.replace(/^\/api/, ""),
        changeOrigin: true,
      },
    },
  },
});
