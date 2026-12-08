import { useEffect } from 'react';
import { X } from 'lucide-react';

interface ConfirmResetModalProps {
  open: boolean;
  occupiedCount: number;
  saving?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmResetModal({
  open,
  occupiedCount,
  saving = false,
  onCancel,
  onConfirm,
}: ConfirmResetModalProps) {
  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !saving) onCancel();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onCancel, saving]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-modal-title"
    >
      <div
        className="absolute inset-0 bg-[#050807]/75 backdrop-blur-xs"
        onClick={() => {
          if (!saving) onCancel();
        }}
      />

      <div className="relative gala-panel-relief rounded-2xl w-full max-w-sm p-6 text-[#F2FBF6]">
        <div className="flex items-start justify-between gap-4">
          <h2
            id="reset-modal-title"
            className="font-display text-2xl font-bold gala-text-relief"
          >
            Limpiar todas las mesas
          </h2>
          <button
            type="button"
            disabled={saving}
            onClick={onCancel}
            aria-label="Cerrar confirmación"
            className="gala-btn-3d p-1.5 text-[#B4CBC0] hover:text-[#4BF4FF] bg-[#16201B] border border-[#4DFFA6]/25 disabled:opacity-40 rounded-lg"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-3 text-sm text-[#CBE2D6] leading-relaxed">
          Se liberarán las{' '}
          <strong className="font-mono tabular-nums gala-text-phosphor-gold">
            {occupiedCount}
          </strong>{' '}
          {occupiedCount === 1 ? 'mesa asignada' : 'mesas asignadas'}. Podrás
          deshacer esta acción inmediatamente desde la notificación inferior.
        </p>

        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={onCancel}
            className="gala-btn-3d px-4 py-2 text-xs font-semibold text-[#D4E8DD] hover:text-white bg-[#18221D] border border-[#4DFFA6]/25 disabled:opacity-40 rounded-lg whitespace-nowrap"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={onConfirm}
            className="gala-btn-3d px-4 py-2 text-xs font-bold text-white bg-gradient-to-b from-[#FF3B6B] to-[#C81D4E] border border-[#FF85A6]/80 shadow-[inset_0_1px_0_rgba(255,205,218,0.45),0_3px_0_#5C0921,0_0_18px_-4px_rgba(255,59,107,0.6)] disabled:opacity-50 rounded-lg whitespace-nowrap"
          >
            {saving ? 'Liberando...' : 'Liberar todo'}
          </button>
        </div>
      </div>
    </div>
  );
}
