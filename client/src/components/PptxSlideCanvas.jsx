import React, { useId } from 'react';
import { BarChart3 } from 'lucide-react';
import { isColorDark } from '../utils/pptxParser';

function getDashArray(dash, strokeWidth) {
  if (!dash || dash === 'solid') return undefined;
  const w = Math.max(1, strokeWidth || 1);
  const map = {
    sysDot: [1, 2],
    dot: [1.5, 2],
    sysDash: [3, 1.5],
    dash: [4, 3],
    dashDot: [4, 3, 1.5, 3],
    lgDash: [8, 3],
    lgDashDot: [8, 3, 1.5, 3],
    lgDashDotDot: [8, 3, 1.5, 3, 1.5, 3]
  };
  const pattern = map[dash];
  return pattern ? pattern.map((v) => v * w).join(' ') : undefined;
}

function getTransformCss(el) {
  const parts = [];
  if (el.flipH) parts.push('scaleX(-1)');
  if (el.flipV) parts.push('scaleY(-1)');
  if (el.rotate) parts.push(`rotate(${el.rotate}deg)`);
  return parts.length ? parts.join(' ') : undefined;
}

function buildShapeSvgElement(el, fillAttr, strokeProps, markerIds) {
  const w = Math.max(el.w, 1);
  const h = Math.max(el.h, 1);
  const minDim = Math.min(w, h);
  const shape = el.shape || 'rect';

  if (shape === 'customGeom' && el.customPath) {
    const sx = w / (el.customPath.w || w);
    const sy = h / (el.customPath.h || h);
    const d = el.customPath.commands
      .map((cmd) => {
        if (cmd.op === 'Z') return 'Z';
        const coords = cmd.pts.map((p) => `${(p[0] * sx).toFixed(2)},${(p[1] * sy).toFixed(2)}`).join(' ');
        return `${cmd.op} ${coords}`;
      })
      .join(' ');
    return <path d={d} fill={fillAttr} fillRule="evenodd" {...strokeProps} />;
  }

  if (shape === 'line' || shape === 'straightConnector1') {
    const startX = 0;
    const startY = 0;
    const endX = el.w;
    const endY = el.h;
    return (
      <path
        d={`M ${startX},${startY} L ${endX},${endY}`}
        fill="none"
        markerStart={markerIds.start}
        markerEnd={markerIds.end}
        {...strokeProps}
      />
    );
  }

  if (shape === 'bentConnector3') {
    const midX = (el.adj?.adj1 ?? 0.5) * w;
    return (
      <path
        d={`M 0,0 L ${midX},0 L ${midX},${h} L ${w},${h}`}
        fill="none"
        markerStart={markerIds.start}
        markerEnd={markerIds.end}
        {...strokeProps}
      />
    );
  }

  if (shape === 'ellipse') {
    return <ellipse cx={w / 2} cy={h / 2} rx={w / 2} ry={h / 2} fill={fillAttr} {...strokeProps} />;
  }

  if (shape === 'roundRect' || shape === 'round1Rect' || shape === 'round2SameRect') {
    const r = Math.min(minDim / 2, (el.adj?.adj ?? el.adj?.adj1 ?? 0.16667) * minDim);
    return <rect x="0" y="0" width={w} height={h} rx={r} ry={r} fill={fillAttr} {...strokeProps} />;
  }

  if (shape === 'triangle') {
    return <polygon points={`${w / 2},0 0,${h} ${w},${h}`} fill={fillAttr} {...strokeProps} />;
  }

  if (shape === 'rtTriangle') {
    return <polygon points={`0,0 0,${h} ${w},${h}`} fill={fillAttr} {...strokeProps} />;
  }

  if (shape === 'diamond') {
    return <polygon points={`${w / 2},0 ${w},${h / 2} ${w / 2},${h} 0,${h / 2}`} fill={fillAttr} {...strokeProps} />;
  }

  if (shape === 'pentagon') {
    return (
      <polygon
        points={`${w / 2},0 ${w},${0.38 * h} ${0.81 * w},${h} ${0.19 * w},${h} 0,${0.38 * h}`}
        fill={fillAttr}
        {...strokeProps}
      />
    );
  }

  if (shape === 'hexagon') {
    const cut = (el.adj?.adj ?? 0.25) * minDim;
    return (
      <polygon
        points={`${cut},0 ${w - cut},0 ${w},${h / 2} ${w - cut},${h} ${cut},${h} 0,${h / 2}`}
        fill={fillAttr}
        {...strokeProps}
      />
    );
  }

  if (shape === 'parallelogram') {
    const skew = (el.adj?.adj ?? 0.25) * minDim;
    return <polygon points={`${skew},0 ${w},0 ${w - skew},${h} 0,${h}`} fill={fillAttr} {...strokeProps} />;
  }

  if (shape === 'trapezoid') {
    const inset = (el.adj?.adj ?? 0.25) * minDim;
    return <polygon points={`${inset},0 ${w - inset},0 ${w},${h} 0,${h}`} fill={fillAttr} {...strokeProps} />;
  }

  if (shape === 'rightArrow') {
    const shaft = (el.adj?.adj1 ?? 0.5) * minDim;
    const head = Math.min(w, (el.adj?.adj2 ?? 0.5) * minDim);
    const y1 = h / 2 - shaft / 2;
    const y2 = h / 2 + shaft / 2;
    return (
      <polygon
        points={`0,${y1} ${w - head},${y1} ${w - head},0 ${w},${h / 2} ${w - head},${h} ${w - head},${y2} 0,${y2}`}
        fill={fillAttr}
        {...strokeProps}
      />
    );
  }

  if (shape === 'leftArrow') {
    const shaft = (el.adj?.adj1 ?? 0.5) * minDim;
    const head = Math.min(w, (el.adj?.adj2 ?? 0.5) * minDim);
    const y1 = h / 2 - shaft / 2;
    const y2 = h / 2 + shaft / 2;
    return (
      <polygon
        points={`0,${h / 2} ${head},0 ${head},${y1} ${w},${y1} ${w},${y2} ${head},${y2} ${head},${h}`}
        fill={fillAttr}
        {...strokeProps}
      />
    );
  }

  if (shape === 'chevron') {
    const tip = Math.min(w / 2, (el.adj?.adj ?? 0.5) * minDim);
    return (
      <polygon
        points={`0,0 ${w - tip},0 ${w},${h / 2} ${w - tip},${h} 0,${h} ${tip},${h / 2}`}
        fill={fillAttr}
        {...strokeProps}
      />
    );
  }

  return <rect x="0" y="0" width={w} height={h} fill={fillAttr} {...strokeProps} />;
}

