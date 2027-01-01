export const MAX_INPUT_BYTES = 52428800;
export const MAX_SOURCE_SIDE = 4096;
export const MAX_SOURCE_PIXELS = 120000000;
export const MAX_OUT_PIXELS = 16000000;
export const PREVIEW_SIDE = 720;
export const SHEET_DPI = 300;
export const SHEET_PREVIEW_DPI = 60;
export const MARGIN_MM = 4;
export const MM_PER_INCH = 25.4;
export const ZOOM_MIN = 0.3;
export const ZOOM_MAX = 5;

export const PRESETS = [
  { id: "us", label: "US passport / visa 2 × 2 in", w: 50.8, h: 50.8, unit: "mm" },
  { id: "eu", label: "35 × 45 mm (UK, EU, Australia)", w: 35, h: 45, unit: "mm" },
  { id: "ca", label: "Canada 50 × 70 mm (passport needs a photo studio)", w: 50, h: 70, unit: "mm" },
  { id: "cn", label: "China visa 33 × 48 mm", w: 33, h: 48, unit: "mm" },
  { id: "sq", label: "Online form 600 × 600 px", w: 600, h: 600, unit: "px" },
  { id: "small", label: "Small ID 25 × 35 mm", w: 25, h: 35, unit: "mm" },
  { id: "stamp", label: "Stamp size 20 × 25 mm", w: 20, h: 25, unit: "mm" },
] as const;

export const DPIS = [200, 300, 600] as const;

export const PAPERS = [
  { id: "4x6", label: "4 × 6 in", wMm: 101.6, hMm: 152.4 },
  { id: "5x7", label: "5 × 7 in", wMm: 127, hMm: 177.8 },
  { id: "a4", label: "A4", wMm: 210, hMm: 297 },
  { id: "letter", label: "US Letter", wMm: 215.9, hMm: 279.4 },
] as const;

export const BG_CHOICES = [
  { id: "white", label: "White", hex: "#ffffff" },
  { id: "grey", label: "Light grey", hex: "#e6e6e6" },
  { id: "blue", label: "Light blue", hex: "#b9d3ee" },
  { id: "red", label: "Red", hex: "#c8102e" },
] as const;

export const TARGETS = [
  { kb: 0, label: "Best quality" },
  { kb: 50, label: "Under 50 KB" },
  { kb: 100, label: "Under 100 KB" },
  { kb: 200, label: "Under 200 KB" },
  { kb: 500, label: "Under 500 KB" },
] as const;

export const COPY_CHOICES = [0, 1, 2, 4, 6, 8] as const;
export const GAPS = [1, 2, 4] as const;

export interface Edit {
  zoom: number;
  offX: number;
  offY: number;
  quarter: number;
  tilt: number;
  flip: boolean;
  bright: number;
  contrast: number;
  sat: number;
  bgMode: string;
  bgColor: string;
  tol: number;
}

export const DEFAULT_EDIT: Edit = {
  zoom: 1,
  offX: 0,
  offY: 0,
  quarter: 0,
  tilt: 0,
  flip: false,
  bright: 0,
  contrast: 0,
  sat: 0,
  bgMode: "keep",
  bgColor: "#ffffff",
  tol: 40,
};

export interface SizeInfo {
  pxW: number;
  pxH: number;
  mmW: number;
  mmH: number;
  dpi: number;
  capped: boolean;
}

export interface Decoded {
  canvas: HTMLCanvasElement;
  origW: number;
  origH: number;
  ref: number[];
}

export interface SheetLayout {
  pageW: number;
  pageH: number;
  cols: number;
  rows: number;
  rotate: boolean;
  total: number;
}

export interface SheetOptions {
  photo: HTMLCanvasElement;
  layout: SheetLayout;
  count: number;
  wMm: number;
  hMm: number;
  gap: number;
  cuts: boolean;
  dpi: number;
}

