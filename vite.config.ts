import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [tailwindcss()],
  server: {
    port: 5178,
    proxy: {
      '/api': 'http://127.0.0.1:8768',
      '/media': 'http://127.0.0.1:8768',
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'motion', 'lenis', 'lucide-react'],
          three: ['three'],
          pdf: ['pdfjs-dist/legacy/build/pdf.mjs', 'page-flip'],
        },
      },
    },
  },
});
