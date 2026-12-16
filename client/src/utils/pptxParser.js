/**
 * OpenXML (.pptx / .ppsx) Visual Parser & Theme Resolver
 * Extracts slide geometry, theme palettes, backgrounds, master/layout shapes,
 * positioned shapes/connectors/custom geometry, cropped images, tables, SmartArt,
 * charts, and speaker notes for pixel-accurate browser rendering.
 */

const EMU_PER_PT = 12700;

const IMAGE_MIME_MAP = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  bmp: 'image/bmp',
  avif: 'image/avif'
};

const PRESET_COLORS = {
  white: 'ffffff',
  black: '000000',
  red: 'ff0000',
  green: '008000',
  blue: '0000ff',
  yellow: 'ffff00',
  cyan: '00ffff',
  magenta: 'ff00ff',
  gray: '808080',
  grey: '808080',
  darkgray: 'a9a9a9',
  lightgray: 'd3d3d3',
  silver: 'c0c0c0',
  orange: 'ffa500',
  purple: '800080',
  pink: 'ffc0cb',
  brown: 'a52a2a',
  navy: '000080',
  teal: '008080',
  olive: '808000',
  maroon: '800000',
  lime: '00ff00',
  aqua: '00ffff',
  fuchsia: 'ff00ff',
  gold: 'ffd700',
  crimson: 'dc143c',
  indigo: '4b0082',
  coral: 'ff7f50',
  salmon: 'fa8072',
  tomato: 'ff6347',
  khaki: 'f0e68c',
  plum: 'dda0dd',
  orchid: 'da70d6',
  tan: 'd2b48c',
  wheat: 'f5deb3',
  ivory: 'fffff0',
  beige: 'f5f5dc',
  azure: 'f0ffff',
  snow: 'fffafa',
  darkblue: '00008b',
  darkred: '8b0000',
  darkgreen: '006400',
  lightblue: 'add8e6',
  lightgreen: '90ee90',
  lightyellow: 'ffffe0',
  skyblue: '87ceeb',
  steelblue: '4682b4',
  royalblue: '4169e1',
  slategray: '708090',
  whitesmoke: 'f5f5f5'
};

export function emuToPt(val) {
  const n = Number(val);
  return Number.isFinite(n) ? n / EMU_PER_PT : 0;
}

export function getZipFile(zip, rawPath) {
  if (!zip || !rawPath) return null;
  const clean = rawPath.replace(/\\/g, '/').replace(/^\/+/, '');
  const exact = zip.file(clean);
  if (exact) return exact;

  const lower = clean.toLowerCase();
  const matchedKey = Object.keys(zip.files).find(
    (k) => !zip.files[k].dir && k.toLowerCase() === lower
  );
  return matchedKey ? zip.files[matchedKey] : null;
}

export function resolveZipPath(sourcePath, target) {
  if (!target) return '';
  const norm = target.replace(/\\/g, '/');
  if (norm.startsWith('/')) {
    return norm.replace(/^\/+/, '');
  }
  const baseParts = sourcePath.replace(/\\/g, '/').split('/');
  baseParts.pop();
  for (const seg of norm.split('/')) {
    if (!seg || seg === '.') continue;
    if (seg === '..') {
      baseParts.pop();
    } else {
      baseParts.push(seg);
    }
  }
  return baseParts.join('/');
}

function parseXml(xmlText) {
  if (!xmlText) return null;
  const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length > 0) return null;
  return doc;
}

function childEls(parent, localName) {
  if (!parent || !parent.children) return [];
  const res = [];
  for (let i = 0; i < parent.children.length; i += 1) {
    const c = parent.children[i];
    if (!localName || c.localName === localName) res.push(c);
  }
  return res;
}

function firstChild(parent, localName) {
  if (!parent || !parent.children) return null;
  for (let i = 0; i < parent.children.length; i += 1) {
    if (parent.children[i].localName === localName) return parent.children[i];
  }
  return null;
}

function getAttr(el, name) {
  if (!el) return null;
  const direct = el.getAttribute(name);
  if (direct !== null) return direct;
  const short = name.includes(':') ? name.split(':').pop() : name;
  for (let i = 0; i < el.attributes.length; i += 1) {
    const a = el.attributes[i];
    if (a.localName === short || a.name === name) return a.value;
  }
  return null;
}

function iterEffectiveChildren(node) {
  const list = [];
  if (!node || !node.children) return list;
  for (let i = 0; i < node.children.length; i += 1) {
    const child = node.children[i];
    if (child.localName === 'AlternateContent') {
      const branch = firstChild(child, 'Choice') || firstChild(child, 'Fallback');
      if (branch) list.push(...iterEffectiveChildren(branch));
    } else {
      list.push(child);
    }
  }
  return list;
}

/* ============================================================================
   COLOR MATH & THEME RESOLUTION
   ============================================================================ */

function hexToRgb(hex) {
  const clean = (hex || '').replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16)
  ];
}

function rgbToHsl(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  const l = (max + min) / 2;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
  }
  h = Math.round(h * 60);
  if (h < 0) h += 360;
  const s = d === 0 || l === 0 || l === 1 ? 0 : d / (1 - Math.abs(2 * l - 1));
  return { h, s, l };
}

function hslToRgb(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r1 = 0;
  let g1 = 0;
  let b1 = 0;
  if (h < 60) [r1, g1, b1] = [c, x, 0];
  else if (h < 120) [r1, g1, b1] = [x, c, 0];
  else if (h < 180) [r1, g1, b1] = [0, c, x];
  else if (h < 240) [r1, g1, b1] = [0, x, c];
  else if (h < 300) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];
  return [
    Math.min(255, Math.max(0, Math.round(255 * (r1 + m)))),
    Math.min(255, Math.max(0, Math.round(255 * (g1 + m)))),
    Math.min(255, Math.max(0, Math.round(255 * (b1 + m))))
  ];
}

function srgbToLinear(u) {
  return u <= 0.04045 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4);
}

function linearToSrgb(u) {
  return u < 0.0031308 ? 12.92 * u : 1.055 * Math.pow(u, 1 / 2.4) - 0.055;
}

