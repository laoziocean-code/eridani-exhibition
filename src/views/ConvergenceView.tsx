import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { Heart, MessageSquarePlus, Play } from 'lucide-react';
import type { ConvergenceWing, Exhibit } from '../types/exhibition';
import { CARD_ITEM, STAGGER_GRID, VIEW_TRANSITION } from '../lib/motion';
import { useAudio } from '../lib/AudioContext';
import { VinylTurntable } from '../components/VinylTurntable';
import { PhysicalVaultStage } from '../components/PhysicalVaultStage';

interface ConvergenceViewProps {
  wing: ConvergenceWing;
  onSelectExhibit: (exhibit: Exhibit, list: Exhibit[]) => void;
  favoriteIds?: string[];
  onToggleFavorite?: (exhibitId: string) => void;
  onQuickDanmaku?: (presetText: string) => void;
}

const SPEC_LABELS: Record<string, string> = {
  duration: '母带时长',
  key: '统一调性',
  bpm: '恒定速度',
  lufs: '集成响度',
  true_peak: '真实峰值',
  overlap: '双曲共生占比',
  stems: '分轨架构',
};

export const ConvergenceView: React.FC<ConvergenceViewProps> = ({
  wing,
  onSelectExhibit,
  favoriteIds = [],
  onToggleFavorite,
  onQuickDanmaku,
}) => {
  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);
  const {
    currentTrack,
    isPlaying,
    currentTime,
    playTrack,
    togglePlay,
    seek,
  } = useAudio();

  const isMashupActive = currentTrack?.id === wing.mashup_track.id;

  const activeActIdx = useMemo(() => {
    if (!isMashupActive) return -1;
    return wing.acts.findIndex((a) => currentTime >= a.start && currentTime < a.end);
  }, [isMashupActive, currentTime, wing.acts]);

  const handlePlayAct = (startSec: number) => {
    if (!isMashupActive) {
      playTrack(wing.mashup_track, startSec);
    } else {
      seek(startSec);
      if (!isPlaying) togglePlay();
    }
  };

  const specEntries = Object.entries(wing.specs || {});

  return (
    <motion.div {...VIEW_TRANSITION} className="space-y-12 pb-24 sm:space-y-14">
      {/* 1. Vinyl 级拟真直驱黑胶唱机与可拖拽物理唱臂试听台 */}
      <section className="space-y-6">
        <VinylTurntable
          featuredTrack={wing.mashup_track}
          acts={wing.acts}
          discArtUrl={wing.disc_art || wing.cover_url}
        />

        {/* 母带精密声学参数条 */}
        {specEntries.length > 0 && (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
            {specEntries.map(([key, val]) => (
              <div
                key={key}
                className="museum-card rounded-2xl px-4 py-3"
              >
                <div className="text-[10.5px] text-[var(--ink-muted)]">
                  {SPEC_LABELS[key] || key}
                </div>
                <div className="font-mono-code mt-0.5 truncate text-[12px] font-medium text-[var(--ink-primary)]">
                  {val}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 2. 四幕声画时间轴（点击任意乐章精准落针播放） */}
      <section className="space-y-6">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono-code text-[11px] uppercase tracking-[0.2em] text-[var(--ink-muted)]">
              FOUR-ACT ACOUSTIC TIMELINE
            </p>
            <h2 className="font-editorial mt-1 text-[28px] font-semibold text-[var(--ink-primary)] sm:text-[32px]">
              四幕声画演进 · 点击乐章落针试听
            </h2>
          </div>
          <span className="font-mono-code text-[11px] text-[var(--ink-muted)]">
            A MAJOR · 98.00 BPM
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {wing.acts.map((act, idx) => {
            const active = activeActIdx === idx;
            const accentColor =
              act.accent === 'cerulean' || act.accent === 'blue'
                ? 'var(--accent-cerulean)'
                : act.accent === 'gold'
                  ? 'var(--wing-accent)'
                  : 'var(--accent-amber)';

            return (
              <motion.button
                key={act.act}
                type="button"
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => handlePlayAct(act.start)}
                className="museum-card group relative rounded-[26px] p-6 text-left transition-all"
                style={{
                  borderColor: active ? accentColor : undefined,
                  boxShadow: active ? `0 0 0 1px ${accentColor}, var(--card-shadow-hover)` : undefined,
                }}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ background: accentColor }}
                    />
                    <span className="font-mono-code text-[11px] font-semibold text-[var(--ink-primary)]">
                      {act.act}
                    </span>
                    <span className="font-mono-code text-[11px] text-[var(--ink-muted)]">
                      {act.range_str}
                    </span>
                  </div>
                  <span className="font-mono-code rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[10px] text-[var(--ink-secondary)]">
                    {act.lufs}
                  </span>
                </div>

                <h3 className="font-editorial mt-2.5 text-[22px] font-semibold text-[var(--ink-primary)]">
                  {act.title}
                </h3>
                <p className="mt-2 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                  {act.desc}
                </p>

                <div className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--ink-primary)]">
                  <Play className="h-3.5 w-3.5 fill-current" style={{ color: accentColor }} />
                  <span>{active ? '正在演奏本幕' : '从本幕开始聆听'}</span>
                </div>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* 2.5 限定 180g 黑胶实体封套 3D 把玩 */}
      <section className="space-y-5">
        <div>
          <p className="font-mono-code text-[11px] uppercase tracking-[0.2em] text-[var(--ink-muted)]">
            LIMITED 180G GATEFOLD EDITION
          </p>
          <h2 className="font-editorial mt-1 text-[28px] font-semibold text-[var(--ink-primary)] sm:text-[32px]">
            实体典藏黑胶封套与抽碟检视
          </h2>
        </div>
        <PhysicalVaultStage filterWing="convergence" compact />
      </section>

      {/* 3. 特展视觉档案 */}
      {wing.exhibits.length > 0 && (
        <section className="space-y-6">
          <div>
            <p className="font-mono-code text-[11px] uppercase tracking-[0.2em] text-[var(--ink-muted)]">
              SPECIAL EXHIBITION ARTWORKS
            </p>
            <h2 className="font-editorial mt-1 text-[28px] font-semibold text-[var(--ink-primary)] sm:text-[32px]">
              特展视觉与母带谱面
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {wing.exhibits.map((ex) => {
              const fav = favoriteSet.has(ex.id);
              return (
                <motion.article
                  key={ex.id}
                  whileHover={{ y: -4 }}
                  onClick={() => onSelectExhibit(ex, wing.exhibits)}
                  className="museum-card group relative cursor-pointer overflow-hidden rounded-[24px]"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--bg-media)]">
                    <img
                      src={ex.thumb_url || ex.url}
                      alt={ex.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                    />
                    {onToggleFavorite && (
                      <button
                        type="button"
                        aria-label={fav ? '取消收藏' : '收藏展品'}
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavorite(ex.id);
                        }}
                        className={`absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-black/55 backdrop-blur-md transition-opacity ${
                          fav ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                        }`}
                      >
                        <Heart
                          className={`h-3.5 w-3.5 ${
                            fav ? 'fill-[var(--wing-accent)] text-[var(--wing-accent)]' : 'text-white/85'
                          }`}
                        />
                      </button>
                    )}
                  </div>
                  <div className="p-4">
                    <h4 className="line-clamp-1 text-[14px] font-medium text-[var(--ink-primary)]">
                      {ex.title}
                    </h4>
                    <p className="font-mono-code mt-1 text-[11px] text-[var(--ink-muted)]">
                      {ex.resolution || ex.format}
                    </p>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </section>
      )}

      {/* 4. 星海共鸣墙（28 条真实乐迷留言，精致卡片墙） */}
      {wing.comments.length > 0 && (
        <section className="space-y-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono-code text-[11px] uppercase tracking-[0.2em] text-[var(--ink-muted)]">
                RESONANCE ARCHIVE · {wing.comments.length} MESSAGES
              </p>
              <h2 className="font-editorial mt-1 text-[28px] font-semibold text-[var(--ink-primary)] sm:text-[32px]">
                星海共鸣墙
              </h2>
            </div>
            {onQuickDanmaku && (
              <button
                type="button"
                onClick={() => onQuickDanmaku('')}
                className="btn-gold inline-flex shrink-0 items-center gap-1.5 self-start rounded-full px-4 py-2 text-[12px] font-semibold sm:self-auto"
              >
                <MessageSquarePlus className="h-3.5 w-3.5" />
                <span>发射一条星海弹幕</span>
              </button>
            )}
          </div>

          <motion.div
            variants={STAGGER_GRID}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.05 }}
            className="columns-1 gap-5 space-y-5 sm:columns-2 lg:columns-3"
          >
            {wing.comments.map((cm) => (
              <motion.blockquote
                key={String(cm.id)}
                variants={CARD_ITEM}
                className="museum-card break-inside-avoid rounded-[24px] p-5"
              >
                <p className="text-[14px] leading-[1.8] text-[var(--ink-primary)]">
                  “{cm.content}”
                </p>

                <footer className="mt-4 flex items-center justify-between gap-3 border-t border-[var(--hairline)] pt-3.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    {cm.avatar_url ? (
                      <img
                        src={cm.avatar_url}
                        alt={cm.nickname}
                        loading="lazy"
                        className="h-7 w-7 shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[11px] font-semibold text-[var(--ink-secondary)]">
                        {cm.nickname.slice(0, 1)}
                      </span>
                    )}
                    <div className="min-w-0">
                      <div className="truncate text-[12px] font-medium text-[var(--ink-primary)]">
                        {cm.nickname}
                      </div>
                      <div className="font-mono-code truncate text-[10px] text-[var(--ink-muted)]">
                        {cm.source_label || cm.date_str}
                      </div>
                    </div>
                  </div>

                  {cm.liked_str && (
                    <span className="font-mono-code inline-flex shrink-0 items-center gap-1 text-[11px] text-[var(--ink-muted)]">
                      <Heart className="h-3 w-3" />
                      <span>{cm.liked_str}</span>
                    </span>
                  )}
                </footer>
              </motion.blockquote>
            ))}
          </motion.div>
        </section>
      )}
    </motion.div>
  );
};
