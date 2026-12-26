import path from 'node:path'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

const rootDir = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  base: '/',
  appType: 'spa',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      filename: 'sw.js',
      includeAssets: [
        'favicon.svg',
        'favicon.ico',
        'logo.svg',
        'apple-touch-icon-180x180.png',
        'Momentum_User_Guide.pdf',
      ],
      manifest: {
        name: 'Momentum',
        short_name: 'Momentum',
        description:
          'Offline-first personal productivity app for tasks, habits, notes, and planning.',
        theme_color: '#0f766e',
        background_color: '#f4f7f6',
        display: 'standalone',
        orientation: 'portrait-primary',
        id: '/',
        start_url: '/',
        scope: '/',
        lang: 'en',
        categories: ['productivity'],
      },
      pwaAssets: {
        config: true,
        overrideManifestIcons: true,
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2,pdf}'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [
          /^\/sw\.js$/,
          /^\/workbox-.*\.js$/,
          /\/[^/?]+\.[^/]+$/,
        ],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        // Inline the Workbox runtime so the generated worker does not depend on
        // the AMD loader, which currently fails to initialize precaching.
        inlineWorkboxRuntime: true,
        // IndexedDB is origin storage, not an HTTP cache. Precache the
        // application shell only so user data is never copied into Cache Storage.
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(rootDir, './src'),
    },
  },
})
