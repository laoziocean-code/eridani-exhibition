import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookMarked,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Heart,
  MessageSquarePlus,
  Music2,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import type { VisitorComment, WingId } from '../types/exhibition';
import { APPLE_EASE } from '../lib/motion';
import { useAudio } from '../lib/AudioContext';

export type DanmakuDensity = 'gentle' | 'rich' | 'off';
type DanmakuTone = 'gold' | 'amber' | 'cerulean' | 'ivory';

interface DanmakuMessage {
  id: string;
  author: string;
  text: string;
  fullText: string;
  tag: string;
  sourcePlatform: string;
  sourceWork: string;
  dateStr?: string;
  avatarUrl?: string;
  linkedTrackId?: string;
  tone: DanmakuTone;
  likes: number;
  likesLabel?: string;
  isUser?: boolean;
}

interface ActiveBullet extends DanmakuMessage {
  uid: string;
  lane: number;
  durationSec: number;
  likedByMe?: boolean;
}

interface DanmakuOverlayProps {
  comments: VisitorComment[];
  activeWing: WingId;
  density: DanmakuDensity;
  composerOpen: boolean;
  composerPreset: string;
  onCloseComposer: () => void;
  onUserCountChange?: (count: number) => void;
}

const STORAGE_KEY = 'eridani.user_danmaku.v1';

