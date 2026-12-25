import { useEffect } from 'react';
import {
  canClaimMission,
  formatMissionProgress,
  getMissionDetail,
  getMissionProgress,
  getMissionTitle,
  isMissionComplete,
  MISSION_COMPLETE_BONUS,
  MISSION_REWARDS,
} from '../game/missions';
import type { GameState, MissionMetric } from '../game/types';
import { Icon, type IconName } from './icons';
import { useModalFocus } from './useModalFocus';
import heroMissions from '../assets/art/hero-missions.jpg';

const MISSION_ICONS: Record<MissionMetric, IconName> = {
  clicks: 'pointer',
  essence: 'leaf',
  events: 'sparkle',
  playTime: 'hourglass',
  contracts: 'scroll',
  prestige: 'moon',
};

function formatDayLabel(dayKey: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dayKey)) return 'Hoje';
  const [y, m, d] = dayKey.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const weekday = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'][date.getDay()];
  return `${weekday}, ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`;
}

type MissionsModalProps = {
  state: GameState;
  onClaim: (id: MissionMetric) => void;
  onClose: () => void;
};

/**
 * Missões do Dia: 3 objetivos diários com progresso por contadores vitalícios (nunca descem,
 * mesmo gastando essência ou Renascendo). Resgatar paga Sementes de Luz; as 3 do dia pagam um
 * bônus e alimentam a sequência de dias completos. Foco preso no modal, Esc/clique fora fecham.
 */
export function MissionsModal({ state, onClaim, onClose }: MissionsModalProps) {
  const dialogRef = useModalFocus<HTMLDivElement>();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const missions = state.missions ?? [];
  const claimedCount = missions.filter((m) => m.claimed).length;
  const readyCount = missions.filter((m) => canClaimMission(state, m)).length;
  const streak = state.missionStreak;
  const dayLabel = formatDayLabel(state.missionsDay);

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="missions-modal"
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="missions-title"
        onClick={(e) => e.stopPropagation()}
      >
        <img className="modal-hero" src={heroMissions} alt="" aria-hidden="true" draggable={false} />

      <div className="missions-head">
          <span className="missions-orb" aria-hidden="true">
            <Icon name="calendar" size={24} />
          </span>
          <div className="missions-heading">
            <h2 id="missions-title">Missões do Dia</h2>
            <p className="missions-sub">
              {dayLabel} · renova à meia-noite · <strong>{claimedCount}/3</strong> resgatadas
              {streak > 0 ? (
                <>
                  {' '}· sequência: <strong>{streak} {streak === 1 ? 'dia' : 'dias'}</strong>
                </>
              ) : null}
            </p>
          </div>
          <button
            type="button"
            className="missions-close"
            onClick={onClose}
            aria-label="Fechar Missões do Dia"
            data-autofocus
          >
            ×
          </button>
        </div>

        <div className="missions-list">
          {missions.map((m) => {
            const progress = getMissionProgress(state, m);
            const pct = Math.min(100, Math.round((progress / m.target) * 100));
            const complete = isMissionComplete(state, m);
            const canClaim = canClaimMission(state, m);
            return (
              <div
                key={m.id}
                className={`mission-card${m.claimed ? ' is-claimed' : canClaim ? ' can-claim' : ''}`}
              >
                <span className={`mission-icon mission-icon-${m.id}`} aria-hidden="true">
                  <Icon name={MISSION_ICONS[m.id]} size={26} />
                </span>
                <div className="mission-body">
                  <span className="mission-top">
                    <strong className="mission-name">{getMissionTitle(m.id)}</strong>
                    <span className="mission-reward" title={`Recompensa: ${MISSION_REWARDS[m.id]} Sementes de Luz`}>
                      <Icon name="seed" size={13} /> +{MISSION_REWARDS[m.id]}
                    </span>
                  </span>
                  <span className="mission-desc">{getMissionDetail(m)}</span>
                  <span className="mission-bar" aria-hidden="true">
                    <i style={{ width: `${m.claimed ? 100 : pct}%` }} />
                  </span>
                  <span className={`mission-meta${complete && !m.claimed ? ' is-ready' : ''}`}>
                    {m.claimed
                      ? 'Resgatada'
                      : complete
                        ? 'Concluída — resgate sua recompensa'
                        : formatMissionProgress(m, progress)}
                  </span>
                </div>
                <button
                  type="button"
                  className="mission-claim"
                  onClick={() => onClaim(m.id)}
                  disabled={!canClaim}
                  aria-label={
                    m.claimed
                      ? `${getMissionTitle(m.id)}: já resgatada`
                      : canClaim
                        ? `Resgatar ${getMissionTitle(m.id)}`
                        : `${getMissionTitle(m.id)}: ${pct}% concluída`
                  }
                >
                  {m.claimed ? 'Resgatada' : canClaim ? 'Resgatar' : `${pct}%`}
                </button>
              </div>
            );
          })}
          {missions.length === 0 && (
            <p className="mission-empty">As missões de hoje aparecem em instantes…</p>
          )}
        </div>

        <p className="missions-foot">
          Complete as 3 missões do dia para ganhar <strong>+{MISSION_COMPLETE_BONUS} Sementes de Luz</strong>{' '}
          extras e aumentar a sequência (zera se um dia passar sem completar). O progresso usa
          contadores vitalícios — <strong>gastar essência ou Renascer não faz a barra voltar</strong>.
          {readyCount > 0 ? ` ${readyCount} ${readyCount === 1 ? 'recompensa esperando' : 'recompensas esperando'} por resgatar.` : ''}
        </p>
      </div>
    </div>
  );
}
