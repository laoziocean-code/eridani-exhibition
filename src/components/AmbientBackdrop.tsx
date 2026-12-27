import React, { useEffect, useRef } from 'react';
import type { WingId } from '../types/exhibition';

interface AmbientBackdropProps {
  activeWing?: WingId;
  artUrl?: string;
}

interface FlowingStar {
  x: number;
  y: number;
  r: number;
  depth: number; // 0.3 ~ 1.15 决定视差流动速度与亮度
  baseAlpha: number;
  phase: number;
  twinkleSpeed: number;
  tint: 'white' | 'cerulean' | 'ember';
}

interface AstrophageParticle {
  t: number; // 沿佩特罗瓦弧线的进度 0..1
  speed: number;
  offset: number; // 垂直于弧线的扩散偏移
  wavePhase: number;
  size: number;
  brightness: number;
  coral: boolean;
}

interface DriftingNebulaOrb {
  nx: number; // 归一化基础位置 0..1
  ny: number;
  radiusRatio: number; // 相对 min(w,h) 或 w
  speedX: number;
  speedY: number;
  phaseX: number;
  phaseY: number;
  role: 'a' | 'b' | 'c';
}

interface Meteor {
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  life: number;
  maxLife: number;
  width: number;
  hue: 'starlight' | 'petrova' | 'probe';
}

interface WingPalette {
  baseTop: string;
  baseBottom: string;
  orbA: [number, number, number, number];
  orbB: [number, number, number, number];
  orbC: [number, number, number, number];
  petrovaStrength: number;
  petrovaCore: string;
  petrovaGlow: string;
  orbitStroke: string;
  veilCenter: string;
  veilEdge: string;
}

/**
 * 以《星际拓荒》与《挽救计划》原生色板为基础的克制深空背景色卡（彻底告别纯黑与土豪黑金）：
 * - 序厅：深空松林靛蓝 × 天仓五冰青 × 篝火暖橘微光
 * - 星际拓荒：炉边星夜空靛蓝 × 篝火陶土琥珀橘 × 挪麦星芒青
 * - 挽救计划：星舰石板深蓝 × 佩特罗瓦余烬珊瑚红 × 天仓五冷白青
 * - 信号交汇：双星深空靛蓝交织
 */
const WING_PALETTES: Record<WingId, WingPalette> = {
  observatory: {
    baseTop: '#0d1828',
    baseBottom: '#08101c',
    orbA: [110, 181, 204, 0.24], // 天仓五冰青
    orbB: [226, 135, 67, 0.18], // 炉边篝火暖橘
    orbC: [68, 122, 168, 0.2], // 深空松林蓝
    petrovaStrength: 0.72,
    petrovaCore: 'rgba(244, 152, 108, 0.22)',
    petrovaGlow: 'rgba(217, 104, 70, 0.10)',
    orbitStroke: 'rgba(186, 214, 238, 0.08)',
    veilCenter: 'rgba(10, 18, 30, 0.08)',
    veilEdge: 'rgba(7, 13, 22, 0.44)',
  },
  'outer-wilds': {
    baseTop: '#0c1824',
    baseBottom: '#07111a',
    orbA: [226, 135, 67, 0.24], // 炉木篝火橘
    orbB: [98, 174, 186, 0.2], // 挪麦星芒青
    orbC: [62, 108, 146, 0.2], // 松林夜空蓝
    petrovaStrength: 0.34,
    petrovaCore: 'rgba(232, 146, 82, 0.14)',
    petrovaGlow: 'rgba(110, 181, 204, 0.08)',
    orbitStroke: 'rgba(210, 226, 238, 0.075)',
    veilCenter: 'rgba(10, 19, 28, 0.08)',
    veilEdge: 'rgba(7, 13, 20, 0.44)',
  },
  'project-hail-mary': {
    baseTop: '#0f1724',
    baseBottom: '#09101a',
    orbA: [217, 104, 70, 0.24], // 佩特罗瓦珊瑚红
    orbB: [106, 176, 204, 0.22], // 天仓五冰青
    orbC: [76, 106, 144, 0.2], // 星舰岩板蓝
    petrovaStrength: 1.0,
    petrovaCore: 'rgba(236, 118, 82, 0.28)',
    petrovaGlow: 'rgba(217, 104, 70, 0.12)',
    orbitStroke: 'rgba(186, 212, 236, 0.075)',
    veilCenter: 'rgba(11, 17, 28, 0.08)',
    veilEdge: 'rgba(7, 12, 20, 0.44)',
  },
  convergence: {
    baseTop: '#0d1726',
    baseBottom: '#08101b',
    orbA: [122, 188, 212, 0.23],
    orbB: [222, 118, 76, 0.2],
    orbC: [78, 126, 168, 0.2],
    petrovaStrength: 0.85,
    petrovaCore: 'rgba(238, 136, 94, 0.24)',
    petrovaGlow: 'rgba(116, 184, 210, 0.10)',
    orbitStroke: 'rgba(194, 218, 238, 0.08)',
    veilCenter: 'rgba(10, 18, 30, 0.08)',
    veilEdge: 'rgba(7, 13, 22, 0.44)',
  },
};

