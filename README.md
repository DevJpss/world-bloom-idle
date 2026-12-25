# World Bloom Idle

Idle/incremental de navegador: um planeta em formação que você desperta clicando,
comprando geradores e upgrades — e cada coisa comprada aparece de verdade no mundo.

## Stack

- **Vite + React 19 + TypeScript** — ideal para idle web (UI/estado/texto/listas), com a lógica de jogo isolada.
- **SVG + CSS** para a cena do planeta, ícones e animações (sem imagens externas, sem emojis).
- **Fontes variáveis**: Bricolage Grotesque (display, via `@fontsource-variable/bricolage-grotesque`) + Plus Jakarta Sans (texto, via `@fontsource-variable/plus-jakarta-sans`); tokens de cor/tipografia em `src/index.css`.
- **localStorage** para save/load + progresso offline.
- **Vitest** para testes da lógica; **oxlint** para lint.

## Como rodar

```bash
npm install
npm run dev        # http://127.0.0.1:5173 (ou npm run dev -- --host 127.0.0.1 --port 5173)
npm run build      # typecheck + build de produção (dist/)
npm run preview    # serve a build de produção
npm test           # roda os testes (vitest)
npm run lint       # oxlint
npm run check      # tsc + testes + lint
```

## Estrutura

```
src/
  game/               # LÓGICA PURA (sem React, testável)
    types.ts          # tipos do estado e das definições
    logic.ts          # geradores (10), 17 upgrades, custos, tick, 6 estágios, prestígio (custo crescente), ferramentas dev
    goals.ts          # "próximo objetivo" (faixa de orientação) + texto do limite offline
    save.ts           # localStorage, backup automático, versão/migração, progresso offline
    telemetry.ts      # eventos anônimos puros: snapshot, log/outbox com limite, ids, export
    leaderboard.ts    # ranking puro: nome (sanitizar/validar/único), normalizar pontuação, ordenar, diário
    *.test.ts         # testes (121)
  telemetry.ts        # cliente de telemetria no browser: localStorage, fila, envio em lote, opt-out, export
  leaderboard.ts      # cliente do ranking: identidade/nome locais, POST/GET /api/leaderboard, poll 3s
  updateCheck.ts      # aviso de nova versão: compara __APP_BUILD__ com /version.json (+ teste)
  ui/
    icons.tsx         # sistema de ícones SVG próprios (48x48, contorno #3a3056)
    planetLayout.ts   # geografia do planeta: ilhas, encaixes de plantas, rotas de pássaros
    planetProgression.ts # marcos visuais (árvores 10/25/50, vila/festival, pássaros, flores) + teste
    PlanetVisual.tsx  # cena SVG do planeta (memoizada)
    PlanetInterior.tsx# janela de close-up: magma → plantas → vila, com céu dia/noite e eventos
    dayCycle.ts       # ciclo dia/noite em função pura do relógio (+ teste)
    orbPacing.ts      # ritmo dos orbes de essência conforme a produção (+ teste)
    sfx.ts            # efeitos sonoros procedurais (Web Audio, sem arquivos)
    SettingsMenu.tsx  # menu de configurações (números, sons, estatísticas anônimas, exportar registro)
    Leaderboard.tsx   # painel de ranking no canto esquerdo da cena (top 6 + sua posição, recolhível)
    NameModal.tsx     # modal "Como podemos te chamar?" (entrar/trocar nome no ranking)
    StatsModal.tsx    # tela de estatísticas do mundo (botão de gráfico no HUD)
    PrestigeModal.tsx # modal de "Renascer o mundo" (prestígio; +2% por semente e custo crescente)
    modalFocus.ts     # próximo índice de foco ao Tab/Shift+Tab dentro de um modal (+ teste)
    useModalFocus.ts  # prende o foco no modal, foca ao abrir e devolve o foco ao fechar
    DevPanel.tsx      # painel de ferramentas de teste (F2)
  App.tsx             # HUD, cena, loja, eventos espaciais, orbes, save automático, telemetria
  App.css             # estilos (tela cheia, sem scroll de página; tema v3 no fim do arquivo)
  index.css           # fontes variáveis + tokens de cor/tipografia
scripts/
  telemetry-report.mjs # relatório de balanceamento (funil, compras, upgrades, onde pararam)
```

## Regras atuais

- **Clique híbrido (clicker + idle)**: cada clique gera `1 + 8% da produção/s` (x2 com Toque de Vida). Cliques rápidos (janela de 1,3s) acumulam o **Pulso**: até 5 pilhas, +20% no valor do próximo clique por pilha (máx. x2). O Pulso só afeta cliques, não a produção passiva, e esfria em 1,3s sem cliques. HUD e o medidor sob o planeta mostram o ganho por clique e as pilhas; começa fraco (clique = 1) e cresce junto com a economia.
- **Geradores** (16 no total; produção por segundo por unidade; liberados pela era do mundo; ganham **Eco da Época** — +25% por era passada desde a era em que surgiram, ver abaixo):
  | id | nome | custo base | produção base | desbloqueia em |
  |----|------|-----------|---------------|----------------|
  | rain | Gota de Chuva | 10 | 0.1/s | Em formação (0) |
  | seed | Semente Mágica | 50 | 0.5/s | Esfriando (1) |
  | tree | Árvore Anciã | 250 | 2/s | Brotando (2) |
  | bird | Ninho de Pássaros | 1200 | 8/s | Florescendo (3) |
  | village | Cabana | 6000 | 30/s | Mundo Vivo (4) |
  | workshop | Oficina | 30.000 | 180/s | Mundo Vivo (4) |
  | temple | Templo | 180.000 | 1400/s | Mundo Vivo (4) |
  | observatory | Observatório | 1.600.000 | 26.000/s | Mundo Radiante (5) |
  | fountain | Fonte dos Desejos | 30.000.000 | 320.000/s | Mundo Radiante (5) |
  | portal | Portal Estelar | 300.000.000 | 3.200.000/s | Mundo Radiante (5) |
  | rocket | Foguete Semente | 8.000.000.000 | 70.000.000/s | Mundo Estelar (6) |
  | station | Estação Orbital | 150.000.000.000 | 1.250.000.000/s | Mundo Estelar (6) |
  | beacon | Farol Estelar | 2.000.000.000.000 | 16.000.000.000/s | Mundo Estelar (6) |
  | forge | Forja Estelar | 100.000.000.000.000.000.000.000 | 250.000.000.000.000.000/s | Mundo Singular (7) |
  | dyson | Manto Solar | 2.000.000.000.000.000.000.000.000 | 5.000.000.000.000.000.000/s | Mundo Singular (7) |
  | singularity | Singularidade | 40.000.000.000.000.000.000.000.000 | 100.000.000.000.000.000.000/s | Mundo Singular (7) |
