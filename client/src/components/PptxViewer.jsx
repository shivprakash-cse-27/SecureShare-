import React, { useState, useEffect, useRef, useCallback } from 'react';
import JSZip from 'jszip';
import { init } from 'pptx-preview';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Download,
  Presentation,
  AlertCircle,
  RefreshCw,
  LayoutGrid,
  List,
  FileText,
  StickyNote
} from 'lucide-react';
import carlito400 from '@fontsource/carlito/files/carlito-latin-400-normal.woff2';
import carlito700 from '@fontsource/carlito/files/carlito-latin-700-normal.woff2';
import Spinner from './Spinner';
import PptxSlideCanvas from './PptxSlideCanvas';
import { parsePptxDeck, getZipFile } from '../utils/pptxParser';

const BASE_W = 960;
const DEFAULT_H = 540;

// Use real Calibri if installed, else Carlito (metric-compatible); also guard slide images against Tailwind img reset
const fontCss = `
@font-face{font-family:'Calibri';font-weight:400;font-display:swap;src:local('Calibri'),url(${carlito400}) format('woff2')}
@font-face{font-family:'Calibri';font-weight:700;font-display:swap;src:local('Calibri Bold'),url(${carlito700}) format('woff2')}
.pptx-stage{font-family:Calibri,Carlito,sans-serif}
.pptx-stage .pptx-preview-wrapper{margin:0!important;overflow:hidden!important;background:transparent!important}
.pptx-stage .pptx-preview-slide-wrapper{margin:0!important}
.pptx-stage .pptx-preview-slide-wrapper img{max-width:none!important;height:revert!important}
`;