function resolveColorNode(container, theme, clrMap, phClr = null) {
  if (!container) return null;

  let baseHex = null;
  let colorEl = null;

  const srgb = firstChild(container, 'srgbClr');
  const scheme = firstChild(container, 'schemeClr');
  const sys = firstChild(container, 'sysClr');
  const prst = firstChild(container, 'prstClr');

  if (srgb) {
    colorEl = srgb;
    baseHex = getAttr(srgb, 'val');
  } else if (scheme) {
    colorEl = scheme;
    const rawName = getAttr(scheme, 'val');
    if (rawName === 'phClr' && phClr) {
      return phClr;
    }
    const mapped = (clrMap && clrMap[rawName]) || rawName;
    baseHex = theme?.clrScheme?.[mapped] || theme?.clrScheme?.[rawName] || null;
  } else if (sys) {
    colorEl = sys;
    baseHex = getAttr(sys, 'lastClr') || (getAttr(sys, 'val') === 'windowText' ? '000000' : 'ffffff');
  } else if (prst) {
    colorEl = prst;
    const prstVal = (getAttr(prst, 'val') || '').toLowerCase();
    baseHex = PRESET_COLORS[prstVal] || null;
  }

  const rgb = hexToRgb(baseHex);
  if (!rgb) return null;
  let [r, g, b] = rgb;
  let alpha = 1;

  if (colorEl) {
    for (let i = 0; i < colorEl.children.length; i += 1) {
      const mod = colorEl.children[i];
      const val = Number(getAttr(mod, 'val'));
      if (!Number.isFinite(val)) continue;
      const pct = val / 100000;

      if (mod.localName === 'alpha') {
        alpha = Math.min(1, Math.max(0, pct));
      } else if (mod.localName === 'shade') {
        r = Math.round(255 * linearToSrgb(srgbToLinear(r / 255) * pct));
        g = Math.round(255 * linearToSrgb(srgbToLinear(g / 255) * pct));
        b = Math.round(255 * linearToSrgb(srgbToLinear(b / 255) * pct));
      } else if (mod.localName === 'tint') {
        const hsl = rgbToHsl(r, g, b);
        const l = Math.min(1, hsl.l * pct + (1 - pct));
        [r, g, b] = hslToRgb(hsl.h, hsl.s, l);
      } else if (mod.localName === 'lumMod') {
        const hsl = rgbToHsl(r, g, b);
        const l = Math.min(1, Math.max(0, hsl.l * pct));
        [r, g, b] = hslToRgb(hsl.h, hsl.s, l);
      } else if (mod.localName === 'lumOff') {
        const hsl = rgbToHsl(r, g, b);
        const l = Math.min(1, Math.max(0, hsl.l + pct));
        [r, g, b] = hslToRgb(hsl.h, hsl.s, l);
      } else if (mod.localName === 'satMod') {
        const hsl = rgbToHsl(r, g, b);
        const s = Math.min(1, Math.max(0, hsl.s * pct));
        [r, g, b] = hslToRgb(hsl.h, s, hsl.l);
      }
    }
  }

  return {
    r,
    g,
    b,
    a: alpha,
    css: alpha < 1 ? `rgba(${r}, ${g}, ${b}, ${Number(alpha.toFixed(3))})` : `rgb(${r}, ${g}, ${b})`,
    luminance: 0.299 * r + 0.587 * g + 0.114 * b
  };
}

export function isColorDark(colorObj) {
  if (!colorObj) return false;
  return colorObj.luminance < 138;
}

/* ============================================================================
   RELATIONSHIPS & MEDIA LOADING
   ============================================================================ */

async function readRels(zip, partPath) {
  const idx = partPath.lastIndexOf('/');
  const dir = idx >= 0 ? partPath.slice(0, idx + 1) : '';
  const file = idx >= 0 ? partPath.slice(idx + 1) : partPath;
  const relsFile = getZipFile(zip, `${dir}_rels/${file}.rels`);
  if (!relsFile) return {};

  const doc = parseXml(await relsFile.async('string'));
  if (!doc) return {};

  const map = {};
  const nodes = doc.getElementsByTagName('Relationship');
  for (let i = 0; i < nodes.length; i += 1) {
    const node = nodes[i];
    const id = node.getAttribute('Id');
    const type = node.getAttribute('Type') || '';
    const target = node.getAttribute('Target') || '';
    const targetMode = node.getAttribute('TargetMode') || '';
    if (id && targetMode !== 'External') {
      map[id] = {
        type: type.split('/').pop(),
        target: resolveZipPath(partPath, target)
      };
    }
  }
  return map;
}

async function loadMediaUrl(zip, mediaPath, mediaCache, blobUrls) {
  if (!mediaPath) return null;
  if (mediaCache.has(mediaPath)) return mediaCache.get(mediaPath);

  const ext = (mediaPath.split('.').pop() || '').toLowerCase();
  const mime = IMAGE_MIME_MAP[ext];
  if (!mime) {
    mediaCache.set(mediaPath, null);
    return null;
  }

  const file = getZipFile(zip, mediaPath);
  if (!file) {
    mediaCache.set(mediaPath, null);
    return null;
  }

  const ab = await file.async('arraybuffer');
  const url = URL.createObjectURL(new Blob([ab], { type: mime }));
  blobUrls.push(url);
  mediaCache.set(mediaPath, url);
  return url;
}

/* ============================================================================
   THEME, FILL, BORDER, TEXT & GEOMETRY PARSING
   ============================================================================ */

function parseTheme(themeDoc) {
  const clrScheme = {};
  const fillStyles = [];
  const bgFillStyles = [];
  const lineStyles = [];

  if (!themeDoc) {
    return { clrScheme, fillStyles, bgFillStyles, lineStyles };
  }

  const themeElements = firstChild(themeDoc.documentElement, 'themeElements');
  const schemeNode = firstChild(themeElements, 'clrScheme');
  if (schemeNode) {
    for (let i = 0; i < schemeNode.children.length; i += 1) {
      const c = schemeNode.children[i];
      const srgb = firstChild(c, 'srgbClr');
      const sys = firstChild(c, 'sysClr');
      const hex = getAttr(srgb, 'val') || getAttr(sys, 'lastClr');
      if (hex) clrScheme[c.localName] = hex;
    }
  }

  const fmtScheme = firstChild(themeElements, 'fmtScheme');
  if (fmtScheme) {
    const fLst = firstChild(fmtScheme, 'fillStyleLst');
    if (fLst) {
      for (let i = 0; i < fLst.children.length; i += 1) {
        fillStyles.push(fLst.children[i]);
      }
    }
    const bgLst = firstChild(fmtScheme, 'bgFillStyleLst');
    if (bgLst) {
      for (let i = 0; i < bgLst.children.length; i += 1) {
        bgFillStyles.push(bgLst.children[i]);
      }
    }
    const lLst = firstChild(fmtScheme, 'lnStyleLst');
    if (lLst) {
      for (let i = 0; i < lLst.children.length; i += 1) {
        lineStyles.push(lLst.children[i]);
      }
    }
  }

  return { clrScheme, fillStyles, bgFillStyles, lineStyles };
}

