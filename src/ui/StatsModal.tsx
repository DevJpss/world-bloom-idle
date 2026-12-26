import { useEffect, type ReactNode } from 'react';
import { CHALLENGES, countCompletedChallenges } from '../game/challenges';
import { countUnlockedPostcards, ERA_POSTCARD_COUNT } from '../game/postcards';
import {
  ACHIEVEMENTS,
  countOwnedUpgrades,
  countTrailLevels,
  countUnlockedAchievements,
  formatDuration,
  formatNumber,
  formatRate,
  GENERATORS,
  getActiveBuffLabel,
  getClickComboMultiplier,
  getClickGain,
  getClickValue,
  getGlobalMultiplier,
  getLifetimeSeeds,
  getPrestigeCostMultiplier,
  getPrestigeGain,
  getPrestigeRequirement,
  getProductionBreakdown,
  getSeedUpgradeLevel,
  getWorldStage,
  PRESTIGE_SEED_BONUS,
  SEED_UPGRADES,
  TRAIL_LEVELS_TOTAL,
  UPGRADE_CATALOG_SIZE,
  UPGRADES,
  isAutoClickUnlocked,
  isContractsUnlocked,
  isStewardUnlocked,
} from '../game/logic';
import type { GameState, GeneratorId } from '../game/types';
import { Icon, type IconName } from './icons';
import { useModalFocus } from './useModalFocus';
import heroStats from '../assets/art/hero-stats.jpg';

type StatsModalProps = {
  state: GameState;
  onClose: () => void;
};

const GEN_ICONS: Record<GeneratorId, IconName> = {
  rain: 'drop',
  seed: 'seed',
  tree: 'tree',
  bird: 'bird',
  village: 'hut',
  workshop: 'workshop',
  temple: 'temple',
  observatory: 'observatory',
  fountain: 'fountain',
  portal: 'portal',
  rocket: 'rocket',
  station: 'station',
  beacon: 'beacon',
  forge: 'forge',
  dyson: 'dyson',
  singularity: 'singularity',
  quasar: 'quasar',
  nebula: 'nebula',
  infinity: 'infinity',
  dream: 'dream',
  starlight: 'starlight',
  heart: 'heart',
};

const percent = (value: number) => `${(value * 100).toFixed(1).replace(/\.0$/, '')}%`;

function Row({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <div className="stats-row" title={hint}>
      <span>{label}</span>
      <strong>{children}</strong>
    </div>
  );
}

