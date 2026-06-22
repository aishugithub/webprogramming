// src/main.jsx -- The true entry point of the whole app.
// ----------------------------------------------------------------
// index.html has <script type="module" src="/src/main.jsx">, so the
// browser loads THIS file first. Its only job is to find the <div
// id="root"> in index.html and tell React to render <App/> inside it.
// React.StrictMode is a dev-only wrapper that helps catch common bugs
// (like impure renders) by intentionally double-invoking some
// functions in development -- it has no effect in production builds.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
