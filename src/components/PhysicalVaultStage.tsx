import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Disc3, Flame, Pause, Play, RotateCcw, RotateCw, Sparkles, Sun, Volume2 } from 'lucide-react';
import { VAULT_ARTIFACTS, type VaultArtifactSpec } from '../lib/vaultItems';
import { buildVaultArtifact, type BuiltVaultArtifact } from '../lib/vaultGeometry';
import { useAudio } from '../lib/AudioContext';

type LightingPreset = 'studio' | 'cosmic' | 'campfire';

interface PhysicalVaultStageProps {
  /** 仅展示指定展厅藏品；省略则展示全馆 4 件实体藏品陈列柜 */
  filterWing?: 'outer-wilds' | 'project-hail-mary' | 'convergence';
  defaultArtifactId?: string;
  compact?: boolean;
}

const LIGHT_PRESETS: Record<
  LightingPreset,
  { label: string; key: number; fill: number; rim: number; bg: string }
> = {
  studio: {
    label: '展柜柔光',
    key: 0xf4f8fc,
    fill: 0x8cc0d8,
    rim: 0xdbe8f4,
    bg: 'radial-gradient(circle at 50% 42%, rgba(110,181,204,0.16) 0%, rgba(10,18,30,0.86) 76%)',
  },
  campfire: {
    label: '炉边篝火',
    key: 0xffe4c8,
    fill: 0xe28743,
    rim: 0x6eb5cc,
    bg: 'radial-gradient(circle at 50% 42%, rgba(226,135,67,0.18) 0%, rgba(12,19,29,0.86) 76%)',
  },
  cosmic: {
    label: '天仓五极光',
    key: 0xeaf4fc,
    fill: 0x6eb5cc,
    rim: 0xd96846,
    bg: 'radial-gradient(circle at 50% 42%, rgba(110,181,204,0.18) 0%, rgba(9,16,26,0.86) 76%)',
  },
};