export interface EncodeResult {
  blob: Blob;
  quality: number;
  w: number;
  h: number;
  scaled: boolean;
  underTarget: boolean;
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

export function clampDim(v: number, unit: string): number {
  const safe = Number.isFinite(v) ? v : 35;
  return unit === "px" ? clamp(safe, 100, 4000) : clamp(safe, 10, 200);
}

export function formatBytes(bytes: number): string {
  if (!(bytes > 0)) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let i = 0;
  while (value >= 1024 && i < units.length - 1) {
    value /= 1024;
    i += 1;
  }
  const digits = i === 0 ? 0 : value >= 100 ? 0 : value >= 10 ? 1 : 2;
  return value.toFixed(digits) + " " + (units[i] ?? "B");
}

export function ensureFileName(name: string, ext: string, fallback: string): string {
  const cleaned = name.replace(/[\\\/:*?"<>|]/g, "-").trim();
  const base = cleaned.length > 0 ? cleaned : fallback;
  return base.toLowerCase().endsWith("." + ext) ? base : base + "." + ext;
}

export function hexToRgb(hex: string): number[] {
  const h = hex.startsWith("#") ? hex.slice(1) : hex;
  if (h.length !== 6) return [255, 255, 255];
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  if (Number.isNaN(r + g + b)) return [255, 255, 255];
  return [r, g, b];
}

export function sizeOf(w: number, h: number, unit: string, dpi: number): SizeInfo {
  const d = unit === "px" ? 300 : dpi;
  const mmW = unit === "px" ? (w / d) * MM_PER_INCH : w;
  const mmH = unit === "px" ? (h / d) * MM_PER_INCH : h;
  let pxW = unit === "px" ? w : Math.round((w / MM_PER_INCH) * d);
  let pxH = unit === "px" ? h : Math.round((h / MM_PER_INCH) * d);
  pxW = Math.max(50, Math.round(pxW));
  pxH = Math.max(50, Math.round(pxH));
  let capped = false;
  if (pxW * pxH > MAX_OUT_PIXELS) {
    const k = Math.sqrt(MAX_OUT_PIXELS / (pxW * pxH));
    pxW = Math.floor(pxW * k);
    pxH = Math.floor(pxH * k);
    capped = true;
  }
  return { pxW, pxH, mmW, mmH, dpi: (pxW / mmW) * MM_PER_INCH, capped };
}

export function previewDims(w: number, h: number) {
  const k = Math.min(1, PREVIEW_SIDE / Math.max(w, h));
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
}

export function coverScale(sw: number, sh: number, quarter: number, ow: number, oh: number): number {
  const odd = quarter % 2 !== 0;
  const w = odd ? sh : sw;
  const h = odd ? sw : sh;
  return Math.max(ow / w, oh / h);
}

export function fitZoom(sw: number, sh: number, quarter: number, ow: number, oh: number): number {
  const odd = quarter % 2 !== 0;
  const w = odd ? sh : sw;
  const h = odd ? sw : sh;
  const contain = Math.min(ow / w, oh / h);
  const cover = Math.max(ow / w, oh / h);
  return contain / cover;
}

function adjustPixels(d: Uint8ClampedArray, bright: number, contrast: number, sat: number) {
  if (bright === 0 && contrast === 0 && sat === 0) return;
  const add = bright * 2.55;
  const c2 = contrast * 2.55;
  const f = (259 * (c2 + 255)) / (255 * (259 - c2));
  const k = 1 + sat / 100;
  for (let i = 0; i < d.length; i += 4) {
    if ((d[i + 3] ?? 0) === 0) continue;
    let r = (((d[i] ?? 0) + add - 128) * f) + 128;
    let g = (((d[i + 1] ?? 0) + add - 128) * f) + 128;
    let b = (((d[i + 2] ?? 0) + add - 128) * f) + 128;
    const gray = 0.299 * r + 0.587 * g + 0.114 * b;
    r = gray + (r - gray) * k;
    g = gray + (g - gray) * k;
    b = gray + (b - gray) * k;
    d[i] = r;
    d[i + 1] = g;
    d[i + 2] = b;
  }
}

function buildMask(d: Uint8ClampedArray, w: number, h: number, ref: number[], tol: number): Uint8Array {
  const n = w * h;
  const mask = new Uint8Array(n);
  const stack = new Int32Array(n);
  let sp = 0;
  const lim = tol * 2.2;
  const lim2 = lim * lim;
  const rr = ref[0] ?? 255;
  const gg = ref[1] ?? 255;
  const bb = ref[2] ?? 255;
  function push(p: number) {
    if ((mask[p] ?? 1) !== 0) return;
    const i = p * 4;
    const a = d[i + 3] ?? 0;
    if (a >= 40) {
      const dr = (d[i] ?? 0) - rr;
      const dg = (d[i + 1] ?? 0) - gg;
      const db = (d[i + 2] ?? 0) - bb;
      if (dr * dr + dg * dg + db * db > lim2) return;
    }
    mask[p] = 255;
    stack[sp] = p;
    sp += 1;
  }
  for (let x = 0; x < w; x += 1) {
    push(x);
    push((h - 1) * w + x);
  }
  for (let y = 0; y < h; y += 1) {
    push(y * w);
    push(y * w + w - 1);
  }
  while (sp > 0) {
    sp -= 1;
    const p = stack[sp] ?? 0;
    const x = p % w;
    const y = (p - x) / w;
    if (x > 0) push(p - 1);
    if (x < w - 1) push(p + 1);
    if (y > 0) push(p - w);
    if (y < h - 1) push(p + w);
  }
  const tmp = new Uint8Array(n);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const p = y * w + x;
      const c = mask[p] ?? 0;
      const l = x > 0 ? (mask[p - 1] ?? 0) : c;
      const r = x < w - 1 ? (mask[p + 1] ?? 0) : c;
      tmp[p] = Math.round((l + c + r) / 3);
    }
  }
  const out = new Uint8Array(n);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const p = y * w + x;
      const c = tmp[p] ?? 0;
      const u = y > 0 ? (tmp[p - w] ?? 0) : c;
      const dn = y < h - 1 ? (tmp[p + w] ?? 0) : c;
      out[p] = Math.round((u + c + dn) / 3);
    }
  }
  return out;
}

