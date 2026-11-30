import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Clean URLs (BrowserRouter); vercel.json sends every path to index.html.
export default defineConfig({
  base: '/',
  plugins: [react(), tailwindcss()],
});
