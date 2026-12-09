export interface PostStyle {
  sizeId: string;
  bgMode: string;
  c1: string;
  c2: string;
  angle: number;
  overlay: number;
  panorama: boolean;
  textColor: string;
  accent: string;
  font: string;
  align: string;
  valign: string;
  fontSize: number;
  autoFit: boolean;
  bold: boolean;
  italic: boolean;
  upper: boolean;
  shadow: boolean;
  lineHeight: number;
  padding: number;
  quoteMark: boolean;
  pageNum: boolean;
  swipeHint: boolean;
  handle: string;
}

export interface Doc {
  slides: string[];
  style: PostStyle;
}

export interface Piece {
  t: string;
  a: boolean;
}

export interface DrawResult {
  fontSize: number;
  overflow: boolean;
}

export interface ZipEntry {
  name: string;
  data: Uint8Array;
}

export const MAX_SLIDES = 20;
export const MAX_SLIDE_CHARS = 1200;
export const MAX_BG_BYTES = 25 * 1024 * 1024;
export const MAX_BG_PIXELS = 100000000;
export const BG_MAX_SIDE = 4096;

export const SIZES = [
  { id: "portrait", label: "Portrait 4:5", note: "Instagram, LinkedIn, Facebook feed", w: 1080, h: 1350 },
  { id: "square", label: "Square 1:1", note: "Works in any feed", w: 1080, h: 1080 },
  { id: "story", label: "Story 9:16", note: "Stories, Reels, TikTok, Shorts", w: 1080, h: 1920 },
  { id: "landscape", label: "Landscape 16:9", note: "X, Facebook, YouTube posts", w: 1600, h: 900 },
  { id: "pin", label: "Pin 2:3", note: "Pinterest", w: 1000, h: 1500 },
] as const;

export const THEMES = [
  { id: "midnight", name: "Midnight", c1: "#0f172a", c2: "#1e3a8a", text: "#f8fafc", accent: "#38bdf8" },
  { id: "sunset", name: "Sunset", c1: "#f97316", c2: "#be123c", text: "#fff7ed", accent: "#fde68a" },
  { id: "forest", name: "Forest", c1: "#064e3b", c2: "#0f766e", text: "#ecfdf5", accent: "#fcd34d" },
  { id: "paper", name: "Paper", c1: "#faf5eb", c2: "#f1e7d0", text: "#1f2937", accent: "#b45309" },
  { id: "carbon", name: "Carbon", c1: "#000000", c2: "#27272a", text: "#ffffff", accent: "#a3e635" },
  { id: "lavender", name: "Lavender", c1: "#4c1d95", c2: "#be185d", text: "#faf5ff", accent: "#f0abfc" },
  { id: "ocean", name: "Ocean", c1: "#0ea5e9", c2: "#1d4ed8", text: "#ffffff", accent: "#fde047" },
  { id: "clean", name: "Clean", c1: "#ffffff", c2: "#e5e7eb", text: "#111827", accent: "#2563eb" },
  { id: "mint", name: "Mint", c1: "#d1fae5", c2: "#a7f3d0", text: "#064e3b", accent: "#047857" },
  { id: "rose", name: "Rose", c1: "#ffe4e6", c2: "#fecdd3", text: "#881337", accent: "#be123c" },
  { id: "gold", name: "Gold", c1: "#1c1917", c2: "#44403c", text: "#fafaf9", accent: "#fbbf24" },
  { id: "neon", name: "Neon", c1: "#020617", c2: "#312e81", text: "#e0f2fe", accent: "#22d3ee" },
] as const;