async function parseFillNode(fillEl, ctx) {
  if (!fillEl) return null;
  const { zip, rels, theme, clrMap, mediaCache, blobUrls, phClr } = ctx;

  if (fillEl.localName === 'noFill') {
    return { type: 'none' };
  }

  if (fillEl.localName === 'solidFill') {
    const color = resolveColorNode(fillEl, theme, clrMap, phClr);
    return color ? { type: 'solid', color } : null;
  }

  if (fillEl.localName === 'gradFill') {
    const gsLst = firstChild(fillEl, 'gsLst');
    const stops = childEls(gsLst, 'gs')
      .map((gs) => {
        const pos = (Number(getAttr(gs, 'pos') || '0') || 0) / 1000;
        const color = resolveColorNode(gs, theme, clrMap, phClr);
        return color ? { pos, color } : null;
      })
      .filter(Boolean)
      .sort((a, b) => a.pos - b.pos);

    if (!stops.length) return null;

    const lin = firstChild(fillEl, 'lin');
    const path = firstChild(fillEl, 'path');
    if (path && getAttr(path, 'path') === 'circle') {
      const stopStr = stops.map((s) => `${s.color.css} ${s.pos.toFixed(1)}%`).join(', ');
      return {
        type: 'gradient',
        css: `radial-gradient(circle at center, ${stopStr})`,
        avgLuminance: stops.reduce((sum, s) => sum + s.color.luminance, 0) / stops.length
      };
    }

    const angRaw = lin ? Number(getAttr(lin, 'ang') || '0') || 0 : 0;
    const cssAngle = Math.round(angRaw / 60000 + 90);
    const stopStr = stops.map((s) => `${s.color.css} ${s.pos.toFixed(1)}%`).join(', ');
    return {
      type: 'gradient',
      css: `linear-gradient(${cssAngle}deg, ${stopStr})`,
      avgLuminance: stops.reduce((sum, s) => sum + s.color.luminance, 0) / stops.length
    };
  }

  if (fillEl.localName === 'blipFill') {
    const blip = firstChild(fillEl, 'blip');
    const svgExt = blip?.getElementsByTagNameNS('*', 'svgBlip')?.[0];
    const embedId = (svgExt && getAttr(svgExt, 'embed')) || getAttr(blip, 'embed');
    if (embedId && rels[embedId]) {
      const url = await loadMediaUrl(zip, rels[embedId].target, mediaCache, blobUrls);
      if (url) {
        return { type: 'image', url };
      }
    }
  }

  return null;
}

async function parsePropertiesFill(propNode, styleNode, ctx) {
  if (propNode) {
    for (let i = 0; i < propNode.children.length; i += 1) {
      const c = propNode.children[i];
      if (['noFill', 'solidFill', 'gradFill', 'blipFill'].includes(c.localName)) {
        return await parseFillNode(c, ctx);
      }
    }
  }

  const fillRef = firstChild(styleNode, 'fillRef');
  if (fillRef) {
    const idx = Number(getAttr(fillRef, 'idx') || '0');
    if (idx === 0) return { type: 'none' };
    const phClr = resolveColorNode(fillRef, ctx.theme, ctx.clrMap);
    const styleEl =
      idx >= 1001
        ? ctx.theme?.bgFillStyles?.[idx - 1001]
        : ctx.theme?.fillStyles?.[idx - 1];
    if (styleEl) {
      const resolved = await parseFillNode(styleEl, { ...ctx, phClr });
      if (resolved) return resolved;
    }
    if (phClr) {
      return { type: 'solid', color: phClr };
    }
  }

  return null;
}

function parseLineNode(lnNode, styleNode, ctx) {
  let baseLine = {};

  const lnRef = firstChild(styleNode, 'lnRef');
  if (lnRef) {
    const idx = Number(getAttr(lnRef, 'idx') || '0');
    const phClr = resolveColorNode(lnRef, ctx.theme, ctx.clrMap);
    const themeLn = idx > 0 ? ctx.theme?.lineStyles?.[idx - 1] : null;
    if (themeLn && !firstChild(themeLn, 'noFill')) {
      const wRaw = getAttr(themeLn, 'w');
      const solid = firstChild(themeLn, 'solidFill');
      const clr = solid ? resolveColorNode(solid, ctx.theme, ctx.clrMap, phClr) : phClr;
      baseLine = {
        width: wRaw ? Math.max(0.75, emuToPt(wRaw)) : 1,
        color: clr
      };
    } else if (idx > 0 && phClr) {
      baseLine = { width: 1, color: phClr };
    }
  }

  if (!lnNode) return baseLine.color ? baseLine : null;
  if (firstChild(lnNode, 'noFill')) return null;

  const wRaw = getAttr(lnNode, 'w');
  const width = wRaw ? Math.max(0.75, emuToPt(wRaw)) : baseLine.width || 1;
  const solid = firstChild(lnNode, 'solidFill');
  const color = solid ? resolveColorNode(solid, ctx.theme, ctx.clrMap) : baseLine.color;
  if (!color) return null;

  const prstDash = firstChild(lnNode, 'prstDash');
  const dash = prstDash ? getAttr(prstDash, 'val') : 'solid';
  const headEnd = firstChild(lnNode, 'headEnd');
  const tailEnd = firstChild(lnNode, 'tailEnd');

  return {
    width,
    color,
    dash,
    headEnd: headEnd ? getAttr(headEnd, 'type') : null,
    tailEnd: tailEnd ? getAttr(tailEnd, 'type') : null
  };
}

function parseXfrm(spPr, fallbackXfrm) {
  const xfrm = firstChild(spPr, 'xfrm') || fallbackXfrm;
  if (!xfrm) return null;

  const off = firstChild(xfrm, 'off');
  const ext = firstChild(xfrm, 'ext');
  if (!off || !ext) return null;

  const x = emuToPt(getAttr(off, 'x'));
  const y = emuToPt(getAttr(off, 'y'));
  const w = emuToPt(getAttr(ext, 'cx'));
  const h = emuToPt(getAttr(ext, 'cy'));
  const rotRaw = Number(getAttr(xfrm, 'rot') || '0') || 0;
  const rotate = rotRaw / 60000;
  const flipH = getAttr(xfrm, 'flipH') === '1';
  const flipV = getAttr(xfrm, 'flipV') === '1';

  const chOff = firstChild(xfrm, 'chOff');
  const chExt = firstChild(xfrm, 'chExt');

  return {
    x,
    y,
    w,
    h,
    rotate,
    flipH,
    flipV,
    chX: chOff ? emuToPt(getAttr(chOff, 'x')) : 0,
    chY: chOff ? emuToPt(getAttr(chOff, 'y')) : 0,
    chW: chExt ? emuToPt(getAttr(chExt, 'cx')) : w,
    chH: chExt ? emuToPt(getAttr(chExt, 'cy')) : h
  };
}

