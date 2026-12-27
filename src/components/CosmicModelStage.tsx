import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Box,
  Grid,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Sun,
  Volume2,
} from 'lucide-react';
import { COSMIC_MODELS, type CosmicModelSpec } from '../lib/cosmicModels';
import { useAudio } from '../lib/AudioContext';

interface CosmicModelStageProps {
  /** 指定展厅筛选对应三维模型；省略则展示全馆 8 件真实 3D 模型藏品 */
  filterWing?: 'outer-wilds' | 'project-hail-mary' | 'convergence';
  compact?: boolean;
}

type StageLightMode = 'deep-space' | 'studio-gold' | 'petrova-red';

const STAGE_LIGHTS: Record<
  StageLightMode,
  { label: string; key: number; fill: number; rim: number; bg: string }
> = {
  'deep-space': {
    label: '天仓五冷光',
    key: 0xeaf3fc,
    fill: 0x6eb5cc,
    rim: 0xd96846,
    bg: 'radial-gradient(circle at 50% 44%, rgba(110,181,204,0.16) 0%, rgba(10,18,30,0.86) 74%)',
  },
  'studio-gold': {
    label: '炉边篝火光',
    key: 0xfef1e4,
    fill: 0xe28743,
    rim: 0x7cc0d6,
    bg: 'radial-gradient(circle at 50% 44%, rgba(226,135,67,0.16) 0%, rgba(13,20,30,0.86) 74%)',
  },
  'petrova-red': {
    label: '佩特罗瓦红辉',
    key: 0xffe4d8,
    fill: 0xd96846,
    rim: 0x6eb5cc,
    bg: 'radial-gradient(circle at 50% 44%, rgba(217,104,70,0.18) 0%, rgba(14,18,28,0.86) 74%)',
  },
};

function disposeObject3D(obj: THREE.Object3D) {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        if (!m) return;
        const std = m as THREE.MeshStandardMaterial;
        std.map?.dispose();
        std.normalMap?.dispose();
        std.roughnessMap?.dispose();
        std.metalnessMap?.dispose();
        std.aoMap?.dispose();
        std.emissiveMap?.dispose();
        m.dispose();
      });
    }
  });
}

/**
 * 真实高精度三维模型交互馆（GLTFLoader + NASA 3D / Poly Haven PBR 资产）：
 * - 自动计算包围盒归一化缩放并居中，确保任意外部 GLB/GLTF 完美落座于展台中央
 * - 360° 丝滑阻尼拖拽、滚轮缩放、双击复位、一键线框网格透视、3 种影棚布光切换
 */
