import React from 'react';
import { CheckCircle2, Info, X } from 'lucide-react';

export interface ToastData {
  id: number;
  message: string;
  tone?: 'success' | 'info';
}

interface ToastProps {
  toast: ToastData | null;
  onDismiss: () => void;
}

export const Toast: React.FC<ToastProps> = ({ toast, onDismiss }) => {
  if (!toast) return null;

  const isSuccess = toast.tone !== 'info';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-[100000] max-w-sm toast-enter"
    >
      <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-[#171C2B] text-white border border-white/10 shadow-[0_16px_36px_-10px_rgba(23,28,43,0.35)]">
        {isSuccess ? (
          <CheckCircle2 className="w-4 h-4 text-[#6FB38E] shrink-0" />
        ) : (
          <Info className="w-4 h-4 text-white/70 shrink-0" />
        )}
        <p className="text-xs sm:text-sm font-medium leading-snug">{toast.message}</p>
        <button
          type="button"
          onClick={onDismiss}
          className="ml-1 text-white/60 hover:text-white transition-colors cursor-pointer"
          aria-label="Close notification"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
