import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { applyPreferences, loadPreferences } from './preferences.ts'

// Apply saved appearance choices (#165) before the first paint, so the cover page uses them too
applyPreferences(loadPreferences())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
