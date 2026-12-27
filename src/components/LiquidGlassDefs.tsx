import React, { useEffect, useState } from 'react';

/**
 * 动态生成基于凸透镜曲面法线的 RGB 位移贴图，为 Apple Liquid Glass 悬浮层
 * 提供极克制的边缘光学折射（无廉价彩虹噪点，仅在边缘 12% 呈现温润折射）。
 */
function buildConvexDisplacementDataUrl(size = 128): string {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const img = ctx.createImageData(size, size);
  const data = img.data;
  const rim = 0.16;

  for (let y = 0; y < size; y++) {
    const ny = (y / (size - 1)) * 2 - 1;
    for (let x = 0; x < size; x++) {
      const nx = (x / (size - 1)) * 2 - 1;

      // 距四边归一化距离，仅在边缘形成平滑的圆角液态折射唇边
      const dxEdge = 1 - Math.abs(nx);
      const dyEdge = 1 - Math.abs(ny);
      const edgeDist = Math.min(dxEdge, dyEdge);

      let dispX = 0;
      let dispY = 0;
      if (edgeDist < rim) {
        const t = 1 - edgeDist / rim; // 0 -> 1 越靠边缘越弯折
        const curve = Math.sin(t * Math.PI * 0.5) * t;
        dispX = -Math.sign(nx) * curve * 0.42;
        dispY = -Math.sign(ny) * curve * 0.42;
      }

      const idx = (y * size + x) * 4;
      data[idx] = Math.round(128 + dispX * 127);
      data[idx + 1] = Math.round(128 + dispY * 127);
      data[idx + 2] = 128;
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL('image/png');
}

export const LiquidGlassDefs: React.FC = () => {
  const [mapUrl, setMapUrl] = useState<string>('');

  useEffect(() => {
    setMapUrl(buildConvexDisplacementDataUrl(128));
  }, []);

  if (!mapUrl) return null;

  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none fixed h-0 w-0 overflow-hidden opacity-0"
      width="0"
      height="0"
    >
      <defs>
        <filter
          id="liquid-glass-refraction"
          x="-6%"
          y="-6%"
          width="112%"
          height="112%"
          colorInterpolationFilters="sRGB"
        >
          <feImage
            href={mapUrl}
            x="0"
            y="0"
            width="100%"
            height="100%"
            preserveAspectRatio="none"
            result="dispMap"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="dispMap"
            scale="10"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  );
};
