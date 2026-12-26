import { useEffect, useRef, useState } from 'react';
import { formatDuration, formatNumber } from '../game/logic';
import { Icon } from './icons';

type OfflineCardProps = {
  seconds: number;
  gained: number;
  capped: boolean;
  /** texto do limite offline já formatado (ex.: "8h", "24h") */
  capLabel: string;
  reducedMotion: boolean;
  onClose: () => void;
};

/**
 * "Bem-vindo de volta!" — a cerimônia de retorno offline (o momento mais importante de um idle):
 * o ganho rola de 0 até o valor final em ~0,95s (ease-out), com brilho, faíscas e o planeta
 * comemorando. Com movimento reduzido mostra o valor final direto, sem animação.
 */
export function OfflineCard({ seconds, gained, capped, capLabel, reducedMotion, onClose }: OfflineCardProps) {
  const [display, setDisplay] = useState(() => (reducedMotion || gained <= 0 ? gained : 0));
  const rafRef = useRef(0);

  useEffect(() => {
    if (reducedMotion || gained <= 0) return;
    const duration = 950;
    const start = performance.now();
    const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
    const step = (now: number) => {
      // o timestamp do rAF pode ser anterior ao performance.now() do agendamento: clampa em [0, 1]
      const t = Math.max(0, Math.min(1, (now - start) / duration));
      setDisplay(gained * easeOutCubic(t));
      if (t < 1) rafRef.current = requestAnimationFrame(step);
    };
    // o componente é remontado por key a cada relatório offline (seconds:gained), então começa em 0
    rafRef.current = requestAnimationFrame(step);
    // rede de segurança: em aba oculta o rAF pode pausar; garante o valor final mesmo assim
    const finish = window.setTimeout(() => setDisplay(gained), duration + 80);
    return () => {
      cancelAnimationFrame(rafRef.current);
      window.clearTimeout(finish);
    };
  }, [gained, reducedMotion]);

  const finalText = formatNumber(gained);
  const shownText = reducedMotion || gained <= 0 ? finalText : formatNumber(display);

  return (
    <div className={`offline-card offline-ceremony${capped ? ' is-capped' : ''}`} role="status">
      <span className="offline-shine" aria-hidden="true" />
      <span className="offline-spark s1" aria-hidden="true" />
      <span className="offline-spark s2" aria-hidden="true" />
      <span className="offline-spark s3" aria-hidden="true" />
      <span className="offline-icon" aria-hidden="true">
        <Icon name="moon" size={24} />
      </span>
      <div className="offline-text">
        <strong>Bem-vindo de volta!</strong>
        <p className="offline-roll" aria-label={`+${finalText} essência gerada enquanto você esteve fora`}>
          <span className="offline-plus" aria-hidden="true">+</span>
          <span className="offline-gain" aria-hidden="true">{shownText}</span>
          <span className="offline-unit" aria-hidden="true"> essência</span>
        </p>
        <p className="offline-detail">
          O mundo floresceu por {formatDuration(seconds)}
          {capped ? ` (limite offline de ${capLabel} atingido)` : ''}.
        </p>
      </div>
      <button
        type="button"
        className="offline-close"
        onClick={onClose}
        aria-label="Fechar aviso de progresso offline"
      >
        ×
      </button>
    </div>
  );
}
