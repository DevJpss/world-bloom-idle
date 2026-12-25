import { memo, useMemo, useState } from 'react';
import {
  ACHIEVEMENTS,
  ACHIEVEMENT_GROUP_ORDER,
  ACHIEVEMENT_GROUP_TITLES,
  countUnlockedAchievements,
} from '../game/logic';
import type { AchievementGroupId } from '../game/types';
import { Icon, type IconName } from './icons';

/**
 * Aba de conquistas (300+): agrupada por tema/gerador em acordeões para a lista continuar
 * navegável. Memoizada: só re-renderiza quando alguma conquista muda (o tick de essência não
 * toca aqui). Cada grupo fechado mostra a próxima conquista e a contagem x/y.
 */

const GROUP_ICONS: Record<AchievementGroupId, IconName> = {
  era: 'planet',
  gen_rain: 'drop',
  gen_seed: 'seed',
  gen_tree: 'tree',
  gen_bird: 'bird',
  gen_village: 'hut',
  gen_workshop: 'workshop',
  gen_temple: 'temple',
  gen_observatory: 'observatory',
  gen_fountain: 'fountain',
  gen_portal: 'portal',
  gen_rocket: 'rocket',
  gen_station: 'station',
  gen_beacon: 'beacon',
  gen_forge: 'forge',
  gen_dyson: 'dyson',
  gen_singularity: 'singularity',
  gen_quasar: 'quasar',
  gen_nebula: 'nebula',
  gen_infinity: 'infinity',
  clicks: 'pointer',
  lifetime: 'leaf',
  seeds: 'seed',
  prestige: 'moon',
  events: 'sparkle',
  upgrades: 'sparkle',
  builder: 'hut',
  time: 'save',
  missions: 'calendar',
};

type Group = {
  id: AchievementGroupId;
  title: string;
  items: typeof ACHIEVEMENTS;
};

type AchievementsPanelProps = {
  achievements: Record<string, boolean>;
  /** conquistas recém-desbloqueadas e ainda não vistas: ganham o chip "Nova" e destaque no grupo */
  newIds?: string[];
};

export const AchievementsPanel = memo(function AchievementsPanel({
  achievements,
  newIds,
}: AchievementsPanelProps) {
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const unlocked = countUnlockedAchievements(achievements);
  const newSet = useMemo(() => new Set(newIds ?? []), [newIds]);

  const groups = useMemo<Group[]>(() => {
    const byGroup = new Map<AchievementGroupId, typeof ACHIEVEMENTS>();
    for (const def of ACHIEVEMENTS) {
      const list = byGroup.get(def.group);
      if (list) list.push(def);
      else byGroup.set(def.group, [def]);
    }
    return ACHIEVEMENT_GROUP_ORDER.filter((id) => byGroup.has(id)).map((id) => ({
      id,
      title: ACHIEVEMENT_GROUP_TITLES[id],
      items: byGroup.get(id)!,
    }));
  }, []);

  const toggle = (id: AchievementGroupId) => setOpen((prev) => ({ ...prev, [id]: !prev[id] }));

  return (
    <>
      <p className="ach-summary">
        Bônus atual: <strong>+{unlocked}% de produção</strong> • {unlocked}/{ACHIEVEMENTS.length} desbloqueadas
      </p>
      <div className="ach-groups">
        {groups.map((group) => {
          const got = group.items.reduce((count, a) => count + (achievements[a.id] ? 1 : 0), 0);
          const next = group.items.find((a) => !achievements[a.id]);
          const complete = !next;
          const isOpen = !!open[group.id];
          const freshCount = group.items.reduce(
            (count, a) => count + (achievements[a.id] && newSet.has(a.id) ? 1 : 0),
            0,
          );
          return (
            <section
              key={group.id}
              className={`ach-group${complete ? ' is-complete' : ''}${isOpen ? ' is-open' : ''}${
                freshCount > 0 ? ' has-new' : ''
              }`}
            >
              <button
                type="button"
                className="ach-group-head"
                onClick={() => toggle(group.id)}
                aria-expanded={isOpen}
                title={complete ? `${group.title}: grupo completo` : `${group.title}: próxima conquista`}
              >
                <span className="up-emoji ach-group-icon" aria-hidden="true">
                  <Icon name={GROUP_ICONS[group.id]} size={22} />
                </span>
                <span className="ach-group-body">
                  <span className="ach-group-top">
                    <strong>{group.title}</strong>
                    <span className="ach-group-meta">
                      {freshCount > 0 && (
                        <em className="ach-group-new">
                          +{freshCount} nova{freshCount === 1 ? '' : 's'}
                        </em>
                      )}
                      <span className="ach-group-count">
                        {got}/{group.items.length}
                      </span>
                    </span>
                  </span>
                  <span className="ach-group-next">
                    {next ? (
                      <>
                        Próxima: <b>{next.name}</b> — {next.description}
                      </>
                    ) : (
                      'Grupo completo'
                    )}
                  </span>
                </span>
                <span className="ach-group-chevron" aria-hidden="true">
                  <svg width="14" height="14" viewBox="0 0 24 24">
                    <path
                      d="M5 9l7 7 7-7"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </button>
              {isOpen && (
                <div className="ach-group-list">
                  {group.items.map((def) => {
                    const ok = !!achievements[def.id];
                    const isNew = ok && newSet.has(def.id);
                    return (
                      <div
                        key={def.id}
                        className={`achievement-card ${ok ? 'unlocked' : 'locked'}${isNew ? ' is-new' : ''}`}
                      >
                        <span className="up-emoji" aria-hidden="true">
                          <Icon name={GROUP_ICONS[group.id]} size={22} />
                        </span>
                        <span className="up-body">
                          <span className="gen-top">
                            <span className="gen-title">
                              <span className="gen-name">{def.name}</span>
                              {isNew && (
                                <em className="novo-chip ach-new" title="Conquista recém-desbloqueada">
                                  Nova
                                </em>
                              )}
                            </span>
                            <span className="gen-owned">{ok ? 'Desbloqueada' : 'Bloqueada'}</span>
                          </span>
                          <span className="gen-desc">{def.description}</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
});
