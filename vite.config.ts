// Vite build: static site with hash routing, offline service worker and relative paths for GitHub Pages.
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { siteInfo } from './src/config/site.ts';

/** Adds a strict Content Security Policy to the built page: no third-party requests (spec section 4). */
const contentSecurityPolicy: Plugin = {
  name: 'content-security-policy',
  apply: 'build',
  transformIndexHtml(html) {
    const policy = [
      "default-src 'self'", "img-src 'self' data: blob:", "media-src 'self' blob: data:", "style-src 'self' 'unsafe-inline'",
      "font-src 'self' data:", "script-src 'self'", "connect-src 'self'", "worker-src 'self' blob:", "manifest-src 'self'",
    ].join('; ');
    return html.replace('<meta name="robots"', `<meta http-equiv="Content-Security-Policy" content="${policy}" />\n    <meta name="robots"`);
  },
};

export default defineConfig({
  base: './',
  server: { port: 5190, strictPort: true },
  preview: { port: 5191, strictPort: true },
  plugins: [
    react(),
    contentSecurityPolicy,
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: null,
      includeAssets: ['icons/**/*.webp', 'community/*.png', 'app-icon.svg', 'sounds/*.wav'],
      manifest: {
        name: siteInfo.name,
        short_name: siteInfo.shortName,
        description: siteInfo.description,
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#2C1F1A',
        theme_color: '#2C1F1A',
        icons: [
          { src: 'app-icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'app-icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'app-icon.svg', sizes: 'any', type: 'image/svg+xml' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff,woff2,webp,png,svg,wav,json}'],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        navigateFallback: 'index.html',
      },
    }),
  ],
  build: { target: 'es2022', chunkSizeWarningLimit: 1500 },
});
