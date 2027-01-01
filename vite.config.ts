import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  base: "./",
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["apple-touch-icon.png", "favicon.svg", "favicon-32.png", "favicon.ico"],
      manifest: {
        id: "./",
        name: "ContaPontos",
        short_name: "ContaPontos",
        description: "Marque pontos por voz ou digitando, acompanhe o ranking e consulte o histórico das partidas neste aparelho.",
        start_url: "./",
        scope: "./",
        display: "standalone",
        orientation: "portrait",
        background_color: "#f7f7ed",
        theme_color: "#f7f7ed",
        lang: "pt-BR",
        categories: ["games", "utilities"],
        shortcuts: [
          { name: "Nova partida", url: "./#/games/new", icons: [{ src: "pwa-192.png", sizes: "192x192", type: "image/png" }] },
          { name: "Histórico", url: "./#/history", icons: [{ src: "pwa-192.png", sizes: "192x192", type: "image/png" }] },
        ],
        screenshots: [
          { src: "pwa-placar.jpg", sizes: "780x1688", type: "image/jpeg", form_factor: "narrow", label: "Ranking e pontuação de uma partida de exemplo" },
          { src: "pwa-jogadores.jpg", sizes: "780x1688", type: "image/jpeg", form_factor: "narrow", label: "Cadastro de jogadores por voz ou digitação" },
          { src: "pwa-desktop.jpg", sizes: "1024x800", type: "image/jpeg", form_factor: "wide", label: "Placar de uma partida com três jogadores no computador" },
        ],
        icons: [
          { src: "pwa-192.png", sizes: "192x192", type: "image/png" },
          { src: "pwa-512.png", sizes: "512x512", type: "image/png" },
          { src: "pwa-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
          { src: "favicon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
        ],
      },
      workbox: {
        // A galeria de instalação não faz parte da partida offline.
        globIgnores: ["**/pwa-*.jpg"],
        globPatterns: ["**/*.{js,css,html,ico,png,webp,webmanifest}"],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        navigateFallback: "index.html",
      },
    }),
  ],
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    exclude: ["tests/e2e/**", "node_modules/**", "dist/**"],
    css: true,
  },
});
