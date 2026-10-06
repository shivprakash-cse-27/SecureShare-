import React from 'react';

export const ProgressBar = ({ progress = 0, statusText = 'Uploading...' }) => {
  const clampedProgress = Math.min(Math.max(progress, 0), 100);

  return (
    <div className="w-full space-y-2">
      <div className="flex justify-between items-center text-xs font-semibold text-[var(--text-primary)]">
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-2 h-2 rounded-full bg-[var(--accent-cta)] animate-pulse" />
          {statusText}
        </span>
        <span className="font-mono text-[var(--text-primary)]">{clampedProgress}%</span>
      </div>

      <div className="w-full h-2.5 bg-[var(--bg-primary)] rounded-full overflow-hidden p-0.5 border border-[var(--border-subtle)]">
        <div
          className="h-full rounded-full transition-all duration-300 ease-out shadow-sm"
          style={{
            width: `${clampedProgress}%`,
            background: 'var(--cta-btn-bg)'
          }}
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
