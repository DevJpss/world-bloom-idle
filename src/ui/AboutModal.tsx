import { useEffect, useRef, useState } from 'react';
import { Icon } from './icons';
import { useModalFocus } from './useModalFocus';
import mascotPoster from '../assets/art/mascot-poster.jpg';
import mascotLoopWebm from '../assets/art/mascot-loop.webm';
import mascotLoopMp4 from '../assets/art/mascot-loop.mp4';

/** Link público do jogo (GitHub Pages) usado no botão Compartilhar. */
const SHARE_URL = 'https://devjpss.github.io/world-bloom-idle/';

type AboutModalProps = {
  /** com movimento reduzido o loop 3D vira uma imagem estática */
  reducedMotion: boolean;
  onClose: () => void;
};

const ABOUT_CHIPS = [
  '10 eras cósmicas',
  '22 geradores',
  '76 milagres',
  '13 relíquias',
  '394 conquistas',
  'Orbes de Desejo',
  'Missões diárias',
];

/**
 * "Sobre" o jogo (aberto ao clicar na marca no HUD): mostra o mascote 3D animado no Blender,
 * um resumo do que existe no jogo e a nota de créditos. Foco preso, Esc/clique fora fecham.
 */
export function AboutModal({ reducedMotion, onClose }: AboutModalProps) {
  const dialogRef = useModalFocus<HTMLDivElement>();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [shareMsg, setShareMsg] = useState<string | null>(null);

  /** Web Share API quando disponível (celular/Edge); senão copia o link para a área de transferência. */
  const handleShare = async () => {
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({
          title: 'World Bloom Idle',
          text: 'Um planeta inteiro para florescer — idle clicker grátis no navegador',
          url: SHARE_URL,
        });
        return;
      }
    } catch (err) {
      if ((err as DOMException | null)?.name === 'AbortError') return;
    }
    try {
      await navigator.clipboard.writeText(SHARE_URL);
      setShareMsg('Link copiado!');
    } catch {
      setShareMsg(SHARE_URL);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // alguns navegadores não iniciam o muted/autoplay sozinhos: garante o play do loop
  useEffect(() => {
    if (!reducedMotion) void videoRef.current?.play().catch(() => {});
  }, [reducedMotion]);

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="about-modal"
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="about-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="about-close"
          onClick={onClose}
          aria-label="Fechar sobre o jogo"
          data-autofocus
        >
          ×
        </button>
        <div className="about-hero">
          {reducedMotion ? (
            <img className="about-art" src={mascotPoster} alt="" aria-hidden="true" draggable={false} />
          ) : (
            <video
              ref={videoRef}
              className="about-art"
              poster={mascotPoster}
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              aria-hidden="true"
              tabIndex={-1}
            >
              <source src={mascotLoopWebm} type="video/webm" />
              <source src={mascotLoopMp4} type="video/mp4" />
            </video>
          )}
        </div>
        <h2 id="about-title" className="about-title">
          World Bloom Idle
        </h2>
        <p className="about-sub">Um planeta inteiro para florescer — até quando você não está olhando.</p>
        <p className="about-text">
          Clique no mundo, cultive chuva, sementes, árvores e civilizações, renasça para colher Sementes de Luz e
          alcance dez eras cósmicas. Tudo o que você constrói aparece de verdade no planeta e na janela.
        </p>
        <ul className="about-chips" aria-label="Conteúdo do jogo">
          {ABOUT_CHIPS.map((chip) => (
            <li key={chip}>{chip}</li>
          ))}
        </ul>
        <p className="about-credit">
          <Icon name="sparkle" size={13} /> Mascote e cenário animado feitos no Blender · arte em SVG artesanal ·
          seu progresso fica salvo neste navegador.
        </p>
        <button type="button" className="about-share" onClick={() => void handleShare()}>
          <Icon name="sparkle" size={14} />
          {shareMsg ?? 'Compartilhar o jogo'}
        </button>
      </div>
    </div>
  );
}
