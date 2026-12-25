import { appendFile, mkdir } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

const TELEMETRY_MAX_BODY_BYTES = 512 * 1024

/**
 * Coletor de telemetria do jogo (anônima) para desenvolvimento e preview:
 * POST /api/telemetry com `{ v, app, playerId, sessionId, dev, sentAt, events }`.
 * Grava uma linha NDJSON por lote em `telemetry/events.ndjson` (ou `telemetry/dev.ndjson`
 * quando `dev: true`, isto é, `npm run dev` ou `?dev=1`). Em produção estática
 * (Netlify/itch/GitHub Pages) esse middleware não existe: aponte `VITE_TELEMETRY_URL`
 * para um coletor próprio (ou deixe `off` para só usar o log local).
 */
function telemetryCollector(): Plugin {
  const handle = (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    if (req.method === 'GET') {
      res.statusCode = 200
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify({ ok: true, service: 'world-bloom-telemetry', file: 'telemetry/events.ndjson' }))
      return
    }
    if (req.method !== 'POST') {
      next()
      return
    }

    let body = ''
    let size = 0
    let aborted = false
    req.on('data', (chunk: Buffer) => {
      if (aborted) return
      size += chunk.length
      if (size > TELEMETRY_MAX_BODY_BYTES) {
        aborted = true
        res.statusCode = 413
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ ok: false, error: 'payload too large' }))
        req.destroy()
        return
      }
      body += chunk.toString('utf8')
    })
    req.on('end', () => {
      if (aborted) return
      void (async () => {
        try {
          const parsed = JSON.parse(body) as { events?: unknown; dev?: unknown }
          if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.events)) {
            res.statusCode = 400
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ ok: false, error: 'invalid payload' }))
            return
          }
          const line = JSON.stringify({ receivedAt: new Date().toISOString(), ...parsed }) + '\n'
          const dir = path.resolve(process.cwd(), 'telemetry')
          await mkdir(dir, { recursive: true })
          const file = parsed.dev === true ? 'dev.ndjson' : 'events.ndjson'
          await appendFile(path.join(dir, file), line, 'utf8')
          res.statusCode = 200
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ ok: true, accepted: parsed.events.length }))
        } catch {
          res.statusCode = 400
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ ok: false, error: 'invalid json' }))
        }
      })()
    })
  }

  return {
    name: 'world-bloom-telemetry-collector',
    configureServer(server) {
      server.middlewares.use('/api/telemetry', handle)
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/telemetry', handle)
    },
  }
}

// https://vite.dev/config/
// base './' deixa o build portátil: funciona em subpasta (GitHub Pages),
// em domínio próprio (Netlify/Vercel/Cloudflare) e em HTML5 no itch.io.
export default defineConfig({
  base: './',
  plugins: [react(), telemetryCollector()],
  // permite abrir o preview por túnel temporário (ex.: cloudflared) para testar com amigos
  preview: {
    allowedHosts: ['.trycloudflare.com'],
  },
})