function parseRunStyle(rPr, theme, clrMap) {
  if (!rPr) return {};
  const out = {};
  const sz = getAttr(rPr, 'sz');
  if (sz && Number.isFinite(Number(sz))) out.fontSize = Number(sz) / 100;
  const b = getAttr(rPr, 'b');
  if (b !== null) out.bold = b === '1';
  const i = getAttr(rPr, 'i');
  if (i !== null) out.italic = i === '1';
  const u = getAttr(rPr, 'u');
  if (u !== null) out.underline = u !== 'none';
  const strike = getAttr(rPr, 'strike');
  if (strike !== null) out.strike = strike !== 'noStrike';

  const solid = firstChild(rPr, 'solidFill');
  if (solid) {
    const color = resolveColorNode(solid, theme, clrMap);
    if (color) out.color = color;
  }

  const highlight = firstChild(rPr, 'highlight');
  if (highlight) {
    const bg = resolveColorNode(highlight, theme, clrMap);
    if (bg) out.bgColor = bg;
  }

  const latin = firstChild(rPr, 'latin') || firstChild(rPr, 'ea');
  const typeface = getAttr(latin, 'typeface');
  if (typeface && !typeface.startsWith('+')) {
    out.fontFamily = typeface;
  }

  return out;
}

function parseParagraphProps(pPr) {
  if (!pPr) return {};
  const out = {};
  const algn = getAttr(pPr, 'algn');
  if (algn) {
    out.align = { l: 'left', ctr: 'center', r: 'right', just: 'justify', dist: 'justify' }[algn] || 'left';
  }
  const lvl = getAttr(pPr, 'lvl');
  if (lvl !== null) out.level = Number(lvl) || 0;
  const marL = getAttr(pPr, 'marL');
  if (marL !== null) out.marginLeft = emuToPt(marL);
  const indent = getAttr(pPr, 'indent');
  if (indent !== null) out.indent = emuToPt(indent);

  const lnSpc = firstChild(pPr, 'lnSpc');
  const spcPct = firstChild(lnSpc, 'spcPct');
  if (spcPct && getAttr(spcPct, 'val')) {
    out.lineHeight = Number(getAttr(spcPct, 'val')) / 100000;
  }

  const spcBef = firstChild(pPr, 'spcBef');
  const befPts = firstChild(spcBef, 'spcPts');
  if (befPts && getAttr(befPts, 'val')) {
    out.spaceBefore = Number(getAttr(befPts, 'val')) / 100;
  }

  const spcAft = firstChild(pPr, 'spcAft');
  const aftPts = firstChild(spcAft, 'spcPts');
  if (aftPts && getAttr(aftPts, 'val')) {
    out.spaceAfter = Number(getAttr(aftPts, 'val')) / 100;
  }

  if (firstChild(pPr, 'buNone')) {
    out.buNone = true;
  } else {
    const buChar = firstChild(pPr, 'buChar');
    const buAuto = firstChild(pPr, 'buAutoNum');
    if (buChar) out.buChar = getAttr(buChar, 'char') || '•';
    else if (buAuto) out.buAutoNum = getAttr(buAuto, 'type') || 'arabicPeriod';
  }

  return out;
}

function parseLstStyle(lstStyleNode, theme, clrMap) {
  const levels = {};
  if (!lstStyleNode) return levels;
  for (let i = 0; i < lstStyleNode.children.length; i += 1) {
    const c = lstStyleNode.children[i];
    if (c.localName.endsWith('pPr') && c.localName.startsWith('lvl')) {
      const lvlNum = Number(c.localName.slice(3, -3)) - 1;
      if (lvlNum >= 0) {
        const defRPr = firstChild(c, 'defRPr');
        levels[lvlNum] = {
          pProps: parseParagraphProps(c),
          rProps: parseRunStyle(defRPr, theme, clrMap)
        };
      }
    }
  }
  return levels;
}

function parseTextBody(txBody, ctx, inheritInfo = {}) {
  if (!txBody) return null;

  const bodyPr = firstChild(txBody, 'bodyPr');
  const layoutBodyPr = inheritInfo.bodyPr || {};
  const anchor = getAttr(bodyPr, 'anchor') || layoutBodyPr.anchor || 't';
  const lIns = getAttr(bodyPr, 'lIns') !== null ? emuToPt(getAttr(bodyPr, 'lIns')) : layoutBodyPr.lIns ?? 7.2;
  const rIns = getAttr(bodyPr, 'rIns') !== null ? emuToPt(getAttr(bodyPr, 'rIns')) : layoutBodyPr.rIns ?? 7.2;
  const tIns = getAttr(bodyPr, 'tIns') !== null ? emuToPt(getAttr(bodyPr, 'tIns')) : layoutBodyPr.tIns ?? 3.6;
  const bIns = getAttr(bodyPr, 'bIns') !== null ? emuToPt(getAttr(bodyPr, 'bIns')) : layoutBodyPr.bIns ?? 3.6;

  const normAutofit = firstChild(bodyPr, 'normAutofit');
  const fontScale = normAutofit && getAttr(normAutofit, 'fontScale')
    ? Number(getAttr(normAutofit, 'fontScale')) / 100000
    : 1;

  const localLst = parseLstStyle(firstChild(txBody, 'lstStyle'), ctx.theme, ctx.clrMap);
  const pNodes = childEls(txBody, 'p');

  const autoCounters = {};
  const paragraphs = [];

  for (const pNode of pNodes) {
    const pPrNode = firstChild(pNode, 'pPr');
    const pProps = parseParagraphProps(pPrNode);
    const lvl = pProps.level || 0;

    const masterLvl = inheritInfo.masterStyle?.[lvl] || {};
    const layoutLvl = inheritInfo.layoutStyle?.[lvl] || {};
    const localLvl = localLst[lvl] || {};

    const mergedP = {
      align: 'left',
      lineHeight: 1.18,
      ...masterLvl.pProps,
      ...layoutLvl.pProps,
      ...localLvl.pProps,
      ...pProps
    };

    const pDefRPr = parseRunStyle(firstChild(pPrNode, 'defRPr'), ctx.theme, ctx.clrMap);
    const endRPr = parseRunStyle(firstChild(pNode, 'endParaRPr'), ctx.theme, ctx.clrMap);
    const baseRun = {
      fontSize: 16,
      ...inheritInfo.defaultRunStyle,
      ...masterLvl.rProps,
      ...layoutLvl.rProps,
      ...localLvl.rProps,
      ...pDefRPr
    };

    const runs = [];
    for (let i = 0; i < pNode.children.length; i += 1) {
      const child = pNode.children[i];
      if (child.localName === 'r' || child.localName === 'fld') {
        const tNode = firstChild(child, 't');
        const text = tNode ? tNode.textContent || '' : '';
        if (!text) continue;
        const rPr = parseRunStyle(firstChild(child, 'rPr'), ctx.theme, ctx.clrMap);
        const mergedRun = { ...baseRun, ...rPr };
        if (mergedRun.fontSize && fontScale < 1) {
          mergedRun.fontSize = mergedRun.fontSize * fontScale;
        }
        runs.push({ text, ...mergedRun });
      } else if (child.localName === 'br') {
        runs.push({ text: '\n', isBr: true });
      }
    }

    const plainText = runs.map((r) => r.text).join('').trim();
    let bulletText = '';
    if (!mergedP.buNone && plainText) {
      if (mergedP.buAutoNum) {
        autoCounters[lvl] = (autoCounters[lvl] || 0) + 1;
        bulletText = `${autoCounters[lvl]}.`;
      } else if (mergedP.buChar) {
        bulletText = mergedP.buChar;
      }
    }

    paragraphs.push({
      ...mergedP,
      bulletText,
      plainText,
      emptySize: endRPr.fontSize || baseRun.fontSize || 14,
      runs
    });
  }

  return {
    anchor,
    padding: { t: tIns, r: rIns, b: bIns, l: lIns },
    paragraphs
  };
}

