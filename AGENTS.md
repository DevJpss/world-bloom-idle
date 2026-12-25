# World Bloom Idle — guia para agentes

Idle web (Vite + React 19 + TS). UI em tela cheia (nunca rola a página), cena em SVG/CSS,
ícones SVG próprios (sem emojis), save/offline em localStorage.

## Comandos

- `npm run dev -- --host 127.0.0.1 --port 5173` — servidor de dev
- `npm run check` — `tsc -b` + `vitest run` + `oxlint` (rodar sempre antes de entregar)
- `npm run build` / `npm run preview`

Se o Vite servir módulo desatualizado após muitas edições (watcher no Windows às vezes atrasa),
mate o processo da porta 5173 e suba o dev server de novo.

## Regras de arquitetura

- `src/game/` é **lógica pura** (sem React/DOM). Tudo que for regra de jogo mora aqui e ganha teste em `*.test.ts`.
- Persistência: `src/game/save.ts` (chave `world-bloom-idle:save:v1`). Campos derivados (`essencePerClick`, `essencePerSecond`) são recalculados no load; campos persistentes novos precisam entrar em `PersistentState`, `sanitize*` e nos testes.
- UI: `src/App.tsx` (HUD, loja, orbes de essência, gatilhos dev) + `src/ui/`.
  - `ui/icons.tsx`: registro `ICONS` (viewBox 48x48, contorno `#3a3056`, stroke 3, fills chapados). `Icon` = HTML; `Sprite` = aninhado em SVG; `FlyingBird` = pássaro com asa animada. Não usar emojis.
  - `ui/planetLayout.ts`: ilhas (blobs), encaixes de plantas (coordenadas SVG 0..200 dentro das ilhas, escala por perspectiva) e rotas de pássaros.
  - `ui/PlanetVisual.tsx`: cena SVG do planeta, **memoizada** (não deve re-renderizar com o tick de essência).
  - `ui/DevPanel.tsx`: painel de teste (F2 ou `?dev=1`), sempre em `import.meta.env.DEV`. Inclui estágios, prestígio e gatilhos de eventos espaciais.
  - `ui/PlanetInterior.tsx`: janela de close-up na base da cena (magma → plantas → vila), memoizada.
  - `ui/sfx.ts`: sons procedurais (Web Audio; sem arquivos). Mudo em `world-bloom-idle:muted`.
  - `ui/PrestigeModal.tsx`: modal de “Renascer” (prestígio).
- Mapeamento id→ícone fica na UI (`GENERATOR_ICONS`, `UPGRADE_ICONS`, `ACHIEVEMENT_ICONS`); a lógica não conhece ícones.
- Progressão: 5 eras (`STAGE_THRESHOLDS` = [0, 30, 200, 1000, 5000]), geradores com `minStage` (a vila vem do gerador `village`/Cabana, não de uma era), 18 conquistas (+1% cada), prestígio (`lightSeeds`, +5% cada; `getPrestigeGain = floor(sqrt(total/2000))`). Eventos espaciais e reações do planeta são UI (classes `look-*` em `.planet`).
- `ui/SettingsMenu.tsx` guarda preferências de UI em `localStorage` (`world-bloom-idle:settings`: `abbreviateNumbers`; `world-bloom-idle:muted`). A lógica não conhece essas preferências: o contador usa `formatNumber` ou `formatFullNumber`.

## UI/visual

- Viewport fixa: `html, body, #root { height: 100% }`, `.game { position: fixed; inset: 0 }`. Nunca introduzir scroll de página.
- Paleta: espaço índigo (`#0d1233`→`#1e2254`), painéis creme (`#fffdf8`/`#fff8ea`), acentos azul `#3f93d8`, verde `#1f7a4a`/`#7bdc93`, amarelo `#ffd45c`.
- O planeta tem 5 estágios (`planet-stage-0..4`) controlados por CSS vars em `.planet`; a sombra de terminador gira com `.world-night`.
- O rosto do planeta tem camadas (`eyes-sleep/eyes-normal/eyes-happy`, `mouth-sleep/smile/big/happy`) controladas por CSS a partir de `.planet-stage-N` e `.planet.is-happy`. Sem bochechas.
- Orbes de essência (`essence-fx`/`essence-orb`) nascem nos elementos comprados e voam até `.hud-resource`; intervalo/duração escalam com a produção via `ui/orbPacing.ts` (funções puras testadas).
- Janela de close-up (`PlanetInterior.tsx`): `viewBox="0 0 400 170"` com `preserveAspectRatio="xMidYMax slice"`; o CSS mantém `aspect-ratio: 400 / 170` (altura em `--win-h`) para não cortar o céu (nuvem/pássaros) nem o chão. A vila aparece pelo `hutCount` (gerador Cabana), não pela era.

## Fluxo recomendado

1. Regra nova → `src/game/` + teste.
2. UI nova → `App.tsx`/`ui/` + CSS.
3. `npm run check` + `npm run build`.
4. Validar no browser (screenshot; conferir `scrollWidth/Height == innerWidth/Height`).
5. Deixar o jogo rodando em `http://127.0.0.1:5173/` e a aba aberta/recarregada.
