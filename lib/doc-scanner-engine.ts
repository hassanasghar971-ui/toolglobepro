/* Document scanner engine: pure maths and PDF writing, no DOM. */

export interface Pt {
  x: number;
  y: number;
}
export interface OutSize {
  w: number;
  h: number;
  scaled: boolean;
}
export interface PdfPageInput {
  jpeg: Uint8Array;
  wPx: number;
  hPx: number;
}
export interface Layout {
  pw: number;
  ph: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

export const MAX_PAGES = 10;
export const MAX_FILE_BYTES = 25000000;
export const MAX_SOURCE_PIXELS = 60000000;
export const WORK_SIDE = 2000;
export const MIN_SIDE_PX = 24;
export const SENS_MIN = 2;
export const SENS_MAX = 30;
export const SENS_DEFAULT = 10;

export const FILTER_KEYS = ["original", "boost", "grey", "bw"];
export const PAGE_KEYS = ["fit", "a4", "letter"];
export const QUALITY_KEYS = ["small", "normal", "sharp"];
export const CORNER_KEYS = ["tl", "tr", "br", "bl"];

export function clampNum(n: number, lo: number, hi: number): number {
  if (n < lo) return lo;
  if (n > hi) return hi;
  return n;
}

function clamp01(n: number): number {
  return clampNum(n, 0, 1);
}

export function qualitySide(key: string): number {
  if (key === "small") return 1000;
  if (key === "sharp") return 2000;
  return 1400;
}

export function qualityJpeg(key: string): number {
  if (key === "small") return 0.7;
  if (key === "sharp") return 0.92;
  return 0.82;
}

export function defaultCorners(): Pt[] {
  return [
    { x: 0.06, y: 0.06 },
    { x: 0.94, y: 0.06 },
    { x: 0.94, y: 0.94 },
    { x: 0.06, y: 0.94 },
  ];
}

export function fullCorners(): Pt[] {
  return [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: 1 },
    { x: 0, y: 1 },
  ];
}

export function moveCorner(c: Pt[], i: number, x: number, y: number): Pt[] {
  return c.map((p, k) => (k === i ? { x: clamp01(x), y: clamp01(y) } : { x: p.x, y: p.y }));
}

export function nudgeCorner(c: Pt[], i: number, dx: number, dy: number): Pt[] {
  const p = c[i] ?? { x: 0, y: 0 };
  return moveCorner(c, i, p.x + dx, p.y + dy);
}

/* Rotating the picture 90 degrees clockwise: (x, y) becomes (1 - y, x). */
export function rotateCornersCw(c: Pt[]): Pt[] {
  const m = c.map((p) => ({ x: 1 - p.y, y: p.x }));
  const a = m[0] ?? { x: 0, y: 0 };
  const b = m[1] ?? a;
  const d = m[2] ?? a;
  const e = m[3] ?? a;
  return [e, a, b, d];
}

/* Counter-clockwise: (x, y) becomes (y, 1 - x). */
export function rotateCornersCcw(c: Pt[]): Pt[] {
  const m = c.map((p) => ({ x: p.y, y: 1 - p.x }));
  const a = m[0] ?? { x: 0, y: 0 };
  const b = m[1] ?? a;
  const d = m[2] ?? a;
  const e = m[3] ?? a;
  return [b, d, e, a];
}

function toPixels(c: Pt[], w: number, h: number): Pt[] {
  return c.map((p) => ({ x: p.x * w, y: p.y * h }));
}

function dist(a: Pt, b: Pt): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

/* Returns "" when fine, else "count", "short" or "shape". */
export function cornersProblem(c: Pt[], w: number, h: number): string {
  if (c.length !== 4) return "count";
  const px = toPixels(c, w, h);
  for (let i = 0; i < 4; i++) {
    const a = px[i] ?? { x: 0, y: 0 };
    const b = px[(i + 1) % 4] ?? a;
    if (dist(a, b) < MIN_SIDE_PX) return "short";
  }
  let pos = 0;
  let neg = 0;
  for (let i = 0; i < 4; i++) {
    const a = px[i] ?? { x: 0, y: 0 };
    const b = px[(i + 1) % 4] ?? a;
    const d = px[(i + 2) % 4] ?? b;
    const cross = (b.x - a.x) * (d.y - b.y) - (b.y - a.y) * (d.x - b.x);
    if (cross > 0) pos++;
    else if (cross < 0) neg++;
  }
  if (pos === 4 || neg === 4) return "";
  return "shape";
}

