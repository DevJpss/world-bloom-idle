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

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
