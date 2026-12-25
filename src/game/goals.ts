import {
  formatNumber,
  GENERATORS,
  getGeneratorCost,
  getPrestigeGain,
  getPrestigeRequirement,
  getWorldStage,
  isUpgradeUnlocked,
  STAGE_NAMES,
  STAGE_THRESHOLDS,
  UPGRADES,
} from './logic';
import type { GameState, GeneratorId } from './types';

/** Próximo objetivo sugerido ao jogador (faixa "Próximo objetivo" no topo da loja). */
export type NextGoal = {
  id: string;
  title: string;
  detail: string;
  /** progresso 0..1 até o objetivo */
  progress: number;
  /** true quando o objetivo já está ao alcance (compra que dá para pagar ou Renascer disponível) */
  ready: boolean;
};

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

function generator(id: GeneratorId) {
  const def = GENERATORS.find((g) => g.id === id);
  if (!def) throw new Error(`Gerador desconhecido: ${id}`);
  return def;
}

function buyGeneratorGoal(
  id: string,
  title: string,
  essence: number,
  cost: number,
): NextGoal {
  const canAfford = cost > 0 && essence >= cost;
  return {
    id,
    title,
    detail: `${formatNumber(Math.min(essence, cost))} / ${formatNumber(cost)} de essência`,
    progress: cost > 0 ? clamp01(essence / cost) : 0,
    ready: canAfford,
  };
}

function buyUpgradeGoal(id: string, title: string, essence: number, cost: number): NextGoal {
  const canAfford = cost > 0 && essence >= cost;
  return {
    id,
    title,
    detail: `${formatNumber(Math.min(essence, cost))} / ${formatNumber(cost)} de essência`,
    progress: cost > 0 ? clamp01(essence / cost) : 0,
    ready: canAfford,
  };
}

function stageGoal(level: number, totalEssence: number): NextGoal {
  const threshold = STAGE_THRESHOLDS[level];
  return {
    id: `stage_${level}`,
    title: `Alcance o estágio ${STAGE_NAMES[level]}`,
    detail: `${formatNumber(Math.min(totalEssence, threshold))} / ${formatNumber(threshold)} de essência gerada nesta run`,
    progress: clamp01(totalEssence / threshold),
    ready: false,
  };
}

function prestigeGoal(state: GameState): NextGoal {
  const gain = getPrestigeGain(state.totalEssence, state.prestigeCount, state.seedUpgrades);
  if (gain >= 1) {
    return {
      id: 'prestige',
      title: `Renasça o mundo: +${gain} ${gain === 1 ? 'Semente de Luz' : 'Sementes de Luz'}`,
      detail: 'Toque em “Renascer” no topo para recomeçar mais forte',
      progress: 1,
      ready: true,
    };
  }
  // o custo das sementes dobra a cada Renascer; sem sementes ainda, mostra o total exigido neste ciclo
  const requirement = getPrestigeRequirement(state.prestigeCount, state.seedUpgrades);
  return {
    id: 'prestige_locked',
    title: 'Junte essência para poder Renascer',
    detail: `${formatNumber(Math.min(state.totalEssence, requirement))} / ${formatNumber(requirement)} de essência gerada nesta run`,
    progress: clamp01(state.totalEssence / requirement),
    ready: false,
  };
}

/**
 * Escolhe um único "próximo objetivo" curto e concreto conforme o estado atual:
 * primeiro clique → primeira chuva → estágios e primeiros geradores → primeiro upgrade →
 * primeira Cabana → primeiro Renascer → Oficina → Templo → Mundo Radiante (Observatório,
 * Fonte, Portal) → Mundo Estelar (Foguete, Estação, Farol) → Mundo Singular (Forja, Manto
 * Solar, Singularidade) → Mundo Infinito (Quasar, Berçário, Semente do Infinito) → Mundo dos
 * Sonhos (Nuvem de Sonhos, Estrela Adormecida, Coração do Cosmos) → Renascer de novo.
 * É só uma sugestão: nada aqui bloqueia ou altera o jogo.
 */
