import { defineConfig } from 'vite';
export default defineConfig({
  root: 'src/web',
  build: { outDir: '../../dist/web', emptyOutDir: true, rollupOptions:{input:{main:'src/web/index.html',projection:'src/web/projection.html'}} },
  server: { host: '127.0.0.1', port: 5173, strictPort: true, allowedHosts: ['.localhost'],
    proxy: { '/api': 'http://127.0.0.1:3000' } },
});
