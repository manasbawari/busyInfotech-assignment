import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  let proxyTarget = 'http://localhost:3000';
  if (env.VITE_API_URL && /^https?:\/\//i.test(env.VITE_API_URL.trim())) {
    try {
      proxyTarget = new URL(env.VITE_API_URL.trim()).origin;
    } catch {
      proxyTarget = 'http://localhost:3000';
    }
  }

  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: proxyTarget,
          changeOrigin: true,
        },
      },
    },
  };
});
