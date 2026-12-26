import { useEffect, useState } from 'react';
import {
  CHALLENGES,
  countCompletedChallenges,
  isChallengeUnlocked,
} from '../game/challenges';
import type { ChallengeId } from '../game/types';
import { formatNumber } from '../game/logic';
import { Icon } from './icons';
import { useModalFocus } from './useModalFocus';

type ChallengesModalProps = {
  prestigeCount: number;
  challengesDone: Record<ChallengeId, boolean>;
  activeChallenge: ChallengeId | null;
  /** essência gerada na run atual (barra de progresso do desafio ativo) */
  totalEssence: number;
  onStart: (id: ChallengeId) => void;
  onLeave: () => void;
  onClose: () => void;
};

/**
 * Desafios do Jardim: lista as 3 regras alternativas com meta, recompensa permanente e status
 * (bloqueado / disponível / em andamento / concluído). Iniciar pede uma confirmação em dois
 * cliques (reinicia a run atual sem Sementes de Luz). Foco preso no diálogo, Esc/clique fora fecham.
 */
export function ChallengesModal({
  prestigeCount,
  challengesDone,
  activeChallenge,
  totalEssence,
  onStart,
  onLeave,
  onClose,
}: ChallengesModalProps) {
  const dialogRef = useModalFocus<HTMLDivElement>();
  const [confirming, setConfirming] = useState<ChallengeId | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const unlocked = isChallengeUnlocked(prestigeCount);
  const completed = countCompletedChallenges(challengesDone);

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="challenges-modal"
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="challenges-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="challenges-close"
          onClick={onClose}
          aria-label="Fechar Desafios do Jardim"
          data-autofocus
        >
          ×
        </button>

        <header className="challenges-head">
          <span className="challenges-kicker">
            <Icon name="challenge" size={14} /> Regras alternativas
          </span>
          <h2 id="challenges-title">Desafios do Jardim</h2>
          <p className="challenges-sub">
            Runs com uma regra especial e uma recompensa permanente. Iniciar um desafio reinicia a run
            atual <strong>sem dar Sementes de Luz</strong> — sementes, relíquias, conquistas e postais ficam.
          </p>
          <div
            className="challenges-progress"
            role="img"
            aria-label={`${completed} de ${CHALLENGES.length} desafios concluídos`}
          >
            <strong>{completed}</strong>/{CHALLENGES.length} concluídos
          </div>
        </header>

        {!unlocked && (
          <p className="challenges-locked-note" role="note">
            <Icon name="lock" size={14} /> Faça o seu primeiro Renascer para desbloquear os Desafios do Jardim.
          </p>
        )}

        <ul className="challenge-list">
          {CHALLENGES.map((def) => {
            const isDone = challengesDone[def.id] === true;
            const isActive = activeChallenge === def.id;
            const otherActive = activeChallenge != null && !isActive;
            const canStart = unlocked && !otherActive && !isActive;
            const pct = isActive ? Math.min(100, Math.floor((totalEssence / def.target) * 100)) : 0;
            return (
              <li
                key={def.id}
                className={`challenge-card${isDone ? ' is-done' : ''}${isActive ? ' is-active' : ''}${!unlocked ? ' is-locked' : ''}`}
              >
                <span className={`challenge-icon challenge-icon-${def.id}`} aria-hidden="true">
                  <Icon name={def.icon} size={24} />
                </span>
                <div className="challenge-body">
                  <div className="challenge-title-row">
                    <strong className="challenge-name">{def.name}</strong>
                    {isDone && (
                      <span className="challenge-badge is-done">
                        <Icon name="sparkle" size={11} /> Concluído
                      </span>
                    )}
                    {isActive && <span className="challenge-badge is-active">Em andamento</span>}
                    {!isDone && !isActive && unlocked && <span className="challenge-badge">Disponível</span>}
                  </div>
                  <span className="challenge-tagline">{def.tagline}</span>
                  <p className="challenge-rule">{def.rule}</p>
                  <span className="challenge-reward">
                    <Icon name="trophy" size={12} /> {def.reward}
                  </span>

                  {isActive && (
                    <div className="challenge-active-bar">
                      <span className="challenge-bar" role="img" aria-label={`Progresso do desafio: ${pct}%`}>
                        <i style={{ width: `${pct}%` }} />
                      </span>
                      <span className="challenge-progress-text">
                        {formatNumber(totalEssence)} / {def.targetLabel} de essência
                      </span>
                    </div>
                  )}

                  <div className="challenge-actions">
                    {isActive ? (
                      <button type="button" className="challenge-btn is-ghost" onClick={onLeave}>
                        Abandonar desafio
                      </button>
                    ) : confirming === def.id ? (
                      <div className="challenge-confirm">
                        <span>A run atual será reiniciada. Confirmar?</span>
                        <button type="button" className="challenge-btn is-ghost" onClick={() => setConfirming(null)}>
                          Cancelar
                        </button>
                        <button
                          type="button"
                          className="challenge-btn is-primary"
                          onClick={() => {
                            setConfirming(null);
                            onStart(def.id);
                          }}
                        >
                          Começar agora
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="challenge-btn"
                        disabled={!canStart}
                        onClick={() => setConfirming(def.id)}
                        title={
                          !unlocked
                            ? 'Faça o primeiro Renascer para desbloquear'
                            : otherActive
                              ? 'Termine ou abandone o desafio atual primeiro'
                              : undefined
                        }
                      >
                        {!unlocked
                          ? 'Bloqueado'
                          : otherActive
                            ? 'Termine o desafio atual'
                            : isDone
                              ? 'Jogar de novo'
                              : 'Iniciar desafio'}
                      </button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        <footer className="challenges-foot">
          <Icon name="sparkle" size={12} /> Renascer durante um desafio abandona o desafio. Os bônus são
          permanentes e acumulam.
        </footer>
      </div>
    </div>
  );
}
