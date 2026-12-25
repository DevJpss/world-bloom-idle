import { useEffect, useRef, useState } from 'react';
import { Icon } from './icons';
import { useModalFocus } from './useModalFocus';

type SaveBackupModalProps = {
  /** código de backup gerado agora para o progresso atual */
  exportCode: string;
  /** tenta importar o texto; devolve null em sucesso ou a mensagem de erro */
  onImport: (raw: string) => string | null;
  /** chamado depois de importar com sucesso (o App fecha o modal) */
  onImported: () => void;
  onClose: () => void;
};

/**
 * Backup do save: exporta o progresso como um código de texto (WORLDBLOOM1:...) e importa
 * um código/JSON de volta, substituindo o progresso atual. Útil para trocar de navegador,
 * guardar uma cópia antes de um reset ou recuperar um save. Foco preso, Esc/clique fora fecham.
 */
export function SaveBackupModal({ exportCode, onImport, onImported, onClose }: SaveBackupModalProps) {
  const dialogRef = useModalFocus<HTMLDivElement>();
  const codeRef = useRef<HTMLTextAreaElement | null>(null);
  const [importText, setImportText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<'idle' | 'ok' | 'manual'>('idle');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(exportCode);
      setCopied('ok');
    } catch {
      // clipboard bloqueado: seleciona o texto para o jogador copiar manualmente
      setCopied('manual');
      codeRef.current?.focus();
      codeRef.current?.select();
    }
  };

  const doImport = () => {
    if (!importText.trim()) {
      setError('Cole o código de um backup para importar.');
      return;
    }
    const proceed = window.confirm(
      'Importar este backup? Todo o progresso atual (essência, geradores, relíquias, conquistas, missões e ranking local) será substituído pelo backup.',
    );
    if (!proceed) return;
    const message = onImport(importText);
    if (message) {
      setError(message);
      return;
    }
    setError(null);
    onImported();
  };

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="backup-modal"
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="backup-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="backup-head">
          <span className="backup-orb" aria-hidden="true">
            <Icon name="save" size={24} />
          </span>
          <div className="backup-heading">
            <h2 id="backup-title">Backup do save</h2>
            <p className="backup-sub">
              Guarde uma cópia do progresso em texto ou restaure um backup. O progresso é salvo
              automaticamente neste navegador; o backup serve para trocar de aparelho ou recuperar
              depois.
            </p>
          </div>
          <button
            type="button"
            className="backup-close"
            onClick={onClose}
            aria-label="Fechar backup do save"
            data-autofocus
          >
            ×
          </button>
        </div>

        <section className="backup-section" aria-label="Exportar backup">
          <div className="backup-section-head">
            <strong>Exportar progresso atual</strong>
            <button type="button" className="backup-btn-primary" onClick={() => void copyCode()}>
              {copied === 'ok' ? 'Código copiado!' : copied === 'manual' ? 'Selecione e copie (Ctrl+C)' : 'Copiar código'}
            </button>
          </div>
          <textarea
            ref={codeRef}
            className="backup-code"
            value={exportCode}
            readOnly
            rows={3}
            spellCheck={false}
            aria-label="Código do backup do progresso atual"
            onFocus={(e) => e.currentTarget.select()}
          />
          <p className="backup-hint">
            O código começa com <code>WORLDBLOOM1:</code>. Quem tiver o código tem o backup completo —
            guarde com cuidado. Ele inclui geradores, upgrades, relíquias, conquistas, missões e
            sementes.
          </p>
        </section>

        <section className="backup-section" aria-label="Importar backup">
          <div className="backup-section-head">
            <strong>Importar um backup</strong>
          </div>
          <textarea
            className="backup-code backup-input"
            value={importText}
            onChange={(e) => {
              setImportText(e.target.value);
              if (error) setError(null);
            }}
            rows={3}
            spellCheck={false}
            placeholder="Cole aqui o código do backup (WORLDBLOOM1:...) ou o JSON do save"
            aria-label="Código do backup para importar"
            aria-invalid={error ? true : undefined}
          />
          {error && (
            <p className="backup-error" role="alert">
              {error}
            </p>
          )}
          <div className="backup-actions">
            <span className="backup-warning">Isso substitui todo o progresso atual por este navegador.</span>
            <button type="button" className="backup-btn-primary" onClick={doImport}>
              Importar backup
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
