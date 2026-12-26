import { Check, X } from 'lucide-react';

interface ToastProps {
  toast: { id: number; text: string; tone: 'success' | 'info' } | null;
  onClose: () => void;
}

export function Toast({ toast, onClose }: ToastProps) {
  if (!toast) return null;

  return (
    <div className={`toast toast-${toast.tone}`} role="status" aria-live="polite" key={toast.id}>
      <span className="toast-icon">{toast.tone === 'success' ? <Check size={13} /> : <span>i</span>}</span>
      <span className="toast-text">{toast.text}</span>
      <button type="button" className="toast-close" onClick={onClose} aria-label="Скрыть уведомление">
        <X size={12} />
      </button>
    </div>
  );
}
