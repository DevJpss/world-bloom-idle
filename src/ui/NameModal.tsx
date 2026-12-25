import { useEffect, useState, type FormEvent } from 'react';
import { PLAYER_NAME_MAX } from '../game/leaderboard';
import { Icon } from './icons';
import { useModalFocus } from './useModalFocus';

type NameModalProps = {
  mode: 'first' | 'edit';
  initialName: string;
  error: string | null;
  submitting: boolean;
  onSubmit: (name: string) => void;
  onSkip: () => void;
};

export function NameModal({ mode, initialName, error, submitting, onSubmit, onSkip }: NameModalProps) {
  const dialogRef = useModalFocus<HTMLDivElement>();
  const [value, setValue] = useState(initialName);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onSkip();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onSkip]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    onSubmit(value);
  };

  return (
    <div className="modal-backdrop" role="presentation" onClick={onSkip}>
      <div
        className="name-modal"
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="name-title"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="name-orb" aria-hidden="true">
          <Icon name="trophy" size={34} />
        </span>
        <h2 id="name-title">{mode === 'first' ? 'Como podemos te chamar?' : 'Trocar de nome'}</h2>
        <p className="name-text">
          {mode === 'first'
            ? 'Seu nome aparece no ranking de essência ao lado, atualizado em tempo real. Sem cadastro e sem senha — você pode trocar depois.'
            : 'Escolha o nome que aparece no ranking. Seu progresso e sua posição continuam os mesmos.'}
        </p>

        <form className="name-form" onSubmit={handleSubmit}>
          <label className="name-label" htmlFor="player-name-input">
            Seu nome no ranking
          </label>
          <input
            id="player-name-input"
            className="name-input"
            data-autofocus
            type="text"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Seu nome"
            maxLength={PLAYER_NAME_MAX}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            disabled={submitting}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'player-name-error' : 'player-name-hint'}
          />
          {error ? (
            <p className="name-error" id="player-name-error" role="alert">
              {error}
            </p>
          ) : (
            <p className="name-hint" id="player-name-hint">
              De 2 a {PLAYER_NAME_MAX} caracteres. Visível para os outros jogadores.
            </p>
          )}

          <div className="name-actions">
            <button type="button" className="btn-ghost" onClick={onSkip} disabled={submitting}>
              {mode === 'first' ? 'Agora não' : 'Cancelar'}
            </button>
            <button type="submit" className="btn-primary" disabled={submitting}>
              <Icon name="trophy" size={17} />
              {submitting ? 'Entrando...' : mode === 'first' ? 'Entrar no ranking' : 'Salvar nome'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
