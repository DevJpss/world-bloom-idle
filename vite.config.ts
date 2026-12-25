import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
// base './' deixa o build portátil: funciona em subpasta (GitHub Pages),
// em domínio próprio (Netlify/Vercel/Cloudflare) e em HTML5 no itch.io.
export default defineConfig({
  base: './',
  plugins: [react()],
  // permite abrir o preview por túnel temporário (ex.: cloudflared) para testar com amigos
  preview: {
    allowedHosts: ['.trycloudflare.com'],
  },
})
