import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { enforceGlobalReset } from './epoch.ts'

// Reset global (todo mundo): se este navegador ainda está numa geração antiga, apaga o
// progresso/identidade locais ANTES do App carregar o save (preferências ficam).
enforceGlobalReset()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
