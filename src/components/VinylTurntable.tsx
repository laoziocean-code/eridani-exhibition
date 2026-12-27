import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Disc3, Pause, Play, Radio, SkipBack, SkipForward, Sparkles, Volume2 } from 'lucide-react';
import { useAudio } from '../lib/AudioContext';
import { formatTime } from '../lib/spoiler';
import type { ConvergenceAct, Track } from '../types/exhibition';

interface VinylTurntableProps {
  /** 主打曲目（例如信号交汇终版母带），默认展示在唱机上 */
  featuredTrack?: Track;
  acts?: ConvergenceAct[];
  discArtUrl?: string;
}

type VinylFinish = 'obsidian' | 'amber-galaxy' | 'tau-cerulean';

const VINYL_FINISHES: Record<
  VinylFinish,
  { label: string; ringCss: string; glow: string; rim: string }
> = {
  obsidian: {
    label: '180g 典藏黑胶',
    ringCss:
      'repeating-radial-gradient(circle at center, #111318 0px, #111318 1.6px, #1c2028 2.4px, #111318 4.2px)',
    glow: 'rgba(223, 177, 91, 0.28)',
    rim: 'rgba(255, 255, 255, 0.16)',
  },
  'amber-galaxy': {
    label: '炉边琥珀彩胶',
    ringCss:
      'repeating-radial-gradient(circle at center, #26160b 0px, #26160b 1.7px, #472812 2.6px, #1d1109 4.4px)',
    glow: 'rgba(240, 151, 71, 0.34)',
    rim: 'rgba(255, 189, 120, 0.3)',
  },
  'tau-cerulean': {
    label: '天仓五冰蓝胶',
    ringCss:
      'repeating-radial-gradient(circle at center, #0a1829 0px, #0a1829 1.7px, #143252 2.6px, #08121f 4.4px)',
    glow: 'rgba(89, 189, 245, 0.34)',
    rim: 'rgba(130, 212, 255, 0.3)',
  },
};

// 参考 imnotkhalil/Vinyl 的唱臂几何角度定义（度）
const REST_ANGLE = -23;
const OUTER_GROOVE_ANGLE = 4;
const INNER_GROOVE_ANGLE = 25;

/** 用 Web Audio API 生成极轻柔的唱针落针触感音效（零外部依赖） */
function playNeedleDropSound() {
  try {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    const len = Math.floor(ctx.sampleRate * 0.14);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const env = Math.exp(-t * 18);
      const thump = Math.sin(t * Math.PI * 14) * 0.25 * env;
      const hiss = (Math.random() * 2 - 1) * 0.08 * Math.exp(-t * 7);
      data[i] = thump + hiss;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 950;
    const gain = ctx.createGain();
    gain.gain.value = 0.22;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
    window.setTimeout(() => ctx.close().catch(() => {}), 320);
  } catch {
    // 忽略浏览器静音策略限制
  }
}

