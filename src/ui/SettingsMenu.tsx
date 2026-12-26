import { useEffect, useRef, useState } from 'react';
import { exportTelemetryLog } from '../telemetry';
import { Icon } from './icons';

type SettingsMenuProps = {
  abbreviate: boolean;
  onToggleAbbreviate: () => void;
  /** Animação/vídeos 3D efetivamente desligados (movimento reduzido do sistema ou escolha do jogador) */
  reducedMotion: boolean;
  /** O sistema pede `prefers-reduced-motion: reduce` (para explicar o texto do interruptor) */
  systemReducedMotion: boolean;
  onToggleMotion: () => void;
  muted: boolean;
  onToggleMuted: () => void;
  /** música de fundo (trilha calma/pulso) */
  music: boolean;
  onToggleMusic: () => void;
  /** o navegador ofereceu instalar o app (PWA); true = mostra "Instalar aplicativo" */
  canInstall: boolean;
  onInstall: () => void;
  /** volume geral de sons e música (0 a 1) */
  volume: number;
  onVolumeChange: (value: number) => void;
  shareStats: boolean;
  onToggleShareStats: () => void;
};

export function SettingsMenu({
  abbreviate,
  onToggleAbbreviate,
  reducedMotion,
  systemReducedMotion,
  onToggleMotion,
  muted,
  onToggleMuted,
  music,
  onToggleMusic,
  canInstall,
  onInstall,
  volume,
  onVolumeChange,
  shareStats,
  onToggleShareStats,
}: SettingsMenuProps) {
  const [open, setOpen] = useState(false);
  const [exportedFile, setExportedFile] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
        setExportedFile(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        // devolve o foco ao botão que abriu o menu
        setOpen(false);
        setExportedFile(null);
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
        onClick={() => {
          setExportedFile(null);
          setOpen((o) => !o);
        }}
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
            aria-checked={!reducedMotion}
            onClick={onToggleMotion}
          >
            <span className="settings-text">
              <strong>Animações e vídeos 3D</strong>
              <span>
                {!reducedMotion
                  ? systemReducedMotion
                    ? 'Ligadas: sobrepõem o movimento reduzido do sistema'
                    : 'Ligadas: cenário animado, vídeos e efeitos'
                  : systemReducedMotion
                    ? 'Desligadas pelo sistema (movimento reduzido) · toque para ativar'
                    : 'Desligadas: cenário e vídeos viram imagens estáticas'}
              </span>
            </span>
            <span className={`switch ${!reducedMotion ? 'on' : ''}`} aria-hidden="true">
              <i />
            </span>
          </button>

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
              <span>{muted ? 'Efeitos sonoros desligados' : 'Efeitos sonoros ligados'}</span>
            </span>
            <span className={`switch ${!muted ? 'on' : ''}`} aria-hidden="true">
              <i />
            </span>
          </button>

          <button
            type="button"
            className="settings-row"
            role="switch"
            aria-checked={music}
            onClick={onToggleMusic}
          >
            <span className="settings-text">
              <strong>Música</strong>
              <span>
                {music
                  ? 'Ligada: Jardim Estelar (fica mais rítmica no Frenesi e nos eventos)'
                  : 'Desligada'}
              </span>
            </span>
            <span className={`switch ${music ? 'on' : ''}`} aria-hidden="true">
              <i />
            </span>
          </button>

          <label className="settings-row settings-volume">
            <span className="settings-text">
              <strong>Volume geral</strong>
              <span>
                {volume <= 0
                  ? 'Mudo'
                  : `${Math.round(volume * 100)}% — sons e música${muted ? ' (só música)' : ''}`}
              </span>
            </span>
            <input
              type="range"
              className="volume-slider"
              min={0}
              max={100}
              step={5}
              value={Math.round(volume * 100)}
              onChange={(e) => onVolumeChange(Number(e.target.value) / 100)}
              aria-label="Volume geral de sons e música"
            />
          </label>

          {canInstall && (
            <button
              type="button"
              className="settings-row settings-install"
              onClick={onInstall}
            >
              <span className="settings-text">
                <strong>Instalar aplicativo</strong>
                <span>Adicione o World Bloom à tela inicial e jogue offline como um app</span>
              </span>
              <Icon name="install" size={18} />
            </button>
          )}

          <button
            type="button"
            className="settings-row"
            role="switch"
            aria-checked={shareStats}
            onClick={onToggleShareStats}
          >
            <span className="settings-text">
              <strong>Estatísticas anônimas</strong>
              <span>
                {shareStats
                  ? 'Ligado: envia eventos de jogo sem dados pessoais para balanceamento'
                  : 'Desligado: nada é coletado nem enviado'}
              </span>
            </span>
            <span className={`switch ${shareStats ? 'on' : ''}`} aria-hidden="true">
              <i />
            </span>
          </button>

          <button
            type="button"
            className="settings-row settings-export"
            onClick={() => setExportedFile(exportTelemetryLog())}
          >
            <span className="settings-text">
              <strong>Exportar registro de jogo</strong>
              <span>
                {exportedFile
                  ? `Arquivo baixado: ${exportedFile}`
                  : 'Baixa um JSON com os eventos desta sessão e do save local'}
              </span>
            </span>
            <Icon name="save" size={18} />
          </button>
        </div>
      )}
    </div>
  );
}
