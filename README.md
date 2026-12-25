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
    *.test.ts         # testes (28)
  ui/
    icons.tsx         # sistema de ícones SVG próprios (48x48, contorno #3a3056)
    planetLayout.ts   # geografia do planeta: ilhas, encaixes de plantas, rotas de pássaros
    PlanetVisual.tsx  # cena SVG do planeta (memoizada)
    DevPanel.tsx      # painel de ferramentas de teste (F2)
  App.tsx             # HUD, cena, loja, orbes de essência, save automático
  App.css             # estilos (tela cheia, sem scroll de página)
  index.css           # fonte Fredoka + reset
```

## Regras atuais

- **Clique**: gera `essencePerClick` (base 1; upgrade Toque de Vida x2).
- **Geradores** (produção por segundo por unidade):
  | id | nome | custo base | produção base |
  |----|------|-----------|---------------|
  | rain | Gota de Chuva | 10 | 0.1/s |
  | seed | Semente Mágica | 50 | 0.5/s |
  | tree | Árvore Anciã | 250 | 2/s |
  | bird | Ninho de Pássaros | 1200 | 8/s |
- **Custo**: `ceil(baseCost * 1.15^owned)`. Compra em lote (`x1`, `x10`, `Máx`) soma os custos individuais.
- **Marcos de gerador**: a cada 25 / 50 / 100 / 200 / 400... unidades (dobra o limiar) o multiplicador daquele gerador **dobra** (x2, x4, x8...). O card mostra o multiplicador atual e quanto falta pro próximo marco.
- **Transição de estágio**: ao subir de estágio toca um aviso “O mundo evoluiu” e uma onda de vida (anéis + clarão) atravessa o planeta.
- **Upgrades** (compra única): `touch` (clique x2, 100), `cloud` (chuva x2, 250), `fertilizer` (sementes x2, 750), `song` (produção global x2, 2000).
- **Estágios do mundo** (por `totalEssence`): 0 Em formação → 1 Esfriando (30) → 2 Brotando (200) → 3 Florescendo (1000) → 4 Mundo Vivo (5000).
- **Offline**: 100% da produção por até 8h; aviso de boas-vindas com o ganho.
- **Save**: automático a cada 5s, ao esconder a aba e ao sair. Chave `world-bloom-idle:save:v1`.

## Ferramentas de desenvolvimento

- Botão de **sliders** no canto superior esquerdo da cena (ou **F2**) abre o painel de teste:
  - Essência: +100 / +1K / +10K / +100K
  - Geradores: +1 ou +10 de cada
  - Upgrades: liberar todos
  - Estágio do mundo: pular para qualquer um dos 5
  - Tempo: +1 min / +1 h de produção
  - Apagar progresso
- O painel aparece em `npm run dev`; em build de produção, use `?dev=1` na URL.
- As ações são funções puras em `src/game/logic.ts` (`devAddEssence`, `devAddGenerators`, `devUnlockUpgrades`, `devJumpStage`, `devSimulate`).

## Direção de arte

- Tema: espaço + natureza cartoon; o planeta é o herói e tudo que é comprado vira parte dele.
- Paleta: fundo espacial índigo, UI creme, acentos azul-céu/verde-folha/amarelo-sol.
- Ícones: SVG próprios, viewBox 48x48, contorno grosso `#3a3056`, preenchimentos chapados.
- Sem emojis em lugar nenhum (nem no HTML renderizado).
- Tudo em viewport fixa: a página nunca rola; só a lista da loja e o painel dev.

## Próximos alvos

- Micro-vida: borboletas/abelhas nas flores, peixinhos no oceano
- Conquistas e prestígio (reset com bônus permanente)
- Som/feedback de compra
- Mais geradores/upgrades e balanceamento (curvas de marco por gerador)