- **Eco da Época** (`getEraEchoMultiplier(minStage, era)`): todo gerador de uma era anterior ganha **+25% de produção por era passada** desde a era em que surgiu (aditivo: era 5 → chuva ×2,25, semente ×2, árvore ×1,75, pássaro ×1,5, cabana/oficina/templo ×1,25; gerador da própria era ×1). O chip "eco x…" aparece no card e o multiplicador entra em `getGeneratorMultiplier` (junto com upgrades, marcos e trilhas).
- **Custo**: `ceil(baseCost * 1.15^owned)`. Compra em lote (`x1`, `x10`, `Máx`) soma os custos individuais.
- **Marcos de gerador**: a cada 25 / 50 / 100 / 200 / 400... unidades (dobra o limiar) o multiplicador daquele gerador **dobra** (x2, x4, x8...). O card mostra o multiplicador atual e quanto falta pro próximo marco.
- **Transição de estágio**: ao subir de estágio toca um aviso “O mundo evoluiu” e uma onda de vida (anéis + clarão) atravessa o planeta.
- **Upgrades únicos** (compra única, **30 no total**, ordenados por custo; upgrades de gerador só aparecem depois que o gerador desbloqueia; upgrades com `minStage` próprio — globais das eras 6/7, eventos e Pulso — esperam a era indicada; antes disso ficam "bloqueado / Desbloqueia em: <era>"; o catálogo completo com as trilhas é **301 upgrades**):
  | id | nome | custo | efeito |
  |----|------|-------|--------|
  | touch | Toque de Vida | 100 | clique x2 |
  | cloud | Nuvem Carregada | 250 | Gotas de Chuva x2 |
  | fertilizer | Adubo Encantado | 750 | Sementes Mágicas x2 |
  | song | Canção do Mundo | 2.000 | produção automática x2 |
  | roots | Raízes Profundas | 2.500 | Árvores Anciãs x2 (Brotando) |
  | pulse | Pulso Firme | 3.000 | janela do Pulso 1,3s → 2,2s |
  | melody | Canto em Coro | 12.000 | Ninhos de Pássaros x2 (Florescendo) |
  | symphony | Sinfonia do Mundo | 30.000 | produção automática +50% |
  | hearth | Lar Acolhedor | 60.000 | Cabanas x2 (Mundo Vivo) |
  | cup | Cálice da Lua | 250.000 | limite offline 8h → 24h |
  | tools | Ferramentas Finas | 800.000 | Oficinas x2 |
  | faith | Fé Renovada | 4.000.000 | Templos x2 |
  | heart | Coração do Mundo | 12.000.000 | produção automática +50% |
  | lens | Lentes de Cristal | 35.000.000 | Observatórios x2 (Mundo Radiante) |
  | waters | Águas Sagradas | 350.000.000 | Fontes dos Desejos x2 |
  | cosmos | Coração do Cosmos | 1.500.000.000 | produção automática +50% |
  | alignment | Alinhamento Estelar | 6.000.000.000 | Portais Estelares x2 |
  | sky_eyes | Olhos no Céu | 7.000.000 | eventos cósmicos duram +50% (Mundo Radiante) |
  | pulse_max | Pulso Maior | 25.000.000 | Pulso acumula até 10 pilhas (x3) (Mundo Radiante) |
  | comet | Toque de Cometa | 600.000.000 | clique x2 (Mundo Radiante; total x4 com Toque de Vida) |
  | pulse_flow | Pulso Contínuo | 1.000.000.000 | janela do Pulso x2 (2,2s → 4,4s) (Mundo Radiante) |
  | fuel | Motor de Estrelas | 120.000.000.000 | Foguetes Sementes x2 (Mundo Estelar) |
  | sky_echo | Ecos do Cosmos | 4.000.000.000 | buffs de eventos +25% (Mundo Radiante) |
  | constellation | Constelação Viva | 40.000.000.000 | produção automática +50% (Mundo Estelar) |
  | greenhouse | Estufa Pressurizada | 2.500.000.000.000 | Estações Orbitais x2 (Mundo Estelar) |
  | prism | Prisma do Farol | 35.000.000.000.000 | Faróis Estelares x2 (Mundo Estelar) |
  | bellows | Foles Cósmicos | 1.500.000.000.000.000.000.000.000 | Forjas Estelares x2 (Mundo Singular) |
  | swarm | Enxame Solar | 30.000.000.000.000.000.000.000.000 | Mantos Solares x2 (Mundo Singular) |
  | awakening | Despertar do Cosmos | 150.000.000.000.000.000.000.000.000 | produção automática x2 (Mundo Singular) |
  | horizon | Horizonte de Eventos | 600.000.000.000.000.000.000.000.000 | Singularidades x2 (Mundo Singular) |
- **Trilhas de aprimoramento (upgrades repetíveis — o catálogo grande):** 23 trilhas com **271 níveis** no total, cada nível é um upgrade do catálogo (30 únicos + 271 níveis = **301 upgrades**). Zera no Renascer, como os geradores. Custo do próximo nível = `ceil(baseCost × costMultiplier^nível)` (`getTrailCost`); `TRAILS`/`TRAIL_LEVELS_TOTAL`/`UPGRADE_CATALOG_SIZE` em `logic.ts`.
  - **16 trilhas de gerador** (`gen_<id>`, 14 níveis, ×2 de produção do gerador por nível, começa na era do gerador): Chuva Densa 2.400 (×25/nível), Sementes Férteis 12K, Raízes Eternas 60K, Voo Alto 280K, Vilas Prósperas 1,4M, Oficinas Mecânicas 7,2M, Templos Sagrados 40M, Céus Profundos 360M, Águas Milagrosas 6B, Passagens Estáveis 60B, Frotas Semente 400B, Estufas Orbitais 7,5T, Luz Constante 100T, Forjas Atômicas 10Qa, Mantos Dourados 250Qa, Horizontes Infinitos 10Qi (todas ×25 por nível; custos em base 1000: K=10³, M=10⁶, B=10⁹, T=10¹², Qa=10¹⁵, Qi=10¹⁸).
  - **7 trilhas utilitárias:** Sinfonia Cósmica (global ×1,5/nível, 22 níveis, base 500K ×30), Toque Radiante (clique ×1,25/nível, 7 níveis, base 2K ×60), Respiração do Pulso (janela do Pulso ×1,5/nível, 3 níveis, 25K ×40), Pulso Expansivo (+1 pilha máxima/nível, 5 níveis, 100K ×50), Ecos do Cosmos (força de buffs ×1,15/nível, 5 níveis, 30M ×20, era 5), Olho que Tudo Vê (duração de eventos ×1,2/nível, 4 níveis, 12M ×20, era 5), Cálice Eterno (limite offline ×2/nível, 2 níveis, 8M ×1000, era 5 → 8h/16h/32h base, até 96h com o Cálice da Lua).
  - Os efeitos entram em `getGeneratorMultiplier`, `getClickValue`, `getClickComboWindow`, `getClickComboMax`, `getEventPowerMultiplier`, `getEventDurationMultiplier` e `getOfflineCapSeconds`. A aba **Trilhas** mostra nível, pips, efeito atual, próximo efeito e custo; `countTrailLevels`/`countOwnedUpgrades` alimentam conquistas e contratos. `devMaxTrails` (painel dev "Liberar todos") maximiza tudo.