export const PhysicalVaultStage: React.FC<PhysicalVaultStageProps> = ({
  filterWing,
  defaultArtifactId,
  compact = false,
}) => {
  const { playTrackById } = useAudio();

  const items = useMemo<VaultArtifactSpec[]>(() => {
    if (!filterWing) return VAULT_ARTIFACTS;
    return VAULT_ARTIFACTS.filter((a) => a.wingId === filterWing);
  }, [filterWing]);

  const [selectedId, setSelectedId] = useState<string>(
    defaultArtifactId || items[0]?.id || VAULT_ARTIFACTS[0].id
  );
  const [autoSpin, setAutoSpin] = useState(true);
  const [ejected, setEjected] = useState(false);
  const [flippedBack, setFlippedBack] = useState(false);
  const [weathered, setWeathered] = useState(false);
  const [lightPreset, setLightPreset] = useState<LightingPreset>(
    filterWing === 'project-hail-mary' ? 'cosmic' : filterWing === 'outer-wilds' ? 'campfire' : 'studio'
  );
  const [loadingModel, setLoadingModel] = useState(true);

  const activeSpec = useMemo(
    () => items.find((i) => i.id === selectedId) || items[0],
    [items, selectedId]
  );

  const mountRef = useRef<HTMLDivElement | null>(null);
  const holderRef = useRef<THREE.Group | null>(null);
  const builtRef = useRef<BuiltVaultArtifact | null>(null);
  const lightsRef = useRef<{
    key?: THREE.DirectionalLight;
    fill?: THREE.PointLight;
    rim?: THREE.PointLight;
  }>({});

  const stateRef = useRef({
    targetRotX: 0.14,
    targetRotY: -0.34,
    curRotX: 0.14,
    curRotY: -0.34,
    zoom: 5.5,
    targetZoom: 5.5,
    pointerX: 0,
    pointerY: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
    autoSpin: true,
    ejected: false,
    weathered: false,
    ejectProgress: 0,
  });

  useEffect(() => {
    stateRef.current.autoSpin = autoSpin;
  }, [autoSpin]);

  useEffect(() => {
    stateRef.current.ejected = ejected;
  }, [ejected]);

  useEffect(() => {
    stateRef.current.weathered = weathered;
    const built = builtRef.current;
    if (!built) return;
    built.wearMaterials.forEach((m) => {
      m.roughness = weathered ? Math.min(0.85, m.roughness + 0.18) : Math.max(0.18, m.roughness - 0.18);
      m.clearcoat = weathered ? 0.12 : 0.62;
      m.needsUpdate = true;
    });
  }, [weathered]);

  useEffect(() => {
    const p = LIGHT_PRESETS[lightPreset];
    if (lightsRef.current.key) lightsRef.current.key.color.setHex(p.key);
    if (lightsRef.current.fill) lightsRef.current.fill.color.setHex(p.fill);
    if (lightsRef.current.rim) lightsRef.current.rim.color.setHex(p.rim);
  }, [lightPreset]);

  // 1. 单实例 WebGLRenderer + RoomEnvironment 生命周期（仅挂载一次，切换藏品不再销毁重建上下文！）
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      36,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      50
    );
    camera.position.set(0, 0, stateRef.current.zoom);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.045);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 1.12;

    const hemi = new THREE.HemisphereLight(0xfff8eb, 0x16141a, 0.72);
    scene.add(hemi);

    const p = LIGHT_PRESETS[lightPreset];
    const keyLight = new THREE.DirectionalLight(p.key, 2.35);
    keyLight.position.set(3.4, 4.6, 5.2);
    scene.add(keyLight);

    const fillLight = new THREE.PointLight(p.fill, 15, 16);
    fillLight.position.set(-4.2, -1.2, 4.4);
    scene.add(fillLight);

    const rimLight = new THREE.PointLight(p.rim, 18, 16);
    rimLight.position.set(2.8, 3.0, -4.6);
    scene.add(rimLight);

    const cursorLight = new THREE.PointLight(0xffefc8, 9.5, 13);
    cursorLight.position.set(0, 0, 4.6);
    scene.add(cursorLight);

    lightsRef.current = { key: keyLight, fill: fillLight, rim: rimLight };

    // 底部柔和物理接触阴影
    const shCanvas = document.createElement('canvas');
    shCanvas.width = 256;
    shCanvas.height = 256;
    const sctx = shCanvas.getContext('2d')!;
    const sg = sctx.createRadialGradient(128, 128, 12, 128, 128, 122);
    sg.addColorStop(0, 'rgba(0,0,0,0.62)');
    sg.addColorStop(0.55, 'rgba(0,0,0,0.24)');
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 256, 256);
    const shadowTex = new THREE.CanvasTexture(shCanvas);

    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 2.6),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -2.06;
    scene.add(shadowPlane);

    const holder = new THREE.Group();
    scene.add(holder);
    holderRef.current = holder;

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    let rafId = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafId = requestAnimationFrame(animate);
        return;
      }

      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const st = stateRef.current;

      if (st.autoSpin && !st.dragging) {
        st.targetRotY += dt * 0.4;
      }

      st.curRotX += (st.targetRotX - st.curRotX) * 0.1;
      st.curRotY += (st.targetRotY - st.curRotY) * 0.1;
      st.zoom += (st.targetZoom - st.zoom) * 0.12;

      camera.position.z = st.zoom;

      holder.position.y = Math.sin(now * 0.0016) * 0.06;
      holder.rotation.x = st.curRotX;
      holder.rotation.y = st.curRotY;

      cursorLight.position.x += (st.pointerX * 3.4 - cursorLight.position.x) * 0.12;
      cursorLight.position.y += (st.pointerY * 2.6 - cursorLight.position.y) * 0.12;

      const built = builtRef.current;
      const goal = st.ejected ? 1 : 0;
      st.ejectProgress += (goal - st.ejectProgress) * 0.095;

      if (built?.switchCoverPivot && built?.switchCartridge) {
        built.switchCoverPivot.rotation.y = -st.ejectProgress * 2.06;
        const lift = Math.max(0, (st.ejectProgress - 0.18) / 0.82);
        built.switchCartridge.position.set(
          lift * 0.92,
          -0.35 + lift * 0.48,
          -0.025 + lift * 1.24
        );
        const s = 1 + lift * 0.58;
        built.switchCartridge.scale.set(s, s, s);
        built.switchCartridge.rotation.y = lift > 0.05 ? Math.sin(now * 0.0014) * 0.35 * lift : 0;
        holder.position.x = st.ejectProgress * 0.52;
      } else if (built?.ejectableDisc) {
        const disc = built.ejectableDisc;
        disc.position.x = 0.05 + st.ejectProgress * 1.55;
        disc.position.z = -0.01 + st.ejectProgress * 0.22;
        if (st.ejectProgress > 0.08) {
          disc.rotation.z -= dt * 0.65 * st.ejectProgress;
        }
        holder.position.x = -st.ejectProgress * 0.58;
      } else {
        holder.position.x = 0;
      }

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      builtRef.current?.dispose();
      builtRef.current = null;
      holderRef.current = null;
      shadowPlane.geometry.dispose();
      (shadowPlane.material as THREE.Material).dispose();
      shadowTex.dispose();
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2. 切换实体藏品时，在既有场景中热替换模型（零 WebGL 上下文重建、零闪烁）
  useEffect(() => {
    setEjected(false);
    setFlippedBack(false);
    setWeathered(false);
    stateRef.current.ejected = false;
    stateRef.current.ejectProgress = 0;
    stateRef.current.targetRotX = 0.12;
    stateRef.current.targetRotY = -0.32;
    stateRef.current.targetZoom = activeSpec.kind === 'switch-box-and-cart' ? 5.8 : 5.6;

    let cancelled = false;
    setLoadingModel(true);

    buildVaultArtifact(activeSpec).then((built) => {
      const holder = holderRef.current;
      if (cancelled || !holder) {
        built.dispose();
        return;
      }
      if (builtRef.current) {
        holder.remove(builtRef.current.root);
        builtRef.current.dispose();
      }
      builtRef.current = built;
      holder.add(built.root);
      setLoadingModel(false);
    });

    return () => {
      cancelled = true;
    };
  }, [activeSpec]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    stateRef.current.dragging = true;
    stateRef.current.lastX = e.clientX;
    stateRef.current.lastY = e.clientY;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    stateRef.current.pointerX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    stateRef.current.pointerY = -(((e.clientY - rect.top) / rect.height) * 2 - 1);

    if (!stateRef.current.dragging) return;
    const dx = e.clientX - stateRef.current.lastX;
    const dy = e.clientY - stateRef.current.lastY;
    stateRef.current.lastX = e.clientX;
    stateRef.current.lastY = e.clientY;
    stateRef.current.targetRotY += dx * 0.011;
    stateRef.current.targetRotX = Math.max(-1.15, Math.min(1.15, stateRef.current.targetRotX + dy * 0.009));
  };

  const handlePointerUp = () => {
    stateRef.current.dragging = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const next = stateRef.current.targetZoom + e.deltaY * 0.0025;
    stateRef.current.targetZoom = Math.max(3.4, Math.min(7.6, next));
  };

  const handleFlipBack = () => {
    const next = !flippedBack;
    setFlippedBack(next);
    setAutoSpin(false);
    stateRef.current.targetRotY = next ? Math.PI - 0.18 : -0.34;
    stateRef.current.targetRotX = next ? 0.06 : 0.14;
  };

  const handleResetView = () => {
    setFlippedBack(false);
    stateRef.current.targetRotX = 0.12;
    stateRef.current.targetRotY = -0.32;
    stateRef.current.targetZoom = activeSpec.kind === 'switch-box-and-cart' ? 5.8 : 5.6;
  };

  return (
    <section className="museum-card relative overflow-hidden rounded-[34px] p-5 sm:p-7">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* 左侧 3D 交互检视箱 */}
        <div
          className={`relative overflow-hidden rounded-[26px] border border-[var(--hairline)] lg:col-span-7 ${
            compact ? 'h-[360px] sm:h-[420px]' : 'h-[400px] sm:h-[480px]'
          }`}
          style={{ background: LIGHT_PRESETS[lightPreset].bg }}
        >
          <div
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'radial-gradient(rgba(255,222,150,0.3) 1px, transparent 1px)',
              backgroundSize: '26px 26px',
            }}
          />

          <div
            ref={mountRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onWheel={handleWheel}
            onDoubleClick={handleResetView}
            className="h-full w-full cursor-grab touch-none active:cursor-grabbing"
          />

          {loadingModel && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--hairline)] border-t-[var(--wing-accent)]" />
            </div>
          )}

          {/* 顶部提示徽章与灯光切换 */}
          <div className="pointer-events-none absolute inset-x-4 top-4 flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono-code inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline)] bg-black/45 px-3 py-1 text-[10.5px] text-[var(--ink-primary)] backdrop-blur-xl">
              <Sparkles className="h-3 w-3 text-[var(--wing-accent)]" />
              <span>拖拽 360° 把玩 · 滚轮缩放 · 双击归位</span>
            </span>

            <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-[var(--hairline)] bg-black/50 p-1 backdrop-blur-xl">
              {(Object.keys(LIGHT_PRESETS) as LightingPreset[]).map((key) => {
                const active = lightPreset === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setLightPreset(key)}
                    className={`rounded-full px-2.5 py-1 text-[10.5px] font-medium transition-colors ${
                      active
                        ? 'bg-[#eaf1f7] text-[#0b1320]'
                        : 'text-white/75 hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {key === 'studio' && <Sun className="mr-1 inline h-3 w-3" />}
                    {key === 'campfire' && <Flame className="mr-1 inline h-3 w-3" />}
                    {LIGHT_PRESETS[key].label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 底部把玩工具条 */}
          <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handleFlipBack}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline)] bg-black/50 px-3.5 py-1.5 text-[11.5px] font-medium text-[var(--ink-primary)] backdrop-blur-xl transition-colors hover:bg-white/14"
              >
                <RotateCw className="h-3.5 w-3.5 text-[var(--wing-accent)]" />
                <span>
                  {flippedBack
                    ? '翻回正面'
                    : activeSpec.kind === 'switch-box-and-cart'
                      ? ejected
                        ? '翻转看卡带镀金金手指'
                        : '翻转看卡带盒封底'
                      : activeSpec.kind === 'optical-disc'
                        ? '翻转看彩虹衍射面'
                        : '翻转看封底档案'}
                </span>
              </button>

              {activeSpec.supportsEject && (
                <button
                  type="button"
                  onClick={() => {
                    const next = !ejected;
                    setEjected(next);
                    if (activeSpec.kind === 'switch-box-and-cart' && next) {
                      setAutoSpin(false);
                      setFlippedBack(false);
                      stateRef.current.targetRotX = 0.08;
                      stateRef.current.targetRotY = 0.22;
                      stateRef.current.targetZoom = 6.2;
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[11.5px] font-semibold backdrop-blur-xl transition-all ${
                    ejected
                      ? 'btn-gold border-[var(--hairline-strong)]'
                      : 'border-[var(--hairline)] bg-[var(--wing-accent-soft)] text-[var(--ink-primary)] hover:bg-white/16'
                  }`}
                >
                  <Disc3 className={`h-3.5 w-3.5 ${ejected ? 'animate-spin' : ''}`} />
                  <span>
                    {ejected
                      ? activeSpec.retractLabel || '收回碟片'
                      : activeSpec.ejectLabel || '抽出碟片'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setWeathered((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-3 py-1.5 text-[11px] text-white/85 backdrop-blur-xl hover:bg-white/12"
              >
                <span>{weathered ? '质感：微旧岁月' : '质感：全新典藏'}</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setAutoSpin((v) => !v)}
                title={autoSpin ? '暂停自动旋转' : '开启展台慢旋'}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--hairline)] bg-black/50 text-[var(--ink-primary)] backdrop-blur-xl hover:bg-white/14"
              >
                {autoSpin ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={handleResetView}
                title="复位视角"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--hairline)] bg-black/50 text-[var(--ink-primary)] backdrop-blur-xl hover:bg-white/14"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* 右侧实体藏品展签与切换陈列托盘 */}
        <div className="flex flex-col justify-between gap-5 lg:col-span-5">
          <div className="space-y-4">
            <div>
              <p
                className="font-mono-code text-[11px] font-semibold uppercase tracking-[0.2em]"
                style={{ color: activeSpec.accent }}
              >
                {activeSpec.badge}
              </p>
              <h3 className="font-editorial mt-1.5 text-[27px] font-semibold leading-tight text-[var(--ink-primary)] sm:text-[31px]">
                {activeSpec.title}
              </h3>
              <p className="font-mono-code mt-1 text-[11.5px] text-[var(--ink-muted)]">
                {activeSpec.subtitle}
              </p>
            </div>

            <p className="text-[13.5px] leading-[1.8] text-[var(--ink-secondary)]">
              {activeSpec.description}
            </p>

            <div className="flex flex-wrap gap-2">
              <span className="font-mono-code rounded-full border border-[var(--hairline-strong)] bg-black/30 px-3 py-1 text-[11px] text-[var(--ink-primary)]">
                {activeSpec.edition}
              </span>
              <span className="font-mono-code rounded-full border border-[var(--hairline)] bg-[var(--bg-subtle)] px-3 py-1 text-[11px] text-[var(--ink-secondary)]">
                {activeSpec.catalogNo}
              </span>
            </div>

            <button
              type="button"
              onClick={() => playTrackById(activeSpec.linkedTrackId)}
              className="liquid-glass inline-flex items-center gap-2 rounded-full px-4 py-2 text-[12.5px] font-medium text-[var(--ink-primary)] transition-transform hover:scale-[1.02]"
            >
              <Volume2 className="h-3.5 w-3.5 text-[var(--wing-accent)]" />
              <span>同步试听原声《{activeSpec.linkedTrackTitle}》</span>
            </button>
          </div>

          {items.length > 1 && (
            <div className="space-y-2.5 border-t border-[var(--hairline)] pt-4">
              <p className="font-mono-code text-[10.5px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
                PHYSICAL VAULT · 切换 3D 实体藏品 ({items.length})
              </p>
              <div className="grid grid-cols-2 gap-2">
                {items.map((item) => {
                  const active = item.id === activeSpec.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      className="flex items-center gap-2.5 rounded-2xl border p-2 text-left transition-all"
                      style={{
                        borderColor: active ? 'rgba(244, 190, 94, 0.6)' : 'var(--hairline)',
                        background: active ? 'rgba(244, 190, 94, 0.12)' : 'rgba(12, 11, 16, 0.55)',
                      }}
                    >
                      <img
                        src={item.frontArtUrl}
                        alt={item.title}
                        className="h-10 w-10 shrink-0 rounded-xl object-cover shadow-sm"
                      />
                      <div className="min-w-0">
                        <div className="truncate text-[12px] font-semibold text-[var(--ink-primary)]">
                          {item.title.replace(/《.*?》/, '').trim() || item.title}
                        </div>
                        <div className="font-mono-code truncate text-[10px] text-[var(--ink-muted)]">
                          {item.spineTag}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
