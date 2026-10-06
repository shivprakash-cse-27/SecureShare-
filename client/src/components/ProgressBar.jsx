import React from 'react';

export const ProgressBar = ({ progress = 0, statusText = 'Uploading...' }) => {
  const clampedProgress = Math.min(Math.max(progress, 0), 100);

  return (
    <div className="w-full space-y-2">
      <div className="flex justify-between items-center text-xs font-semibold text-[#E1DCC9]">
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-2 h-2 rounded-full bg-[#E1DCC9] animate-pulse" />
          {statusText}
        </span>
        <span className="font-mono text-[#E1DCC9]">{clampedProgress}%</span>
      </div>

      <div className="w-full h-2.5 bg-[#000000] rounded-full overflow-hidden p-0.5 border border-[#412D15]">
        <div
          className="h-full bg-gradient-to-r from-[#412D15] via-[#C9BF9E] to-[#E1DCC9] rounded-full transition-all duration-300 ease-out shadow-sm"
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
