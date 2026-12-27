import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Keyboard,
  Maximize2,
  MessageSquare,
  MessageSquareOff,
  MessageSquarePlus,
  Minus,
  Shield,
  Shuffle,
  Sparkles,
  Ticket,
  X,
} from 'lucide-react';
import type { SpoilerCode, WingId } from '../types/exhibition';
import type { DanmakuDensity } from './DanmakuOverlay';
import { APPLE_SPRING } from '../lib/motion';
import { useAudio } from '../lib/AudioContext';
import { EridaniLogo } from './EridaniLogo';

interface FloatingHeaderProps {
  activeWing: WingId;
  onSelectWing: (wing: WingId) => void;
  spoilerGate: SpoilerCode;
  onChangeSpoiler: (code: SpoilerCode) => void;
  onOpenTicket: () => void;
  danmakuDensity: DanmakuDensity;
  onCycleDanmaku: () => void;
  onOpenDanmakuComposer: () => void;
  onWishMeteor: () => void;
  onRandomEncounter: () => void;
  onToggleShortcuts: () => void;
  favoriteCount: number;
}

const NAV_ITEMS: { id: WingId; num: string; label: string }[] = [
  { id: 'observatory', num: '00', label: '序厅' },
  { id: 'outer-wilds', num: '01', label: '星际拓荒' },
  { id: 'project-hail-mary', num: '02', label: '挽救计划' },
  { id: 'convergence', num: '03', label: '信号交汇' },
];

const SPOILER_CODES: SpoilerCode[] = ['S0', 'S1', 'S2', 'S3'];

const DANMAKU_LABELS: Record<DanmakuDensity, string> = {
  gentle: '微风',
  rich: '星海',
  off: '关',
};

