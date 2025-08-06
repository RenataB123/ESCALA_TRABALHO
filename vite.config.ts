import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  base: '/ESCALA_TRABALHO/',
  build: {
    outDir: 'dist',
  },
  server: {
    port: 5173,
    open: true
  }
})