export function StatsModal({ state, onClose }: StatsModalProps) {
  // prende o Tab no modal, foca o botão de fechar ao abrir e devolve o foco ao fechar
  const dialogRef = useModalFocus<HTMLDivElement>();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const stage = getWorldStage(state.totalEssence);
  const breakdown = getProductionBreakdown(state);
  const unlocked = countUnlockedAchievements(state.achievements);
  const upgradesOwned = UPGRADES.filter((u) => state.upgrades[u.id]).length;
  const trailLevels = countTrailLevels(state.trails);
  const ownedUpgradesTotal = countOwnedUpgrades(state);
  const stewardUnlocked = isStewardUnlocked(stage.level);
  const autoClickUnlocked = isAutoClickUnlocked(stage.level);
  const buffActive = state.buffTime > 0 && state.buffKind != null;
  const buffMult = buffActive ? state.buffMult : 1;
  const clickBase = getClickValue(state);
  const clickNow = getClickGain(state);
  const comboMult = getClickComboMultiplier(state);
  const nextPrestige = getPrestigeGain(state.totalEssence, state.prestigeCount, state.seedUpgrades);
  const prestigeRequirement = getPrestigeRequirement(state.prestigeCount, state.seedUpgrades);
  const prestigeCostMult = getPrestigeCostMultiplier(state.prestigeCount);
  const seedPercent = Math.round(PRESTIGE_SEED_BONUS * 100);
  const lifetimeSeeds = getLifetimeSeeds(state);
  const seedRelicLevels = SEED_UPGRADES.reduce(
    (sum, def) => sum + getSeedUpgradeLevel(state.seedUpgrades, def.id),
    0,
  );
  const seedRelicMax = SEED_UPGRADES.reduce((sum, def) => sum + def.maxLevel, 0);
  const flags = state.eventFlags ?? { meteor: 0, shooting: 0, eclipse: 0, aurora: 0, comet: 0, supernova: 0 };
  const eventsByType = `Meteoros ${flags.meteor} · Chuvas ${flags.shooting} · Eclipses ${flags.eclipse} · Auroras ${flags.aurora} · Cometas ${flags.comet} · Supernovas ${flags.supernova}`;
  const missions = state.missions ?? [];
  const missionsClaimedToday = missions.filter((m) => m.claimed).length;
  const totalGenerators = GENERATORS.reduce((sum, g) => sum + (state.generators[g.id] ?? 0), 0);
  const ownedGenerators = GENERATORS.filter((g) => (state.generators[g.id] ?? 0) > 0);

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="stats-modal"
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="stats-title"
        onClick={(e) => e.stopPropagation()}
      >
        <img className="modal-hero" src={heroStats} alt="" aria-hidden="true" draggable={false} />

        <div className="stats-head">
          <span className="stats-orb" aria-hidden="true">
            <Icon name="chart" size={24} />
          </span>
          <div className="stats-heading">
            <h2 id="stats-title">Estatísticas do mundo</h2>
            <p className="stats-sub">
              {stage.name} · run de {formatDuration(state.runTimeSeconds)} · jogo de{' '}
              {formatDuration(state.playTimeSeconds)}
            </p>
          </div>
          <button
            type="button"
            className="stats-close"
            onClick={onClose}
            aria-label="Fechar estatísticas"
            data-autofocus
          >
            ×
          </button>
        </div>

        <div className="stats-grid">
          <section className="stats-card">
            <h3>Resumo</h3>
            <Row label="Essência atual">{formatNumber(state.essence)}</Row>
            <Row label="Produção por segundo">
              <span className="stats-mint">+{formatRate(state.essencePerSecond)}/s</span>
            </Row>
            <Row label="Ganho por clique">
              {formatRate(clickNow)}
              <small>
                {' '}
                (base {formatRate(clickBase)}
                {comboMult > 1 ? ` · Pulso x${formatRate(comboMult)}` : ''})
              </small>
            </Row>
            <Row label="Tempo nesta run">{formatDuration(state.runTimeSeconds)}</Row>
            <Row label="Tempo total de jogo">{formatDuration(state.playTimeSeconds)}</Row>
            <Row label="Cliques no mundo">{Math.floor(state.totalClicks).toLocaleString('pt-BR')}</Row>
            <Row label="Eventos cósmicos vistos">{Math.floor(state.eventsSeen).toLocaleString('pt-BR')}</Row>
            <Row label="Eventos por tipo" hint="Meteoros, chuvas de estrelas, eclipses, auroras, cometas e supernovas presenciados">
              {eventsByType}
            </Row>
            <Row label="Orbes de Desejo coletados" hint="Orbes dourados que aparecem na cena: dão essência, Frenesi de produção ou Sementes de Luz">
              {Math.floor(state.wishesCaught ?? 0).toLocaleString('pt-BR')}
            </Row>
          </section>

          <section className="stats-card">
            <h3>Legado</h3>
            <Row label="Total gerado nesta run">{formatNumber(state.totalEssence)}</Row>
            <Row label="Total gerado vitalício">{formatNumber(state.lifetimeEssence)}</Row>
            <Row label="Sementes de Luz">
              <span className="stats-gold">
                {state.lightSeeds} disponíveis{' '}
                <small>
                  (+{lifetimeSeeds * seedPercent}% de produção; {lifetimeSeeds} ganhas no total)
                </small>
              </span>
            </Row>
            <Row label="Relíquias de Luz" hint="Melhorias permanentes compradas com Sementes de Luz">
              {seedRelicLevels}/{seedRelicMax} níveis
            </Row>
            <Row label="Álbum de Eras" hint="Postais 3D das eras que você já alcançou (sobrevivem ao Renascer)">
              {countUnlockedPostcards(state.maxEraReached)}/{ERA_POSTCARD_COUNT} postais
            </Row>
            <Row label="Desafios do Jardim" hint="Runs com regras especiais concluídas (bônus permanentes)">
              {countCompletedChallenges(state.challengesDone)}/{CHALLENGES.length} concluídos
            </Row>
            <Row label="Missões do dia" hint="Missões diárias resgatadas hoje e sequência de dias completos">
              {missions.length > 0 ? `${missionsClaimedToday}/${missions.length} resgatadas · sequência ${state.missionStreak} ${state.missionStreak === 1 ? 'dia' : 'dias'}` : 'sem missões hoje'}
            </Row>
            <Row label="Renascer (prestígio)">
              {state.prestigeCount} {state.prestigeCount === 1 ? 'vez' : 'vezes'}
            </Row>
            <Row label="Custo das sementes neste ciclo" hint="Dobra a cada Renascer">
              ×{prestigeCostMult >= 1000 ? formatNumber(prestigeCostMult) : prestigeCostMult}
            </Row>
            <Row label="Próximo Renascer" hint="Ganho de sementes se você renascer agora">
              {nextPrestige > 0
                ? `+${nextPrestige} ${nextPrestige === 1 ? 'semente' : 'sementes'}`
                : `disponível em ${formatNumber(prestigeRequirement)} de essência na run`}
            </Row>
            <Row label="Bônus global permanente">
              <span className="stats-mint">x{formatRate(getGlobalMultiplier(state))}</span>
            </Row>
            <Row label="Pulso">
              {state.clickComboTime > 0 && state.clickCombo > 0
                ? `x${formatRate(comboMult)} (${Math.ceil(state.clickComboTime)}s)`
                : 'em repouso'}
            </Row>
          </section>

          <section className="stats-card stats-prod-card">
            <h3>Produção por gerador</h3>
            {ownedGenerators.length === 0 ? (
              <p className="stats-empty">Nenhum gerador comprado ainda. Toque no mundo para começar.</p>
            ) : (
              <>
                {ownedGenerators.map((g) => {
                  const row = breakdown.find((b) => b.id === g.id);
                  if (!row) return null;
                  return (
                    <div className="stats-prod-row" key={g.id}>
                      <span className={`stats-prod-icon gen-icon-${g.id}`} aria-hidden="true">
                        <Icon name={GEN_ICONS[g.id]} size={17} />
                      </span>
                      <div className="stats-prod-body">
                        <div className="stats-prod-top">
                          <strong>{row.name}</strong>
                          <span className="stats-prod-owned">x{row.owned}</span>
                          <span className="stats-prod-value">+{formatRate(row.perSecond)}/s</span>
                          <span className="stats-prod-share">{percent(row.share)}</span>
                        </div>
                        <div className="stats-bar" aria-hidden="true">
                          <span style={{ width: `${Math.min(100, row.share * 100).toFixed(1)}%` }} />
                        </div>
                      </div>
                    </div>
                  );
                })}
                <p className="stats-note">
                  Produção com todos os bônus{multNote(buffActive, buffMult)}. Total:{' '}
                  <strong>+{formatRate(state.essencePerSecond)}/s</strong>.
                </p>
              </>
            )}
          </section>

          <section className="stats-card">
            <h3>Progresso</h3>
            <Row label="Era do mundo">{stage.name}</Row>
            <Row label="Conquistas">
              {unlocked}/{ACHIEVEMENTS.length}
            </Row>
            <Row label="Upgrades">
              {upgradesOwned}/{UPGRADES.length} milagres
            </Row>
            <Row label="Trilhas de aprimoramento" hint="Upgrades repetíveis: cada nível é um upgrade do catálogo">
              {trailLevels}/{TRAIL_LEVELS_TOTAL} níveis
            </Row>
            <Row label="Catálogo de upgrades" hint="Milagres únicos + níveis de trilha">
              {ownedUpgradesTotal}/{UPGRADE_CATALOG_SIZE}
            </Row>
            {isContractsUnlocked(state) && (
              <Row label="Contratos cósmicos cumpridos" hint="Objetivos sequenciais após o 1º Renascer">
                {state.contractsDone}
              </Row>
            )}
            <Row label="Mecânicas liberadas" hint="Desbloqueadas pelas eras">
              {stewardUnlocked ? (autoClickUnlocked ? 'Mordomo Estelar + Toque automático' : 'Mordomo Estelar') : 'nenhuma ainda'}
            </Row>
            <Row label="Geradores no total">
              {totalGenerators.toLocaleString('pt-BR')} ({ownedGenerators.length}/{GENERATORS.length} tipos)
            </Row>
            <Row label="Buff cósmico ativo">
              {buffActive && state.buffKind ? (
                <span className="stats-gold">
                  {getActiveBuffLabel(state.buffKind)} x{formatRate(buffMult)} ({Math.ceil(state.buffTime)}s)
                </span>
              ) : (
                'nenhum no momento'
              )}
            </Row>
          </section>
        </div>
      </div>
    </div>
  );
}

function multNote(buffActive: boolean, buffMult: number): string {
  return buffActive ? ` (inclui buff x${formatRate(buffMult)})` : '';
}
