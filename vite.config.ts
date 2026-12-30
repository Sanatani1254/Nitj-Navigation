import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          geography: ["./mapping/2026-12-30/campus_osm.geojson?raw"],
          leaflet: ["leaflet"],
          markup: ["react-dom/server"],
        },
      },
    },
  },
  plugins: [
    react(),
    tailwind(),
    VitePWA({
      manifest: {
        name: "CampusNav NITJ",
        short_name: "CampusNav",
        theme_color: "#175bea",
        icons: [{ src: "/logo.svg", sizes: "any", type: "image/svg+xml" }],
      },
      workbox: { globPatterns: ["**/*.{js,css,html,svg,jpg,woff2}"] },
    }),
  ],
});
