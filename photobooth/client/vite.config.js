import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// LoveLapse — romantic photobooth for long-distance couples
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
  },
})
