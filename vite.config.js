import { defineConfig } from 'vite'

export default defineConfig({
  base: '/pdf-annotator/',
  build: {
    outDir: 'dist',
    assetsInlineLimit: 0,
  },
})
