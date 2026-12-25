import { useEffect } from 'react';
import { Icon } from './icons';

type PrestigeModalProps = {
  gain: number;
  currentSeeds: number;
  onConfirm: () => void;
  onClose: () => void;
};

export function PrestigeModal({ gain, currentSeeds, onConfirm, onClose }: PrestigeModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const newTotal = currentSeeds + gain;
  const bonusNow = Math.round(newTotal * 5);
  const bonusBefore = Math.round(currentSeeds * 5);

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="prestige-modal"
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
          Disponível a partir de <strong>5.000</strong> de essência na run; quanto maior o total,
          mais sementes você leva.
        </p>
        <div className="prestige-gain">
          <Icon name="seed" size={22} />
          <span>
            +{gain} {gain === 1 ? 'Semente de Luz' : 'Sementes de Luz'}
          </span>
        </div>
        <p className="prestige-detail">
          Cada semente dá <strong>+5% de produção</strong>: seu bônus vai de +{bonusBefore}% para +
          {bonusNow}% ({newTotal} {newTotal === 1 ? 'semente' : 'sementes'}).
        </p>
        <div className="prestige-actions">
          <button type="button" className="btn-ghost" onClick={onClose}>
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
