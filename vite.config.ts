import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  plugins: [react()],
  // GitHub Pages project site: https://<user>.github.io/marketing-flow/
  base: command === 'build' ? '/marketing-flow/' : '/',
}))