export function renderPhoto(
  src: HTMLCanvasElement,
  e: Edit,
  ow: number,
  oh: number,
  ref: number[],
  target?: HTMLCanvasElement
): HTMLCanvasElement {
  const out = target ?? document.createElement("canvas");
  out.width = ow;
  out.height = oh;
  const ctx = out.getContext("2d", { willReadFrequently: true });
  if (!ctx) return out;
  ctx.clearRect(0, 0, ow, oh);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.save();
  ctx.translate(ow / 2 + e.offX * ow, oh / 2 + e.offY * oh);
  ctx.rotate(((e.quarter * 90 + e.tilt) * Math.PI) / 180);
  ctx.scale(e.flip ? -1 : 1, 1);
  const s = coverScale(src.width, src.height, e.quarter, ow, oh) * e.zoom;
  ctx.scale(s, s);
  ctx.drawImage(src, -src.width / 2, -src.height / 2);
  ctx.restore();
  const img = ctx.getImageData(0, 0, ow, oh);
  const d = img.data;
  adjustPixels(d, e.bright, e.contrast, e.sat);
  const replace = e.bgMode === "replace";
  const base = replace ? hexToRgb(e.bgColor) : [255, 255, 255];
  const br = base[0] ?? 255;
  const bg = base[1] ?? 255;
  const bb = base[2] ?? 255;
  const m = replace ? buildMask(d, ow, oh, ref, e.tol) : new Uint8Array(0);
  const n = ow * oh;
  for (let p = 0; p < n; p += 1) {
    const i = p * 4;
    const a = (d[i + 3] ?? 0) / 255;
    let r = (d[i] ?? 0) * a + br * (1 - a);
    let g = (d[i + 1] ?? 0) * a + bg * (1 - a);
    let b = (d[i + 2] ?? 0) * a + bb * (1 - a);
    if (replace) {
      const mk = (m[p] ?? 0) / 255;
      r = br * mk + r * (1 - mk);
      g = bg * mk + g * (1 - mk);
      b = bb * mk + b * (1 - mk);
    }
    d[i] = r;
    d[i + 1] = g;
    d[i + 2] = b;
    d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return out;
}

function sampleBackground(src: HTMLCanvasElement): number[] {
  const tw = 120;
  const th = Math.max(8, Math.round((tw * src.height) / src.width));
  const c = document.createElement("canvas");
  c.width = tw;
  c.height = th;
  const g = c.getContext("2d", { willReadFrequently: true });
  if (!g) return [255, 255, 255];
  g.drawImage(src, 0, 0, tw, th);
  const d = g.getImageData(0, 0, tw, th).data;
  const band = Math.max(2, Math.round(Math.min(tw, th) * 0.08));
  const counts = new Int32Array(4096);
  const sr = new Int32Array(4096);
  const sg = new Int32Array(4096);
  const sb = new Int32Array(4096);
  for (let y = 0; y < th; y += 1) {
    for (let x = 0; x < tw; x += 1) {
      if (Math.min(x, tw - 1 - x, y, th - 1 - y) >= band) continue;
      const i = (y * tw + x) * 4;
      const r = d[i] ?? 0;
      const gg = d[i + 1] ?? 0;
      const b = d[i + 2] ?? 0;
      const key = ((r >> 4) << 8) + ((gg >> 4) << 4) + (b >> 4);
      counts[key] = (counts[key] ?? 0) + 1;
      sr[key] = (sr[key] ?? 0) + r;
      sg[key] = (sg[key] ?? 0) + gg;
      sb[key] = (sb[key] ?? 0) + b;
    }
  }
  let bestKey = 0;
  let bestCount = 0;
  for (let k = 0; k < 4096; k += 1) {
    const cnt = counts[k] ?? 0;
    if (cnt > bestCount) {
      bestCount = cnt;
      bestKey = k;
    }
  }
  if (bestCount === 0) return [255, 255, 255];
  return [
    Math.round((sr[bestKey] ?? 0) / bestCount),
    Math.round((sg[bestKey] ?? 0) / bestCount),
    Math.round((sb[bestKey] ?? 0) / bestCount),
  ];
}

async function openBitmap(blob: Blob): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(blob, { imageOrientation: "from-image" });
  } catch {
    return await createImageBitmap(blob);
  }
}