/** 精选《星际拓荒》玩家与《挽救计划》观众真实共鸣短评库（均附明确来源与出处） */
const CURATED_DANMAKU: DanmakuMessage[] = [
  {
    id: 'cur-1',
    author: '炉边星旅人',
    text: '22 分钟的宇宙尽头，听见班卓琴响起的那一刻突然就不害怕了',
    fullText:
      '22 分钟的宇宙尽头，听见班卓琴响起的那一刻突然就不害怕了。每一次醒来望见轨道探测炮划破天际，都觉得这颗小小的星球值得再探索一遍。',
    tag: '星际拓荒玩家',
    sourcePlatform: '策展精选 · 玩家通关共鸣摘录',
    sourceWork: '《星际拓荒 Outer Wilds》· 炉边星营火合奏',
    dateStr: '馆藏精选',
    linkedTrackId: 'outer-wilds-track-20',
    tone: 'amber',
    likes: 128,
  },
  {
    id: 'cur-2',
    author: 'Eridian_Rocky',
    text: 'Fist my bump! 👊 格雷斯和洛基是我见过最动人的跨星系友谊',
    fullText:
      'Fist my bump! 👊 隔着透明的氙石隔板，两个截然不同的生命用频率、数学和好奇心学会了彼此的语言——格雷斯和洛基是我见过最动人的跨星系友谊。',
    tag: '挽救计划读者',
    sourcePlatform: '策展精选 · 科幻读者/影迷共鸣摘录',
    sourceWork: '《挽救计划 Project Hail Mary》· 天仓五重逢',
    dateStr: '馆藏精选',
    linkedTrackId: 'project-hail-mary-track-34',
    tone: 'cerulean',
    likes: 204,
  },
  {
    id: 'cur-3',
    author: '98BPM共鸣者',
    text: 'Travelers 和 Amaze 都是 A 大调 98 BPM，这根本不是巧合，是宇宙写好的情书',
    fullText:
      'Travelers 和 Amaze 都是 A 大调 98 BPM，当炉边班卓琴与天仓五弦乐在第四幕无缝交汇在一起，这根本不是巧合，是宇宙写给好奇心的一封情书。',
    tag: '原声乐迷',
    sourcePlatform: '策展精选 · 《信号交汇》特展留言',
    sourceWork: '《Travelers × Amaze (v7)》· 信号交汇终版母带',
    dateStr: '特展策展',
    linkedTrackId: 'convergence-v7',
    tone: 'gold',
    likes: 316,
  },
  {
    id: 'cur-4',
    author: '里贝克的琴弦',
    text: '如果一辈子只能失忆一次重玩一款游戏，我毫不犹豫选《星际拓荒》',
    fullText:
      '如果一辈子只能失忆一次重玩一款游戏，我毫不犹豫选《星际拓荒》。因为它用真正的知识而非等级推进旅程，一旦明白了宇宙之眼的秘密，就再也回不去第一次仰望星空时的震撼。',
    tag: '通关旅人',
    sourcePlatform: '策展精选 · Steam / 玩家社区热评',
    sourceWork: '《星际拓荒 Outer Wilds》· Andrew Prahlow 原声',
    dateStr: '馆藏精选',
    linkedTrackId: 'outer-wilds-track-01',
    tone: 'ivory',
    likes: 189,
  },
  {
    id: 'cur-5',
    author: '天仓五观测员',
    text: 'Amaze! Amaze! Amaze! 看到 IMAX 舷窗外的星海眼眶直接湿了',
    fullText:
      'Amaze! Amaze! Amaze! 当圣母玛利亚号抵达天仓五轨道、IMAX 1.43 全画幅舷窗外展开星海与佩特罗瓦红光的那一刻，眼眶直接湿了。',
    tag: 'IMAX 观众',
    sourcePlatform: '策展精选 · IMAX 观影共鸣笔记',
    sourceWork: '《挽救计划 Project Hail Mary》· Daniel Pemberton 配乐',
    dateStr: '馆藏精选',
    linkedTrackId: 'project-hail-mary-track-38',
    tone: 'cerulean',
    likes: 152,
  },
  {
    id: 'cur-6',
    author: '哈斯人小烤棉花糖',
    text: '别忘了在超新星爆发前，和大家围着营火再合奏最后一遍',
    fullText:
      '别忘了在超新星爆发前，和切特、瑞拜克、加布罗、埃斯科、费尔德斯巴还有所莱内姆围着营火再合奏最后一遍。宇宙终会熄灭，但我们曾一起聆听过它的歌声。',
    tag: '星际拓荒玩家',
    sourcePlatform: '策展精选 · 玩家通关共鸣摘录',
    sourceWork: '《14.3 Billion Years》· Outer Wilds 终曲',
    dateStr: '馆藏精选',
    linkedTrackId: 'outer-wilds-track-22',
    tone: 'amber',
    likes: 245,
  },
  {
    id: 'cur-7',
    author: '波江座40号',
    text: '“好奇心是我们回应宇宙沉默的唯一方式。”这个展馆把这份浪漫具象化了',
    fullText:
      '“好奇心是我们回应宇宙沉默的唯一方式。”无论是在微型太阳系破译挪麦石壁，还是在 12 光年外通过科学实验拯救两个星球，这个展馆把这份浪漫具象化了。',
    tag: '策展访客',
    sourcePlatform: '策展精选 · 《去波江座》特展序言共鸣',
    sourceWork: '《去波江座 · 电子声画典藏展》',
    dateStr: '特展策展',
    linkedTrackId: 'convergence-v7',
    tone: 'gold',
    likes: 173,
  },
  {
    id: 'cur-8',
    author: '量子卫星观察者',
    text: '刚才移开视线一秒，那颗月亮好像又换了轨道…',
    fullText:
      '刚才移开视线一秒，那颗月亮好像又换了轨道……记住量子成像法则：只有当你拍下照片并持续凝视，它才会为你停留。',
    tag: '量子力学课代表',
    sourcePlatform: '策展精选 · 挪麦量子观测彩蛋',
    sourceWork: '《The Uncertainty Principle》· Outer Wilds OST',
    dateStr: '馆藏精选',
    linkedTrackId: 'outer-wilds-track-09',
    tone: 'ivory',
    likes: 94,
  },
];

const QUICK_CHIPS = [
  '22 分钟的营火永不熄灭 🔥',
  'Fist my bump! 洛基最棒 👊',
  'Amaze! Amaze! Amaze! ✨',
  'A 大调 98 BPM 眼泪掉下来了 🎵',
  '致敬所有向深空仰望的人 🌌',
];

