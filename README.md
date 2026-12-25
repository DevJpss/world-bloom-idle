# World Bloom Idle

Idle/incremental de navegador: um planeta em formação que você desperta clicando,
comprando geradores e upgrades — e cada coisa comprada aparece de verdade no mundo.

## Stack

- **Vite + React 19 + TypeScript** — ideal para idle web (UI/estado/texto/listas), com a lógica de jogo isolada.
- **SVG + CSS** para a cena do planeta, ícones e animações (sem imagens externas, sem emojis).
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
    logic.ts          # geradores, upgrades, custos, tick, estágios, ferramentas dev
    save.ts           # localStorage, save/load, progresso offline (100% até 8h)
    *.test.ts         # testes (43)
  ui/
    icons.tsx         # sistema de ícones SVG próprios (48x48, contorno #3a3056)
    planetLayout.ts   # geografia do planeta: ilhas, encaixes de plantas, rotas de pássaros
    PlanetVisual.tsx  # cena SVG do planeta (memoizada)
    PlanetInterior.tsx# janela de close-up do mundo na base da cena (magma → plantas → vila)
    orbPacing.ts      # ritmo dos orbes de essência conforme a produção (+ teste)
    sfx.ts            # efeitos sonoros procedurais (Web Audio, sem arquivos)
    SettingsMenu.tsx  # menu de configurações (números abreviados/completos, sons)
    PrestigeModal.tsx # modal de "Renascer o mundo" (prestígio)
    DevPanel.tsx      # painel de ferramentas de teste (F2)
  App.tsx             # HUD, cena, loja, eventos espaciais, orbes de essência, save automático
  App.css             # estilos (tela cheia, sem scroll de página)
  index.css           # fonte Fredoka + reset
```

## Regras atuais

- **Clique**: gera `essencePerClick` (base 1; upgrade Toque de Vida x2).
- **Geradores** (produção por segundo por unidade; liberados pela era do mundo):
  | id | nome | custo base | produção base | desbloqueia em |
  |----|------|-----------|---------------|----------------|
  | rain | Gota de Chuva | 10 | 0.1/s | Em formação (0) |
  | seed | Semente Mágica | 50 | 0.5/s | Esfriando (1) |
  | tree | Árvore Anciã | 250 | 2/s | Brotando (2) |
  | bird | Ninho de Pássaros | 1200 | 8/s | Florescendo (3) |
  | village | Cabana | 6000 | 30/s | Mundo Vivo (4) |
- **Custo**: `ceil(baseCost * 1.15^owned)`. Compra em lote (`x1`, `x10`, `Máx`) soma os custos individuais.
- **Marcos de gerador**: a cada 25 / 50 / 100 / 200 / 400... unidades (dobra o limiar) o multiplicador daquele gerador **dobra** (x2, x4, x8...). O card mostra o multiplicador atual e quanto falta pro próximo marco.
- **Transição de estágio**: ao subir de estágio toca um aviso “O mundo evoluiu” e uma onda de vida (anéis + clarão) atravessa o planeta.
- **Upgrades** (compra única): `touch` (clique x2, 100), `cloud` (chuva x2, 250), `fertilizer` (sementes x2, 750), `song` (produção global x2, 2000).
- **Eras do mundo** (por `totalEssence` da run): 0 Em formação → 1 Esfriando (30) → 2 Brotando (200) → 3 Florescendo (1000) → 4 Mundo Vivo (5000). Cada era muda o planeta e libera geradores/visuais. **Civilização não é uma era**: é o gerador **Cabana** (Mundo Vivo) que constrói a vila.
- **Conquistas** (18): desbloqueiam por cliques, compras, marcos, essência vitalícia, Cabanas e prestígio. Cada uma dá **+1% de produção** permanente (`ACHIEVEMENT_BONUS`).
- **Prestígio (Renascer)**: disponível a partir de `totalEssence ≥ 2000`. Ganho de Sementes de Luz = `floor(sqrt(totalEssence / 2000))`; cada semente dá **+5% de produção** permanente. Zera essência da run, geradores, upgrades e era; mantém conquistas, sementes, cliques e essência vitalícia.
- **Visualização interna**: janela de close-up na base da cena mostra a superfície de perto conforme a era e o que você comprou (magma → rocha/chuva → plantas/peixes → vila). Cada **Cabana** comprada vira uma casinha na ilha e na janela: 2+ soltam fumaça e 3 formam a vila com fogueira.
- **Orbes de essência**: saem dos elementos comprados e voam até o contador; quanto maior a produção por segundo, mais rápido saem e mais rápido chegam (`ui/orbPacing.ts`).
- **Eventos espaciais** ocasionais (meteoro, chuva de estrelas, eclipse): o planeta reage olhando para o evento com boca surpresa (“o”).
- **Configurações** (engrenagem no HUD): liga/desliga **números abreviados** no contador (desligado mostra todos os dígitos, ex. `11.800.000`) e os **sons**. Preferências em `world-bloom-idle:settings` e `world-bloom-idle:muted`.
- **Offline**: 100% da produção por até 8h; aviso de boas-vindas com o ganho.
- **Save**: automático a cada 5s, ao esconder a aba e ao sair. Chave `world-bloom-idle:save:v1`.

## Ferramentas de desenvolvimento

- Botão de **sliders** no canto superior esquerdo da cena (ou **F2**) abre o painel de teste:
  - Essência: +100 / +1K / +10K / +100K
  - Geradores: +1 ou +10 de cada
  - Upgrades: liberar todos
  - Estágio do mundo: pular para qualquer uma das 5 eras
  - Prestígio: +1 ou +5 sementes de luz
  - Eventos espaciais: Meteoro, Chuva de estrelas, Eclipse
  - Tempo: +1 min / +1 h de produção
  - Apagar progresso
- O painel aparece em `npm run dev`; em build de produção, use `?dev=1` na URL.
- As ações são funções puras em `src/game/logic.ts` (`devAddEssence`, `devAddGenerators`, `devUnlockUpgrades`, `devJumpStage`, `devSimulate`, `devAddSeeds`).

## Direção de arte

- Tema: espaço + natureza cartoon; o planeta é o herói e tudo que é comprado vira parte dele.
- Paleta: fundo espacial índigo, UI creme, acentos azul-céu/verde-folha/amarelo-sol.
- Ícones: SVG próprios, viewBox 48x48, contorno grosso `#3a3056`, preenchimentos chapados.
- Sem emojis em lugar nenhum (nem no HTML renderizado).
- Tudo em viewport fixa: a página nunca rola; só a lista da loja e o painel dev.

## Próximos alvos

- Mais sistemas de civilização: novos geradores/upgrades (oficina, templo, fogueira ampliada) que evoluem a vila na janela interna
- Mais eventos espaciais (cometa, aurora, meteoro que cai e deixa cratera) e reações mais variadas
- Rebalancear prestígio (o primeiro Renascer a 2K dá só +5% — hoje compensa esperar ~1M) e marcos por gerador
- Novas conquistas por era/civilização e mais opções de acessibilidade/visual