export const FloatingHeader: React.FC<FloatingHeaderProps> = ({
  activeWing,
  onSelectWing,
  spoilerGate,
  onChangeSpoiler,
  onOpenTicket,
  danmakuDensity,
  onCycleDanmaku,
  onOpenDanmakuComposer,
  onWishMeteor,
  onRandomEncounter,
  onToggleShortcuts,
  favoriteCount,
}) => {
  const { isPlaying } = useAudio();

  // 低调的 22 分钟循环轻计时（星际拓荒彩蛋，可单击暂停）
  const [loopSec, setLoopSec] = useState(22 * 60);
  const [loopRunning, setLoopRunning] = useState(true);

  useEffect(() => {
    if (!loopRunning) return;
    const id = window.setInterval(() => {
      setLoopSec((s) => (s > 1 ? s - 1 : 22 * 60));
    }, 1000);
    return () => window.clearInterval(id);
  }, [loopRunning]);

  const mm = String(Math.floor(loopSec / 60)).padStart(2, '0');
  const ss = String(loopSec % 60).padStart(2, '0');

  const desktopApi = typeof window !== 'undefined' ? window.eridaniDesktop : undefined;

  return (
    <header className="desktop-drag pointer-events-auto fixed inset-x-0 top-0 z-40 px-4 pt-3.5 sm:px-7">
      <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-2.5">
        {/* 左侧：全新立体深空天文仪展馆 Logo 胶囊 */}
        <motion.button
          type="button"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => onSelectWing('observatory')}
          className="desktop-no-drag liquid-glass pointer-events-auto flex shrink-0 items-center whitespace-nowrap rounded-full py-1.5 pl-2 pr-4 text-left"
        >
          <EridaniLogo variant="header" isPlaying={isPlaying} />
        </motion.button>

        {/* 中央：深空磨玻璃滑动展厅导航 */}
        <nav
          aria-label="展厅导视"
          className="desktop-no-drag liquid-glass pointer-events-auto flex min-w-0 items-center gap-0.5 overflow-x-auto rounded-full p-1"
          style={{ scrollbarWidth: 'none' }}
        >
          {NAV_ITEMS.map((item) => {
            const active = activeWing === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectWing(item.id)}
                className="relative shrink-0 whitespace-nowrap rounded-full px-3 py-2 text-[13px] font-medium transition-colors sm:px-4"
                style={{
                  color: active ? '#f3f7fb' : 'var(--ink-secondary)',
                }}
              >
                {active && (
                  <motion.span
                    layoutId="active-wing-pill"
                    transition={APPLE_SPRING}
                    className="absolute inset-0 -z-10 rounded-full"
                    style={{
                      background: 'var(--wing-accent-soft)',
                      boxShadow:
                        '0 2px 12px rgba(3,8,16,0.36), inset 0 1px 0 rgba(226,240,252,0.22), inset 0 0 0 1px rgba(182,210,234,0.28)',
                    }}
                  />
                )}
                <span className="font-mono-code mr-1.5 hidden text-[10px] opacity-60 lg:inline">
                  {item.num}
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* 右侧：克制深空互动小巧思工具群 */}
        <div className="desktop-no-drag pointer-events-auto flex shrink-0 items-center gap-1.5">
          {/* 窄屏剧透等级循环按钮 */}
          <button
            type="button"
            onClick={() => {
              const idx = SPOILER_CODES.indexOf(spoilerGate);
              onChangeSpoiler(SPOILER_CODES[(idx + 1) % SPOILER_CODES.length]);
            }}
            title="点击切换剧透保护等级（S0 → S3）"
            className="liquid-glass font-mono-code flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-2 text-[11px] font-medium text-[var(--ink-primary)] xl:hidden"
          >
            <Shield className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
            <span>{spoilerGate}</span>
          </button>

          {/* 宽屏剧透分级分段控制器 */}
          <div
            title="剧透保护闸：S0 无剧透安全观展 → S3 完整深空档案解锁"
            className="liquid-glass hidden items-center gap-0.5 rounded-full p-1 xl:flex"
          >
            <span className="flex items-center pl-2 pr-0.5 text-[11px] text-[var(--ink-muted)]">
              <Shield className="h-3.5 w-3.5" />
            </span>
            {SPOILER_CODES.map((code) => {
              const selected = spoilerGate === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => onChangeSpoiler(code)}
                  className="font-mono-code relative rounded-full px-2 py-1 text-[10.5px] font-medium transition-colors"
                  style={{
                    color: selected ? '#f3f7fb' : 'var(--ink-muted)',
                  }}
                >
                  {selected && (
                    <motion.span
                      layoutId="spoiler-pill"
                      transition={APPLE_SPRING}
                      className="absolute inset-0 -z-10 rounded-full border border-[var(--hairline-strong)] bg-[var(--wing-accent-soft)]"
                    />
                  )}
                  {code}
                </button>
              );
            })}
          </div>

          {/* 弹幕控制 + 发射胶囊 */}
          <div className="liquid-glass flex items-center gap-0.5 rounded-full p-1">
            <button
              type="button"
              onClick={onCycleDanmaku}
              title={`切换星海评论弹幕密度（当前：${DANMAKU_LABELS[danmakuDensity]}，快捷键 D）`}
              className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                danmakuDensity === 'off'
                  ? 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                  : 'bg-[var(--wing-accent-soft)] text-[var(--ink-primary)]'
              }`}
            >
              {danmakuDensity === 'off' ? (
                <MessageSquareOff className="h-3.5 w-3.5" />
              ) : (
                <MessageSquare className="h-3.5 w-3.5" />
              )}
              <span className="hidden md:inline">弹幕·{DANMAKU_LABELS[danmakuDensity]}</span>
            </button>
            <button
              type="button"
              onClick={onOpenDanmakuComposer}
              title="发射一条观众/玩家评论弹幕"
              aria-label="发弹幕"
              className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--ink-secondary)] transition-colors hover:bg-white/10 hover:text-[var(--ink-primary)]"
            >
              <MessageSquarePlus className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* 许愿流星雨小巧思 */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.92 }}
            onClick={onWishMeteor}
            title="召唤极光流星雨并点亮星语（快捷键 M）"
            aria-label="召唤流星"
            className="liquid-glass flex h-9 w-9 items-center justify-center rounded-full text-[var(--wing-accent)] transition-colors hover:border-[var(--hairline-strong)]"
          >
            <Sparkles className="h-4 w-4" />
          </motion.button>

          {/* 星海偶遇：随机跃迁珍品 */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.92 }}
            onClick={onRandomEncounter}
            title="星海偶遇：随机跃迁至一件馆藏珍品（快捷键 R）"
            aria-label="星海偶遇随机展品"
            className="liquid-glass hidden h-9 w-9 items-center justify-center rounded-full text-[var(--ink-primary)] transition-colors hover:border-[var(--hairline-strong)] sm:flex"
          >
            <Shuffle className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
          </motion.button>

          {/* 22 分钟微光循环计时（极简低调） */}
          <button
            type="button"
            onClick={() => setLoopRunning((v) => !v)}
            title="《星际拓荒》22 分钟太阳循环计时器（点击暂停/继续）"
            className="liquid-glass font-mono-code hidden items-center gap-1.5 rounded-full px-2.5 py-2 text-[11px] text-[var(--ink-secondary)] 2xl:flex"
          >
            <span
              className="h-2 w-2 rounded-full transition-opacity"
              style={{
                background: 'var(--accent-amber)',
                opacity: loopRunning ? 1 : 0.35,
              }}
            />
            <span>
              {mm}:{ss}
            </span>
          </button>

          {/* 观展纪念票根 */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.96 }}
            onClick={onOpenTicket}
            title="领取电子观展纪念票根"
            className="liquid-glass flex items-center gap-1.5 rounded-full px-3 py-2 text-[12px] font-medium text-[var(--ink-primary)]"
          >
            <Ticket className="h-3.5 w-3.5 text-[var(--wing-accent)]" />
            <span className="hidden sm:inline">票根</span>
            {favoriteCount > 0 && (
              <span className="font-mono-code rounded-full bg-[var(--wing-accent-soft)] px-1.5 py-[1px] text-[9.5px] text-[var(--ink-primary)]">
                {favoriteCount}
              </span>
            )}
          </motion.button>

          {/* 快捷键指南 */}
          <button
            type="button"
            onClick={onToggleShortcuts}
            title="展馆快捷键指南（按 ? 键）"
            aria-label="展馆快捷键指南"
            className="liquid-glass hidden h-9 w-9 items-center justify-center rounded-full text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)] lg:flex"
          >
            <Keyboard className="h-3.5 w-3.5" />
          </button>

          {/* Electron 桌面版原生无框窗控胶囊 */}
          {desktopApi && (
            <div className="liquid-glass ml-0.5 flex items-center gap-0.5 rounded-full p-1">
              <button
                type="button"
                onClick={() => desktopApi.minimize()}
                title="最小化"
                aria-label="最小化窗口"
                className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--ink-secondary)] transition-colors hover:bg-[var(--hairline)] hover:text-[var(--ink-primary)]"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => desktopApi.toggleMaximize()}
                title="最大化 / 还原"
                aria-label="切换窗口最大化"
                className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--ink-secondary)] transition-colors hover:bg-[var(--hairline)] hover:text-[var(--ink-primary)]"
              >
                <Maximize2 className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => desktopApi.close()}
                title="关闭展馆"
                aria-label="关闭窗口"
                className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--ink-secondary)] transition-colors hover:bg-red-500/85 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
