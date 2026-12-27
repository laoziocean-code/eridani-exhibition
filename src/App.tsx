import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import Lenis from 'lenis';
import { Keyboard, Sparkles, X } from 'lucide-react';
import type { Exhibit, MuseumManifest, SpoilerCode, WingId } from './types/exhibition';
import { AudioProvider } from './lib/AudioContext';
import { APPLE_EASE } from './lib/motion';
import { isSpoilerLocked } from './lib/spoiler';
import { LiquidGlassDefs } from './components/LiquidGlassDefs';
import { AmbientBackdrop } from './components/AmbientBackdrop';
import { FloatingHeader } from './components/FloatingHeader';
import { AudioDock } from './components/AudioDock';
import { LightboxModal } from './components/LightboxModal';
import { TicketModal } from './components/TicketModal';
import { DanmakuOverlay, type DanmakuDensity } from './components/DanmakuOverlay';
import { ObservatoryView } from './views/ObservatoryView';
import { OuterWildsView } from './views/OuterWildsView';
import { ProjectHailMaryView } from './views/ProjectHailMaryView';
import { ConvergenceView } from './views/ConvergenceView';

const FAV_STORAGE_KEY = 'eridani.favorites.v1';

const WISH_LINES = [
  '✦ 流星划过 40 Eridani：愿你在 22 分钟的循环里，总能听见营火旁的琴声。',
  '✦ 来自天仓五的回响：Fist my bump! 科学和友谊会照亮 12 光年的暗夜。',
  '✦ 98 BPM 的宇宙共振：每一颗掠过穹顶的流星，都是另一个星系发来的信号。',
  '✦ 许愿已送达波江座：好奇心是我们回应宇宙沉默的最好方式。',
];

const SHORTCUT_ITEMS: { key: string; desc: string }[] = [
  { key: '1 - 4', desc: '切换展厅（序厅 / 星际拓荒 / 挽救计划 / 信号交汇）' },
  { key: 'D', desc: '切换评论弹幕密度（微风 → 星海 → 隐藏）' },
  { key: 'M', desc: '召唤极光夜空流星雨并点亮星语' },
  { key: 'R', desc: '星海偶遇：随机跃迁至一件馆藏珍品' },
  { key: '← / →', desc: '在高清灯箱或 3D 舞台中翻阅上一件 / 下一件' },
  { key: '?', desc: '打开 / 关闭本快捷键小抄' },
];

