import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages 배포 시 레포 이름을 base로 설정
// 예: https://username.github.io/incompanytrading → base: '/incompanytrading/'
// 커스텀 도메인 / Vercel / Netlify 사용 시 → base: '/'
const base = process.env.VITE_BASE_PATH || '/';

export default defineConfig({
  plugins: [react()],
  base,
  server: {
    port: 5174,
    proxy: {
      '/uploads': 'http://localhost:3000',
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