export function workSize(w: number, h: number): { w: number; h: number } {
  const big = Math.max(w, h);
  const s = big > WORK_SIDE ? WORK_SIDE / big : 1;
  return { w: Math.max(1, Math.round(w * s)), h: Math.max(1, Math.round(h * s)) };
}

/* Size of the straightened page. Never enlarged beyond what the photo holds. */
export function outputSize(c: Pt[], w: number, h: number, longSide: number): OutSize {
  const px = toPixels(c, w, h);
  const p0 = px[0] ?? { x: 0, y: 0 };
  const p1 = px[1] ?? p0;
  const p2 = px[2] ?? p0;
  const p3 = px[3] ?? p0;
  const ow = (dist(p0, p1) + dist(p3, p2)) / 2;
  const oh = (dist(p0, p3) + dist(p1, p2)) / 2;
  const big = Math.max(ow, oh, 1);
  const s = big > longSide ? longSide / big : 1;
  return {
    w: Math.max(1, Math.round(ow * s)),
    h: Math.max(1, Math.round(oh * s)),
    scaled: s < 1,
  };
}

/* Unit square (0,0)(1,0)(1,1)(0,1) onto the four points. Returns 8 numbers or []. */
export function quadToCoefficients(q: Pt[]): number[] {
  const p0 = q[0];
  const p1 = q[1];
  const p2 = q[2];
  const p3 = q[3];
  if (!p0 || !p1 || !p2 || !p3) return [];
  const sx = p0.x - p1.x + p2.x - p3.x;
  const sy = p0.y - p1.y + p2.y - p3.y;
  const dx1 = p1.x - p2.x;
  const dx2 = p3.x - p2.x;
  const dy1 = p1.y - p2.y;
  const dy2 = p3.y - p2.y;
  const den = dx1 * dy2 - dx2 * dy1;
  let g = 0;
  let hh = 0;
  if (Math.abs(sx) > 1e-9 || Math.abs(sy) > 1e-9) {
    if (Math.abs(den) < 1e-9) return [];
    g = (sx * dy2 - dx2 * sy) / den;
    hh = (dx1 * sy - sx * dy1) / den;
  }
  const a = p1.x - p0.x + g * p1.x;
  const b = p3.x - p0.x + hh * p3.x;
  const d = p1.y - p0.y + g * p1.y;
  const e = p3.y - p0.y + hh * p3.y;
  return [a, b, p0.x, d, e, p0.y, g, hh];
}

export function mapPoint(coef: number[], u: number, v: number): Pt {
  const a = coef[0] ?? 0;
  const b = coef[1] ?? 0;
  const c = coef[2] ?? 0;
  const d = coef[3] ?? 0;
  const e = coef[4] ?? 0;
  const f = coef[5] ?? 0;
  const g = coef[6] ?? 0;
  const h = coef[7] ?? 0;
  const den = g * u + h * v + 1;
  if (Math.abs(den) < 1e-9) return { x: 0, y: 0 };
  return { x: (a * u + b * v + c) / den, y: (d * u + e * v + f) / den };
}

function at(d: Uint8ClampedArray, i: number): number {
  return d[i] ?? 0;
}

function atU(d: Uint32Array, i: number): number {
  return d[i] ?? 0;
}

function luma(d: Uint8ClampedArray, i: number): number {
  return (at(d, i) * 77 + at(d, i + 1) * 150 + at(d, i + 2) * 29) >> 8;
}

