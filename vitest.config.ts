import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './frontend/src'),
      '@shared': path.resolve(__dirname, './shared'),
      '@admin': path.resolve(__dirname, './admin/src'),
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./frontend/src/app/testSetup.ts'],
    include: [
      'frontend/src/**/*.test.{ts,tsx}',
      'admin/src/**/*.test.{ts,tsx}',
      'bot/**/*.test.ts',
      'api/**/*.test.ts',
      'supabase/tests/**/*.test.ts',
      'shared/**/*.test.ts',
    ],
    exclude: ['**/node_modules/**', 'e2e/**'],
  },
});