const TextBodyView = ({ textBody, isDarkSurface }) => {
  if (!textBody || !textBody.paragraphs?.length) return null;

  const justifyMap = { t: 'flex-start', ctr: 'center', b: 'flex-end' };
  const pad = textBody.padding || { t: 4, r: 7, b: 4, l: 7 };
  const fallbackTextColor = isDarkSurface ? '#f8fafc' : '#0f172a';

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: justifyMap[textBody.anchor] || 'flex-start',
        padding: `${pad.t}px ${pad.r}px ${pad.b}px ${pad.l}px`,
        boxSizing: 'border-box',
        overflow: 'visible',
        pointerEvents: 'none'
      }}
    >
      {textBody.paragraphs.map((p, pIdx) => {
        if (!p.runs?.length) {
          return (
            <div
              key={pIdx}
              style={{
                height: `${Math.max(6, (p.emptySize || 12) * 0.6)}px`,
                lineHeight: 1
              }}
            />
          );
        }

        const marginLeft = Math.max(0, (p.marginLeft || 0) + (p.indent || 0));
        const firstRun = p.runs.find((r) => !r.isBr);
        const bulletSize = firstRun?.fontSize || 14;
        const bulletColor = firstRun?.color?.css || fallbackTextColor;

        return (
          <p
            key={pIdx}
            style={{
              margin: 0,
              marginTop: pIdx > 0 && p.spaceBefore ? `${p.spaceBefore}px` : undefined,
              marginBottom: p.spaceAfter ? `${p.spaceAfter}px` : undefined,
              paddingLeft: marginLeft ? `${marginLeft}px` : undefined,
              textAlign: p.align || 'left',
              lineHeight: p.lineHeight || 1.18,
              wordBreak: 'break-word',
              whiteSpace: 'pre-wrap',
              color: fallbackTextColor
            }}
          >
            {p.bulletText && (
              <span
                style={{
                  color: bulletColor,
                  fontSize: `${bulletSize}px`,
                  marginRight: '6px',
                  fontWeight: 600
                }}
              >
                {p.bulletText}
              </span>
            )}
            {p.runs.map((run, rIdx) =>
              run.isBr ? (
                <br key={rIdx} />
              ) : (
                <span
                  key={rIdx}
                  style={{
                    fontSize: run.fontSize ? `${run.fontSize}px` : undefined,
                    fontWeight: run.bold ? 700 : 400,
                    fontStyle: run.italic ? 'italic' : 'normal',
                    textDecoration: [
                      run.underline ? 'underline' : '',
                      run.strike ? 'line-through' : ''
                    ]
                      .filter(Boolean)
                      .join(' ') || undefined,
                    color: run.color?.css || fallbackTextColor,
                    backgroundColor: run.bgColor?.css || undefined,
                    fontFamily: run.fontFamily ? `'${run.fontFamily}', Calibri, Carlito, sans-serif` : undefined
                  }}
                >
                  {run.text}
                </span>
              )
            )}
          </p>
        );
      })}
    </div>
  );
};