export async function decodePhoto(buf: ArrayBuffer, type: string): Promise<Decoded> {
  const blob = new Blob([buf], { type: type.length > 0 ? type : "image/jpeg" });
  const bmp = await openBitmap(blob);
  const origW = bmp.width;
  const origH = bmp.height;
  if (origW * origH > MAX_SOURCE_PIXELS) {
    bmp.close();
    throw new Error("too-large");
  }
  const k = Math.min(1, MAX_SOURCE_SIDE / Math.max(origW, origH));
  const w = Math.max(1, Math.round(origW * k));
  const h = Math.max(1, Math.round(origH * k));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bmp.close();
    throw new Error("no-canvas");
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  return { canvas, origW, origH, ref: sampleBackground(canvas) };
}

export function bestLayout(
  paperW: number,
  paperH: number,
  pw: number,
  ph: number,
  gap: number,
  margin: number
): SheetLayout {
  let best: SheetLayout = { pageW: paperW, pageH: paperH, cols: 0, rows: 0, rotate: false, total: 0 };
  const flags = [false, true];
  for (const landscape of flags) {
    for (const rotate of flags) {
      const pageW = landscape ? paperH : paperW;
      const pageH = landscape ? paperW : paperH;
      const cw = rotate ? ph : pw;
      const ch = rotate ? pw : ph;
      const cols = Math.floor((pageW - 2 * margin + gap) / (cw + gap) + 0.000001);
      const rows = Math.floor((pageH - 2 * margin + gap) / (ch + gap) + 0.000001);
      const total = Math.max(0, cols) * Math.max(0, rows);
      if (total > best.total) {
        best = { pageW, pageH, cols, rows, rotate, total };
      }
    }
  }
  return best;
}

export function sheetPlan(paperId: string, wMm: number, hMm: number, gap: number, copies: number) {
  const paper = PAPERS.find((p) => p.id === paperId) ?? PAPERS[0];
  const layout = bestLayout(paper.wMm, paper.hMm, wMm, hMm, gap, MARGIN_MM);
  const count = copies > 0 ? Math.min(copies, layout.total) : layout.total;
  return { layout, count, paper };
}

export function renderSheet(o: SheetOptions, target?: HTMLCanvasElement): HTMLCanvasElement {
  const k = o.dpi / MM_PER_INCH;
  const out = target ?? document.createElement("canvas");
  const L = o.layout;
  out.width = Math.max(1, Math.round(L.pageW * k));
  out.height = Math.max(1, Math.round(L.pageH * k));
  const ctx = out.getContext("2d");
  if (!ctx) return out;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, out.width, out.height);
  if (o.count <= 0) return out;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  const cw = L.rotate ? o.hMm : o.wMm;
  const ch = L.rotate ? o.wMm : o.hMm;
  const usedCols = Math.min(L.cols, o.count);
  const usedRows = Math.ceil(o.count / L.cols);
  const blockW = usedCols * cw + (usedCols - 1) * o.gap;
  const blockH = usedRows * ch + (usedRows - 1) * o.gap;
  const startX = (L.pageW - blockW) / 2;
  const startY = (L.pageH - blockH) / 2;
  for (let i = 0; i < o.count; i += 1) {
    const col = i % L.cols;
    const row = Math.floor(i / L.cols);
    const x = (startX + col * (cw + o.gap)) * k;
    const y = (startY + row * (ch + o.gap)) * k;
    const w = cw * k;
    const h = ch * k;
    if (L.rotate) {
      ctx.save();
      ctx.translate(x + w / 2, y + h / 2);
      ctx.rotate(Math.PI / 2);
      ctx.drawImage(o.photo, -h / 2, -w / 2, h, w);
      ctx.restore();
    } else {
      ctx.drawImage(o.photo, x, y, w, h);
    }
    if (o.cuts) {
      ctx.strokeStyle = "#b5b5b5";
      ctx.lineWidth = 1;
      ctx.strokeRect(Math.round(x) - 0.5, Math.round(y) - 0.5, Math.round(w) + 1, Math.round(h) + 1);
    }
  }
  return out;
}

