import React from 'react';
import { X } from 'lucide-react';
import { ToastMessage } from '../hooks/useValVault';

interface ToastBannerProps {
  toasts: ToastMessage[];
  onDismiss: (id: number) => void;
}

export const ToastBanner: React.FC<ToastBannerProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((t) => {
        const dotColor = {
          success: 'bg-emerald-400',
          error: 'bg-rose-400',
          warning: 'bg-amber-400',
          info: 'bg-sky-400',
        }[t.type];

        return (
          <div
            key={t.id}
            className="pointer-events-auto surface-elevated rounded-lg px-3.5 py-2.5 flex items-start gap-2.5"
          >
            <span className={`w-2 h-2 rounded-full shrink-0 mt-1.5 ${dotColor}`} />
            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold text-main">{t.title}</div>
              {t.detail && (
                <div className="text-[11px] text-muted mt-0.5 leading-snug">{t.detail}</div>
              )}
            </div>
            <button
              onClick={() => onDismiss(t.id)}
              className="text-dim hover:text-main transition-colors p-0.5"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