/* Straighten rows rowStart to rowEnd of the output (bilinear sampling). */
export function warpBand(
  src: Uint8ClampedArray,
  sw: number,
  sh: number,
  coef: number[],
  out: Uint8ClampedArray,
  ow: number,
  oh: number,
  rowStart: number,
  rowEnd: number,
): void {
  const a = coef[0] ?? 0;
  const b = coef[1] ?? 0;
  const c = coef[2] ?? 0;
  const d = coef[3] ?? 0;
  const e = coef[4] ?? 0;
  const f = coef[5] ?? 0;
  const g = coef[6] ?? 0;
  const hh = coef[7] ?? 0;
  const maxX = sw - 1;
  const maxY = sh - 1;
  for (let y = rowStart; y < rowEnd; y++) {
    const v = (y + 0.5) / oh;
    for (let x = 0; x < ow; x++) {
      const u = (x + 0.5) / ow;
      const den = g * u + hh * v + 1;
      let fx = (a * u + b * v + c) / den - 0.5;
      let fy = (d * u + e * v + f) / den - 0.5;
      if (fx < 0) fx = 0;
      else if (fx > maxX) fx = maxX;
      if (fy < 0) fy = 0;
      else if (fy > maxY) fy = maxY;
      const x0 = Math.floor(fx);
      const y0 = Math.floor(fy);
      const x1 = x0 < maxX ? x0 + 1 : x0;
      const y1 = y0 < maxY ? y0 + 1 : y0;
      const tx = fx - x0;
      const ty = fy - y0;
      const i00 = (y0 * sw + x0) * 4;
      const i10 = (y0 * sw + x1) * 4;
      const i01 = (y1 * sw + x0) * 4;
      const i11 = (y1 * sw + x1) * 4;
      const o = (y * ow + x) * 4;
      for (let k = 0; k < 3; k++) {
        const top = at(src, i00 + k) * (1 - tx) + at(src, i10 + k) * tx;
        const bot = at(src, i01 + k) * (1 - tx) + at(src, i11 + k) * tx;
        out[o + k] = top * (1 - ty) + bot * ty;
      }
      out[o + 3] = 255;
    }
  }
}

/* Black point (about 1 percent) and white point (about 90 percent) of brightness. */
export function levelsRange(data: Uint8ClampedArray, w: number, h: number): number[] {
  const n = w * h;
  const step = Math.max(1, Math.floor(n / 400000));
  const hist = new Array<number>(256).fill(0);
  let count = 0;
  for (let p = 0; p < n; p += step) {
    const l = luma(data, p * 4);
    hist[l] = (hist[l] ?? 0) + 1;
    count++;
  }
  let lo = 0;
  let hi = 255;
  let acc = 0;
  let gotLo = false;
  for (let v = 0; v < 256; v++) {
    acc += hist[v] ?? 0;
    if (!gotLo && acc >= count * 0.01) {
      lo = v;
      gotLo = true;
    }
    if (acc >= count * 0.9) {
      hi = v;
      break;
    }
  }
  if (hi < lo + 40) hi = Math.min(255, lo + 40);
  if (hi - lo < 40) lo = Math.max(0, hi - 40);
  return [lo, hi];
}

export function applyLevelsBand(
  data: Uint8ClampedArray,
  w: number,
  lo: number,
  hi: number,
  grey: boolean,
  rowStart: number,
  rowEnd: number,
): void {
  const scale = 255 / Math.max(1, hi - lo);
  for (let y = rowStart; y < rowEnd; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (grey) {
        const v = (luma(data, i) - lo) * scale;
        data[i] = v;
        data[i + 1] = v;
        data[i + 2] = v;
      } else {
        data[i] = (at(data, i) - lo) * scale;
        data[i + 1] = (at(data, i + 1) - lo) * scale;
        data[i + 2] = (at(data, i + 2) - lo) * scale;
      }
    }
  }
}

export function windowHalf(w: number, h: number): number {
  return Math.max(7, Math.round(Math.min(w, h) / 24));
}

/* Sum table of brightness, so local averages are cheap. */
export function integralOf(data: Uint8ClampedArray, w: number, h: number): Uint32Array {
  const iw = w + 1;
  const ig = new Uint32Array(iw * (h + 1));
  for (let y = 0; y < h; y++) {
    let rowSum = 0;
    for (let x = 0; x < w; x++) {
      rowSum += luma(data, (y * w + x) * 4);
      ig[(y + 1) * iw + x + 1] = atU(ig, y * iw + x + 1) + rowSum;
    }
  }
  return ig;
}

/* Pixel turns black when it is darker than its local average by sens percent. */
export function thresholdBand(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  ig: Uint32Array,
  half: number,
  sens: number,
  rowStart: number,
  rowEnd: number,
): void {
  const iw = w + 1;
  const factor = 1 - sens / 100;
  for (let y = rowStart; y < rowEnd; y++) {
    const y0 = Math.max(0, y - half);
    const y1 = Math.min(h - 1, y + half);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - half);
      const x1 = Math.min(w - 1, x + half);
      const area = (x1 - x0 + 1) * (y1 - y0 + 1);
      const sum =
        atU(ig, (y1 + 1) * iw + x1 + 1) -
        atU(ig, y0 * iw + x1 + 1) -
        atU(ig, (y1 + 1) * iw + x0) +
        atU(ig, y0 * iw + x0);
      const mean = sum / area;
      const i = (y * w + x) * 4;
      const v = luma(data, i) < mean * factor ? 0 : 255;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
    }
  }
}