export const CosmicModelStage: React.FC<CosmicModelStageProps> = ({
  filterWing,
  compact = false,
}) => {
  const { playTrackById } = useAudio();

  const models = useMemo<CosmicModelSpec[]>(() => {
    if (!filterWing) return COSMIC_MODELS;
    return COSMIC_MODELS.filter((m) => m.wingId === filterWing);
  }, [filterWing]);

  const [selectedId, setSelectedId] = useState<string>(models[0]?.id || COSMIC_MODELS[0].id);
  const [autoSpin, setAutoSpin] = useState(true);
  const [wireframe, setWireframe] = useState(false);
  const [lightMode, setLightMode] = useState<StageLightMode>(
    filterWing === 'project-hail-mary'
      ? 'petrova-red'
      : filterWing === 'outer-wilds'
        ? 'studio-gold'
        : 'deep-space'
  );
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const activeSpec = useMemo(
    () => models.find((m) => m.id === selectedId) || models[0],
    [models, selectedId]
  );

  const mountRef = useRef<HTMLDivElement | null>(null);
  const loadedRootRef = useRef<THREE.Object3D | null>(null);
  const lightsRef = useRef<{
    key?: THREE.DirectionalLight;
    fill?: THREE.PointLight;
    rim?: THREE.PointLight;
  }>({});

  const ctrlRef = useRef({
    targetRotX: activeSpec.defaultRotX ?? 0.16,
    targetRotY: activeSpec.defaultRotY ?? -0.45,
    curRotX: activeSpec.defaultRotX ?? 0.16,
    curRotY: activeSpec.defaultRotY ?? -0.45,
    zoom: activeSpec.initialZoom ?? 4.6,
    targetZoom: activeSpec.initialZoom ?? 4.6,
    dragging: false,
    lastX: 0,
    lastY: 0,
    autoSpin: true,
  });

  useEffect(() => {
    ctrlRef.current.autoSpin = autoSpin;
  }, [autoSpin]);

  useEffect(() => {
    const p = STAGE_LIGHTS[lightMode];
    if (lightsRef.current.key) lightsRef.current.key.color.setHex(p.key);
    if (lightsRef.current.fill) lightsRef.current.fill.color.setHex(p.fill);
    if (lightsRef.current.rim) lightsRef.current.rim.color.setHex(p.rim);
  }, [lightMode]);

  useEffect(() => {
    const obj = loadedRootRef.current;
    if (!obj) return;
    obj.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh) {
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          if (m && 'wireframe' in m) {
            (m as THREE.MeshStandardMaterial).wireframe = wireframe;
          }
        });
      }
    });
  }, [wireframe]);

  useEffect(() => {
    ctrlRef.current.targetRotX = activeSpec.defaultRotX ?? 0.16;
    ctrlRef.current.targetRotY = activeSpec.defaultRotY ?? -0.45;
    ctrlRef.current.targetZoom = activeSpec.initialZoom ?? 4.6;
    setWireframe(false);
  }, [activeSpec]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      38,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.05,
      100
    );
    camera.position.set(0, 0.12, ctrlRef.current.zoom);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // 真实棚拍环境反射贴图
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.045);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 1.05;

    const p = STAGE_LIGHTS[lightMode];
    scene.add(new THREE.HemisphereLight(0xf8fbff, 0x161b26, 0.78));

    const keyLight = new THREE.DirectionalLight(p.key, 2.25);
    keyLight.position.set(4, 5, 5);
    scene.add(keyLight);

    const fillLight = new THREE.PointLight(p.fill, 14, 18);
    fillLight.position.set(-4.5, -1, 4);
    scene.add(fillLight);

    const rimLight = new THREE.PointLight(p.rim, 18, 18);
    rimLight.position.set(2.5, 3, -5);
    scene.add(rimLight);
    lightsRef.current = { key: keyLight, fill: fillLight, rim: rimLight };

    // 底部科技全息测量底座光环
    const ringGeo = new THREE.RingGeometry(1.18, 1.21, 72);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x7cc0d6,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
    });
    const baseRing = new THREE.Mesh(ringGeo, ringMat);
    baseRing.rotation.x = -Math.PI / 2;
    baseRing.position.y = -1.55;
    scene.add(baseRing);

    const holder = new THREE.Group();
    scene.add(holder);

    let disposed = false;
    setLoading(true);
    setLoadError(null);

    const loader = new GLTFLoader();
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('/draco/');
    loader.setDRACOLoader(dracoLoader);
    loader.load(
      activeSpec.modelUrl,
      (gltf) => {
        if (disposed) {
          disposeObject3D(gltf.scene);
          return;
        }
        const model = gltf.scene;
        // 自动计算真实包围盒并归一化缩放到 2.65 标准展示尺寸、精确居中
        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);
        const maxAxis = Math.max(size.x, size.y, size.z) || 1;
        const scale = 2.65 / maxAxis;
        model.scale.setScalar(scale);
        model.position.set(-center.x * scale, -center.y * scale, -center.z * scale);

        // 适度提升金属与环境光反射清晰度
        model.traverse((child) => {
          const mesh = child as THREE.Mesh;
          if (mesh.isMesh) {
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            mats.forEach((m) => {
              if (m && 'envMapIntensity' in m) {
                (m as THREE.MeshStandardMaterial).envMapIntensity = 1.25;
              }
            });
          }
        });

        loadedRootRef.current = model;
        holder.add(model);
        setLoading(false);
      },
      undefined,
      (err) => {
        if (!disposed) {
          setLoadError(err instanceof Error ? err.message : '三维网格模型加载失败');
          setLoading(false);
        }
      }
    );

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
    let lastNow = performance.now();
    const animate = (now: number) => {
      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;
      const c = ctrlRef.current;

      if (c.autoSpin && !c.dragging) {
        c.targetRotY += dt * 0.36;
      }

      c.curRotX += (c.targetRotX - c.curRotX) * 0.1;
      c.curRotY += (c.targetRotY - c.curRotY) * 0.1;
      c.zoom += (c.targetZoom - c.zoom) * 0.12;

      camera.position.z = c.zoom;
      holder.rotation.x = c.curRotX;
      holder.rotation.y = c.curRotY;
      holder.position.y = Math.sin(now * 0.0015) * 0.055;
      baseRing.rotation.z = now * 0.00025;

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      if (loadedRootRef.current) {
        disposeObject3D(loadedRootRef.current);
        loadedRootRef.current = null;
      }
      dracoLoader.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSpec.id]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    ctrlRef.current.dragging = true;
    ctrlRef.current.lastX = e.clientX;
    ctrlRef.current.lastY = e.clientY;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!ctrlRef.current.dragging) return;
    const dx = e.clientX - ctrlRef.current.lastX;
    const dy = e.clientY - ctrlRef.current.lastY;
    ctrlRef.current.lastX = e.clientX;
    ctrlRef.current.lastY = e.clientY;
    ctrlRef.current.targetRotY += dx * 0.011;
    ctrlRef.current.targetRotX = Math.max(
      -1.25,
      Math.min(1.25, ctrlRef.current.targetRotX + dy * 0.009)
    );
  };

  const handlePointerUp = () => {
    ctrlRef.current.dragging = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const next = ctrlRef.current.targetZoom + e.deltaY * 0.0025;
    ctrlRef.current.targetZoom = Math.max(2.3, Math.min(7.5, next));
  };

  const handleReset = () => {
    ctrlRef.current.targetRotX = activeSpec.defaultRotX ?? 0.16;
    ctrlRef.current.targetRotY = activeSpec.defaultRotY ?? -0.45;
    ctrlRef.current.targetZoom = activeSpec.initialZoom ?? 4.6;
  };

  return (
    <section className="museum-card relative overflow-hidden rounded-[34px] p-5 sm:p-7">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* 左侧：真实 GLB/GLTF 三维交互展柜 */}
        <div
          className={`relative overflow-hidden rounded-[26px] border border-white/12 lg:col-span-7 ${
            compact ? 'h-[360px] sm:h-[420px]' : 'h-[400px] sm:h-[470px]'
          }`}
          style={{ background: STAGE_LIGHTS[lightMode].bg }}
        >
          <div
            ref={mountRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onWheel={handleWheel}
            onDoubleClick={handleReset}
            className="h-full w-full cursor-grab touch-none active:cursor-grabbing"
          />

          {loading && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 text-white/80">
              <Loader2 className="h-7 w-7 animate-spin text-[var(--wing-accent)]" />
              <span className="font-mono-code text-[11px] tracking-wider">
                正在加载高精度 3D 网格资产…
              </span>
            </div>
          )}

          {loadError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-white/80">
              <Box className="h-8 w-8 text-[var(--wing-accent)]" />
              <p className="mt-2 text-[13px]">{loadError}</p>
            </div>
          )}

          {/* 顶部提示与棚拍光影切换 */}
          <div className="pointer-events-none absolute inset-x-4 top-4 flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono-code inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-3 py-1 text-[10.5px] text-white/90 backdrop-blur-xl">
              <Sparkles className="h-3 w-3" style={{ color: activeSpec.accent }} />
              <span>拖拽 360° 自由旋转 · 滚轮放大细观 · 双击归位</span>
            </span>

            <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-white/15 bg-black/45 p-1 backdrop-blur-xl">
              {(Object.keys(STAGE_LIGHTS) as StageLightMode[]).map((k) => {
                const active = lightMode === k;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setLightMode(k)}
                    className={`rounded-full px-2.5 py-1 text-[10.5px] font-medium transition-colors ${
                      active ? 'bg-white text-neutral-900' : 'text-white/75 hover:text-white'
                    }`}
                  >
                    <Sun className="mr-1 inline h-3 w-3" />
                    {STAGE_LIGHTS[k].label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 底部控制条：线框透视 / 自动慢旋 / 视角复位 */}
          <div className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setWireframe((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/45 px-3.5 py-1.5 text-[11.5px] font-medium text-white backdrop-blur-xl transition-colors hover:bg-white/20"
            >
              <Grid className="h-3.5 w-3.5" style={{ color: wireframe ? activeSpec.accent : undefined }} />
              <span>{wireframe ? '退出拓扑线框' : '查看 3D 网格拓扑'}</span>
            </button>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setAutoSpin((v) => !v)}
                title={autoSpin ? '暂停旋转' : '开启自动慢展'}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/45 text-white backdrop-blur-xl hover:bg-white/20"
              >
                {autoSpin ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={handleReset}
                title="复位视角"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/45 text-white backdrop-blur-xl hover:bg-white/20"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* 右侧：三维模型策展铭牌、真实出处与模型切换格 */}
        <div className="flex flex-col justify-between gap-5 lg:col-span-5">
          <div className="space-y-4">
            <div>
              <p
                className="font-mono-code text-[11px] font-semibold uppercase tracking-[0.2em]"
                style={{ color: activeSpec.accent }}
              >
                3D REAL MESH · {activeSpec.category}
              </p>
              <h3 className="font-editorial mt-1.5 text-[27px] font-semibold leading-tight text-[var(--ink-primary)] sm:text-[31px]">
                {activeSpec.title}
              </h3>
              <p className="font-mono-code mt-1 text-[11.5px] text-[var(--ink-muted)]">
                {activeSpec.enTitle}
              </p>
            </div>

            <p className="text-[13.5px] leading-[1.8] text-[var(--ink-secondary)]">
              {activeSpec.connectionNote}
            </p>

            {/* 明确标明真实三维模型出处 */}
            <div className="rounded-2xl border border-[var(--hairline)] bg-[var(--bg-canvas)]/70 px-3.5 py-2.5 text-[11.5px] text-[var(--ink-muted)]">
              <span className="font-mono-code text-[10px] uppercase tracking-wider text-[var(--wing-accent)]">
                MODEL SOURCE
              </span>
              <div className="mt-0.5 text-[var(--ink-secondary)]">{activeSpec.sourceCredit}</div>
            </div>

            <button
              type="button"
              onClick={() => playTrackById(activeSpec.linkedTrackId)}
              className="liquid-glass inline-flex items-center gap-2 rounded-full px-4 py-2 text-[12.5px] font-medium text-[var(--ink-primary)] transition-transform hover:scale-[1.02]"
            >
              <Volume2 className="h-3.5 w-3.5" style={{ color: activeSpec.accent }} />
              <span>配乐细赏《{activeSpec.linkedTrackTitle}》</span>
            </button>
          </div>

          {models.length > 1 && (
            <div className="space-y-2 border-t border-[var(--hairline)] pt-4">
              <p className="font-mono-code text-[10.5px] uppercase tracking-[0.18em] text-[var(--ink-muted)]">
                3D ARCHIVE MODELS · 切换三维展品 ({models.length})
              </p>
              <div className="grid grid-cols-2 gap-2">
                {models.map((item) => {
                  const active = item.id === activeSpec.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      className="flex flex-col rounded-2xl border px-3 py-2 text-left transition-all"
                      style={{
                        borderColor: active ? item.accent : 'var(--hairline)',
                        background: active ? 'var(--bg-subtle)' : 'rgba(11,19,32,0.45)',
                      }}
                    >
                      <span className="truncate text-[12px] font-semibold text-[var(--ink-primary)]">
                        {item.title}
                      </span>
                      <span className="font-mono-code mt-0.5 truncate text-[10px] text-[var(--ink-muted)]">
                        {item.category}
                      </span>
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