function parseCustomGeom(custGeom) {
  const pathLst = firstChild(custGeom, 'pathLst');
  const pathNode = firstChild(pathLst, 'path');
  if (!pathNode) return null;

  const w = emuToPt(getAttr(pathNode, 'w'));
  const h = emuToPt(getAttr(pathNode, 'h'));
  const commands = [];

  for (let i = 0; i < pathNode.children.length; i += 1) {
    const cmd = pathNode.children[i];
    const pts = childEls(cmd, 'pt').map((pt) => [
      emuToPt(getAttr(pt, 'x')),
      emuToPt(getAttr(pt, 'y'))
    ]);
    if (cmd.localName === 'moveTo' && pts.length) {
      commands.push({ op: 'M', pts });
    } else if (cmd.localName === 'lnTo' && pts.length) {
      commands.push({ op: 'L', pts });
    } else if (cmd.localName === 'cubicBezTo' && pts.length >= 3) {
      commands.push({ op: 'C', pts });
    } else if (cmd.localName === 'quadBezTo' && pts.length >= 2) {
      commands.push({ op: 'Q', pts });
    } else if (cmd.localName === 'close') {
      commands.push({ op: 'Z', pts: [] });
    }
  }

  return commands.length ? { w: w || 100, h: h || 100, commands } : null;
}

/* ============================================================================
   SLIDE / LAYOUT / MASTER NODE PARSERS
   ============================================================================ */

