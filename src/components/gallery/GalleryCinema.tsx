import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Eye,
  Heart,
  Maximize2,
  Pause,
  Play,
  Shuffle,
} from 'lucide-react';
import type { GalleryModeProps } from './GalleryCoverflow';
import { APPLE_EASE } from '../../lib/motion';

const INTERVALS = [4500, 7000, 10000];

/**
 * 影院自动巡展模式（Cinema Auto-Tour）：
 * 以 21:9 电影宽银幕 Ken Burns 缓慢推拉镜头自动漫游当前展厅藏品，
 * 搭配原声唱片试听，像观看一部星际主题画廊纪录片。
 */
export const GalleryCinema: React.FC<GalleryModeProps> = ({
  items,
  allFiltered,
  isLocked,
  onReveal,
  onSelect,
  favoriteSet,
  onToggleFavorite,
}) => {
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speedIdx, setSpeedIdx] = useState(1); // 默认 7s/帧
  const [progress, setProgress] = useState(0);

  const durationMs = INTERVALS[speedIdx];

  useEffect(() => {
    setIdx((prev) => (items.length === 0 ? 0 : Math.min(prev, items.length - 1)));
    setProgress(0);
  }, [items.length]);

  useEffect(() => {
    if (!playing || items.length <= 1) return;
    let start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      if (document.hidden) {
        start = now;
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      const elapsed = now - start;
      if (elapsed >= durationMs) {
        start = now;
        setProgress(0);
        setIdx((prev) => (prev + 1) % items.length);
      } else {
        setProgress((elapsed / durationMs) * 100);
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [playing, durationMs, items.length, idx]);

  if (items.length === 0) return null;

  const active = items[idx] || items[0];
  const locked = isLocked(active);
  const fav = favoriteSet.has(active.id);

  const jump = (delta: number) => {
    setProgress(0);
    setIdx((prev) => (prev + delta + items.length) % items.length);
  };

  const shuffleOne = () => {
    if (items.length <= 1) return;
    setProgress(0);
    let next = idx;
    while (next === idx) {
      next = Math.floor(Math.random() * items.length);
    }
    setIdx(next);
  };

  return (
    <div className="museum-card relative overflow-hidden rounded-[32px]">
      <div className="relative aspect-[16/10] max-h-[620px] min-h-[380px] w-full overflow-hidden bg-[#060609] sm:aspect-[21/10]">
        <AnimatePresence mode="sync">
          <motion.img
            key={active.id}
            src={active.thumb_url || active.url}
            alt={active.title}
            initial={{ opacity: 0, scale: 1.07 }}
            animate={{ opacity: 1, scale: playing ? 1.0 : 1.03 }}
            exit={{ opacity: 0 }}
            transition={{
              opacity: { duration: 0.9, ease: APPLE_EASE },
              scale: { duration: durationMs / 1000, ease: 'linear' },
            }}
            onClick={() => {
              if (locked) onReveal(active.id);
              else onSelect(active, allFiltered);
            }}
            className={`absolute inset-0 h-full w-full cursor-pointer object-cover ${
              locked ? 'spoiler-blur' : ''
            }`}
          />
        </AnimatePresence>

        {/* 柔和宽银幕上下深空影院渐变护幕 */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(8,8,12,0.52) 0%, rgba(8,8,12,0.06) 28%, rgba(8,8,12,0.12) 58%, rgba(8,8,12,0.88) 100%)',
          }}
        />

        {/* 剧透锁定提示 */}
        {locked && (
          <button
            type="button"
            onClick={() => onReveal(active.id)}
            className="absolute inset-0 flex flex-col items-center justify-center bg-black/35 backdrop-blur-md"
          >
            <Eye className="h-7 w-7 text-[var(--ink-primary)]" />
            <span className="font-mono-code mt-2 rounded-full border border-[var(--hairline-strong)] bg-black/60 px-4 py-1.5 text-[12px] text-white">
              {active.spoiler_level} 进阶档案 · 点击单件揭示
            </span>
          </button>
        )}

        {/* 顶部巡展状态栏 */}
        <div className="absolute inset-x-5 top-5 flex items-center justify-between gap-3 sm:inset-x-7">
          <div className="liquid-glass inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[11px] font-medium text-[var(--ink-primary)]">
            <Clapperboard className="h-3.5 w-3.5 text-[var(--wing-accent)]" />
            <span className="font-mono-code tracking-wider">
              CINEMA TOUR · {String(idx + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSpeedIdx((s) => (s + 1) % INTERVALS.length)}
              title="切换自动巡展节奏"
              className="liquid-glass font-mono-code rounded-full px-3 py-1.5 text-[11px] text-[var(--ink-primary)]"
            >
              {(durationMs / 1000).toFixed(1)}s / 帧
            </button>
            <button
              type="button"
              onClick={shuffleOne}
              title="随机漫游下一件"
              className="liquid-glass flex h-8 w-8 items-center justify-center rounded-full text-[var(--ink-primary)]"
            >
              <Shuffle className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* 底部展签与控制栏 */}
        <div className="absolute inset-x-5 bottom-5 space-y-3 sm:inset-x-7 sm:bottom-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="min-w-0 max-w-2xl text-white">
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--ink-secondary)]">
                <span className="font-mono-code uppercase tracking-wider">{active.room_title}</span>
                {active.resolution && <span className="font-mono-code">· {active.resolution}</span>}
                {active.author && <span className="truncate">· {active.author}</span>}
              </div>
              <h3 className="font-editorial mt-1 line-clamp-1 text-[24px] font-semibold sm:text-[32px]">
                {locked ? '已加密深空影像' : active.title}
              </h3>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => jump(-1)}
                aria-label="上一件"
                className="liquid-glass flex h-9 w-9 items-center justify-center rounded-full text-white"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                aria-label={playing ? '暂停巡展' : '继续巡展'}
                className="btn-gold flex h-9 items-center gap-1.5 rounded-full px-4 text-[12px] font-semibold"
              >
                {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>{playing ? '巡展中' : '已暂停'}</span>
              </button>
              <button
                type="button"
                onClick={() => jump(1)}
                aria-label="下一件"
                className="liquid-glass flex h-9 w-9 items-center justify-center rounded-full text-white"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              {onToggleFavorite && (
                <button
                  type="button"
                  onClick={() => onToggleFavorite(active.id)}
                  aria-label="收藏"
                  className="liquid-glass flex h-9 w-9 items-center justify-center rounded-full"
                >
                  <Heart
                    className={`h-4 w-4 ${
                      fav ? 'fill-[var(--wing-accent)] text-[var(--wing-accent)]' : 'text-white/85'
                    }`}
                  />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (locked) onReveal(active.id);
                  else onSelect(active, allFiltered);
                }}
                aria-label="在高清灯箱查看"
                className="liquid-glass flex h-9 w-9 items-center justify-center rounded-full text-white"
              >
                <Maximize2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* 极细金色巡展进度条 */}
          <div className="h-[2.5px] w-full overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full transition-[width] duration-75"
              style={{
                width: `${playing ? progress : 100}%`,
                background: 'linear-gradient(90deg, #f4be5e, #fff2cc)',
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
