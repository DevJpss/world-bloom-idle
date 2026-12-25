import { appendFile, mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import {
  buildLeaderboardView,
  isLeaderboardNameTaken,
  normalizeLeaderboardEntry,
  parseLeaderboardJournal,
  pruneLeaderboardStore,
  serializeLeaderboardJournal,
  type LeaderboardEntry,
} from './src/game/leaderboard.ts'
import { GAME_RESET_EPOCH } from './src/game/epoch.ts'

const TELEMETRY_MAX_BODY_BYTES = 512 * 1024
const LEADERBOARD_MAX_BODY_BYTES = 8 * 1024

// Muda a cada build/servidor: embutido no bundle como __APP_BUILD__ e servido em /version.json.
const APP_BUILD_ID = Date.now().toString(36)
const APP_BUILT_AT = new Date().toISOString()

type Next = () => void

function sendJson(res: ServerResponse, status: number, data: unknown): void {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(data))
}

/** Lê o corpo (até `maxBytes`) e chama `onBody`; responde 413 se passar do limite. */
function collectBody(
  req: IncomingMessage,
  res: ServerResponse,
  maxBytes: number,
  onBody: (body: string) => void,
): void {
  let body = ''
  let size = 0
  let aborted = false
  req.on('data', (chunk: Buffer) => {
    if (aborted) return
    size += chunk.length
    if (size > maxBytes) {
      aborted = true
      sendJson(res, 413, { ok: false, error: 'payload_too_large' })
      req.destroy()
      return
    }
    body += chunk.toString('utf8')
  })
  req.on('end', () => {
    if (!aborted) onBody(body)
  })
}

/**
 * Coletor de telemetria do jogo (anônima) para desenvolvimento e preview:
 * POST /api/telemetry com `{ v, app, playerId, sessionId, dev, sentAt, events }`.
 * Grava uma linha NDJSON por lote em `telemetry/events.ndjson` (ou `telemetry/dev.ndjson`
 * quando `dev: true`, isto é, `npm run dev` ou `?dev=1`). Em produção estática
 * (Netlify/itch/GitHub Pages) esse middleware não existe: aponte `VITE_TELEMETRY_URL`
 * para um coletor próprio (ou deixe `off` para só usar o log local).
 */
