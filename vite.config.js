import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// BASE_PATH is set by GitHub Actions to "/<repo-name>/" so the site works on GitHub Pages.
export default defineConfig({
  plugins: [react()],
  base: process.env.BASE_PATH || '/',
});
