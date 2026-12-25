import { useEffect, useRef, useState } from 'react';
import { Icon } from './icons';

type SettingsMenuProps = {
  abbreviate: boolean;
  onToggleAbbreviate: () => void;
  muted: boolean;
  onToggleMuted: () => void;
};

export function SettingsMenu({
  abbreviate,
  onToggleAbbreviate,
  muted,
  onToggleMuted,
}: SettingsMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        // devolve o foco ao botão que abriu o menu
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="settings-menu" ref={rootRef}>
      <button
        type="button"
        className="hud-icon-btn"
        ref={triggerRef}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label="Configurações"
        title="Configurações"
      >
        <Icon name="gear" size={20} />
      </button>

      {open && (
        <div className="settings-panel" role="dialog" aria-label="Configurações">
          <div className="settings-head">
            <strong>Configurações</strong>
          </div>

          <button
            type="button"
            className="settings-row"
            role="switch"
            aria-checked={abbreviate}
            onClick={onToggleAbbreviate}
          >
            <span className="settings-text">
              <strong>Números abreviados</strong>
              <span>
                {abbreviate
                  ? 'Ligado: contador como 11.8M'
                  : 'Desligado: contador com todos os dígitos'}
              </span>
            </span>
            <span className={`switch ${abbreviate ? 'on' : ''}`} aria-hidden="true">
              <i />
            </span>
          </button>

          <button
            type="button"
            className="settings-row"
            role="switch"
            aria-checked={!muted}
            onClick={onToggleMuted}
          >
            <span className="settings-text">
              <strong>Sons</strong>
              <span>{muted ? 'Desligados' : 'Ligados'}</span>
            </span>
            <span className={`switch ${!muted ? 'on' : ''}`} aria-hidden="true">
              <i />
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
