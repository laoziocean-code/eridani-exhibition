import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  Film,
  Headphones,
  Heart,
  Maximize2,
  Pause,
  Play,
} from 'lucide-react';
import type { GalleryModeProps } from './GalleryCoverflow';
import { APPLE_EASE } from '../../lib/motion';

/**
 * 35mm 暗房胶片光桌模式（Filmstrip Light Table）：
 * 上方为暗房高色准大画幅检视台，下方为带暖金齿孔的胶片底片轨，支持幻灯片自动过片。
 */
export const GalleryFilmstrip: React.FC<GalleryModeProps> = ({
  items,
  allFiltered,
  isLocked,
  onReveal,
  onSelect,
  favoriteSet,
  onToggleFavorite,
}) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const stripRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setActiveIdx((prev) => (items.length === 0 ? 0 : Math.min(prev, items.length - 1)));
  }, [items.length]);

  useEffect(() => {
    if (!autoPlay || items.length <= 1) return;
    const id = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % items.length);
    }, 3600);
    return () => window.clearInterval(id);
  }, [autoPlay, items.length]);

  // 选中帧自动居中滚动到胶片轨可见区
  useEffect(() => {
    const el = stripRef.current?.querySelector<HTMLElement>(`[data-film-idx="${activeIdx}"]`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  }, [activeIdx]);

  if (items.length === 0) return null;

  const active = items[activeIdx] || items[0];
  const locked = isLocked(active);
  const fav = favoriteSet.has(active.id);

  const step = (delta: number) => {
    setActiveIdx((prev) => (prev + delta + items.length) % items.length);
  };

  return (
    <div className="museum-card overflow-hidden rounded-[30px]">
      {/* 上方暗房大画幅检视台 */}
      <div className="grid grid-cols-1 gap-0 lg:grid-cols-12">
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#07070a] lg:col-span-8 lg:aspect-[16/9]">
          <AnimatePresence mode="wait">
            <motion.div
              key={active.id}
              initial={{ opacity: 0, scale: 1.02 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.32, ease: APPLE_EASE }}
              onClick={() => {
                if (locked) onReveal(active.id);
                else onSelect(active, allFiltered);
              }}
              className="group relative flex h-full w-full cursor-pointer items-center justify-center"
            >
              <img
                src={active.thumb_url || active.url}
                alt={active.title}
                className={`max-h-full max-w-full object-contain transition-transform duration-700 group-hover:scale-[1.02] ${
                  locked ? 'spoiler-blur' : ''
                }`}
              />
              {locked && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/45 backdrop-blur-md">
                  <Eye className="h-6 w-6 text-[var(--ink-primary)]" />
                  <span className="font-mono-code mt-2 text-[12px] text-white">
                    {active.spoiler_level} · 点击揭示当前底片
                  </span>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* 帧号胶片角标 */}
          <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-2">
            <span className="liquid-glass font-mono-code rounded-full px-3 py-1 text-[10.5px] font-semibold text-[var(--ink-primary)]">
              FRAME {String(activeIdx + 1).padStart(3, '0')} / {String(items.length).padStart(3, '0')}
            </span>
            {(active.media_kind === 'video' ||
              active.media_kind === 'pdf' ||
              active.media_kind === 'audio') && (
              <span className="liquid-glass inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] text-white">
                {active.media_kind === 'video' ? (
                  <Film className="h-3 w-3 text-[var(--wing-accent)]" />
                ) : active.media_kind === 'audio' ? (
                  <Headphones className="h-3 w-3 text-[var(--wing-accent)]" />
                ) : (
                  <FileText className="h-3 w-3 text-[var(--wing-accent)]" />
                )}
                <span>{active.media_kind.toUpperCase()}</span>
              </span>
            )}
          </div>

          {/* 左右切帧悬浮钮 */}
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label="上一帧"
            className="liquid-glass absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-white transition-transform hover:scale-105"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => step(1)}
            aria-label="下一帧"
            className="liquid-glass absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-white transition-transform hover:scale-105"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* 右侧暗房检视台档案铭牌 */}
        <div className="flex flex-col justify-between border-t border-[var(--hairline)] p-5 sm:p-6 lg:col-span-4 lg:border-l lg:border-t-0">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-mono-code text-[10.5px] uppercase tracking-[0.2em] text-[var(--wing-accent)]">
                DARKROOM CONTACT SHEET
              </span>
              <span className="font-mono-code rounded-full border border-[var(--hairline)] px-2 py-0.5 text-[10px] text-[var(--ink-muted)]">
                {active.spoiler_level}
              </span>
            </div>

            <div>
              <h3 className="font-editorial text-[24px] font-semibold leading-snug text-[var(--ink-primary)]">
                {locked ? '已加密档案帧' : active.title}
              </h3>
              <p className="mt-1 text-[12.5px] text-[var(--ink-secondary)]">
                {active.room_title}
              </p>
            </div>

            <dl className="grid grid-cols-2 gap-2.5 pt-2 text-[11.5px]">
              <div className="rounded-xl border border-[var(--hairline)] bg-[var(--bg-subtle)] px-3 py-2">
                <dt className="font-mono-code text-[9.5px] uppercase text-[var(--ink-muted)]">
                  RESOLUTION
                </dt>
                <dd className="font-mono-code mt-0.5 truncate text-[var(--ink-primary)]">
                  {active.resolution || active.format || 'ARCHIVAL'}
                </dd>
              </div>
              <div className="rounded-xl border border-[var(--hairline)] bg-[var(--bg-subtle)] px-3 py-2">
                <dt className="font-mono-code text-[9.5px] uppercase text-[var(--ink-muted)]">
                  FILE SIZE
                </dt>
                <dd className="font-mono-code mt-0.5 truncate text-[var(--ink-primary)]">
                  {active.size_str || 'Original'}
                </dd>
              </div>
              {active.author && (
                <div className="col-span-2 rounded-xl border border-[var(--hairline)] bg-[var(--bg-subtle)] px-3 py-2">
                  <dt className="font-mono-code text-[9.5px] uppercase text-[var(--ink-muted)]">
                    CREDIT / AUTHOR
                  </dt>
                  <dd className="mt-0.5 truncate text-[var(--ink-primary)]">{active.author}</dd>
                </div>
              )}
            </dl>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2 pt-4 border-t border-[var(--hairline)]">
            <button
              type="button"
              onClick={() => {
                if (locked) onReveal(active.id);
                else onSelect(active, allFiltered);
              }}
              className="btn-gold inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-4 py-2 text-[12px] font-semibold"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span>{locked ? '单件揭示' : '高清原件灯箱'}</span>
            </button>

            <button
              type="button"
              onClick={() => setAutoPlay((v) => !v)}
              className={`liquid-glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[12px] font-medium ${
                autoPlay ? 'text-[var(--wing-accent)]' : 'text-[var(--ink-secondary)]'
              }`}
            >
              {autoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{autoPlay ? '过片中' : '自动过片'}</span>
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
                    fav ? 'fill-[var(--wing-accent)] text-[var(--wing-accent)]' : 'text-[var(--ink-secondary)]'
                  }`}
                />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 下方 35mm 暖金齿孔胶片轨 */}
      <div className="border-t border-[var(--hairline)] bg-[#0b0a0e]/90">
        <div className="film-sprockets h-2.5 w-full opacity-80" />
        <div
          ref={stripRef}
          className="flex items-center gap-2.5 overflow-x-auto px-4 py-3"
          style={{ scrollbarWidth: 'thin' }}
        >
          {items.map((item, idx) => {
            const selected = idx === activeIdx;
            const itemLocked = isLocked(item);
            return (
              <button
                key={item.id}
                type="button"
                data-film-idx={idx}
                onClick={() => setActiveIdx(idx)}
                className={`group relative h-[76px] w-[122px] shrink-0 overflow-hidden rounded-lg border-2 transition-all ${
                  selected
                    ? 'scale-[1.04] border-[var(--wing-accent)] shadow-[0_0_20px_-4px_rgba(244,190,94,0.6)]'
                    : 'border-transparent opacity-60 hover:opacity-95'
                }`}
              >
                <img
                  src={item.thumb_url || item.url}
                  alt={item.title}
                  loading="lazy"
                  decoding="async"
                  className={`h-full w-full object-cover ${itemLocked ? 'spoiler-blur' : ''}`}
                />
                <span className="font-mono-code absolute bottom-1 right-1 rounded bg-black/70 px-1 py-[1px] text-[9px] text-[var(--ink-secondary)]">
                  {String(idx + 1).padStart(2, '0')}
                </span>
              </button>
            );
          })}
        </div>
        <div className="film-sprockets h-2.5 w-full opacity-80" />
      </div>
    </div>
  );
};
