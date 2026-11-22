import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { useAuthStore } from './store/useAuthStore'

// Si hay un token guardado, confirma con el servidor que la sesión siga vigente
void useAuthStore.getState().verificarSesion()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