async function parseSingleNode(node, ctx, options = {}) {
  const { skipPlaceholders = false, isSlideNode = false } = options;

  try {
    if (node.localName === 'grpSp') {
      const grpSpPr = firstChild(node, 'grpSpPr');
      const xfrm = parseXfrm(grpSpPr);
      if (!xfrm || xfrm.w <= 0 || xfrm.h <= 0) return null;

      const children = [];
      for (const child of iterEffectiveChildren(node)) {
        if (['sp', 'cxnSp', 'pic', 'grpSp', 'graphicFrame'].includes(child.localName)) {
          const parsedChild = await parseSingleNode(child, ctx, options);
          if (parsedChild) children.push(parsedChild);
        }
      }
      if (!children.length) return null;

      return {
        type: 'group',
        ...xfrm,
        children
      };
    }

    if (node.localName === 'sp' || node.localName === 'cxnSp') {
      const nvSpPr = firstChild(node, 'nvSpPr') || firstChild(node, 'nvCxnSpPr');
      const nvPr = firstChild(nvSpPr, 'nvPr');
      const ph = firstChild(nvPr, 'ph');
      const phType = ph ? getAttr(ph, 'type') || 'body' : null;
      const phIdx = ph ? getAttr(ph, 'idx') : null;

      if (skipPlaceholders && ph) {
        return null;
      }

      // Hide auto-generated slide-number / footer / date placeholders with no explicit content unless drawn on slide
      if (isSlideNode && ph && ['sldNum', 'dt', 'ftr'].includes(phType)) {
        const tx = firstChild(node, 'txBody');
        const hasRealText = tx && tx.textContent?.trim();
        if (!hasRealText) return null;
      }

      const spPr = firstChild(node, 'spPr');
      const styleNode = firstChild(node, 'style');

      // Lookup placeholder inheritance from layout & master
      const phMatch = ph && ctx.findPlaceholder ? ctx.findPlaceholder(phType, phIdx) : null;
      const xfrm = parseXfrm(spPr, phMatch?.xfrmNode);
      if (!xfrm) return null;

      const prstGeom = firstChild(spPr, 'prstGeom');
      const custGeom = firstChild(spPr, 'custGeom');
      const shape = getAttr(prstGeom, 'prst') || (custGeom ? 'customGeom' : phMatch?.shape || 'rect');

      const avLst = firstChild(prstGeom, 'avLst');
      const adj = {};
      childEls(avLst, 'gd').forEach((gd) => {
        const name = getAttr(gd, 'name');
        const fmla = getAttr(gd, 'fmla') || '';
        const val = Number(fmla.split(/\s+/)[1]);
        if (name && Number.isFinite(val)) adj[name] = val / 100000;
      });

      const customPath = custGeom ? parseCustomGeom(custGeom) : null;
      const fill = (await parsePropertiesFill(spPr, styleNode, ctx)) || phMatch?.fill || null;
      const lnNode = firstChild(spPr, 'ln');
      const border = parseLineNode(lnNode, styleNode, ctx) || phMatch?.border || null;

      const effectLst = firstChild(spPr, 'effectLst');
      const hasShadow = Boolean(firstChild(effectLst, 'outerShdw'));

      // Text inheritance
      const txStyles = ctx.slideMaster?.txStyles || {};
      let masterStyle = txStyles.otherStyle || {};
      if (['title', 'ctrTitle', 'subTitle'].includes(phType)) {
        masterStyle = txStyles.titleStyle || masterStyle;
      } else if (phType === 'body' || phType === 'obj') {
        masterStyle = txStyles.bodyStyle || masterStyle;
      }

      const fontRef = firstChild(styleNode, 'fontRef');
      const fontRefColor = fontRef ? resolveColorNode(fontRef, ctx.theme, ctx.clrMap) : null;
      const defaultRunStyle = {};
      if (fontRefColor) defaultRunStyle.color = fontRefColor;

      const textBody = parseTextBody(firstChild(node, 'txBody'), ctx, {
        bodyPr: phMatch?.bodyPr,
        masterStyle,
        layoutStyle: phMatch?.lstStyle,
        defaultRunStyle
      });

      return {
        type: 'shape',
        ...xfrm,
        shape,
        adj,
        customPath,
        fill,
        border,
        hasShadow,
        phType,
        textBody
      };
    }

    if (node.localName === 'pic') {
      if (skipPlaceholders) {
        const nvPicPr = firstChild(node, 'nvPicPr');
        if (firstChild(firstChild(nvPicPr, 'nvPr'), 'ph')) return null;
      }

      const spPr = firstChild(node, 'spPr');
      const xfrm = parseXfrm(spPr);
      if (!xfrm || xfrm.w <= 0 || xfrm.h <= 0) return null;

      const blipFill = firstChild(node, 'blipFill');
      const blip = firstChild(blipFill, 'blip');
      const svgExt = blip?.getElementsByTagNameNS('*', 'svgBlip')?.[0];
      const embedId = (svgExt && getAttr(svgExt, 'embed')) || getAttr(blip, 'embed');
      if (!embedId || !ctx.rels[embedId]) return null;

      const url = await loadMediaUrl(ctx.zip, ctx.rels[embedId].target, ctx.mediaCache, ctx.blobUrls);
      if (!url) return null;

      const srcRect = firstChild(blipFill, 'srcRect');
      const crop = srcRect
        ? {
            l: (Number(getAttr(srcRect, 'l') || 0) || 0) / 100000,
            t: (Number(getAttr(srcRect, 't') || 0) || 0) / 100000,
            r: (Number(getAttr(srcRect, 'r') || 0) || 0) / 100000,
            b: (Number(getAttr(srcRect, 'b') || 0) || 0) / 100000
          }
        : null;

      const prstGeom = firstChild(spPr, 'prstGeom');
      const clipShape = getAttr(prstGeom, 'prst') || 'rect';
      const border = parseLineNode(firstChild(spPr, 'ln'), null, ctx);
      const nvPicPr = firstChild(node, 'nvPicPr');
      const cNvPr = firstChild(nvPicPr, 'cNvPr');
      const alt = getAttr(cNvPr, 'descr') || getAttr(cNvPr, 'name') || 'Slide image';

      return {
        type: 'image',
        ...xfrm,
        url,
        crop,
        clipShape,
        border,
        alt
      };
    }

    if (node.localName === 'graphicFrame') {
      const xfrm = parseXfrm(null, firstChild(node, 'xfrm'));
      if (!xfrm || xfrm.w <= 0 || xfrm.h <= 0) return null;

      const graphic = firstChild(node, 'graphic');
      const graphicData = firstChild(graphic, 'graphicData');
      const uri = getAttr(graphicData, 'uri') || '';

      // 1. Table
      const tbl = firstChild(graphicData, 'tbl');
      if (tbl) {
        const tblPr = firstChild(tbl, 'tblPr');
        const firstRow = getAttr(tblPr, 'firstRow') === '1';
        const bandRow = getAttr(tblPr, 'bandRow') === '1';

        const tblGrid = firstChild(tbl, 'tblGrid');
        const colWidths = childEls(tblGrid, 'gridCol').map((gc) => emuToPt(getAttr(gc, 'w')));

        const rows = childEls(tbl, 'tr').map((tr, rIdx) => {
          const height = emuToPt(getAttr(tr, 'h'));
          const cells = childEls(tr, 'tc')
            .filter((tc) => getAttr(tc, 'hMerge') !== '1' && getAttr(tc, 'vMerge') !== '1')
            .map((tc) => {
              const tcPr = firstChild(tc, 'tcPr');
              const solid = firstChild(tcPr, 'solidFill');
              const fillColor = solid ? resolveColorNode(solid, ctx.theme, ctx.clrMap) : null;
              const anchor = getAttr(tcPr, 'anchor') || 'ctr';
              const textBody = parseTextBody(firstChild(tc, 'txBody'), ctx, {
                defaultRunStyle: { fontSize: 12 }
              });
              return {
                colSpan: Number(getAttr(tc, 'gridSpan') || '1') || 1,
                rowSpan: Number(getAttr(tc, 'rowSpan') || '1') || 1,
                fillColor,
                anchor,
                isHeader: firstRow && rIdx === 0,
                isBanded: bandRow && rIdx % 2 === 1,
                textBody
              };
            });
          return { height, cells };
        });

        return {
          type: 'table',
          ...xfrm,
          colWidths,
          rows
        };
      }

      // 2. SmartArt Diagram (attempt drawing*.xml visual shapes)
      if (uri.includes('diagram')) {
        const relIds = graphicData.getElementsByTagNameNS('*', 'relIds')[0];
        const dmId = relIds ? getAttr(relIds, 'dm') : null;
        if (dmId && ctx.rels[dmId]?.target) {
          const dmFile = getZipFile(ctx.zip, ctx.rels[dmId].target);
          const dmDoc = dmFile ? parseXml(await dmFile.async('string')) : null;
          const dmExt = dmDoc?.getElementsByTagNameNS('*', 'dataModelExt')?.[0];
          const drawingRelId = dmExt ? getAttr(dmExt, 'relId') : null;
          if (drawingRelId && ctx.rels[drawingRelId]?.target) {
            const drawFile = getZipFile(ctx.zip, ctx.rels[drawingRelId].target);
            if (drawFile) {
              const drawXml = (await drawFile.async('string')).replace(/dsp:/g, 'p:');
              const drawDoc = parseXml(drawXml);
              const drawTree = drawDoc?.getElementsByTagNameNS('*', 'spTree')?.[0];
              if (drawTree) {
                const drawNodes = [];
                for (const dChild of iterEffectiveChildren(drawTree)) {
                  if (['sp', 'cxnSp', 'pic', 'grpSp'].includes(dChild.localName)) {
                    const parsed = await parseSingleNode(dChild, ctx, { isSlideNode: true });
                    if (parsed) drawNodes.push(parsed);
                  }
                }
                if (drawNodes.length) {
                  return { type: 'group', ...xfrm, chX: xfrm.x, chY: xfrm.y, chW: xfrm.w, chH: xfrm.h, isAbsoluteChildren: true, children: drawNodes };
                }
              }
            }
          }
        }
      }

      // 3. Chart Fallback Card
      if (uri.includes('chart')) {
        const chartEl = graphicData.getElementsByTagNameNS('*', 'chart')[0];
        const chartRId = chartEl ? getAttr(chartEl, 'id') : null;
        let chartTitle = 'Embedded Chart';
        const chartSeries = [];
        if (chartRId && ctx.rels[chartRId]?.target) {
          const cFile = getZipFile(ctx.zip, ctx.rels[chartRId].target);
          const cDoc = cFile ? parseXml(await cFile.async('string')) : null;
          if (cDoc) {
            const tNodes = cDoc.getElementsByTagNameNS('*', 'title');
            if (tNodes.length) {
              const txt = Array.from(tNodes[0].getElementsByTagNameNS('*', 't'))
                .map((t) => t.textContent)
                .join('')
                .trim();
              if (txt) chartTitle = txt;
            }
            const serNodes = cDoc.getElementsByTagNameNS('*', 'ser');
            for (let i = 0; i < serNodes.length; i += 1) {
              const vNode = serNodes[i].getElementsByTagNameNS('*', 'v')[0];
              if (vNode?.textContent) chartSeries.push(vNode.textContent);
            }
          }
        }
        return { type: 'chart', ...xfrm, title: chartTitle, series: chartSeries };
      }
    }
  } catch (err) {
    console.warn('[pptxParser] Skipped node due to parse error:', err);
  }

  return null;
}

