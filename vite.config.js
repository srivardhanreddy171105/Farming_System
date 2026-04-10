import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
    plugins: [react(), tailwindcss()],
    build: {
      target: 'esnext',
    },
    server: {
      port: 3000,
      proxy: {
        // Flask ML model backend (Plant Disease Detection)
        '/flask': {
          target: 'http://localhost:5000',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/flask/, ''),
        },
        // Weather API proxy
        '/api/weather': {
          target: 'https://api.open-meteo.com',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api\/weather/, ''),
        },
        // Geocoding API proxy
        '/api/geocode': {
          target: 'https://geocoding-api.open-meteo.com',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api\/geocode/, ''),
        },
      },
    },
})