export function toBlobAsync(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error("encode-failed"));
      },
      type,
      quality
    );
  });
}

export function patchJpegDpi(b: Uint8Array, dpi: number): boolean {
  if (b.length < 20) return false;
  if (b[0] !== 0xff) return false;
  if (b[1] !== 0xd8) return false;
  if (b[2] !== 0xff) return false;
  if (b[3] !== 0xe0) return false;
  if (b[6] !== 0x4a) return false;
  if (b[7] !== 0x46) return false;
  if (b[8] !== 0x49) return false;
  if (b[9] !== 0x46) return false;
  const v = Math.max(1, Math.min(65535, Math.round(dpi)));
  b[13] = 1;
  b[14] = (v >> 8) & 255;
  b[15] = v & 255;
  b[16] = (v >> 8) & 255;
  b[17] = v & 255;
  return true;
}

export async function withJpegDpi(blob: Blob, dpi: number): Promise<Blob> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const changed = patchJpegDpi(bytes, dpi);
  if (!changed) return blob;
  return new Blob([bytes as BlobPart], { type: "image/jpeg" });
}

function shrink(c: HTMLCanvasElement, f: number): HTMLCanvasElement {
  const out = document.createElement("canvas");
  out.width = Math.max(1, Math.floor(c.width * f));
  out.height = Math.max(1, Math.floor(c.height * f));
  const g = out.getContext("2d");
  if (g) {
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = "high";
    g.drawImage(c, 0, 0, out.width, out.height);
  }
  return out;
}

export async function encodeJpeg(
  canvas: HTMLCanvasElement,
  maxBytes: number,
  dpi: number,
  allowScale = true
): Promise<EncodeResult> {
  const baseW = canvas.width;
  let work = canvas;
  if (maxBytes <= 0) {
    const blob = await toBlobAsync(work, "image/jpeg", 0.95);
    return {
      blob: await withJpegDpi(blob, dpi),
      quality: 0.95,
      w: work.width,
      h: work.height,
      scaled: false,
      underTarget: true,
    };
  }
  // Exact pixel sizes cannot be scaled, so allow a lower quality instead
  const minQ = allowScale ? 0.3 : 0.1;
  const rounds = allowScale ? 10 : 1;
  let lastBlob: Blob = new Blob([]);
  for (let round = 0; round < rounds; round += 1) {
    const low = await toBlobAsync(work, "image/jpeg", minQ);
    lastBlob = low;
    if (low.size <= maxBytes) {
      let best = low;
      let bestQ = minQ;
      let lo = minQ;
      let hi = 0.95;
      for (let i = 0; i < 6; i += 1) {
        const mid = (lo + hi) / 2;
        const b = await toBlobAsync(work, "image/jpeg", mid);
        if (b.size <= maxBytes) {
          best = b;
          bestQ = mid;
          lo = mid;
        } else {
          hi = mid;
        }
      }
      return {
        blob: await withJpegDpi(best, (dpi * work.width) / baseW),
        quality: bestQ,
        w: work.width,
        h: work.height,
        scaled: work.width !== baseW,
        underTarget: true,
      };
    }
    // Do not shrink after the last attempt: w and h must match lastBlob
    if (round === rounds - 1 || work.width < 160) break;
    work = shrink(work, 0.85);
  }
  return {
    blob: await withJpegDpi(lastBlob, (dpi * work.width) / baseW),
    quality: minQ,
    w: work.width,
    h: work.height,
    scaled: work.width !== baseW,
    underTarget: false,
  };
}
