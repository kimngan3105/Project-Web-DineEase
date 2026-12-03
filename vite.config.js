import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// When running `npm run dev`, every request starting with /api is forwarded to the backend (port 8080).
// This way the browser treats the frontend and backend as the same address: cookies and CSRF work, and there are no CORS errors.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:8080',
    },
  },
});
