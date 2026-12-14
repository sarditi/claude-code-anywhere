import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// During `npm run dev`, proxy /ws to the local bridge so you can develop the UI
// against a running server on 127.0.0.1:7771.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/ws': { target: 'ws://127.0.0.1:7771', ws: true },
    },
  },
  build: { outDir: 'dist', emptyOutDir: true },
});
