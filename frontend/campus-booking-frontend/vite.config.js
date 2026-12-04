import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The dev server runs on port 5173, which is the origin
// allowed by CORS_ALLOWED_ORIGINS in the Django settings.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, host: 'localhost' },
})
