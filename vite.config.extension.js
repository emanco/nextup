import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist-extension',
    sourcemap: false, // Chrome Web Store doesn't allow sourcemaps
    rollupOptions: {
      input: {
        'sidebar-app': resolve(__dirname, 'extension/sidebar-app.jsx')
      },
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: '[name].js',
        assetFileNames: (assetInfo) => {
          if (assetInfo.name === 'sidebar-app.css') {
            return 'sidebar-app.css'
          }
          // Skip vite.svg and other non-essential assets
          if (assetInfo.name === 'vite.svg') {
            return false;
          }
          return '[name].[ext]'
        }
      }
    },
    minify: true,
    copyPublicDir: false, // Don't copy public directory
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src')
    }
  },
  define: {
    // Chrome extension environment flag
    'process.env.CHROME_EXTENSION': true
  }
})