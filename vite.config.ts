import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// The game is fully static and offline-first, so it makes a perfect PWA:
// visitors on any browser can "Install" it and it runs like a native app,
// fully offline (islands, sounds and music are all cached).
export default defineConfig({
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon-180.png'],
      manifest: {
        name: 'BlindFlamingo',
        short_name: 'BlindFlamingo',
        description:
          'A chill turn-based island crawler where the map lives only in your head.',
        theme_color: '#ffb0c8',
        background_color: '#ffd9a0',
        display: 'standalone',
        orientation: 'any',
        categories: ['games'],
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // precache everything, including the music, so the game works with no network
        globPatterns: ['**/*.{js,css,html,svg,png,ogg,woff,woff2}'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
      },
    }),
  ],
});
