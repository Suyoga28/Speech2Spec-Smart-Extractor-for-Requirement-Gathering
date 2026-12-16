import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  server: {
    open: true,
    allowedHosts: [
      "all",
      "qualified-cresting-voyage.ngrok-free.dev",
      ".ngrok-free.dev",
      ".ngrok-free.app",
    ]
  }
})