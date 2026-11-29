import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  // '' prefix loads every variable; real shell variables take priority over .env files.
  const env = loadEnv(mode, process.cwd(), '');
  const apiBase =
    env.VITE_API_BASE_URL || env.REACT_APP_API_BASE_URL || env.API_BASE_URL || 'http://127.0.0.1:8000';
  const server = {
    host: env.HOST || '127.0.0.1',
    port: Number(env.PORT) || 5173,
    strictPort: true,
  };
  return {
    plugins: [react()],
    define: { __API_BASE_URL__: JSON.stringify(apiBase) },
    server,
    preview: server,
  };
});