const NEBULA_ORBS: DriftingNebulaOrb[] = [
  { nx: 0.18, ny: 0.22, radiusRatio: 0.56, speedX: 0.14, speedY: 0.11, phaseX: 0.2, phaseY: 1.1, role: 'a' },
  { nx: 0.82, ny: 0.74, radiusRatio: 0.58, speedX: 0.12, speedY: 0.15, phaseX: 2.1, phaseY: 0.4, role: 'b' },
  { nx: 0.52, ny: 0.42, radiusRatio: 0.48, speedX: 0.16, speedY: 0.13, phaseX: 4.0, phaseY: 2.8, role: 'c' },
  { nx: 0.76, ny: 0.18, radiusRatio: 0.36, speedX: 0.18, speedY: 0.1, phaseX: 1.5, phaseY: 3.7, role: 'a' },
  { nx: 0.24, ny: 0.78, radiusRatio: 0.38, speedX: 0.11, speedY: 0.17, phaseX: 3.2, phaseY: 5.0, role: 'c' },
];

/**
 * 动态流动深空宇宙背景 + 轻量光学磨玻璃护幕：
 * - 层级使用 z-0（彻底避免 -z-10 被 body/root 不透明底色压住变纯黑）
 * - 零 ctx.filter，全部采用径向渐变预柔光绘制，60fps 丝滑且 100% 兼容 Electron/Chromium GPU
 * - 融合《挽救计划》佩特罗瓦线流动噬星体粒子弧流与《星际拓荒》流动群星河、轨道探测炮光迹
 */
