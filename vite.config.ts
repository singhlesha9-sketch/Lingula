import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// https://vitejs.dev/config/
export default defineConfig({ base: './',
  plugins: [react()],
  resolve: {
  alias: {'@/components': fileURLToPath(new URL('./Src/Components', import.meta.url)),
'@/lib': fileURLToPath(new URL('./Src/Lib', import.meta.url)),
'@/screens': fileURLToPath(new URL('./Src/Screens', import.meta.url)),
'@/data': fileURLToPath(new URL('./Src/Data', import.meta.url)),
      '@': fileURLToPath(new URL('./Src', import.meta.url)),
    },
  },
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
});