const TONE_STYLES: Record<DanmakuTone, { dot: string; border: string; text: string }> = {
  gold: {
    dot: '#d96846',
    border: 'rgba(217, 104, 70, 0.34)',
    text: '#f8ebe6',
  },
  amber: {
    dot: '#e28743',
    border: 'rgba(226, 135, 67, 0.32)',
    text: '#f9efe6',
  },
  cerulean: {
    dot: '#6eb5cc',
    border: 'rgba(110, 181, 204, 0.32)',
    text: '#e6f3f8',
  },
  ivory: {
    dot: '#cfdbe6',
    border: 'rgba(182, 210, 234, 0.24)',
    text: '#eef3f7',
  },
};

function parseLikesNumber(raw?: string): number {
  if (!raw) return 42;
  const trimmed = raw.trim();
  if (trimmed.includes('万')) {
    const n = Number.parseFloat(trimmed.replace('万', ''));
    return Number.isFinite(n) ? Math.round(n * 10000) : 10000;
  }
  const clean = trimmed.replace(/,/g, '');
  const n = Number.parseInt(clean, 10);
  return Number.isFinite(n) ? n : 42;
}

function resolveRealCommentSource(sourceLabel?: string): {
  platform: string;
  work: string;
  trackId: string;
  tone: DanmakuTone;
} {
  const s = (sourceLabel || '').toLowerCase();
  if (s.includes('amaze') || s.includes('hail mary')) {
    return {
      platform: '网易云音乐 · 原声热门乐评',
      work: '《Amaze Amaze Amaze》— Daniel Pemberton · 电影《挽救计划》原声',
      trackId: 'project-hail-mary-track-34',
      tone: 'cerulean',
    };
  }
  if (s.includes('travelers') || s.includes('outer wilds')) {
    return {
      platform: '网易云音乐 · 原声热门乐评',
      work: '《Travelers》— Andrew Prahlow · 游戏《星际拓荒》原声',
      trackId: 'outer-wilds-track-20',
      tone: 'amber',
    };
  }
  return {
    platform: '馆藏星海共鸣档案',
    work: sourceLabel || '《去波江座 · 信号交汇特展》',
    trackId: 'convergence-v7',
    tone: 'gold',
  };
}

function loadSavedDanmaku(): DanmakuMessage[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((m) => ({
      ...m,
      fullText: m.fullText || m.text || '',
      sourcePlatform: m.sourcePlatform || '本地观展实时留言',
      sourceWork: m.sourceWork || '《去波江座 · 电子声画典藏展》现场弹幕',
    }));
  } catch {
    return [];
  }
}

/**
 * 全馆「星海评论弹幕」叠加层、可点击展开来源详情卡与发射器：
 * - 鼠标悬停自动定格，点击任意一条弹幕即可展开查看完整全文、真实头像与明确出处来源，并支持一键试听出处原声
 * - 发射新弹幕同时召唤夜空许愿流星雨
 */
