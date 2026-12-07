import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig(({ command }) => ({
  // The deployed project is served below /access-lab/ on GitHub Pages.
  // Preserve root paths during local development and unit tests.
  base: command === 'build' ? '/access-lab/' : '/',
  plugins: [react(), tailwindcss()],
  resolve: {
    tsconfigPaths: true,
  },
}))
