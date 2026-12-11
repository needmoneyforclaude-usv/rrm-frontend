import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // 127.0.0.1 si nu localhost: uvicorn asculta doar pe IPv4, iar pe
    // Windows localhost se rezolva intai la ::1 (NEED-86)
    proxy: {
      '/api': 'http://127.0.0.1:8000',
      '/static': 'http://127.0.0.1:8000',
    },
    // serverul de dezvoltare nu serveste folderul .git (NEED-87, gasit cu ZAP)
    fs: {
      deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**'],
    },
  },
});