export const AmbientBackdrop: React.FC<AmbientBackdropProps> = ({
  activeWing = 'observatory',
  artUrl,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wingRef = useRef<WingId>(activeWing);

  useEffect(() => {
    wingRef.current = activeWing;
  }, [activeWing]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let stars: FlowingStar[] = [];
    let phages: AstrophageParticle[] = [];
    const meteors: Meteor[] = [];

    const seedParticles = () => {
      // 1. 三层流动群星（清晰但不杂乱的深空星河）
      const starCount = Math.min(240, Math.max(120, Math.floor((w * h) / 8600)));
      stars = Array.from({ length: starCount }, () => {
        const rnd = Math.random();
        return {
          x: Math.random() * w,
          y: Math.random() * h,
          r: 0.7 + Math.random() * 1.9,
          depth: 0.32 + Math.random() * 0.88,
          baseAlpha: 0.38 + Math.random() * 0.56,
          phase: Math.random() * Math.PI * 2,
          twinkleSpeed: 0.7 + Math.random() * 1.8,
          tint: rnd < 0.52 ? 'white' : rnd < 0.84 ? 'cerulean' : 'ember',
        };
      });

      // 2. 佩特罗瓦线（Petrova Line）流动噬星体粒子弧流
      const phageCount = Math.min(160, Math.max(90, Math.floor(w / 9.5)));
      phages = Array.from({ length: phageCount }, () => ({
        t: Math.random(),
        speed: 0.055 + Math.random() * 0.095,
        offset: (Math.random() - 0.5) * 118,
        wavePhase: Math.random() * Math.PI * 2,
        size: 1.3 + Math.random() * 2.5,
        brightness: 0.48 + Math.random() * 0.52,
        coral: Math.random() < 0.64,
      }));
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const rect = canvas.parentElement?.getBoundingClientRect();
      w = Math.max(1, Math.round(rect?.width || window.innerWidth));
      h = Math.max(1, Math.round(rect?.height || window.innerHeight));
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seedParticles();
    };

    resize();
    window.addEventListener('resize', resize);
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    let nextMeteorAt = performance.now() + 900;
    const spawnMeteor = (now: number, bright = false, forcedHue?: Meteor['hue']) => {
      const wing = wingRef.current;
      const fromRight = Math.random() > 0.3;
      const startX = fromRight
        ? w * (0.45 + Math.random() * 0.58)
        : w * (0.04 + Math.random() * 0.4);
      const startY = h * (0.02 + Math.random() * 0.44);
      const angle = fromRight
        ? Math.PI * (0.72 + Math.random() * 0.12)
        : Math.PI * (0.14 + Math.random() * 0.11);
      const speed = (bright ? 740 : 540) + Math.random() * 340;

      const defaultHue: Meteor['hue'] =
        wing === 'project-hail-mary'
          ? Math.random() < 0.72
            ? 'petrova'
            : 'starlight'
          : wing === 'outer-wilds'
            ? Math.random() < 0.46
              ? 'probe'
              : 'starlight'
            : Math.random() < 0.42
              ? 'petrova'
              : Math.random() < 0.7
                ? 'probe'
                : 'starlight';

      meteors.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        len: (bright ? 230 : 145) + Math.random() * 140,
        life: 0,
        maxLife: (bright ? 1.05 : 0.85) + Math.random() * 0.5,
        width: (bright ? 2.4 : 1.55) + Math.random() * 1.0,
        hue: forcedHue || defaultHue,
      });

      if (!bright) {
        const gap = wing === 'project-hail-mary' ? 1600 : 2300;
        nextMeteorAt = now + gap + Math.random() * 2000;
      }
    };

    const onWishMeteor = (ev: Event) => {
      const custom = ev as CustomEvent<{ count?: number }>;
      const count = Math.min(8, Math.max(2, custom.detail?.count ?? 5));
      const now = performance.now();
      for (let i = 0; i < count; i++) {
        window.setTimeout(() => {
          spawnMeteor(now + i * 130, true);
        }, i * 130);
      }
    };
    window.addEventListener('eridani:wish-meteor', onWishMeteor);

    const bezierPoint = (
      p0x: number,
      p0y: number,
      cpx: number,
      cpy: number,
      p1x: number,
      p1y: number,
      t: number
    ) => {
      const inv = 1 - t;
      const x = inv * inv * p0x + 2 * inv * t * cpx + t * t * p1x;
      const y = inv * inv * p0y + 2 * inv * t * cpy + t * t * p1y;
      const dx = 2 * inv * (cpx - p0x) + 2 * t * (p1x - cpx);
      const dy = 2 * inv * (cpy - p0y) + 2 * t * (p1y - cpy);
      const len = Math.hypot(dx, dy) || 1;
      return { x, y, tx: dx / len, ty: dy / len, nx: -dy / len, ny: dx / len };
    };

    let rafId = 0;
    let lastNow = performance.now();

    const render = (now: number) => {
      if (document.hidden) {
        lastNow = now;
        rafId = window.requestAnimationFrame(render);
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      const t = now * 0.001;
      const wing = wingRef.current;
      const pal = WING_PALETTES[wing] || WING_PALETTES.observatory;

      // 1. 深空靛蓝纵向基底（非纯黑）
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, pal.baseTop);
      bgGrad.addColorStop(1, pal.baseBottom);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // 2. 缓慢游弋的多极极光星云（纯 radialGradient，零 ctx.filter，绝对流畅且清晰可见）
      const span = Math.max(w, h);
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < NEBULA_ORBS.length; i++) {
        const orb = NEBULA_ORBS[i];
        const ox = (orb.nx + Math.sin(t * orb.speedX + orb.phaseX) * 0.09) * w;
        const oy = (orb.ny + Math.cos(t * orb.speedY + orb.phaseY) * 0.08) * h;
        const r = orb.radiusRatio * span * (0.94 + 0.08 * Math.sin(t * 0.22 + i));
        const rgba = orb.role === 'a' ? pal.orbA : orb.role === 'b' ? pal.orbB : pal.orbC;
        const g = ctx.createRadialGradient(ox, oy, 0, ox, oy, r);
        g.addColorStop(0, `rgba(${rgba[0]}, ${rgba[1]}, ${rgba[2]}, ${rgba[3]})`);
        g.addColorStop(0.45, `rgba(${rgba[0]}, ${rgba[1]}, ${rgba[2]}, ${(rgba[3] * 0.42).toFixed(3)})`);
        g.addColorStop(1, `rgba(${rgba[0]}, ${rgba[1]}, ${rgba[2]}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(ox, oy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 3. 佩特罗瓦线（Petrova Line）流动噬星体弧光带 + 奔涌粒子流
      const p0x = -w * 0.05;
      const p0y = h * (0.78 + 0.035 * Math.sin(t * 0.32));
      const cpx = w * (0.48 + 0.03 * Math.cos(t * 0.2));
      const cpy = h * (0.14 + 0.045 * Math.cos(t * 0.26));
      const p1x = w * 1.06;
      const p1y = h * (0.34 + 0.035 * Math.sin(t * 0.28));

      // 用多层柔和半透明圆晕描边模拟红外弧带（零 ctx.filter）
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.lineCap = 'round';
      const arcGradOuter = ctx.createLinearGradient(p0x, p0y, p1x, p1y);
      arcGradOuter.addColorStop(0, 'rgba(217, 104, 70, 0)');
      arcGradOuter.addColorStop(0.35, pal.petrovaGlow);
      arcGradOuter.addColorStop(0.7, pal.petrovaGlow);
      arcGradOuter.addColorStop(1, 'rgba(110, 181, 204, 0)');
      ctx.strokeStyle = arcGradOuter;
      ctx.lineWidth = wing === 'project-hail-mary' ? 92 : 68;
      ctx.beginPath();
      ctx.moveTo(p0x, p0y);
      ctx.quadraticCurveTo(cpx, cpy, p1x, p1y);
      ctx.stroke();

      const arcGradInner = ctx.createLinearGradient(p0x, p0y, p1x, p1y);
      arcGradInner.addColorStop(0, 'rgba(217, 104, 70, 0)');
      arcGradInner.addColorStop(0.45, pal.petrovaCore);
      arcGradInner.addColorStop(0.78, 'rgba(122, 188, 212, 0.14)');
      arcGradInner.addColorStop(1, 'rgba(122, 188, 212, 0)');
      ctx.strokeStyle = arcGradInner;
      ctx.lineWidth = wing === 'project-hail-mary' ? 28 : 20;
      ctx.beginPath();
      ctx.moveTo(p0x, p0y);
      ctx.quadraticCurveTo(cpx, cpy, p1x, p1y);
      ctx.stroke();
      ctx.restore();

      // 沿弧线奔涌的噬星体粒子（拖带柔光尾迹）
      const ps = pal.petrovaStrength;
      for (let i = 0; i < phages.length; i++) {
        const ph = phages[i];
        ph.t += ph.speed * dt * (wing === 'project-hail-mary' ? 1.4 : 1.0);
        if (ph.t > 1) {
          ph.t -= 1;
          ph.offset = (Math.random() - 0.5) * 124;
        }
        const pt = bezierPoint(p0x, p0y, cpx, cpy, p1x, p1y, ph.t);
        const sway = Math.sin(t * 2.0 + ph.wavePhase + ph.t * 8.5) * 16;
        const spread = (0.3 + Math.sin(ph.t * Math.PI) * 0.9) * ph.offset + sway;
        const px = pt.x + pt.nx * spread;
        const py = pt.y + pt.ny * spread;

        const edgeFade = Math.sin(ph.t * Math.PI);
        const alpha = Math.min(0.95, ph.brightness * edgeFade * 0.88 * ps);
        if (alpha < 0.025) continue;

        const tailLen = 22 + ph.speed * 300;
        const tailX = px - pt.tx * tailLen;
        const tailY = py - pt.ty * tailLen;

        const pg = ctx.createLinearGradient(px, py, tailX, tailY);
        if (ph.coral) {
          pg.addColorStop(0, `rgba(255, 214, 190, ${alpha.toFixed(3)})`);
          pg.addColorStop(0.35, `rgba(226, 114, 78, ${(alpha * 0.78).toFixed(3)})`);
          pg.addColorStop(1, 'rgba(217, 104, 70, 0)');
        } else {
          pg.addColorStop(0, `rgba(224, 244, 255, ${alpha.toFixed(3)})`);
          pg.addColorStop(0.4, `rgba(116, 186, 212, ${(alpha * 0.68).toFixed(3)})`);
          pg.addColorStop(1, 'rgba(116, 186, 212, 0)');
        }

        ctx.strokeStyle = pg;
        ctx.lineWidth = ph.size;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();

        ctx.fillStyle = ph.coral
          ? `rgba(255, 234, 220, ${(alpha * 0.95).toFixed(3)})`
          : `rgba(235, 248, 255, ${(alpha * 0.92).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, ph.size * 0.68, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. 三层视差持续流动群星河（《星际拓荒》旋流 / 《挽救计划》星际航行斜流）
      const cx = w * 0.5;
      const cy = h * 0.52;
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        if (wing === 'outer-wilds') {
          const dx = s.x - cx;
          const dy = s.y - cy;
          const ang = 0.042 * s.depth * dt;
          const cosA = Math.cos(ang);
          const sinA = Math.sin(ang);
          s.x = cx + dx * cosA - dy * sinA;
          s.y = cy + dx * sinA + dy * cosA - 7.5 * s.depth * dt;
        } else if (wing === 'project-hail-mary') {
          s.x -= 30 * s.depth * dt;
          s.y += 12 * s.depth * dt;
        } else {
          s.x -= 16 * s.depth * dt;
          s.y -= 7 * s.depth * dt;
        }

        if (s.x < -14) s.x = w + 14;
        if (s.x > w + 14) s.x = -14;
        if (s.y < -14) s.y = h + 14;
        if (s.y > h + 14) s.y = -14;

        const twinkle = 0.55 + 0.45 * Math.sin(t * s.twinkleSpeed + s.phase);
        const alpha = Math.min(0.95, s.baseAlpha * twinkle);
        ctx.fillStyle =
          s.tint === 'white'
            ? `rgba(238, 244, 250, ${alpha.toFixed(3)})`
            : s.tint === 'cerulean'
              ? `rgba(176, 222, 244, ${(alpha * 0.92).toFixed(3)})`
              : `rgba(244, 186, 142, ${(alpha * 0.88).toFixed(3)})`;

        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();

        if (s.r > 1.85 && twinkle > 0.76) {
          ctx.strokeStyle = `rgba(226, 240, 252, ${(alpha * 0.48).toFixed(3)})`;
          ctx.lineWidth = 0.8;
          const arm = s.r * 3.6;
          ctx.beginPath();
          ctx.moveTo(s.x - arm, s.y);
          ctx.lineTo(s.x + arm, s.y);
          ctx.moveTo(s.x, s.y - arm);
          ctx.lineTo(s.x, s.y + arm);
          ctx.stroke();
        }
      }

      // 5. 流星与轨道探测炮青蓝光迹
      if (now >= nextMeteorAt && meteors.length < 4) {
        spawnMeteor(now);
      }

      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.life += dt;
        if (m.life >= m.maxLife) {
          meteors.splice(i, 1);
          continue;
        }
        m.x += m.vx * dt;
        m.y += m.vy * dt;

        const prog = m.life / m.maxLife;
        const fade = Math.sin(prog * Math.PI);
        const mag = Math.hypot(m.vx, m.vy) || 1;
        const tx = m.x - (m.vx / mag) * m.len;
        const ty = m.y - (m.vy / mag) * m.len;

        const grad = ctx.createLinearGradient(m.x, m.y, tx, ty);
        if (m.hue === 'petrova') {
          grad.addColorStop(0, `rgba(255, 232, 218, ${(0.95 * fade).toFixed(3)})`);
          grad.addColorStop(0.28, `rgba(226, 112, 78, ${(0.76 * fade).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(217, 104, 70, 0)');
        } else if (m.hue === 'probe') {
          grad.addColorStop(0, `rgba(232, 250, 255, ${(0.95 * fade).toFixed(3)})`);
          grad.addColorStop(0.28, `rgba(110, 198, 230, ${(0.72 * fade).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(84, 172, 210, 0)');
        } else {
          grad.addColorStop(0, `rgba(248, 252, 255, ${(0.92 * fade).toFixed(3)})`);
          grad.addColorStop(0.3, `rgba(202, 224, 244, ${(0.58 * fade).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(202, 224, 244, 0)');
        }

        ctx.save();
        ctx.strokeStyle = grad;
        ctx.lineWidth = m.width;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();

        ctx.fillStyle = `rgba(248, 252, 255, ${(0.95 * fade).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.width * 1.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('eridani:wish-meteor', onWishMeteor);
    };
  }, []);

  const pal = WING_PALETTES[activeWing] || WING_PALETTES.observatory;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      style={{
        background: `linear-gradient(180deg, ${pal.baseTop} 0%, ${pal.baseBottom} 100%)`,
      }}
    >
      {/* 1. 实时流动深空画布（深空星云 + 佩特罗瓦噬星体弧流 + 流动群星河 + 探测炮/流星） */}
      <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full" />

      {/* 2. 极轻展厅原画氛围色晕 */}
      {artUrl && (
        <img
          src={artUrl}
          alt=""
          className="absolute inset-0 h-full w-full scale-110 object-cover opacity-[0.07] mix-blend-screen blur-[64px] saturate-[1.1] transition-opacity duration-1000"
        />
      )}

      {/* 3. 极细天文星轨矢量线 */}
      <svg
        viewBox="0 0 1440 900"
        fill="none"
        className="absolute inset-0 h-full w-full"
        style={{ color: pal.orbitStroke }}
        preserveAspectRatio="xMidYMid slice"
      >
        <circle cx="1190" cy="175" r="320" stroke="currentColor" strokeWidth="0.7" strokeDasharray="3 9" />
        <circle cx="1190" cy="175" r="510" stroke="currentColor" strokeWidth="0.45" />
        <ellipse
          cx="250"
          cy="760"
          rx="440"
          ry="150"
          transform="rotate(-18 250 760)"
          stroke="currentColor"
          strokeWidth="0.6"
        />
      </svg>

      {/* 4. 顶层轻量光学磨玻璃柔光护幕（柔化流动星光不抢内容，同时保持通透不压黑） */}
      <div
        className="absolute inset-0"
        style={{
          backdropFilter: 'blur(2.5px) saturate(112%)',
          WebkitBackdropFilter: 'blur(2.5px) saturate(112%)',
          background: `radial-gradient(ellipse at 50% 24%, ${pal.veilCenter} 0%, ${pal.veilEdge} 100%)`,
        }}
      />
    </div>
  );
};
