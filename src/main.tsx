import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { enforceGlobalReset } from './epoch.ts'
import { applyMotionAttribute, loadMotionPref, resolveReducedMotion, systemPrefersReducedMotion } from './motion.ts'

// Reset global (todo mundo): se este navegador ainda está numa geração antiga, apaga o
// progresso/identidade locais ANTES do App carregar o save (preferências ficam).
enforceGlobalReset()

// data-motion no <html> antes do primeiro render: o CSS estático usa
// html[data-motion="reduced"] (em vez de @media) e a preferência "Animações" vence o sistema.
applyMotionAttribute(resolveReducedMotion(loadMotionPref(), systemPrefersReducedMotion()))

// PWA (v16): no build de produção registra o service worker (precache completo do dist/sw.js
// gerado pelo plugin pwaPlugin do vite.config.ts) para o jogo abrir offline depois da 1ª visita.
// Em dev (npm run dev) não registra, para o HMR não ser atrapalhado por cache.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // sem service worker (ex.: navegador antigo ou contexto não seguro): o jogo segue normal
    })
  })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