async function resolveBackground(doc, ctx) {
  if (!doc) return null;
  const cSld = firstChild(doc.documentElement, 'cSld');
  const bg = firstChild(cSld, 'bg');
  if (!bg) return null;

  const bgPr = firstChild(bg, 'bgPr');
  if (bgPr) {
    for (let i = 0; i < bgPr.children.length; i += 1) {
      const c = bgPr.children[i];
      if (['solidFill', 'gradFill', 'blipFill'].includes(c.localName)) {
        const fill = await parseFillNode(c, ctx);
        if (fill) return fill;
      }
    }
  }

  const bgRef = firstChild(bg, 'bgRef');
  if (bgRef) {
    const idx = Number(getAttr(bgRef, 'idx') || '0');
    const phClr = resolveColorNode(bgRef, ctx.theme, ctx.clrMap);
    const styleEl = idx >= 1001 ? ctx.theme?.bgFillStyles?.[idx - 1001] : null;
    if (styleEl) {
      const fill = await parseFillNode(styleEl, { ...ctx, phClr });
      if (fill) return fill;
    }
    if (phClr) return { type: 'solid', color: phClr };
  }

  return null;
}

function parseColorMap(masterDoc) {
  const map = {};
  const clrMap = firstChild(masterDoc?.documentElement, 'clrMap');
  if (clrMap) {
    for (let i = 0; i < clrMap.attributes.length; i += 1) {
      const a = clrMap.attributes[i];
      map[a.localName] = a.value;
    }
  }
  return map;
}

function parseMasterTextStyles(masterDoc, theme, clrMap) {
  const styles = { titleStyle: {}, bodyStyle: {}, otherStyle: {} };
  const txStyles = firstChild(masterDoc?.documentElement, 'txStyles');
  if (!txStyles) return styles;
  ['titleStyle', 'bodyStyle', 'otherStyle'].forEach((name) => {
    const node = firstChild(txStyles, name);
    if (node) styles[name] = parseLstStyle(node, theme, clrMap);
  });
  return styles;
}

function extractPlaceholders(doc, ctx) {
  const list = [];
  const cSld = firstChild(doc?.documentElement, 'cSld');
  const spTree = firstChild(cSld, 'spTree');
  if (!spTree) return list;

  for (const node of iterEffectiveChildren(spTree)) {
    if (node.localName !== 'sp') continue;
    const ph = firstChild(firstChild(firstChild(node, 'nvSpPr'), 'nvPr'), 'ph');
    if (!ph) continue;

    const spPr = firstChild(node, 'spPr');
    const txBody = firstChild(node, 'txBody');
    const bodyPrEl = firstChild(txBody, 'bodyPr');

    list.push({
      type: getAttr(ph, 'type') || 'body',
      idx: getAttr(ph, 'idx'),
      xfrmNode: firstChild(spPr, 'xfrm'),
      shape: getAttr(firstChild(spPr, 'prstGeom'), 'prst') || 'rect',
      lstStyle: parseLstStyle(firstChild(txBody, 'lstStyle'), ctx.theme, ctx.clrMap),
      bodyPr: bodyPrEl
        ? {
            anchor: getAttr(bodyPrEl, 'anchor'),
            lIns: getAttr(bodyPrEl, 'lIns') !== null ? emuToPt(getAttr(bodyPrEl, 'lIns')) : undefined,
            rIns: getAttr(bodyPrEl, 'rIns') !== null ? emuToPt(getAttr(bodyPrEl, 'rIns')) : undefined,
            tIns: getAttr(bodyPrEl, 'tIns') !== null ? emuToPt(getAttr(bodyPrEl, 'tIns')) : undefined,
            bIns: getAttr(bodyPrEl, 'bIns') !== null ? emuToPt(getAttr(bodyPrEl, 'bIns')) : undefined
          }
        : null
    });
  }
  return list;
}

/* ============================================================================
   MAIN DECK ENTRY POINT
   ============================================================================ */