function loadFavorites(): string[] {
  try {
    const raw = window.localStorage.getItem(FAV_STORAGE_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export const App: React.FC = () => {
  const [manifest, setManifest] = useState<MuseumManifest | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [activeWing, setActiveWing] = useState<WingId>('observatory');
  const [spoilerGate, setSpoilerGate] = useState<SpoilerCode>('S0');
  const [ticketOpen, setTicketOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const [lightboxExhibit, setLightboxExhibit] = useState<Exhibit | null>(null);
  const [lightboxList, setLightboxList] = useState<Exhibit[]>([]);

  // 弹幕与观展收藏状态
  const [danmakuDensity, setDanmakuDensity] = useState<DanmakuDensity>('gentle');
  const [composerOpen, setComposerOpen] = useState(false);
  const [composerPreset, setComposerPreset] = useState('');
  const [userDanmakuCount, setUserDanmakuCount] = useState(0);
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => loadFavorites());

  // 轻提示星语 Toast
  const [toastText, setToastText] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const wishCursorRef = useRef(0);

  const lenisRef = useRef<Lenis | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastText(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastText(null), 3600);
  }, []);

  // 初始化 Apple 级惯性丝滑滚屏 (Lenis)
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.6,
    });
    lenisRef.current = lenis;

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = window.requestAnimationFrame(raf);
    };
    rafId = window.requestAnimationFrame(raf);

    return () => {
      window.cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // 打开模态弹窗时暂停后台滚屏
  useEffect(() => {
    if (lightboxExhibit || ticketOpen || composerOpen || shortcutsOpen) {
      lenisRef.current?.stop();
    } else {
      lenisRef.current?.start();
    }
  }, [lightboxExhibit, ticketOpen, composerOpen, shortcutsOpen]);

  useEffect(() => {
    document.documentElement.dataset.wing = activeWing;
  }, [activeWing]);

  // 加载馆藏编目数据（优先 /api/manifest，纯静态环境自动回退至 /manifest.demo.json）
  const loadManifest = useCallback(async () => {
    setError(null);
    const tryFetch = async (url: string): Promise<MuseumManifest | null> => {
      try {
        const res = await fetch(url);
        if (!res.ok) return null;
        const ct = res.headers.get('content-type') || '';
        if (!ct.includes('json')) return null;
        return (await res.json()) as MuseumManifest;
      } catch {
        return null;
      }
    };

    const data =
      (await tryFetch('/api/manifest')) || (await tryFetch('/manifest.demo.json'));
    if (data) {
      setManifest(data);
    } else {
      setError('未能加载馆藏编目或演示数据');
    }
  }, []);

  useEffect(() => {
    void loadManifest();
  }, [loadManifest]);

  const handleSelectWing = useCallback((wing: WingId) => {
    setActiveWing(wing);
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo({ top: 0 });
    }
  }, []);

  const handleSelectExhibit = useCallback((exhibit: Exhibit, list: Exhibit[]) => {
    setLightboxExhibit(exhibit);
    setLightboxList(list);
  }, []);

  const handleToggleFavorite = useCallback((exhibitId: string) => {
    setFavoriteIds((prev) => {
      const exists = prev.includes(exhibitId);
      const next = exists ? prev.filter((id) => id !== exhibitId) : [exhibitId, ...prev];
      try {
        window.localStorage.setItem(FAV_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // 忽略隐私模式
      }
      return next;
    });
  }, []);

  const handleCycleDanmaku = useCallback(() => {
    setDanmakuDensity((prev) => {
      const next: DanmakuDensity =
        prev === 'gentle' ? 'rich' : prev === 'rich' ? 'off' : 'gentle';
      const label =
        next === 'gentle'
          ? '评论弹幕：微风模式（克制漂浮）'
          : next === 'rich'
            ? '评论弹幕：星海模式（热闹共鸣）'
            : '评论弹幕已收起，随时按 D 重新开启';
      showToast(label);
      return next;
    });
  }, [showToast]);

  const handleOpenComposer = useCallback((preset = '') => {
    setComposerPreset(preset);
    setComposerOpen(true);
  }, []);

  const handleWishMeteor = useCallback(() => {
    window.dispatchEvent(new CustomEvent('eridani:wish-meteor', { detail: { count: 4 } }));
    const line = WISH_LINES[wishCursorRef.current % WISH_LINES.length];
    wishCursorRef.current += 1;
    showToast(line);
  }, [showToast]);

  // 汇集全馆可安全观展的藏品池，用于「星海偶遇」随机跃迁
  const allSafeExhibits = useMemo(() => {
    if (!manifest) return [];
    const all = [
      ...manifest.wings['outer-wilds'].exhibits,
      ...manifest.wings['project-hail-mary'].exhibits,
      ...manifest.wings.convergence.exhibits,
    ];
    return all.filter((ex) => !isSpoilerLocked(ex.spoiler_level, spoilerGate));
  }, [manifest, spoilerGate]);

  const handleRandomEncounter = useCallback(() => {
    if (allSafeExhibits.length === 0) return;
    const pick = allSafeExhibits[Math.floor(Math.random() * allSafeExhibits.length)];
    window.dispatchEvent(new CustomEvent('eridani:wish-meteor', { detail: { count: 2 } }));
    setLightboxExhibit(pick);
    setLightboxList(allSafeExhibits);
    showToast(`✦ 星海偶遇：《${pick.title.slice(0, 24)}》`);
  }, [allSafeExhibits, showToast]);

  // 全局桌面展馆快捷键（1-4 切展厅，D 弹幕，M 许愿流星，R 随机偶遇，? 快捷键说明）
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === 'Escape') {
        if (composerOpen) setComposerOpen(false);
        else if (shortcutsOpen) setShortcutsOpen(false);
        return;
      }

      if (lightboxExhibit || composerOpen) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === '1') handleSelectWing('observatory');
      else if (e.key === '2') handleSelectWing('outer-wilds');
      else if (e.key === '3') handleSelectWing('project-hail-mary');
      else if (e.key === '4') handleSelectWing('convergence');
      else if (e.key.toLowerCase() === 'd') handleCycleDanmaku();
      else if (e.key.toLowerCase() === 'm') handleWishMeteor();
      else if (e.key.toLowerCase() === 'r') handleRandomEncounter();
      else if (e.key === '?' || e.key === '/') {
        e.preventDefault();
        setShortcutsOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    handleSelectWing,
    handleCycleDanmaku,
    handleWishMeteor,
    handleRandomEncounter,
    lightboxExhibit,
    composerOpen,
    shortcutsOpen,
  ]);

  if (error) {
    return (
      <div className="relative flex min-h-screen items-center justify-center px-6">
        <AmbientBackdrop />
        <div className="museum-card relative z-10 max-w-md rounded-[28px] p-8 text-center">
          <h1 className="font-editorial text-[26px] font-semibold text-[var(--ink-primary)]">
            未能连接馆藏服务
          </h1>
          <p className="mt-2 text-[13px] text-[var(--ink-secondary)]">{error}</p>
          <button
            type="button"
            onClick={() => void loadManifest()}
            className="btn-gold mt-5 rounded-full px-6 py-2.5 text-[13px] font-semibold"
          >
            重新加载编目
          </button>
        </div>
      </div>
    );
  }

  if (!manifest) {
    return (
      <div className="relative flex min-h-screen flex-col items-center justify-center gap-4 px-6">
        <AmbientBackdrop />
        <div className="relative z-10 h-10 w-10 animate-spin rounded-full border-2 border-[var(--hairline-strong)] border-t-[var(--wing-accent)]" />
        <p className="font-editorial relative z-10 text-[18px] text-[var(--ink-secondary)]">
          正在策展《去波江座》声画档案…
        </p>
      </div>
    );
  }

  const activeBackdropArt =
    activeWing === 'outer-wilds'
      ? manifest.wings['outer-wilds'].hero_image
      : activeWing === 'project-hail-mary'
        ? manifest.wings['project-hail-mary'].hero_image
        : activeWing === 'convergence'
          ? manifest.wings.convergence.hero_image || manifest.wings.convergence.cover_url
          : '/curated/eridani_aurora_hero.jpg';

  return (
    <AudioProvider tracks={manifest.all_tracks}>
      <LiquidGlassDefs />
      <AmbientBackdrop activeWing={activeWing} artUrl={activeBackdropArt} />

      <FloatingHeader
        activeWing={activeWing}
        onSelectWing={handleSelectWing}
        spoilerGate={spoilerGate}
        onChangeSpoiler={setSpoilerGate}
        onOpenTicket={() => setTicketOpen(true)}
        danmakuDensity={danmakuDensity}
        onCycleDanmaku={handleCycleDanmaku}
        onOpenDanmakuComposer={() => handleOpenComposer('')}
        onWishMeteor={handleWishMeteor}
        onRandomEncounter={handleRandomEncounter}
        onToggleShortcuts={() => setShortcutsOpen((v) => !v)}
        favoriteCount={favoriteIds.length}
      />

      {/* 全馆观众/玩家星海评论弹幕层 */}
      <DanmakuOverlay
        comments={manifest.wings.convergence.comments}
        activeWing={activeWing}
        density={danmakuDensity}
        composerOpen={composerOpen}
        composerPreset={composerPreset}
        onCloseComposer={() => setComposerOpen(false)}
        onUserCountChange={setUserDanmakuCount}
      />

      <main className="relative z-10 mx-auto max-w-[1360px] px-4 pt-24 sm:px-7 sm:pt-28">
        <AnimatePresence mode="wait">
          {activeWing === 'observatory' && (
            <ObservatoryView
              key="observatory"
              manifest={manifest}
              spoilerGate={spoilerGate}
              onChangeSpoiler={setSpoilerGate}
              onSelectWing={handleSelectWing}
              onSelectExhibit={handleSelectExhibit}
              onRandomEncounter={handleRandomEncounter}
            />
          )}

          {activeWing === 'outer-wilds' && (
            <OuterWildsView
              key="outer-wilds"
              wing={manifest.wings['outer-wilds']}
              spoilerGate={spoilerGate}
              onSelectExhibit={handleSelectExhibit}
              favoriteIds={favoriteIds}
              onToggleFavorite={handleToggleFavorite}
            />
          )}

          {activeWing === 'project-hail-mary' && (
            <ProjectHailMaryView
              key="project-hail-mary"
              wing={manifest.wings['project-hail-mary']}
              spoilerGate={spoilerGate}
              onSelectExhibit={handleSelectExhibit}
              favoriteIds={favoriteIds}
              onToggleFavorite={handleToggleFavorite}
            />
          )}

          {activeWing === 'convergence' && (
            <ConvergenceView
              key="convergence"
              wing={manifest.wings.convergence}
              onSelectExhibit={handleSelectExhibit}
              favoriteIds={favoriteIds}
              onToggleFavorite={handleToggleFavorite}
              onQuickDanmaku={handleOpenComposer}
            />
          )}
        </AnimatePresence>
      </main>

      <AudioDock
        spoilerGate={spoilerGate}
        onJumpToConvergence={() => handleSelectWing('convergence')}
      />

      <LightboxModal
        exhibit={lightboxExhibit}
        list={lightboxList}
        onClose={() => setLightboxExhibit(null)}
        onChange={(next) => setLightboxExhibit(next)}
        favoriteIds={favoriteIds}
        onToggleFavorite={handleToggleFavorite}
        onQuickDanmaku={(preset) => {
          setLightboxExhibit(null);
          handleOpenComposer(preset);
        }}
      />

      <TicketModal
        open={ticketOpen}
        onClose={() => setTicketOpen(false)}
        totalExhibits={manifest.museum.total_exhibits}
        totalTracks={manifest.museum.total_tracks}
        favoriteCount={favoriteIds.length}
        danmakuCount={userDanmakuCount}
      />

      {/* 快捷键小抄浮窗 */}
      <AnimatePresence>
        {shortcutsOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShortcutsOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-md"
          >
            <motion.div
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.97 }}
              transition={{ duration: 0.25, ease: APPLE_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="liquid-glass liquid-glass-strong w-full max-w-[460px] rounded-[28px] p-6"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Keyboard className="h-4 w-4 text-[var(--wing-accent)]" />
                  <h3 className="font-editorial text-[21px] font-semibold text-[var(--ink-primary)]">
                    展馆漫游快捷键
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShortcutsOpen(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--ink-secondary)] hover:bg-[var(--hairline)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-4 space-y-2">
                {SHORTCUT_ITEMS.map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-4 rounded-2xl border border-[var(--hairline)] bg-[var(--bg-subtle)] px-3.5 py-2.5"
                  >
                    <span className="text-[12.5px] text-[var(--ink-secondary)]">{item.desc}</span>
                    <kbd className="font-mono-code shrink-0 rounded-lg border border-[var(--hairline-strong)] bg-[#0b1320]/70 px-2 py-0.5 text-[11px] font-semibold text-[var(--ink-primary)]">
                      {item.key}
                    </kbd>
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 底部星语轻提示 Toast */}
      <AnimatePresence>
        {toastText && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.28, ease: APPLE_EASE }}
            className="pointer-events-none fixed bottom-24 left-1/2 z-50 -translate-x-1/2 px-4"
          >
            <div className="liquid-glass liquid-glass-strong inline-flex max-w-[90vw] items-center gap-2 rounded-full border-[var(--hairline-strong)] px-4 py-2 text-[12.5px] font-medium text-[var(--ink-primary)] shadow-2xl">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[var(--wing-accent)]" />
              <span className="truncate">{toastText}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </AudioProvider>
  );
};

export default App;
