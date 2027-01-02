import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const isGitHubActions = Boolean(process.env.GITHUB_ACTIONS);

export default defineConfig({
  // Invariant 3: GitHub Pages subpath safety
  base: isGitHubActions ? '/skyline-airline-sim/' : './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // Use public/manifest.webmanifest directly as the single source of truth
      manifest: false,
      includeAssets: [
        'manifest.webmanifest',
        'favicon.ico',
        'icons/favicon-32x32.png',
        'icons/icon-192.png',
        'icons/icon-512.png',
        'icons/icon-maskable-192.png',
        'icons/icon-maskable-512.png',
        'icons/apple-touch-icon.png',
        'icons/og-card.png',
      ],
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webmanifest,json,woff2}'],
        // Allow caching large lazy map/airport/geo data chunks for offline play
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
  worker: {
    format: 'es',
  },
  build: {
    target: 'ES2022',
    sourcemap: false,
    chunkSizeWarningLimit: 1800,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('maplibre-gl')) {
              return 'vendor-maplibre';
            }
            if (id.includes('@deck.gl') || id.includes('@luma.gl') || id.includes('@loaders.gl') || id.includes('@math.gl')) {
              return 'vendor-deckgl';
            }
            if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('/scheduler/')) {
              return 'vendor-react';
            }
            if (id.includes('@tanstack/')) {
              return 'vendor-tanstack';
            }
            if (id.includes('lucide-react') || id.includes('zustand')) {
              return 'vendor-ui';
            }
          }
          if (id.includes('/src/data/airports')) {
            return 'data-airports';
          }
          if (id.includes('/src/data/worldGeo')) {
            return 'data-world-geo';
          }
          if (id.includes('/src/data/')) {
            return 'data-catalog';
          }
          return undefined;
        },
      },
    },
  },
  server: {
    port: 5173,
    strictPort: false,
  },
  preview: {
    port: 4173,
  },
});
