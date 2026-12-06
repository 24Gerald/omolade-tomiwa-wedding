import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// Component tests only. The API routes are exercised against the real database
// by scripts/smoke.mjs, which is a different seam entirely.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./test/setup.js'],
    include: ['test/**/*.test.{js,jsx}']
  },
  resolve: { alias: { '@': new URL('.', import.meta.url).pathname } }
})
