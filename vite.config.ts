import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  build: { target: 'es2022' },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Idle Ranch',
        short_name: 'Idle Ranch',
        description: 'A cozy ranch of mythical creatures that keeps working while you are away.',
        start_url: '/',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#fff4ee',
        background_color: '#fff4ee',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,json,webmanifest}'] },
    }),
  ],
});
