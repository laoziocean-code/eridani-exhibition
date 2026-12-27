import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Download, Sparkles, X } from 'lucide-react';
import { APPLE_EASE } from '../lib/motion';

interface TicketModalProps {
  open: boolean;
  onClose: () => void;
  totalExhibits: number;
  totalTracks: number;
  favoriteCount?: number;
  danmakuCount?: number;
}

type TicketStyle = 'obsidian' | 'amber' | 'cerulean' | 'ivory';

const STYLES: Record<
  TicketStyle,
  { label: string; bg: string; accent: string; ink: string; sub: string; line: string }
> = {
  obsidian: {
    label: '松林夜空',
    bg: '#0c1624',
    accent: '#6eb5cc',
    ink: '#eff3f7',
    sub: '#a5b7ca',
    line: 'rgba(182,210,234,0.22)',
  },
  amber: {
    label: '炉边篝火',
    bg: '#161b22',
    accent: '#e28743',
    ink: '#f3efe9',
    sub: '#b5ada3',
    line: 'rgba(226,135,67,0.22)',
  },
  cerulean: {
    label: '佩特罗瓦',
    bg: '#101824',
    accent: '#d96846',
    ink: '#f0f4f8',
    sub: '#9fb2c6',
    line: 'rgba(217,104,70,0.24)',
  },
  ivory: {
    label: '纸感珍藏',
    bg: '#f5f2eb',
    accent: '#2c5a73',
    ink: '#151c24',
    sub: '#546270',
    line: 'rgba(21,28,36,0.14)',
  },
};

export const TicketModal: React.FC<TicketModalProps> = ({
  open,
  onClose,
  totalExhibits,
  totalTracks,
  favoriteCount = 0,
  danmakuCount = 0,
}) => {
  const [visitor, setVisitor] = useState('星海旅人');
  const [styleKey, setStyleKey] = useState<TicketStyle>('obsidian');
  const [serial] = useState(() => `ER-${Math.floor(100000 + Math.random() * 899999)}`);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 1200;
    const h = 520;
    canvas.width = w;
    canvas.height = h;
    const pal = STYLES[styleKey];

    // 背景
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, w, h);

    // 柔和轨道弥散光
    const grad = ctx.createRadialGradient(940, 120, 20, 940, 120, 440);
    grad.addColorStop(0, `${pal.accent}33`);
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // 外框细线
    ctx.strokeStyle = pal.line;
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 28, w - 56, h - 56);

    // 虚线撕票线
    ctx.save();
    ctx.setLineDash([7, 8]);
    ctx.beginPath();
    ctx.moveTo(860, 42);
    ctx.lineTo(860, h - 42);
    ctx.stroke();
    ctx.restore();

    // 左侧票面主文字
    ctx.fillStyle = pal.accent;
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText('ERIDANI DIGITAL EXHIBITION · ADMIT ONE', 68, 92);

    ctx.fillStyle = pal.ink;
    ctx.font = '600 58px "Noto Serif SC", Georgia, serif';
    ctx.fillText('去波江座', 68, 174);

    ctx.fillStyle = pal.sub;
    ctx.font = '400 22px "Inter", "PingFang SC", sans-serif';
    ctx.fillText('星际拓荒 × 挽救计划 · 声画典藏展', 68, 222);

    // 水平分割线
    ctx.strokeStyle = pal.line;
    ctx.beginPath();
    ctx.moveTo(68, 272);
    ctx.lineTo(800, 272);
    ctx.stroke();

    // 票面元信息
    const dateStr = new Date().toISOString().slice(0, 10);
    const meta = [
      ['VISITOR / 观展人', visitor.trim() || '星海旅人'],
      ['DATE / 观展日期', dateStr],
      [
        'FOOTPRINT / 观展印记',
        favoriteCount > 0 || danmakuCount > 0
          ? `珍藏 ${favoriteCount} 件 · 星语 ${danmakuCount} 条`
          : `${totalExhibits} 展品 · ${totalTracks} 音轨`,
      ],
    ];
    meta.forEach(([k, v], i) => {
      const x = 68 + i * 246;
      ctx.fillStyle = pal.sub;
      ctx.font = '500 13px "JetBrains Mono", monospace';
      ctx.fillText(k, x, 316);
      ctx.fillStyle = pal.ink;
      ctx.font = '500 21px "Inter", "PingFang SC", sans-serif';
      ctx.fillText(v, x, 352);
    });

    ctx.fillStyle = pal.sub;
    ctx.font = 'italic 18px "Cormorant Garamond", "Noto Serif SC", serif';
    ctx.fillText('“穿过 22 分钟的星系循环与 12 光年的深空孤旅，用好奇心回应宇宙的沉默。”', 68, 444);

    // 右侧轨道徽记与编号
    ctx.save();
    ctx.translate(1030, 210);
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.rotate(-0.42);
    ctx.beginPath();
    ctx.ellipse(0, 0, 86, 26, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = pal.sub;
    ctx.font = '500 14px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('A MAJOR · 98.00 BPM', 1030, 344);
    ctx.fillStyle = pal.ink;
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText(serial, 1030, 384);
    ctx.fillStyle = pal.sub;
    ctx.font = '400 13px "JetBrains Mono", monospace';
    ctx.fillText('40 ERIDANI · TAU CETI', 1030, 424);
    ctx.textAlign = 'left';
  }, [open, visitor, styleKey, serial, totalExhibits, totalTracks, favoriteCount, danmakuCount]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `去波江座-观展纪念票根-${serial}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="ticket-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease: APPLE_EASE }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xl"
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.35, ease: APPLE_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="liquid-glass liquid-glass-strong w-full max-w-[780px] overflow-hidden rounded-[30px] p-6 sm:p-7"
          >
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4" style={{ color: 'var(--wing-accent)' }} />
                <h3 className="font-editorial text-[22px] font-semibold text-[var(--ink-primary)]">
                  电子观展纪念票根
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="关闭票根"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--ink-secondary)] hover:bg-[var(--hairline)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 overflow-hidden rounded-2xl border border-[var(--hairline)] shadow-lg">
              <canvas ref={canvasRef} className="block h-auto w-full" />
            </div>

            <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="text"
                  value={visitor}
                  maxLength={18}
                  onChange={(e) => setVisitor(e.target.value)}
                  placeholder="输入你的观展署名"
                  className="w-44 rounded-full border border-[var(--hairline-strong)] bg-[var(--bg-elevated)] px-4 py-2 text-[13px] text-[var(--ink-primary)] outline-none focus:border-[var(--wing-accent)]"
                />

                <div className="flex items-center gap-1.5">
                  {(Object.keys(STYLES) as TicketStyle[]).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setStyleKey(k)}
                      className="rounded-full border px-3 py-1.5 text-[11.5px] font-medium transition-colors"
                      style={{
                        borderColor: styleKey === k ? 'var(--wing-accent)' : 'var(--hairline)',
                        background: styleKey === k ? 'var(--wing-accent-soft)' : 'transparent',
                        color: 'var(--ink-primary)',
                      }}
                    >
                      {STYLES[k].label}
                    </button>
                  ))}
                </div>
              </div>

              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                onClick={handleDownload}
                className="inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-[13px] font-semibold shadow-md"
                style={{ background: 'var(--ink-primary)', color: 'var(--bg-canvas)' }}
              >
                <Download className="h-4 w-4" />
                <span>保存高清票根 PNG</span>
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