function telemetryCollector(): Plugin {
  const handle = (req: IncomingMessage, res: ServerResponse, next: Next) => {
    if (req.method === 'GET') {
      sendJson(res, 200, { ok: true, service: 'world-bloom-telemetry', file: 'telemetry/events.ndjson' })
      return
    }
    if (req.method !== 'POST') {
      next()
      return
    }

    collectBody(req, res, TELEMETRY_MAX_BODY_BYTES, (body) => {
      void (async () => {
        try {
          const parsed = JSON.parse(body) as { events?: unknown; dev?: unknown }
          if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.events)) {
            sendJson(res, 400, { ok: false, error: 'invalid payload' })
            return
          }
          const line = JSON.stringify({ receivedAt: new Date().toISOString(), ...parsed }) + '\n'
          const dir = path.resolve(process.cwd(), 'telemetry')
          await mkdir(dir, { recursive: true })
          const file = parsed.dev === true ? 'dev.ndjson' : 'events.ndjson'
          await appendFile(path.join(dir, file), line, 'utf8')
          sendJson(res, 200, { ok: true, accepted: parsed.events.length })
        } catch {
          sendJson(res, 400, { ok: false, error: 'invalid json' })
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

/**
 * Ranking de essência entre jogadores (para o link de teste em dev/preview):
 * GET  /api/leaderboard?player=<playerId> → top 6 ativos + posição do jogador.
 * POST /api/leaderboard { playerId, name, epoch, lifetimeEssence, totalEssence, essencePerSecond, stage, prestigeCount }.
 * O `epoch` precisa ser igual ao GAME_RESET_EPOCH atual (src/game/epoch.ts): POSTs de clientes
 * antigos (sem a geração atual) são recusados com 409 `reset_required`, então um reset global
 * (zerar o diário + trocar a geração) não é desfeito por jogadores que continuam com a página aberta.
 * Persistido em um diário append-only `telemetry/leaderboard.ndjson` (fora do git): cada POST
 * acrescenta uma linha com a versão mais recente do jogador (o GET reduz pela última de cada um).
 * Assim `npm run dev` e `npm run preview` podem dividir o mesmo ranking sem um sobrescrever o outro;
 * quando o diário acumula muitas linhas ele é compactado (escrita atômica tmp + rename).
 * O cliente envia a própria pontuação, então não é à prova de trapaça — é um ranking social.
 */
function leaderboardApi(): Plugin {
  const COMPACT_AFTER_LINES = 300
  const dir = () => path.resolve(process.cwd(), 'telemetry')
  const file = () => path.join(dir(), 'leaderboard.ndjson')

  const readRaw = async (): Promise<string> => {
    try {
      return await readFile(file(), 'utf8')
    } catch {
      return ''
    }
  }

  const writeCompacted = async (entries: Record<string, LeaderboardEntry>): Promise<void> => {
    await mkdir(dir(), { recursive: true })
    const tmp = file() + '.tmp'
    await writeFile(tmp, serializeLeaderboardJournal(Object.values(entries)), 'utf8')
    await rename(tmp, file())
  }

  // POSTs do mesmo processo são serializados (o arquivo é relido a cada um);
  // dev e preview podem rodar juntos porque o diário é append-only.
  let queue: Promise<unknown> = Promise.resolve()
  const enqueue = <T>(task: () => Promise<T>): Promise<T> => {
    const run = queue.then(task, task)
    queue = run.then(
      () => undefined,
      () => undefined,
    )
    return run
  }

  const view = (entries: Record<string, LeaderboardEntry>, viewerPlayerId: string, now: number) => ({
    ok: true as const,
    ...buildLeaderboardView(Object.values(entries), viewerPlayerId, now),
  })

  const handle = (req: IncomingMessage, res: ServerResponse, _next: Next) => {
    const url = new URL(req.url ?? '/', 'http://localhost')

    if (req.method === 'GET') {
      void (async () => {
        try {
          const now = Date.now()
          const entries = pruneLeaderboardStore(parseLeaderboardJournal(await readRaw()), now)
          sendJson(res, 200, view(entries, url.searchParams.get('player') ?? '', now))
        } catch {
          sendJson(res, 500, { ok: false, error: 'server_error' })
        }
      })()
      return
    }

    if (req.method === 'POST') {
      collectBody(req, res, LEADERBOARD_MAX_BODY_BYTES, (body) => {
        void enqueue(async () => {
          try {
            let payload: unknown
            try {
              payload = JSON.parse(body)
            } catch {
              sendJson(res, 400, { ok: false, error: 'invalid_json' })
              return
            }
            if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
              sendJson(res, 400, { ok: false, error: 'invalid_payload' })
              return
            }
            // reset global: só aceita pontuação de clientes que já estão na geração atual
            if ((payload as { epoch?: unknown }).epoch !== GAME_RESET_EPOCH) {
              sendJson(res, 409, { ok: false, error: 'reset_required', epoch: GAME_RESET_EPOCH })
              return
            }

            const now = Date.now()
            const normalized = normalizeLeaderboardEntry(payload as Record<string, unknown>, now)
            if (!normalized.ok) {
              sendJson(res, 400, { ok: false, error: normalized.error })
              return
            }
            const entry: LeaderboardEntry = { ...normalized.entry, updatedAt: now }

            const raw = await readRaw()
            const current = pruneLeaderboardStore(parseLeaderboardJournal(raw), now)
            if (isLeaderboardNameTaken(Object.values(current), entry.name, entry.playerId)) {
              sendJson(res, 409, { ok: false, error: 'name_taken' })
              return
            }

            current[entry.playerId] = entry
            const next = pruneLeaderboardStore(current, now)
            const lineCount = raw ? raw.split(/\r?\n/).filter((line) => line.trim().length > 0).length : 0
            if (lineCount + 1 >= COMPACT_AFTER_LINES) {
              await writeCompacted(next)
            } else {
              await mkdir(dir(), { recursive: true })
              await appendFile(file(), JSON.stringify(entry) + '\n', 'utf8')
            }
            sendJson(res, 200, view(next, entry.playerId, now))
          } catch {
            sendJson(res, 500, { ok: false, error: 'server_error' })
          }
        })
      })
      return
    }

    sendJson(res, 405, { ok: false, error: 'method_not_allowed' })
  }

  return {
    name: 'world-bloom-leaderboard-api',
    configureServer(server) {
      server.middlewares.use('/api/leaderboard', handle)
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/leaderboard', handle)
    },
  }
}

/**
 * Aviso de nova versão: o bundle leva `__APP_BUILD__` (define) e consulta `/version.json`.
 * - dev: `/version.json` responde o id do servidor atual;
 * - build: gera `dist/version.json` com o id daquele build;
 * - preview (túnel): `/version.json` lê `dist/version.json` do disco a cada request (sem cache),
 *   então um `npm run build` novo já faz os jogadores com a página aberta verem o aviso de F5.
 */
function appVersionPlugin(): Plugin {
  const payload = JSON.stringify({ buildId: APP_BUILD_ID, builtAt: APP_BUILT_AT })

  const send = (res: ServerResponse, body: string) => {
    res.statusCode = 200
    res.setHeader('Content-Type', 'application/json')
    res.setHeader('Cache-Control', 'no-store')
    res.end(body)
  }

  return {
    name: 'world-bloom-app-version',
    configureServer(server) {
      server.middlewares.use('/version.json', (_req, res) => send(res, payload))
    },
    configurePreviewServer(server) {
      server.middlewares.use('/version.json', (_req, res) => {
        void (async () => {
          let body = payload
          try {
            body = await readFile(path.resolve(process.cwd(), 'dist', 'version.json'), 'utf8')
          } catch {
            // sem dist/version.json ainda: responde o payload atual
          }
          send(res, body)
        })()
      })
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'version.json', source: payload })
    },
  }
}

// https://vite.dev/config/
// base './' deixa o build portátil: funciona em subpasta (GitHub Pages),
// em domínio próprio (Netlify/Vercel/Cloudflare) e em HTML5 no itch.io.
export default defineConfig({
  base: './',
  define: {
    __APP_BUILD__: JSON.stringify(APP_BUILD_ID),
  },
  plugins: [react(), telemetryCollector(), leaderboardApi(), appVersionPlugin()],
  // permite abrir o preview por túnel temporário (ex.: cloudflared) para testar com amigos
  preview: {
    allowedHosts: ['.trycloudflare.com'],
  },
})
