import { RotateCcw, X } from 'lucide-react';
import { ToastMessage } from '../hooks/useSeatingStore';

interface ToastBannerProps {
  toast: ToastMessage | null;
  onUndo: () => void;
  onDismiss: () => void;
}

export function ToastBanner({ toast, onUndo, onDismiss }: ToastBannerProps) {
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-[70] max-w-sm gala-panel-relief text-[#F2FBF6] rounded-xl px-4 py-3 flex items-center gap-3 no-print"
    >
      <span className="text-xs sm:text-sm font-semibold leading-snug gala-text-phosphor-green">
        {toast.text}
      </span>

      {toast.canUndo && (
        <button
          type="button"
          onClick={onUndo}
          className="gala-btn-gold-3d inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-md whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Deshacer</span>
        </button>
      )}

      <button
        type="button"
        onClick={onDismiss}
        aria-label="Cerrar notificación"
        className="p-1 text-[#B4CBC0] hover:text-[#4BF4FF] rounded transition-colors shrink-0"
      >
        <X className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
