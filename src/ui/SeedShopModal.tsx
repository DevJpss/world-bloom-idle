import { useEffect } from 'react';
import {
  canBuySeedUpgrade,
  formatSeedUpgradeEffect,
  getSeedUpgradeCost,
  getSeedUpgradeLevel,
  PRESTIGE_SEED_BONUS,
  SEED_UPGRADES,
} from '../game/logic';
import type { GameState, SeedUpgradeId } from '../game/types';
import { Icon, type IconName } from './icons';
import { useModalFocus } from './useModalFocus';
import heroSeeds from '../assets/art/hero-seeds.jpg';

const SEED_ICONS: Record<SeedUpgradeId, IconName> = {
  steward_extra: 'butler',
  titan_touch: 'pointer',
  eternal_root: 'sprout',
  light_harvest: 'seed',
  deep_dream: 'moon',
  steward_mastery: 'hourglass',
  echo_eternal: 'wave',
  event_dominion: 'comet',
  pulse_fountain: 'sparkle',
  contract_star: 'scroll',
  mission_bloom: 'flower',
  wish_luck: 'sparkle',
  wish_compass: 'eye',
};

type SeedShopModalProps = {
  /** saldo de Sementes de Luz (moeda da loja) */
  seeds: number;
  /** total de Sementes de Luz já ganhas (base do bônus passivo de +2% cada) */
  totalSeeds: number;
  seedUpgrades: GameState['seedUpgrades'];
  onBuy: (id: SeedUpgradeId) => void;
  onClose: () => void;
};

/**
 * Loja das Sementes: gasta o SALDO de Sementes de Luz em relíquias permanentes (não zeram no
 * Renascer). O bônus passivo de +2% por semente continua contando TODAS as sementes já ganhas,
 * então comprar aqui nunca reduz a produção. Mesmo padrão de modal do Guarda-roupa/Estatísticas
 * (foco preso, Esc/clique fora fecham, rolagem interna).
 */
export function SeedShopModal({ seeds, totalSeeds, seedUpgrades, onBuy, onClose }: SeedShopModalProps) {
  const dialogRef = useModalFocus<HTMLDivElement>();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const seedPercent = Math.round(PRESTIGE_SEED_BONUS * 100);
  const boughtLevels = SEED_UPGRADES.reduce((sum, def) => sum + getSeedUpgradeLevel(seedUpgrades, def.id), 0);
  const maxLevels = SEED_UPGRADES.reduce((sum, def) => sum + def.maxLevel, 0);

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="seed-modal"
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="seed-shop-title"
        onClick={(e) => e.stopPropagation()}
      >
        <img className="modal-hero" src={heroSeeds} alt="" aria-hidden="true" draggable={false} />

        <div className="seed-head">
          <span className="seed-orb" aria-hidden="true">
            <Icon name="seed" size={24} />
          </span>
          <div className="seed-heading">
            <h2 id="seed-shop-title">Loja das Sementes</h2>
            <p className="seed-sub">
              Relíquias de Luz são melhorias permanentes: não zeram no Renascer e valem para sempre.
            </p>
          </div>
          <button
            type="button"
            className="seed-close"
            onClick={onClose}
            aria-label="Fechar Loja das Sementes"
            data-autofocus
          >
            ×
          </button>
        </div>

        <div className="seed-wallet">
          <span className="seed-balance">
            <Icon name="seed" size={18} />
            <strong>{seeds}</strong> {seeds === 1 ? 'semente disponível' : 'sementes disponíveis'}
          </span>
          <span className="seed-passive">
            {totalSeeds} ganhas no total · +{totalSeeds * seedPercent}% de produção para sempre (gastar
            não reduz o bônus)
          </span>
          <span className="seed-count">
            {boughtLevels}/{maxLevels} níveis de relíquia
          </span>
        </div>

        <div className="seed-list">
          {SEED_UPGRADES.map((def) => {
            const level = getSeedUpgradeLevel(seedUpgrades, def.id);
            const maxed = level >= def.maxLevel;
            const cost = getSeedUpgradeCost(def, level);
            const canBuy = canBuySeedUpgrade({ lightSeeds: seeds, seedUpgrades }, def);
            const nowText = `Agora: ${formatSeedUpgradeEffect(def, level)}`;
            const nextText = maxed
              ? `Máximo: ${formatSeedUpgradeEffect(def, level)}`
              : `Próximo: ${formatSeedUpgradeEffect(def, level + 1)}`;
            return (
              <button
                key={def.id}
                type="button"
                className={`seed-card ${maxed ? 'is-maxed' : canBuy ? 'can-buy' : 'is-locked'}`}
                onClick={() => onBuy(def.id)}
                disabled={!canBuy}
                aria-label={`${def.name}, nível ${level} de ${def.maxLevel}. ${nowText}. ${nextText}. ${
                  maxed ? 'Nível máximo' : `Custo: ${cost} sementes`
                }`}
                title={
                  maxed
                    ? `${def.name} está no nível máximo`
                    : canBuy
                      ? `Comprar ${def.name} por ${cost} sementes`
                      : `Faltam ${(cost ?? 0) - seeds} sementes para comprar ${def.name}`
                }
              >
                <span className={`seed-card-icon seed-icon-${def.id}`} aria-hidden="true">
                  <Icon name={SEED_ICONS[def.id]} size={26} />
                </span>
                <span className="seed-card-body">
                  <span className="seed-card-top">
                    <span className="seed-card-name">{def.name}</span>
                    <span className="seed-card-level">
                      Nv {level}/{def.maxLevel}
                    </span>
                  </span>
                  <span className="seed-card-desc" title={def.description}>
                    {def.description}
                  </span>
                  <span className="seed-card-effect" title={nowText}>
                    {nowText}
                  </span>
                  <span
                    className={`seed-card-next${maxed ? ' is-max' : ''}`}
                    title={maxed ? nextText : `${nextText} · custo ${cost} sementes`}
                  >
                    {maxed ? nextText : `${nextText} · custo ${cost} sementes`}
                  </span>
                </span>
                <span className="seed-card-buy">
                  {maxed ? (
                    <span className="seed-maxed">Máxima</span>
                  ) : (
                    <>
                      <span className="seed-cost">
                        <Icon name="seed" size={13} /> {cost}
                      </span>
                      <small>{canBuy ? 'Comprar' : 'Sementes insuficientes'}</small>
                    </>
                  )}
                </span>
              </button>
            );
          })}
        </div>

        <p className="seed-foot">
          Cada Semente de Luz rende <strong>+{seedPercent}% de produção para sempre</strong> — o bônus
          conta todas as sementes já ganhas, mesmo as gastas aqui. As sementes vêm do Renascer e dos
          Contratos Cósmicos.
        </p>
      </div>
    </div>
  );
}
