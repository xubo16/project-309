import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  preview: {
    host: '0.0.0.0',
    port: process.env.PORT || 4173,
    strictPort: true,
    allowedHosts: [
      'efficient-comfort-production.up.railway.app',
      '.railway.app',
      '.up.railway.app',
    ],
  },
  server: {
    host: '0.0.0.0',
  },
})
