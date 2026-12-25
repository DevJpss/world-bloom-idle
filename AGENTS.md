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
- Persistência: `src/game/save.ts` (chave principal `world-bloom-idle:save:v1` + backup `world-bloom-idle:save:v1:bak`). Campos derivados (`essencePerClick`, `essencePerSecond`) são recalculados no load; campos persistentes novos precisam entrar em `PersistentState`, `sanitize*` e nos testes. Persistidos recentemente: `playTimeSeconds`, `runTimeSeconds`, `eventsSeen` (além de lightSeeds/prestigeCount/achievements). **Transitórios (não vão para o save):** `clickCombo`/`clickComboTime` (Pulso) e `buffKind`/`buffMult`/`buffTime` (buff de evento cósmico).
- Regras do save (não quebrar): `saveGame` só rotaciona o principal anterior para o backup se ele ainda for válido (um principal corrompido nunca apaga o backup bom); `loadGame` tenta o principal e, se inválido, o backup, devolvendo `{ state, offline, recovered, blockedByNewerVersion }` (offline calculado pelo `savedAt` da fonte usada). Save com `version > SAVE_VERSION` é recusado (`blockedByNewerVersion: true`) e `App.tsx` pausa o autosave até reset explícito. Ao subir `SAVE_VERSION`, adicione a migração em `SAVE_MIGRATIONS[n]` (de v n → n+1, testada via `migrateSaveData`). `clearSave` apaga principal e backup. Avisos de recuperação/bloqueio aparecem em `.scene-notices` (mesmo lugar do card offline).
- **UI para testar o save sem o autosave atrapalhar:** abra `http://127.0.0.1:4173/favicon.svg` (mesma origem, sem o app rodando), escreva no `localStorage` e só então navegue para `/?dev=1`; dar reload direto no app dispara o `beforeunload` dele, que regrava o save em memória por cima do que você injetou.
- UI: `src/App.tsx` (HUD, loja, orbes de essência, gatilhos dev) + `src/ui/`.
  - `ui/icons.tsx`: registro `ICONS` (viewBox 48x48, contorno `#3a3056`, stroke 3, fills chapados). `Icon` = HTML; `Sprite` = aninhado em SVG; `FlyingBird` = pássaro com asa animada. Não usar emojis.
  - `ui/planetLayout.ts`: ilhas (blobs), encaixes de plantas (coordenadas SVG 0..200 dentro das ilhas, escala por perspectiva) e rotas de pássaros.
  - `ui/planetProgression.ts`: funções puras testadas para os marcos visuais (`getTreeBoost` 10/25/50, `getVillageTier` 1/3/25 → festa, `getBirdCount` até 3, `getFlowerCount` sementes 10+ / adubo / eras, `getForestLevel` 100/250 → floresta, `hasBridge` 50, `hasBoat` 100 Cabanas). O `App.tsx` calcula e passa `treeBoost`, `villageTier`, `forestLevel`, `hasBridge`, `hasBoat`, `hasWorkshop`, `hasTemple` para `PlanetVisual` e/ou `PlanetInterior` (ambos memoizados).
  - No `PlanetInterior`, a Oficina e o Templo são desenhados atrás das cabanas (componentes `Workshop`/`Temple`); `WIN_FOREST_SLOTS` são as árvores extras da floresta; ponte e barco ficam no lago quando `hasBridge`/`hasBoat`.
  - `ui/PlanetVisual.tsx`: cena SVG do planeta, **memoizada** (não deve re-renderizar com o tick de essência).
  - `ui/DevPanel.tsx`: painel de teste (F2 ou `?dev=1`), sempre em `import.meta.env.DEV`. Inclui estágios, prestígio, gatilhos de eventos espaciais e pulo do céu (Amanhecer/Dia/Anoitecer/Noite).
  - `ui/PlanetInterior.tsx`: janela de close-up na base da cena (magma → plantas → vila), memoizada. Recebe `skyPhase`, `eventType/eventId/eventDir`; o céu (sol, lua, estrelas, meteoros, eclipse), as luzes noturnas e a vila vivem aqui.
  - `ui/dayCycle.ts`: ciclo dia/noite (2 min) em funções puras do relógio (`getSkyState`, `getSkyFromPhase`, `SKY_MOMENT_LABELS`) + teste. A fase 0 é amanhecer, 0.25 meio-dia, 0.5 anoitecer, 0.75 meia-noite.
  - `ui/orbPacing.ts`: ritmo dos orbes conforme a produção (+ teste).
  - `ui/sfx.ts`: sons procedurais (Web Audio; sem arquivos). Mudo em `world-bloom-idle:muted`.
  - `ui/PrestigeModal.tsx`: modal de “Renascer” (prestígio). Usa `useModalFocus` (foco preso no modal por Tab/Shift+Tab, começa em “Agora não”, devolve o foco ao botão `Renascer` do HUD ao fechar).
  - `ui/StatsModal.tsx`: tela de estatísticas (aberta pelo botão `chart` no HUD). Usa `getProductionBreakdown`, `getClickValue/getClickGain`, `getActiveBuffLabel`, `getGlobalMultiplier`, tempos e eventos persistidos. Também usa `useModalFocus` (foco preso; começa no botão de fechar).
  - `ui/modalFocus.ts` + `ui/useModalFocus.ts`: `nextFocusIndex(current, count, shift)` é puro e testado; o hook prende o Tab no `role="dialog"` (com `tabIndex={-1}` e um elemento `data-autofocus`), filtra controles invisíveis/`aria-hidden` e restaura o foco ao abridor no unmount. Todo modal novo deve usar o hook.
  - `ui/SettingsMenu.tsx`: engrenagem do HUD (números abreviados/completos, sons); preferências em `world-bloom-idle:settings` e `world-bloom-idle:muted`. Escape fecha e devolve o foco ao botão da engrenagem.
  - `icons.tsx` ganhou `chart`, `workshop` (bigorna) e `temple`; `GENERATOR_ICONS`/`ACHIEVEMENT_ICONS` no App mapeiam os novos ids.
