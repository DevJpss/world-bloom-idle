import { useEffect } from 'react';
import {
  formatNumber,
  getPrestigeCostMultiplier,
  getPrestigeRequirement,
  PRESTIGE_SEED_BONUS,
} from '../game/logic';
import { Icon } from './icons';
import { useModalFocus } from './useModalFocus';

type PrestigeModalProps = {
  gain: number;
  currentSeeds: number;
  prestigeCount: number;
  onConfirm: () => void;
  onClose: () => void;
};

function formatRequirement(value: number): string {
  return value >= 1_000_000 ? formatNumber(value) : Math.round(value).toLocaleString('pt-BR');
}

export function PrestigeModal({ gain, currentSeeds, prestigeCount, onConfirm, onClose }: PrestigeModalProps) {
  // foco começa em “Agora não” (ação segura) e fica preso no modal até fechar
  const dialogRef = useModalFocus<HTMLDivElement>();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const newTotal = currentSeeds + gain;
  const seedPercent = Math.round(PRESTIGE_SEED_BONUS * 100);
  const bonusNow = Math.round(newTotal * seedPercent);
  const bonusBefore = Math.round(currentSeeds * seedPercent);
  const cycle = prestigeCount + 1;
  const costMultiplier = getPrestigeCostMultiplier(prestigeCount);
  const requirement = getPrestigeRequirement(prestigeCount);

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="prestige-modal"
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="prestige-title"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="prestige-orb" aria-hidden="true">
          <Icon name="moon" size={44} />
        </span>
        <h2 id="prestige-title">Renascer o mundo</h2>
        <p className="prestige-text">
          O mundo recomeça do zero — essência, geradores, upgrades, era e Pulso — mas suas{' '}
          <strong>conquistas</strong> ficam e você ganha <strong>Sementes de Luz</strong> para sempre.
          Disponível a partir de <strong>{formatRequirement(requirement)}</strong> de essência na run;
          quanto maior o total, mais sementes você leva.
        </p>
        <div className="prestige-gain">
          <Icon name="seed" size={22} />
          <span>
            +{gain} {gain === 1 ? 'Semente de Luz' : 'Sementes de Luz'}
          </span>
        </div>
        <p className="prestige-detail">
          Cada semente dá <strong>+{seedPercent}% de produção</strong>: seu bônus vai de +{bonusBefore}% para +
          {bonusNow}% ({newTotal} {newTotal === 1 ? 'semente' : 'sementes'}).
        </p>
        <p className="prestige-note">
          {cycle}º Renascer: o custo das sementes está <strong>×{formatNumber(costMultiplier)}</strong> e
          dobra a cada Renascer.
        </p>
        <div className="prestige-actions">
          <button type="button" className="btn-ghost" onClick={onClose} data-autofocus>
            Agora não
          </button>
          <button type="button" className="btn-primary" onClick={onConfirm}>
            <Icon name="sparkle" size={18} />
            Renascer
          </button>
        </div>
      </div>
    </div>
  );
}
