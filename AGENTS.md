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
  - `ui/DevPanel.tsx`: painel de teste (F2 ou `?dev=1`), sempre em `import.meta.env.DEV`. Inclui estágios, prestígio, gatilhos de eventos espaciais e pulo do céu (Amanhecer/Dia/Anoitecer/Noite).
  - `ui/PlanetInterior.tsx`: janela de close-up na base da cena (magma → plantas → vila), memoizada. Recebe `skyPhase`, `eventType/eventId/eventDir`; o céu (sol, lua, estrelas, meteoros, eclipse), as luzes noturnas e a vila vivem aqui.
  - `ui/dayCycle.ts`: ciclo dia/noite (2 min) em funções puras do relógio (`getSkyState`, `getSkyFromPhase`, `SKY_MOMENT_LABELS`) + teste. A fase 0 é amanhecer, 0.25 meio-dia, 0.5 anoitecer, 0.75 meia-noite.
  - `ui/orbPacing.ts`: ritmo dos orbes conforme a produção (+ teste).
  - `ui/sfx.ts`: sons procedurais (Web Audio; sem arquivos). Mudo em `world-bloom-idle:muted`.
  - `ui/PrestigeModal.tsx`: modal de “Renascer” (prestígio).
  - `ui/SettingsMenu.tsx`: engrenagem do HUD (números abreviados/completos, sons); preferências em `world-bloom-idle:settings` e `world-bloom-idle:muted`.
- Mapeamento id→ícone fica na UI (`GENERATOR_ICONS`, `UPGRADE_ICONS`, `ACHIEVEMENT_ICONS`); a lógica não conhece ícones.
- Progressão: 5 eras (`STAGE_THRESHOLDS` = [0, 30, 200, 1000, 5000]), geradores com `minStage` (a vila vem do gerador `village`/Cabana, não de uma era), 18 conquistas (+1% cada), prestígio a partir de 5.000 (`lightSeeds`, +5% cada; `getPrestigeGain = floor(sqrt(total/500))` → 3 sementes no primeiro Renascer).
- Clique híbrido: `getClickValue = (1 + CLICK_EPS_SHARE(0.08) × produção/s) × (2 se touch)`; `generateEssence` usa o Pulso (`clickCombo`/`clickComboTime`, até 5 pilhas × +20% = x2, janela de 1,3s) e `tick` esfria o Pulso. Esses campos são transitórios (não vão para o save). `recalcDerived` calcula a produção antes do valor do clique.
- Eventos espaciais e reações do planeta são UI (classes `look-*` em `.planet`); a janela `PlanetInterior` espelha o mesmo `spaceEvent` (meteoro/chuva de estrelas/eclipse) e o céu do `dayCycle`.

## UI/visual

- Viewport fixa: `html, body, #root { height: 100% }`, `.game { position: fixed; inset: 0 }`. Nunca introduzir scroll de página.
- Paleta/direção de arte v2 ("Caderno de Campo Cósmico"): tokens em `src/index.css` (`--ink`, `--paper`, `--moss`, `--coral`, `--gold`, `--night`...). Tinta `#211a2d`, papel `#f4ead6`/`#fcf6e8`, espaço `#090c22`→`#2a2148`, verde-musgo `#2c7556`, azul `#3a8bc2`, coral `#db674a`, dourado `#f2bf4a`. Display: Fraunces Variable; texto: Plus Jakarta Sans Variable (`@fontsource-variable/*`).
- O tema v2 está no bloco "DIREÇÃO DE ARTE v2" no FIM de `App.css` (sobrescreve o tema pastel anterior e traz ajustes responsivos próprios). Alterações de layout base continuam nos blocos originais acima.
- O planeta tem 5 estágios (`planet-stage-0..4`) controlados por CSS vars em `.planet`. O terminador `.world-night` não gira sozinho: usa `rotate: var(--night-angle)` (definido em `.planet` pelo App a partir da fase do dia) com transição de 0.4s; o relógio do céu é estado `clock` atualizado 4x/s (não chamar `Date.now()` no render) + `skyOffset` para o pulo dev.
- O rosto do planeta tem camadas (`eyes-sleep/eyes-normal/eyes-happy`, `mouth-sleep/smile/big/happy`) controladas por CSS a partir de `.planet-stage-N`, `.planet.is-happy` e das classes `look-*`. Sem bochechas.
- Orbes de essência (`essence-fx`/`essence-orb`) nascem nos elementos comprados e voam até `.hud-resource`; intervalo/duração escalam com a produção via `ui/orbPacing.ts` (funções puras testadas).
- Janela de close-up (`PlanetInterior.tsx`): `viewBox="0 0 400 170"` com `preserveAspectRatio="xMidYMax slice"`; o CSS mantém `aspect-ratio: 400 / 170` (altura em `--win-h`) para não cortar o céu (nuvem/pássaros) nem o chão. A vila aparece pelo `hutCount` (gerador Cabana), não pela era. O céu é uma camada HTML (`win-sky` atrás do SVG) com sol/lua/estrelas/meteoros; o eclipse é overlay por cima do SVG; a noite usa `<rect class="win-night-veil">` + `<g class="win-night-lights">` no SVG. Variáveis CSS `--sky-night`/`--sky-daylight` vêm da fase quantizada (passos de ~0,7s) para o SVG memoizado não re-renderizar a 60fps.
- Eventos espaciais (meteoro/chuva/eclipse) aparecem na cena E na janela; reação do planeta via `look-*`. O ciclo dia/noite é de 120s (`DAY_CYCLE_MS`).
- `prefers-reduced-motion: reduce`: o bloco global zera animações/transições, e um bloco logo abaixo no fim do CSS mantém eventos e feedbacks **visíveis e estáticos** (eclipse, meteoros, toasts, floaters) durante o tempo em que o JS os mantém em tela. Ao criar animações de saída (`forwards` até `opacity: 0`), lembre de dar um fallback estático nesse bloco.
- Para QA visual com animações, o browser automatizado pode estar com `prefers-reduced-motion: reduce`: use `browse.emulate({ tab, reducedMotion: 'no-preference' })` (e restaure ao final).

## Fluxo recomendado

1. Regra nova → `src/game/` + teste.
2. UI nova → `App.tsx`/`ui/` + CSS.
3. `npm run check` + `npm run build`.
4. Validar no browser (screenshot; conferir `scrollWidth/Height == innerWidth/Height`).
5. Deixar o jogo rodando em `http://127.0.0.1:5173/` e a aba aberta/recarregada.
