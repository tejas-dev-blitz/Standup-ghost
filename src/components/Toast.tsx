import { Check, Undo2 } from 'lucide-react';

interface ToastProps {
  visible: boolean;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export default function Toast({ visible, message = 'Incantation copied', actionLabel, onAction }: ToastProps) {
  if (!visible) return null;
  return (
    <div
      className="pointer-events-none fixed left-1/2 z-50"
      style={{
        bottom: 'calc(env(safe-area-inset-bottom) + 20px)',
        transform: 'translateX(-50%)',
        maxWidth: 'calc(100vw - 32px)',
      }}
    >
      <div className="animate-toast-in inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-[#06100c]/90 px-4 py-2 text-sm font-medium text-emerald-50 shadow-lg shadow-emerald-900/40 backdrop-blur" style={{ boxShadow: '0 0 24px rgba(124,255,178,0.35)' }}>
        {actionLabel ? <Undo2 size={14} className="flex-shrink-0 text-rose-200" /> : <Check size={14} className="flex-shrink-0 text-emerald-300" />}
        <span>{message}</span>
        {actionLabel && onAction && (
          <button type="button" onClick={onAction} className="pointer-events-auto tap-target rounded-md px-1.5 py-0.5 font-semibold text-amber-200 underline underline-offset-2 transition hover:text-amber-100" aria-label="Undo blocker exorcism">
            {actionLabel}
          </button>
        )}
      </div>
    </div>
  );
}
