import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, HashRouter } from 'react-router-dom'
import App from './App'
import { ENV } from './config/site'
import { ToastProvider } from './context/ToastContext'
import './index.css'

// Hash routing lets the built site run from any static host or a single folder without rewrite rules.
const Router = ENV.routerMode === 'hash' ? HashRouter : BrowserRouter

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Router basename={ENV.routerMode === 'hash' ? undefined : import.meta.env.BASE_URL}>
      <ToastProvider>
        <App />
      </ToastProvider>
    </Router>
  </StrictMode>,
)
