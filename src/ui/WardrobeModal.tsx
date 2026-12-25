import { useEffect } from 'react';
import { COSMETICS, type CosmeticDef, type CosmeticId } from '../game/cosmetics';
import { Icon } from './icons';
import { useModalFocus } from './useModalFocus';
import heroWardrobe from '../assets/art/hero-wardrobe.jpg';

type WardrobeModalProps = {
  /** cosméticos já desbloqueados */
  unlockedIds: CosmeticId[];
  /** escolha salva (pode estar bloqueada se o save mudou) */
  selected: CosmeticId;
  /** o que está aparecendo no planeta agora */
  effective: CosmeticId;
  onSelect: (id: CosmeticId) => void;
  onClose: () => void;
};

function isUnlocked(def: CosmeticDef, unlockedIds: CosmeticId[]): boolean {
  return unlockedIds.includes(def.id);
}

/**
 * Guarda-roupa do planeta: troca acessórios visuais (chapéu, coroa, óculos...).
 * A escolha é gravada no localStorage pelo App; bloqueados aparecem com o requisito.
 */
export function WardrobeModal({ unlockedIds, selected, effective, onSelect, onClose }: WardrobeModalProps) {
  const dialogRef = useModalFocus<HTMLDivElement>();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const unlockedCount = unlockedIds.length;

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="wardrobe-modal"
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="wardrobe-title"
        onClick={(e) => e.stopPropagation()}
      >
        <img className="modal-hero" src={heroWardrobe} alt="" aria-hidden="true" draggable={false} />

      <div className="wardrobe-head">
          <span className="wardrobe-orb" aria-hidden="true">
            <Icon name="hanger" size={24} />
          </span>
          <div className="wardrobe-heading">
            <h2 id="wardrobe-title">Guarda-roupa do mundo</h2>
            <p className="wardrobe-sub">
              Cosméticos são só visuais e não mudam a produção. {unlockedCount}/{COSMETICS.length}{' '}
              desbloqueados pelo seu progresso.
            </p>
          </div>
          <button
            type="button"
            className="wardrobe-close"
            onClick={onClose}
            aria-label="Fechar guarda-roupa"
            data-autofocus
          >
            ×
          </button>
        </div>

        <div className="wardrobe-grid">
          {COSMETICS.map((def) => {
            const unlocked = isUnlocked(def, unlockedIds);
            const isEffective = effective === def.id;
            const isSelected = selected === def.id;
            return (
              <button
                key={def.id}
                type="button"
                className={`wardrobe-item${isEffective ? ' is-equipped' : ''}${
                  unlocked ? '' : ' is-locked'
                }${isSelected ? ' is-selected' : ''}`}
                onClick={() => onSelect(def.id)}
                disabled={!unlocked}
                aria-pressed={isEffective}
                title={unlocked ? def.description : `Bloqueado — ${def.requirement}`}
              >
                <span className={`wardrobe-preview preview-${def.id}`} aria-hidden="true">
                  <span className="wardrobe-planet">
                    <i className="wp-eye left" />
                    <i className="wp-eye right" />
                    <i className="wp-mouth" />
                    <i className="wp-accessory" />
                  </span>
                </span>
                <span className="wardrobe-info">
                  <span className="wardrobe-name">
                    {def.name}
                    {isEffective && <em className="wardrobe-tag">Em uso</em>}
                  </span>
                  <span className="wardrobe-desc">
                    {unlocked ? def.description : def.requirement}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
