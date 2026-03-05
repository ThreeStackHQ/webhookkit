import { defineConfig } from 'vitest/config'
import path from 'node:path'

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.ts'],
    setupFiles: ['src/test/setup.ts'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@webhookkit/db': path.resolve(__dirname, '../../packages/db/src'),
      '@webhookkit/config': path.resolve(__dirname, '../../packages/config/src'),
    },
  },
})
