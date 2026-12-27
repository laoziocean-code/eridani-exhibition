import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Clapperboard,
  Columns3,
  Eye,
  FileText,
  Film,
  GalleryHorizontalEnd,
  Headphones,
  Heart,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Play,
  Search,
  Sparkles,
} from 'lucide-react';
import type { Exhibit, RoomInfo, SpoilerCode } from '../types/exhibition';
import { APPLE_SPRING } from '../lib/motion';
import { isSpoilerLocked } from '../lib/spoiler';
import { useAudio } from '../lib/AudioContext';
import { GalleryCoverflow } from './gallery/GalleryCoverflow';
import { GalleryFilmstrip } from './gallery/GalleryFilmstrip';
import { GalleryCinema } from './gallery/GalleryCinema';

interface ExhibitGalleryGridProps {
  rooms: RoomInfo[];
  exhibits: Exhibit[];
  spoilerGate: SpoilerCode;
  initialRoomId?: string;
  onSelectExhibit: (exhibit: Exhibit, list: Exhibit[]) => void;
  favoriteIds?: string[];
  onToggleFavorite?: (exhibitId: string) => void;
}

type LayoutMode = 'bento' | 'masonry' | 'coverflow' | 'filmstrip' | 'cinema';
type MediaFilter = 'all' | 'image' | 'video' | 'audio' | 'pdf' | 'favorites';

const PAGE_SIZE = 28;

const LAYOUT_OPTIONS: { id: LayoutMode; label: string; title: string; icon: React.ReactNode }[] = [
  { id: 'bento', label: '焦点墙', title: '杂志焦点墙（大小错落画幅）', icon: <LayoutGrid className="h-3 w-3" /> },
  { id: 'masonry', label: '瀑布流', title: '原比例画册瀑布流（无裁切）', icon: <Columns3 className="h-3 w-3" /> },
  { id: 'coverflow', label: '3D 舞台', title: '3D 透视旋转画幅陈列台', icon: <Layers className="h-3 w-3" /> },
  { id: 'filmstrip', label: '暗房胶片', title: '35mm 胶片齿孔暗房光桌', icon: <GalleryHorizontalEnd className="h-3 w-3" /> },
  { id: 'cinema', label: '影院巡展', title: '21:9 宽银幕自动巡展模式', icon: <Clapperboard className="h-3 w-3" /> },
];

function getBentoTileClass(idx: number): string {
  const slot = idx % 10;
  switch (slot) {
    case 0:
      return 'md:col-span-6 md:row-span-2 min-h-[280px] sm:min-h-[380px]';
    case 1:
    case 2:
    case 3:
    case 4:
      return 'md:col-span-3 min-h-[180px] sm:min-h-[186px]';
    case 5:
      return 'md:col-span-5 min-h-[220px] sm:min-h-[250px]';
    case 6:
      return 'md:col-span-4 min-h-[220px] sm:min-h-[250px]';
    case 7:
      return 'md:col-span-3 min-h-[220px] sm:min-h-[250px]';
    case 8:
      return 'md:col-span-4 min-h-[210px] sm:min-h-[240px]';
    case 9:
      return 'md:col-span-8 min-h-[210px] sm:min-h-[240px]';
    default:
      return 'md:col-span-4 min-h-[200px]';
  }
}

