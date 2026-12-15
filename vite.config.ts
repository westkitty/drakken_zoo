import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    sourcemap: true,
    chunkSizeWarningLimit: 850,
    rollupOptions: { output: { manualChunks: { three: ['three'] } } }
  },
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true }
});
