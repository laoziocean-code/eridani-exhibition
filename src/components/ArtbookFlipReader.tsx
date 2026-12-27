import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import pdfWorkerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import { PageFlip } from 'page-flip';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl || '/pdf.worker.min.mjs';

interface ArtbookFlipReaderProps {
  url: string;
  title: string;
  filename?: string;
}

/** 用 Web Audio API 合成轻柔逼真的铜版纸翻页微声 */
function playPaperFlipSound() {
  try {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    const dur = 0.2;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const env = Math.sin(t * Math.PI) * Math.exp(-t * 2.2);
      data[i] = (Math.random() * 2 - 1) * 0.12 * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1400, ctx.currentTime);
    bp.frequency.exponentialRampToValueAtTime(3200, ctx.currentTime + dur);
    bp.Q.value = 1.4;
    const gain = ctx.createGain();
    gain.gain.value = 0.22;
    src.connect(bp);
    bp.connect(gain);
    gain.connect(ctx.destination);
    src.start();
    window.setTimeout(() => ctx.close().catch(() => {}), 360);
  } catch {
    // 忽略音频策略异常
  }
}

export const ArtbookFlipReader: React.FC<ArtbookFlipReaderProps> = ({ url, title, filename }) => {
  // 外层壳由 React 管理；内部动态创建子节点交给 PageFlip 托管，彻底规避 destroy() DOM 移除冲突
  const stageWrapperRef = useRef<HTMLDivElement | null>(null);
  const bookRootRef = useRef<HTMLDivElement | null>(null);
  const pageFlipRef = useRef<PageFlip | null>(null);
  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);
  const renderedPagesRef = useRef<Set<number>>(new Set());
  const renderingPagesRef = useRef<Set<number>>(new Set());

  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(0); // 0-based
  const [pageRatio, setPageRatio] = useState(0.75); // width / height
  const [loading, setLoading] = useState(true);
  const [loadPct, setLoadPct] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [soundOn, setSoundOn] = useState(true);
  const [viewMode, setViewMode] = useState<'flip' | 'native'>('flip');

  const soundOnRef = useRef(soundOn);
  useEffect(() => {
    soundOnRef.current = soundOn;
  }, [soundOn]);

  // 按需高清渲染指定页码（1-based）到其 DOM 书页节点中
  const renderPageIntoSlot = useCallback(
    async (pageNum: number) => {
      const doc = pdfDocRef.current;
      const host = bookRootRef.current;
      if (!doc || !host) return;
      if (pageNum < 1 || pageNum > doc.numPages) return;
      if (renderedPagesRef.current.has(pageNum) || renderingPagesRef.current.has(pageNum)) return;

      const slot = host.querySelector(`[data-pdf-page="${pageNum}"]`) as HTMLElement | null;
      if (!slot) return;

      renderingPagesRef.current.add(pageNum);
      try {
        const page = await doc.getPage(pageNum);
        const baseVp = page.getViewport({ scale: 1 });
        const targetWidth = Math.min(1100, Math.max(760, baseVp.width * 1.35));
        const scale = targetWidth / baseVp.width;
        const vp = page.getViewport({ scale });

        const canvas = document.createElement('canvas');
        canvas.width = Math.floor(vp.width);
        canvas.height = Math.floor(vp.height);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.fillStyle = '#faf7f0';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;

        const img = document.createElement('img');
        img.src = canvas.toDataURL('image/jpeg', 0.88);
        img.alt = `${title} 第 ${pageNum} 页`;
        img.draggable = false;
        img.className = 'h-full w-full select-none object-contain';

        slot.innerHTML = '';
        slot.appendChild(img);
        renderedPagesRef.current.add(pageNum);
      } catch {
        // 忽略取消或单页渲染异常
      } finally {
        renderingPagesRef.current.delete(pageNum);
      }
    },
    [title]
  );

  // 预渲染当前跨页及其前后数页，确保翻页丝滑无白屏
  const renderAround = useCallback(
    (zeroIndex: number) => {
      const total = pdfDocRef.current?.numPages || 0;
      if (!total) return;
      const center = zeroIndex + 1;
      const order = [0, 1, -1, 2, -2, 3, -3, 4];
      order.forEach((delta) => {
        const p = center + delta;
        if (p >= 1 && p <= total) {
          void renderPageIntoSlot(p);
        }
      });
    },
    [renderPageIntoSlot]
  );

  // 加载 PDF 文档（优先分片流式加载，异常时自动降级常规加载）
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadPct(0);
    setError(null);
    setCurrentPage(0);
    setNumPages(0);
    renderedPagesRef.current.clear();
    renderingPagesRef.current.clear();

    let activeTask: pdfjsLib.PDFDocumentLoadingTask | null = null;

    const loadDoc = async (disableRange: boolean) => {
      const task = pdfjsLib.getDocument({
        url,
        rangeChunkSize: 262144,
        disableAutoFetch: !disableRange,
        disableRange,
        cMapUrl: '/pdfjs/cmaps/',
        cMapPacked: true,
        standardFontDataUrl: '/pdfjs/standard_fonts/',
        wasmUrl: '/pdfjs/wasm/',
      });
      activeTask = task;
      task.onProgress = (p: { loaded: number; total?: number }) => {
        if (cancelled) return;
        if (p.total && p.total > 0) {
          setLoadPct(Math.min(99, Math.round((p.loaded / p.total) * 100)));
        }
      };
      return task.promise;
    };

    (async () => {
      try {
        let doc: pdfjsLib.PDFDocumentProxy;
        try {
          doc = await loadDoc(false);
        } catch {
          if (cancelled) return;
          try {
            doc = await loadDoc(true);
          } catch {
            if (cancelled) return;
            // 回退到 public/ 目录下的离线 legacy worker 再试一次
            pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
            doc = await loadDoc(true);
          }
        }

        if (cancelled) {
          doc.cleanup();
          return;
        }
        pdfDocRef.current = doc;
        setNumPages(doc.numPages);

        const firstPage = await doc.getPage(1);
        const vp = firstPage.getViewport({ scale: 1 });
        const ratio = vp.width / Math.max(1, vp.height);
        if (!cancelled) {
          setPageRatio(Math.max(0.55, Math.min(1.45, ratio)));
          setLoadPct(100);
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'PDF 画册加载失败');
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      try {
        pageFlipRef.current?.destroy();
      } catch {
        // ignore
      }
      pageFlipRef.current = null;
      activeTask?.destroy().catch(() => {});
      pdfDocRef.current?.cleanup();
      pdfDocRef.current = null;
    };
  }, [url]);

  // 挂载 StPageFlip 书页 DOM 并启动物理翻页引擎
  useEffect(() => {
    const wrapper = stageWrapperRef.current;
    if (viewMode !== 'flip' || loading || error || numPages === 0 || !wrapper) return;
    renderedPagesRef.current.clear();
    renderingPagesRef.current.clear();

    wrapper.innerHTML = '';
    const bookHost = document.createElement('div');
    wrapper.appendChild(bookHost);
    bookRootRef.current = bookHost;

    const maxH = Math.min(600, Math.max(340, window.innerHeight * 0.6));
    const maxSingleW = Math.min(480, Math.max(250, (window.innerWidth * 0.78) / 2));
    let pageH = maxH;
    let pageW = Math.round(pageH * pageRatio);
    if (pageW > maxSingleW) {
      pageW = Math.round(maxSingleW);
      pageH = Math.round(pageW / pageRatio);
    }

    const pages: HTMLElement[] = [];
    for (let i = 1; i <= numPages; i++) {
      const div = document.createElement('div');
      div.className = 'artbook-page relative overflow-hidden bg-[#f6f1e6] shadow-inner';
      div.setAttribute('data-density', i === 1 || i === numPages ? 'hard' : 'soft');
      div.innerHTML = `
        <div data-pdf-page="${i}" class="flex h-full w-full flex-col items-center justify-center bg-[#f6f1e6] text-neutral-500">
          <div class="font-mono-code text-[11px] tracking-[0.22em] opacity-65">PAGE ${String(i).padStart(3, '0')}</div>
          <div class="mt-2 text-[11px] opacity-50">正在展开典藏画册原页…</div>
        </div>
        <div class="pointer-events-none absolute inset-y-0 ${
          i % 2 === 0
            ? 'right-0 w-7 bg-gradient-to-l from-black/15 to-transparent'
            : 'left-0 w-7 bg-gradient-to-r from-black/15 to-transparent'
        }"></div>
      `;
      pages.push(div);
    }

    const pf = new PageFlip(bookHost, {
      width: pageW,
      height: pageH,
      size: 'fixed',
      showCover: true,
      maxShadowOpacity: 0.55,
      flippingTime: 680,
      usePortrait: window.innerWidth < 820,
      mobileScrollSupport: false,
      drawShadow: true,
      autoSize: false,
      clickEventForward: false,
    });

    pf.loadFromHTML(pages);
    pf.on('flip', (e: { data: number }) => {
      const idx = Number(e.data) || 0;
      setCurrentPage(idx);
      if (soundOnRef.current) playPaperFlipSound();
      renderAround(idx);
    });

    pageFlipRef.current = pf;
    renderAround(0);

    return () => {
      try {
        pf.destroy();
      } catch {
        // ignore
      }
      pageFlipRef.current = null;
      bookRootRef.current = null;
      wrapper.innerHTML = '';
    };
  }, [viewMode, loading, error, numPages, pageRatio, renderAround]);

  // 键盘左右键翻页
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowRight') {
        e.stopPropagation();
        pageFlipRef.current?.flipNext();
      } else if (e.key === 'ArrowLeft') {
        e.stopPropagation();
        pageFlipRef.current?.flipPrev();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleJump = (zeroIdx: number) => {
    const clamped = Math.max(0, Math.min(numPages - 1, zeroIdx));
    pageFlipRef.current?.turnToPage(clamped);
    setCurrentPage(clamped);
    renderAround(clamped);
  };

  if (viewMode === 'native' || error) {
    return (
      <div className="liquid-glass liquid-glass-strong flex h-[78vh] w-[92vw] max-w-[1220px] flex-col overflow-hidden rounded-[30px] p-4 text-[var(--ink-primary)] sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--hairline-strong)] bg-[var(--wing-accent-soft)] text-[var(--wing-accent)]">
              <FileText className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="truncate text-[14.5px] font-semibold text-[var(--ink-primary)]">
                {title}
              </div>
              <div className="font-mono-code text-[10.5px] text-[var(--ink-muted)]">
                {error
                  ? `翻页引擎已自动切换为原生阅读（原因：${error}）`
                  : '原生高清 PDF 滚动阅读 · 支持搜索与自由缩放'}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!error && (
              <button
                type="button"
                onClick={() => setViewMode('flip')}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] bg-[var(--wing-accent-soft)] px-3.5 py-1.5 text-[11.5px] font-medium text-[var(--ink-primary)] transition-colors hover:brightness-110"
              >
                <BookOpen className="h-3.5 w-3.5 text-[var(--wing-accent)]" />
                <span>返回实体翻页</span>
              </button>
            )}
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline)] bg-white/5 px-3.5 py-1.5 text-[11.5px] font-medium text-[var(--ink-primary)] transition-colors hover:bg-white/10"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>独立窗口打开</span>
            </a>
            <a
              href={url}
              download={filename}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline)] bg-white/5 px-3.5 py-1.5 text-[11.5px] font-medium text-[var(--ink-primary)] transition-colors hover:bg-white/10"
            >
              <Download className="h-3.5 w-3.5" />
              <span>下载原件</span>
            </a>
          </div>
        </div>

        <div className="relative min-h-0 flex-1 overflow-hidden rounded-2xl border border-[var(--hairline)] bg-[#141c28]">
          <iframe
            src={`${url}#toolbar=1&navpanes=0`}
            title={title}
            className="h-full w-full border-0"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="liquid-glass liquid-glass-strong flex h-[76vh] w-[92vw] max-w-[1220px] flex-col items-center justify-between gap-4 rounded-[30px] p-4 text-[var(--ink-primary)] sm:p-6">
      {/* 顶部精装画册提示与控制 */}
      <div className="flex w-full items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--hairline-strong)] bg-[var(--wing-accent-soft)] text-[var(--wing-accent)]">
            <BookOpen className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <div className="truncate text-[14.5px] font-semibold text-[var(--ink-primary)]">
              {title}
            </div>
            <div className="font-mono-code text-[10.5px] text-[var(--ink-muted)]">
              实体精装拟真翻页 · 拖拽书角或按 ← / → 翻阅
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setViewMode('native')}
            title="切换为原生高清滚动阅读（支持缩放搜索）"
            className="mr-1 hidden items-center gap-1 rounded-full border border-[var(--hairline)] bg-white/5 px-3 py-1.5 text-[11px] font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--hairline-strong)] hover:text-[var(--ink-primary)] sm:inline-flex"
          >
            <FileText className="h-3 w-3" />
            <span>原生阅读</span>
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
            title="缩小画册"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--hairline)] bg-white/5 text-[var(--ink-primary)] transition-colors hover:bg-white/12"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="font-mono-code w-11 text-center text-[11px] text-[var(--ink-secondary)]">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.45, Number((z + 0.15).toFixed(2))))}
            title="放大细赏"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--hairline)] bg-white/5 text-[var(--ink-primary)] transition-colors hover:bg-white/12"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setSoundOn((s) => !s)}
            title={soundOn ? '关闭翻页纸张音效' : '开启翻页纸张音效'}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--hairline)] bg-white/5 transition-colors hover:bg-white/12"
          >
            {soundOn ? (
              <Volume2 className="h-3.5 w-3.5 text-[var(--wing-accent)]" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
            )}
          </button>
          <a
            href={url}
            download={filename}
            title="保存完整 PDF 原件"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--hairline)] bg-white/5 text-[var(--ink-primary)] transition-colors hover:bg-white/12"
          >
            <Download className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {/* 中央物理拟真画册展台 */}
      <div className="relative flex min-h-0 w-full flex-1 items-center justify-center overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center gap-3 text-[var(--ink-secondary)]">
            <Loader2 className="h-8 w-8 animate-spin text-[var(--wing-accent)]" />
            <p className="font-editorial text-[18px] text-[var(--ink-primary)]">
              正在装帧典藏实体画册… {loadPct > 0 ? `${loadPct}%` : ''}
            </p>
            <p className="font-mono-code text-[11px] text-[var(--ink-muted)]">
              支持流式分片加载，翻到哪页即刻高清渲染
            </p>
          </div>
        ) : (
          <div
            className="transition-transform duration-300 ease-out"
            style={{ transform: `scale(${zoom})` }}
          >
            <div
              ref={stageWrapperRef}
              className="drop-shadow-[0_32px_54px_rgba(0,0,0,0.72)]"
            />
          </div>
        )}
      </div>

      {/* 底部翻页滑块与快捷翻页控制 */}
      {!loading && numPages > 0 && (
        <div className="flex w-full max-w-[700px] items-center gap-3 rounded-full border border-[var(--hairline)] bg-[#0b1320]/65 px-4 py-2 backdrop-blur-xl">
          <button
            type="button"
            onClick={() => pageFlipRef.current?.flipPrev()}
            disabled={currentPage <= 0}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/8 text-[var(--ink-primary)] transition-colors hover:bg-white/16 disabled:opacity-30"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <input
            type="range"
            min={0}
            max={Math.max(0, numPages - 1)}
            value={currentPage}
            onChange={(e) => handleJump(Number(e.target.value))}
            aria-label="画册页码跳转"
            className="h-1 flex-1 cursor-pointer accent-[var(--wing-accent)]"
          />

          <span className="font-mono-code shrink-0 text-[11.5px] text-[var(--ink-secondary)]">
            {currentPage + 1} / {numPages}
          </span>

          <button
            type="button"
            onClick={() => pageFlipRef.current?.flipNext()}
            disabled={currentPage >= numPages - 1}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/8 text-[var(--ink-primary)] transition-colors hover:bg-white/16 disabled:opacity-30"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
};