const ShapeNodeView = ({ el, slideIsDark }) => {
  const uid = useId().replace(/:/g, '');
  const isLine = ['line', 'straightConnector1', 'bentConnector3'].includes(el.shape);
  const w = isLine ? Math.max(Math.abs(el.w), 1) : Math.max(el.w, 1);
  const h = isLine ? Math.max(Math.abs(el.h), 1) : Math.max(el.h, 1);

  const hasGradientCss = el.fill?.type === 'gradient' && ['rect', 'roundRect'].includes(el.shape || 'rect');
  const isSvgImage = el.fill?.type === 'image' && el.fill.url;

  let fillAttr = 'none';
  if (!isLine) {
    if (el.fill?.type === 'solid') fillAttr = el.fill.color.css;
    else if (el.fill?.type === 'image') fillAttr = `url(#img_${uid})`;
  }

  // Determine text surface luminance from shape fill if present, else slide background
  let isDarkSurface = slideIsDark;
  if (el.fill?.type === 'solid') {
    isDarkSurface = isColorDark(el.fill.color);
  } else if (el.fill?.type === 'gradient' && Number.isFinite(el.fill.avgLuminance)) {
    isDarkSurface = el.fill.avgLuminance < 138;
  }

  const strokeColor = el.border?.color?.css || 'transparent';
  const strokeWidth = el.border ? el.border.width : 0;
  const strokeProps = {
    stroke: strokeWidth ? strokeColor : 'none',
    strokeWidth,
    strokeDasharray: el.border ? getDashArray(el.border.dash, strokeWidth) : undefined,
    strokeLinecap: 'round',
    strokeLinejoin: 'round'
  };

  const markerIds = {
    start: el.border?.headEnd && el.border.headEnd !== 'none' ? `url(#ms_${uid})` : undefined,
    end: el.border?.tailEnd && el.border.tailEnd !== 'none' ? `url(#me_${uid})` : undefined
  };

  const radius =
    el.shape === 'roundRect'
      ? `${Math.min(Math.min(w, h) / 2, (el.adj?.adj ?? 0.16667) * Math.min(w, h))}px`
      : undefined;

  return (
    <div
      style={{
        position: 'absolute',
        left: `${el.x}px`,
        top: `${el.y}px`,
        width: `${w}px`,
        height: `${h}px`,
        transform: getTransformCss(el),
        transformOrigin: 'center center',
        boxShadow: el.hasShadow && !isLine ? '0 4px 14px rgba(0,0,0,0.22)' : undefined,
        background: hasGradientCss ? el.fill.css : undefined,
        borderRadius: hasGradientCss ? radius : undefined
      }}
    >
      {(fillAttr !== 'none' || strokeWidth > 0) && !hasGradientCss && (
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${w} ${h}`}
          style={{ position: 'absolute', inset: 0, overflow: 'visible', pointerEvents: 'none' }}
        >
          {(isSvgImage || markerIds.start || markerIds.end) && (
            <defs>
              {isSvgImage && (
                <pattern id={`img_${uid}`} patternUnits="userSpaceOnUse" width={w} height={h}>
                  <image href={el.fill.url} width={w} height={h} preserveAspectRatio="xMidYMid slice" />
                </pattern>
              )}
              {markerIds.end && (
                <marker id={`me_${uid}`} markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                  <path d="M 0,1 L 7,4 L 0,7 Z" fill={strokeColor} />
                </marker>
              )}
              {markerIds.start && (
                <marker id={`ms_${uid}`} markerWidth="8" markerHeight="8" refX="1" refY="4" orient="auto">
                  <path d="M 8,1 L 1,4 L 8,7 Z" fill={strokeColor} />
                </marker>
              )}
            </defs>
          )}
          {buildShapeSvgElement(el, fillAttr, strokeProps, markerIds)}
        </svg>
      )}

      {hasGradientCss && strokeWidth > 0 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: radius,
            border: `${strokeWidth}px solid ${strokeColor}`,
            pointerEvents: 'none'
          }}
        />
      )}

      <TextBodyView textBody={el.textBody} isDarkSurface={isDarkSurface} />
    </div>
  );
};

const ImageNodeView = ({ el }) => {
  const crop = el.crop;
  const l = crop?.l || 0;
  const r = crop?.r || 0;
  const t = crop?.t || 0;
  const b = crop?.b || 0;
  const wFactor = Math.max(0.05, 1 - l - r);
  const hFactor = Math.max(0.05, 1 - t - b);

  const imgW = el.w / wFactor;
  const imgH = el.h / hFactor;
  const imgLeft = -imgW * l;
  const imgTop = -imgH * t;

  let borderRadius;
  if (el.clipShape === 'ellipse') borderRadius = '9999px';
  else if (el.clipShape === 'roundRect') borderRadius = '12px';

  return (
    <div
      style={{
        position: 'absolute',
        left: `${el.x}px`,
        top: `${el.y}px`,
        width: `${el.w}px`,
        height: `${el.h}px`,
        overflow: 'hidden',
        borderRadius,
        border: el.border ? `${el.border.width}px solid ${el.border.color.css}` : undefined,
        transform: getTransformCss(el),
        transformOrigin: 'center center'
      }}
    >
      <img
        src={el.url}
        alt={el.alt}
        draggable={false}
        style={{
          position: 'absolute',
          left: `${imgLeft}px`,
          top: `${imgTop}px`,
          width: `${imgW}px`,
          height: `${imgH}px`,
          maxWidth: 'none',
          objectFit: crop ? 'fill' : 'contain'
        }}
      />
    </div>
  );
};

const TableNodeView = ({ el, slideIsDark }) => {
  const totalGridW = el.colWidths?.reduce((a, b) => a + b, 0) || el.w;

  return (
    <div
      style={{
        position: 'absolute',
        left: `${el.x}px`,
        top: `${el.y}px`,
        width: `${el.w}px`,
        height: `${el.h}px`,
        overflow: 'hidden',
        transform: getTransformCss(el)
      }}
    >
      <table
        style={{
          width: '100%',
          height: '100%',
          borderCollapse: 'collapse',
          tableLayout: 'fixed'
        }}
      >
        {el.colWidths?.length > 0 && (
          <colgroup>
            {el.colWidths.map((cw, idx) => (
              <col key={idx} style={{ width: `${(cw / totalGridW) * 100}%` }} />
            ))}
          </colgroup>
        )}
        <tbody>
          {el.rows.map((row, rIdx) => (
            <tr key={rIdx} style={{ height: row.height ? `${row.height}px` : undefined }}>
              {row.cells.map((cell, cIdx) => {
                const bgCss = cell.fillColor
                  ? cell.fillColor.css
                  : cell.isHeader
                  ? slideIsDark
                    ? 'rgba(255,255,255,0.16)'
                    : 'rgba(15,23,42,0.09)'
                  : cell.isBanded
                  ? slideIsDark
                    ? 'rgba(255,255,255,0.06)'
                    : 'rgba(15,23,42,0.035)'
                  : 'transparent';

                const cellIsDark = cell.fillColor ? isColorDark(cell.fillColor) : slideIsDark;
                const borderClr = slideIsDark ? 'rgba(255,255,255,0.2)' : 'rgba(15,23,42,0.16)';

                return (
                  <td
                    key={cIdx}
                    colSpan={cell.colSpan}
                    rowSpan={cell.rowSpan}
                    style={{
                      position: 'relative',
                      backgroundColor: bgCss,
                      border: `1px solid ${borderClr}`,
                      padding: '4px 6px',
                      verticalAlign: cell.anchor === 't' ? 'top' : cell.anchor === 'b' ? 'bottom' : 'middle'
                    }}
                  >
                    <div style={{ position: 'relative', width: '100%', minHeight: '16px' }}>
                      {cell.textBody?.paragraphs?.map((p, pIdx) => (
                        <p
                          key={pIdx}
                          style={{
                            margin: 0,
                            textAlign: p.align || 'left',
                            lineHeight: p.lineHeight || 1.15,
                            fontWeight: cell.isHeader ? 700 : undefined,
                            color: cellIsDark ? '#f8fafc' : '#0f172a'
                          }}
                        >
                          {p.runs.map((run, runIdx) =>
                            run.isBr ? (
                              <br key={runIdx} />
                            ) : (
                              <span
                                key={runIdx}
                                style={{
                                  fontSize: run.fontSize ? `${run.fontSize}px` : '12px',
                                  fontWeight: run.bold || cell.isHeader ? 700 : 400,
                                  fontStyle: run.italic ? 'italic' : 'normal',
                                  color: run.color?.css || (cellIsDark ? '#f8fafc' : '#0f172a')
                                }}
                              >
                                {run.text}
                              </span>
                            )
                          )}
                        </p>
                      ))}
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const ChartNodeView = ({ el, slideIsDark }) => (
  <div
    style={{
      position: 'absolute',
      left: `${el.x}px`,
      top: `${el.y}px`,
      width: `${el.w}px`,
      height: `${el.h}px`,
      borderRadius: '10px',
      border: `1px solid ${slideIsDark ? 'rgba(255,255,255,0.2)' : 'rgba(15,23,42,0.16)'}`,
      backgroundColor: slideIsDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.04)',
      color: slideIsDark ? '#f8fafc' : '#0f172a',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '16px',
      textAlign: 'center',
      gap: '8px'
    }}
  >
    <BarChart3 size={28} style={{ opacity: 0.75 }} />
    <div style={{ fontSize: '15px', fontWeight: 700 }}>{el.title}</div>
    {el.series?.length > 0 && (
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', justifyContent: 'center' }}>
        {el.series.slice(0, 6).map((s, idx) => (
          <span
            key={idx}
            style={{
              fontSize: '11px',
              padding: '2px 8px',
              borderRadius: '999px',
              backgroundColor: slideIsDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.08)'
            }}
          >
            {s}
          </span>
        ))}
      </div>
    )}
  </div>
);

const SlideElementNode = ({ el, slideIsDark }) => {
  if (!el) return null;

  if (el.type === 'shape') {
    return <ShapeNodeView el={el} slideIsDark={slideIsDark} />;
  }
  if (el.type === 'image') {
    return <ImageNodeView el={el} />;
  }
  if (el.type === 'table') {
    return <TableNodeView el={el} slideIsDark={slideIsDark} />;
  }
  if (el.type === 'chart') {
    return <ChartNodeView el={el} slideIsDark={slideIsDark} />;
  }
  if (el.type === 'group') {
    const sx = el.chW ? el.w / el.chW : 1;
    const sy = el.chH ? el.h / el.chH : 1;
    return (
      <div
        style={{
          position: 'absolute',
          left: `${el.x}px`,
          top: `${el.y}px`,
          width: `${el.w}px`,
          height: `${el.h}px`,
          transform: getTransformCss(el),
          transformOrigin: 'center center'
        }}
      >
        <div
          style={{
            position: 'relative',
            width: `${el.chW || el.w}px`,
            height: `${el.chH || el.h}px`,
            transform: `scale(${sx}, ${sy})`,
            transformOrigin: 'top left'
          }}
        >
          <div
            style={{
              position: 'relative',
              left: `${-(el.chX || 0)}px`,
              top: `${-(el.chY || 0)}px`
            }}
          >
            {el.children?.map((child, idx) => (
              <SlideElementNode key={idx} el={child} slideIsDark={slideIsDark} />
            ))}
          </div>
        </div>
      </div>
    );
  }
  return null;
};

export const PptxSlideCanvas = ({ slide, designWidth = 960, designHeight = 540, scale = 1 }) => {
  if (!slide) return null;

  const bg = slide.background;
  let bgStyle = { backgroundColor: '#ffffff' };
  let slideIsDark = false;

  if (bg?.type === 'solid' && bg.color) {
    bgStyle = { backgroundColor: bg.color.css };
    slideIsDark = isColorDark(bg.color);
  } else if (bg?.type === 'gradient' && bg.css) {
    bgStyle = { backgroundImage: bg.css };
    slideIsDark = Number.isFinite(bg.avgLuminance) ? bg.avgLuminance < 138 : false;
  } else if (bg?.type === 'image' && bg.url) {
    bgStyle = {
      backgroundImage: `url(${bg.url})`,
      backgroundSize: 'cover',
      backgroundPosition: 'center'
    };
    slideIsDark = true;
  }

  return (
    <div
      style={{
        width: `${designWidth * scale}px`,
        height: `${designHeight * scale}px`,
        overflow: 'hidden',
        flexShrink: 0,
        position: 'relative'
      }}
    >
      <div
        className="pptx-stage"
        style={{
          position: 'relative',
          width: `${designWidth}px`,
          height: `${designHeight}px`,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          overflow: 'hidden',
          ...bgStyle
        }}
      >
        {slide.elements?.map((el, idx) => (
          <SlideElementNode key={idx} el={el} slideIsDark={slideIsDark} />
        ))}
      </div>
    </div>
  );
};

export default PptxSlideCanvas;
