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
      border: 'border-[#830000]',
      iconColor: 'text-[#FF0000]',
    },
    error: {
      icon: AlertCircle,
      border: 'border-[#FF0000]',
      iconColor: 'text-[#FF0000]',
    },
    info: {
      icon: Info,
      border: 'border-[#412D15]',
      iconColor: 'text-[#BC0202]',
    }
  }[type] || {
    icon: Info,
    border: 'border-[#412D15]',
    iconColor: 'text-[#BC0202]',
  };

  const IconComponent = typeConfig.icon;

  return (
    <div className="fixed bottom-6 right-6 z-50 max-w-md w-full animate-in fade-in slide-in-from-bottom-5 duration-200 pointer-events-auto px-4 sm:px-0">
      <div className={`flex items-start gap-3 p-4 rounded-xl border bg-[#1F150C] text-[#E1DCC9] shadow-xl ${typeConfig.border}`}>
        <IconComponent className={`w-5 h-5 mt-0.5 shrink-0 ${typeConfig.iconColor}`} />
        <div className="flex-1 text-xs sm:text-sm font-medium leading-snug">{message}</div>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1 -mr-1 -mt-1 rounded-lg text-[#E1DCC9]/60 hover:text-white hover:bg-[#412D15] transition-colors cursor-pointer"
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