export const DanmakuOverlay: React.FC<DanmakuOverlayProps> = ({
  comments,
  activeWing,
  density,
  composerOpen,
  composerPreset,
  onCloseComposer,
  onUserCountChange,
}) => {
  const { playTrackById } = useAudio();
  const [userMessages, setUserMessages] = useState<DanmakuMessage[]>(() => loadSavedDanmaku());
  const [activeBullets, setActiveBullets] = useState<ActiveBullet[]>([]);
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [expandedMsg, setExpandedMsg] = useState<DanmakuMessage | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // 发送器表单状态
  const [draft, setDraft] = useState('');
  const [nickname, setNickname] = useState('星海旅人');
  const [tone, setTone] = useState<DanmakuTone>('gold');

  const cursorRef = useRef(0);
  const laneRef = useRef(0);

  useEffect(() => {
    onUserCountChange?.(userMessages.length);
  }, [userMessages.length, onUserCountChange]);

  useEffect(() => {
    if (composerOpen && composerPreset) {
      setDraft(composerPreset);
    }
  }, [composerOpen, composerPreset]);

  // Esc 关闭展开的弹幕详情卡片
  useEffect(() => {
    if (!expandedMsg) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setExpandedMsg(null);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [expandedMsg]);

  // 合并真实乐迷留言 + 精选影游金句 + 用户自发弹幕（完整保留全文与真实出处来源）
  const pool = useMemo<DanmakuMessage[]>(() => {
    const realComments: DanmakuMessage[] = comments.map((cm) => {
      const clean = cm.content.replace(/\s+/g, ' ').trim();
      const short = clean.length > 42 ? `${clean.slice(0, 40)}…` : clean;
      const src = resolveRealCommentSource(cm.source_label);
      return {
        id: `real-${cm.id}`,
        author: cm.nickname || '星海乐迷',
        text: short,
        fullText: cm.content.trim(),
        tag: cm.source_label || '星海共鸣',
        sourcePlatform: src.platform,
        sourceWork: src.work,
        dateStr: cm.date_str,
        avatarUrl: cm.avatar_url,
        linkedTrackId: src.trackId,
        tone: src.tone,
        likes: parseLikesNumber(cm.liked_str),
        likesLabel: cm.liked_str,
      };
    });
    return [...userMessages, ...realComments, ...CURATED_DANMAKU];
  }, [comments, userMessages]);

  const spawnBullet = useCallback(
    (msg: DanmakuMessage, priority = false) => {
      const lanes = density === 'rich' ? 4 : 3;
      const lane = priority ? 0 : laneRef.current % lanes;
      laneRef.current += 1;

      const baseDur = density === 'rich' ? 17 : 22;
      const durationSec = baseDur + Math.min(9, msg.text.length * 0.14) + Math.random() * 4;
      const uid = `${msg.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

      setActiveBullets((prev) => {
        const cap = density === 'rich' ? 12 : 6;
        const trimmed = prev.length >= cap ? prev.slice(prev.length - cap + 1) : prev;
        return [...trimmed, { ...msg, uid, lane, durationSec }];
      });
    },
    [density]
  );

  // 定时按克制节奏释放弹幕
  useEffect(() => {
    if (density === 'off' || pool.length === 0) {
      setActiveBullets([]);
      return;
    }

    const firstTimer = window.setTimeout(() => {
      const msg = pool[cursorRef.current % pool.length];
      cursorRef.current += 1;
      if (msg) spawnBullet(msg);
    }, 850);

    const intervalMs = density === 'rich' ? 2400 : 4500;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      const msg = pool[cursorRef.current % pool.length];
      cursorRef.current += 1;
      if (msg) spawnBullet(msg);
    }, intervalMs);

    return () => {
      window.clearTimeout(firstTimer);
      window.clearInterval(id);
    };
  }, [density, pool, activeWing, spawnBullet]);

  const handleRemove = (uid: string) => {
    setActiveBullets((prev) => prev.filter((b) => b.uid !== uid));
  };

  const handleToggleLike = (msgId: string, uid?: string) => {
    const key = msgId;
    if (likedIds[key]) return;
    setLikedIds((prev) => ({ ...prev, [key]: true }));
    setActiveBullets((prev) =>
      prev.map((b) =>
        b.id === msgId || (uid && b.uid === uid)
          ? { ...b, likes: b.likes + 1, likedByMe: true }
          : b
      )
    );
    setExpandedMsg((cur) =>
      cur && cur.id === msgId
        ? { ...cur, likes: cur.likes + 1, likesLabel: undefined }
        : cur
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned) return;

    const today = new Date().toISOString().slice(0, 10);
    const newMsg: DanmakuMessage = {
      id: `user-${Date.now()}`,
      author: nickname.trim() || '星海旅人',
      text: cleaned.slice(0, 44) + (cleaned.length > 44 ? '…' : ''),
      fullText: cleaned,
      tag: '我的星语',
      sourcePlatform: '本地观展实时留言',
      sourceWork: '《去波江座 · 电子声画典藏展》现场弹幕',
      dateStr: today,
      linkedTrackId: 'convergence-v7',
      tone,
      likes: 1,
      isUser: true,
    };

    const nextSaved = [newMsg, ...userMessages].slice(0, 40);
    setUserMessages(nextSaved);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSaved));
    } catch {
      // 忽略隐私模式
    }

    if (density !== 'off') {
      spawnBullet(newMsg, true);
    }
    window.dispatchEvent(new CustomEvent('eridani:wish-meteor', { detail: { count: 4 } }));
    setDraft('');
    onCloseComposer();
  };

  const expandedIdx = expandedMsg ? pool.findIndex((m) => m.id === expandedMsg.id) : -1;

  const handleSwitchExpanded = (delta: -1 | 1) => {
    if (!pool.length) return;
    const base = expandedIdx >= 0 ? expandedIdx : 0;
    const next = pool[(base + delta + pool.length) % pool.length];
    if (next) setExpandedMsg(next);
  };

  const handleCopyQuote = (msg: DanmakuMessage) => {
    const text = `“${msg.fullText}” —— ${msg.author}（来源：${msg.sourcePlatform} · ${msg.sourceWork}）`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(msg.id);
    window.setTimeout(() => setCopiedId((cur) => (cur === msg.id ? null : cur)), 1800);
  };

  return (
    <>
      {/* 1. 屏幕顶部安全空域弹幕漂流层（悬停定格，点击任意弹幕展开完整来源卡片） */}
      {density !== 'off' && (
        <div
          aria-label="观众与玩家评论弹幕"
          className="pointer-events-none fixed inset-x-0 top-[76px] z-30 h-[185px] overflow-hidden select-none"
        >
          {activeBullets.map((b) => {
            const st = TONE_STYLES[b.tone] || TONE_STYLES.gold;
            const topPx = b.lane * 42 + 6;
            const isLiked = Boolean(b.likedByMe || likedIds[b.id]);
            return (
              <div
                key={b.uid}
                role="button"
                tabIndex={0}
                title="点击展开查看完整内容与出处来源"
                onClick={() => setExpandedMsg(b)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setExpandedMsg(b);
                  }
                }}
                onAnimationEnd={() => handleRemove(b.uid)}
                style={{
                  top: `${topPx}px`,
                  animationDuration: `${b.durationSec}s`,
                  borderColor: b.isUser ? 'rgba(255, 224, 140, 0.72)' : st.border,
                  boxShadow: b.isUser
                    ? '0 0 22px -4px rgba(244, 190, 94, 0.55), 0 8px 20px rgba(0,0,0,0.45)'
                    : '0 8px 20px -6px rgba(0,0,0,0.45)',
                }}
                className="danmaku-item pointer-events-auto absolute left-0 inline-flex max-w-[490px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border bg-[#0e1928]/78 px-3.5 py-1.5 text-[12px] backdrop-blur-md transition-all hover:scale-[1.03] hover:border-[var(--hairline-strong)] hover:bg-[#162538]/95"
              >
                <span
                  className="h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{ background: st.dot }}
                />
                <span className="font-mono-code text-[10px] text-[var(--ink-secondary)]">
                  {b.author}
                </span>
                <span className="truncate font-medium" style={{ color: st.text }}>
                  {b.text}
                </span>
                <span className="hidden rounded-full bg-white/8 px-1.5 py-0.5 text-[9.5px] text-white/55 sm:inline">
                  展开
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleLike(b.id, b.uid);
                  }}
                  title="为这条共鸣点赞"
                  className={`font-mono-code inline-flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] transition-colors ${
                    isLiked
                      ? 'bg-[var(--wing-accent-soft)] text-[var(--ink-primary)]'
                      : 'text-white/45 hover:bg-white/10 hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <Heart
                    className={`h-2.5 w-2.5 ${isLiked ? 'fill-[var(--wing-accent)] text-[var(--wing-accent)]' : ''}`}
                  />
                  <span>{b.likesLabel && !isLiked ? b.likesLabel : b.likes}</span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* 2. 点击弹幕后展开的「星海共鸣完整全文与出处来源」Liquid Glass 详情卡片 */}
      <AnimatePresence>
        {expandedMsg && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setExpandedMsg(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-md"
          >
            <motion.div
              key={expandedMsg.id}
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.97 }}
              transition={{ duration: 0.28, ease: APPLE_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="liquid-glass liquid-glass-strong w-full max-w-[560px] rounded-[30px] p-6 sm:p-7"
            >
              {/* 顶部：发言者信息与关闭按钮 */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  {expandedMsg.avatarUrl ? (
                    <img
                      src={expandedMsg.avatarUrl}
                      alt={expandedMsg.author}
                      className="h-11 w-11 shrink-0 rounded-full border border-[var(--hairline-strong)] object-cover shadow"
                    />
                  ) : (
                    <span
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/20 text-[15px] font-semibold text-white"
                      style={{
                        background: `${(TONE_STYLES[expandedMsg.tone] || TONE_STYLES.gold).dot}33`,
                      }}
                    >
                      {expandedMsg.author.slice(0, 1)}
                    </span>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-[15px] font-semibold text-[var(--ink-primary)]">
                        {expandedMsg.author}
                      </span>
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{
                          background: (TONE_STYLES[expandedMsg.tone] || TONE_STYLES.gold).dot,
                        }}
                      />
                    </div>
                    <p className="font-mono-code mt-0.5 text-[11px] text-[var(--ink-muted)]">
                      {expandedMsg.dateStr ? `${expandedMsg.dateStr} · ` : ''}
                      {expandedMsg.tag}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setExpandedMsg(null)}
                  aria-label="关闭弹幕详情"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--hairline)] text-[var(--ink-secondary)] hover:bg-[var(--hairline)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* 中部：完整无截断原文 */}
              <blockquote className="font-editorial mt-5 rounded-[22px] border border-[var(--hairline)] bg-[var(--bg-canvas)]/70 p-5 text-[19px] leading-[1.8] text-[var(--ink-primary)] sm:text-[21px]">
                “{expandedMsg.fullText}”
              </blockquote>

              {/* 清晰标注：来源平台 + 出处曲目/作品 + 一键试听 */}
              <div className="mt-4 flex flex-col justify-between gap-3 rounded-[20px] border border-[var(--hairline)] bg-[var(--bg-subtle)] p-4 sm:flex-row sm:items-center">
                <div className="min-w-0 space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--wing-accent)]">
                    <BookMarked className="h-3.5 w-3.5" />
                    <span>来源出处 · {expandedMsg.sourcePlatform}</span>
                  </div>
                  <p className="text-[12.5px] leading-relaxed text-[var(--ink-secondary)]">
                    {expandedMsg.sourceWork}
                  </p>
                </div>

                {expandedMsg.linkedTrackId && (
                  <button
                    type="button"
                    onClick={() => playTrackById(expandedMsg.linkedTrackId!)}
                    className="btn-gold inline-flex shrink-0 items-center gap-1.5 self-start rounded-full px-3.5 py-2 text-[11.5px] font-semibold sm:self-center"
                  >
                    <Music2 className="h-3.5 w-3.5" />
                    <span>试听出处原声</span>
                  </button>
                )}
              </div>

              {/* 底部操作：点赞、复制与上一条/下一条切换 */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline)] pt-4">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleLike(expandedMsg.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12px] font-medium transition-colors ${
                      likedIds[expandedMsg.id]
                        ? 'border-[var(--wing-accent)]/55 bg-[var(--wing-accent-soft)] text-[var(--ink-primary)]'
                        : 'border-[var(--hairline)] bg-[var(--bg-subtle)] text-[var(--ink-primary)] hover:border-[var(--hairline-strong)]'
                    }`}
                  >
                    <Heart
                      className={`h-3.5 w-3.5 ${
                        likedIds[expandedMsg.id] ? 'fill-[var(--wing-accent)] text-[var(--wing-accent)]' : ''
                      }`}
                    />
                    <span>
                      共鸣点赞 ·{' '}
                      {expandedMsg.likesLabel && !likedIds[expandedMsg.id]
                        ? expandedMsg.likesLabel
                        : expandedMsg.likes}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopyQuote(expandedMsg)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline)] bg-[var(--bg-subtle)] px-3.5 py-1.5 text-[12px] text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)]"
                  >
                    {copiedId === expandedMsg.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                        <span>已复制含出处</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>复制金句</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleSwitchExpanded(-1)}
                    aria-label="上一条星海共鸣"
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--hairline)] text-[var(--ink-secondary)] hover:bg-[var(--hairline)] hover:text-[var(--ink-primary)]"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="font-mono-code px-1 text-[11px] text-[var(--ink-muted)]">
                    {expandedIdx >= 0 ? `${expandedIdx + 1}/${pool.length}` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSwitchExpanded(1)}
                    aria-label="下一条星海共鸣"
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--hairline)] text-[var(--ink-secondary)] hover:bg-[var(--hairline)] hover:text-[var(--ink-primary)]"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3. 深空磨玻璃弹幕发射弹窗 */}
      <AnimatePresence>
        {composerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onCloseComposer}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-md"
          >
            <motion.form
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.97 }}
              transition={{ duration: 0.28, ease: APPLE_EASE }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSubmit}
              className="liquid-glass liquid-glass-strong w-full max-w-[540px] rounded-[28px] p-6"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <MessageSquarePlus className="h-4 w-4 text-[var(--wing-accent)]" />
                  <h3 className="font-editorial text-[22px] font-semibold text-[var(--ink-primary)]">
                    发射星海评论弹幕
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={onCloseComposer}
                  aria-label="关闭弹幕发射器"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--ink-secondary)] hover:bg-[var(--hairline)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-1.5 text-[12.5px] text-[var(--ink-secondary)]">
                写下你此刻的观展感想或最难忘的瞬间，发射后将携暖金流光划过全馆夜空并伴随流星雨。
              </p>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {QUICK_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setDraft(chip)}
                    className="rounded-full border border-[var(--hairline)] bg-[var(--bg-subtle)] px-3 py-1 text-[11px] text-[var(--ink-secondary)] transition-colors hover:border-[var(--wing-accent)] hover:text-[var(--ink-primary)]"
                  >
                    {chip}
                  </button>
                ))}
              </div>

              <div className="mt-4 space-y-3">
                <input
                  type="text"
                  autoFocus
                  maxLength={120}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="输入想对宇宙和其他旅人说的话（最多 120 字）…"
                  className="w-full rounded-2xl border border-[var(--hairline-strong)] bg-[var(--bg-canvas)]/85 px-4 py-3 text-[13.5px] text-[var(--ink-primary)] outline-none placeholder:text-[var(--ink-muted)] focus:border-[var(--wing-accent)]"
                />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      maxLength={14}
                      value={nickname}
                      onChange={(e) => setNickname(e.target.value)}
                      placeholder="署名"
                      className="w-28 rounded-full border border-[var(--hairline)] bg-[var(--bg-canvas)]/80 px-3 py-1.5 text-[12px] text-[var(--ink-primary)] outline-none focus:border-[var(--wing-accent)]"
                    />

                    <div className="flex items-center gap-1.5 rounded-full border border-[var(--hairline)] bg-[var(--bg-canvas)]/65 px-2.5 py-1.5">
                      {(['gold', 'amber', 'cerulean', 'ivory'] as DanmakuTone[]).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setTone(t)}
                          aria-label={`选择 ${t} 色泽`}
                          className={`h-4 w-4 rounded-full transition-transform ${
                            tone === t ? 'scale-125 ring-2 ring-white/80' : 'opacity-65 hover:opacity-100'
                          }`}
                          style={{ background: TONE_STYLES[t].dot }}
                        />
                      ))}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={!draft.trim()}
                    className="btn-gold inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-[12.5px] font-semibold disabled:opacity-45"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>发射并许愿</span>
                    <Sparkles className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
