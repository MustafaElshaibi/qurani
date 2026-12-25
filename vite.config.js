import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Bundled into the build's own copy of the app, because these packages don't load in Node as they are.
  ssr: { noExternal: ['react-icons', '@vercel/analytics', '@vercel/speed-insights'] },
})
