import React, { useState, useEffect } from 'react';
import JSZip from 'jszip';
import {
  Presentation,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Grid,
  FileText,
  Download,
  AlertCircle
} from 'lucide-react';
import Spinner from './Spinner';

export const PptxViewer = ({
  src,
  filename = 'Presentation.pptx',
  downloadUrl,
  isFullscreen = false,
  onToggleFullscreen
}) => {
  const [slides, setSlides] = useState([]);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [viewMode, setViewMode] = useState('slide'); // 'slide' | 'grid' | 'outline'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const parsePptx = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch(src);
        if (!response.ok) {
          throw new Error(`Failed to fetch presentation file (${response.status})`);
        }

        const arrayBuffer = await response.arrayBuffer();
        const zip = await JSZip.loadAsync(arrayBuffer);

        // Find all slide XML files
        const slideFileNames = Object.keys(zip.files).filter((path) =>
          /^ppt\/slides\/slide\d+\.xml$/i.test(path)
        );

        if (slideFileNames.length === 0) {
          throw new Error('No slides found in presentation package.');
        }

        // Sort slide files numerically
        slideFileNames.sort((a, b) => {
          const numA = parseInt(a.match(/slide(\d+)\.xml/i)[1], 10);
          const numB = parseInt(b.match(/slide(\d+)\.xml/i)[1], 10);
          return numA - numB;
        });

        const parsedSlides = [];

        for (let i = 0; i < slideFileNames.length; i++) {
          const slidePath = slideFileNames[i];
          const slideNum = i + 1;
          const slideXmlStr = await zip.files[slidePath].async('string');

          const domParser = new DOMParser();
          const xmlDoc = domParser.parseFromString(slideXmlStr, 'application/xml');

          let title = '';
          const paragraphs = [];
          const rawLines = [];

          const shapeNodes = xmlDoc.getElementsByTagName('p:sp');
          for (let s = 0; s < shapeNodes.length; s++) {
            const shape = shapeNodes[s];
            const phNode = shape.getElementsByTagName('p:ph')[0];
            const phType = phNode ? phNode.getAttribute('type') : null;
            const isTitleShape = phType === 'title' || phType === 'ctrTitle';

            const pNodes = shape.getElementsByTagName('a:p');
            for (let p = 0; p < pNodes.length; p++) {
              const pNode = pNodes[p];
              const textNodes = pNode.getElementsByTagName('a:t');
              let paragraphText = '';
              for (let t = 0; t < textNodes.length; t++) {
                paragraphText += textNodes[t].textContent;
              }

              const trimmed = paragraphText.trim();
              if (trimmed) {
                if (isTitleShape && !title) {
                  title = trimmed;
                } else if (!title && paragraphs.length === 0 && trimmed.length < 90) {
                  title = trimmed;
                } else {
                  paragraphs.push(trimmed);
                }
                rawLines.push(trimmed);
              }
            }
          }

          if (!title && rawLines.length > 0) {
            title = rawLines[0];
            paragraphs.shift();
          }

          // Extract slide images
          const slideImages = [];
          const relsPath = `ppt/slides/_rels/slide${slideNum}.xml.rels`;
          if (zip.files[relsPath]) {
            try {
              const relsXml = await zip.files[relsPath].async('string');
              const relsDoc = domParser.parseFromString(relsXml, 'application/xml');
              const relNodes = relsDoc.getElementsByTagName('Relationship');

              for (let r = 0; r < relNodes.length; r++) {
                const target = relNodes[r].getAttribute('Target') || '';
                if (target.includes('../media/')) {
                  const mediaName = target.replace('../media/', '');
                  const fullMediaPath = `ppt/media/${mediaName}`;
                  if (zip.files[fullMediaPath]) {
                    const ext = mediaName.split('.').pop().toLowerCase();
                    const mime = ext === 'png' ? 'image/png' : ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : 'image/png';
                    const base64Data = await zip.files[fullMediaPath].async('base64');
                    slideImages.push(`data:${mime};base64,${base64Data}`);
                  }
                }
              }
            } catch (err) {
              console.warn(`[PptxViewer] Could not parse slide ${slideNum} rels:`, err.message);
            }
          }

          // Extract tables
          const tables = [];
          const tableNodes = xmlDoc.getElementsByTagName('a:tbl');
          for (let tb = 0; tb < tableNodes.length; tb++) {
            const tableNode = tableNodes[tb];
            const rowNodes = tableNode.getElementsByTagName('a:tr');
            const tableRows = [];
            for (let r = 0; r < rowNodes.length; r++) {
              const cellNodes = rowNodes[r].getElementsByTagName('a:tc');
              const rowCells = [];
              for (let c = 0; c < cellNodes.length; c++) {
                const textNodes = cellNodes[c].getElementsByTagName('a:t');
                let cellText = '';
                for (let ct = 0; ct < textNodes.length; ct++) {
                  cellText += textNodes[ct].textContent;
                }
                rowCells.push(cellText.trim());
              }
              if (rowCells.some((c) => c !== '')) {
                tableRows.push(rowCells);
              }
            }
            if (tableRows.length > 0) {
              tables.push(tableRows);
            }
          }

          parsedSlides.push({
            slideNumber: slideNum,
            title: title || `Slide ${slideNum}`,
            paragraphs,
            rawLines,
            images: slideImages,
            tables
          });
        }

        if (isMounted) {
          setSlides(parsedSlides);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || 'Unable to parse PowerPoint presentation.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    parsePptx();

    return () => {
      isMounted = false;
    };
  }, [src]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (viewMode !== 'slide' || slides.length === 0) return;
      if (e.key === 'ArrowRight' || e.key === ' ') {
        setCurrentSlideIndex((prev) => Math.min(prev + 1, slides.length - 1));
      } else if (e.key === 'ArrowLeft') {
        setCurrentSlideIndex((prev) => Math.max(prev - 1, 0));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [slides.length, viewMode]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-16 space-y-4 bg-[var(--surface-dark)] rounded-2xl border border-[var(--border-subtle)]">
        <Spinner size="lg" className="text-[var(--accent-cta)]" />
        <div className="text-center space-y-1">
          <p className="text-xs sm:text-sm font-semibold text-[var(--text-primary)]">
            Parsing PowerPoint presentation...
          </p>
          <p className="text-xs text-[var(--text-muted)]">Extracting slide deck, images, and content</p>
        </div>
      </div>
    );
  }

  if (error || slides.length === 0) {
    return (
      <div className="p-8 sm:p-12 text-center bg-[var(--surface-dark)] rounded-2xl border border-[var(--border-subtle)] space-y-4 max-w-lg mx-auto">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-[var(--accent-cta)] flex items-center justify-center">
          <Presentation className="w-8 h-8 text-current" />
        </div>
        <div className="space-y-1">
          <h3 className="text-base font-bold text-[var(--text-primary)]">
            Presentation Ready for Download
          </h3>
          <p className="text-xs text-[var(--text-muted)]">
            {error || 'This presentation can be downloaded directly and viewed in Microsoft PowerPoint or Google Slides.'}
          </p>
        </div>
        <div className="pt-2">
          <a
            href={downloadUrl}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl font-semibold text-xs transition-all shadow-sm shadow-theme-cta active:scale-[0.99]"
            style={{
              background: 'var(--cta-btn-bg)',
              color: 'var(--cta-btn-text)'
            }}
          >
            <Download className="w-4 h-4 text-current" />
            <span>Download Presentation</span>
          </a>
        </div>
      </div>
    );
  }

  const currentSlide = slides[currentSlideIndex] || slides[0];

  return (
    <div className={`w-full bg-[var(--surface-dark)] rounded-2xl border border-[var(--border-subtle)] overflow-hidden flex flex-col space-y-0 transition-colors ${
      isFullscreen ? 'h-full flex-1' : ''
    }`}>
      {/* Top Presentation Toolbar */}
      <div className="bg-[var(--bg-primary)] text-[var(--text-primary)] px-4 sm:px-6 py-3 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
        {/* Left: Presentation Branding & File Title */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-1.5 rounded-lg bg-[var(--surface-dark)] border border-[var(--border-subtle)] text-[var(--accent-cta)] shrink-0">
            <Presentation className="w-4 h-4 text-current" />
          </div>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate max-w-[200px] sm:max-w-xs md:max-w-md">
              {filename}
            </p>
            <p className="text-[10px] text-[var(--text-muted)]">
              Interactive Slide Deck &bull; {slides.length} Slide{slides.length > 1 ? 's' : ''}
            </p>
          </div>
        </div>

        {/* Center: Slide Switcher & Controls */}
        <div className="flex items-center gap-2">
          {viewMode === 'slide' && (
            <div className="flex items-center gap-1.5 bg-[var(--surface-dark)] px-2 py-1 rounded-xl border border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => setCurrentSlideIndex((prev) => Math.max(prev - 1, 0))}
                disabled={currentSlideIndex === 0}
                className="p-1 text-[var(--text-secondary)] hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                aria-label="Previous Slide"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <span className="text-xs font-semibold text-[var(--text-primary)] px-2 font-mono">
                {currentSlideIndex + 1} / {slides.length}
              </span>

              <button
                type="button"
                onClick={() => setCurrentSlideIndex((prev) => Math.min(prev + 1, slides.length - 1))}
                disabled={currentSlideIndex === 0 && slides.length <= 1 || currentSlideIndex === slides.length - 1}
                className="p-1 text-[var(--text-secondary)] hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                aria-label="Next Slide"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* View Mode Toggle */}
          <div className="flex items-center bg-[var(--surface-dark)] p-0.5 rounded-xl border border-[var(--border-subtle)] text-xs">
            <button
              type="button"
              onClick={() => setViewMode('slide')}
              className={`px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                viewMode === 'slide' ? 'shadow-xs font-bold' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
              style={{
                background: viewMode === 'slide' ? 'var(--cta-btn-bg)' : 'transparent',
                color: viewMode === 'slide' ? 'var(--cta-btn-text)' : undefined
              }}
            >
              Slide
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                viewMode === 'grid' ? 'shadow-xs font-bold' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
              style={{
                background: viewMode === 'grid' ? 'var(--cta-btn-bg)' : 'transparent',
                color: viewMode === 'grid' ? 'var(--cta-btn-text)' : undefined
              }}
            >
              Grid
            </button>
            <button
              type="button"
              onClick={() => setViewMode('outline')}
              className={`px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                viewMode === 'outline' ? 'shadow-xs font-bold' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
              style={{
                background: viewMode === 'outline' ? 'var(--cta-btn-bg)' : 'transparent',
                color: viewMode === 'outline' ? 'var(--cta-btn-text)' : undefined
              }}
            >
              Outline
            </button>
          </div>

          {/* Full Size Display Button */}
          {onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              className="px-2.5 py-1.5 rounded-xl bg-[var(--surface-dark)] hover:bg-[var(--surface-secondary)] text-[var(--text-primary)] border border-[var(--border-subtle)] text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer"
              title={isFullscreen ? 'Exit Full Size (Esc)' : 'Full Size Display'}
            >
              {isFullscreen ? (
                <Minimize2 className="w-3.5 h-3.5 text-[var(--accent-cta)]" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5 text-[var(--accent-cta)]" />
              )}
              <span className="hidden sm:inline">{isFullscreen ? 'Exit Full Size' : 'Full Size'}</span>
            </button>
          )}

          {/* Download Button */}
          <a
            href={downloadUrl}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all shadow-sm shadow-theme-cta active:scale-[0.99]"
            style={{
              background: 'var(--cta-btn-bg)',
              color: 'var(--cta-btn-text)'
            }}
          >
            <Download className="w-3.5 h-3.5 text-current" />
            <span>Download PPTX</span>
          </a>
        </div>
      </div>

      {/* Main Presentation Stage */}
      {viewMode === 'slide' && (
        <div className={`p-4 sm:p-8 bg-[var(--bg-primary)] flex flex-col items-center justify-center ${
          isFullscreen ? 'flex-1 min-h-[calc(100vh-180px)]' : 'min-h-[500px]'
        }`}>
          {/* 16:9 Aspect Ratio Slide Canvas */}
          <div className={`w-full ${isFullscreen ? 'max-w-5xl' : 'max-w-4xl'} aspect-[16/9] bg-[var(--surface-dark)] text-[var(--text-primary)] rounded-2xl border border-[var(--border-subtle)] p-6 sm:p-12 flex flex-col justify-between relative overflow-hidden group select-none transition-colors`}>
            {/* Slide Header */}
            <div className="relative z-10 space-y-2 border-b border-[var(--border-subtle)] pb-4">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider bg-[var(--bg-primary)] text-[var(--accent-cta)] border border-[var(--border-subtle)]">
                  Slide {currentSlide.slideNumber}
                </span>
                <span className="text-[11px] font-mono text-[var(--text-muted)]">SecureShare Presentation</span>
              </div>
              <h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-[var(--text-primary)] tracking-tight leading-snug">
                {currentSlide.title}
              </h2>
            </div>

            {/* Slide Content Area */}
            <div className="relative z-10 my-4 flex-1 overflow-y-auto flex flex-col justify-center space-y-4">
              {/* Slide Images if present */}
              {currentSlide.images && currentSlide.images.length > 0 && (
                <div className="flex flex-wrap gap-3 items-center justify-center my-2">
                  {currentSlide.images.map((imgSrc, idx) => (
                    <img
                      key={idx}
                      src={imgSrc}
                      alt={`Slide asset ${idx + 1}`}
                      className="max-h-40 max-w-xs object-contain rounded-xl border border-[var(--border-subtle)]"
                    />
                  ))}
                </div>
              )}

              {/* Slide Paragraphs / Bullet Points */}
              {currentSlide.paragraphs && currentSlide.paragraphs.length > 0 ? (
                <div className="space-y-3 max-w-2xl">
                  {currentSlide.paragraphs.map((p, idx) => (
                    <div key={idx} className="flex items-start gap-3 text-sm sm:text-base text-[var(--text-primary)] leading-relaxed">
                      <span className="w-2 h-2 rounded-full bg-[var(--accent-cta)] mt-2 shrink-0" />
                      <span>{p}</span>
                    </div>
                  ))}
                </div>
              ) : (
                currentSlide.images.length === 0 && (
                  <div className="text-center py-8 text-[var(--text-muted)] text-sm italic">
                    Presentation title slide or visual layout
                  </div>
                )
              )}

              {/* Tables if present */}
              {currentSlide.tables && currentSlide.tables.length > 0 && (
                <div className="my-3 overflow-x-auto">
                  {currentSlide.tables.map((table, tIdx) => (
                    <table key={tIdx} className="w-full text-xs text-left border-collapse bg-[var(--bg-primary)] rounded-xl overflow-hidden border border-[var(--border-subtle)]">
                      <tbody>
                        {table.map((row, rIdx) => (
                          <tr key={rIdx} className="border-b border-[var(--border-subtle)]">
                            {row.map((cell, cIdx) => (
                              <td key={cIdx} className="p-2 border-r border-[var(--border-subtle)] text-[var(--text-primary)]">
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ))}
                </div>
              )}
            </div>

            {/* Slide Footer */}
            <div className="relative z-10 pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span className="truncate max-w-xs text-[11px]">{filename}</span>
              <span className="font-mono text-[11px]">
                {currentSlide.slideNumber} of {slides.length}
              </span>
            </div>
          </div>

          {/* Bottom Thumbnail Strip */}
          <div className="w-full max-w-4xl mt-6 overflow-x-auto pb-2">
            <div className="flex items-center gap-3">
              {slides.map((s, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setCurrentSlideIndex(idx)}
                  className={`w-32 h-20 rounded-xl p-2.5 shrink-0 text-left transition-all border flex flex-col justify-between cursor-pointer ${
                    idx === currentSlideIndex
                      ? 'bg-[var(--surface-dark)] border-[var(--border-focus)] text-[var(--text-primary)] scale-105'
                      : 'bg-[var(--bg-primary)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-focus)]'
                  }`}
                >
                  <span className="text-[10px] font-mono font-bold text-[var(--accent-cta)]">Slide {s.slideNumber}</span>
                  <p className="text-[10px] font-semibold truncate leading-tight text-[var(--text-primary)]">{s.title}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Grid View: All Slides Overview */}
      {viewMode === 'grid' && (
        <div className={`p-6 sm:p-8 bg-[var(--bg-primary)] overflow-y-auto ${
          isFullscreen ? 'flex-1 max-h-[calc(100vh-140px)]' : 'max-h-[75vh]'
        }`}>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {slides.map((s, idx) => (
              <div
                key={idx}
                onClick={() => {
                  setCurrentSlideIndex(idx);
                  setViewMode('slide');
                }}
                className="bg-[var(--surface-dark)] p-4 rounded-xl border border-[var(--border-subtle)] hover:border-[var(--border-focus)] cursor-pointer transition-all space-y-3 group"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="px-2 py-0.5 rounded bg-[var(--bg-primary)] text-[var(--accent-cta)] border border-[var(--border-subtle)] font-mono font-bold text-[10px]">
                    Slide {s.slideNumber}
                  </span>
                  <span className="text-[var(--text-muted)] text-[10px]">Click to view</span>
                </div>
                <h4 className="text-sm font-bold text-[var(--text-primary)] group-hover:text-white truncate">
                  {s.title}
                </h4>
                <div className="space-y-1">
                  {s.paragraphs.slice(0, 3).map((p, pIdx) => (
                    <p key={pIdx} className="text-xs text-[var(--text-secondary)] line-clamp-1">
                      &bull; {p}
                    </p>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Outline View: Text & Notes */}
      {viewMode === 'outline' && (
        <div className={`p-6 sm:p-8 bg-[var(--bg-primary)] overflow-y-auto space-y-4 ${
          isFullscreen ? 'flex-1 max-h-[calc(100vh-140px)]' : 'max-h-[75vh]'
        }`}>
          {slides.map((s, idx) => (
            <div key={idx} className="p-4 bg-[var(--surface-dark)] rounded-xl border border-[var(--border-subtle)] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-[var(--accent-cta)]">
                  Slide {s.slideNumber}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setCurrentSlideIndex(idx);
                    setViewMode('slide');
                  }}
                  className="text-xs font-semibold text-[var(--accent-cta)] hover:underline cursor-pointer"
                >
                  Jump to Slide &rarr;
                </button>
              </div>
              <h3 className="text-base font-bold text-[var(--text-primary)]">{s.title}</h3>
              <div className="space-y-1.5 pl-3 border-l-2 border-[var(--border-focus)]">
                {s.paragraphs.map((p, pIdx) => (
                  <p key={pIdx} className="text-xs sm:text-sm text-[var(--text-secondary)]">
                    {p}
                  </p>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default PptxViewer;