- **Pulso com teto variável:** `getClickComboMax(upgrades, trails)` = 5 base × `pulse_max` (x2 → 10 pilhas, x3 no clique) + 1 por nível de "Pulso Expansivo" (até 15 pilhas). `generateEssence` satura nesse teto; o medidor de Pulso desenha um pip por pilha máxima.
- **Eventos com upgrades:** `applySpaceEvent` multiplica a duração por `getEventDurationMultiplier` (Olhos no Céu ×1,5 + trilha) — vale para o tempo do buff (meteoro 20s, eclipse 15s) e para o bônus da chuva de estrelas (30s) — e a força do buff por `getEventPowerMultiplier` (Ecos do Cosmos ×1,25 + trilha).
- **Próximo objetivo** (`goals.ts`, puro e testado): faixa no topo da loja com um objetivo por vez e barra de progresso — primeiro toque → primeira Gota de Chuva → estágios e primeiros geradores (Esfriando/Brotando/Florescendo/Mundo Vivo) → primeiro upgrade (Toque de Vida) → primeira Cabana → **Renascer** (dourado quando já dá) → primeira Oficina → primeiro Templo → **Mundo Radiante (10M)** → primeiro Observatório → primeira Fonte dos Desejos → primeiro Portal Estelar → **Mundo Estelar (100B)** → primeiro Foguete Semente → primeira Estação Orbital → primeiro Farol Estelar → **Mundo Singular (10^24)** → primeira Forja Estelar → primeiro Manto Solar → primeira Singularidade → Renascer de novo. Objetivos de compra ficam dourados com 100% quando a essência já paga o custo; é só orientação, não bloqueia nada. O ciclo recomeça após cada Renascer.
- **Eras do mundo (8)** (por `totalEssence` da run; `STAGE_THRESHOLDS` = [0, 30, 200, 1.000, 5.000, 10.000.000, 100.000.000.000, 10^24], `STAGE_NAMES` = Em formação, Esfriando, Brotando, Florescendo, Mundo Vivo, Mundo Radiante, **Mundo Estelar (100B)**, **Mundo Singular (10^24 = 1 septilhão)**): Cada era muda o planeta e libera geradores/visuais; o Mundo Radiante deixa o planeta com halo/brilho mais quente (sem aro) e a janela com aurora, chão mais claro e céu dourado-azulado. **Civilização**: em Mundo Vivo a linhagem **Cabana → Oficina → Templo** constrói a vila; no Mundo Radiante entram **Observatório** (domo com telescópio na colina esquerda), **Fonte dos Desejos** (praça à esquerda das casas) e **Portal Estelar** (margem direita do lago); no **Mundo Estelar** entram **Farol Estelar** (torre com feixes no rochedo esquerdo), **Foguete Semente** (rampa no extremo direito, decola em loop) e **Estação Orbital** (estufa-domo em anel, flutuando no alto à esquerda); no **Mundo Singular** entram **Forja Estelar** (plataforma flutuante com bigorna e estrela, alto à direita), **Manto Solar** (arco de 10 painéis dourados no topo do céu) e **Singularidade** (buraco negro com disco de acreção no alto do centro). Todos aparecem conforme são comprados. **Posicionamento testado** (`ui/windowLayout.ts`): zonas ocupadas por farol (x 3–30), observatório (33–76), fonte (160–200), vila (190–293), lago (275–345, a partir de Brotando), portal (350–380) e foguete (380–400) escondem qualquer planta/árvore cuja meia-largura encoste nelas (antes, brotos ficavam embaixo do Observatório, a árvore 338 nascia dentro do lago e a flor 266 ficava sob a oficina). **Ritmo (simulação gulosa sem Renascer, 2 cliques/s nos primeiros 5 min, comprando upgrades assim que dá):** 5K ~6 min, 1ª Oficina ~30 min, 1º Templo ~38 min, 10M/Mundo Radiante ~39 min, 100M ~51 min, 1B ~1h00, 1º Observatório ~50 min (a faixa de objetivo aponta para ele antes), 1ª Fonte ~1h03, 1º Portal ~1h11, 10B ~1h08, todos os 17 upgrades ~1h22 (touch 2,7min, cloud 4,7, fertilizer 11, song 17,5, roots 18,5, pulse 19, melody 25, symphony 30, hearth 33, cup 40, tools 46, faith 54, heart 58,5, lens 1h04, waters 1h12, cosmos 1h16, alignment 1h22), 100B ~1h16, 1T ~1h25.
- **Conquistas (306, agrupadas em 25 grupos)** — `ACHIEVEMENTS`, `ACHIEVEMENT_CATALOG_SIZE`, `ACHIEVEMENT_GROUP_ORDER`/`ACHIEVEMENT_GROUP_TITLES`: **43 manuais** (as 32 históricas + `first_trail`, `first_rocket`, `first_station`, `first_beacon`, `era_stellar`, `first_forge`, `first_dyson`, `first_singularity`, `era_singular`, `all_buildings` [1 de cada um dos 16 geradores], `all_trails` [todas as trilhas no nível máximo]) e **263 geradas por modelo**: escada de posse de cada gerador (1/5/10/25/50/100/250/500/1000/2500, sem duplicar as manuais; 144), essência vitalícia (10M, 1B, 100B, 1T … 1 decilhão = 10^33; 25), Sementes de Luz (10 … 2,5M; 15), Renascer (2, 4, 6 … 500; 17), cliques (10 … 1M; 15), eventos (1 … 10K; 12), upgrades totais (5 … 300; 15 — conta únicos + níveis de trilha), geradores totais (25 … 250K; 13) e tempo de jogo (1h, 6h, 1 dia, 3 dias, 1 semana, 2 semanas, 1 mês; 7). Cada uma dá **+1% de produção** permanente (`ACHIEVEMENT_BONUS` → até +306%). A aba **Conquistas** virou acordeões por grupo (`ui/AchievementsPanel.tsx`, memoizado): cada grupo fechado mostra "Próxima: …" e x/y; aberto lista os cards. Saves antigos ganham as novas como bloqueadas (as já conquistadas continuam).
- **Prestígio (Renascer) — curva logarítmica (v4)**: disponível a partir de **5.000** de essência na run (Mundo Vivo). Ganho de Sementes de Luz = `floor(PRESTIGE_SEED_RATE × log10(total / (500 × 2^Renasceres)) + 1e-9)` com `PRESTIGE_SEED_RATE = 10` e `PRESTIGE_BASE = 500` (`getPrestigeGain(total, prestigeCount)`). O custo em essência **dobra a cada Renascer** (`PRESTIGE_COST_GROWTH = 2`): `getPrestigeRequirement(count) = max(5.000, ceil(500 × 2^count × 10^(1/10)))` (5.000 nos 3 primeiros ciclos; 5.036 no 4º; 10.072 no 5º; 40.286 no 7º; no ciclo 73 ≈ 2,97 × 10^24). Cada semente dá **+2% de produção** permanente (`PRESTIGE_SEED_BONUS`). Exemplos: 1º Renascer a 5.000 → **10 sementes**; a 18.000 → 15; a 1,8M → 35; a 100M → 53; a 10^24 → 213 (com 20 Renasceres → 152). **Por que mudou:** com `sqrt`, runs das eras 6/7 (10^15–10^24 de total) rendiam 10^6–10^10 sementes de uma vez e explodiam a produção (×10^5 ou mais) — a simulação mostrava 133 milhões de sementes em 40 min. O log mantém o ganho em centenas de sementes por ciclo mesmo no fim do jogo. Zera essência da run, geradores, upgrades, **trilhas**, era e Pulso; mantém conquistas, sementes, cliques, contratos, essência vitalícia e o cosmético escolhido. `PrestigeModal`, `StatsModal` e a faixa de objetivo derivam tudo de `getPrestigeGain`/`getPrestigeRequirement`.
- **Visualização interna**: janela de close-up na base da cena mostra a superfície de perto conforme a era e o que você comprou (magma → rocha/chuva → plantas/peixes → vila → Mundo Radiante). Cada **Cabana** comprada vira uma casinha na ilha e na janela: 2+ soltam fumaça e 3 formam a vila com fogueira. Com **Observatório** aparece um domo azul com telescópio dourado na colina da esquerda (janela acesa à noite); com a **Fonte dos Desejos**, uma fonte de água azul na praça com brilho suave; com o **Portal Estelar**, um portal oval dourado/azul à direita do lago com núcleo luminoso pulsante (e brilho à noite). No estágio 5 a janela ganha uma **aurora** animada no céu e o planeta um halo mais quente (sem aro).
- **Cena viva (fundo, planetas ao redor e lua)**: no fundo do `.world-scene` o campo de estrelas pontilhado deriva devagar, as nebulosas (ciano, violeta e uma dourada) flutuam com escala/opacidade variando, há um **redemoinho de cores** lento (`space-swirl`, 64s) atrás do planeta e estrelas cadentes decorativas ocasionais (3, 14–23s, escondidas por padrão). As estrelas cintilam com durações variadas. Os **planetas ao redor** (`mp-a` rosa com anel e `mp-b` menta) flutuam, pulsam o brilho e o anel do rosa balança. Uma **lua** (`moon-flight` › `moon-orbit` › `orbit-moon` › `moon-face`, 18s, contra-rotação para manter a face) orbita o planeta por fora do disco, com crateras e brilho — o tamanho dela é `clamp(20px, 3.3vh, 30px)` e o sol da cena foi ajustado para `clamp(44px, 7.2vh, 66px)` para os dois fazerem sentido no eclipse (ela é a mesma lua que cobre o sol; ver Eclipse visual). O antigo **anel/órbita tracejada ao redor da Terra** (`.scene-orbit`) e o aro dourado do planeta (box-shadow `0 0 0 8px` dos estágios 4/5 e do Pulso) foram **removidos** — o planeta não tem mais anel. Com `prefers-reduced-motion`, tudo para (a lua fica parada no topo, estrelas cadentes somem, planetas ficam na pose final).
- **Mecânicas que desbloqueiam com o progresso (anti-estagnação):**
  - **Contratos Cósmicos** (`getActiveContract`, `isContractsUnlocked`, `contractsDone` no save): desbloqueiam **depois do 1º Renascer** e aparecem numa faixa roxa logo abaixo do "Próximo objetivo" (com contador de cumpridos, barra e recompensa). A sequência é infinita e alterna **essência vitalícia → cliques → eventos → geradores totais → upgrades totais (únicos + trilhas)** com metas que crescem por tier (25K ×5^t; 150 ×1,8^t; 3 ×1,55^t; 10 ×2,1^t; escada de upgrades 5…180 em 12 tiers e depois volta para essência). Cada contrato pago na hora (sem botão de resgate): **+1 semente de luz** (+1 extra a cada 15 contratos) **+ 60s de produção**; ao concluir, um flash "Contrato cósmico cumprido" aparece na cena e o evento `contract_done` vai para a telemetria. `applyAchievements` resolve contratos em sequência (até 200 por chamada) e reaplica conquistas liberadas pelas recompensas.
  - **Mordomo Estelar** (desbloqueia na era 6 — `isStewardUnlocked`): faixa na loja com 3 chaves salvas em `world-bloom-idle:steward:v1`: **Geradores** (compra sozinho o gerador desbloqueado mais barato que dá para pagar, até 6 por tick de 800ms), **Milagres** (compra sozinho os upgrades únicos disponíveis) e **Toque automático** (só na era 7 — `isAutoClickUnlocked`: `generateAutoEssence` a cada 1,5s, um clique "seco" com o valor base sem acumular Pulso, contando cliques). O toggle dispara o evento `steward_toggle`; compras automáticas geram no máximo um `steward` a cada 8s.
  - **Toque automático** (era 7): ver acima — uma das opções do Mordomo Estelar.
