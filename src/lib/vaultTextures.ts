import * as THREE from 'three';

/**
 * 程序化生成细微哑光颗粒粗糙度贴图（用于模拟真实 Switch ABS 卡带外壳与金属拉丝）
 */
export function createMicroGrainTexture(size = 256, mode: 'matte' | 'brushed' = 'matte'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;

  for (let y = 0; y < size; y++) {
    const rowJitter = mode === 'brushed' ? (Math.random() - 0.5) * 28 : 0;
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const n =
        mode === 'brushed'
          ? 128 + rowJitter + (Math.random() - 0.5) * 14
          : 155 + (Math.random() - 0.5) * 34;
      const v = Math.max(0, Math.min(255, Math.round(n)));
      d[idx] = v;
      d[idx + 1] = v;
      d[idx + 2] = v;
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 程序化生成 Switch 实体卡带背面（精密镀金金手指触点 + 黑色塑料导轨肋条 + 镭雕型号）
 * 同时返回 colorMap 与 metalnessMap，确保只有金手指区域呈现真实 24K 镀金高反光！
 */
export function createSwitchBackTextures(serial = 'LA-H-OW22M-ERIDANI'): {
  colorMap: THREE.CanvasTexture;
  metalnessMap: THREE.CanvasTexture;
} {
  const w = 512;
  const h = 740;

  const cCanvas = document.createElement('canvas');
  cCanvas.width = w;
  cCanvas.height = h;
  const c = cCanvas.getContext('2d')!;

  const mCanvas = document.createElement('canvas');
  mCanvas.width = w;
  mCanvas.height = h;
  const m = mCanvas.getContext('2d')!;

  // 哑光深炭灰外壳底色
  c.fillStyle = '#24262b';
  c.fillRect(0, 0, w, h);
  m.fillStyle = '#080808';
  m.fillRect(0, 0, w, h);

  // 顶部横向细凹槽
  c.fillStyle = '#191b1f';
  c.fillRect(28, 34, w - 56, 12);
  c.fillStyle = 'rgba(255,255,255,0.06)';
  c.fillRect(28, 46, w - 56, 2);

  // 顶部中央雕刻铭文与 CE / 编码
  c.fillStyle = 'rgba(210, 215, 224, 0.42)';
  c.font = '600 22px "Inter", sans-serif';
  c.textAlign = 'center';
  c.fillText('ERIDANI ARCHIVE · HAC-008', w / 2, 118);

  c.fillStyle = 'rgba(185, 190, 200, 0.34)';
  c.font = '500 17px "JetBrains Mono", monospace';
  c.fillText(serial, w / 2, 152);
  c.fillText('MADE FOR COLLECTORS · 22 MIN LOOP', w / 2, 182);

  // 中部下沉面板边框
  c.strokeStyle = 'rgba(255,255,255,0.06)';
  c.lineWidth = 3;
  c.strokeRect(42, 220, w - 84, 108);
  c.fillStyle = '#1e2025';
  c.fillRect(44, 222, w - 88, 104);
  c.fillStyle = 'rgba(210, 215, 225, 0.25)';
  c.font = '500 15px "JetBrains Mono", monospace';
  c.fillText('ARCHAEOLOGIST EDITION · TIMBER HEARTH', w / 2, 270);
  c.fillText('PAT. PEND. · 40 ERIDANI', w / 2, 298);

  // 底部触点凹窗底板（深绿色 PCB 基材）
  const slotX = 48;
  const slotY = 368;
  const slotW = w - 96;
  const slotH = 314;

  c.fillStyle = '#142921';
  c.fillRect(slotX, slotY, slotW, slotH);

  // 8 条高精密镀金金手指触点 + 黑色塑料隔离肋条
  const pinCount = 8;
  const ribW = 11;
  const totalRibs = (pinCount + 1) * ribW;
  const pinW = (slotW - totalRibs) / pinCount;

  for (let i = 0; i < pinCount; i++) {
    const px = slotX + ribW + i * (pinW + ribW);
    const pinTop = slotY + 18 + (i === 0 || i === pinCount - 1 ? 14 : 0);
    const pinH = slotH - (pinTop - slotY) - 18;

    // 镀金高光渐变
    const g = c.createLinearGradient(px, pinTop, px + pinW, pinTop + pinH);
    g.addColorStop(0, '#c89b3c');
    g.addColorStop(0.28, '#f6db88');
    g.addColorStop(0.55, '#d4a443');
    g.addColorStop(0.8, '#fae29c');
    g.addColorStop(1, '#a97b25');

    c.fillStyle = g;
    c.fillRect(px + 2, pinTop, pinW - 4, pinH);

    // 触点末端圆润斜边高光
    c.fillStyle = 'rgba(255,248,215,0.45)';
    c.fillRect(px + 4, pinTop + 6, pinW - 8, 8);

    // 金属度贴图：仅金手指区域纯白（全金属）
    m.fillStyle = '#f5f5f5';
    m.fillRect(px + 2, pinTop, pinW - 4, pinH);
  }

  // 塑料隔离肋条（略微凸起的暗色竖条）
  for (let i = 0; i <= pinCount; i++) {
    const rx = slotX + i * (pinW + ribW);
    c.fillStyle = '#1a1c20';
    c.fillRect(rx, slotY, ribW, slotH);
    c.fillStyle = 'rgba(255,255,255,0.07)';
    c.fillRect(rx + 1, slotY, 2, slotH);
  }

  // 底部边缘导槽外框
  c.strokeStyle = '#121316';
  c.lineWidth = 8;
  c.strokeRect(slotX - 2, slotY - 2, slotW + 4, slotH + 4);

  const colorMap = new THREE.CanvasTexture(cCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = 8;

  const metalnessMap = new THREE.CanvasTexture(mCanvas);
  metalnessMap.anisotropy = 4;

  return { colorMap, metalnessMap };
}

/**
 * 程序化生成 4K UHD 蓝光铁盒或黑胶封套的高清封底印刷贴图
 */
export function createCaseBackTexture(opts: {
  bg: string;
  accent: string;
  kicker: string;
  title: string;
  synopsis: string;
  specs: string[];
  tracks: string[];
  code: string;
}): THREE.CanvasTexture {
  const w = 680;
  const h = 920;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = opts.bg;
  ctx.fillRect(0, 0, w, h);

  // 顶角星辉渐变
  const grad = ctx.createRadialGradient(w * 0.8, h * 0.14, 10, w * 0.8, h * 0.14, 420);
  grad.addColorStop(0, `${opts.accent}38`);
  grad.addColorStop(1, 'transparent');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // 细边框
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, w - 72, h - 72);

  // 抬头标识
  ctx.fillStyle = opts.accent;
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText(opts.kicker, 64, 96);

  // 标题
  ctx.fillStyle = '#f5f4ef';
  ctx.font = '600 40px "Noto Serif SC", Georgia, serif';
  ctx.fillText(opts.title, 64, 152);

  // 导言自动换行
  ctx.fillStyle = 'rgba(232, 236, 242, 0.78)';
  ctx.font = '400 20px "Inter", "PingFang SC", sans-serif';
  let y = 208;
  const maxChars = 25;
  for (let i = 0; i < opts.synopsis.length; i += maxChars) {
    ctx.fillText(opts.synopsis.slice(i, i + maxChars), 64, y);
    y += 32;
  }

  // 分割线
  y += 18;
  ctx.strokeStyle = 'rgba(255,255,255,0.15)';
  ctx.beginPath();
  ctx.moveTo(64, y);
  ctx.lineTo(w - 64, y);
  ctx.stroke();

  // 收录档案 / 曲目表
  y += 44;
  ctx.fillStyle = opts.accent;
  ctx.font = '600 15px "JetBrains Mono", monospace';
  ctx.fillText('ARCHIVAL CONTENTS / 收录内容', 64, y);

  y += 34;
  ctx.fillStyle = 'rgba(244, 242, 236, 0.88)';
  ctx.font = '400 18px "JetBrains Mono", "PingFang SC", monospace';
  opts.tracks.forEach((line) => {
    ctx.fillText(line, 64, y);
    y += 31;
  });

  // 底部硬件规格徽标栏
  const specY = h - 196;
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.moveTo(64, specY);
  ctx.lineTo(w - 64, specY);
  ctx.stroke();

  let sx = 64;
  ctx.font = '600 14px "JetBrains Mono", monospace';
  opts.specs.forEach((sp) => {
    const tw = ctx.measureText(sp).width + 22;
    ctx.strokeStyle = 'rgba(255,255,255,0.34)';
    ctx.strokeRect(sx, specY + 24, tw, 30);
    ctx.fillStyle = '#f2f3f6';
    ctx.fillText(sp, sx + 11, specY + 44);
    sx += tw + 12;
  });

  // 底部条形码装饰与藏品编号
  const barX = 64;
  const barY = h - 110;
  ctx.fillStyle = '#f5f4ef';
  ctx.fillRect(barX, barY, 178, 44);
  ctx.fillStyle = '#111216';
  for (let bx = 8; bx < 170; bx += 5) {
    const bw = (bx * 7) % 3 === 0 ? 3 : 1.5;
    ctx.fillRect(barX + bx, barY + 5, bw, 34);
  }

  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '500 15px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(opts.code, w - 64, barY + 28);
  ctx.textAlign = 'left';

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * 程序化生成书脊贴图（4K 蓝光铁盒 / 黑胶侧脊）
 */
export function createSpineTexture(bg: string, accent: string, title: string, tag: string): THREE.CanvasTexture {
  const w = 128;
  const h = 920;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 顶部与底部装饰色条
  ctx.fillStyle = accent;
  ctx.fillRect(24, 48, w - 48, 8);
  ctx.fillRect(24, h - 56, w - 48, 8);

  // 旋转 90 度书脊标题
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(Math.PI / 2);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f4f5f8';
  ctx.font = '600 32px "Inter", "Noto Serif SC", sans-serif';
  ctx.fillText(title, 0, 0);
  ctx.restore();

  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '600 16px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(tag, w / 2, h - 86);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 自定义 GLSL ShaderMaterial：光盘 / 4K 蓝光盘背面的真实物理彩虹激光衍射数据层
 * 旋转光盘时随视角与径向微纹产生流动的薄膜干涉七彩棱镜光晕。
 */
export function createOpticalDiscBackMaterial(tint: 'bluray' | 'silver' = 'silver'): THREE.ShaderMaterial {
  const baseTint =
    tint === 'bluray'
      ? new THREE.Color('#6fa6e8')
      : new THREE.Color('#d8dde6');

  return new THREE.ShaderMaterial({
    uniforms: {
      uBaseTint: { value: baseTint },
      uIntensity: { value: tint === 'bluray' ? 0.92 : 0.78 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uBaseTint;
      uniform float uIntensity;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vWorldPos;

      vec3 spectral(float t) {
        return 0.52 + 0.48 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67)));
      }

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        float angle = atan(p.y, p.x);

        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 N = normalize(vNormalW);
        vec3 L1 = normalize(vec3(2.4, 3.2, 4.0));
        vec3 L2 = normalize(vec3(-2.8, -1.6, 3.0));

        // 径向微纹衍射方向
        float ndotv = clamp(abs(dot(N, V)), 0.0, 1.0);
        float aniso1 = sin(angle * 2.0 + dot(V.xy, vec2(3.5, -2.5)));
        float aniso2 = cos(angle * 2.0 - dot(V.xy, vec2(2.8, 3.1)));

        // 薄膜干涉相位
        float phase = r * 1.45 + aniso1 * 0.55 + (1.0 - ndotv) * 1.85;
        vec3 rainbow = spectral(phase);

        // 两条对称扇形折射高光带（真实光盘特征）
        float fan = pow(max(0.0, abs(aniso1)), 4.5) * 0.72 + pow(max(0.0, abs(aniso2)), 7.0) * 0.45;
        float spec1 = pow(max(dot(reflect(-L1, N), V), 0.0), 42.0);
        float spec2 = pow(max(dot(reflect(-L2, N), V), 0.0), 28.0);

        // 极细密同心数据环纹
        float grooves = 0.94 + 0.06 * sin(r * 220.0);

        // 内圈透明聚碳酸酯固定环与数据区分界线
        float innerRing = smoothstep(0.32, 0.35, r);
        float outerEdge = 1.0 - smoothstep(0.96, 1.0, r);

        vec3 metalBase = uBaseTint * (0.48 + 0.38 * ndotv) * grooves;
        vec3 color = mix(vec3(0.68, 0.72, 0.78), metalBase + rainbow * fan * uIntensity, innerRing);
        color += vec3(1.0, 0.98, 0.95) * (spec1 * 0.65 + spec2 * 0.3);
        color *= mix(0.72, 1.0, outerEdge);

        gl_FragColor = vec4(color, 1.0);
      }
    `,
    side: THREE.DoubleSide,
  });
}

/**
 * 将海报/封面图合成为高精细印刷级 4K 蓝光/游戏光盘正面盘面贴图
 * 自动叠印 4K ULTRA HD 徽标、天仓五轨道坐标环、精细外缘印刷环与中央透明聚碳酸酯固定圈
 */
export function createDiscLabelTexture(
  img: HTMLImageElement | null,
  opts: {
    title: string;
    subtitle: string;
    badge: string;
    accent: string;
    bg: string;
    serial: string;
  }
): THREE.CanvasTexture {
  const size = 1024;
  const cx = size / 2;
  const cy = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = opts.bg;
  ctx.fillRect(0, 0, size, size);

  // 圆形裁剪绘入主视觉原画
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.495, 0, Math.PI * 2);
  ctx.clip();

  if (img && img.naturalWidth > 0) {
    const scale = Math.max(size / img.naturalWidth, size / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    ctx.drawImage(img, cx - dw / 2, cy - dh / 2, dw, dh);
    // 顶部与底部柔和暗角，让印刷铭文清晰精致
    const vig = ctx.createRadialGradient(cx, cy, size * 0.16, cx, cy, size * 0.5);
    vig.addColorStop(0, 'rgba(6,10,18,0.08)');
    vig.addColorStop(0.68, 'rgba(6,10,18,0.22)');
    vig.addColorStop(1, 'rgba(6,10,18,0.72)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, size, size);
  } else {
    const g = ctx.createRadialGradient(cx * 0.78, cy * 0.72, 30, cx, cy, size * 0.52);
    g.addColorStop(0, opts.accent);
    g.addColorStop(0.55, opts.bg);
    g.addColorStop(1, '#070b14');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }

  // 金属拉丝微轨道同心圆装饰
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.445, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = `${opts.accent}88`;
  ctx.setLineDash([8, 12]);
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.425, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // 顶部弧形微字标
  ctx.fillStyle = 'rgba(244,248,255,0.92)';
  ctx.font = '700 38px "Cormorant Garamond", "Noto Serif SC", serif';
  ctx.textAlign = 'center';
  ctx.fillText(opts.title, cx, 198);

  ctx.fillStyle = opts.accent;
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText(opts.subtitle, cx, 232);

  // 底部 4K UHD / 收藏编码铭文
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText(opts.badge, cx, size - 190);

  ctx.fillStyle = 'rgba(220,232,248,0.68)';
  ctx.font = '500 15px "JetBrains Mono", monospace';
  ctx.fillText(opts.serial, cx, size - 156);

  // 中央透明金属固定环（镜面圈 + 夹持齿纹）
  const clampGrad = ctx.createRadialGradient(cx, cy, size * 0.08, cx, cy, size * 0.17);
  clampGrad.addColorStop(0, '#0c0f15');
  clampGrad.addColorStop(0.55, '#9ea8b8');
  clampGrad.addColorStop(0.72, '#e6edf7');
  clampGrad.addColorStop(0.86, '#5f6b7e');
  clampGrad.addColorStop(1, 'rgba(255,255,255,0.25)');
  ctx.fillStyle = clampGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.165, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.165, 0, Math.PI * 2);
  ctx.stroke();

  // 内孔暗影环
  ctx.fillStyle = '#090b10';
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.082, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * 将真实官方竖版原画装帧为 Nintendo Switch 实体零售卡带盒正面封面
 * 精准叠加左上角官方红色 Switch 角标、底部出版徽标与 ESRB 分级标，保留完整官方原画主体
 */
export function createSwitchBoxFrontTexture(img: HTMLImageElement | null): THREE.CanvasTexture {
  const w = 680;
  const h = 1100; // 严格匹配真机 Switch 实体盒 105mm × 170mm 比例
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0c131d';
  ctx.fillRect(0, 0, w, h);

  if (img && img.naturalWidth > 0) {
    const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
  }

  // 左上角经典 Nintendo Switch 红底白标角章
  const bw = 118;
  const bh = 122;
  ctx.fillStyle = '#e60012';
  ctx.fillRect(0, 0, bw, bh);

  // 简化精准的 Joy-Con 双手柄标志（纯几何矢量）
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(29, 18, 24, 52, [10, 2, 2, 10]);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(41, 34, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(63, 18, 24, 52, [2, 10, 10, 2]);
  ctx.fill();
  ctx.fillStyle = '#e60012';
  ctx.beginPath();
  ctx.arc(75, 48, 4.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 12px "Inter", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NINTENDO', bw / 2, 92);
  ctx.font = '800 15px "Inter", sans-serif';
  ctx.fillText('SWITCH', bw / 2, 110);

  // 底部淡色渐变护住出版商与版本标
  const botGrad = ctx.createLinearGradient(0, h - 140, 0, h);
  botGrad.addColorStop(0, 'rgba(8,12,18,0)');
  botGrad.addColorStop(1, 'rgba(8,12,18,0.82)');
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, h - 140, w, 140);

  ctx.fillStyle = '#f5b76a';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillText('ARCHAEOLOGIST EDITION', w / 2, h - 84);

  // 左下角 ESRB E10+ 分级方标
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(28, h - 78, 46, 62);
  ctx.fillStyle = '#111111';
  ctx.fillRect(31, h - 75, 40, 14);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 9px "Inter", sans-serif';
  ctx.fillText('EVERYONE', 51, h - 65);
  ctx.fillStyle = '#111111';
  ctx.font = '900 22px "Inter", sans-serif';
  ctx.fillText('E10+', 51, h - 38);
  ctx.font = '700 8px "Inter", sans-serif';
  ctx.fillText('ESRB', 51, h - 22);

  // 右下角 Annapurna / Mobius / iam8bit 出版印记
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = '700 14px "Inter", sans-serif';
  ctx.fillText('ANNAPURNA INTERACTIVE', w - 28, h - 46);
  ctx.fillStyle = 'rgba(255,255,255,0.62)';
  ctx.font = '600 11px "JetBrains Mono", monospace';
  ctx.fillText('MOBIUS DIGITAL · IAM8BIT', w - 28, h - 26);
  ctx.textAlign = 'left';

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * 将真实官方原画制作成实体 Switch 卡带正面微缩贴纸（顶部红底标 + 官方原画 + 底部卡带编码）
 */
export function createSwitchCartLabelTexture(
  img: HTMLImageElement | null,
  serial = 'LA-H-AT33A-USA'
): THREE.CanvasTexture {
  const w = 512;
  const h = 640;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0d1520';
  ctx.fillRect(0, 0, w, h);

  if (img && img.naturalWidth > 0) {
    const scale = Math.max(w / img.naturalWidth, (h - 76) / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    ctx.drawImage(img, (w - dw) / 2, 76 + (h - 76 - dh) / 2, dw, dh);
  }

  // 顶部经典 Nintendo Switch 红条
  ctx.fillStyle = '#e60012';
  ctx.fillRect(0, 0, w, 78);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 28px "Inter", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NINTENDO SWITCH', w / 2, 49);

  // 底部极简卡带序列号底条
  ctx.fillStyle = 'rgba(10,14,20,0.82)';
  ctx.fillRect(0, h - 54, w, 54);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '600 17px "JetBrains Mono", monospace';
  ctx.fillText(serial, w / 2, h - 21);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * 生成 4K Ultra HD 蓝光实体盒正面真实海报封面（自动叠加顶部 4K ULTRA HD 黑银典藏横幅）
 */
export function createBlurayFrontTexture(img: HTMLImageElement | null): THREE.CanvasTexture {
  const w = 720;
  const h = 980;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0b1018';
  ctx.fillRect(0, 0, w, h);

  const bannerH = 82;
  if (img && img.naturalWidth > 0) {
    const targetH = h - bannerH;
    const scale = Math.max(w / img.naturalWidth, targetH / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    ctx.drawImage(img, (w - dw) / 2, bannerH + (targetH - dh) / 2, dw, dh);
  }

  // 顶部经典 4K ULTRA HD 曜石黑银色顶条
  const topGrad = ctx.createLinearGradient(0, 0, w, bannerH);
  topGrad.addColorStop(0, '#090b10');
  topGrad.addColorStop(0.5, '#191e28');
  topGrad.addColorStop(1, '#0a0c12');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, w, bannerH);

  ctx.fillStyle = 'rgba(255,255,255,0.32)';
  ctx.fillRect(0, bannerH - 2, w, 2);

  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.font = '800 30px "Inter", sans-serif';
  ctx.fillText('4K  ULTRA HD', w / 2, 46);
  ctx.fillStyle = 'rgba(148, 197, 255, 0.88)';
  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.fillText('BLU-RAY  ·  IMAX 1.43 ENHANCED  ·  DOLBY ATMOS', w / 2, 68);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * 程序化生成 180g 黑胶唱片物理级同心密纹凹凸贴图 (bumpMap) 与粗糙度贴图 (roughnessMap)
 * 包含外缘 Lead-in 导引槽、数百条 V 型音槽微纹、4 道清晰的曲目静音高光分隔环 (Track Bands) 与内圈 Lead-out 槽。
 */
export function createVinylGrooveMaps(size = 1024): {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const b = bCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const r = rCanvas.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;
  const maxR = size * 0.495;

  b.fillStyle = '#808080';
  b.fillRect(0, 0, size, size);
  r.fillStyle = '#202020';
  r.fillRect(0, 0, size, size);

  const trackBands = [0.965, 0.82, 0.68, 0.54, 0.415];

  for (let rad = maxR * 0.39; rad < maxR * 0.985; rad += 1.55) {
    const norm = rad / maxR;
    const nearBand = trackBands.some((tb) => Math.abs(norm - tb) < 0.011);

    if (nearBand) {
      b.strokeStyle = '#929292';
      b.lineWidth = 1.4;
      r.strokeStyle = '#101010';
      r.lineWidth = 1.8;
    } else {
      const mod = 0.5 + 0.5 * Math.sin(rad * 0.43) * Math.cos(rad * 0.17);
      const bv = Math.round(92 + mod * 136);
      const rv = Math.round(48 + mod * 68);
      b.strokeStyle = `rgb(${bv},${bv},${bv})`;
      b.lineWidth = 1.0;
      r.strokeStyle = `rgb(${rv},${rv},${rv})`;
      r.lineWidth = 1.1;
    }

    b.beginPath();
    b.arc(cx, cy, rad, 0, Math.PI * 2);
    b.stroke();

    r.beginPath();
    r.arc(cx, cy, rad, 0, Math.PI * 2);
    r.stroke();
  }

  // 中心哑光铜版纸画芯区
  b.fillStyle = '#787878';
  b.beginPath();
  b.arc(cx, cy, maxR * 0.375, 0, Math.PI * 2);
  b.fill();

  r.fillStyle = '#c4c4c4';
  r.beginPath();
  r.arc(cx, cy, maxR * 0.375, 0, Math.PI * 2);
  r.fill();

  // 画芯压痕凹环
  b.strokeStyle = '#242424';
  b.lineWidth = 5;
  b.beginPath();
  b.arc(cx, cy, maxR * 0.245, 0, Math.PI * 2);
  b.stroke();

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.anisotropy = 8;
  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.anisotropy = 8;
  return { bumpMap, roughnessMap };
}

/**
 * 真实实体光盘正面丝印贴图（保留官方原画 + 中央镜面银色内反射环 + IFPI 微码环 + 外缘微高光）
 */
export function createAuthenticDiscFaceTexture(
  img: HTMLImageElement | null,
  opts: { bg: string; accent: string; code: string; badge?: string }
): THREE.CanvasTexture {
  const size = 1024;
  const cx = size / 2;
  const cy = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.492, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle = opts.bg;
  ctx.fillRect(0, 0, size, size);

  if (img && img.naturalWidth > 0) {
    const scale = Math.max(size / img.naturalWidth, size / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    ctx.drawImage(img, cx - dw / 2, cy - dh / 2, dw, dh);
  }

  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.482, 0, Math.PI * 2);
  ctx.stroke();

  if (opts.badge) {
    ctx.fillStyle = 'rgba(10, 14, 22, 0.76)';
    ctx.beginPath();
    ctx.roundRect(cx - 122, size * 0.76, 244, 34, 17);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 16px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(opts.badge, cx, size * 0.76 + 22);
  }

  // 真实光盘中央镜面银色内反射环（Mirror Band）+ 激光微码纹
  const mirrorGrad = ctx.createRadialGradient(cx, cy, size * 0.145, cx, cy, size * 0.22);
  mirrorGrad.addColorStop(0, '#c8d2df');
  mirrorGrad.addColorStop(0.35, '#f2f6fc');
  mirrorGrad.addColorStop(0.65, '#8b97a8');
  mirrorGrad.addColorStop(0.88, '#dce5f2');
  mirrorGrad.addColorStop(1, 'rgba(255,255,255,0.35)');
  ctx.fillStyle = mirrorGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.215, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.215, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(30,40,55,0.45)';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.188, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = 'rgba(28,36,48,0.68)';
  ctx.font = '600 11px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`IFPI L574 · ${opts.code}`, cx, cy + size * 0.175);

  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
