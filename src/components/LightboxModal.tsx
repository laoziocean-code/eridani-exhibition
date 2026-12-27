import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Headphones,
  Heart,
  Loader2,
  MessageSquarePlus,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { Exhibit } from '../types/exhibition';
import { APPLE_EASE } from '../lib/motion';
import { formatTime } from '../lib/spoiler';
import { useAudio } from '../lib/AudioContext';
import { ArtbookFlipReader } from './ArtbookFlipReader';

interface LightboxModalProps {
  exhibit: Exhibit | null;
  list: Exhibit[];
  onClose: () => void;
  onChange: (next: Exhibit) => void;
  favoriteIds?: string[];
  onToggleFavorite?: (exhibitId: string) => void;
  onQuickDanmaku?: (presetText: string) => void;
}

/** 专属深空播客/访谈音频展品播放器（彻底修复音频展品此前无法播放的问题） */
const ExhibitAudioStage: React.FC<{
  exhibit: Exhibit;
  onPlayStart: () => void;
}> = ({ exhibit, onPlayStart }) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [cur, setCur] = useState(0);
  const [dur, setDur] = useState(0);
  const [rate, setRate] = useState(1);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    setPlaying(false);
    setBuffering(false);
    setCur(0);
    setDur(0);
    setRate(1);
    setErr(null);
  }, [exhibit.id]);

  const toggle = () => {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      onPlayStart();
      setBuffering(true);
      el.play().catch(() => {
        setBuffering(false);
        setErr('音频无法播放，请尝试下载原件或检查本地文件');
      });
    } else {
      el.pause();
    }
  };

  const skip = (delta: number) => {
    const el = audioRef.current;
    if (!el) return;
    el.currentTime = Math.max(0, Math.min(el.duration || 0, el.currentTime + delta));
    setCur(el.currentTime);
  };

  const cycleRate = () => {
    const rates = [1, 1.25, 1.5, 2];
    const next = rates[(rates.indexOf(rate) + 1) % rates.length];
    setRate(next);
    if (audioRef.current) audioRef.current.playbackRate = next;
  };

  const pct = dur > 0 ? Math.min(100, (cur / dur) * 100) : 0;

  return (
    <div className="liquid-glass liquid-glass-strong flex w-[90vw] max-w-[760px] flex-col items-center gap-6 rounded-[32px] p-7 text-center sm:p-10">
      <audio
        ref={audioRef}
        src={exhibit.url}
        preload="metadata"
        onLoadedMetadata={(e) => setDur(e.currentTarget.duration || 0)}
        onTimeUpdate={(e) => setCur(e.currentTarget.currentTime || 0)}
        onPlay={() => {
          onPlayStart();
          setPlaying(true);
          setBuffering(false);
          setErr(null);
        }}
        onPause={() => {
          setPlaying(false);
          setBuffering(false);
        }}
        onWaiting={() => setBuffering(true)}
        onPlaying={() => {
          setBuffering(false);
          setPlaying(true);
        }}
        onError={() => {
          setBuffering(false);
          setPlaying(false);
          setErr('播客音频流加载异常，可点击右上角下载原件');
        }}
      />

      {/* 旋转深空黑胶电台封面 */}
      <div className="relative flex h-44 w-44 items-center justify-center">
        <div
          className={`absolute inset-0 rounded-full border border-[var(--hairline-strong)] shadow-[0_20px_50px_rgba(0,0,0,0.85)] ${
            playing ? 'animate-vinyl-spin' : 'animate-vinyl-spin animate-vinyl-paused'
          }`}
          style={{
            background:
              'repeating-radial-gradient(circle at center, #0b1320 0px, #0b1320 2.2px, #172536 3.4px, #0b1320 5.5px)',
          }}
        />
        {exhibit.thumb_url ? (
          <img
            src={exhibit.thumb_url}
            alt={exhibit.title}
            className={`relative h-24 w-24 rounded-full border-2 border-[var(--wing-accent)]/50 object-cover shadow-lg ${
              playing ? 'animate-vinyl-spin' : 'animate-vinyl-spin animate-vinyl-paused'
            }`}
          />
        ) : (
          <div className="relative flex h-24 w-24 items-center justify-center rounded-full border border-[var(--hairline-strong)] bg-[var(--wing-accent-soft)] text-[var(--wing-accent)]">
            <Headphones className="h-9 w-9" />
          </div>
        )}
        <span className="pointer-events-none absolute h-3.5 w-3.5 rounded-full border border-white/50 bg-[#0b1320]" />
      </div>

      <div className="space-y-1.5">
        <span className="font-mono-code inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline)] bg-[var(--wing-accent-soft)] px-3 py-1 text-[10.5px] uppercase tracking-[0.18em] text-[var(--ink-primary)]">
          <Headphones className="h-3 w-3" />
          <span>ARCHIVE PODCAST · 幕后音频档案</span>
        </span>
        <h3 className="font-editorial text-[24px] font-semibold text-[var(--ink-primary)] sm:text-[28px]">
          {exhibit.title}
        </h3>
        <p className="text-[12.5px] text-[var(--ink-secondary)]">
          {exhibit.author || exhibit.room_title}
          {exhibit.size_str ? ` · ${exhibit.size_str}` : ''}
        </p>
      </div>

      {/* 柔和模拟频谱柱 */}
      <div className="flex h-7 items-end gap-1.5" aria-hidden="true">
        {[0.35, 0.72, 0.5, 0.92, 0.64, 0.85, 0.48, 0.78, 0.4, 0.62, 0.3].map((h, idx) => (
          <span
            key={idx}
            className="w-1 rounded-full bg-gradient-to-t from-[var(--wing-accent)]/80 to-sky-200 transition-all duration-300"
            style={{
              height: playing ? `${Math.round(8 + h * 20)}px` : '6px',
              opacity: playing ? 0.9 : 0.28,
              animation: playing
                ? `pulse ${0.7 + (idx % 4) * 0.22}s ease-in-out infinite alternate`
                : 'none',
            }}
          />
        ))}
      </div>

      {/* 进度条 */}
      <div className="w-full space-y-2">
        <div
          onClick={(e) => {
            const el = audioRef.current;
            if (!el || !dur) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
            el.currentTime = ratio * dur;
            setCur(el.currentTime);
          }}
          className="group relative h-4 cursor-pointer py-1.5"
        >
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[var(--wing-accent)] to-sky-200 transition-[width] duration-150"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
        <div className="font-mono-code flex items-center justify-between text-[11px] text-[var(--ink-muted)]">
          <span>{formatTime(cur)}</span>
          <span>{dur > 0 ? formatTime(dur) : '加载时长中…'}</span>
        </div>
      </div>

      {/* 播控按键 */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => skip(-15)}
          className="liquid-glass font-mono-code rounded-full px-3.5 py-2 text-[11.5px] text-[var(--ink-primary)] hover:border-[var(--hairline-strong)]"
        >
          -15s
        </button>

        <motion.button
          type="button"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={toggle}
          className="btn-gold inline-flex h-12 items-center gap-2 rounded-full px-7 text-[13.5px] font-semibold"
        >
          {buffering ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : playing ? (
            <Pause className="h-4 w-4 fill-current" />
          ) : (
            <Play className="h-4 w-4 fill-current" />
          )}
          <span>{buffering ? '缓冲中…' : playing ? '暂停播客' : '开始聆听专访'}</span>
        </motion.button>

        <button
          type="button"
          onClick={() => skip(15)}
          className="liquid-glass font-mono-code rounded-full px-3.5 py-2 text-[11.5px] text-[var(--ink-primary)] hover:border-[var(--hairline-strong)]"
        >
          +15s
        </button>

        <button
          type="button"
          onClick={cycleRate}
          title="切换播放倍速"
          className="liquid-glass font-mono-code rounded-full px-3.5 py-2 text-[11.5px] text-[var(--ink-primary)]"
        >
          {rate}x
        </button>
      </div>

      {err && <p className="text-[12px] text-[var(--wing-accent)]">{err}</p>}
      <p className="inline-flex items-center gap-1.5 text-[11.5px] text-[var(--ink-muted)]">
        <Volume2 className="h-3.5 w-3.5 text-[var(--wing-accent)]" />
        <span>播放幕后音频时会自动暂停馆内原声背景乐，避免双轨串音</span>
      </p>
    </div>
  );
};