- **Guarda-roupa do planeta (cosméticos / skins, `src/game/cosmetics.ts`):** botão de cabide no HUD abre o modal `ui/WardrobeModal.tsx` (foco preso/Esc). 7 opções puramente visuais: Visual natural e **Cartola Cósmica** (sempre), **Flor na Cabeça** (1K vitalício), **Óculos de Sol** (Mundo Radiante), **Coroa Dourada** (1 Renascer), **Auréola Estelar** (Mundo Estelar) e **Capacete de Explorador** (Mundo Singular). Desbloqueios usam `lifetimeEssence`/`prestigeCount` (não somem no Renascer); `resolveEquippedCosmetic` cai para "none" se o cosmético salvo estiver bloqueado. A escolha fica em `world-bloom-idle:cosmetic:v1` (fora do save; não muda produção). `PlanetVisual` desenha o acessório por cima do globo (`.planet-cosmetic`).
- **Escala visual por marcos** (`ui/planetProgression.ts`, puro e testado): as 4 árvores do planeta e da janela **crescem e ganham aura** com 10, 25 e 50 Árvores Anciãs compradas; a vila ganha **bandeirinhas e lanternas de festa** com 25+ Cabanas. Com **100+/250+ Árvores** surge uma **floresta** de árvores extras no planeta e na janela; com **50+ Cabanas** nasce uma **ponte** de madeira sobre o lago e com **100+ Cabanas** um **barquinho à vela**; até **3 pássaros** voam (a terceira rota aparece com 3+ ninhos); flores surgem também com 10+ Sementes Mágicas (além do Adubo e das eras Florescendo/Mundo Vivo).
- **Céu dia/noite (ciclo de 2 min)**: a janela tem sol, lua, estrelas, nuvens, fogueiras e janelinhas acesas à noite, vagalumes e véu noturno; o terminador do planeta na cena gira sincronizado com a mesma fase (`dayCycle.ts`: 0 = amanhecer, 0.25 = meio-dia, 0.5 = anoitecer, 0.75 = meia-noite). O rótulo no canto da janela mostra a era e o momento (Dia/Noite/Amanhecer/Anoitecer/Eclipse).
- **Orbes de essência**: saem dos elementos comprados e voam até o contador; quanto maior a produção por segundo, mais rápido saem e mais rápido chegam (`ui/orbPacing.ts`).
- **Eventos espaciais com efeito mecânico** (`applySpaceEvent`, testado) — **ocasionais**: o primeiro acontece ~45s após abrir o jogo e depois um a cada **2–4 minutos** (`getNextSpaceEventDelay`), com sorteio ponderado (`pickSpaceEventKind`): meteoro 45%, chuva de estrelas 35%, eclipse 20%. Os buffs duram 15–20s, então não ficam sobrepostos:
  - **Meteoro** → *Poeira estelar*: +30% de produção por 20s.
  - **Eclipse** → *Alinhamento cósmico*: x2 de produção por 15s.
  - **Chuva de estrelas** → *Desejo realizado*: ganho imediato de 30s de produção.
  - O buff ativo aparece numa pílula no topo da cena com nome, multiplicador e segundos restantes; `tick` consome o tempo do buff (e o resto do intervalo roda na taxa base). Os bônus são transitórios (não vão para o save) e `eventsSeen` conta todos os eventos presenciados.
  - **Eclipse visual (a mesma lua):** a lua que orbita o planeta é quem faz o eclipse — não existe mais lua “de fora” nem sol duplicado na cena. Ao começar o evento, o jogo mede a posição atual da lua e do sol (`--eclipse-dx/--eclipse-dy`, `--eclipse-moon-scale` ≈ diâmetro do sol ÷ diâmetro da lua × 1,06); a órbita pausa e a lua voa da sua posição até o centro do sol (22% do tempo), escurece (`brightness(0.34)`) e cresce até cobri-lo (escala ~×2,3; o disco dela fica ~6% maior que o sol), a coroa dourada aparece em volta (`.eclipse-corona`), o céu escurece (`.sky-eclipse`) e ela volta para a mesma posição da órbita (62–100%), que retoma o giro. O planeta olha para cima com boca de “o”. Na **janela**, a lua do eclipse parte da posição normal da lua no céu (`--win-moon-x/--win-moon-y`) em vez de entrar pela borda direita, cresce de ~66% até cobrir o sol (lua 9,7%/máx 50px contra sol 9%/máx 46px) e volta para o mesmo ponto; coroa/veu seguem o sol da janela (`--eclipse-x/--eclipse-y`). Em `prefers-reduced-motion`, a lua fica parada na frente do sol com a coroa, estática, nos dois quadros.
  - Meteoros e chuva de estrelas também cruzam o céu da janela.
