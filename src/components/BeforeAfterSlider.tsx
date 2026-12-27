import React, { useCallback, useRef, useState } from 'react';
import { MoveHorizontal } from 'lucide-react';
import type { ComparisonPair, SpoilerCode } from '../types/exhibition';
import { isSpoilerLocked } from '../lib/spoiler';

interface BeforeAfterSliderProps {
  pair: ComparisonPair;
  spoilerGate: SpoilerCode;
}

export const BeforeAfterSlider: React.FC<BeforeAfterSliderProps> = ({ pair, spoilerGate }) => {
  const [pos, setPos] = useState(50);
  const [revealed, setRevealed] = useState(false);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const locked = isSpoilerLocked(pair.spoiler_level, spoilerGate) && !revealed;

  const updateFromClientX = useCallback((clientX: number) => {
    const el = boxRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPos(Math.max(4, Math.min(96, pct)));
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (locked) return;
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || locked) return;
    updateFromClientX(e.clientX);
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
  };

  return (
    <div className="museum-card overflow-hidden rounded-[28px]">
      <div
        ref={boxRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className="relative aspect-[16/9] w-full cursor-ew-resize select-none overflow-hidden bg-[var(--bg-media)]"
      >
        {/* After 图（底层完整） */}
        <img
          src={pair.after.url}
          alt={pair.after.title}
          loading="lazy"
          draggable={false}
          className={`h-full w-full object-cover transition-all duration-500 ${
            locked ? 'spoiler-blur' : ''
          }`}
        />

        {/* Before 图（按滑块位置裁切） */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
        >
          <img
            src={pair.before.url}
            alt={pair.before.title}
            loading="lazy"
            draggable={false}
            className={`h-full w-full object-cover transition-all duration-500 ${
              locked ? 'spoiler-blur' : ''
            }`}
          />
        </div>

        {!locked ? (
          <>
            {/* 左右标签胶囊 */}
            <div className="liquid-glass pointer-events-none absolute left-4 top-4 rounded-full px-3 py-1 text-[11px] font-medium text-[var(--ink-primary)]">
              {pair.before_label}
            </div>
            <div className="liquid-glass pointer-events-none absolute right-4 top-4 rounded-full px-3 py-1 text-[11px] font-medium text-[var(--ink-primary)]">
              {pair.after_label}
            </div>

            {/* 液态玻璃分割线与拖拽手柄 */}
            <div
              className="pointer-events-none absolute inset-y-0 w-[1.5px] bg-white/85 shadow-[0_0_16px_rgba(0,0,0,0.3)]"
              style={{ left: `${pos}%` }}
            >
              <div className="liquid-glass absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-[var(--ink-primary)] shadow-lg">
                <MoveHorizontal className="h-4 w-4" />
              </div>
            </div>
          </>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/20 p-6 text-center backdrop-blur-md">
            <span className="font-mono-code rounded-full bg-white/85 px-3 py-1 text-[11px] font-medium text-neutral-900">
              剧透保护 · {pair.spoiler_level}
            </span>
            <p className="mt-2 text-sm text-white/95">该组前后对照包含进阶剧情画面</p>
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="mt-3 rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-neutral-900 shadow-sm transition-transform hover:scale-105"
            >
              单张揭示对照
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-1.5 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h4 className="font-editorial text-[20px] font-semibold text-[var(--ink-primary)]">
            {pair.title}
          </h4>
          <p className="mt-1 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
            {pair.note}
          </p>
        </div>
        <span className="font-mono-code shrink-0 text-[11px] text-[var(--ink-muted)]">
          DRAG TO COMPARE
        </span>
      </div>
    </div>
  );
};