export const VinylTurntable: React.FC<VinylTurntableProps> = ({
  featuredTrack,
  acts = [],
  discArtUrl,
}) => {
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    levels,
    playTrack,
    togglePlay,
    nextTrack,
    prevTrack,
    seek,
  } = useAudio();

  const [rpm, setRpm] = useState<33 | 45>(33);
  const [crackleOn, setCrackleOn] = useState(false);
  const [manualFinish, setManualFinish] = useState<VinylFinish | null>(null);
  const [draggingArm, setDraggingArm] = useState(false);
  const [dragProgress, setDragProgress] = useState<number | null>(null);

  const platterRef = useRef<HTMLDivElement | null>(null);
  const pivotRef = useRef<HTMLDivElement | null>(null);
  const angleRef = useRef(0);
  const velRef = useRef(0);
  const crackleCtxRef = useRef<AudioContext | null>(null);

  const activeTrack = currentTrack || featuredTrack || null;
  const isFeaturedLoaded = !featuredTrack || currentTrack?.id === featuredTrack.id;
  const effectiveDuration = duration || (isFeaturedLoaded ? 162 : 180);
  const progress =
    dragProgress !== null
      ? dragProgress
      : effectiveDuration > 0
        ? Math.max(0, Math.min(1, currentTime / effectiveDuration))
        : 0;

  // 根据当前播放曲目所属展厅自动匹配彩胶，也支持手动切换
  const activeFinish: VinylFinish = useMemo(() => {
    if (manualFinish) return manualFinish;
    if (activeTrack?.wing_id === 'outer-wilds') return 'amber-galaxy';
    if (activeTrack?.wing_id === 'project-hail-mary') return 'tau-cerulean';
    return 'obsidian';
  }, [manualFinish, activeTrack?.wing_id]);

  const finishStyle = VINYL_FINISHES[activeFinish];

  // 柔和实时音频能量（0 ~ 1）
  const energy = useMemo(() => {
    if (!isPlaying || !levels.length) return 0;
    return Math.min(1, levels.reduce((a, b) => a + b, 0) / levels.length);
  }, [isPlaying, levels]);

  // 真实物理转盘电机惯性旋转（33.33 RPM = 200°/s，45 RPM = 270°/s）
  useEffect(() => {
    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const targetVel = isPlaying ? (rpm === 33 ? 200 : 270) : 0;
      const accel = isPlaying ? 3.2 : 2.1; // 启动顺滑、停转带机械制动惯性
      velRef.current += (targetVel - velRef.current) * Math.min(1, dt * accel);
      if (Math.abs(velRef.current) < 0.05 && !isPlaying) velRef.current = 0;
      angleRef.current = (angleRef.current + velRef.current * dt) % 360;
      if (platterRef.current) {
        platterRef.current.style.transform = `rotate(${angleRef.current.toFixed(2)}deg)`;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, rpm]);

  // 可选温暖黑胶微炒豆声底噪（播放时生效）
  useEffect(() => {
    if (!crackleOn || !isPlaying) {
      crackleCtxRef.current?.close().catch(() => {});
      crackleCtxRef.current = null;
      return;
    }
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC();
      const sec = 3;
      const buf = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        const hiss = (Math.random() * 2 - 1) * 0.008;
        const pop = Math.random() < 0.00055 ? (Math.random() * 2 - 1) * 0.14 : 0;
        data[i] = hiss + pop;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1800;
      bp.Q.value = 0.9;
      const gain = ctx.createGain();
      gain.gain.value = 0.28;
      src.connect(bp);
      bp.connect(gain);
      gain.connect(ctx.destination);
      src.start();
      crackleCtxRef.current = ctx;
    } catch {
      // 忽略异常
    }
    return () => {
      crackleCtxRef.current?.close().catch(() => {});
      crackleCtxRef.current = null;
    };
  }, [crackleOn, isPlaying]);

  const handleTogglePlay = useCallback(() => {
    if (!isPlaying) playNeedleDropSound();
    if (featuredTrack && !currentTrack) {
      playTrack(featuredTrack, 0);
    } else {
      togglePlay();
    }
  }, [isPlaying, featuredTrack, currentTrack, playTrack, togglePlay]);

  // 点击黑胶盘面径向位置直接落针寻道（外圈 0% → 内圈 100%）
  const handleGrooveClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const r = Math.hypot(e.clientX - cx, e.clientY - cy);
    const maxR = rect.width * 0.48;
    const minR = rect.width * 0.21;
    if (r < minR) {
      handleTogglePlay();
      return;
    }
    const ratio = Math.max(0, Math.min(1, (maxR - r) / (maxR - minR)));
    playNeedleDropSound();
    if (featuredTrack && !currentTrack) {
      playTrack(featuredTrack, ratio * effectiveDuration);
    } else {
      seek(ratio * effectiveDuration);
      if (!isPlaying) togglePlay();
    }
  };

  // 拖拽唱臂指针直接精确落针寻道
  const calcArmProgressFromPointer = (clientX: number, clientY: number) => {
    const pivot = pivotRef.current?.getBoundingClientRect();
    if (!pivot) return progress;
    const px = pivot.left + pivot.width / 2;
    const py = pivot.top + pivot.height / 2;
    // 唱臂朝下方偏左摆动，计算与垂直向下方向的夹角
    const angleDeg = (Math.atan2(px - clientX, clientY - py) * 180) / Math.PI;
    return Math.max(
      0,
      Math.min(1, (angleDeg - OUTER_GROOVE_ANGLE) / (INNER_GROOVE_ANGLE - OUTER_GROOVE_ANGLE))
    );
  };

  const handleArmDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDraggingArm(true);
    setDragProgress(calcArmProgressFromPointer(e.clientX, e.clientY));
  };

  const handleArmMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingArm) return;
    setDragProgress(calcArmProgressFromPointer(e.clientX, e.clientY));
  };

  const handleArmUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingArm) return;
    const finalRatio = calcArmProgressFromPointer(e.clientX, e.clientY);
    setDraggingArm(false);
    setDragProgress(null);
    playNeedleDropSound();
    if (featuredTrack && !currentTrack) {
      playTrack(featuredTrack, finalRatio * effectiveDuration);
    } else {
      seek(finalRatio * effectiveDuration);
      if (!isPlaying) togglePlay();
    }
  };

  const armAngle =
    isPlaying || draggingArm
      ? OUTER_GROOVE_ANGLE + progress * (INNER_GROOVE_ANGLE - OUTER_GROOVE_ANGLE)
      : REST_ANGLE;

  const centerArt = activeTrack?.cover_url || discArtUrl || featuredTrack?.cover_url;

  return (
    <div className="relative overflow-hidden rounded-[34px] border border-[var(--hairline-strong)] bg-[var(--bg-elevated)] p-6 shadow-xl sm:p-9">
      {/* 随音频呼吸的环境氛围光晕 */}
      <div
        className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full blur-[110px] transition-all duration-300"
        style={{
          background: `radial-gradient(circle, ${finishStyle.glow} 0%, transparent 72%)`,
          transform: `scale(${1 + energy * 0.25})`,
        }}
      />

      <div className="relative grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
        {/* 左侧：拟真高精密黑胶唱机台（阳极拉丝铝底座 + Technics 频闪转盘 + 真实固定顶光蝴蝶结丝绸高光） */}
        <div className="flex flex-col items-center lg:col-span-6">
          <div
            className="relative flex w-full max-w-[440px] items-center justify-center rounded-[30px] border border-white/15 p-6 shadow-[0_32px_68px_-18px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(255,255,255,0.18)] sm:p-7"
            style={{
              background:
                'repeating-linear-gradient(90deg, rgba(255,255,255,0.018) 0px, rgba(255,255,255,0.018) 1px, transparent 1px, transparent 3px), linear-gradient(145deg, #232834 0%, #151923 48%, #0d1017 100%)',
            }}
          >
            {/* 四角拉丝铝制内六角避震机脚螺钉 */}
            <span className="absolute left-3.5 top-3.5 h-2.5 w-2.5 rounded-full bg-gradient-to-br from-slate-300/40 to-slate-800 ring-1 ring-white/20" />
            <span className="absolute right-3.5 top-3.5 h-2.5 w-2.5 rounded-full bg-gradient-to-br from-slate-300/40 to-slate-800 ring-1 ring-white/20" />
            <span className="absolute bottom-3.5 left-3.5 h-2.5 w-2.5 rounded-full bg-gradient-to-br from-slate-300/40 to-slate-800 ring-1 ring-white/20" />
            <span className="absolute bottom-3.5 right-3.5 h-2.5 w-2.5 rounded-full bg-gradient-to-br from-slate-300/40 to-slate-800 ring-1 ring-white/20" />

            {/* 左上角频闪指示灯 + 转速切换钮 */}
            <div className="absolute left-5 top-5 z-20 flex flex-col gap-1.5">
              <div className="flex items-center gap-1.5">
                <span
                  className="h-2 w-2 rounded-full transition-all duration-300"
                  style={{
                    background: isPlaying ? '#f59e0b' : '#475569',
                    boxShadow: isPlaying ? '0 0 10px #f59e0b, 0 0 22px rgba(245,158,11,0.5)' : 'none',
                  }}
                />
                <span className="font-mono-code text-[9px] tracking-[0.18em] text-white/65">
                  {isPlaying ? 'QUARTZ LOCK' : 'STANDBY'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setRpm((r) => (r === 33 ? 45 : 33))}
                title="切换黑胶转速 33⅓ / 45 RPM"
                className="font-mono-code rounded-md border border-white/15 bg-white/8 px-2 py-0.5 text-[9.5px] font-semibold text-white/85 shadow-inner transition-colors hover:bg-white/16"
              >
                {rpm === 33 ? '33⅓ RPM' : '45 RPM'}
              </button>
            </div>

            {/* 金属压铸转盘底托（带经典 Technics 频闪测速点阵外圈 + 下凹阴影槽） */}
            <div
              onClick={handleGrooveClick}
              title="点击黑胶任意音槽直接落针，点击中心画芯播放/暂停"
              className="relative flex aspect-square w-[258px] cursor-pointer items-center justify-center rounded-full p-[9px] shadow-[0_22px_48px_rgba(0,0,0,0.82),inset_0_2px_4px_rgba(255,255,255,0.22)] sm:w-[300px]"
              style={{
                background:
                  'repeating-conic-gradient(from 0deg, rgba(226,232,240,0.52) 0deg 1.4deg, #1b202b 1.4deg 4deg)',
              }}
            >
              {/* 转盘内缘黑色压铸金属环 */}
              <div className="relative flex h-full w-full items-center justify-center rounded-full bg-[#090b10] p-[3px] shadow-inner">
                {/* 实际物理旋转的黑胶碟片与中心画芯 */}
                <div
                  ref={platterRef}
                  className="relative flex h-full w-full items-center justify-center rounded-full"
                  style={{
                    background: finishStyle.ringCss,
                    boxShadow: `inset 0 0 0 1px ${finishStyle.rim}, inset 0 0 28px rgba(0,0,0,0.8)`,
                  }}
                >
                  {/* 4 幕音轨静音分隔亮环（真实黑胶曲目间隙） */}
                  {acts.length > 0 &&
                    isFeaturedLoaded &&
                    acts.map((act) => {
                      const ratio = Math.max(0, Math.min(0.95, act.start / Math.max(1, effectiveDuration)));
                      const pct = 94 - ratio * 50;
                      return (
                        <span
                          key={act.act}
                          className="pointer-events-none absolute rounded-full border border-white/14"
                          style={{ width: `${pct}%`, height: `${pct}%` }}
                        />
                      );
                    })}

                  {/* 唱片中心哑光铜版纸画芯 + 真实压印沟槽 */}
                  <div className="relative h-[39%] w-[39%] overflow-hidden rounded-full border border-white/25 bg-[#151820] shadow-[0_0_0_4px_rgba(0,0,0,0.55),inset_0_0_12px_rgba(0,0,0,0.45)]">
                    {centerArt ? (
                      <img src={centerArt} alt="唱片画芯" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-white/50">
                        <Disc3 className="h-8 w-8" />
                      </div>
                    )}
                    {/* 真实黑胶圆标压痕细环 */}
                    <div className="pointer-events-none absolute inset-[16%] rounded-full border border-black/25 shadow-[inset_0_1px_2px_rgba(255,255,255,0.2)]" />
                    {/* 中央精钢主轴与轴帽 */}
                    <div className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/70 bg-gradient-to-br from-slate-100 via-slate-400 to-slate-700 shadow-md" />
                  </div>
                </div>

                {/* 固定顶光：蝴蝶结状各向异性丝绸黑胶高光（真实物理：灯位不动，碟片在下转动！） */}
                <div
                  className="pointer-events-none absolute inset-[3px] rounded-full opacity-60 mix-blend-screen"
                  style={{
                    background:
                      'conic-gradient(from 24deg, transparent 0deg, rgba(255,255,255,0.38) 18deg, rgba(255,255,255,0.08) 38deg, transparent 56deg, transparent 184deg, rgba(255,255,255,0.28) 204deg, rgba(255,255,255,0.06) 224deg, transparent 248deg)',
                  }}
                />
                {/* 微弱弧形棚拍环境柔光反射 */}
                <div
                  className="pointer-events-none absolute inset-[3px] rounded-full"
                  style={{
                    background:
                      'radial-gradient(circle at 30% 24%, rgba(255,255,255,0.14) 0%, transparent 45%)',
                  }}
                />
              </div>
            </div>

            {/* 右侧：可拖拽物理 S 形镀铬唱臂（参考 Vinyl Tonearm） */}
            <div
              ref={pivotRef}
              onPointerDown={handleArmDown}
              onPointerMove={handleArmMove}
              onPointerUp={handleArmUp}
              onPointerCancel={handleArmUp}
              title="拖拽唱臂可自由移动唱针落点，单击可落针/抬臂"
              className="absolute right-5 top-6 z-30 h-12 w-12 cursor-grab touch-none active:cursor-grabbing sm:right-6 sm:top-7"
            >
              {/* 精密金属万向轴座 */}
              <div className="relative flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-gradient-to-br from-slate-300 via-slate-500 to-slate-800 shadow-lg">
                <div className="h-6 w-6 rounded-full border border-white/30 bg-slate-900" />
              </div>

              {/* 旋转唱臂杆体 + 配重锤 + 唱头壳 + 微距发光唱针 */}
              <div
                className="pointer-events-none absolute left-1/2 top-1/2 origin-top"
                style={{
                  transform: `translate(-50%, 0) rotate(${armAngle}deg)`,
                  transition: draggingArm
                    ? 'none'
                    : 'transform 0.72s cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                {/* 后部配重锤 */}
                <div className="absolute -top-9 left-1/2 h-7 w-4 -translate-x-1/2 rounded-sm border border-white/25 bg-gradient-to-r from-slate-400 via-slate-200 to-slate-500 shadow" />
                {/* S 形金属拉丝臂管 */}
                <svg
                  width="46"
                  height="210"
                  viewBox="0 0 46 210"
                  className="-ml-[23px] overflow-visible drop-shadow-[0_8px_10px_rgba(0,0,0,0.65)]"
                >
                  <defs>
                    <linearGradient id="chromeArm" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#94a3b8" />
                      <stop offset="45%" stopColor="#f8fafc" />
                      <stop offset="100%" stopColor="#475569" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M 23 0 L 23 122 Q 23 155 12 178"
                    stroke="url(#chromeArm)"
                    strokeWidth="5.5"
                    strokeLinecap="round"
                    fill="none"
                  />
                  {/* 唱头壳 Headshell */}
                  <g transform="translate(8, 174) rotate(22)">
                    <rect
                      x="-6"
                      y="0"
                      width="13"
                      height="24"
                      rx="3"
                      fill="#1e293b"
                      stroke="#cbd5e1"
                      strokeWidth="1.2"
                    />
                    <rect x="-2" y="18" width="5" height="6" rx="1" fill="#f59e0b" />
                    {/* 落针发光微光点 */}
                    {isPlaying && (
                      <circle cx="0.5" cy="24" r="3.5" fill="#fbbf24" opacity="0.85" />
                    )}
                  </g>
                </svg>
              </div>
            </div>

            {/* 右下角轻触唱针起降快捷键 */}
            <button
              type="button"
              onClick={handleTogglePlay}
              className="font-mono-code absolute bottom-4 right-5 z-20 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] font-medium text-white backdrop-blur-md transition-colors hover:bg-white/20"
            >
              {isPlaying ? '抬起唱臂' : '落针播放'}
            </button>
          </div>

          {/* 彩胶材质快速切换胶囊 */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
            {(Object.keys(VINYL_FINISHES) as VinylFinish[]).map((key) => {
              const selected = activeFinish === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setManualFinish(key)}
                  className="rounded-full border px-3 py-1 text-[11px] font-medium transition-all"
                  style={{
                    borderColor: selected ? 'var(--wing-accent)' : 'var(--hairline)',
                    background: selected ? 'var(--wing-accent-soft)' : 'var(--bg-canvas)',
                    color: selected ? 'var(--ink-primary)' : 'var(--ink-muted)',
                  }}
                >
                  {VINYL_FINISHES[key].label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setCrackleOn((v) => !v)}
              className="rounded-full border px-3 py-1 text-[11px] font-medium transition-all"
              style={{
                borderColor: crackleOn ? 'var(--accent-amber)' : 'var(--hairline)',
                background: crackleOn ? 'var(--accent-amber-soft)' : 'var(--bg-canvas)',
                color: crackleOn ? 'var(--ink-primary)' : 'var(--ink-muted)',
              }}
            >
              <Sparkles className="mr-1 inline h-3 w-3" />
              {crackleOn ? '暖底噪：开' : '模拟黑胶底噪'}
            </button>
          </div>
        </div>

        {/* 右侧：唱机精密读数、动态波形与曲目播控 */}
        <div className="space-y-6 lg:col-span-6">
          <div>
            <p className="font-mono-code inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-[var(--wing-accent)]">
              <Radio className="h-3.5 w-3.5" />
              <span>VINYL REFERENCE TURNTABLE · DIRECT DRIVE</span>
            </p>
            <h2 className="font-editorial mt-2 text-[30px] font-semibold leading-tight text-[var(--ink-primary)] sm:text-[38px]">
              {activeTrack ? activeTrack.title : '等待落针的黑胶母带'}
            </h2>
            <p className="mt-1.5 text-[13.5px] text-[var(--ink-secondary)]">
              {activeTrack
                ? `${activeTrack.artist} · ${activeTrack.album}`
                : '直接点击黑胶音槽、拖拽右侧镀铬唱臂，或按下落针键开启试听'}
            </p>
          </div>

          {/* 精密动态频谱窗 */}
          <div className="rounded-[22px] border border-[var(--hairline)] bg-[var(--bg-canvas)] p-4">
            <div className="flex items-center justify-between text-[11px] text-[var(--ink-muted)]">
              <span className="font-mono-code">STYLUS TRACKING · {armAngle.toFixed(1)}°</span>
              <span className="font-mono-code">
                {formatTime(currentTime)} / {formatTime(effectiveDuration)}
              </span>
            </div>

            <div className="mt-3 flex h-10 items-end gap-1.5">
              {Array.from({ length: 24 }).map((_, i) => {
                const lv = levels[i % levels.length] || 0.16;
                const wave = isPlaying
                  ? Math.max(0.14, Math.min(1, lv * (0.7 + 0.45 * Math.sin(i * 0.7))))
                  : 0.12;
                const played = i / 24 <= progress;
                return (
                  <button
                    key={i}
                    type="button"
                    aria-label={`跳至 ${Math.round((i / 24) * 100)}%`}
                    onClick={() => {
                      playNeedleDropSound();
                      seek((i / 24) * effectiveDuration);
                      if (!isPlaying) togglePlay();
                    }}
                    className="h-full flex-1 rounded-full transition-all duration-150"
                    style={{
                      height: `${Math.round(18 + wave * 82)}%`,
                      background: played ? 'var(--wing-accent)' : 'var(--hairline-strong)',
                      opacity: played ? 0.92 : 0.45,
                    }}
                  />
                );
              })}
            </div>
          </div>

          {/* 播控操作组 */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={prevTrack}
              aria-label="上一首黑胶曲目"
              className="liquid-glass flex h-11 w-11 items-center justify-center rounded-full text-[var(--ink-primary)]"
            >
              <SkipBack className="h-4 w-4" />
            </button>

            <motion.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              onClick={handleTogglePlay}
              className="inline-flex items-center gap-2.5 rounded-full px-6 py-3 text-[13.5px] font-semibold shadow-md"
              style={{ background: 'var(--ink-primary)', color: 'var(--bg-canvas)' }}
            >
              {isPlaying ? (
                <Pause className="h-4 w-4 fill-current" />
              ) : (
                <Play className="h-4 w-4 translate-x-[1px] fill-current" />
              )}
              <span>{isPlaying ? '抬起唱臂 · 暂停' : '落下唱针 · 播放'}</span>
            </motion.button>

            <button
              type="button"
              onClick={nextTrack}
              aria-label="下一首黑胶曲目"
              className="liquid-glass flex h-11 w-11 items-center justify-center rounded-full text-[var(--ink-primary)]"
            >
              <SkipForward className="h-4 w-4" />
            </button>

            {featuredTrack && currentTrack?.id !== featuredTrack.id && (
              <button
                type="button"
                onClick={() => {
                  playNeedleDropSound();
                  playTrack(featuredTrack, 0);
                }}
                className="liquid-glass inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-[12px] font-medium text-[var(--ink-primary)]"
              >
                <Volume2 className="h-3.5 w-3.5 text-[var(--wing-accent)]" />
                <span>换回《信号交汇》母盘</span>
              </button>
            )}
          </div>

          <p className="text-[12px] leading-relaxed text-[var(--ink-muted)]">
            小巧思：可以直接
            <strong className="font-medium text-[var(--ink-primary)]">点击黑胶任意环纹</strong>
            或
            <strong className="font-medium text-[var(--ink-primary)]">拖拽右侧镀铬唱臂</strong>
            精准落针寻道；开启“模拟黑胶底噪”可体验黑胶针尖划过密纹的温暖氛围。
          </p>
        </div>
      </div>
    </div>
  );
};