export function pageLayout(key: string, wPx: number, hPx: number): Layout {
  if (key === "fit") {
    const pw = Math.round(wPx * 0.48 * 100) / 100;
    const ph = Math.round(hPx * 0.48 * 100) / 100;
    return { pw, ph, x: 0, y: 0, w: pw, h: ph };
  }
  let pw = key === "letter" ? 612 : 595.28;
  let ph = key === "letter" ? 792 : 841.89;
  if (wPx > hPx) {
    const t = pw;
    pw = ph;
    ph = t;
  }
  const m = 18;
  const s = Math.min((pw - 2 * m) / wPx, (ph - 2 * m) / hPx);
  const w = wPx * s;
  const h = hPx * s;
  return { pw, ph, x: (pw - w) / 2, y: (ph - h) / 2, w, h };
}

function fmt(n: number): string {
  return n.toFixed(2);
}

function pad10(n: number): string {
  const s = String(n);
  return "0000000000".slice(s.length) + s;
}

/* Hand-written PDF 1.4: one JPEG per page. */
export function buildPdf(pages: PdfPageInput[], pageKey: string): Uint8Array {
  const enc = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let offset = 0;
  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    offset += b.length;
  };
  const pushText = (s: string) => {
    pushBytes(enc.encode(s));
  };
  const startObj = (n: number) => {
    offsets[n] = offset;
    pushText(n + " 0 obj\n");
  };
  const count = pages.length;
  pushText("%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n");
  startObj(1);
  pushText("<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  const kids: string[] = [];
  for (let i = 0; i < count; i++) kids.push(3 + i * 3 + " 0 R");
  startObj(2);
  pushText("<< /Type /Pages /Kids [" + kids.join(" ") + "] /Count " + count + " >>\nendobj\n");
  for (let i = 0; i < count; i++) {
    const pg = pages[i];
    if (!pg) continue;
    const lay = pageLayout(pageKey, pg.wPx, pg.hPx);
    const pageNo = 3 + i * 3;
    const contentNo = pageNo + 1;
    const imgNo = pageNo + 2;
    startObj(pageNo);
    pushText(
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " +
        fmt(lay.pw) +
        " " +
        fmt(lay.ph) +
        "] /Resources << /XObject << /Im0 " +
        imgNo +
        " 0 R >> >> /Contents " +
        contentNo +
        " 0 R >>\nendobj\n",
    );
    const content =
      "q " + fmt(lay.w) + " 0 0 " + fmt(lay.h) + " " + fmt(lay.x) + " " + fmt(lay.y) + " cm /Im0 Do Q\n";
    startObj(contentNo);
    pushText("<< /Length " + content.length + " >>\nstream\n" + content + "endstream\nendobj\n");
    startObj(imgNo);
    pushText(
      "<< /Type /XObject /Subtype /Image /Width " +
        pg.wPx +
        " /Height " +
        pg.hPx +
        " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " +
        pg.jpeg.length +
        " >>\nstream\n",
    );
    pushBytes(pg.jpeg);
    pushText("\nendstream\nendobj\n");
  }
  const total = 2 + count * 3;
  const xrefPos = offset;
  let xref = "xref\n0 " + (total + 1) + "\n0000000000 65535 f \n";
  for (let n = 1; n <= total; n++) {
    xref += pad10(offsets[n] ?? 0) + " 00000 n \n";
  }
  pushText(xref);
  pushText("trailer\n<< /Size " + (total + 1) + " /Root 1 0 R >>\nstartxref\n" + xrefPos + "\n%%EOF\n");
  let len = 0;
  for (const c of chunks) len += c.length;
  const out = new Uint8Array(len);
  let pos = 0;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.length;
  }
  return out;
}

export function formatBytes(n: number): string {
  if (n < 1024) return n + " B";
  if (n < 1048576) return (n / 1024).toFixed(0) + " KB";
  return (n / 1048576).toFixed(1) + " MB";
}

export function pdfFileName(): string {
  return "scanned-document.pdf";
}

export function jpgFileName(n: number): string {
  return "scanned-page-" + (n < 10 ? "0" + n : String(n)) + ".jpg";
}
