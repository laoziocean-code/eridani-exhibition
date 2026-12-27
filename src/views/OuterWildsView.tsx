import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { BookOpen, Compass, ExternalLink, Play, Volume2 } from 'lucide-react';
import type { Exhibit, OuterWildsWing, SpoilerCode } from '../types/exhibition';
import { CARD_ITEM, STAGGER_GRID, VIEW_TRANSITION } from '../lib/motion';
import { useAudio } from '../lib/AudioContext';
import { BeforeAfterSlider } from '../components/BeforeAfterSlider';
import { ExhibitGalleryGrid } from '../components/ExhibitGalleryGrid';
import { PhysicalVaultStage } from '../components/PhysicalVaultStage';
import { CosmicModelStage } from '../components/CosmicModelStage';

interface OuterWildsViewProps {
  wing: OuterWildsWing;
  spoilerGate: SpoilerCode;
  onSelectExhibit: (exhibit: Exhibit, list: Exhibit[]) => void;
  favoriteIds?: string[];
  onToggleFavorite?: (exhibitId: string) => void;
}

export const OuterWildsView: React.FC<OuterWildsViewProps> = ({
  wing,
  spoilerGate,
  onSelectExhibit,
  favoriteIds,
  onToggleFavorite,
}) => {
  const { playTrackById } = useAudio();
  const [selectedRoomId, setSelectedRoomId] = useState<string>('all');
  const galleryRef = useRef<HTMLDivElement | null>(null);

  const walk = wing.curated_walk;

  const jumpToRoom = (roomId: string) => {
    setSelectedRoomId(roomId);
    galleryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const openArtbook = () => {
    if (!walk?.artbook) return;
    const found = wing.exhibits.find((e) => e.id === walk.artbook?.exhibit_id);
    if (found) {
      onSelectExhibit(found, [found]);
    } else {
      window.open(walk.artbook.pdf_url, '_blank', 'noopener');
    }
  };

  return (
    <motion.div {...VIEW_TRANSITION} className="space-y-12 pb-24 sm:space-y-14">
      {/* 1. 展厅宽幅序幕 */}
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
                'linear-gradient(180deg, rgba(20,16,12,0.08) 0%, rgba(20,16,12,0.22) 50%, rgba(18,15,12,0.82) 100%)',
            }}
          />

          <div className="absolute inset-x-6 bottom-6 flex flex-col justify-between gap-5 sm:inset-x-10 sm:bottom-9 lg:flex-row lg:items-end">
            <div className="max-w-2xl text-white">
              <p className="font-mono-code text-[11px] uppercase tracking-[0.22em] text-[var(--ink-secondary)]">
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
              onClick={() => playTrackById('outer-wilds-track-01')}
              className="btn-gold inline-flex shrink-0 items-center gap-2.5 self-start rounded-full px-5 py-3 text-[13px] font-semibold lg:self-end"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>聆听《Timber Hearth》</span>
            </motion.button>
          </div>
        </div>
      </section>

      {/* 1.5 《星际拓荒》3D 实体卡带与光学碟片典藏台 */}
      <section className="space-y-6">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono-code text-[11px] uppercase tracking-[0.2em] text-[var(--ink-muted)]">
              PHYSICAL MEDIA · CARTRIDGE &amp; OPTICAL DISC
            </p>
            <h2 className="font-editorial mt-1 text-[28px] font-semibold text-[var(--ink-primary)] sm:text-[32px]">
              实体卡带与五周年光学碟片检视
            </h2>
          </div>
          <p className="text-[13px] text-[var(--ink-secondary)]">
            翻转卡带可见 24K 镀金金手指触点，翻转光盘可赏实时薄膜干涉彩虹衍射。
          </p>
        </div>
        <PhysicalVaultStage filterWing="outer-wilds" compact />
      </section>

      {/* 1.8 《星际拓荒》关联真实 3D 模型陈列（登月舱飞船原型 / 旅行者号 / 8mm 胶片投影仪 / 梦境提灯） */}
      <section className="space-y-6">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono-code text-[11px] uppercase tracking-[0.2em] text-[var(--ink-muted)]">
              INTERACTIVE 3D ARTIFACTS · DRAG TO INSPECT
            </p>
            <h2 className="font-editorial mt-1 text-[28px] font-semibold text-[var(--ink-primary)] sm:text-[32px]">
              星际探索三维器物与航天器模型
            </h2>
          </div>
          <p className="text-[13px] text-[var(--ink-secondary)]">
            360° 拖动欣赏阿波罗登月舱原型、旅行者号探测器以及《眼之回响》同款 8mm 胶片投影仪与黄铜提灯。
          </p>
        </div>
        <CosmicModelStage filterWing="outer-wilds" compact />
      </section>

      {/* 2. 策展手记（杂志双栏 + 配乐试听） */}
      {walk && walk.essays.length > 0 && (
        <section className="space-y-6">
          <div>
            <p className="font-mono-code text-[11px] uppercase tracking-[0.2em] text-[var(--ink-muted)]">
              CURATORIAL NOTES
            </p>
            <h2 className="font-editorial mt-1 text-[28px] font-semibold text-[var(--ink-primary)] sm:text-[32px]">
              策展手记与声景对位
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            {walk.essays.map((essay) => (
              <article
                key={essay.num}
                className="museum-card flex flex-col justify-between rounded-[26px] p-6"
              >
                <div>
                  <span className="font-mono-code text-[11px] text-[var(--accent-amber)]">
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
                    className="mt-5 inline-flex items-center gap-2 self-start rounded-full border border-[var(--hairline-strong)] bg-[var(--bg-canvas)] px-3.5 py-1.5 text-[12px] font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--accent-amber)]"
                  >
                    <Volume2 className="h-3.5 w-3.5 text-[var(--accent-amber)]" />
                    <span>{essay.track_label || '试听对应原声'}</span>
                  </button>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {/* 3. 微型太阳系星球明信片廊 */}
      {walk && walk.world_postcards.length > 0 && (
        <section className="space-y-6">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono-code text-[11px] uppercase tracking-[0.2em] text-[var(--ink-muted)]">
                SOLAR SYSTEM POSTCARDS
              </p>
              <h2 className="font-editorial mt-1 text-[28px] font-semibold text-[var(--ink-primary)] sm:text-[32px]">
                微型太阳系巡礼
              </h2>
            </div>
            <p className="text-[13px] text-[var(--ink-secondary)]">
              点击任意星球即可筛看该世界馆藏，或直接播放星球专属配乐。
            </p>
          </div>

          <motion.div
            variants={STAGGER_GRID}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.1 }}
            className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
          >
            {walk.world_postcards.map((card) => (
              <motion.article
                key={card.room_id}
                variants={CARD_ITEM}
                whileHover={{ y: -5 }}
                className="museum-card group overflow-hidden rounded-[26px]"
              >
                <div
                  onClick={() => jumpToRoom(card.room_id)}
                  className="relative aspect-[16/10] cursor-pointer overflow-hidden bg-[var(--bg-media)]"
                >
                  <img
                    src={card.exhibit?.thumb_url || card.exhibit?.url}
                    alt={card.zh_name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                  />
                  <span className="liquid-glass font-mono-code absolute left-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-medium text-[var(--ink-primary)]">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ background: card.palette }}
                    />
                    <span>{card.roman}</span>
                  </span>
                </div>

                <div className="p-5">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-editorial text-[22px] font-semibold text-[var(--ink-primary)]">
                      {card.zh_name}
                    </h3>
                    <span className="font-mono-code text-[10px] tracking-widest text-[var(--ink-muted)]">
                      {card.en_name}
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                    {card.blurb}
                  </p>
                  <div className="mt-4 flex items-center justify-between border-t border-[var(--hairline)] pt-3.5">
                    <button
                      type="button"
                      onClick={() => jumpToRoom(card.room_id)}
                      className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--ink-primary)] hover:text-[var(--accent-amber)]"
                    >
                      <Compass className="h-3.5 w-3.5" />
                      <span>查看 {card.count} 件档案</span>
                    </button>
                    {card.rec_track_id && (
                      <button
                        type="button"
                        onClick={() => playTrackById(card.rec_track_id!)}
                        className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-[11px] font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--accent-amber-soft)]"
                      >
                        <Play className="h-3 w-3 fill-current text-[var(--accent-amber)]" />
                        <span>配乐</span>
                      </button>
                    )}
                  </div>
                </div>
              </motion.article>
            ))}
          </motion.div>
        </section>
      )}

      {/* 4. 开发演进与概念对照 */}
      {walk && walk.comparison_pairs.length > 0 && (
        <section className="space-y-6">
          <div>
            <p className="font-mono-code text-[11px] uppercase tracking-[0.2em] text-[var(--ink-muted)]">
              DEVELOPMENT EVOLUTION
            </p>
            <h2 className="font-editorial mt-1 text-[28px] font-semibold text-[var(--ink-primary)] sm:text-[32px]">
              从早期手稿到终版星系
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6">
            {walk.comparison_pairs.map((pair) => (
              <BeforeAfterSlider key={pair.id} pair={pair} spoilerGate={spoilerGate} />
            ))}
          </div>
        </section>
      )}

      {/* 5. 官方美术设定集典藏展位 */}
      {walk?.artbook && (
        <section className="museum-card overflow-hidden rounded-[30px] p-6 sm:p-8">
          <div className="flex flex-col items-start gap-7 md:flex-row md:items-center">
            {walk.artbook.cover_url && (
              <img
                src={walk.artbook.cover_url}
                alt={walk.artbook.title}
                loading="lazy"
                className="h-44 w-32 shrink-0 rounded-2xl object-cover shadow-md"
              />
            )}
            <div className="flex-1">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.18em] text-[var(--accent-amber)]">
                <BookOpen className="h-3.5 w-3.5" />
                <span>ARCHIVAL ARTBOOK · {walk.artbook.size_str || 'PDF'}</span>
              </div>
              <h3 className="font-editorial mt-2 text-[26px] font-semibold text-[var(--ink-primary)]">
                {walk.artbook.title}
              </h3>
              <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">
                {walk.artbook.desc}
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={openArtbook}
                  className="liquid-glass inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[12.5px] font-medium text-[var(--ink-primary)] transition-transform hover:scale-[1.02]"
                >
                  <BookOpen className="h-4 w-4 text-[var(--accent-amber)]" />
                  <span>打开精装实体翻页画册</span>
                </button>
                <a
                  href={walk.artbook.pdf_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] px-4 py-2.5 text-[12.5px] font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)]"
                >
                  <span>独立窗口打开原件</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 6. 完整馆藏档案网格 */}
      <div ref={galleryRef} className="scroll-mt-24 space-y-5">
        <div>
          <p className="font-mono-code text-[11px] uppercase tracking-[0.2em] text-[var(--ink-muted)]">
            COMPLETE ARCHIVE
          </p>
          <h2 className="font-editorial mt-1 text-[28px] font-semibold text-[var(--ink-primary)] sm:text-[32px]">
            全部馆藏档案
          </h2>
        </div>
        <ExhibitGalleryGrid
          rooms={wing.rooms}
          exhibits={wing.exhibits}
          spoilerGate={spoilerGate}
          initialRoomId={selectedRoomId}
          onSelectExhibit={onSelectExhibit}
          favoriteIds={favoriteIds}
          onToggleFavorite={onToggleFavorite}
        />
      </div>
    </motion.div>
  );
};
