import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // the photo reader (src/lib/photoDepth.worker.js) is a module worker
  worker: { format: 'es' },
  optimizeDeps: { exclude: ['@huggingface/transformers'] },
  server: {
    port: 3001,
    allowedHosts: true,
    // Proxy API calls to Netlify Dev during local development
    proxy: {
      '/.netlify/functions': {
        target: 'http://localhost:8889',
        changeOrigin: true,
      },
    },
  },
})
