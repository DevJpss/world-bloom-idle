import { memo, useMemo, useState } from 'react';
import {
  ACHIEVEMENTS,
  ACHIEVEMENT_GROUP_ORDER,
  ACHIEVEMENT_GROUP_TITLES,
  countUnlockedAchievements,
} from '../game/logic';
import type { AchievementGroupId } from '../game/types';
import { Icon, type IconName } from './icons';
import heroAchievements from '../assets/art/hero-achievements.jpg';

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
  gen_dream: 'dream',
  gen_starlight: 'starlight',
  gen_heart: 'heart',
  clicks: 'pointer',
  lifetime: 'leaf',
  seeds: 'seed',
  prestige: 'moon',
  events: 'sparkle',
  upgrades: 'sparkle',
  builder: 'hut',
  time: 'save',
  missions: 'calendar',
  wishes: 'sparkle',
};

/** Normaliza texto para busca: minúsculas e sem acentos (buscar “arvore” acha “Árvore Anciã”). */
function normalizeSearch(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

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
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'todo' | 'done' | 'new'>('all');
  const unlocked = countUnlockedAchievements(achievements);
  const newSet = useMemo(() => new Set(newIds ?? []), [newIds]);
  const q = normalizeSearch(query);
  const filtering = filter !== 'all' || q.length > 0;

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

  const visibleGroups = useMemo(() => {
    if (!filtering) return groups.map((group) => ({ group, items: group.items }));
    const out: { group: Group; items: typeof ACHIEVEMENTS }[] = [];
    for (const group of groups) {
      const groupMatches = q.length > 0 && normalizeSearch(group.title).includes(q);
      const items = group.items.filter((def) => {
        if (filter === 'todo' && achievements[def.id]) return false;
        if (filter === 'done' && !achievements[def.id]) return false;
        if (filter === 'new' && !(achievements[def.id] && newSet.has(def.id))) return false;
        if (q.length === 0 || groupMatches) return true;
        return normalizeSearch(def.name).includes(q) || normalizeSearch(def.description).includes(q);
      });
      if (items.length > 0) out.push({ group, items });
    }
    return out;
  }, [groups, filtering, filter, q, achievements, newSet]);
  const visibleCount = visibleGroups.reduce((sum, entry) => sum + entry.items.length, 0);

  const toggle = (id: AchievementGroupId) => setOpen((prev) => ({ ...prev, [id]: !prev[id] }));

  return (
    <>
      <img className="modal-hero ach-hero" src={heroAchievements} alt="" aria-hidden="true" draggable={false} />
      <p className="ach-summary">
        Bônus atual: <strong>+{unlocked}% de produção</strong> • {unlocked}/{ACHIEVEMENTS.length} desbloqueadas
      </p>
      <div className="ach-tools">
        <input
          type="search"
          className="ach-search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar conquista por nome, descrição ou grupo…"
          aria-label="Buscar conquistas"
        />
        <div className="ach-filters" role="group" aria-label="Filtrar conquistas">
          {(
            [
              ['all', 'Todas'],
              ['todo', 'Em andamento'],
              ['done', 'Concluídas'],
              ['new', 'Novas'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`ach-chip${filter === id ? ' is-active' : ''}`}
              onClick={() => setFilter(id)}
              aria-pressed={filter === id}
            >
              {label}
              {id === 'new' && newSet.size > 0 ? ` (${newSet.size})` : ''}
            </button>
          ))}
        </div>
      </div>
      {filtering && (
        <p className="ach-filter-note" role="status">
          Mostrando <strong>{visibleCount}</strong> de {ACHIEVEMENTS.length} conquistas
          {filter === 'todo' ? ' em andamento' : filter === 'done' ? ' concluídas' : filter === 'new' ? ' novas' : ''}
          {q.length > 0 ? ` para “${query.trim()}”` : ''}.
        </p>
      )}
      <div className="ach-groups">
        {visibleGroups.map(({ group, items }) => {
          const got = group.items.reduce((count, a) => count + (achievements[a.id] ? 1 : 0), 0);
          const next = group.items.find((a) => !achievements[a.id]);
          const complete = !next;
          const isOpen = filtering ? (open[group.id] ?? true) : !!open[group.id];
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
                    {filtering ? (
                      <>
                        Mostrando <b>{items.length}</b> de {group.items.length} conquistas
                      </>
                    ) : next ? (
                      <>
                        Próxima: <b>{next.name}</b> - {next.description}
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
                  {items.map((def) => {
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
      {visibleGroups.length === 0 && (
        <p className="ach-empty">
          Nenhuma conquista encontrada
          {filter === 'todo'
            ? ' em andamento'
            : filter === 'done'
              ? ' concluída'
              : filter === 'new'
                ? ' nova'
                : ''}
          {q.length > 0 ? ` para “${query.trim()}”` : ''}. Tente outro termo ou limpe o filtro.
        </p>
      )}
    </>
  );
});