export const FONTS = [
  { id: "sans", name: "Clean sans", stack: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' },
  { id: "serif", name: "Classic serif", stack: 'Georgia, "Times New Roman", serif' },
  { id: "mono", name: "Typewriter", stack: '"Courier New", ui-monospace, monospace' },
  { id: "display", name: "Heavy display", stack: '"Arial Black", Impact, system-ui, sans-serif' },
  { id: "round", name: "Rounded", stack: '"Trebuchet MS", "Segoe UI", sans-serif' },
] as const;

export const BG_MODES: string[] = ["gradient", "solid", "photo"];
export const ALIGNS: string[] = ["left", "center", "right"];
export const VALIGNS: string[] = ["top", "middle", "bottom"];

export const DEFAULT_STYLE: PostStyle = {
  sizeId: "portrait",
  bgMode: "gradient",
  c1: "#0f172a",
  c2: "#1e3a8a",
  angle: 160,
  overlay: 45,
  panorama: false,
  textColor: "#f8fafc",
  accent: "#38bdf8",
  font: "sans",
  align: "left",
  valign: "middle",
  fontSize: 76,
  autoFit: true,
  bold: true,
  italic: false,
  upper: false,
  shadow: false,
  lineHeight: 1.25,
  padding: 90,
  quoteMark: false,
  pageNum: true,
  swipeHint: true,
  handle: "",
};

const RTL_RE = /[\u0590-\u08FF]/;

export function sizeById(id: string) {
  return SIZES.find((s) => s.id === id) ?? SIZES[0];
}

export function fontStack(id: string): string {
  const f = FONTS.find((x) => x.id === id) ?? FONTS[0];
  return f.stack;
}

export function fontString(st: PostStyle, size: number): string {
  return (st.italic ? "italic " : "") + (st.bold ? "700 " : "400 ") + Math.round(size) + "px " + fontStack(st.font);
}

export function formatBytes(n: number): string {
  if (n < 1024 * 1024) return Math.max(1, Math.round(n / 1024)) + " KB";
  return (n / 1048576).toFixed(1) + " MB";
}

export function exportName(index: number, ext: string): string {
  return "slide-" + String(index + 1).padStart(2, "0") + "." + ext;
}

export function hexToRgb(hex: string): number[] {
  const m = /^#?([0-9a-fA-F]{6})$/.exec(hex);
  const v = m ? (m[1] ?? "000000") : "000000";
  return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
}

function lum(hex: string): number {
  const [r = 0, g = 0, b = 0] = hexToRgb(hex);
  const f = (c: number): number => {
    const x = c / 255;
    return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

export function contrastOf(a: string, b: string): number {
  const la = lum(a);
  const lb = lum(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

export function ratioWord(r: number): string {
  if (r >= 4.5) return "good";
  if (r >= 3) return "fine for large text only";
  return "low, text may be hard to read";
}

export function mergeStyle(raw: unknown): PostStyle {
  const d = DEFAULT_STYLE;
  const o = (typeof raw === "object" && raw !== null ? raw : {}) as { [key: string]: unknown };
  const str = (k: string, fallback: string): string => (typeof o[k] === "string" ? (o[k] as string) : fallback);
  const color = (k: string, fallback: string): string => {
    const v = str(k, fallback);
    return /^#[0-9a-fA-F]{6}$/.test(v) ? v : fallback;
  };
  const pick = (k: string, list: string[], fallback: string): string => {
    const v = str(k, fallback);
    return list.includes(v) ? v : fallback;
  };
  const num = (k: string, fallback: number, lo: number, hi: number): number => {
    const v = o[k];
    return typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback;
  };
  const flag = (k: string, fallback: boolean): boolean => (typeof o[k] === "boolean" ? (o[k] as boolean) : fallback);
  return {
    sizeId: pick("sizeId", SIZES.map((s) => s.id), d.sizeId),
    bgMode: pick("bgMode", BG_MODES, d.bgMode),
    c1: color("c1", d.c1),
    c2: color("c2", d.c2),
    angle: num("angle", d.angle, 0, 360),
    overlay: num("overlay", d.overlay, 0, 90),
    panorama: flag("panorama", d.panorama),
    textColor: color("textColor", d.textColor),
    accent: color("accent", d.accent),
    font: pick("font", FONTS.map((f) => f.id), d.font),
    align: pick("align", ALIGNS, d.align),
    valign: pick("valign", VALIGNS, d.valign),
    fontSize: num("fontSize", d.fontSize, 24, 150),
    autoFit: flag("autoFit", d.autoFit),
    bold: flag("bold", d.bold),
    italic: flag("italic", d.italic),
    upper: flag("upper", d.upper),
    shadow: flag("shadow", d.shadow),
    lineHeight: num("lineHeight", d.lineHeight, 1, 2),
    padding: num("padding", d.padding, 30, 160),
    quoteMark: flag("quoteMark", d.quoteMark),
    pageNum: flag("pageNum", d.pageNum),
    swipeHint: flag("swipeHint", d.swipeHint),
    handle: str("handle", d.handle).slice(0, 40),
  };
}

export function splitIntoSlides(raw: string): string[] {
  const lines = raw.replace(/\r/g, "").split("\n");
  const marker = /^\s*-{3,}\s*$/;
  const hasMarker = lines.some((l) => marker.test(l));
  const out: string[] = [];
  let cur: string[] = [];
  const flushCur = () => {
    const t = cur.join("\n").trim();
    if (t !== "") out.push(t);
    cur = [];
  };
  for (const l of lines) {
    if (hasMarker) {
      if (marker.test(l)) flushCur();
      else cur.push(l);
    } else {
      if (l.trim() === "") flushCur();
      else cur.push(l);
    }
  }
  flushCur();
  return out;
}

function parsePieces(para: string): Piece[] {
  const out: Piece[] = [];
  let on = false;
  let cur = "";
  const flushWord = () => {
    if (cur !== "") {
      out.push({ t: cur, a: on });
      cur = "";
    }
  };
  for (const ch of Array.from(para)) {
    if (ch === "*") {
      flushWord();
      on = !on;
      continue;
    }
    if (/\s/.test(ch)) {
      flushWord();
      continue;
    }
    cur += ch;
  }
  flushWord();
  return out;
}

function wrapPieces(ctx: CanvasRenderingContext2D, pieces: Piece[], maxWidth: number): Piece[][] {
  const lines: Piece[][] = [];
  let line: Piece[] = [];
  let width = 0;
  const space = ctx.measureText(" ").width;
  for (const p of pieces) {
    const w = ctx.measureText(p.t).width;
    const add = line.length === 0 ? w : space + w;
    if (width + add <= maxWidth) {
      line.push(p);
      width += add;
      continue;
    }
    if (line.length > 0) {
      lines.push(line);
      line = [];
      width = 0;
    }
    if (w <= maxWidth) {
      line.push(p);
      width = w;
      continue;
    }
    let chunk = "";
    for (const ch of Array.from(p.t)) {
      if (ctx.measureText(chunk + ch).width <= maxWidth) {
        chunk += ch;
        continue;
      }
      if (chunk !== "") lines.push([{ t: chunk, a: p.a }]);
      chunk = ch;
    }
    if (chunk !== "") {
      line = [{ t: chunk, a: p.a }];
      width = ctx.measureText(chunk).width;
    }
  }
  if (line.length > 0) lines.push(line);
  return lines;
}

function buildLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): Piece[][] {
  const lines: Piece[][] = [];
  for (const para of text.split("\n")) {
    const pieces = parsePieces(para);
    if (pieces.length === 0) {
      lines.push([]);
      continue;
    }
    for (const l of wrapPieces(ctx, pieces, maxWidth)) lines.push(l);
  }
  return lines;
}

function layoutText(ctx: CanvasRenderingContext2D, text: string, st: PostStyle, scale: number, boxW: number, boxH: number) {
  const linesAt = (size: number): Piece[][] => {
    ctx.font = fontString(st, size);
    return buildLines(ctx, text, boxW);
  };
  let size = st.fontSize * scale;
  if (st.autoFit) {
    let lo = 24 * scale;
    let hi = 150 * scale;
    for (let i = 0; i < 9; i++) {
      const mid = (lo + hi) / 2;
      const n = linesAt(mid).length;
      if (n * mid * st.lineHeight <= boxH) lo = mid;
      else hi = mid;
    }
    size = Math.floor(lo);
  }
  const lines = linesAt(size);
  const height = lines.length * size * st.lineHeight;
  return { size, lines, height, overflow: height > boxH + 1 };
}

export function drawSlide(
  canvas: HTMLCanvasElement,
  st: PostStyle,
  text: string,
  index: number,
  total: number,
  bg: ImageBitmap,
  hasBg: boolean,
): DrawResult {
  const dim = sizeById(st.sizeId);
  const w = dim.w;
  const h = dim.h;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return { fontSize: 0, overflow: false };
  const s = w / 1080;
  const pad = st.padding * s;

  if (st.bgMode === "photo" && hasBg) {
    const iw = bg.width;
    const ih = bg.height;
    const spanW = st.panorama ? w * Math.max(total, 1) : w;
    const k = Math.max(spanW / iw, h / ih);
    const dw = iw * k;
    const dh = ih * k;
    const dx = (spanW - dw) / 2 - (st.panorama ? index * w : 0);
    const dy = (h - dh) / 2;
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(bg, dx, dy, dw, dh);
    ctx.fillStyle = "rgba(0,0,0," + st.overlay / 100 + ")";
    ctx.fillRect(0, 0, w, h);
  } else if (st.bgMode === "solid") {
    ctx.fillStyle = st.c1;
    ctx.fillRect(0, 0, w, h);
  } else {
    const rad = (st.angle * Math.PI) / 180;
    const dx = Math.sin(rad);
    const dy = -Math.cos(rad);
    const len = Math.abs(w * Math.sin(rad)) + Math.abs(h * Math.cos(rad));
    const g = ctx.createLinearGradient(w / 2 - (dx * len) / 2, h / 2 - (dy * len) / 2, w / 2 + (dx * len) / 2, h / 2 + (dy * len) / 2);
    g.addColorStop(0, st.c1);
    g.addColorStop(1, st.c2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  const isLast = index >= total - 1;
  const hasHandle = st.handle.trim() !== "";
  const pageText = st.pageNum ? index + 1 + "/" + total : "";
  const swipeText = st.swipeHint && !isLast ? (st.pageNum ? "   " : "") + "Swipe \u2192" : "";
  const rightText = pageText + swipeText;
  const hasFooter = hasHandle ? true : rightText !== "";

  const boxX = pad;
  const boxW = w - 2 * pad;
  const top = pad + (st.quoteMark ? 110 * s : 0);
  const bottom = h - pad - (hasFooter ? 60 * s : 0);
  const boxH = Math.max(60, bottom - top);

  if (st.quoteMark) {
    ctx.save();
    ctx.font = "700 " + Math.round(260 * s) + "px Georgia, serif";
    ctx.fillStyle = st.accent;
    ctx.globalAlpha = 0.9;
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
    ctx.fillText("\u201C", pad, pad + 190 * s);
    ctx.restore();
  }

  const clean = (st.upper ? text.toUpperCase() : text).replace(/\s+$/, "");
  const lay = layoutText(ctx, clean, st, s, boxW, boxH);
  let y0 = top;
  if (st.valign === "middle") y0 = top + (boxH - lay.height) / 2;
  if (st.valign === "bottom") y0 = top + boxH - lay.height;
  if (y0 < top) y0 = top;

  ctx.save();
  ctx.font = fontString(st, lay.size);
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  if (st.shadow) {
    ctx.shadowColor = "rgba(0,0,0,0.55)";
    ctx.shadowBlur = 12 * s;
    ctx.shadowOffsetY = 3 * s;
  }
  const space = ctx.measureText(" ").width;
  for (let i = 0; i < lay.lines.length; i++) {
    const line = lay.lines[i] ?? [];
    if (line.length === 0) continue;
    const cy = y0 + (i + 0.5) * lay.size * st.lineHeight;
    const widths = line.map((p) => ctx.measureText(p.t).width);
    let lw = space * (line.length - 1);
    for (const x of widths) lw += x;
    let left = boxX;
    if (st.align === "center") left = boxX + (boxW - lw) / 2;
    if (st.align === "right") left = boxX + boxW - lw;
    const rtl = RTL_RE.test(line.map((p) => p.t).join(" "));
    let x = rtl ? left + lw : left;
    for (let k = 0; k < line.length; k++) {
      const p = line[k];
      if (!p) continue;
      const pw = widths[k] ?? 0;
      ctx.fillStyle = p.a ? st.accent : st.textColor;
      if (rtl) {
        x -= pw;
        ctx.fillText(p.t, x, cy);
        x -= space;
      } else {
        ctx.fillText(p.t, x, cy);
        x += pw + space;
      }
    }
  }
  ctx.restore();

  if (hasFooter) {
    ctx.save();
    ctx.font = "600 " + Math.round(30 * s) + "px " + fontStack(st.font);
    ctx.fillStyle = st.textColor;
    ctx.globalAlpha = 0.78;
    ctx.textBaseline = "middle";
    const fy = h - pad * 0.55 - 12 * s;
    if (hasHandle) {
      ctx.textAlign = "left";
      ctx.fillText(st.handle.trim(), pad, fy);
    }
    if (rightText !== "") {
      ctx.textAlign = "right";
      ctx.fillText(rightText, w - pad, fy);
    }
    ctx.restore();
  }

  return { fontSize: Math.round(lay.size / s), overflow: lay.overflow };
}

export function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error("export failed"));
      },
      type,
      quality,
    );
  });
}

