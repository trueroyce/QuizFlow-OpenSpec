import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
export default defineConfig({
  root: 'src/web',
  build: { outDir: '../../dist/web', emptyOutDir: true, rollupOptions:{input:{main:fileURLToPath(new URL('./src/web/index.html', import.meta.url)),projection:fileURLToPath(new URL('./src/web/projection.html', import.meta.url))}} },
  server: { host: '127.0.0.1', port: 5173, strictPort: true, allowedHosts: ['.localhost'],
    proxy: { '/api': 'http://127.0.0.1:3000' } },
});