- **Novidades nas abas (selos numéricos que somem ao clicar)** — `src/game/novelties.ts` (puro, testado em `novelties.test.ts`): o selo numérico de cada aba agora conta o que há de **novo** ali desde a última vez que o jogador clicou nela — **Geradores**: geradores já liberados pela era (não a quantidade comprável); **Upgrades**: upgrades únicos já liberados pela era (comprados ou não); **Trilhas**: trilhas já liberadas pela era; **Conquistas**: conquistas desbloqueadas. Clicar na aba marca os ids novos daquela categoria como vistos (o selo some, os outros selos continuam) e os itens recém-vistos ganham um chip dourado **“Novo”** (ou **“Nova”** nas conquistas, com `+N novas` no cabeçalho do grupo e destaque no card) durante aquela visita à aba. Clicar de novo na mesma aba (já sem novidades) ou trocar de aba limpa os chips. O que já foi visto não volta a contar como novidade depois de um Renascer; “Apagar progresso” zera tudo. A contagem de “disponíveis para comprar agora” saiu dos selos das abas e virou uma linha discreta dentro de cada aba (“N geradores disponíveis para comprar agora”, “· N disponíveis agora” nas notas de catálogo de Upgrades/Trilhas). Preferência em `world-bloom-idle:novelties:v1` (`{ generators, upgrades, trails, achievements }` com os ids já vistos; lixo/ids desconhecidos são descartados por `sanitizeNoveltySeen`).
- **Acessibilidade de movimento**: com `prefers-reduced-motion: reduce`, animações decorativas param, mas eventos e avisos (meteoro, eclipse, toasts, números de clique) continuam visíveis de forma estática enquanto duram.
- **Configurações** (engrenagem no HUD): liga/desliga **números abreviados** no contador (desligado mostra todos os dígitos, ex. `11.800.000`), os **sons** e as **Estatísticas anônimas** (coleta/telemetria; padrão ligado). Há também **Exportar registro de jogo**, que baixa um JSON com os eventos locais desta sessão e do save. Preferências em `world-bloom-idle:settings`, `world-bloom-idle:muted` e `world-bloom-idle:telemetry:enabled:v1`.
- **Estatísticas** (botão de gráfico no HUD, ao lado da engrenagem): modal com resumo (essência, produção/s, ganho por clique base/Pulso, tempo da run, tempo total, cliques, eventos cósmicos), legado (total da run, vitalício, sementes com o bônus atual, renascimentos, custo das sementes neste ciclo, próximo Renascer, bônus global, Pulso), **produção por gerador** (quantidade, +/s e % de participação com barra, incluindo buffs) e progresso (era, conquistas x/32, upgrades x/17, geradores totais, buff ativo). Tempo e eventos são persistidos no save. O modal prende o foco do teclado (Tab/Shift+Tab circulam só pelos controles dele), foca o botão de fechar ao abrir e devolve o foco ao botão de estatísticas ao fechar (Esc ou clique fora); o modal de Renascer começa em “Agora não” pelo mesmo motivo.
- **Offline**: 100% da produção por até 8h (até 24h com o Cálice da Lua; `getOfflineCapSeconds` decide o teto); aviso de boas-vindas com o ganho e o limite atingido, se houver.
- **Aviso de nova versão (F5)**: cada build embute um ID (`__APP_BUILD__`, via `define` no `vite.config.ts`) e gera `dist/version.json`; a página consulta `./version.json` sem cache a cada **20s** (e ao voltar para a aba). Se o ID do servidor for diferente do build carregado, aparece um botão dourado no topo da cena — **“Nova versão disponível · Atualizar (F5)”** — que ao clicar recarrega (o save é gravado no `beforeunload`) e já entra no build novo. No `npm run preview`/túnel, `/version.json` lê `dist/version.json` do disco a cada request: um `npm run build` novo já faz quem está com a página aberta ver o aviso sem reiniciar o preview. Só pega quem já está com uma página que tenha essa checagem (builds anteriores precisam de um F5 manual uma vez).
- **Save**: automático a cada 5s, ao esconder a aba e ao sair. Chaves `world-bloom-idle:save:v1` (principal) e `world-bloom-idle:save:v1:bak` (backup automático do save principal anterior válido). Se o principal corromper, o jogo carrega o backup (com o offline calculado pelo horário dele) e mostra o aviso “Backup recuperado”; o autosave seguinte repara o principal sem tocar no backup bom. Saves com `version` maior que a do jogo são recusados e **não** são sobrescritos (aviso “Save de uma versão mais nova”, autosave pausado até um reset explícito). O campo `version` é gravado desde a v1 e `migrateSaveData` encadeia migrações futuras.