const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    t.push(c >>> 0);
  }
  return t;
})();

export function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    const idx = (c ^ (data[i] ?? 0)) & 255;
    c = (CRC_TABLE[idx] ?? 0) ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

export function buildZip(entries: ZipEntry[]): Uint8Array {
  const enc = new TextEncoder();
  const now = new Date();
  const dosTime = now.getHours() * 2048 + now.getMinutes() * 32 + Math.floor(now.getSeconds() / 2);
  const dosDate = (now.getFullYear() - 1980) * 512 + (now.getMonth() + 1) * 32 + now.getDate();
  const locals: Uint8Array[] = [];
  const centrals: Uint8Array[] = [];
  let offset = 0;
  for (const e of entries) {
    const nameBytes = enc.encode(e.name);
    const crc = crc32(e.data);
    const size = e.data.length;

    const local = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, dosTime, true);
    lv.setUint16(12, dosDate, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    local.set(nameBytes, 30);

    const central = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, dosTime, true);
    cv.setUint16(14, dosDate, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    central.set(nameBytes, 46);

    locals.push(local, e.data);
    centrals.push(central);
    offset += local.length + size;
  }
  let centralSize = 0;
  for (const c of centrals) centralSize += c.length;
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const out = new Uint8Array(offset + centralSize + 22);
  let pos = 0;
  for (const part of locals) {
    out.set(part, pos);
    pos += part.length;
  }
  for (const part of centrals) {
    out.set(part, pos);
    pos += part.length;
  }
  out.set(end, pos);
  return out;
}