export async function parsePptxDeck(zip, blobUrls) {
  const mediaCache = new Map();
  const presFile = getZipFile(zip, 'ppt/presentation.xml');
  const presDoc = presFile ? parseXml(await presFile.async('string')) : null;
  const presRels = await readRels(zip, 'ppt/presentation.xml');

  let designWidth = 960;
  let designHeight = 540;
  if (presDoc) {
    const sldSz = presDoc.getElementsByTagNameNS('*', 'sldSz')[0];
    const cx = sldSz ? Number(getAttr(sldSz, 'cx')) : 0;
    const cy = sldSz ? Number(getAttr(sldSz, 'cy')) : 0;
    if (cx > 0 && cy > 0) {
      designWidth = emuToPt(cx);
      designHeight = emuToPt(cy);
    }
  }

  // Ordered slide paths
  const slidePaths = [];
  if (presDoc) {
    const sldIds = presDoc.getElementsByTagNameNS('*', 'sldId');
    for (let i = 0; i < sldIds.length; i += 1) {
      const rId = getAttr(sldIds[i], 'id') || sldIds[i].getAttribute('r:id');
      if (rId && presRels[rId]?.target) {
        slidePaths.push(presRels[rId].target);
      }
    }
  }
  if (!slidePaths.length) {
    const fallback = Object.keys(zip.files)
      .filter((k) => !zip.files[k].dir && /^ppt\/slides\/slide\d+\.xml$/i.test(k))
      .sort((a, b) => {
        const na = Number((a.match(/(\d+)\.xml$/i) || [])[1] || 0);
        const nb = Number((b.match(/(\d+)\.xml$/i) || [])[1] || 0);
        return na - nb;
      });
    slidePaths.push(...fallback);
  }

  // Caches for masters, layouts, themes
  const masterCache = new Map();
  const layoutCache = new Map();

  async function loadMaster(masterPath) {
    if (!masterPath) return null;
    if (masterCache.has(masterPath)) return masterCache.get(masterPath);

    const file = getZipFile(zip, masterPath);
    const doc = file ? parseXml(await file.async('string')) : null;
    if (!doc) {
      masterCache.set(masterPath, null);
      return null;
    }

    const rels = await readRels(zip, masterPath);
    const themeRel = Object.values(rels).find((r) => r.type === 'theme');
    let theme = parseTheme(null);
    if (themeRel?.target) {
      const tFile = getZipFile(zip, themeRel.target);
      const tDoc = tFile ? parseXml(await tFile.async('string')) : null;
      theme = parseTheme(tDoc);
    }

    const clrMap = parseColorMap(doc);
    const txStyles = parseMasterTextStyles(doc, theme, clrMap);
    const ctx = { zip, rels, theme, clrMap, mediaCache, blobUrls };
    const background = await resolveBackground(doc, ctx);
    const placeholders = extractPlaceholders(doc, ctx);

    const staticNodes = [];
    const spTree = firstChild(firstChild(doc.documentElement, 'cSld'), 'spTree');
    if (spTree) {
      for (const n of iterEffectiveChildren(spTree)) {
        if (['sp', 'cxnSp', 'pic', 'grpSp', 'graphicFrame'].includes(n.localName)) {
          const parsed = await parseSingleNode(n, ctx, { skipPlaceholders: true });
          if (parsed) staticNodes.push(parsed);
        }
      }
    }

    const masterObj = { doc, rels, theme, clrMap, txStyles, background, placeholders, staticNodes };
    masterCache.set(masterPath, masterObj);
    return masterObj;
  }

  async function loadLayout(layoutPath) {
    if (!layoutPath) return null;
    if (layoutCache.has(layoutPath)) return layoutCache.get(layoutPath);

    const file = getZipFile(zip, layoutPath);
    const doc = file ? parseXml(await file.async('string')) : null;
    if (!doc) {
      layoutCache.set(layoutPath, null);
      return null;
    }

    const rels = await readRels(zip, layoutPath);
    const masterRel = Object.values(rels).find((r) => r.type === 'slideMaster');
    const master = await loadMaster(masterRel?.target);
    const theme = master?.theme || parseTheme(null);
    const clrMap = master?.clrMap || {};
    const ctx = { zip, rels, theme, clrMap, mediaCache, blobUrls, slideMaster: master };

    const background = await resolveBackground(doc, ctx);
    const placeholders = extractPlaceholders(doc, ctx);
    const showMasterSp = getAttr(doc.documentElement, 'showMasterSp') !== '0';

    const staticNodes = [];
    const spTree = firstChild(firstChild(doc.documentElement, 'cSld'), 'spTree');
    if (spTree) {
      for (const n of iterEffectiveChildren(spTree)) {
        if (['sp', 'cxnSp', 'pic', 'grpSp', 'graphicFrame'].includes(n.localName)) {
          const parsed = await parseSingleNode(n, ctx, { skipPlaceholders: true });
          if (parsed) staticNodes.push(parsed);
        }
      }
    }

    const layoutObj = { doc, rels, master, theme, clrMap, background, placeholders, staticNodes, showMasterSp };
    layoutCache.set(layoutPath, layoutObj);
    return layoutObj;
  }

  const slides = [];

  for (let sIdx = 0; sIdx < slidePaths.length; sIdx += 1) {
    const slidePath = slidePaths[sIdx];
    const slideFile = getZipFile(zip, slidePath);
    if (!slideFile) continue;

    const slideDoc = parseXml(await slideFile.async('string'));
    if (!slideDoc) continue;

    const slideRels = await readRels(zip, slidePath);
    const layoutRel = Object.values(slideRels).find((r) => r.type === 'slideLayout');
    const layout = await loadLayout(layoutRel?.target);
    const master = layout?.master || null;
    const theme = master?.theme || parseTheme(null);
    const clrMap = master?.clrMap || {};

    const findPlaceholder = (phType, phIdx) => {
      const matchFn = (p) =>
        (phIdx !== null && phIdx !== undefined && p.idx === phIdx) ||
        (phType && p.type === phType);
      const fromLayout = layout?.placeholders?.find(matchFn);
      const fromMaster = master?.placeholders?.find(matchFn);
      if (!fromLayout && !fromMaster) return null;
      return {
        xfrmNode: fromLayout?.xfrmNode || fromMaster?.xfrmNode,
        shape: fromLayout?.shape || fromMaster?.shape,
        bodyPr: fromLayout?.bodyPr || fromMaster?.bodyPr,
        lstStyle: { ...fromMaster?.lstStyle, ...fromLayout?.lstStyle }
      };
    };

    const slideCtx = {
      zip,
      rels: slideRels,
      theme,
      clrMap,
      mediaCache,
      blobUrls,
      slideMaster: master,
      findPlaceholder
    };

    const slideBg = await resolveBackground(slideDoc, slideCtx);
    const background = slideBg || layout?.background || master?.background || {
      type: 'solid',
      color: { r: 255, g: 255, b: 255, a: 1, css: '#ffffff', luminance: 255 }
    };

    const showMaster = getAttr(slideDoc.documentElement, 'showMasterSp') !== '0';
    const elements = [];
    if (showMaster && master && (!layout || layout.showMasterSp)) {
      elements.push(...master.staticNodes);
    }
    if (layout) {
      elements.push(...layout.staticNodes);
    }

    const spTree = firstChild(firstChild(slideDoc.documentElement, 'cSld'), 'spTree');
    if (spTree) {
      for (const n of iterEffectiveChildren(spTree)) {
        if (['sp', 'cxnSp', 'pic', 'grpSp', 'graphicFrame'].includes(n.localName)) {
          const parsed = await parseSingleNode(n, slideCtx, { isSlideNode: true });
          if (parsed) elements.push(parsed);
        }
      }
    }

    // Build outline summary & speaker notes
    let title = '';
    const outlineLines = [];
    let imageCount = 0;

    const collectOutline = (nodes) => {
      for (const el of nodes) {
        if (el.type === 'group') {
          collectOutline(el.children || []);
        } else if (el.type === 'image') {
          imageCount += 1;
        } else if (el.type === 'shape' && el.textBody) {
          const texts = el.textBody.paragraphs.map((p) => p.plainText).filter(Boolean);
          if (!texts.length) continue;
          if (!title && ['title', 'ctrTitle'].includes(el.phType)) {
            title = texts.join(' ');
          } else {
            outlineLines.push(...texts);
          }
        }
      }
    };
    collectOutline(elements);
    if (!title && outlineLines.length) {
      title = outlineLines[0];
    }

    let notes = '';
    const notesRel = Object.values(slideRels).find((r) => r.type === 'notesSlide');
    if (notesRel?.target) {
      const notesFile = getZipFile(zip, notesRel.target);
      const notesDoc = notesFile ? parseXml(await notesFile.async('string')) : null;
      if (notesDoc) {
        const spNodes = notesDoc.getElementsByTagNameNS('*', 'sp');
        const noteParts = [];
        for (let i = 0; i < spNodes.length; i += 1) {
          const spPh = firstChild(firstChild(firstChild(spNodes[i], 'nvSpPr'), 'nvPr'), 'ph');
          const phType = getAttr(spPh, 'type');
          if (['sldImg', 'sldNum', 'hdr', 'ftr'].includes(phType)) continue;
          if (!spPh || phType === 'body') {
            const tx = parseTextBody(firstChild(spNodes[i], 'txBody'), slideCtx);
            tx?.paragraphs?.forEach((p) => {
              if (p.plainText) noteParts.push(p.plainText);
            });
          }
        }
        notes = noteParts.join('\n');
      }
    }

    slides.push({
      slideNumber: sIdx + 1,
      title: title || `Slide ${sIdx + 1}`,
      outlineLines,
      imageCount,
      notes,
      background,
      elements
    });
  }

  return { designWidth, designHeight, slides };
}
