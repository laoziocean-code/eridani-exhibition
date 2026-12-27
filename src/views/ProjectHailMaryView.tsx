import React, { useRef } from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Film, Play, Volume2 } from 'lucide-react';
import type { Exhibit, ProjectHailMaryWing, SpoilerCode } from '../types/exhibition';
import { VIEW_TRANSITION } from '../lib/motion';
import { isSpoilerLocked } from '../lib/spoiler';
import { useAudio } from '../lib/AudioContext';
import { BeforeAfterSlider } from '../components/BeforeAfterSlider';
import { ExhibitGalleryGrid } from '../components/ExhibitGalleryGrid';
import { PhysicalVaultStage } from '../components/PhysicalVaultStage';
import { CosmicModelStage } from '../components/CosmicModelStage';

interface ProjectHailMaryViewProps {
  wing: ProjectHailMaryWing;
  spoilerGate: SpoilerCode;
  onSelectExhibit: (exhibit: Exhibit, list: Exhibit[]) => void;
  favoriteIds?: string[];
  onToggleFavorite?: (exhibitId: string) => void;
}

export const ProjectHailMaryView: React.FC<ProjectHailMaryViewProps> = ({
  wing,
  spoilerGate,
  onSelectExhibit,
  favoriteIds,
  onToggleFavorite,
}) => {
  const { playTrackById } = useAudio();
  const stripRef = useRef<HTMLDivElement | null>(null);
  const walk = wing.curated_walk;

  const firstTrackId = wing.tracks[0]?.id || 'project-hail-mary-track-01';
  const filmstrip = walk?.filmstrip || [];

  const scrollStrip = (dir: -1 | 1) => {
    stripRef.current?.scrollBy({ left: dir * 420, behavior: 'smooth' });
  };

  return (
    <motion.div {...VIEW_TRANSITION} className="space-y-12 pb-24 sm:space-y-14">
      {/* 1. 电影宽银幕序幕 */}
      <section className="museum-card overflow-hidden rounded-[34px]">
        <div className="relative aspect-[16/9] max-h-[540px] min-h-[380px] w-full overflow-hidden bg-[var(--bg-media)] sm:aspect-[21/9]">
          <img
            src={wing.hero_image || wing.cover_url}
            alt={wing.title}
            className="h-full w-full object-cover"
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(10,18,28,0.08) 0%, rgba(10,18,28,0.22) 48%, rgba(10,16,24,0.82) 100%)',
            }}
          />

          <div className="absolute inset-x-6 bottom-6 flex flex-col justify-between gap-5 sm:inset-x-10 sm:bottom-9 lg:flex-row lg:items-end">
            <div className="max-w-2xl text-white">
              <p className="font-mono-code text-[11px] uppercase tracking-[0.22em] text-sky-200/90">
                {wing.number} · {wing.en}
              </p>
              <h1 className="font-editorial mt-2 text-[32px] font-semibold leading-tight sm:text-[46px]">
                {wing.title}
              </h1>
              <p className="mt-2 text-[14px] leading-relaxed text-white/85">{wing.preface}</p>
            </div>

            <motion.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => playTrackById(walk?.filmstrip_track_id || firstTrackId)}
              className="btn-gold inline-flex shrink-0 items-center gap-2.5 self-start rounded-full px-5 py-3 text-[13px] font-semibold lg:self-end"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>聆听 Daniel Pemberton 原声</span>
            </motion.button>
          </div>
        </div>
      </section>

      {/* 1.5 《挽救计划》4K Ultra HD 蓝光限量铁盒与抽盘检视 */}
      <section className="space-y-6">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono-code text-[11px] uppercase tracking-[0.2em] text-[var(--ink-muted)]">
              4K ULTRA HD STEELBOOK · COLLECTOR EDITION
            </p>
            <h2 className="font-editorial mt-1 text-[28px] font-semibold text-[var(--ink-primary)] sm:text-[32px]">
              《挽救计划》4K 蓝光铁盒与实体抽盘
            </h2>
          </div>
          <p className="text-[13px] text-[var(--ink-secondary)]">
            点击「抽出 4K 蓝光盘」即可让光盘从拉丝钛合金铁盒中滑出，360° 检视湛蓝激光数据层。
          </p>
        </div>
        <PhysicalVaultStage filterWing="project-hail-mary" compact />
      </section>

      {/* 1.8 《挽救计划》关联 NASA 硬科幻真实 3D 模型（舱外宇航服 / 韦布红外望远镜 / 贝努小行星） */}
      <section className="space-y-6">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono-code text-[11px] uppercase tracking-[0.2em] text-[var(--ink-muted)]">
              HARD SCI-FI 3D MODELS · NASA OFFICIAL GLB
            </p>
            <h2 className="font-editorial mt-1 text-[28px] font-semibold text-[var(--ink-primary)] sm:text-[32px]">
              深空宇航员、韦布望远镜与小行星三维模型
            </h2>
          </div>
          <p className="text-[13px] text-[var(--ink-secondary)]">
            拖拽旋转细赏 NASA 官方 EVA 宇航服、18 面镀金蜂窝主镜韦布望远镜与激光雷达测绘小行星贝努。
          </p>
        </div>
        <CosmicModelStage filterWing="project-hail-mary" compact />
      </section>

      {/* 2. 电影策展手记 */}
      {walk && walk.essays.length > 0 && (
        <section className="space-y-6">
          <div>
            <p className="font-mono-code text-[11px] uppercase tracking-[0.2em] text-[var(--ink-muted)]">
              PRODUCTION ESSAYS
            </p>
            <h2 className="font-editorial mt-1 text-[28px] font-semibold text-[var(--ink-primary)] sm:text-[32px]">
              实拍美学、实体木偶与深空配乐
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            {walk.essays.map((essay) => (
              <article
                key={essay.num}
                className="museum-card flex flex-col justify-between rounded-[26px] p-6"
              >
                <div>
                  <span className="font-mono-code text-[11px] text-[var(--accent-cerulean)]">
                    {essay.num}
                  </span>
                  <h3 className="font-editorial mt-2 text-[22px] font-semibold text-[var(--ink-primary)]">
                    {essay.title}
                  </h3>
                  <p className="mt-3 text-[13.5px] leading-[1.8] text-[var(--ink-secondary)]">
                    {essay.body}
                  </p>
                </div>

                {essay.track_id && (
                  <button
                    type="button"
                    onClick={() => playTrackById(essay.track_id!)}
                    className="mt-5 inline-flex items-center gap-2 self-start rounded-full border border-[var(--hairline-strong)] bg-[var(--bg-canvas)] px-3.5 py-1.5 text-[12px] font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--accent-cerulean)]"
                  >
                    <Volume2 className="h-3.5 w-3.5 text-[var(--accent-cerulean)]" />
                    <span>{essay.track_label || '试听对应原声'}</span>
                  </button>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {/* 3. 片场实拍 vs 终版成片对照 */}
      {walk && walk.comparison_pairs.length > 0 && (
        <section className="space-y-6">
          <div>
            <p className="font-mono-code text-[11px] uppercase tracking-[0.2em] text-[var(--ink-muted)]">
              VFX &amp; PRACTICAL BREAKDOWN
            </p>
            <h2 className="font-editorial mt-1 text-[28px] font-semibold text-[var(--ink-primary)] sm:text-[32px]">
              片场实拍与 Framestore 终版视效对照
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6">
            {walk.comparison_pairs.map((pair) => (
              <BeforeAfterSlider key={pair.id} pair={pair} spoilerGate={spoilerGate} />
            ))}
          </div>
        </section>
      )}

      {/* 4. Adrian 色彩脚本电影灯箱横轨 */}
      {filmstrip.length > 0 && (
        <section className="space-y-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono-code text-[11px] uppercase tracking-[0.2em] text-[var(--ink-muted)]">
                COLOR SCRIPT FILMSTRIP
              </p>
              <h2 className="font-editorial mt-1 text-[28px] font-semibold text-[var(--ink-primary)] sm:text-[32px]">
                色彩脚本灯箱长廊
              </h2>
            </div>

            <div className="flex items-center gap-2">
              {walk?.filmstrip_track_id && (
                <button
                  type="button"
                  onClick={() => playTrackById(walk.filmstrip_track_id!)}
                  className="liquid-glass mr-1 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[12px] font-medium text-[var(--ink-primary)]"
                >
                  <Film className="h-3.5 w-3.5 text-[var(--accent-cerulean)]" />
                  <span>配乐巡览</span>
                </button>
              )}
              <button
                type="button"
                aria-label="向左滚动灯箱"
                onClick={() => scrollStrip(-1)}
                className="liquid-glass flex h-9 w-9 items-center justify-center rounded-full text-[var(--ink-primary)]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="向右滚动灯箱"
                onClick={() => scrollStrip(1)}
                className="liquid-glass flex h-9 w-9 items-center justify-center rounded-full text-[var(--ink-primary)]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div
            ref={stripRef}
            className="-mx-2 flex snap-x snap-mandatory gap-4 overflow-x-auto px-2 pb-3 pt-1"
            style={{ scrollbarWidth: 'none' }}
          >
            {filmstrip.map((frame, i) => {
              const locked = isSpoilerLocked(frame.spoiler_level, spoilerGate);
              return (
                <motion.article
                  key={frame.id}
                  whileHover={{ y: -4 }}
                  onClick={() => onSelectExhibit(frame, filmstrip)}
                  className="museum-card group w-[300px] shrink-0 cursor-pointer snap-start overflow-hidden rounded-[22px] sm:w-[340px]"
                >
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-[var(--bg-media)]">
                    <img
                      src={frame.thumb_url || frame.url}
                      alt={frame.title}
                      loading="lazy"
                      className={`h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05] ${
                        locked ? 'spoiler-blur' : ''
                      }`}
                    />
                    <span className="liquid-glass font-mono-code absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-[10px] text-[var(--ink-primary)]">
                      FRAME {String(i + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <div className="p-4">
                    <h4 className="line-clamp-1 text-[13.5px] font-medium text-[var(--ink-primary)]">
                      {locked ? `进阶剧情帧 · ${frame.spoiler_level}` : frame.title}
                    </h4>
                    <p className="mt-1 truncate text-[11px] text-[var(--ink-muted)]">
                      {frame.author || 'Visual Development'}
                    </p>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </section>
      )}

      {/* 5. 完整电影馆藏网格 */}
      <section className="space-y-5">
        <div>
          <p className="font-mono-code text-[11px] uppercase tracking-[0.2em] text-[var(--ink-muted)]">
            COMPLETE ARCHIVE
          </p>
          <h2 className="font-editorial mt-1 text-[28px] font-semibold text-[var(--ink-primary)] sm:text-[32px]">
            全部 IMAX 档案、幕后影像与天文档案
          </h2>
        </div>

        <ExhibitGalleryGrid
          rooms={wing.rooms}
          exhibits={wing.exhibits}
          spoilerGate={spoilerGate}
          onSelectExhibit={onSelectExhibit}
          favoriteIds={favoriteIds}
          onToggleFavorite={onToggleFavorite}
        />
      </section>
    </motion.div>
  );
};