export function getNextGoal(state: GameState): NextGoal {
  const stage = getWorldStage(state.totalEssence);
  const owned = state.generators;

  if (!state.hasClicked) {
    return {
      id: 'first_click',
      title: 'Toque no mundo para gerar essência',
      detail: 'Cada toque rende essência para começar seu jardim',
      progress: 0,
      ready: false,
    };
  }

  if ((owned.rain ?? 0) === 0) {
    return buyGeneratorGoal(
      'first_rain',
      'Compre sua primeira Gota de Chuva',
      state.essence,
      getGeneratorCost(generator('rain'), 0),
    );
  }

  if (stage.level < 1) return stageGoal(1, state.totalEssence);

  if ((owned.seed ?? 0) === 0) {
    return buyGeneratorGoal(
      'first_seed',
      'Compre uma Semente Mágica',
      state.essence,
      getGeneratorCost(generator('seed'), 0),
    );
  }

  // nenhum upgrade ainda (e ainda em Esfriando): sugere o mais barato já liberado (o Toque de Vida)
  if (stage.level < 2) {
    const ownsAnyUpgrade = UPGRADES.some((u) => state.upgrades[u.id]);
    if (!ownsAnyUpgrade) {
      const nextUpgrade = UPGRADES.find((u) => isUpgradeUnlocked(state, u));
      if (nextUpgrade) {
        return buyUpgradeGoal(
          `upgrade_${nextUpgrade.id}`,
          `Compre o upgrade ${nextUpgrade.name}`,
          state.essence,
          nextUpgrade.cost,
        );
      }
    }
  }

  if (stage.level < 2) return stageGoal(2, state.totalEssence);

  if ((owned.tree ?? 0) === 0) {
    return buyGeneratorGoal(
      'first_tree',
      'Compre uma Árvore Anciã',
      state.essence,
      getGeneratorCost(generator('tree'), 0),
    );
  }

  if (stage.level < 3) return stageGoal(3, state.totalEssence);

  if ((owned.bird ?? 0) === 0) {
    return buyGeneratorGoal(
      'first_bird',
      'Compre um Ninho de Pássaros',
      state.essence,
      getGeneratorCost(generator('bird'), 0),
    );
  }

  if (stage.level < 4) return stageGoal(4, state.totalEssence);

  if ((owned.village ?? 0) === 0) {
    return buyGeneratorGoal(
      'first_hut',
      'Construa sua primeira Cabana',
      state.essence,
      getGeneratorCost(generator('village'), 0),
    );
  }

  if (state.prestigeCount === 0) return prestigeGoal(state);

  if ((owned.workshop ?? 0) === 0) {
    return buyGeneratorGoal(
      'first_workshop',
      'Construa sua primeira Oficina',
      state.essence,
      getGeneratorCost(generator('workshop'), 0),
    );
  }

  if ((owned.temple ?? 0) === 0) {
    return buyGeneratorGoal(
      'first_temple',
      'Erga seu primeiro Templo',
      state.essence,
      getGeneratorCost(generator('temple'), 0),
    );
  }

  // Era 5: Mundo Radiante (10M de essência na run) e sua nova linhagem de construções
  if (stage.level < 5) return stageGoal(5, state.totalEssence);

  if ((owned.observatory ?? 0) === 0) {
    return buyGeneratorGoal(
      'first_observatory',
      'Construa seu primeiro Observatório',
      state.essence,
      getGeneratorCost(generator('observatory'), 0),
    );
  }

  if ((owned.fountain ?? 0) === 0) {
    return buyGeneratorGoal(
      'first_fountain',
      'Inaugure a Fonte dos Desejos',
      state.essence,
      getGeneratorCost(generator('fountain'), 0),
    );
  }

  if ((owned.portal ?? 0) === 0) {
    return buyGeneratorGoal(
      'first_portal',
      'Abra um Portal Estelar',
      state.essence,
      getGeneratorCost(generator('portal'), 0),
    );
  }

  // Era 6: Mundo Estelar (100B de essência na run) e a linha espacial (tecnologia)
  if (stage.level < 6) return stageGoal(6, state.totalEssence);

  if ((owned.rocket ?? 0) === 0) {
    return buyGeneratorGoal(
      'first_rocket',
      'Lance seu primeiro Foguete Semente',
      state.essence,
      getGeneratorCost(generator('rocket'), 0),
    );
  }

  if ((owned.station ?? 0) === 0) {
    return buyGeneratorGoal(
      'first_station',
      'Ponha uma Estação Orbital no céu',
      state.essence,
      getGeneratorCost(generator('station'), 0),
    );
  }

  if ((owned.beacon ?? 0) === 0) {
    return buyGeneratorGoal(
      'first_beacon',
      'Acenda um Farol Estelar',
      state.essence,
      getGeneratorCost(generator('beacon'), 0),
    );
  }

  // Era 7: Mundo Singular (1 septilhão = 10^24) e a linha cósmica (tecnologia + magia)
  if (stage.level < 7) return stageGoal(7, state.totalEssence);

  if ((owned.forge ?? 0) === 0) {
    return buyGeneratorGoal(
      'first_forge',
      'Acenda uma Forja Estelar',
      state.essence,
      getGeneratorCost(generator('forge'), 0),
    );
  }

  if ((owned.dyson ?? 0) === 0) {
    return buyGeneratorGoal(
      'first_dyson',
      'Monte um Manto Solar',
      state.essence,
      getGeneratorCost(generator('dyson'), 0),
    );
  }

  if ((owned.singularity ?? 0) === 0) {
    return buyGeneratorGoal(
      'first_singularity',
      'Domestique uma Singularidade',
      state.essence,
      getGeneratorCost(generator('singularity'), 0),
    );
  }

  // Era 8: Mundo Infinito (10^36 de essência na run) e a linha infinita
  if (stage.level < 8) return stageGoal(8, state.totalEssence);

  if ((owned.quasar ?? 0) === 0) {
    return buyGeneratorGoal(
      'first_quasar',
      'Acenda um Núcleo de Quasar',
      state.essence,
      getGeneratorCost(generator('quasar'), 0),
    );
  }

  if ((owned.nebula ?? 0) === 0) {
    return buyGeneratorGoal(
      'first_nebula',
      'Monte um Berçário Estelar',
      state.essence,
      getGeneratorCost(generator('nebula'), 0),
    );
  }

  if ((owned.infinity ?? 0) === 0) {
    return buyGeneratorGoal(
      'first_infinity',
      'Plante uma Semente do Infinito',
      state.essence,
      getGeneratorCost(generator('infinity'), 0),
    );
  }

  // Era 9: Mundo dos Sonhos (10^50 de essência na run) e a linha onírica
  if (stage.level < 9) return stageGoal(9, state.totalEssence);

  if ((owned.dream ?? 0) === 0) {
    return buyGeneratorGoal(
      'first_dream',
      'Teça uma Nuvem de Sonhos',
      state.essence,
      getGeneratorCost(generator('dream'), 0),
    );
  }

  if ((owned.starlight ?? 0) === 0) {
    return buyGeneratorGoal(
      'first_starlight',
      'Desperte uma Estrela Adormecida',
      state.essence,
      getGeneratorCost(generator('starlight'), 0),
    );
  }

  if ((owned.heart ?? 0) === 0) {
    return buyGeneratorGoal(
      'first_heart',
      'Cultive o Coração do Cosmos',
      state.essence,
      getGeneratorCost(generator('heart'), 0),
    );
  }

  return prestigeGoal(state);
}

/** Texto do limite offline para tooltips/avisos: "8h" ou "24h" (com o Cálice da Lua). */
export function formatOfflineCap(capSeconds: number): string {
  return `${Math.round(capSeconds / 3600)}h`;
}
