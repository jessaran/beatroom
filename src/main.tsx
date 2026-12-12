import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@xyflow/react/dist/style.css'
import '@fontsource-variable/archivo/wght.css'
import '@fontsource/kalam/latin-400.css'
import './styles.css'
import { App } from './App'

// Safari en iPad hace zoom de toda la página con el pellizco (ignora user-scalable=no); el zoom lo gestiona la pizarra.
for (const type of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(type, (e) => e.preventDefault(), { passive: false })

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)

// Ask the browser not to evict projects under storage pressure (silent in Chrome/Safari; Firefox may ask).
addEventListener('pointerdown', () => { void navigator.storage?.persist?.() }, { once: true })
