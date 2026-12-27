import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Disc3,
  ListMusic,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  X,
} from 'lucide-react';
import { useAudio } from '../lib/AudioContext';
import { APPLE_EASE, APPLE_SPRING } from '../lib/motion';
import { formatTime, isSpoilerLocked } from '../lib/spoiler';
import type { SpoilerCode } from '../types/exhibition';

interface AudioDockProps {
  spoilerGate: SpoilerCode;
  onJumpToConvergence: () => void;
}

type DrawerTab = 'convergence' | 'outer-wilds' | 'project-hail-mary';

export const AudioDock: React.FC<AudioDockProps> = ({ spoilerGate, onJumpToConvergence }) => {
  const {
    tracks,
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    volume,
    levels,
    drawerOpen,
    setDrawerOpen,
    playTrack,
    togglePlay,
    nextTrack,
    prevTrack,
    seek,
    setVolume,
  } = useAudio();

  const [tab, setTab] = useState<DrawerTab>('outer-wilds');

  const filteredTracks = useMemo(
    () => tracks.filter((t) => t.wing_id === tab),
    [tracks, tab]
  );

  const owCount = useMemo(
    () => tracks.filter((t) => t.wing_id === 'outer-wilds').length,
    [tracks]
  );
  const phmCount = useMemo(
    () => tracks.filter((t) => t.wing_id === 'project-hail-mary').length,
    [tracks]
  );

  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  const handleBarClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    seek(ratio * duration);
  };

  return (
    <>
      {/* 底部悬浮 Apple Liquid Glass 试听坞 */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4 pb-4 sm:px-6 sm:pb-5">
        <motion.div
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.65, ease: APPLE_EASE, delay: 0.15 }}
          className="liquid-glass liquid-glass-refractive pointer-events-auto mx-auto flex max-w-[920px] items-center justify-between gap-4 rounded-[28px] px-3.5 py-2.5 sm:px-5"
        >
          {/* 左侧：唱片封面与曲目信息 */}
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={onJumpToConvergence}
              title="前往信号交汇试听室"
              className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full border border-[var(--hairline-strong)] bg-[var(--bg-subtle)] shadow-sm"
            >
              {currentTrack?.cover_url ? (
                <img
                  src={currentTrack.cover_url}
                  alt={currentTrack.title}
                  className={`h-full w-full object-cover animate-vinyl-spin ${
                    isPlaying ? '' : 'animate-vinyl-paused'
                  }`}
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[var(--ink-muted)]">
                  <Disc3 className="h-5 w-5" />
                </div>
              )}
              <span className="pointer-events-none absolute left-1/2 top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/70 bg-[var(--bg-elevated)]" />
            </button>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="truncate text-[13px] font-semibold text-[var(--ink-primary)]">
                  {currentTrack ? currentTrack.title : '馆藏无损原声待命'}
                </p>
                {currentTrack?.format && (
                  <span className="font-mono-code hidden shrink-0 rounded-full bg-[var(--wing-accent-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--wing-accent)] sm:inline">
                    {currentTrack.format.split('/')[0].trim()}
                  </span>
                )}
              </div>
              <p className="truncate text-[11px] text-[var(--ink-muted)]">
                {currentTrack
                  ? `${currentTrack.artist} · ${currentTrack.album}`
                  : '选择任意展厅或点击播放，开启原声漫游'}
              </p>
            </div>
          </div>

          {/* 中央：极简播控 + 进度条 */}
          <div className="flex flex-col items-center gap-1.5 sm:w-[300px]">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={prevTrack}
                aria-label="上一曲"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--ink-secondary)] transition-colors hover:bg-[var(--hairline)] hover:text-[var(--ink-primary)]"
              >
                <SkipBack className="h-4 w-4" />
              </button>
              <motion.button
                type="button"
                whileHover={{ scale: 1.07 }}
                whileTap={{ scale: 0.93 }}
                onClick={togglePlay}
                aria-label={isPlaying ? '暂停' : '播放'}
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#0b1320] shadow-sm"
                style={{ background: 'var(--wing-accent)' }}
              >
                {isPlaying ? (
                  <Pause className="h-4 w-4 fill-current" />
                ) : (
                  <Play className="ml-0.5 h-4 w-4 fill-current" />
                )}
              </motion.button>
              <button
                type="button"
                onClick={nextTrack}
                aria-label="下一曲"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--ink-secondary)] transition-colors hover:bg-[var(--hairline)] hover:text-[var(--ink-primary)]"
              >
                <SkipForward className="h-4 w-4" />
              </button>
            </div>

            <div className="hidden w-full items-center gap-2 sm:flex">
              <span className="font-mono-code w-9 text-right text-[10px] text-[var(--ink-muted)]">
                {formatTime(currentTime)}
              </span>
              <div
                onClick={handleBarClick}
                className="group relative h-3 flex-1 cursor-pointer py-1"
              >
                <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--hairline-strong)]">
                  <div
                    className="h-full rounded-full transition-[width] duration-100"
                    style={{
                      width: `${progress}%`,
                      background: 'var(--wing-accent)',
                    }}
                  />
                </div>
              </div>
              <span className="font-mono-code w-9 text-[10px] text-[var(--ink-muted)]">
                {formatTime(duration)}
              </span>
            </div>
          </div>

          {/* 右侧：柔和频谱、音量与目录抽屉 */}
          <div className="flex items-center gap-3">
            <div className="hidden h-4 items-end gap-[2.5px] md:flex" aria-hidden="true">
              {levels.map((lv, idx) => (
                <span
                  key={idx}
                  className="w-[2.5px] rounded-full transition-all duration-100"
                  style={{
                    height: `${Math.round(4 + lv * 12)}px`,
                    background: 'var(--wing-accent)',
                    opacity: isPlaying ? 0.85 : 0.3,
                  }}
                />
              ))}
            </div>

            <div className="hidden items-center gap-1.5 lg:flex">
              <Volume2 className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                aria-label="音量"
                className="h-1 w-16 cursor-pointer accent-[var(--wing-accent)]"
              />
            </div>

            <motion.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => setDrawerOpen(!drawerOpen)}
              className="flex items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] bg-[var(--bg-elevated)]/70 px-3 py-1.5 text-[12px] font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-elevated)]"
            >
              <ListMusic className="h-3.5 w-3.5" style={{ color: 'var(--wing-accent)' }} />
              <span className="hidden sm:inline">唱片库</span>
              <span className="font-mono-code text-[10px] text-[var(--ink-muted)]">
                {tracks.length}
              </span>
            </motion.button>
          </div>
        </motion.div>
      </div>

      {/* 侧滑无损唱片库抽屉 */}
      <AnimatePresence>
        {drawerOpen && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.28 }}
              onClick={() => setDrawerOpen(false)}
              className="absolute inset-0 bg-black/25 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={APPLE_SPRING}
              className="liquid-glass liquid-glass-strong relative z-10 m-3 flex h-[calc(100vh-24px)] w-full max-w-[440px] flex-col overflow-hidden rounded-[28px]"
            >
              <div className="flex items-center justify-between border-b border-[var(--hairline)] px-6 py-5">
                <div>
                  <p className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-[var(--ink-muted)]">
                    LOSSLESS SOUNDTRACK ARCHIVE
                  </p>
                  <h3 className="font-editorial mt-0.5 text-[22px] font-semibold text-[var(--ink-primary)]">
                    馆藏原声唱片目录
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="关闭唱片库"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--hairline)] text-[var(--ink-secondary)] hover:bg-[var(--hairline)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* 专辑分段切换 */}
              <div className="flex gap-1.5 border-b border-[var(--hairline)] px-6 py-3">
                {(
                  [
                    { id: 'convergence', label: '信号交汇' },
                    { id: 'outer-wilds', label: `星际拓荒 (${owCount})` },
                    { id: 'project-hail-mary', label: `挽救计划 (${phmCount})` },
                  ] as const
                ).map((t) => {
                  const active = tab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTab(t.id)}
                      className="relative rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors"
                      style={{
                        color: active ? 'var(--ink-primary)' : 'var(--ink-muted)',
                      }}
                    >
                      {active && (
                        <motion.span
                          layoutId="drawer-tab-pill"
                          transition={APPLE_SPRING}
                          className="absolute inset-0 -z-10 rounded-full bg-[var(--wing-accent-soft)]"
                        />
                      )}
                      {t.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex-1 overflow-y-auto px-4 py-3">
                <div className="space-y-1">
                  {filteredTracks.map((tr) => {
                    const active = currentTrack?.id === tr.id;
                    const locked = isSpoilerLocked(tr.spoiler_level, spoilerGate);
                    return (
                      <button
                        key={tr.id}
                        type="button"
                        onClick={() => playTrack(tr)}
                        className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors ${
                          active
                            ? 'bg-[var(--wing-accent-soft)]'
                            : 'hover:bg-[var(--hairline)]'
                        }`}
                      >
                        <span className="font-mono-code w-6 text-center text-[11px] text-[var(--ink-muted)]">
                          {active && isPlaying ? (
                            <span
                              className="inline-block h-2 w-2 rounded-full"
                              style={{ background: 'var(--wing-accent)' }}
                            />
                          ) : (
                            String(tr.track_no || 0).padStart(2, '0')
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p
                            className={`truncate text-[13px] font-medium ${
                              active ? 'text-[var(--wing-accent)]' : 'text-[var(--ink-primary)]'
                            }`}
                          >
                            {locked ? `已加密音轨 · 需解锁 ${tr.spoiler_level}` : tr.title}
                          </p>
                          <p className="truncate text-[11px] text-[var(--ink-muted)]">
                            {tr.artist} {tr.duration_str ? `· ${tr.duration_str}` : ''}
                          </p>
                        </div>
                        <span className="font-mono-code shrink-0 text-[10px] text-[var(--ink-muted)]">
                          {tr.spoiler_level}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