- Mapeamento id→ícone fica na UI (`GENERATOR_ICONS`, `UPGRADE_ICONS`, `ACHIEVEMENT_ICONS`); a lógica não conhece ícones.
- Progressão: 5 eras (`STAGE_THRESHOLDS` = [0, 30, 200, 1000, 5000]); 7 geradores (`rain`, `seed`, `tree`, `bird`, `village`, `workshop`, `temple`), todos com `minStage` (a linhagem civilização Cabana → Oficina → Templo usa `minStage: 4`/Mundo Vivo); 20 conquistas (+1% cada, incluindo `first_workshop`/`first_temple`); prestígio a partir de 5.000 (`lightSeeds`, +5% cada; `getPrestigeGain = floor(sqrt(total/500))` → 3 sementes no primeiro Renascer; zera `runTimeSeconds`/Pulso/buff, mantém `playTimeSeconds`/`eventsSeen`).
- Clique híbrido: `getClickValue = (1 + CLICK_EPS_SHARE(0.08) × produção/s) × (2 se touch)`; `generateEssence` usa o Pulso (`clickCombo`/`clickComboTime`, até 5 pilhas × +20% = x2, janela de 1,3s) e `tick` esfria o Pulso. `recalcDerived` calcula a produção antes do valor do clique.
- Eventos espaciais com efeito mecânico (`applySpaceEvent(state, kind)` chamado uma vez por evento no `triggerSpaceEvent` do App): meteoro = buff +30% por 20s; eclipse = buff x2 por 15s; chuva de estrelas = +30s de produção imediata. `getEventBuffMultiplier` entra em `getTotalEssencePerSecond`; `tick` consome `buffTime` (e roda o resto do intervalo na taxa base quando expira); `eventsSeen` incrementa sempre. O buff aparece na pílula `.scene-badges` (`.buff-badge`); a chuva de estrelas mostra `.event-flash` por ~3s.
- Eventos espaciais e reações do planeta são UI (classes `look-*` em `.planet`); a janela `PlanetInterior` espelha o mesmo `spaceEvent` e o céu do `dayCycle`. O eclipse da cena e o da janela usam a mesma ideia: uma lua escura com crateras cruza na frente do sol (que continua visível), cobre, coroa dourada, e sai do outro lado; na janela as variáveis `--eclipse-x`/`--eclipse-y` alinham o fenômeno ao sol atual (ou a um ponto fixo no céu noturno) e as luzes da vila acendem (`.is-eclipse .win-night-lights`).

## UI/visual

