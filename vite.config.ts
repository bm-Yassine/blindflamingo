import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// The game is fully static and offline-first, so it makes a perfect PWA:
// visitors on any browser can "Install" it and it runs like a native app,
// fully offline (islands, sounds and music are all cached).
export default defineConfig({
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'favicon.ico',
        'favicon.svg',
        'apple-touch-icon-120.png',
        'apple-touch-icon-152.png',
        'apple-touch-icon-167.png',
        'apple-touch-icon-180.png',
      ],
      manifest: {
        name: 'BlindFlamingo',
        short_name: 'BlindFlamingo',
        description:
          'A chill turn-based island crawler where the map lives only in your head.',
        // the top of the sky, so the installed app's status bar blends in
        theme_color: '#ffd9a0',
        background_color: '#ffd9a0',
        display: 'standalone',
        orientation: 'any',
        categories: ['games'],
        // Every icon is full-bleed (the sky gradient runs to all four edges).
        // The maskable pair matters: without a maskable at the size Android
        // wants, it takes an "any" icon, shrinks it and centres it on a white
        // plate — which shows up as a white border round the installed icon.
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          {
            src: 'pwa-maskable-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'maskable',
          },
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
        // only link previews ever ask for this one
        globIgnores: ['**/node_modules/**/*', 'og.png'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
      },
    }),
  ],
});