export const ExhibitGalleryGrid: React.FC<ExhibitGalleryGridProps> = ({
  rooms,
  exhibits,
  spoilerGate,
  initialRoomId = 'all',
  onSelectExhibit,
  favoriteIds = [],
  onToggleFavorite,
}) => {
  const { playTrackById } = useAudio();
  const [activeRoom, setActiveRoom] = useState<string>(initialRoomId);
  const [mediaFilter, setMediaFilter] = useState<MediaFilter>('all');
  const [query, setQuery] = useState('');
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('bento');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);

  useEffect(() => {
    setActiveRoom(initialRoomId);
    setVisibleCount(PAGE_SIZE);
  }, [initialRoomId]);

  const currentRoomObj = useMemo(
    () => rooms.find((r) => r.id === activeRoom),
    [rooms, activeRoom]
  );

  // 动态统计本馆存在的介质类型，只展示有内容的介质筛选胶囊
  const mediaCounts = useMemo(() => {
    let image = 0;
    let video = 0;
    let audio = 0;
    let pdf = 0;
    let fav = 0;
    for (const ex of exhibits) {
      if (ex.media_kind === 'video') video++;
      else if (ex.media_kind === 'audio') audio++;
      else if (ex.media_kind === 'pdf') pdf++;
      else image++;
      if (favoriteSet.has(ex.id)) fav++;
    }
    return { image, video, audio, pdf, fav };
  }, [exhibits, favoriteSet]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return exhibits.filter((ex) => {
      if (activeRoom !== 'all' && ex.room_id !== activeRoom) return false;
      if (mediaFilter === 'favorites' && !favoriteSet.has(ex.id)) return false;
      if (mediaFilter === 'video' && ex.media_kind !== 'video') return false;
      if (mediaFilter === 'audio' && ex.media_kind !== 'audio') return false;
      if (mediaFilter === 'pdf' && ex.media_kind !== 'pdf') return false;
      if (
        mediaFilter === 'image' &&
        (ex.media_kind === 'video' || ex.media_kind === 'audio' || ex.media_kind === 'pdf')
      ) {
        return false;
      }
      if (!q) return true;
      return (
        ex.title.toLowerCase().includes(q) ||
        ex.room_title.toLowerCase().includes(q) ||
        (ex.author || '').toLowerCase().includes(q)
      );
    });
  }, [exhibits, activeRoom, mediaFilter, query, favoriteSet]);

  const isLocked = (ex: Exhibit) =>
    isSpoilerLocked(ex.spoiler_level, spoilerGate) && !revealedIds[ex.id];

  const handleReveal = (id: string) => {
    setRevealedIds((prev) => ({ ...prev, [id]: true }));
  };

  const shown =
    layoutMode === 'bento' || layoutMode === 'masonry'
      ? filtered.slice(0, visibleCount)
      : filtered;

  return (
    <section className="space-y-4">
      {/* 1. 顶部液态深空磨玻璃控制中枢：展区横滑 + 5 大展陈模式 + 搜索 */}
      <div className="liquid-glass space-y-2.5 rounded-[26px] p-2.5">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          {/* 展区筛选胶囊 */}
          <div
            className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto px-1 py-0.5"
            style={{ scrollbarWidth: 'none' }}
          >
            <button
              type="button"
              onClick={() => {
                setActiveRoom('all');
                setVisibleCount(PAGE_SIZE);
              }}
              className="relative shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-colors"
              style={{
                color: activeRoom === 'all' ? 'var(--ink-primary)' : 'var(--ink-secondary)',
              }}
            >
              {activeRoom === 'all' && (
                <motion.span
                  layoutId="room-filter-pill"
                  transition={APPLE_SPRING}
                  className="absolute inset-0 -z-10 rounded-full border border-[var(--hairline-strong)] bg-[var(--wing-accent-soft)] shadow-sm"
                />
              )}
              全部 ({exhibits.length})
            </button>

            {rooms.map((rm) => {
              const active = activeRoom === rm.id;
              return (
                <button
                  key={rm.id}
                  type="button"
                  onClick={() => {
                    setActiveRoom(rm.id);
                    setVisibleCount(PAGE_SIZE);
                  }}
                  className="relative shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors"
                  style={{
                    color: active ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                  }}
                >
                  {active && (
                    <motion.span
                      layoutId="room-filter-pill"
                      transition={APPLE_SPRING}
                      className="absolute inset-0 -z-10 rounded-full border border-[var(--hairline-strong)] bg-[var(--wing-accent-soft)] shadow-sm"
                    />
                  )}
                  <span>{rm.title}</span>
                  <span className="font-mono-code ml-1 text-[10px] opacity-60">{rm.count}</span>
                </button>
              );
            })}
          </div>

          {/* 极简搜索框 */}
          <div className="relative shrink-0 px-1 lg:w-52">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              placeholder="搜展品 / 作者 / 展区…"
              className="w-full rounded-full border border-[var(--hairline)] bg-[var(--bg-canvas)]/75 py-1.5 pl-8 pr-3 text-[11.5px] text-[var(--ink-primary)] outline-none transition-colors placeholder:text-[var(--ink-muted)] focus:border-[var(--wing-accent)]"
            />
          </div>
        </div>

        {/* 第二行：五大展陈模式切换 + 介质快捷筛选 */}
        <div className="flex flex-col gap-2 border-t border-[var(--hairline)] pt-2.5 md:flex-row md:items-center md:justify-between">
          {/* 5 大沉浸展陈模式 */}
          <div
            className="flex items-center gap-1 overflow-x-auto rounded-full border border-[var(--hairline)] bg-[var(--bg-canvas)]/65 p-1"
            style={{ scrollbarWidth: 'none' }}
          >
            {LAYOUT_OPTIONS.map((opt) => {
              const selected = layoutMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLayoutMode(opt.id)}
                  title={opt.title}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-medium transition-all ${
                    selected
                      ? 'btn-gold font-semibold'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {opt.icon}
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          {/* 介质与收藏快速筛选 */}
          <div
            className="flex items-center gap-1 overflow-x-auto px-1"
            style={{ scrollbarWidth: 'none' }}
          >
            {(
              [
                { id: 'all', label: '全介质', count: exhibits.length, show: true, icon: null },
                {
                  id: 'image',
                  label: '视觉图鉴',
                  count: mediaCounts.image,
                  show: mediaCounts.image > 0,
                  icon: <ImageIcon className="h-3 w-3" />,
                },
                {
                  id: 'video',
                  label: '影像原片',
                  count: mediaCounts.video,
                  show: mediaCounts.video > 0,
                  icon: <Film className="h-3 w-3" />,
                },
                {
                  id: 'audio',
                  label: '播客访谈',
                  count: mediaCounts.audio,
                  show: mediaCounts.audio > 0,
                  icon: <Headphones className="h-3 w-3" />,
                },
                {
                  id: 'pdf',
                  label: '翻页画册',
                  count: mediaCounts.pdf,
                  show: mediaCounts.pdf > 0,
                  icon: <FileText className="h-3 w-3" />,
                },
                {
                  id: 'favorites',
                  label: '我的收藏',
                  count: mediaCounts.fav,
                  show: Boolean(onToggleFavorite),
                  icon: <Heart className="h-3 w-3" />,
                },
              ] as const
            )
              .filter((m) => m.show)
              .map((m) => {
                const active = mediaFilter === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setMediaFilter(m.id);
                      setVisibleCount(PAGE_SIZE);
                    }}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      active
                        ? 'border-[var(--wing-accent)]/50 bg-[var(--wing-accent-soft)] text-[var(--ink-primary)]'
                        : 'border-transparent text-[var(--ink-muted)] hover:border-[var(--hairline)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {m.icon}
                    <span>{m.label}</span>
                    <span className="font-mono-code text-[9.5px] opacity-65">{m.count}</span>
                  </button>
                );
              })}
          </div>
        </div>
      </div>

      {/* 2. 当前分展厅紧凑策展导言条 */}
      {currentRoomObj && (
        <motion.div
          key={currentRoomObj.id}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="museum-card flex flex-col justify-between gap-3 rounded-[22px] px-5 py-4 sm:flex-row sm:items-center"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--wing-accent)' }} />
              <h3 className="font-editorial truncate text-[20px] font-semibold text-[var(--ink-primary)]">
                {currentRoomObj.title}
              </h3>
              <span className="font-mono-code hidden text-[10.5px] uppercase tracking-[0.16em] text-[var(--ink-muted)] md:inline">
                · {currentRoomObj.en}
              </span>
            </div>
            <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--ink-secondary)]">
              {currentRoomObj.blurb}
            </p>
          </div>
          {currentRoomObj.rec_track_id && (
            <button
              type="button"
              onClick={() => playTrackById(currentRoomObj.rec_track_id!)}
              className="liquid-glass inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-1.5 text-[12px] font-medium text-[var(--ink-primary)] transition-transform hover:scale-[1.02]"
            >
              <Play className="h-3.5 w-3.5 fill-current" style={{ color: 'var(--wing-accent)' }} />
              <span>展厅配乐</span>
            </button>
          )}
        </motion.div>
      )}

      {/* 3. 空状态优雅提示 */}
      {filtered.length === 0 ? (
        <div className="museum-card flex flex-col items-center justify-center rounded-[28px] px-6 py-16 text-center">
          <Sparkles className="h-6 w-6 text-[var(--wing-accent)] opacity-75" />
          <p className="font-editorial mt-3 text-[22px] font-semibold text-[var(--ink-primary)]">
            {mediaFilter === 'favorites' ? '收藏夹暂时空空如也' : '未找到匹配的馆藏展品'}
          </p>
          <p className="mt-1.5 text-[13px] text-[var(--ink-secondary)]">
            {mediaFilter === 'favorites'
              ? '点击任意展品卡片或高清灯箱右上角的桃心，即可收藏你的星海珍品。'
              : '尝试清空搜索关键词或切换其他展区与介质筛选。'}
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveRoom('all');
              setMediaFilter('all');
              setQuery('');
            }}
            className="liquid-glass mt-5 rounded-full px-5 py-2 text-[12px] font-medium text-[var(--ink-primary)]"
          >
            恢复全部馆藏
          </button>
        </div>
      ) : layoutMode === 'coverflow' ? (
        <GalleryCoverflow
          items={filtered}
          allFiltered={filtered}
          isLocked={isLocked}
          onReveal={handleReveal}
          onSelect={onSelectExhibit}
          favoriteSet={favoriteSet}
          onToggleFavorite={onToggleFavorite}
        />
      ) : layoutMode === 'filmstrip' ? (
        <GalleryFilmstrip
          items={filtered}
          allFiltered={filtered}
          isLocked={isLocked}
          onReveal={handleReveal}
          onSelect={onSelectExhibit}
          favoriteSet={favoriteSet}
          onToggleFavorite={onToggleFavorite}
        />
      ) : layoutMode === 'cinema' ? (
        <GalleryCinema
          items={filtered}
          allFiltered={filtered}
          isLocked={isLocked}
          onReveal={handleReveal}
          onSelect={onSelectExhibit}
          favoriteSet={favoriteSet}
          onToggleFavorite={onToggleFavorite}
        />
      ) : layoutMode === 'bento' ? (
        /* 杂志画册级 Bento 焦点墙 */
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-12 md:auto-rows-[minmax(186px,auto)]">
          {shown.map((ex, idx) => {
            const locked = isLocked(ex);
            const previewSrc = ex.thumb_url || ex.url;
            const isHeroTile = idx % 10 === 0;
            const fav = favoriteSet.has(ex.id);

            return (
              <motion.article
                key={ex.id}
                initial={{ opacity: 0, scale: 0.985 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.32, delay: Math.min(idx * 0.018, 0.2) }}
                onClick={() => {
                  if (locked) handleReveal(ex.id);
                  else onSelectExhibit(ex, filtered);
                }}
                className={`group relative cursor-pointer overflow-hidden rounded-[20px] border border-[var(--hairline)] bg-[var(--bg-media)] shadow-sm transition-all duration-500 hover:z-10 hover:border-[var(--hairline-strong)] hover:shadow-2xl ${getBentoTileClass(
                  idx
                )}`}
              >
                <img
                  src={previewSrc}
                  alt={ex.title}
                  loading="lazy"
                  decoding="async"
                  className={`skeleton-gold h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.055] ${
                    locked ? 'spoiler-blur' : ''
                  }`}
                />

                {/* 顶部介质角标 */}
                {(ex.media_kind === 'video' ||
                  ex.media_kind === 'pdf' ||
                  ex.media_kind === 'audio') && (
                  <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full border border-[var(--hairline)] bg-black/60 px-2.5 py-1 text-[10px] font-medium text-[var(--ink-primary)] backdrop-blur-md">
                    {ex.media_kind === 'video' ? (
                      <>
                        <Film className="h-3 w-3 text-[var(--wing-accent)]" />
                        <span>原片</span>
                      </>
                    ) : ex.media_kind === 'audio' ? (
                      <>
                        <Headphones className="h-3 w-3 text-[var(--wing-accent)]" />
                        <span>播客</span>
                      </>
                    ) : (
                      <>
                        <FileText className="h-3 w-3 text-[var(--wing-accent)]" />
                        <span>翻页画册</span>
                      </>
                    )}
                  </span>
                )}

                {/* 右上角收藏桃心 */}
                {onToggleFavorite && !locked && (
                  <button
                    type="button"
                    aria-label={fav ? '取消收藏' : '收藏展品'}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(ex.id);
                    }}
                    className={`absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-black/50 backdrop-blur-md transition-all ${
                      fav
                        ? 'opacity-100'
                        : 'opacity-0 group-hover:opacity-100'
                    }`}
                  >
                    <Heart
                      className={`h-3.5 w-3.5 ${
                        fav ? 'fill-[var(--wing-accent)] text-[var(--wing-accent)]' : 'text-white/85'
                      }`}
                    />
                  </button>
                )}

                {locked ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 p-4 text-center backdrop-blur-md">
                    <Eye className="h-5 w-5 text-[var(--ink-primary)]" />
                    <span className="font-mono-code mt-1.5 text-[11px] font-medium text-white">
                      {ex.spoiler_level} · 点击单件揭示
                    </span>
                  </div>
                ) : (
                  <div
                    className={`pointer-events-none absolute inset-x-0 bottom-0 flex flex-col justify-end p-3.5 text-white transition-all duration-300 ${
                      isHeroTile
                        ? 'bg-gradient-to-t from-black/82 via-black/38 to-transparent opacity-100'
                        : 'translate-y-1.5 bg-gradient-to-t from-black/85 via-black/40 to-transparent opacity-0 group-hover:translate-y-0 group-hover:opacity-100'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px] text-slate-200/80">
                      <span className="truncate">{ex.room_title}</span>
                      <span className="font-mono-code shrink-0">{ex.resolution || ex.format}</span>
                    </div>
                    <h4
                      className={`mt-0.5 line-clamp-1 font-medium leading-snug text-white ${
                        isHeroTile ? 'font-editorial text-[20px]' : 'text-[13px]'
                      }`}
                    >
                      {ex.title}
                    </h4>
                  </div>
                )}
              </motion.article>
            );
          })}
        </div>
      ) : (
        /* 原比例无裁切紧密画册瀑布流 */
        <div className="columns-2 gap-2.5 space-y-2.5 sm:columns-3 sm:gap-3 sm:space-y-3 lg:columns-4">
          {shown.map((ex) => {
            const locked = isLocked(ex);
            const previewSrc = ex.thumb_url || ex.url;
            const fav = favoriteSet.has(ex.id);

            return (
              <article
                key={ex.id}
                onClick={() => {
                  if (locked) handleReveal(ex.id);
                  else onSelectExhibit(ex, filtered);
                }}
                className="group relative break-inside-avoid cursor-pointer overflow-hidden rounded-[18px] border border-[var(--hairline)] bg-[var(--bg-media)] shadow-sm transition-all duration-500 hover:border-[var(--hairline-strong)] hover:shadow-xl"
              >
                <img
                  src={previewSrc}
                  alt={ex.title}
                  loading="lazy"
                  decoding="async"
                  className={`skeleton-gold block w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04] ${
                    locked ? 'spoiler-blur' : ''
                  }`}
                />

                {onToggleFavorite && !locked && (
                  <button
                    type="button"
                    aria-label={fav ? '取消收藏' : '收藏展品'}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(ex.id);
                    }}
                    className={`absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-black/50 backdrop-blur-md transition-opacity ${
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

                {locked ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 p-3 text-center backdrop-blur-md">
                    <Eye className="h-4 w-4 text-[var(--ink-primary)]" />
                    <span className="font-mono-code mt-1 text-[10.5px] text-white">
                      {ex.spoiler_level} · 揭示
                    </span>
                  </div>
                ) : (
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/38 to-transparent p-3 text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                    <p className="font-mono-code text-[9.5px] text-slate-200/80">{ex.room_title}</p>
                    <h4 className="mt-0.5 line-clamp-2 text-[12.5px] font-medium leading-snug">
                      {ex.title}
                    </h4>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* 4. 渐进式展开更多（仅网格与瀑布流模式需要） */}
      {(layoutMode === 'bento' || layoutMode === 'masonry') && visibleCount < filtered.length && (
        <div className="flex justify-center pt-3">
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
            className="liquid-glass rounded-full px-7 py-2.5 text-[12.5px] font-medium text-[var(--ink-primary)]"
          >
            展开更多馆藏（剩余 {filtered.length - visibleCount} 件）
          </motion.button>
        </div>
      )}
    </section>
  );
};
