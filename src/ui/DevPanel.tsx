import { useEffect, useState } from 'react';
import { STAGE_NAMES } from '../game/logic';
import { Icon } from './icons';

/**
 * Painel de ferramentas de desenvolvimento (não aparece em produção,
 * a menos que a URL tenha ?dev=1). Atalho: F2.
 */

import type { SpaceEventKind } from '../game/types';

export type { SpaceEventKind };

type DevPanelProps = {
  onAddEssence: (amount: number) => void;
  onAddGenerators: (count: number) => void;
  onUnlockUpgrades: () => void;
  onJumpStage: (level: number) => void;
  onSimulate: (seconds: number) => void;
  onAddSeeds: (count: number) => void;
  onTriggerEvent: (type: SpaceEventKind) => void;
  onSpawnWish: () => void;
  onJumpSky: (phase: number) => void;
  onReset: () => void;
};

const ESSENCE_CHOICES = [
  { label: '+100', value: 100 },
  { label: '+1K', value: 1000 },
  { label: '+10K', value: 10000 },
  { label: '+100K', value: 100000 },
];

const EVENTS: { type: SpaceEventKind; label: string }[] = [
  { type: 'meteor', label: 'Meteoro' },
  { type: 'shooting', label: 'Chuva de estrelas' },
  { type: 'eclipse', label: 'Eclipse' },
  { type: 'aurora', label: 'Aurora' },
  { type: 'comet', label: 'Cometa' },
  { type: 'supernova', label: 'Supernova' },
];

const SKY_PHASES: { label: string; phase: number }[] = [
  { label: 'Amanhecer', phase: 0 },
  { label: 'Dia', phase: 0.25 },
  { label: 'Anoitecer', phase: 0.5 },
  { label: 'Noite', phase: 0.75 },
];

export function DevPanel({
  onAddEssence,
  onAddGenerators,
  onUnlockUpgrades,
  onJumpStage,
  onSimulate,
  onAddSeeds,
  onTriggerEvent,
  onSpawnWish,
  onJumpSky,
  onReset,
}: DevPanelProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className={`dev-tools ${open ? 'is-open' : ''}`}>
      <button
        type="button"
        className="dev-toggle"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label="Ferramentas de teste (F2)"
        title="Ferramentas de teste (F2)"
      >
        <Icon name="sliders" size={20} />
      </button>

      {open && (
        <div className="dev-panel" role="dialog" aria-label="Ferramentas de teste">
          <div className="dev-head">
            <strong>Ferramentas de teste</strong>
            <span className="dev-tag">dev</span>
          </div>

          <div className="dev-group">
            <span className="dev-label">Essência</span>
            <div className="dev-row">
              {ESSENCE_CHOICES.map((c) => (
                <button key={c.value} type="button" className="dev-btn" onClick={() => onAddEssence(c.value)}>
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div className="dev-group">
            <span className="dev-label">Geradores</span>
            <div className="dev-row">
              <button type="button" className="dev-btn" onClick={() => onAddGenerators(1)}>
                +1 de cada
              </button>
              <button type="button" className="dev-btn" onClick={() => onAddGenerators(10)}>
                +10 de cada
              </button>
            </div>
          </div>

          <div className="dev-group">
            <span className="dev-label">Upgrades</span>
            <div className="dev-row">
              <button type="button" className="dev-btn" onClick={onUnlockUpgrades}>
                Liberar todos
              </button>
            </div>
          </div>

          <div className="dev-group">
            <span className="dev-label">Estágio do mundo</span>
            <div className="dev-row">
              {STAGE_NAMES.map((name, level) => (
                <button key={name} type="button" className="dev-btn" onClick={() => onJumpStage(level)}>
                  {name}
                </button>
              ))}
            </div>
          </div>

          <div className="dev-group">
            <span className="dev-label">Prestígio</span>
            <div className="dev-row">
              <button type="button" className="dev-btn" onClick={() => onAddSeeds(1)}>
                +1 semente
              </button>
              <button type="button" className="dev-btn" onClick={() => onAddSeeds(5)}>
                +5 sementes
              </button>
            </div>
          </div>

          <div className="dev-group">
            <span className="dev-label">Eventos espaciais</span>
            <div className="dev-row">
              {EVENTS.map((ev) => (
                <button
                  key={ev.type}
                  type="button"
                  className="dev-btn"
                  onClick={() => onTriggerEvent(ev.type)}
                >
                  {ev.label}
                </button>
              ))}
            </div>
          </div>

          <div className="dev-group">
            <span className="dev-label">Orbe de Desejo (precisa de produção)</span>
            <div className="dev-row">
              <button type="button" className="dev-btn" onClick={onSpawnWish}>
                Forçar orbe
              </button>
            </div>
          </div>

          <div className="dev-group">
            <span className="dev-label">Céu (dia/noite)</span>
            <div className="dev-row">
              {SKY_PHASES.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  className="dev-btn"
                  onClick={() => onJumpSky(s.phase)}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="dev-group">
            <span className="dev-label">Tempo</span>
            <div className="dev-row">
              <button type="button" className="dev-btn" onClick={() => onSimulate(60)}>
                +1 min de produção
              </button>
              <button type="button" className="dev-btn" onClick={() => onSimulate(3600)}>
                +1 h de produção
              </button>
            </div>
          </div>

          <button type="button" className="dev-btn dev-danger" onClick={onReset}>
            Apagar progresso
          </button>
        </div>
      )}
    </div>
  );
}