## Expansão v4 — ritmo simulado (7 dias)

Simulador guloso (`npm run balance:sim -- --days=7 --prestige=off|ratio0.5`), 2 cliques/s nos primeiros 5 min de cada run, compras escolhidas por payback (custo ÷ ganho de produção), eventos a cada 3 min, começando do zero:

- **Sem Renascer:** era 5 ~18 min, **Mundo Estelar ~26 min**, **Mundo Singular ~1 dia e 2 h**; ao fim de 7 dias: 275/301 upgrades, 195/306 conquistas, 5,04 × 10^32 de essência vitalícia.
- **Com Renascer (ganho ≥ 50% das sementes atuais):** 1º Renascer ~10 min (+25 sementes), era 5 ~15 min, era 6 ~17 min, era 7 ~1h24; 200 upgrades ~1h03, 250 ~6h45, 280 ~2 dias; ao fim de 7 dias: **283/301 upgrades, 209/306 conquistas, 31 contratos, 964 sementes, 5 Renasceres**, 1,8 × 10^38 de vitalícia. As conquistas de tempo (até "Um mês de mundo") e `all_trails`/`all_buildings` ficam como metas de longo prazo além da primeira semana — o jogo continua rendendo com Renascer, contratos e o resto das trilhas.
- **Contratos e afins não simulados por completo:** cliques/eventos são aproximados no simulador; números reais variam com o tempo de aba aberta e com o humor do jogador.

## Ferramentas de desenvolvimento

- Botão de **sliders** no canto superior esquerdo da cena (ou **F2**) abre o painel de teste:
  - Essência: +100 / +1K / +10K / +100K
  - Geradores: +1 ou +10 de cada
  - Upgrades: liberar todos (os 30 milagres + todas as trilhas no nível máximo — `devMaxTrails(devUnlockUpgrades(state))`)
  - Estágio do mundo: pular para qualquer uma das 8 eras
  - Prestígio: +1 ou +5 sementes de luz
  - Eventos espaciais: Meteoro, Chuva de estrelas, Eclipse
  - Céu (dia/noite): Amanhecer, Dia, Anoitecer, Noite (pula a fase do ciclo)
  - Tempo: +1 min / +1 h de produção
  - Apagar progresso
- O painel aparece em `npm run dev`; em build de produção, use `?dev=1` na URL.
- As ações são funções puras em `src/game/logic.ts` (`devAddEssence`, `devAddGenerators`, `devUnlockUpgrades`, `devMaxTrails`, `devJumpStage`, `devSimulate`, `devAddSeeds`). `devAddGenerators` soma +1/+10 nos 16 geradores (inclusive os bloqueados por era), `devJumpStage` aceita 0..7.
- `npm run balance:sim -- --days=7 [--prestige=off|ratio0.5|greedy|seedx2] [--trace=1 --traceFrom=<s> --traceTo=<s>]` roda o simulador guloso de balanceamento (`scripts/balance-sim.mjs`, fora do build).

## Telemetria e balanceamento (entender o que os jogadores fazem)

O jogo registra **eventos anônimos de jogo** para descobrir onde os jogadores param, quanto tempo levam em cada marco e quais geradores/upgrades usam — e ajustar o balanceamento com dados.

