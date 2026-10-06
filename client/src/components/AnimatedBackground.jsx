import React, { useMemo } from 'react';
import { useBrandTheme } from '../context/ThemeContext';

export const AnimatedBackground = () => {
  const { theme } = useBrandTheme();
  const isCrimson = theme === 'crimson';

  // Floating particles around the canvas
  const particles = useMemo(() => {
    return [
      { id: 1, left: '8%', top: '22%', size: 4, delay: '0s', duration: '6s' },
      { id: 2, left: '14%', top: '35%', size: 6, delay: '1.2s', duration: '7.5s' },
      { id: 3, left: '6%', top: '55%', size: 5, delay: '2.5s', duration: '5.8s' },
      { id: 4, left: '18%', top: '68%', size: 3, delay: '0.8s', duration: '8s' },
      { id: 5, left: '10%', top: '80%', size: 5, delay: '3.1s', duration: '6.2s' },

      { id: 6, left: '86%', top: '18%', size: 5, delay: '0.4s', duration: '6.8s' },
      { id: 7, left: '92%', top: '32%', size: 6, delay: '1.8s', duration: '7.2s' },
      { id: 8, left: '82%', top: '48%', size: 4, delay: '2.9s', duration: '5.5s' },
      { id: 9, left: '89%', top: '65%', size: 5, delay: '1.1s', duration: '6.5s' },
      { id: 10, left: '84%', top: '82%', size: 3, delay: '2.2s', duration: '7.8s' },

      // Around Hero center
      { id: 11, left: '26%', top: '28%', size: 3.5, delay: '1.5s', duration: '6s' },
      { id: 12, left: '74%', top: '26%', size: 4, delay: '2.7s', duration: '6.5s' },
      { id: 13, left: '22%', top: '15%', size: 5, delay: '3.5s', duration: '8.2s' },
      { id: 14, left: '78%', top: '14%', size: 4.5, delay: '0.2s', duration: '7s' },
      { id: 15, left: '48%', top: '8%', size: 3, delay: '1.9s', duration: '9s' },
    ];
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden z-0 select-none bg-[#000000]"
    >
      {/* 1. Ambient Spotlights & Atmosphere Halos */}
      <div
        className="absolute -top-24 left-1/2 -translate-x-1/2 w-[800px] h-[450px] rounded-full blur-[140px] opacity-40 transition-all duration-700 pointer-events-none"
        style={{
          background: isCrimson
            ? 'radial-gradient(circle, #BC0202 0%, #830000 45%, transparent 75%)'
            : 'radial-gradient(circle, #834D18 0%, #412D15 50%, transparent 75%)'
        }}
      />

      <div
        className="absolute top-1/4 -left-32 w-[550px] h-[650px] rounded-full blur-[130px] opacity-50 transition-all duration-700 pointer-events-none"
        style={{
          background: isCrimson
            ? 'radial-gradient(circle, #FF0000 0%, #830000 50%, transparent 75%)'
            : 'radial-gradient(circle, #D5A04A 0%, #5A3D1C 50%, transparent 75%)'
        }}
      />

      <div
        className="absolute top-1/3 -right-32 w-[550px] h-[650px] rounded-full blur-[130px] opacity-50 transition-all duration-700 pointer-events-none"
        style={{
          background: isCrimson
            ? 'radial-gradient(circle, #BC0202 0%, #830000 50%, transparent 75%)'
            : 'radial-gradient(circle, #D5A04A 0%, #412D15 50%, transparent 75%)'
        }}
      />

      {/* 2. Left Flowing Curved Energy Ribbons (SVG) */}
      <div className="absolute inset-y-0 left-0 w-full md:w-[55vw] h-full pointer-events-none animate-wave-sway-left">
        <svg
          viewBox="0 0 700 1000"
          preserveAspectRatio="none"
          className="w-full h-full opacity-90 transition-opacity duration-500"
        >
          <defs>
            <linearGradient id="left-wave-grad-1" x1="0%" y1="100%" x2="70%" y2="0%">
              <stop offset="0%" stopColor={isCrimson ? '#830000' : '#412D15'} stopOpacity="0.1" />
              <stop offset="40%" stopColor={isCrimson ? '#BC0202' : '#834D18'} stopOpacity="0.8" />
              <stop offset="70%" stopColor={isCrimson ? '#FF0000' : '#D5A04A'} stopOpacity="0.95" />
              <stop offset="100%" stopColor={isCrimson ? '#FF2222' : '#E1DCC9'} stopOpacity="0.2" />
            </linearGradient>

            <linearGradient id="left-wave-grad-2" x1="10%" y1="100%" x2="90%" y2="10%">
              <stop offset="0%" stopColor={isCrimson ? '#BC0202' : '#5A3D1C'} stopOpacity="0.2" />
              <stop offset="50%" stopColor={isCrimson ? '#FF0000' : '#E1DCC9'} stopOpacity="0.9" />
              <stop offset="100%" stopColor={isCrimson ? '#830000' : '#412D15'} stopOpacity="0.1" />
            </linearGradient>

            <filter id="left-blur-glow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="22" result="blur1" />
              <feGaussianBlur stdDeviation="8" result="blur2" />
              <feMerge>
                <feMergeNode in="blur1" />
                <feMergeNode in="blur2" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            <filter id="wide-ambient-blur" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="45" />
            </filter>
          </defs>

          {/* Wide diffused ambient flow */}
          <path
            d="M-50,900 C150,750 320,520 180,260 C90,100 20,-20 -50,-50"
            fill="none"
            stroke="url(#left-wave-grad-1)"
            strokeWidth="90"
            filter="url(#wide-ambient-blur)"
            opacity="0.6"
          />

          {/* Primary sweeping silk wave */}
          <path
            d="M-40,880 C180,720 330,480 190,240 C110,110 30,-10 -30,-40"
            fill="none"
            stroke="url(#left-wave-grad-1)"
            strokeWidth="28"
            filter="url(#left-blur-glow)"
            opacity="0.85"
          />

          {/* Secondary intersecting ribbon */}
          <path
            d="M-30,950 C120,780 260,560 140,320 C60,180 -10,60 -50,0"
            fill="none"
            stroke="url(#left-wave-grad-2)"
            strokeWidth="16"
            filter="url(#left-blur-glow)"
            opacity="0.75"
          />

          {/* Razor sharp intense filament streak */}
          <path
            d="M-35,885 C185,725 332,478 192,238 C112,108 32,-8 -28,-38"
            fill="none"
            stroke={isCrimson ? '#FFFFFF' : '#FFFDF7'}
            strokeWidth="2.5"
            opacity="0.65"
          />
        </svg>
      </div>

      {/* 3. Right Flowing Curved Energy Ribbons (SVG) */}
      <div className="absolute inset-y-0 right-0 w-full md:w-[55vw] h-full pointer-events-none animate-wave-sway-right">
        <svg
          viewBox="0 0 700 1000"
          preserveAspectRatio="none"
          className="w-full h-full opacity-90 transition-opacity duration-500"
        >
          <defs>
            <linearGradient id="right-wave-grad-1" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={isCrimson ? '#830000' : '#412D15'} stopOpacity="0.2" />
              <stop offset="35%" stopColor={isCrimson ? '#BC0202' : '#834D18'} stopOpacity="0.8" />
              <stop offset="65%" stopColor={isCrimson ? '#FF0000' : '#D5A04A'} stopOpacity="0.95" />
              <stop offset="100%" stopColor={isCrimson ? '#FF2222' : '#E1DCC9'} stopOpacity="0.1" />
            </linearGradient>

            <linearGradient id="right-wave-grad-2" x1="90%" y1="10%" x2="10%" y2="90%">
              <stop offset="0%" stopColor={isCrimson ? '#BC0202' : '#5A3D1C'} stopOpacity="0.2" />
              <stop offset="50%" stopColor={isCrimson ? '#FF0000' : '#E1DCC9'} stopOpacity="0.85" />
              <stop offset="100%" stopColor={isCrimson ? '#830000' : '#412D15'} stopOpacity="0.1" />
            </linearGradient>

            <filter id="right-blur-glow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="22" result="blur1" />
              <feGaussianBlur stdDeviation="8" result="blur2" />
              <feMerge>
                <feMergeNode in="blur1" />
                <feMergeNode in="blur2" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Wide diffused ambient flow */}
          <path
            d="M750,-50 C520,180 360,440 500,720 C590,880 660,980 750,1050"
            fill="none"
            stroke="url(#right-wave-grad-1)"
            strokeWidth="90"
            filter="url(#wide-ambient-blur)"
            opacity="0.6"
          />

          {/* Primary sweeping silk wave */}
          <path
            d="M740,-40 C510,190 350,450 490,730 C580,890 650,990 740,1040"
            fill="none"
            stroke="url(#right-wave-grad-1)"
            strokeWidth="28"
            filter="url(#right-blur-glow)"
            opacity="0.85"
          />

          {/* Secondary intersecting ribbon */}
          <path
            d="M730,10 C550,240 410,490 530,760 C610,910 680,1010 750,1060"
            fill="none"
            stroke="url(#right-wave-grad-2)"
            strokeWidth="16"
            filter="url(#right-blur-glow)"
            opacity="0.75"
          />

          {/* Razor sharp intense filament streak */}
          <path
            d="M745,-38 C515,192 355,452 495,732 C585,892 655,992 745,1042"
            fill="none"
            stroke={isCrimson ? '#FFFFFF' : '#FFFDF7'}
            strokeWidth="2.5"
            opacity="0.65"
          />
        </svg>
      </div>

      {/* 4. Floating Luminous Embers & Particles */}
      <div className="absolute inset-0 pointer-events-none">
        {particles.map((p) => {
          const particleColor = isCrimson ? '#FF2222' : '#E1DCC9';
          const glowColor = isCrimson ? 'rgba(255, 0, 0, 0.85)' : 'rgba(225, 220, 201, 0.85)';

          return (
            <div
              key={p.id}
              className="absolute rounded-full animate-ember-float"
              style={{
                left: p.left,
                top: p.top,
                width: `${p.size}px`,
                height: `${p.size}px`,
                backgroundColor: particleColor,
                boxShadow: `0 0 ${p.size * 3}px ${p.size}px ${glowColor}`,
                animationDelay: p.delay,
                animationDuration: p.duration
              }}
            />
          );
        })}
      </div>

      {/* 5. Subtle Top Edge Luminous Horizon Line */}
      <div
        className="absolute top-0 inset-x-0 h-[1px] opacity-70 transition-colors duration-300"
        style={{
          background: isCrimson
            ? 'linear-gradient(90deg, transparent 0%, rgba(255,0,0,0.5) 50%, transparent 100%)'
            : 'linear-gradient(90deg, transparent 0%, rgba(225,220,201,0.5) 50%, transparent 100%)'
        }}
      />
    </div>
  );
};

export default AnimatedBackground;
