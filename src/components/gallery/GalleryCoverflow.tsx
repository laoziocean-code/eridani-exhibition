import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  Film,
  Headphones,
  Heart,
  Maximize2,
  Sparkles,
} from 'lucide-react';
import type { Exhibit } from '../../types/exhibition';
import { APPLE_SPRING } from '../../lib/motion';

export interface GalleryModeProps {
  items: Exhibit[];
  allFiltered: Exhibit[];
  isLocked: (ex: Exhibit) => boolean;
  onReveal: (id: string) => void;
  onSelect: (ex: Exhibit, list: Exhibit[]) => void;
  favoriteSet: Set<string>;
  onToggleFavorite?: (id: string) => void;
}

/**
 * 3D 唱片/画幅透视舞台（Apple Cover Flow 风格）：
 * 卡片在深空磨玻璃展台上形成空间纵深，支持鼠标滚轮、点击侧翼切换、键盘左右翻阅。
 */
export const GalleryCoverflow: React.FC<GalleryModeProps> = ({
  items,
  allFiltered,
  isLocked,
  onReveal,
  onSelect,
  favoriteSet,
  onToggleFavorite,
}) => {
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    setActiveIdx((prev) => (items.length === 0 ? 0 : Math.min(prev, items.length - 1)));
  }, [items.length]);

  const step = useCallback(
    (delta: number) => {
      if (items.length === 0) return;
      setActiveIdx((i) => (i + delta + items.length) % items.length);
    },
    [items.length]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft') step(-1);
      else if (e.key === 'ArrowRight') step(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step]);

  if (items.length === 0) return null;

  const active = items[activeIdx] || items[0];
  const activeLocked = isLocked(active);
  const activeFav = favoriteSet.has(active.id);

  // 仅渲染当前中心前后各 3 张卡片，保持 60fps 极低内存开销
  const visibleSlots: { item: Exhibit; idx: number; offset: number }[] = [];
  for (let off = -3; off <= 3; off++) {
    const idx = activeIdx + off;
    if (idx >= 0 && idx < items.length) {
      visibleSlots.push({ item: items[idx], idx, offset: off });
    }
  }

  return (
    <div className="museum-card relative overflow-hidden rounded-[30px] px-4 py-6 sm:px-8 sm:py-8">
      {/* 顶部展台状态栏 */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-[var(--wing-accent)]" />
          <span className="font-mono-code text-[11px] uppercase tracking-[0.2em] text-[var(--ink-muted)]">
            3D COVERFLOW STAGE · {String(activeIdx + 1).padStart(2, '0')} /{' '}
            {String(items.length).padStart(2, '0')}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label="上一件展品"
            className="liquid-glass flex h-9 w-9 items-center justify-center rounded-full text-[var(--ink-primary)] transition-transform hover:scale-105"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => step(1)}
            aria-label="下一件展品"
            className="liquid-glass flex h-9 w-9 items-center justify-center rounded-full text-[var(--ink-primary)] transition-transform hover:scale-105"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* 3D 透视展台 */}
      <div
        className="relative mx-auto flex h-[320px] w-full select-none items-center justify-center overflow-hidden sm:h-[400px]"
        style={{ perspective: '1250px' }}
        onWheel={(e) => {
          if (Math.abs(e.deltaX) > 18 || (e.shiftKey && Math.abs(e.deltaY) > 18)) {
            e.preventDefault();
            step((e.deltaX || e.deltaY) > 0 ? 1 : -1);
          }
        }}
      >
        {/* 舞台底部暖金光池倒影 */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-4 left-1/2 h-16 w-[62%] -translate-x-1/2 rounded-full blur-3xl"
          style={{ background: 'rgba(244, 190, 94, 0.16)' }}
        />

        {visibleSlots.map(({ item, idx, offset }) => {
          const abs = Math.abs(offset);
          const locked = isLocked(item);
          const isCenter = offset === 0;
          const xShift = offset * 170 + (offset > 0 ? 55 : offset < 0 ? -55 : 0);
          const rotateY = offset === 0 ? 0 : offset > 0 ? -42 : 42;
          const scale = isCenter ? 1 : Math.max(0.7, 0.86 - abs * 0.08);
          const zIndex = 20 - abs;
          const opacity = isCenter ? 1 : Math.max(0.32, 0.85 - abs * 0.2);

          return (
            <motion.div
              key={item.id}
              animate={{
                x: xShift,
                scale,
                rotateY,
                opacity,
                z: isCenter ? 40 : -abs * 90,
              }}
              transition={APPLE_SPRING}
              style={{
                zIndex,
                transformStyle: 'preserve-3d',
              }}
              onClick={() => {
                if (!isCenter) {
                  setActiveIdx(idx);
                } else if (locked) {
                  onReveal(item.id);
                } else {
                  onSelect(item, allFiltered);
                }
              }}
              className={`group absolute aspect-[16/10] w-[78%] max-w-[520px] cursor-pointer overflow-hidden rounded-[22px] border bg-[var(--bg-media)] shadow-2xl ${
                isCenter
                  ? 'border-[var(--hairline-strong)] shadow-[0_26px_64px_-16px_rgba(0,0,0,0.88),0_0_32px_-12px_rgba(244,190,94,0.34)]'
                  : 'border-[var(--hairline)]'
              }`}
            >
              <img
                src={item.thumb_url || item.url}
                alt={item.title}
                loading="lazy"
                decoding="async"
                className={`h-full w-full object-cover transition-transform duration-700 ${
                  isCenter ? 'group-hover:scale-[1.04]' : ''
                } ${locked ? 'spoiler-blur' : ''}`}
              />

              {/* 介质徽标 */}
              {(item.media_kind === 'video' ||
                item.media_kind === 'pdf' ||
                item.media_kind === 'audio') && (
                <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full border border-[var(--hairline)] bg-black/65 px-2.5 py-1 text-[10.5px] font-medium text-[var(--ink-primary)] backdrop-blur-md">
                  {item.media_kind === 'video' ? (
                    <>
                      <Film className="h-3 w-3 text-[var(--wing-accent)]" />
                      <span>原片影像</span>
                    </>
                  ) : item.media_kind === 'audio' ? (
                    <>
                      <Headphones className="h-3 w-3 text-[var(--wing-accent)]" />
                      <span>播客音频</span>
                    </>
                  ) : (
                    <>
                      <FileText className="h-3 w-3 text-[var(--wing-accent)]" />
                      <span>翻页画册</span>
                    </>
                  )}
                </span>
              )}

              {locked && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/45 p-4 text-center backdrop-blur-md">
                  <Eye className="h-5 w-5 text-[var(--ink-primary)]" />
                  <span className="font-mono-code mt-1.5 text-[11px] font-medium text-white">
                    {item.spoiler_level} · 点击居中揭示
                  </span>
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* 底部当前聚焦藏品展签与滑轨 */}
      <div className="mt-4 flex flex-col gap-4 border-t border-[var(--hairline)] pt-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--ink-muted)]">
            <span className="font-mono-code text-[var(--wing-accent)]">{active.room_title}</span>
            {active.resolution && <span className="font-mono-code">· {active.resolution}</span>}
            {active.author && <span className="truncate">· {active.author}</span>}
          </div>
          <h4 className="font-editorial mt-1 truncate text-[22px] font-semibold text-[var(--ink-primary)]">
            {activeLocked ? `已加密藏品 · 需解锁 ${active.spoiler_level}` : active.title}
          </h4>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {onToggleFavorite && (
            <button
              type="button"
              onClick={() => onToggleFavorite(active.id)}
              title={activeFav ? '移出收藏夹' : '收入观展收藏夹'}
              className={`liquid-glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[12px] font-medium transition-colors ${
                activeFav ? 'text-[var(--wing-accent)]' : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${activeFav ? 'fill-[var(--wing-accent)] text-[var(--wing-accent)]' : ''}`} />
              <span>{activeFav ? '已收藏' : '收藏'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (activeLocked) onReveal(active.id);
              else onSelect(active, allFiltered);
            }}
            className="btn-gold inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[12px] font-semibold"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            <span>{activeLocked ? '单件揭示' : '进入高清灯箱'}</span>
          </button>
        </div>
      </div>

      {/* 底部快速定位进度条 */}
      {items.length > 1 && (
        <div className="mt-4 flex items-center gap-3">
          <input
            type="range"
            min={0}
            max={items.length - 1}
            value={activeIdx}
            onChange={(e) => setActiveIdx(Number(e.target.value))}
            aria-label="拖动浏览 3D 展台藏品"
            className="h-1 flex-1 cursor-pointer accent-[var(--wing-accent)]"
          />
          <span className="font-mono-code text-[10.5px] text-[var(--ink-muted)]">
            ← / → 键翻阅
          </span>
        </div>
      )}
    </div>
  );
};
