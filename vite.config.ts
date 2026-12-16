import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const PAGES_BASE = '/ice-gym/';

export default defineConfig(({ command }) => ({
  base: command === 'build' ? PAGES_BASE : '/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'favicon-32.png', 'icons/*.png', 'brand/*', 'images/*.png'],
      manifest: {
        name: 'ICE GYM — باشگاه بدنسازی و کراس‌فیت آیس جیم',
        short_name: 'ICE GYM',
        description: 'ICE GYM — باشگاه بدنسازی، کراس‌فیت، استخر، سونا، مربی هوشمند و رزرو آنلاین خدمات در باشگاه آیس جیم',
        theme_color: '#061F30',
        background_color: '#061F30',
        display: 'standalone',
        dir: 'rtl',
        lang: 'fa',
        start_url: command === 'build' ? PAGES_BASE : '/',
        scope: command === 'build' ? PAGES_BASE : '/',
        icons: [
          { src: `${command === 'build' ? PAGES_BASE : '/'}icons/icon-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: `${command === 'build' ? PAGES_BASE : '/'}icons/icon-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: `${command === 'build' ? PAGES_BASE : '/'}icons/icon-maskable-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,ico,woff2}'],
        navigateFallback: `${command === 'build' ? PAGES_BASE : '/'}index.html`,
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024
      }
    })
  ],
  resolve: {
    alias: { '@': new URL('./src', import.meta.url).pathname }
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-charts': ['recharts'],
          'vendor-i18n': ['i18next', 'react-i18next'],
          'vendor-supabase': ['@supabase/supabase-js'],
          'vendor-ui': ['framer-motion', 'lucide-react', 'qrcode.react', 'zustand', 'zod']
        }
      }
    }
  },
  server: { host: '0.0.0.0', port: 5173 },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts']
  }
} as any));
