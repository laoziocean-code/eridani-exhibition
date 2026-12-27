import React, { useId } from 'react';
import { motion } from 'motion/react';

interface EridaniLogoProps {
  variant?: 'header' | 'hero' | 'seal';
  isPlaying?: boolean;
  className?: string;
}

/**
 * 《去波江座》典藏展馆双星天文仪徽标：
 * - 深空松林靛蓝底盘 + 银白八芒星核
 * - 暖橘轨道象征《星际拓荒》炉边星 22 分钟循环
 * - 冰青轨道象征《挽救计划》12 光年天仓五航线
 */
export const EridaniLogo: React.FC<EridaniLogoProps> = ({
  variant = 'header',
  isPlaying = false,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const cyanGradId = `eridani-cyan-${uid}`;
  const emberGradId = `eridani-ember-${uid}`;
  const rimGradId = `eridani-rim-${uid}`;
  const glowId = `eridani-glow-${uid}`;
  const coreBgId = `eridani-core-${uid}`;

  const sizeClass =
    variant === 'hero'
      ? 'h-14 w-14'
      : variant === 'seal'
        ? 'h-12 w-12'
        : 'h-9 w-9';

  return (
    <span className={`inline-flex items-center gap-3 select-none ${className}`}>
      <span
        className={`relative flex shrink-0 items-center justify-center rounded-full ${sizeClass}`}
        style={{
          background:
            'radial-gradient(circle at 30% 25%, rgba(110,181,204,0.22) 0%, rgba(15,27,42,0.94) 58%, rgba(8,15,26,0.98) 100%)',
          boxShadow:
            '0 0 0 1px rgba(182,210,234,0.28), 0 8px 22px -6px rgba(3,8,16,0.82), inset 0 1px 1px rgba(226,240,252,0.34)',
        }}
      >
        {isPlaying && (
          <motion.span
            aria-hidden="true"
            animate={{ scale: [1, 1.22, 1], opacity: [0.38, 0.08, 0.38] }}
            transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute inset-0 rounded-full"
            style={{
              boxShadow: '0 0 18px 2px rgba(110, 181, 204, 0.45)',
            }}
          />
        )}

        <svg
          viewBox="0 0 64 64"
          fill="none"
          className="h-[88%] w-[88%] overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={cyanGradId} x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#e8f5fb" />
              <stop offset="45%" stopColor="#7cc0d6" />
              <stop offset="100%" stopColor="#4c92ad" />
            </linearGradient>
            <linearGradient id={emberGradId} x1="58" y1="14" x2="6" y2="50" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#f5c6a0" stopOpacity="0.95" />
              <stop offset="52%" stopColor="#e28743" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#d96846" stopOpacity="0.45" />
            </linearGradient>
            <linearGradient id={rimGradId} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#dcebf7" stopOpacity="0.7" />
              <stop offset="50%" stopColor="#6eb5cc" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#cfe3f4" stopOpacity="0.55" />
            </linearGradient>
            <radialGradient id={coreBgId} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#9fd4e8" stopOpacity="0.34" />
              <stop offset="55%" stopColor="#4c88a8" stopOpacity="0.1" />
              <stop offset="100%" stopColor="#08101c" stopOpacity="0" />
            </radialGradient>
            <filter id={glowId} x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="1.4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <circle cx="32" cy="32" r="24" fill={`url(#${coreBgId})`} />

          <g className={isPlaying ? 'origin-center animate-[slow-spin_36s_linear_infinite]' : 'origin-center'}>
            <circle cx="32" cy="32" r="28.5" stroke={`url(#${rimGradId})`} strokeWidth="1.15" />
            <circle
              cx="32"
              cy="32"
              r="25"
              stroke={`url(#${cyanGradId})`}
              strokeWidth="0.6"
              strokeDasharray="1.8 4.4"
              opacity="0.65"
            />
            <line x1="32" y1="2.2" x2="32" y2="6.2" stroke="#dcebf7" strokeWidth="1.2" strokeLinecap="round" />
            <line x1="32" y1="57.8" x2="32" y2="61.8" stroke="#dcebf7" strokeWidth="1.2" strokeLinecap="round" />
            <line x1="2.2" y1="32" x2="6.2" y2="32" stroke="#7cc0d6" strokeWidth="1.1" strokeLinecap="round" opacity="0.75" />
            <line x1="57.8" y1="32" x2="61.8" y2="32" stroke="#7cc0d6" strokeWidth="1.1" strokeLinecap="round" opacity="0.75" />
          </g>

          {/* 暖橘轨道：炉边星 22 分钟循环 */}
          <ellipse
            cx="32"
            cy="32"
            rx="24.5"
            ry="9.4"
            transform="rotate(-26 32 32)"
            stroke={`url(#${emberGradId})`}
            strokeWidth="1.4"
          />

          {/* 冰青轨道：12 光年天仓五航线 */}
          <ellipse
            cx="32"
            cy="32"
            rx="22"
            ry="7.8"
            transform="rotate(32 32 32)"
            stroke={`url(#${cyanGradId})`}
            strokeWidth="1.1"
            strokeDasharray="24 6 8 6"
          />

          <circle cx="53.6" cy="21.5" r="2.2" fill="#f5c6a0" filter={`url(#${glowId})`} />
          <circle cx="13.2" cy="43.8" r="1.6" fill="#8ad0e6" opacity="0.95" />

          <g filter={`url(#${glowId})`}>
            <path
              d="M32 16.5 L34.2 29.8 L47.5 32 L34.2 34.2 L32 47.5 L29.8 34.2 L16.5 32 L29.8 29.8 Z"
              fill="#eef5fb"
            />
            <path
              d="M32 23.5 L33.2 30.8 L40.5 32 L33.2 33.2 L32 40.5 L30.8 33.2 L23.5 32 L30.8 30.8 Z"
              transform="rotate(45 32 32)"
              fill="#9fd4e8"
              opacity="0.75"
            />
            <circle cx="32" cy="32" r="4.2" fill="#0b1320" stroke="#dcebf7" strokeWidth="0.9" />
            <circle cx="32" cy="32" r="1.8" fill="#ffffff" />
          </g>
        </svg>
      </span>

      {variant !== 'seal' && (
        <span className="leading-tight text-left">
          <span className="flex items-center gap-1.5">
            <span
              className={`font-editorial block font-semibold tracking-[0.08em] text-[var(--ink-primary)] ${
                variant === 'hero' ? 'text-[22px]' : 'text-[15.5px]'
              }`}
            >
              去波江座
            </span>
            <span className="font-mono-code hidden rounded border border-[var(--hairline-strong)] bg-white/5 px-1.5 py-[1px] text-[8.5px] font-medium tracking-[0.14em] text-[var(--ink-secondary)] md:inline">
              40 ERIDANI
            </span>
          </span>
          <span
            className={`font-mono-code hidden tracking-[0.18em] text-[var(--ink-muted)] sm:block ${
              variant === 'hero' ? 'text-[10px]' : 'text-[9px]'
            }`}
          >
            MUSEUM OF RESONANCE
          </span>
        </span>
      )}
    </span>
  );
};