- **O que é coletado:** nenhum dado pessoal. Um ID aleatório anônimo fica no `localStorage` (`world-bloom-idle:telemetry:player:v1`); cada sessão tem um ID próprio. Eventos: `session_start` (snapshot inicial + viewport + `reducedMotion` + `newPlayer`), `offline_return`, `save_recovered`, `save_blocked_newer`, `heartbeat` (a cada 60s e ao esconder a aba, com snapshot), `session_end`, `buy_generator` (id, quantidade, custo, total, produção/s), `generator_milestone`, `buy_upgrade` (id, custo), `achievement`, `stage_up`, `space_event`, `goal_change` (de → para), `prestige` (ganho, sementes, ciclo, total antes, tempo da run) e `save_reset`. O snapshot tem tempos de jogo, essência, era, prestígio, sementes, cliques, eventos vistos, upgrades comprados, conquistas e contagem de geradores.
- **Privacidade/controle:** o padrão é ligado; nas **Configurações** o jogador pode desligar **Estatísticas anônimas** (nada é registrado nem enviado e a fila é esvaziada). O botão **Exportar registro de jogo** baixa um JSON com o log local + fila. O coletor local NÃO grava endereço IP.
- **No navegador:** o log local fica em `world-bloom-idle:telemetry:log:v1` (últimos 400 eventos) e a fila em `world-bloom-idle:telemetry:outbox:v1` (até 240). Os eventos vão em lotes para `POST /api/telemetry` (debounce de 3,5s, flush a cada 20s, `sendBeacon` ao esconder/fechar a aba). `VITE_TELEMETRY_URL` muda o destino; `VITE_TELEMETRY_URL=off` (ou vazio) desliga a rede e deixa só o log local.
- **Coletor em dev/preview/túnel:** o plugin `telemetryCollector` do `vite.config.ts` atende `/api/telemetry` no `npm run dev` e no `npm run preview`, gravando uma linha NDJSON por lote em `telemetry/events.ndjson`. Sessões de teste (`npm run dev` ou `?dev=1`) vão para `telemetry/dev.ndjson` e são ignoradas pelo relatório por padrão. A pasta `telemetry/` está no `.gitignore`. Depois de mudar o `vite.config.ts`, reinicie o dev/preview (o túnel cloudflared só aponta para a porta 4173, não precisa recriar).
- **Ler os dados:** `npm run telemetry:report` (ou `npm run telemetry:report -- --include-dev`, `--json`, `--file caminho/events.ndjson`) lê `telemetry/events.ndjson` e mostra: jogadores/sessões, duração observada, funil de marcos com tempo mediano (1º gerador, 1º upgrade, estágios 1–4, 1ª Cabana/Oficina/Templo, 1º Renascer), compras por gerador, upgrades comprados por sessão (todos os 13, inclusive os que ninguém comprou), eventos espaciais, retornos offline, onde as sessões pararam (era, último objetivo, sessões com Renascer pronto sem renascer) e a lista de jogadores com o snapshot final. O script exclui sessões `dev` por padrão e deduplica reenvios.
- **Produção estática (Netlify/Vercel/itch/GitHub Pages):** a API do plugin não existe nesses hosts; o jogo continua funcionando (log local + exportar), mas o envio para `/api/telemetry` falha em silêncio. Para coletar de lá, faça o build com `VITE_TELEMETRY_URL=https://seu-coletor` apontando para um endpoint próprio (ex.: Cloudflare Worker/D1, Vercel Function, Apps Script) que aceite `POST` JSON `{ v, app: "world-bloom-idle", playerId, sessionId, dev, sentAt, events: [...] }` e responda 2xx (com CORS se for outro domínio). Para desligar a rede no build: `VITE_TELEMETRY_URL=off`.
- **Exemplo prático:** no link do túnel (preview), quem abrir sem `?dev=1` cai em `telemetry/events.ndjson`; rode `npm run telemetry:report` depois de alguns testes para ver onde as pessoas param e ajustar custos, metas e duração dos buffs.

## Ranking de essência (entre amigos, em tempo real)

- **Ao entrar:** na primeira visita (sem nome salvo) abre o modal **“Como podemos te chamar?”** — nome de 2 a 16 caracteres, único sem diferenciar maiúsculas/minúsculas; “Agora não” deixa jogar sem entrar no ranking (o painel depois tem o botão “Entrar no ranking”). Depois de escolhido, o nome fica salvo e não pergunta de novo; pode ser trocado pelo link **“trocar nome”** no rodapé do painel. Esc fecha/cancela; o foco fica preso no modal.
- **Painel no lado esquerdo da cena** (`.leaderboard`, canto superior esquerdo do `.world-scene`): mostra o **top 6** por **essência vitalícia** (total gerado desde o início, nunca zera no Renascer), a sua linha destacada em menta (mesmo que você esteja fora do top 6, ela aparece embaixo) e o rodapé “Você: #N de M”. O cabeçalho tem o troféu, sua posição (`#N`), um ponto “ao vivo” e o botão de recolher/expandir (estado salvo em `world-bloom-idle:leaderboard:collapsed:v1`); recolhido vira uma pílula “Ranking #N”. Em `npm run dev` o painel desce para não cobrir o botão do painel dev. O título de cada linha mostra a essência completa e a produção/s atual.
- **Tempo real:** a cada **3 segundos** o cliente com nome envia sua pontuação (`POST /api/leaderboard`) e usa a própria resposta (já com o ranking atualizado); sem nome, só consulta (`GET /api/leaderboard?player=<id>`). Falha de rede mantém o último ranking visível, marca o ponto como offline e tenta de novo a cada 8s; nunca atrapalha o jogo.
- **Métrica/desempate:** `lifetimeEssence` (piso); empate por `essencePerSecond`, depois `prestigeCount`, depois nome (pt-BR) e `playerId`. O servidor também limita valores absurdos, exige `playerId` válido e nome válido; nome repetido devolve `409 name_taken` (o modal mostra “Esse nome já está em uso. Escolha outro.”). Jogadores ativos aparecem por 7 dias; o diário guarda por 30 dias (máx. 500 jogadores).
- **Armazenamento local:** `world-bloom-idle:player-name:v1` (nome), `world-bloom-idle:leaderboard:player:v1` (ID anônimo do ranking, separado do ID da telemetria), `world-bloom-idle:player-name-skipped:v1` (“Agora não”) e `world-bloom-idle:leaderboard:collapsed:v1`.
- **Servidor (dev/preview/túnel):** `vite.config.ts` registra `/api/leaderboard` (GET/POST) em `npm run dev` e `npm run preview`. O ranking vive num **diário append-only** `telemetry/leaderboard.ndjson` (uma linha JSON por envio, fora do git): o GET reduz pela versão mais recente de cada jogador e filtra inativos; o POST relê o diário, valida nome único, acrescenta a linha e compacta (tmp + rename) quando passa de 300 linhas. Assim `npm run dev` (porta 5173) e `npm run preview` (4173/túnel) **compartilham o mesmo ranking** sem um sobrescrever o outro.
- **Limitações/privacidade:** o nome escolhido é público no ranking; não há login nem senha e o cliente envia a própria pontuação — é um ranking social para testar com amigos, não uma competição à prova de trapaça. Em hospedagem estática o endpoint não existe: o painel mostra “Ranking indisponível agora” e o jogo segue normal; para usar em produção aponte `VITE_LEADERBOARD_URL` para uma API que implemente o mesmo GET/POST (ou `VITE_LEADERBOARD_URL=off` para desligar). Para zerar o ranking: pare dev/preview, apague `telemetry/leaderboard.ndjson` e suba de novo (quem estiver com o jogo aberto volta a entrar no próximo envio).

## Publicar para testar com alguém

- `npm run build` gera `dist/` (site 100% estático; `base: './'` no `vite.config.ts` já deixa o build portátil para subpasta ou domínio próprio).
- Opções de hospedagem gratuita: **Netlify Drop** (arrastar a pasta `dist/` em app.netlify.com/drop), **Cloudflare Pages / Vercel** (build `npm run build`, saída `dist`), **GitHub Pages** ou **itch.io** (zipar o conteúdo de `dist/` como projeto HTML5).
- O painel dev aparece só em `npm run dev` ou com `?dev=1` na URL; para amigos, compartilhe o link sem `?dev=1`.
- O save fica no `localStorage` do navegador de quem joga (cada domínio tem seu próprio save).
- Telemetria no link temporário: o `npm run preview` já inclui o coletor `/api/telemetry` (grava em `telemetry/events.ndjson`) e a API do ranking `/api/leaderboard` (grava em `telemetry/leaderboard.ndjson`); em hospedagem estática veja as seções de telemetria e ranking acima.
- Alternativa temporária sem conta: `npm run preview -- --host 127.0.0.1 --port 4173` + um túnel (ex.: `npx cloudflared tunnel --url http://127.0.0.1:4173`) enquanto o PC estiver ligado.
- No itch.io, o build precisa de `index.html` na raiz do zip (já está) e caminhos relativos (já está, via `base: './'`). Se o jogo usa arte/IA generativa, marque a seção de divulgação de IA na página; sem isso, a página pode ser removida.

