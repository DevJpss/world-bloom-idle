import { useEffect, useState } from 'react';
import {
  clampMaxEraReached,
  countUnlockedPostcards,
  ERA_POSTCARD_COUNT,
  ERA_POSTCARDS,
  getNextLockedPostcard,
  getPostcard,
  isPostcardUnlocked,
} from '../game/postcards';
import { getPostcardImage } from './eraPostcardImages';
import { Icon } from './icons';
import { useModalFocus } from './useModalFocus';

type EraAlbumModalProps = {
  /** maior era já alcançada (destrava os postais 0..maxEraReached) */
  maxEraReached: number;
  /** postal recém-destravado a marcar como "Novo" (-1 = nenhum) */
  highlightStage: number;
  onClose: () => void;
};

/**
 * Álbum de Eras: uma "página de livro" com o postal 3D em destaque e a grade das 10 eras.
 * Postais ainda não alcançados aparecem como silhueta escura com cadeado e a dica de qual era
 * destrava. Foco preso no diálogo, Esc/clique fora fecham (useModalFocus).
 */
export function EraAlbumModal({ maxEraReached, highlightStage, onClose }: EraAlbumModalProps) {
  const dialogRef = useModalFocus<HTMLDivElement>();
  const maxEra = clampMaxEraReached(maxEraReached);
  const [selected, setSelected] = useState(maxEra);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const unlockedCount = countUnlockedPostcards(maxEra);
  const nextLocked = getNextLockedPostcard(maxEra);
  const sel = getPostcard(selected) ?? ERA_POSTCARDS[0];
  const selUnlocked = isPostcardUnlocked(sel.stage, maxEra);
  const selImg = getPostcardImage(sel.stage);
  const newStage = highlightStage >= 0 && highlightStage <= maxEra ? highlightStage : -1;
  const progressPct = Math.round((unlockedCount / ERA_POSTCARD_COUNT) * 100);

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="album-modal"
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="album-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="album-close"
          onClick={onClose}
          aria-label="Fechar Álbum de Eras"
          data-autofocus
        >
          ×
        </button>

        <header className="album-head">
          <div className="album-head-text">
            <span className="album-kicker">
              <Icon name="album" size={14} /> Coleção do mundo
            </span>
            <h2 id="album-title">Álbum de Eras</h2>
            <p className="album-sub">Cada era que você alcança vira um postal 3D para sempre.</p>
          </div>
          <div
            className="album-progress"
            role="img"
            aria-label={`${unlockedCount} de ${ERA_POSTCARD_COUNT} postais registrados (${progressPct}%)`}
          >
            <span className="album-progress-count">
              <strong>{unlockedCount}</strong>/{ERA_POSTCARD_COUNT}
            </span>
            <span className="album-progress-bar" aria-hidden="true">
              <i style={{ width: `${progressPct}%` }} />
            </span>
          </div>
        </header>

        <div className="album-spread">
          <figure className={`album-preview${selUnlocked ? '' : ' is-locked'}`}>
            <div className="album-preview-frame">
              {selImg && (
                <img
                  className="album-preview-img"
                  src={selImg}
                  alt={selUnlocked ? `Postal 3D da Era ${sel.stage}: ${sel.title} — ${sel.name}` : ''}
                  draggable={false}
                />
              )}
              {!selUnlocked && (
                <span className="album-preview-lock" aria-hidden="true">
                  <Icon name="lock" size={30} />
                </span>
              )}
              <span className="album-preview-era">Era {sel.stage}</span>
              {selUnlocked && sel.stage === newStage && <span className="album-preview-new">Novo</span>}
            </div>
            <figcaption className="album-caption">
              <span className="album-caption-theme">{sel.theme}</span>
              <strong className="album-caption-title">
                {selUnlocked ? sel.title : 'Postal ainda bloqueado'}
              </strong>
              <span className="album-caption-era">{sel.name}</span>
              <p className="album-caption-text">
                {selUnlocked
                  ? sel.blurb
                  : `Continue evoluindo o mundo: alcance a Era ${sel.stage} · ${sel.name} para revelar este postal.`}
              </p>
            </figcaption>
          </figure>

          <div className="album-grid" role="group" aria-label="Postais das eras">
            {ERA_POSTCARDS.map((p) => {
              const unlocked = isPostcardUnlocked(p.stage, maxEra);
              const img = getPostcardImage(p.stage);
              const isSel = p.stage === selected;
              const isNew = unlocked && p.stage === newStage;
              return (
                <button
                  key={p.stage}
                  type="button"
                  className={`album-slot${unlocked ? ' is-unlocked' : ' is-locked'}${isSel ? ' is-selected' : ''}`}
                  onClick={() => setSelected(p.stage)}
                  aria-label={
                    unlocked
                      ? `Era ${p.stage}: ${p.title} (${p.name})`
                      : `Era ${p.stage}: bloqueada — alcance ${p.name}`
                  }
                  aria-pressed={isSel}
                >
                  {img && <img className="album-slot-img" src={img} alt="" draggable={false} loading="lazy" />}
                  <span className="album-slot-tag">Era {p.stage}</span>
                  {!unlocked && (
                    <span className="album-slot-lock" aria-hidden="true">
                      <Icon name="lock" size={15} />
                    </span>
                  )}
                  {isNew && <span className="album-slot-new">Novo</span>}
                  <span className="album-slot-name">{unlocked ? p.name : '???'}</span>
                </button>
              );
            })}
          </div>
        </div>

        <footer className="album-foot">
          {nextLocked ? (
            <span>
              <Icon name="lock" size={13} /> Próximo postal: alcance a{' '}
              <strong>
                Era {nextLocked.stage} · {nextLocked.name}
              </strong>
            </span>
          ) : (
            <span className="album-complete">
              <Icon name="sparkle" size={14} /> Álbum completo! Todas as eras do mundo estão registradas.
            </span>
          )}
        </footer>
      </div>
    </div>
  );
}
