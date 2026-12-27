import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useTransform } from 'motion/react';
import { ArrowRight, Disc3, Play, Shield, Shuffle, Sparkles } from 'lucide-react';
import type { Exhibit, MuseumManifest, SpoilerCode, WingId } from '../types/exhibition';
import { APPLE_EASE, CARD_ITEM, STAGGER_GRID, VIEW_TRANSITION } from '../lib/motion';
import { isSpoilerLocked } from '../lib/spoiler';
import { useAudio } from '../lib/AudioContext';
import { PhysicalVaultStage } from '../components/PhysicalVaultStage';
import { CosmicModelStage } from '../components/CosmicModelStage';
import { EridaniLogo } from '../components/EridaniLogo';

interface ObservatoryViewProps {
  manifest: MuseumManifest;
  spoilerGate: SpoilerCode;
  onChangeSpoiler: (code: SpoilerCode) => void;
  onSelectWing: (wing: WingId) => void;
  onSelectExhibit: (exhibit: Exhibit, list: Exhibit[]) => void;
  onRandomEncounter?: () => void;
}

export const ObservatoryView: React.FC<ObservatoryViewProps> = ({
  manifest,
  spoilerGate,
  onChangeSpoiler,
  onSelectWing,
  onSelectExhibit,
  onRandomEncounter,
}) => {
  const { playTrackById, currentTrack, isPlaying, togglePlay } = useAudio();
  const heroRef = useRef<HTMLDivElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroImgY = useTransform(scrollYProgress, [0, 1], ['0%', '14%']);
  const heroImgScale = useTransform(scrollYProgress, [0, 1], [1.02, 1.09]);

  // 精选安全图作为宽银幕序厅轮播背景
  const heroSlides = useMemo(() => {
    const ow = manifest.wings['outer-wilds'];
    const phm = manifest.wings['project-hail-mary'];
    const conv = manifest.wings.convergence;
    return [
      {
        src: '/curated/eridani_aurora_hero.jpg',
        tag: 'CURATED EDITION · 40 ERIDANI AURORA',
        caption: '波江座极光双星交汇 · 声画典藏特展序幕',
        wing: 'convergence' as WingId,
      },
      {
        src: ow.hero_image,
        tag: 'GALLERY 01 · OUTER WILDS',
        caption: '炉边星营火与 22 分钟的微型太阳系',
        wing: 'outer-wilds' as WingId,
      },
      {
        src: '/curated/hail_mary_aurora_window.jpg',
        tag: 'GALLERY 02 · PROJECT HAIL MARY',
        caption: '12 光年外天仓五舷窗极光与希望核心',
        wing: 'project-hail-mary' as WingId,
      },
      {
        src: conv.hero_image || conv.cover_url,
        tag: 'SPECIAL EXHIBITION · CONVERGENCE',
        caption: 'Travelers × Amaze · 98 BPM A 大调信号交汇',
        wing: 'convergence' as WingId,
      },
    ].filter((s) => Boolean(s.src));
  }, [manifest]);

  const [slideIdx, setSlideIdx] = useState(0);

  useEffect(() => {
    if (heroSlides.length <= 1) return;
    const id = window.setInterval(() => {
      setSlideIdx((i) => (i + 1) % heroSlides.length);
    }, 7500);
    return () => window.clearInterval(id);
  }, [heroSlides.length]);

  const activeSlide = heroSlides[slideIdx] || heroSlides[0];

  const wingCards = useMemo(() => {
    const ow = manifest.wings['outer-wilds'];
    const phm = manifest.wings['project-hail-mary'];
    const conv = manifest.wings.convergence;
    return [
      {
        id: 'outer-wilds' as WingId,
        num: ow.number,
        title: '星际拓荒',
        subtitle: '22 分钟的微型太阳系与篝火信号',
        composer: ow.composer,
        count: `${ow.exhibits.length} 件展品 · ${ow.tracks.length} 首原声`,
        image: ow.hero_image || ow.cover_url,
        accent: 'var(--accent-amber)',
      },
      {
        id: 'project-hail-mary' as WingId,
        num: phm.number,
        title: '挽救计划',
        subtitle: '12 光年外天仓五、IMAX 实拍与异星友谊',
        composer: phm.composer,
        count: `${phm.exhibits.length} 件展品 · ${phm.tracks.length} 首原声`,
        image: phm.hero_image || phm.cover_url,
        accent: 'var(--accent-cerulean)',
      },
      {
        id: 'convergence' as WingId,
        num: conv.number,
        title: '信号交汇特展',
        subtitle: 'Travelers × Amaze 四幕声画与黑胶试听厅',
        composer: conv.composer,
        count: `${conv.acts.length} 幕声画 · ${conv.comments.length} 条星海共鸣`,
        image: conv.hero_image || conv.cover_url,
        accent: 'var(--wing-accent)',
      },
    ];
  }, [manifest]);

  const featuredSafe = useMemo(
    () => manifest.featured_exhibits.filter((ex) => !isSpoilerLocked(ex.spoiler_level, spoilerGate)),
    [manifest.featured_exhibits, spoilerGate]
  );

  const isMashupPlaying = currentTrack?.id === 'convergence-v7' && isPlaying;

  return (
    <motion.div {...VIEW_TRANSITION} className="space-y-12 pb-24 sm:space-y-14">
      {/* 1. Apple TV+ / 美术馆级电影宽银幕序厅 Hero */}
      <section ref={heroRef} className="pt-2">
        <div className="museum-card relative overflow-hidden rounded-[34px]">
          <div className="relative aspect-[16/10] max-h-[680px] min-h-[460px] w-full overflow-hidden bg-[var(--bg-media)] sm:aspect-[21/10]">
            <AnimatePresence mode="sync">
              {activeSlide && (
                <motion.img
                  key={activeSlide.src}
                  src={activeSlide.src}
                  alt={activeSlide.caption}
                  style={{ y: heroImgY, scale: heroImgScale }}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1.15, ease: APPLE_EASE }}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              )}
            </AnimatePresence>

            {/* 柔和通透渐变幕（仅护住文字可读，不压黑画面主体） */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(16,18,24,0.08) 0%, rgba(16,18,24,0.16) 45%, rgba(14,17,24,0.78) 100%)',
              }}
            />

            {/* 顶部当前画幅标识与轮播点 */}
            <div className="absolute inset-x-6 top-6 flex items-center justify-between gap-4 sm:inset-x-9 sm:top-8">
              <div className="liquid-glass inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[11px] font-medium text-[var(--ink-primary)]">
                <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--wing-accent)' }} />
                <span className="font-mono-code tracking-wider">{activeSlide?.tag}</span>
              </div>

              <div className="liquid-glass flex items-center gap-1.5 rounded-full px-3 py-2">
                {heroSlides.map((s, idx) => (
                  <button
                    key={s.tag}
                    type="button"
                    aria-label={`切换到第 ${idx + 1} 幕`}
                    onClick={() => setSlideIdx(idx)}
                    className="h-1.5 rounded-full transition-all duration-500"
                    style={{
                      width: idx === slideIdx ? 22 : 6,
                      background:
                        idx === slideIdx ? 'var(--ink-primary)' : 'var(--ink-muted)',
                      opacity: idx === slideIdx ? 0.9 : 0.4,
                    }}
                  />
                ))}
              </div>
            </div>

            {/* 底部策展标题与极简动作栏 */}
            <div className="absolute inset-x-6 bottom-6 flex flex-col justify-between gap-6 sm:inset-x-10 sm:bottom-9 lg:flex-row lg:items-end">
              <div className="max-w-2xl text-white">
                <div className="mb-3 flex items-center gap-3">
                  <EridaniLogo variant="seal" isPlaying={isPlaying} />
                  <p className="font-mono-code text-[11px] uppercase tracking-[0.24em] text-sky-100/80">
                    ERIDANI DIGITAL EXHIBITION · {manifest.museum.total_exhibits} EXHIBITS ·{' '}
                    {manifest.museum.total_tracks} TRACKS
                  </p>
                </div>
                <h1 className="font-editorial text-[36px] font-semibold leading-[1.08] tracking-tight sm:text-[54px]">
                  {manifest.museum.title}
                </h1>
                <p className="mt-2.5 max-w-xl text-[14px] leading-relaxed text-slate-100/85 sm:text-[15px]">
                  {manifest.museum.tagline}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    if (currentTrack?.id === 'convergence-v7') {
                      togglePlay();
                    } else {
                      playTrackById('convergence-v7');
                    }
                  }}
                  className="btn-gold inline-flex items-center gap-2.5 rounded-full px-5 py-3 text-[13px] font-semibold"
                >
                  {isMashupPlaying ? (
                    <Disc3 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Play className="h-4 w-4 fill-current" />
                  )}
                  <span>{isMashupPlaying ? '正在聆听 · 信号交汇' : '开启声画导览'}</span>
                </motion.button>

                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => onSelectWing('outer-wilds')}
                  className="liquid-glass inline-flex items-center gap-2 rounded-full px-5 py-3 text-[13px] font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--hairline-strong)]"
                >
                  <span>步入第一展厅</span>
                  <ArrowRight className="h-4 w-4 text-[var(--wing-accent)]" />
                </motion.button>

                {onRandomEncounter && (
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={onRandomEncounter}
                    title="随机跃迁至一件馆藏珍品（快捷键 R）"
                    className="liquid-glass inline-flex items-center gap-1.5 rounded-full px-4 py-3 text-[12.5px] font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--hairline-strong)] hover:text-[var(--ink-primary)]"
                  >
                    <Shuffle className="h-3.5 w-3.5" />
                    <span>星海偶遇</span>
                  </motion.button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 1.5 全馆 3D 实体典藏陈列柜（NSVault 风格：Switch 卡带 / 光学碟 / 4K 蓝光铁盒 / 黑胶封套） */}
      <section className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono-code text-[11px] uppercase tracking-[0.2em] text-[var(--ink-muted)]">
              PHYSICAL ARCHIVE VAULT · 3D INTERACTIVE
            </p>
            <h2 className="font-editorial mt-1.5 text-[30px] font-semibold tracking-tight text-[var(--ink-primary)] sm:text-[36px]">
              3D 实体典藏陈列柜
            </h2>
          </div>
          <p className="max-w-md text-[13px] leading-relaxed text-[var(--ink-secondary)]">
            360° 自由把玩《星际拓荒》Switch 卡带金手指与彩虹衍射光盘，以及《挽救计划》4K 蓝光限量铁盒抽盘检视。
          </p>
        </div>
        <PhysicalVaultStage />
      </section>

      {/* 1.8 星海真实 3D 模型馆（NASA 官方航天器 / 宇航服 / 韦布望远镜 / 复古 8mm 投影仪 / 梦境提灯） */}
      <section className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono-code text-[11px] uppercase tracking-[0.2em] text-[var(--ink-muted)]">
              3D SPACECRAFT &amp; ARTIFACT GALLERY · REAL MESH
            </p>
            <h2 className="font-editorial mt-1.5 text-[30px] font-semibold tracking-tight text-[var(--ink-primary)] sm:text-[36px]">
              星海三维模型博物馆
            </h2>
          </div>
          <p className="max-w-md text-[13px] leading-relaxed text-[var(--ink-secondary)]">
            收录 NASA 官方高精度航天器、舱外宇航员、韦布望远镜、黄铜天文浑仪星盘与 Poly Haven 2K 实物扫描模型，支持 360° 自由拖动与网格透视细赏。
          </p>
        </div>
        <CosmicModelStage />
      </section>

      {/* 2. 三大策展翼门户（Apple 标志性高留白画廊卡） */}
      <section className="space-y-7">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono-code text-[11px] uppercase tracking-[0.2em] text-[var(--ink-muted)]">
              EXHIBITION WINGS
            </p>
            <h2 className="font-editorial mt-1.5 text-[30px] font-semibold tracking-tight text-[var(--ink-primary)] sm:text-[36px]">
              三个展厅，两段深空回响
            </h2>
          </div>
          <p className="max-w-md text-[13px] leading-relaxed text-[var(--ink-secondary)]">
            从独立游戏的温暖松林篝火，到硬核科幻电影的 12 光年孤旅，最终在 98 BPM 的交汇特展合二为一。
          </p>
        </div>

        <motion.div
          variants={STAGGER_GRID}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.15 }}
          className="grid grid-cols-1 gap-6 lg:grid-cols-3"
        >
          {wingCards.map((card) => (
            <motion.button
              key={card.id}
              type="button"
              variants={CARD_ITEM}
              whileHover={{ y: -6 }}
              whileTap={{ scale: 0.99 }}
              onClick={() => onSelectWing(card.id)}
              className="museum-card group flex flex-col overflow-hidden rounded-[28px] text-left"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--bg-media)]">
                <img
                  src={card.image}
                  alt={card.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                />
                <span className="liquid-glass font-mono-code absolute left-4 top-4 rounded-full px-3 py-1 text-[10px] font-medium tracking-wider text-[var(--ink-primary)]">
                  {card.num}
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ background: card.accent }}
                    />
                    <span className="font-mono-code text-[11px] text-[var(--ink-muted)]">
                      {card.composer}
                    </span>
                  </div>
                  <h3 className="font-editorial mt-2 text-[26px] font-semibold text-[var(--ink-primary)]">
                    {card.title}
                  </h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                    {card.subtitle}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[var(--hairline)] pt-4">
                  <span className="font-mono-code text-[11px] text-[var(--ink-muted)]">
                    {card.count}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--ink-primary)] transition-transform duration-300 group-hover:translate-x-1">
                    <span>进入展厅</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            </motion.button>
          ))}
        </motion.div>
      </section>

      {/* 3. 馆长精选杂志画册拼贴墙（紧凑无边框满幅视觉冲击，点击任意画面直入高清灯箱） */}
      {featuredSafe.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="font-mono-code text-[11px] uppercase tracking-[0.2em] text-[var(--ink-muted)]">
                CURATOR&apos;S EDITORIAL WALL
              </p>
              <h2 className="font-editorial mt-1 text-[28px] font-semibold text-[var(--ink-primary)] sm:text-[32px]">
                精选典藏画册墙
              </h2>
            </div>
            <span className="font-mono-code hidden text-[11px] text-[var(--ink-muted)] sm:inline">
              点击任意画面进入高清沉浸灯箱 · {featuredSafe.length} 件馆长甄选
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-12 md:auto-rows-[190px]">
            {featuredSafe.slice(0, 7).map((ex, i) => {
              const spanClass =
                i === 0
                  ? 'col-span-2 md:col-span-6 md:row-span-2 min-h-[260px]'
                  : i === 1 || i === 2
                    ? 'md:col-span-3 min-h-[170px]'
                    : i === 3
                      ? 'col-span-2 md:col-span-6 min-h-[180px]'
                      : 'md:col-span-4 min-h-[190px]';
              return (
                <motion.article
                  key={ex.id}
                  whileHover={{ scale: 1.008 }}
                  onClick={() => onSelectExhibit(ex, featuredSafe)}
                  className={`group relative cursor-pointer overflow-hidden rounded-[22px] border border-[var(--hairline)] bg-[var(--bg-media)] shadow-sm transition-shadow duration-500 hover:shadow-2xl ${spanClass}`}
                >
                  <img
                    src={ex.thumb_url || ex.url}
                    alt={ex.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/82 via-black/32 to-transparent p-4 text-white">
                    <div className="flex items-center justify-between gap-2 text-[10px] text-white/75">
                      <span className="truncate">{ex.room_title}</span>
                      <span className="font-mono-code shrink-0">{ex.resolution}</span>
                    </div>
                    <h3
                      className={`mt-0.5 line-clamp-1 font-medium text-white ${
                        i === 0 ? 'font-editorial text-[22px]' : 'text-[13.5px]'
                      }`}
                    >
                      {ex.title}
                    </h3>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </section>
      )}

      {/* 4. 剧透分级观展导览条（礼貌、克制、一键切换） */}
      <section className="museum-card rounded-[28px] p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 text-[12px] font-medium text-[var(--ink-secondary)]">
              <Shield className="h-4 w-4" style={{ color: 'var(--wing-accent)' }} />
              <span>分级无剧透观展机制</span>
            </div>
            <h3 className="font-editorial mt-2 text-[24px] font-semibold text-[var(--ink-primary)]">
              按你的观影与通关进度，自由调节展品揭示深度
            </h3>
            <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
              两部作品最珍贵的体验都藏在未知之中。你可以保持 S0 安全观展，或随时解锁 S1–S3 查看完整幕后与结局手稿。
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {manifest.spoiler_levels.map((lv) => {
              const active = spoilerGate === lv.code;
              return (
                <button
                  key={lv.code}
                  type="button"
                  onClick={() => onChangeSpoiler(lv.code)}
                  className="rounded-2xl border px-4 py-3 text-left transition-all"
                  style={{
                    borderColor: active ? 'var(--wing-accent)' : 'var(--hairline)',
                    background: active ? 'var(--wing-accent-soft)' : 'rgba(11,19,32,0.45)',
                  }}
                >
                  <div className="font-mono-code text-[11px] font-semibold text-[var(--ink-primary)]">
                    {lv.code}
                  </div>
                  <div className="mt-0.5 text-[12px] font-medium text-[var(--ink-primary)]">
                    {lv.label}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </motion.div>
  );
};
