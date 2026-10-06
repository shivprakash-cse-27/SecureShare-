import React, { useEffect } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export const Toast = ({ message, type = 'info', onClose, duration = 4000 }) => {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => {
      if (onClose) onClose();
    }, duration);
    return () => clearTimeout(timer);
  }, [message, duration, onClose]);

  if (!message) return null;

  const typeConfig = {
    success: {
      icon: CheckCircle2,
      border: 'border-[var(--border-subtle)]',
      iconColor: 'text-[var(--success-color)]',
    },
    error: {
      icon: AlertCircle,
      border: 'border-[var(--error-color)]',
      iconColor: 'text-[var(--error-color)]',
    },
    info: {
      icon: Info,
      border: 'border-[var(--border-subtle)]',
      iconColor: 'text-[var(--accent-cta)]',
    }
  }[type] || {
    icon: Info,
    border: 'border-[var(--border-subtle)]',
    iconColor: 'text-[var(--accent-cta)]',
  };

  const IconComponent = typeConfig.icon;

  return (
    <div className="fixed bottom-6 right-6 z-50 max-w-md w-full animate-in fade-in slide-in-from-bottom-5 duration-200 pointer-events-auto px-4 sm:px-0">
      <div className={`flex items-start gap-3 p-4 rounded-2xl border bg-[var(--surface-dark)] text-[var(--text-primary)] shadow-xl ${typeConfig.border}`}>
        <IconComponent className={`w-5 h-5 mt-0.5 shrink-0 ${typeConfig.iconColor}`} />
        <div className="flex-1 text-xs sm:text-sm font-medium leading-snug">{message}</div>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1 -mr-1 -mt-1 rounded-lg text-[var(--text-muted)] hover:text-white hover:bg-[var(--surface-secondary)] transition-colors cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};

export default Toast;
