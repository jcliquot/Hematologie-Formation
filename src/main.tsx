import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/instrument-sans'
import './styles.css'
import { App } from './App'
import { FournirOutils } from './components/ui'

createRoot(document.getElementById('root')!).render(<StrictMode><FournirOutils><App /></FournirOutils></StrictMode>)
