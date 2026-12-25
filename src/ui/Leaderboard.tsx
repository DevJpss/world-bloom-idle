import type { LeaderboardView } from '../game/leaderboard';
import { formatFullNumber, formatNumber, formatRate } from '../game/logic';
import { Icon } from './icons';

type LeaderboardProps = {
  view: LeaderboardView | null;
  playerId: string;
  playerName: string;
  collapsed: boolean;
  unavailable: boolean;
  onToggleCollapse: () => void;
  onJoin: () => void;
};

export function Leaderboard({
  view,
  playerId,
  playerName,
  collapsed,
  unavailable,
  onToggleCollapse,
  onJoin,
}: LeaderboardProps) {
  const youRank = view?.you?.rank ?? null;
  const youInTop = view?.entries.some((entry) => entry.playerId === playerId) ?? false;
  const showYouRow = !collapsed && view?.you != null && !youInTop;

  return (
    <aside
      className={`leaderboard${collapsed ? ' is-collapsed' : ''}${unavailable ? ' is-offline' : ''}`}
      aria-label="Ranking de essência"
      title="Ranking por essência total gerada (não zera no Renascer) · atualiza a cada 3s"
    >
      <button
        type="button"
        className="lb-head"
        onClick={onToggleCollapse}
        aria-expanded={!collapsed}
        title={collapsed ? 'Abrir ranking' : 'Recolher ranking'}
      >
        <span className="lb-head-icon" aria-hidden="true">
          <Icon name="trophy" size={15} />
        </span>
        <span className="lb-title">Ranking</span>
        {playerName && youRank != null ? <span className="lb-myrank">#{youRank}</span> : null}
        <i className={`lb-live${unavailable ? ' is-off' : ''}`} aria-hidden="true" />
        <span className="lb-chevron" aria-hidden="true">
          {collapsed ? '▸' : '▾'}
        </span>
      </button>

      {!collapsed && (
        <div className="lb-body">
          {!view && unavailable && <p className="lb-empty">Ranking indisponível agora.</p>}
          {!view && !unavailable && <p className="lb-empty">Carregando ranking...</p>}
          {view && view.entries.length === 0 && (
            <p className="lb-empty">Ninguém no ranking ainda. Seja o primeiro!</p>
          )}
          {view && view.entries.length > 0 && (
            <ol className="lb-list">
              {view.entries.map((entry) => (
                <li
                  key={entry.playerId}
                  className={`lb-row${entry.playerId === playerId ? ' is-you' : ''}${entry.rank === 1 ? ' is-first' : ''}`}
                  title={`${entry.name}: ${formatFullNumber(entry.lifetimeEssence)} de essência total · +${formatRate(entry.essencePerSecond)}/s agora`}
                >
                  <span className="lb-rank">{entry.rank}</span>
                  <span className="lb-name">{entry.name}</span>
                  <span className="lb-value">{formatNumber(entry.lifetimeEssence)}</span>
                </li>
              ))}
            </ol>
          )}

          {showYouRow && view?.you && (
            <div
              className="lb-row lb-you-row is-you"
              title={`Você: ${formatFullNumber(view.you.entry.lifetimeEssence)} de essência total · +${formatRate(view.you.entry.essencePerSecond)}/s agora`}
            >
              <span className="lb-rank">{view.you.rank}</span>
              <span className="lb-name">{view.you.entry.name}</span>
              <span className="lb-value">{formatNumber(view.you.entry.lifetimeEssence)}</span>
            </div>
          )}

          <div className="lb-foot">
            {playerName ? (
              <>
                <span className="lb-foot-status">
                  {view?.you
                    ? `Você: #${view.you.rank} de ${view.totalPlayers}`
                    : unavailable
                      ? 'Sem conexão com o ranking'
                      : 'Enviando sua pontuação...'}
                </span>
                <button type="button" className="lb-link" onClick={onJoin}>
                  trocar nome
                </button>
              </>
            ) : (
              <button type="button" className="lb-link lb-join" onClick={onJoin}>
                Entrar no ranking
              </button>
            )}
          </div>
        </div>
      )}
    </aside>
  );
}
