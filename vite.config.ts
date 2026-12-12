import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' keeps assets relative, so the build works under any GitHub Pages subpath.
// Production-only CSP: the published app can't load or send anything to another origin.
// (Dev is left alone because Vite's hot reload needs a websocket.)
const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'"
const csp = {
  name: 'csp', apply: 'build' as const,
  transformIndexHtml: (html: string) => html.replace('<head>', `<head>\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />\n    <meta name="referrer" content="no-referrer" />`),
}

export default defineConfig({
  base: './',
  plugins: [react(), csp],
  test: { environment: 'node' },
} as any)