export const LightboxModal: React.FC<LightboxModalProps> = ({
  exhibit,
  list,
  onClose,
  onChange,
  favoriteIds = [],
  onToggleFavorite,
  onQuickDanmaku,
}) => {
  const { pauseForExternalMedia } = useAudio();
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [rotation, setRotation] = useState<number>(0);
  const [hiResReady, setHiResReady] = useState<boolean>(false);
  const [imgError, setImgError] = useState<boolean>(false);

  const index = exhibit ? list.findIndex((item) => item.id === exhibit.id) : -1;
  const hasPrev = index > 0;
  const hasNext = index >= 0 && index < list.length - 1;
  const isFav = exhibit ? favoriteIds.includes(exhibit.id) : false;

  useEffect(() => {
    setZoomLevel(1);
    setRotation(0);
    setHiResReady(false);
    setImgError(false);
  }, [exhibit?.id]);

  // 键盘导航
  useEffect(() => {
    if (!exhibit) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (exhibit.media_kind !== 'pdf' && e.key === 'ArrowLeft' && hasPrev) {
        e.preventDefault();
        onChange(list[index - 1]);
      } else if (exhibit.media_kind !== 'pdf' && e.key === 'ArrowRight' && hasNext) {
        e.preventDefault();
        onChange(list[index + 1]);
      } else if (exhibit.media_kind === 'image' && (e.key === '+' || e.key === '=')) {
        setZoomLevel((z) => Math.min(2.4, Number((z + 0.35).toFixed(2))));
      } else if (exhibit.media_kind === 'image' && e.key === '-') {
        setZoomLevel((z) => Math.max(1, Number((z - 0.35).toFixed(2))));
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [exhibit, hasPrev, hasNext, index, list, onChange, onClose]);

  const cycleZoom = () => {
    setZoomLevel((z) => (z < 1.3 ? 1.55 : z < 1.9 ? 2.2 : 1));
  };

  return (
    <AnimatePresence>
      {exhibit && (
        <motion.div
          key="lightbox-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.26, ease: APPLE_EASE }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex flex-col justify-between bg-[#070f1a]/88 p-4 backdrop-blur-2xl sm:p-6"
        >
          {/* 顶部深空磨玻璃工具条 */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="mx-auto flex w-full max-w-[1340px] items-center justify-between gap-3"
          >
            <div className="liquid-glass inline-flex min-w-0 items-center gap-2 rounded-full px-4 py-1.5 text-[11.5px] text-[var(--ink-primary)]">
              <span className="font-mono-code text-[var(--wing-accent)]">{exhibit.id}</span>
              <span className="opacity-35">·</span>
              <span className="max-w-[180px] truncate sm:max-w-md">{exhibit.room_title}</span>
              {list.length > 1 && (
                <>
                  <span className="opacity-35">·</span>
                  <span className="font-mono-code text-[var(--ink-muted)]">
                    {index + 1} / {list.length}
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              {onToggleFavorite && (
                <button
                  type="button"
                  onClick={() => onToggleFavorite(exhibit.id)}
                  title={isFav ? '取消收藏藏品' : '收藏此藏品到观展护照'}
                  className={`liquid-glass flex h-9 items-center gap-1.5 rounded-full px-3 text-[11.5px] transition-colors ${
                    isFav ? 'border-[var(--wing-accent)]/55 text-[var(--wing-accent)]' : 'text-[var(--ink-primary)]'
                  }`}
                >
                  <Heart className={`h-3.5 w-3.5 ${isFav ? 'fill-current' : ''}`} />
                  <span className="hidden sm:inline">{isFav ? '已典藏' : '典藏'}</span>
                </button>
              )}

              {onQuickDanmaku && (
                <button
                  type="button"
                  onClick={() => onQuickDanmaku(`正在细赏《${exhibit.title.slice(0, 18)}》✨`)}
                  title="为这件展品发射一条星海弹幕"
                  className="liquid-glass inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[11.5px] text-[var(--ink-primary)] hover:border-[var(--hairline-strong)]"
                >
                  <MessageSquarePlus className="h-3.5 w-3.5 text-[var(--wing-accent)]" />
                  <span className="hidden sm:inline">发弹幕</span>
                </button>
              )}

              {exhibit.media_kind === 'image' && (
                <>
                  <button
                    type="button"
                    onClick={cycleZoom}
                    title={`缩放细赏 (${Math.round(zoomLevel * 100)}%)`}
                    className="liquid-glass flex h-9 w-9 items-center justify-center rounded-full text-[var(--ink-primary)]"
                  >
                    {zoomLevel > 1 ? <ZoomOut className="h-4 w-4" /> : <ZoomIn className="h-4 w-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setRotation((r) => (r + 90) % 360)}
                    title="旋转 90°"
                    className="liquid-glass hidden h-9 w-9 items-center justify-center rounded-full text-[var(--ink-primary)] sm:flex"
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                  </button>
                  {(zoomLevel !== 1 || rotation !== 0) && (
                    <button
                      type="button"
                      onClick={() => {
                        setZoomLevel(1);
                        setRotation(0);
                      }}
                      title="复位视角"
                      className="liquid-glass hidden h-9 w-9 items-center justify-center rounded-full text-[var(--ink-primary)] sm:flex"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  )}
                </>
              )}

              <a
                href={exhibit.url}
                download={exhibit.filename}
                title="下载馆藏原件"
                className="liquid-glass flex h-9 w-9 items-center justify-center rounded-full text-[var(--ink-primary)]"
              >
                <Download className="h-4 w-4" />
              </a>

              <button
                type="button"
                onClick={onClose}
                aria-label="关闭灯箱"
                className="liquid-glass flex h-9 w-9 items-center justify-center rounded-full text-[var(--ink-primary)] hover:border-[var(--hairline-strong)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* 中央全介质高清舞台 */}
          <div className="relative mx-auto my-3 flex min-h-0 w-full max-w-[1340px] flex-1 items-center justify-center">
            {hasPrev && (
              <button
                type="button"
                aria-label="上一件展品"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange(list[index - 1]);
                }}
                className="liquid-glass absolute left-1 z-10 flex h-11 w-11 items-center justify-center rounded-full text-[var(--ink-primary)] transition-transform hover:scale-105 sm:left-3"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

            <motion.div
              key={exhibit.id}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.32, ease: APPLE_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="relative flex max-h-full max-w-full items-center justify-center overflow-auto rounded-2xl"
            >
              {exhibit.media_kind === 'video' ? (
                <video
                  src={exhibit.url}
                  poster={exhibit.thumb_url}
                  controls
                  autoPlay
                  playsInline
                  onPlay={pauseForExternalMedia}
                  className="max-h-[72vh] max-w-[88vw] rounded-2xl border border-[var(--hairline)] bg-black shadow-[0_28px_70px_rgba(0,0,0,0.85)]"
                />
              ) : exhibit.media_kind === 'audio' ? (
                <ExhibitAudioStage exhibit={exhibit} onPlayStart={pauseForExternalMedia} />
              ) : exhibit.media_kind === 'pdf' ? (
                <ArtbookFlipReader
                  url={exhibit.url}
                  title={exhibit.title}
                  filename={exhibit.filename}
                />
              ) : imgError ? (
                <div className="liquid-glass rounded-3xl px-8 py-10 text-center">
                  <p className="font-editorial text-[20px] text-[var(--ink-primary)]">
                    原图文件暂时无法读取
                  </p>
                  <p className="font-mono-code mt-2 text-[11.5px] text-[var(--ink-muted)]">
                    {exhibit.filename}
                  </p>
                </div>
              ) : (
                <div className="relative flex items-center justify-center">
                  {/* 渐进式加载：高清原图未完成前先秒显轻量缩略图占位，彻底告别大图黑屏等待 */}
                  {!hiResReady && exhibit.thumb_url && exhibit.thumb_url !== exhibit.url && (
                    <img
                      src={exhibit.thumb_url}
                      alt=""
                      aria-hidden="true"
                      className="max-h-[72vh] max-w-[86vw] rounded-2xl object-contain opacity-90 blur-[2px]"
                    />
                  )}
                  <img
                    src={exhibit.url}
                    alt={exhibit.title}
                    onLoad={() => setHiResReady(true)}
                    onError={() => setImgError(true)}
                    onClick={cycleZoom}
                    style={{
                      transform: `scale(${zoomLevel}) rotate(${rotation}deg)`,
                    }}
                    className={`rounded-2xl border border-[var(--hairline)] object-contain shadow-[0_28px_72px_rgba(0,0,0,0.88)] transition-all duration-500 ease-out ${
                      zoomLevel > 1
                        ? 'max-h-[72vh] max-w-[86vw] cursor-zoom-out'
                        : 'max-h-[72vh] max-w-[86vw] cursor-zoom-in'
                    } ${
                      !hiResReady && exhibit.thumb_url && exhibit.thumb_url !== exhibit.url
                        ? 'absolute inset-0 m-auto opacity-0'
                        : 'opacity-100'
                    }`}
                  />
                  {!hiResReady && (
                    <span className="liquid-glass font-mono-code pointer-events-none absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10.5px] text-[var(--ink-primary)]">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      <span>加载无损原件…</span>
                    </span>
                  )}
                </div>
              )}
            </motion.div>

            {hasNext && (
              <button
                type="button"
                aria-label="下一件展品"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange(list[index + 1]);
                }}
                className="liquid-glass absolute right-1 z-10 flex h-11 w-11 items-center justify-center rounded-full text-[var(--ink-primary)] transition-transform hover:scale-105 sm:right-3"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>

          {/* 底部深空磨玻璃展签胶囊 */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="liquid-glass liquid-glass-strong mx-auto flex w-full max-w-[980px] flex-col justify-between gap-3 rounded-[24px] px-5 py-4 sm:flex-row sm:items-center"
          >
            <div className="min-w-0">
              <h3 className="font-editorial truncate text-[19px] font-semibold text-[var(--ink-primary)]">
                {exhibit.title}
              </h3>
              <p className="mt-0.5 truncate text-[12px] text-[var(--ink-secondary)]">
                {exhibit.author || exhibit.copyright || '馆藏数字档案'}
                {exhibit.resolution ? ` · ${exhibit.resolution}` : ''}
                {exhibit.size_str ? ` · ${exhibit.size_str}` : ''}
                {exhibit.media_kind === 'image' && zoomLevel > 1
                  ? ` · 缩放 ${Math.round(zoomLevel * 100)}%`
                  : ''}
              </p>
            </div>

            {exhibit.source_url && (
              <a
                href={exhibit.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="liquid-glass inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11.5px] font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--hairline-strong)]"
              >
                <span>档案出处</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
