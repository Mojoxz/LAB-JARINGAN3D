import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: false
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 650,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three/examples/jsm/postprocessing')) return 'three-postfx';
          if (id.includes('node_modules/three')) return 'three-vendor';
          if (id.includes('node_modules/gsap')) return 'gsap-vendor';
        }
      }
    }
  }
});
