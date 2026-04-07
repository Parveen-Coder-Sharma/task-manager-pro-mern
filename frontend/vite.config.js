import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite' // Yeh nayi line add hui hai

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(), // Yeh naya plugin add hua hai
  ],
})