## Skills de gamedev (o que adotamos e o que não)

Parte das disciplinas de `awesome-gamedev-agent-skills` (as que não dependem de engine) foi lida e aplicada ao projeto:

- **save-systems** → backup rotativo + recusa de save mais novo + `migrateSaveData` (ver acima).
- **game-ui-ux** → foco preso/devolvido nos modais (`useModalFocus`), Escape fecha, `aria-modal`, rótulos em botões de ícone.
- **game-feel** → tap ring, quique do planeta, números flutuantes, Pulso, sons e fallback estático em `prefers-reduced-motion`; flashes são de entrada única (sem piscar em série).
- **game-ui-ux** → faixa de "Próximo objetivo" com progresso, estados dourado/pronto e foco de teclado nos modais.
- **web-game-playtest** → roteiro antes → ação → depois com estado + screenshot, checando console e `scroll == viewport` (feito no browser automatizado a cada entrega).
- **itch-publish** → `base: './'`, `index.html` na raiz do zip, divulgação de IA.

Não usamos Phaser/Godot/Unity/three.js/MCPs 3D do pacote: o jogo é React + SVG/CSS e trocar de engine não traria ganho.

## Direção de arte (v3 — "Cosmic Pop")

- Tema: cosmos saturado e brincalhão, com o planeta como palco e um "deck de comando" de vidro índigo para a loja. Sucessor do v2 "Caderno de Campo Cósmico" (bege + papel + serifa + grão), descartado após feedback e pesquisa: essa mistura virou um tell conhecido de design feito por IA em 2026.
- Paleta: fundo `#070b24`/`#11143f`/`#1d1b5a`, painéis de vidro `rgba(27,32,100,.72)`, texto `#f7f5ff`/`#b8c2f2`; cores de ação: menta `#6ff0c0` (comprar, taxa, estágio), dourado `#ffd36e` (sementes, preço, recompensa), coral `#ff7a6b` (Renascer, badges), azul `#56b8ff`, violeta `#8d7bff`. Sem bege, sem serifa, sem grão no jogo.
- Tipografia: **Bricolage Grotesque Variable** (títulos, contador, nomes das cartas, rótulos) + **Plus Jakarta Sans Variable** (texto e controles).
- HUD: barra de vidro escuro com pod de essência em pílula azul (número creme, taxa em menta) e chips-pílula coloridos por função (estágio menta, sementes dourado, Renascer coral, clique gelo).
- Cena: espaço índigo/violeta com fundo animado (estrelas em pontilhado que derivam, nebulosas em movimento, redemoinho de cores lento e estrelas cadentes ocasionais), planetas distantes animados (um rosa com anel que balança e outro menta), sol luminoso com anel tracejado girando, lua orbitando o planeta, halo ciano-esverdeado e planeta gloss com ilhas sem contorno preto (contorno azul-petróleo translúcido + sombra suave), **sem anel/órbita ao redor do planeta**. Terminador sincronizado ao ciclo dia/noite.
- Janela de close-up: moldura de portal (vidro azul + aro dourado), céu vivo em gradientes saturados (dia azul-turquesa → pêssego; noite índigo profundo), lua/estrelas/vagalumes, luzes quentes da vila, meteoros e eclipse; etiquetas em pílulas de vidro escuro.
- Loja: fundo índigo com estrelas pontuais e brilhos violeta/azul; abas em pílula (ativa menta), cards de vidro com medalhões circulares coloridos por gerador (chuva azul, semente dourado, árvore verde, pássaro rosa, cabana coral), nome branco em Bricolage, pill de custo que vira botão menta quando dá para comprar (dourado/neutro quando não), barra de progresso listrada, medalhões dourados nas conquistas.
- Ícones: SVG próprios, viewBox 48x48, preenchimentos chapados (os ícones mantêm o contorno escuro original e ficam sobre medalhões claros).
- Sem emojis em lugar nenhum (nem no HTML renderizado).
- Tudo em viewport fixa: a página nunca rola; só a lista da loja e o painel dev.
- O tema v3 vive no bloco "DIREÇÃO DE ARTE v3 — Cosmic Pop" no fim de `src/App.css` (substitui o v2; inclui ajustes responsivos próprios). `prefers-reduced-motion` desliga animações decorativas e mantém eventos/avisos estáticos visíveis.
- Guardrails anti-slop (para não repetir o erro): nada de bege+serifa+grão como default; contorno escuro só onde ajuda a leitura (ícones), não em tudo; uma cor de ação dominante por estado; mundo/planeta como herói; tipografia display sem serifa; testar em screenshot real (desktop e mobile) contra referências antes de aprovar.

## Próximos alvos

- **Eventos diferentes por era:** hoje são 3 (meteoro, chuva de estrelas, eclipse); a ideia é acrescentar aurora cósmica (era 5+), cometa (era 6+) e colapso/supernova (era 7) com visuais próprios na cena e na janela.
- **Mais tecnologias e magias por era:** novas linhas de geradores/upgrades temáticos (ex.: era 8 "Além-mundo"), mecânicas ativas (rituais, alinhamentos) e mais cosméticos (chapéus, skins de paleta, asas, satélites de estimação).
- **Automação mais fina:** opções do Mordomo por categoria/geração, auto-Renascer opcional e "Toque automático" com força total (Pulso) como próximo passo.
- **Missões diárias / Bênção do Amanhecer:** recompensa de retorno diário com sequência (streak) além do ganho offline.
- **Conteúdo 300+ sempre crescendo:** trilhas, conquistas e contratos são gerados por tabelas em `logic.ts` — basta acrescentar entradas em `GENERATORS`/`UPGRADES`/`TRAILS`/`COSMETICS` e nos geradores de conquistas para expandir sem tocar na UI.
- **Balanceamento com dados reais:** `npm run balance:sim -- --days=7 --prestige=ratio0.5` (simulador guloso com eventos a cada 3 min) e `npm run telemetry:report` para comparar com os jogadores do túnel.
- Mais opções de acessibilidade e desempenho (atualizar HUD a 10–15Hz, notação científica para números extremos, virtualizar listas longas).
