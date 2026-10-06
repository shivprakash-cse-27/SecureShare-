import React from 'react';

export const ProgressBar = ({ progress = 0, statusText = 'Uploading...' }) => {
  const clampedProgress = Math.min(Math.max(progress, 0), 100);

  return (
    <div className="w-full space-y-2">
      <div className="flex justify-between items-center text-xs font-semibold text-slate-600 dark:text-slate-300">
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-2 h-2 rounded-full bg-brand-500 animate-pulse" />
          {statusText}
        </span>
        <span className="font-mono">{clampedProgress}%</span>
      </div>

      <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden p-0.5 border border-slate-200/60 dark:border-slate-700/60 shadow-inner">
        <div
          className="h-full bg-gradient-to-r from-brand-600 via-indigo-500 to-violet-500 rounded-full transition-all duration-300 ease-out shadow-sm"
          style={{ width: `${clampedProgress}%` }}
          role="progressbar"
          aria-valuenow={clampedProgress}
          aria-valuemin="0"
          aria-valuemax="100"
        />
      </div>
    </div>
  );
};

export default ProgressBar;