- Viewport fixa: `html, body, #root { height: 100% }`, `.game { position: fixed; inset: 0 }`. Nunca introduzir scroll de página.
- Paleta/direção de arte v3 ("Cosmic Pop"): tokens em `src/index.css` (`--bg-deep`, `--panel`, `--mint`, `--gold`, `--coral`, `--sky`, `--violet`, `--text`...). Fundo `#070b24`/`#11143f`/`#1d1b5a`, texto `#f7f5ff`/`#b8c2f2`, menta `#6ff0c0` (ação/compra/estágio), dourado `#ffd36e` (sementes/recompensa), coral `#ff7a6b` (Renascer/badge). Display: Bricolage Grotesque Variable; texto: Plus Jakarta Sans Variable (`@fontsource-variable/*`).
- O tema v3 ("DIREÇÃO DE ARTE v3 — Cosmic Pop") está no FIM de `App.css` e substitui o v2 ("Caderno de Campo Cósmico", bege+serifa+grão, descartado após feedback do usuário e pesquisa: virou tell de IA em 2026). Alterações de layout base continuam nos blocos originais acima (responsivo, etc.). Não reintroduzir bege+serifa+grão como default; contorno escuro só em ícones; usar menta/dourado/coral como cores de ação.
- Cena: além do planeta, a `.world-scene` tem `.scene-mini-planet.mp-a/.mp-b` (planetas distantes decorativos), `.scene-orbit`, `.scene-sun` luminoso e sol/estrelas; a aula de "mundo primeiro" vem de Cell to Singularity/AdVenture Capitalist (referências da pesquisa). HUD é barra de vidro escuro com pod de essência e chips coloridos.
- O planeta tem 5 estágios (`planet-stage-0..4`) controlados por CSS vars em `.planet`. O terminador `.world-night` não gira sozinho: usa `rotate: var(--night-angle)` (definido em `.planet` pelo App a partir da fase do dia) com transição de 0.4s; o relógio do céu é estado `clock` atualizado 4x/s (não chamar `Date.now()` no render) + `skyOffset` para o pulo dev.
- O rosto do planeta tem camadas (`eyes-sleep/eyes-normal/eyes-happy`, `mouth-sleep/smile/big/happy`) controladas por CSS a partir de `.planet-stage-N`, `.planet.is-happy` e das classes `look-*`. Sem bochechas.
- Orbes de essência (`essence-fx`/`essence-orb`) nascem nos elementos comprados e voam até `.hud-resource`; intervalo/duração escalam com a produção via `ui/orbPacing.ts` (funções puras testadas).
- Janela de close-up (`PlanetInterior.tsx`): `viewBox="0 0 400 170"` com `preserveAspectRatio="xMidYMax slice"`; o CSS mantém `aspect-ratio: 400 / 170` (altura em `--win-h`) para não cortar o céu (nuvem/pássaros) nem o chão. A vila aparece pelo `hutCount` (gerador Cabana), não pela era. O céu é uma camada HTML (`win-sky` atrás do SVG) com sol/lua/estrelas/meteoros; o eclipse é overlay por cima do SVG; a noite usa `<rect class="win-night-veil">` + `<g class="win-night-lights">` no SVG. Variáveis CSS `--sky-night`/`--sky-daylight` vêm da fase quantizada (passos de ~0,7s) para o SVG memoizado não re-renderizar a 60fps.
- Eventos espaciais (meteoro/chuva/eclipse) aparecem na cena E na janela; reação do planeta via `look-*`. O ciclo dia/noite é de 120s (`DAY_CYCLE_MS`). **Ritmo dos eventos:** `SPACE_EVENT_FIRST_DELAY_MS = 45_000` (primeiro evento), depois `getNextSpaceEventDelay(random)` entre 120_000 e 240_000 ms (2–4 min); `pickSpaceEventKind(random)` pondera meteoro 45% / chuva 35% / eclipse 20%. O agendamento fica no `triggerSpaceEvent`/`useEffect` do `App.tsx`; o DevPanel chama `triggerSpaceEvent(type)` e dispara na hora (e reagenda o próximo com o mesmo intervalo).
- `prefers-reduced-motion: reduce`: o bloco global zera animações/transições, e um bloco logo abaixo no fim do CSS mantém eventos e feedbacks **visíveis e estáticos** (eclipse, meteoros, toasts, floaters) durante o tempo em que o JS os mantém em tela. Ao criar animações de saída (`forwards` até `opacity: 0`), lembre de dar um fallback estático nesse bloco.
- Para QA visual com animações, o browser automatizado pode estar com `prefers-reduced-motion: reduce`: use `browse.emulate({ tab, reducedMotion: 'no-preference' })` (e restaure ao final).

## Fluxo recomendado

1. Regra nova → `src/game/` + teste.
2. UI nova → `App.tsx`/`ui/` + CSS.
3. `npm run check` + `npm run build`.
4. Validar no browser (screenshot; conferir `scrollWidth/Height == innerWidth/Height`), com antes → ação → depois: para modais, focar o abridor, abrir, disparar `keydown` de Tab/Shift+Tab no `document.activeElement` e conferir que o foco não sai do diálogo; Escape deve fechar e devolver o foco ao abridor. Para save, injetar pela página `favicon.svg` da mesma origem (ver acima) e nunca no save real do usuário na aba 5173.
5. Deixar o jogo rodando em `http://127.0.0.1:5173/` e a aba aberta/recarregada.
