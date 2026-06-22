// vite.config.js - Build configuration for the WebProg101 site
// ----------------------------------------------------------------
// This file tells Vite (the dev server / bundler) how to build the
// React app. The one setting that matters for THIS deployment is
// `base`, below - without it, GitHub Pages would break every asset
// link (CSS, JS, images) on the live site.

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: '/webprogramming/',
})