async function readSlideDimensions(zip) {
  const presFile = getZipFile(zip, 'ppt/presentation.xml');
  if (!presFile) return null;

  const xml = await presFile.async('string');
  const sizeMatch = xml.match(/<(?:\w+:)?sldSz\b[^>]*>/i);
  if (!sizeMatch) return { w: BASE_W, h: DEFAULT_H };

  const cxMatch = sizeMatch[0].match(/\bcx=["'](\d+)["']/i);
  const cyMatch = sizeMatch[0].match(/\bcy=["'](\d+)["']/i);
  const cx = cxMatch ? Number(cxMatch[1]) : 0;
  const cy = cyMatch ? Number(cyMatch[1]) : 0;

  if (!cx || !cy || !Number.isFinite(cx) || !Number.isFinite(cy)) {
    return { w: BASE_W, h: DEFAULT_H };
  }

  return {
    w: Math.max(300, Math.round(cx / 12700)),
    h: Math.max(200, Math.round((BASE_W * cy) / cx))
  };
}

const SlideThumbnail = ({ slide, designWidth, designHeight }) => {
  const boxRef = useRef(null);
  const [thumbScale, setThumbScale] = useState(0.25);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const update = () => {
      const w = el.clientWidth;
      if (w > 0) setThumbScale(w / designWidth);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [designWidth]);

  return (
    <div
      ref={boxRef}
      className="w-full overflow-hidden rounded-lg border border-black/15 bg-white shadow-sm"
      style={{ aspectRatio: `${designWidth} / ${designHeight}` }}
    >
      <PptxSlideCanvas
        slide={slide}
        designWidth={designWidth}
        designHeight={designHeight}
        scale={thumbScale}
      />
    </div>
  );
};

export const PptxViewer = ({
  src,
  filename = 'Presentation.pptx',
  downloadUrl,
  isFullscreen = false,
  onToggleFullscreen
}) => {
  const rootRef = useRef(null);
  const stageRef = useRef(null);
  const hostRef = useRef(null);
  const previewerRef = useRef(null);
  const zipRef = useRef(null);
  const blobUrlsRef = useRef([]);
  const touchX = useRef(null);

  const [height, setHeight] = useState(DEFAULT_H);
  const [designSize, setDesignSize] = useState({ width: BASE_W, height: DEFAULT_H });
  const [count, setCount] = useState(0);
  const [index, setIndex] = useState(0);
  const [scale, setScale] = useState(0);
  const [engine, setEngine] = useState('canvas'); // 'canvas' (pptx-preview) | 'visual' (built-in visual engine)
  const [deckSlides, setDeckSlides] = useState([]);
  const [viewMode, setViewMode] = useState('slide'); // 'slide' | 'grid' | 'outline'
  const [showNotes, setShowNotes] = useState(false);
  const [error, setError] = useState(null);
  const [slideError, setSlideError] = useState(null);
  const [step, setStep] = useState('Starting');
  const [ownFull, setOwnFull] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [hudVisible, setHudVisible] = useState(true);
  const hudTimerRef = useRef(null);

  const isParentControlled = typeof onToggleFullscreen === 'function';
  const full = isFullscreen || ownFull;

  const revealHud = useCallback(() => {
    setHudVisible(true);
    if (hudTimerRef.current) clearTimeout(hudTimerRef.current);
    hudTimerRef.current = setTimeout(() => {
      setHudVisible(false);
    }, 2200);
  }, []);

  useEffect(() => {
    if (!full) {
      setHudVisible(true);
      if (hudTimerRef.current) clearTimeout(hudTimerRef.current);
      return;
    }
    revealHud();
    return () => {
      if (hudTimerRef.current) clearTimeout(hudTimerRef.current);
    };
  }, [full, revealHud]);

  // Ensure global nav & footer hide even if PptxViewer enters standalone fullscreen
  useEffect(() => {
    if (!ownFull) return;
    document.documentElement.setAttribute('data-fullscreen', 'true');
    document.body.style.overflow = 'hidden';
    return () => {
      if (!isFullscreen) {
        document.documentElement.removeAttribute('data-fullscreen');
        document.body.style.overflow = '';
      }
    };
  }, [ownFull, isFullscreen]);

  const revokeBlobUrls = useCallback(() => {
    blobUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    blobUrlsRef.current = [];
  }, []);

  const activateVisualEngine = useCallback(async (zip) => {
    const parsed = await parsePptxDeck(zip, blobUrlsRef.current);
    if (!parsed.slides.length) {
      throw new Error('No slides could be found in this presentation.');
    }
    setDeckSlides(parsed.slides);
    setDesignSize({ width: parsed.designWidth, height: parsed.designHeight });
    setHeight(Math.round((BASE_W * parsed.designHeight) / parsed.designWidth));
    setEngine('visual');
    setViewMode('slide');
    setCount(parsed.slides.length);
  }, []);

  // Load presentation: try pptx-preview canvas first, else built-in positioned visual engine
  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    if (previewerRef.current) {
      try {
        previewerRef.current.destroy?.();
      } catch {
        // ignore cleanup errors
      }
      previewerRef.current = null;
    }

    if (hostRef.current) {
      hostRef.current.innerHTML = '';
    }

    revokeBlobUrls();
    zipRef.current = null;

    setCount(0);
    setIndex(0);
    setHeight(DEFAULT_H);
    setDesignSize({ width: BASE_W, height: DEFAULT_H });
    setEngine('canvas');
    setDeckSlides([]);
    setViewMode('slide');
    setShowNotes(false);
    setError(null);
    setSlideError(null);

    (async () => {
      try {
        setStep('Downloading presentation');
        const res = await fetch(src, { signal: controller.signal });
        if (!res.ok) {
          throw new Error(`Failed to fetch file (HTTP ${res.status})`);
        }

        const buffer = await res.arrayBuffer();
        if (cancelled) return;

        // Detect legacy binary .ppt (OLE2 compound file) before calling JSZip
        const header = new Uint8Array(buffer.slice(0, 4));
        const isOle2 =
          header[0] === 0xd0 &&
          header[1] === 0xcf &&
          header[2] === 0x11 &&
          header[3] === 0xe0;
        const ext = (filename.split('.').pop() || '').toLowerCase();

        if (isOle2 || ext === 'ppt') {
          throw new Error(
            'Legacy .ppt (PowerPoint 97-2003) files cannot be previewed in the browser. Please download the file to view it.'
          );
        }

        setStep('Reading slides');
        let zip;
        try {
          zip = await JSZip.loadAsync(buffer);
        } catch {
          throw new Error(
            'This presentation file is not a valid .pptx archive or cannot be previewed in the browser.'
          );
        }
        zipRef.current = zip;

        const dims = await readSlideDimensions(zip);
        if (dims === null) {
          throw new Error(
            ext === 'odp'
              ? 'OpenDocument (.odp) presentations cannot be previewed in the browser. Please download the file to view it.'
              : 'Presentation structure (ppt/presentation.xml) was not found in this file.'
          );
        }

        if (cancelled || !hostRef.current) return;

        // Attempt pptx-preview canvas rendering
        let canvasLoaded = false;
        let previewer = null;
        try {
          hostRef.current.innerHTML = '';
          previewer = init(hostRef.current, { width: BASE_W, height: dims.h, mode: 'slide' });
          await previewer.load(buffer);
          document.fonts?.load('16px Calibri').catch(() => {});

          if (!cancelled && previewer.slideCount > 0) {
            previewer.renderSingleSlide(0);
            canvasLoaded = true;
          }
        } catch (canvasErr) {
          console.warn('[PptxViewer] pptx-preview unavailable for deck, using built-in visual engine:', canvasErr);
        }

        if (cancelled) {
          try {
            previewer?.destroy?.();
          } catch {
            // ignore
          }
          return;
        }

        if (canvasLoaded && previewer) {
          previewerRef.current = previewer;
          setEngine('canvas');
          setHeight(dims.h);
          setCount(previewer.slideCount);
          return;
        }

        try {
          previewer?.destroy?.();
        } catch {
          // ignore
        }
        if (hostRef.current) {
          hostRef.current.innerHTML = '';
        }

        setStep('Rendering visual slides');
        await activateVisualEngine(zip);
      } catch (err) {
        if (err?.name === 'AbortError' || cancelled) return;
        console.error('[PptxViewer]', err);
        setError(err.message || 'Unable to open this presentation.');
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
      revokeBlobUrls();
      if (previewerRef.current) {
        try {
          previewerRef.current.destroy?.();
        } catch {
          // ignore cleanup errors
        }
        previewerRef.current = null;
      }
    };
  }, [src, filename, reloadKey, activateVisualEngine, revokeBlobUrls]);

  // Render active slide in canvas engine
  useEffect(() => {
    if (engine !== 'canvas' || !count || !previewerRef.current) return;
    setSlideError(null);
    try {
      previewerRef.current.renderSingleSlide(index);
    } catch (err) {
      console.error(`[PptxViewer] Failed to render slide ${index + 1}:`, err);
      setSlideError(`Unable to render slide ${index + 1}.`);
    }
  }, [engine, index, count]);

  // Fit slide proportionally to available stage dimensions (both normal and full-capture fullscreen)
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const targetW = engine === 'visual' ? designSize.width : BASE_W;
    const targetH = engine === 'visual' ? designSize.height : height;
    if (!targetW || !targetH) return;

    const pad = full ? 0 : 24;
    const updateScale = (w, h) => {
      const availW = Math.max(0, w - pad);
      const availH = Math.max(0, h - pad);
      if (availW > 0 && availH > 0) {
        setScale(Math.min(availW / targetW, availH / targetH));
      }
    };

    const rect = el.getBoundingClientRect();
    updateScale(rect.width, rect.height);

    const ro = new ResizeObserver(([entry]) => {
      const { width: w, height: h } = entry.contentRect;
      updateScale(w, h);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [height, designSize, full, engine, viewMode, showNotes]);

  const go = useCallback(
    (delta) => {
      if (!count) return;
      setIndex((i) => Math.max(0, Math.min(i + delta, count - 1)));
    },
    [count]
  );

  const handleSwitchToVisualMode = useCallback(async () => {
    if (!zipRef.current) return;
    try {
      setSlideError(null);
      await activateVisualEngine(zipRef.current);
    } catch (err) {
      setError(err.message || 'Unable to render presentation.');
    }
  }, [activateVisualEngine]);

  const toggleFull = useCallback(async () => {
    if (isParentControlled) {
      onToggleFullscreen();
      return;
    }

    if (ownFull) {
      if (document.fullscreenElement) {
        await document.exitFullscreen().catch(() => {});
      }
      setOwnFull(false);
    } else {
      setOwnFull(true);
      try {
        await rootRef.current?.requestFullscreen?.();
      } catch {
        // CSS fixed fallback handles Safari / iOS
      }
    }
  }, [isParentControlled, onToggleFullscreen, ownFull]);

  // Keyboard navigation & Escape fullscreen exit
  useEffect(() => {
    const onFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setOwnFull(false);
      }
    };

    const onKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const target = e.target;
      const tagName = target?.tagName;
      if (
        tagName === 'INPUT' ||
        tagName === 'TEXTAREA' ||
        tagName === 'SELECT' ||
        target?.isContentEditable
      ) {
        return;
      }

      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        if (count > 0 && (engine === 'canvas' || viewMode === 'slide')) {
          e.preventDefault();
          go(1);
        }
      } else if (e.key === ' ') {
        if (
          count > 0 &&
          (engine === 'canvas' || viewMode === 'slide') &&
          tagName !== 'BUTTON' &&
          tagName !== 'A'
        ) {
          e.preventDefault();
          go(1);
        }
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        if (count > 0 && (engine === 'canvas' || viewMode === 'slide')) {
          e.preventDefault();
          go(-1);
        }
      } else if (e.key === 'Escape') {
        if (ownFull) {
          setOwnFull(false);
        } else if (isFullscreen && isParentControlled && !document.fullscreenElement) {
          onToggleFullscreen();
        }
      }
    };

    document.addEventListener('fullscreenchange', onFullscreenChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [count, go, ownFull, isFullscreen, isParentControlled, onToggleFullscreen, engine, viewMode]);

  const handleTouchStart = (e) => {
    if (e.touches && e.touches.length === 1) {
      touchX.current = e.touches[0].clientX;
    } else {
      touchX.current = null;
    }
  };

  const handleTouchEnd = (e) => {
    if (touchX.current === null || !e.changedTouches?.length) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    touchX.current = null;
    if (Math.abs(dx) > 50) {
      go(dx < 0 ? 1 : -1);
    }
  };

  const useStandaloneOverlay = ownFull && !isFullscreen;
  const activeSlide = engine === 'visual' ? deckSlides[index] || null : null;
  const progressPct = count > 0 ? Math.round(((index + 1) / count) * 100) : 0;

  return (
    <div
      ref={rootRef}
      className={
        useStandaloneOverlay
          ? 'fixed inset-0 h-[100dvh] z-[9999] bg-[#050505] flex flex-col w-full'
          : isFullscreen
          ? 'w-full h-full flex-1 min-h-0 bg-[#050505] flex flex-col overflow-hidden'
          : 'w-full relative bg-[var(--surface-dark)] rounded-2xl border border-[var(--border-subtle)] overflow-hidden flex flex-col shadow-2xl transition-colors'
      }
    >
      <style>{fontCss}</style>

      {/* Top Bar (Hidden in full-capture fullscreen to maximize slide viewport) */}
      {!full && (
        <div className="bg-[var(--bg-primary)] px-4 py-2.5 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-primary)] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Presentation className="w-4 h-4 text-[var(--accent-cta)] shrink-0" />
            <span className="font-semibold text-[var(--accent-cta)] hidden sm:inline">
              Presentation
            </span>
            <span className="text-[var(--border-subtle)] hidden sm:inline">&bull;</span>
            <span className="font-medium text-[var(--text-primary)] truncate max-w-[160px] sm:max-w-xs">
              {filename}
            </span>
            {count > 0 && (
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-[var(--surface-dark)] border border-[var(--border-subtle)] text-[var(--text-secondary)] shrink-0">
                {count} {count === 1 ? 'slide' : 'slides'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {engine === 'visual' && count > 0 && (
              <div className="flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-dark)] p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('slide')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                    viewMode === 'slide'
                      ? 'bg-[var(--surface-secondary)] text-[var(--accent-cta)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                  title="Slide view"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Slide</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                    viewMode === 'grid'
                      ? 'bg-[var(--surface-secondary)] text-[var(--accent-cta)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                  title="Thumbnail grid"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Grid</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('outline')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                    viewMode === 'outline'
                      ? 'bg-[var(--surface-secondary)] text-[var(--accent-cta)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                  title="Outline view"
                >
                  <List className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Outline</span>
                </button>
              </div>
            )}

            {engine === 'visual' && activeSlide?.notes && viewMode === 'slide' && (
              <button
                type="button"
                onClick={() => setShowNotes((v) => !v)}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                  showNotes
                    ? 'border-[var(--border-focus)] bg-[var(--surface-secondary)] text-[var(--accent-cta)]'
                    : 'border-[var(--border-subtle)] bg-[var(--surface-dark)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
                title="Toggle speaker notes"
              >
                <StickyNote className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Notes</span>
              </button>
            )}

            <button
              type="button"
              onClick={toggleFull}
              className="px-2.5 py-1 rounded-lg bg-[var(--surface-dark)] hover:bg-[var(--surface-secondary)] border border-[var(--border-subtle)] text-[var(--text-primary)] transition-colors flex items-center gap-1 font-medium cursor-pointer"
              title="Full Screen Presentation"
            >
              <Maximize2 className="w-3.5 h-3.5 text-[var(--accent-cta)]" />
              <span className="hidden sm:inline">Full Screen</span>
            </button>
          </div>
        </div>
      )}

      {/* Presentation Viewport Stage */}
      <div
        ref={stageRef}
        onMouseMove={full ? revealHud : undefined}
        onTouchStart={(e) => {
          if (full) revealHud();
          if (engine === 'canvas' || viewMode === 'slide') handleTouchStart(e);
        }}
        onTouchEnd={engine === 'canvas' || viewMode === 'slide' ? handleTouchEnd : undefined}
        className={`pptx-stage relative flex justify-center overflow-hidden select-none group ${
          full ? 'bg-black' : 'bg-[#080404]'
        } ${engine === 'visual' && viewMode !== 'slide' ? 'items-stretch' : 'items-center'}`}
        style={
          full
            ? { flex: 1, minHeight: 0 }
            : {
                width: '100%',
                ...(engine === 'visual' && viewMode !== 'slide'
                  ? {}
                  : { aspectRatio: `${designSize.width} / ${designSize.height}`, maxHeight: '76vh' })
              }
        }
      >
        {/* Engine 1: pptx-preview canvas */}
        <div
          className={
            full
              ? 'overflow-hidden'
              : 'rounded-xl overflow-hidden shadow-[0_18px_55px_rgba(0,0,0,0.75)] ring-1 ring-white/10'
          }
          style={{
            display: engine === 'canvas' ? 'block' : 'none',
            width: BASE_W * scale,
            height: height * scale,
            flexShrink: 0,
            visibility: count && !slideError ? 'visible' : 'hidden'
          }}
        >
          <div
            ref={hostRef}
            style={{
              width: BASE_W,
              height,
              transform: `scale(${scale})`,
              transformOrigin: 'top left'
            }}
          />
        </div>

        {/* Engine 2: Built-in Full Visual Slide Renderer */}
        {engine === 'visual' && count > 0 && viewMode === 'slide' && activeSlide && (
          <div
            className={
              full
                ? 'overflow-hidden transition-all duration-150'
                : 'rounded-xl overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.8)] ring-1 ring-white/10 transition-all duration-150'
            }
          >
            <PptxSlideCanvas
              slide={activeSlide}
              designWidth={designSize.width}
              designHeight={designSize.height}
              scale={scale}
            />
          </div>
        )}

        {/* Engine 2 Grid Mode: Scaled Visual Slide Thumbnails */}
        {engine === 'visual' && count > 0 && viewMode === 'grid' && (
          <div
            className={`w-full overflow-auto p-4 sm:p-6 select-text ${
              full ? 'h-full' : 'min-h-[420px] max-h-[76vh]'
            }`}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-6xl mx-auto">
              {deckSlides.map((slide, sIdx) => (
                <button
                  key={slide.slideNumber}
                  type="button"
                  onClick={() => {
                    setIndex(sIdx);
                    setViewMode('slide');
                  }}
                  className={`text-left p-2.5 rounded-xl border transition-all cursor-pointer flex flex-col gap-2 ${
                    sIdx === index
                      ? 'border-[var(--border-focus)] bg-[var(--surface-secondary)] shadow-lg'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-dark)] hover:border-[var(--border-focus)]/60'
                  }`}
                >
                  <SlideThumbnail
                    slide={slide}
                    designWidth={designSize.width}
                    designHeight={designSize.height}
                  />
                  <div className="flex items-center justify-between gap-2 px-1">
                    <span className="text-[11px] font-mono text-[var(--accent-cta)] font-bold shrink-0">
                      #{slide.slideNumber}
                    </span>
                    <span className="text-xs font-medium text-[var(--text-primary)] truncate">
                      {slide.title}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Engine 2 Outline Mode */}
        {engine === 'visual' && count > 0 && viewMode === 'outline' && (
          <div
            className={`w-full overflow-auto p-4 sm:p-6 select-text ${
              full ? 'h-full' : 'min-h-[420px] max-h-[76vh]'
            }`}
          >
            <div className="max-w-3xl mx-auto space-y-3">
              {deckSlides.map((slide, sIdx) => (
                <div
                  key={slide.slideNumber}
                  className="p-4 sm:p-5 rounded-xl bg-[var(--surface-dark)] border border-[var(--border-subtle)] space-y-2"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setIndex(sIdx);
                      setViewMode('slide');
                    }}
                    className="text-left group cursor-pointer block w-full"
                  >
                    <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--accent-cta)]">
                      Slide {slide.slideNumber}
                    </span>
                    <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)] group-hover:underline">
                      {slide.title}
                    </h3>
                  </button>
                  {slide.outlineLines.length > 0 && (
                    <div className="space-y-1 pt-1">
                      {slide.outlineLines.map((line, lIdx) => (
                        <p key={lIdx} className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                          &bull; {line}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Hover Edge Arrows for Fast Slide Clicking */}
        {count > 1 && (engine === 'canvas' || viewMode === 'slide') && !error && !slideError && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              disabled={index === 0}
              aria-label="Previous slide"
              className="hidden sm:flex items-center justify-center absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/65 hover:bg-black/90 text-white border border-white/15 backdrop-blur-sm opacity-0 group-hover:opacity-100 disabled:opacity-0 transition-opacity cursor-pointer z-20"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              disabled={index >= count - 1}
              aria-label="Next slide"
              className="hidden sm:flex items-center justify-center absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/65 hover:bg-black/90 text-white border border-white/15 backdrop-blur-sm opacity-0 group-hover:opacity-100 disabled:opacity-0 transition-opacity cursor-pointer z-20"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}

        {/* Loading Overlay */}
        {!count && !error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center bg-[var(--bg-primary)]">
            <Spinner size="lg" className="text-[var(--accent-cta)]" />
            <p className="text-xs sm:text-sm font-medium text-[var(--text-secondary)]">
              {step}…
            </p>
          </div>
        )}

        {/* Presentation Load Error Overlay */}
        {error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center bg-[var(--bg-primary)]">
            <div className="w-12 h-12 rounded-2xl bg-[var(--surface-dark)] border border-[var(--error-color)]/40 text-[var(--error-color)] flex items-center justify-center">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div className="space-y-1 max-w-md">
              <h4 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                Unable to preview presentation
              </h4>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                {error}
              </p>
            </div>
            <div className="flex items-center flex-wrap justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setReloadKey((k) => k + 1)}
                className="px-4 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-dark)] hover:bg-[var(--surface-secondary)] text-[var(--text-primary)] font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5 text-[var(--accent-cta)]" />
                <span>Retry</span>
              </button>
              {downloadUrl && (
                <a
                  href={downloadUrl}
                  download={filename}
                  className="px-4 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all active:scale-[0.99]"
                  style={{
                    background: 'var(--cta-btn-bg)',
                    color: 'var(--cta-btn-text)'
                  }}
                >
                  <Download className="w-3.5 h-3.5 text-current" />
                  <span>Download File</span>
                </a>
              )}
            </div>
          </div>
        )}

        {/* Per-Slide Canvas Error Overlay */}
        {engine === 'canvas' && count > 0 && slideError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center bg-[var(--bg-primary)]/95">
            <AlertCircle className="w-8 h-8 text-[var(--error-color)]" />
            <p className="text-xs sm:text-sm font-medium text-[var(--text-secondary)]">
              {slideError}
            </p>
            {zipRef.current && (
              <button
                type="button"
                onClick={handleSwitchToVisualMode}
                className="px-4 py-2 rounded-xl font-bold text-xs cursor-pointer"
                style={{
                  background: 'var(--cta-btn-bg)',
                  color: 'var(--cta-btn-text)'
                }}
              >
                Open in Visual Reader
              </button>
            )}
          </div>
        )}
      </div>

      {/* Speaker Notes Drawer (when toggled) */}
      {showNotes && engine === 'visual' && activeSlide?.notes && viewMode === 'slide' && (
        <div className="px-4 py-3 bg-[var(--surface-dark)] border-t border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] max-h-32 overflow-auto shrink-0">
          <span className="font-bold text-[var(--accent-cta)] uppercase tracking-wider text-[10px] mr-2">
            Notes:
          </span>
          <span className="whitespace-pre-wrap leading-relaxed">{activeSlide.notes}</span>
        </div>
      )}

      {/* Slide Progress Line (Normal mode only) */}
      {!full && count > 0 && (
        <div className="w-full h-[2px] bg-[var(--border-subtle)] shrink-0">
          <div
            className="h-full transition-all duration-200"
            style={{
              width: `${progressPct}%`,
              background: 'var(--accent-cta)'
            }}
          />
        </div>
      )}

      {/* Fullscreen Auto-Hiding Floating Pill HUD (no top nav or bottom footer bar) */}
      {full && (
        <div
          onMouseEnter={() => {
            if (hudTimerRef.current) clearTimeout(hudTimerRef.current);
            setHudVisible(true);
          }}
          onMouseLeave={revealHud}
          className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-[10000] flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/75 border border-white/15 backdrop-blur-md text-xs text-white shadow-2xl transition-opacity duration-300 ${
            hudVisible || viewMode !== 'slide' ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          <button
            type="button"
            onClick={() => go(-1)}
            disabled={!count || index === 0}
            className="p-1.5 rounded-full hover:bg-white/15 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed transition-colors"
            aria-label="Previous slide"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <span className="font-mono text-xs px-1 select-none">
            {count ? index + 1 : 0} / {count}
          </span>

          <button
            type="button"
            onClick={() => go(1)}
            disabled={!count || index >= count - 1}
            className="p-1.5 rounded-full hover:bg-white/15 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed transition-colors"
            aria-label="Next slide"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {engine === 'visual' && count > 0 && (
            <>
              <span className="w-px h-4 bg-white/15 mx-0.5" />
              <button
                type="button"
                onClick={() => setViewMode((m) => (m === 'grid' ? 'slide' : 'grid'))}
                className={`p-1.5 rounded-full hover:bg-white/15 cursor-pointer transition-colors ${
                  viewMode === 'grid' ? 'text-[var(--accent-cta)]' : 'text-white/85'
                }`}
                title="Toggle thumbnail grid"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              {activeSlide?.notes && viewMode === 'slide' && (
                <button
                  type="button"
                  onClick={() => setShowNotes((v) => !v)}
                  className={`p-1.5 rounded-full hover:bg-white/15 cursor-pointer transition-colors ${
                    showNotes ? 'text-[var(--accent-cta)]' : 'text-white/85'
                  }`}
                  title="Toggle speaker notes"
                >
                  <StickyNote className="w-3.5 h-3.5" />
                </button>
              )}
            </>
          )}

          <span className="w-px h-4 bg-white/15 mx-0.5" />
          <button
            type="button"
            onClick={toggleFull}
            className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-white font-semibold text-[11px] flex items-center gap-1 cursor-pointer transition-colors"
            title="Exit Full Screen (Esc)"
          >
            <Minimize2 className="w-3.5 h-3.5" />
            <span>Exit</span>
          </button>
        </div>
      )}

      {/* Bottom Presenter Control Bar (Normal mode only — completely removed in Full Screen) */}
      {!full && (
        <div className="px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0 border-t border-[var(--border-subtle)] bg-[var(--bg-primary)]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => go(-1)}
              disabled={!count || index === 0}
              className="p-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-dark)] hover:bg-[var(--surface-secondary)] text-[var(--text-primary)] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-[var(--surface-dark)]"
              aria-label="Previous slide"
              title="Previous slide (Left Arrow)"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-1.5 font-mono text-xs text-[var(--text-primary)] px-1.5">
              <span>Slide</span>
              {count > 1 ? (
                <select
                  value={index}
                  onChange={(e) => {
                    setIndex(Number(e.target.value));
                    if (engine === 'visual') setViewMode('slide');
                  }}
                  aria-label="Jump to slide"
                  className="bg-[var(--surface-dark)] border border-[var(--border-subtle)] focus:border-[var(--border-focus)] rounded-md px-1.5 py-0.5 text-xs font-mono font-bold text-[var(--text-primary)] outline-none cursor-pointer"
                >
                  {Array.from({ length: count }, (_, idx) => (
                    <option key={idx} value={idx}>
                      {idx + 1}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="font-bold">{count ? 1 : 0}</span>
              )}
              <span className="text-[var(--text-muted)]">/ {count}</span>
            </div>

            <button
              type="button"
              onClick={() => go(1)}
              disabled={!count || index >= count - 1}
              className="p-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-dark)] hover:bg-[var(--surface-secondary)] text-[var(--text-primary)] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-[var(--surface-dark)]"
              aria-label="Next slide"
              title="Next slide (Right Arrow)"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden lg:inline text-[11px] font-mono text-[var(--text-muted)] mr-1">
              &larr; / &rarr; to navigate
            </span>

            {downloadUrl && (
              <a
                href={downloadUrl}
                download={filename}
                className="px-3 py-1.5 rounded-lg font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all active:scale-[0.99]"
                style={{
                  background: 'var(--cta-btn-bg)',
                  color: 'var(--cta-btn-text)'
                }}
                title={`Download ${filename}`}
              >
                <Download className="w-3.5 h-3.5 text-current" />
                <span className="hidden sm:inline">Download</span>
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default PptxViewer;
