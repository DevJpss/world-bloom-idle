import { useEffect } from 'react';
import {
  AUTO_PRESTIGE_REQUIREMENT_MULT,
  AUTO_PRESTIGE_UNLOCK_COUNT,
  formatNumber,
  getPrestigeCostMultiplier,
  PRESTIGE_SEED_BONUS,
} from '../game/logic';
import { Icon } from './icons';
import { useModalFocus } from './useModalFocus';

type PrestigeModalProps = {
  gain: number;
  /** saldo de Sementes de Luz que pode ser gasto na Loja das Sementes */
  currentSeeds: number;
  /** total de Sementes de Luz já ganhas (base do bônus passivo de +2% cada) */
  totalSeeds: number;
  prestigeCount: number;
  /** total na run exigido para o próximo Renascer render pelo menos 1 semente */
  requirement: number;
  /** Renascer automático: desbloqueia com 3 Renasceres e é uma preferência (padrão desligado) */
  autoPrestigeUnlocked: boolean;
  autoPrestige: boolean;
  onToggleAutoPrestige: () => void;
  onConfirm: () => void;
  onClose: () => void;
};

function formatRequirement(value: number): string {
  return value >= 1_000_000 ? formatNumber(value) : Math.round(value).toLocaleString('pt-BR');
}

export function PrestigeModal({
  gain,
  currentSeeds,
  totalSeeds,
  prestigeCount,
  requirement,
  autoPrestigeUnlocked,
  autoPrestige,
  onToggleAutoPrestige,
  onConfirm,
  onClose,
}: PrestigeModalProps) {
  // foco começa em “Agora não” (ação segura) e fica preso no modal até fechar
  const dialogRef = useModalFocus<HTMLDivElement>();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const newBalance = currentSeeds + gain;
  const seedPercent = Math.round(PRESTIGE_SEED_BONUS * 100);
  // o bônus passivo vale para TODAS as sementes já ganhas (gastar na Loja das Sementes não reduz)
  const bonusNow = Math.round((totalSeeds + gain) * seedPercent);
  const bonusBefore = Math.round(totalSeeds * seedPercent);
  const cycle = prestigeCount + 1;
  const costMultiplier = getPrestigeCostMultiplier(prestigeCount);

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
          <strong>conquistas</strong> e <strong>relíquias permanentes</strong> ficam, e você ganha{' '}
          <strong>Sementes de Luz</strong>. Disponível a partir de{' '}
          <strong>{formatRequirement(requirement)}</strong> de essência na run; quanto maior o total,
          mais sementes você leva.
        </p>
        <div className="prestige-gain">
          <Icon name="seed" size={22} />
          <span>
            +{gain} {gain === 1 ? 'Semente de Luz' : 'Sementes de Luz'}
          </span>
        </div>
        <p className="prestige-detail">
          Cada semente rende <strong>+{seedPercent}% de produção para sempre</strong> — mesmo depois de
          gasta. Seu bônus vai de +{bonusBefore}% para +{bonusNow}% ({totalSeeds + gain}{' '}
          {totalSeeds + gain === 1 ? 'semente ganha' : 'sementes ganhas'} no total) e você terá{' '}
          <strong>{newBalance}</strong> {newBalance === 1 ? 'semente' : 'sementes'} para gastar na{' '}
          <strong>Loja das Sementes</strong> (toque no contador de sementes no topo).
        </p>
        <button
          type="button"
          className={`prestige-auto${autoPrestige ? ' is-on' : ''}`}
          onClick={onToggleAutoPrestige}
          disabled={!autoPrestigeUnlocked}
          aria-pressed={autoPrestige}
          title={
            autoPrestigeUnlocked
              ? 'Liga/desliga o Renascer automático (preferência salva neste navegador)'
              : `Desbloqueia após ${AUTO_PRESTIGE_UNLOCK_COUNT} Renasceres`
          }
        >
          <span className="prestige-auto-text">
            <strong>Renascer automático</strong>
            <small>
              {autoPrestigeUnlocked
                ? autoPrestige
                  ? `Ligado: o mundo renasce sozinho quando a run passa de ${AUTO_PRESTIGE_REQUIREMENT_MULT}× o requisito (~11 sementes garantidas, × Colheita de Luz).`
                  : 'Desligado: você escolhe a hora de Renascer.'
                : `Desbloqueia após ${AUTO_PRESTIGE_UNLOCK_COUNT} Renasceres (${Math.min(prestigeCount, AUTO_PRESTIGE_UNLOCK_COUNT)}/${AUTO_PRESTIGE_UNLOCK_COUNT}).`}
            </small>
          </span>
          <span className="p-switch" aria-hidden="true"><i /></span>
        </button>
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
