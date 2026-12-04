export const MAX_IMAGES = 300;
export const MAX_IMAGE_BYTES = 52428800;
export const MAX_TOTAL_BYTES = 314572800;
export const MAX_SOURCE_PIXELS = 120000000;
export const MAX_FRAMES = 1000;
export const MAX_TOTAL_PIXELS = 400000000;
export const MAX_SIDE = 1280;
export const FADE_CS = 6;

export interface GifSource {
  blob: Blob;
  hold: number;
}

export interface GifOptions {
  width: number;
  height: number;
  fit: string;
  bg: string;
  colors: number;
  dither: boolean;
  delay: number;
  fade: number;
  loopForever: boolean;
  pingPong: boolean;
}

export interface PlanItem {
  a: number;
  b: number;
  t: number;
  cs: number;
}

export interface GifResult {
  blob: Blob;
  frames: number;
  width: number;
  height: number;
  durationMs: number;
}

export interface Thumb {
  w: number;
  h: number;
  url: string;
}

export interface Preset {
  id: string;
  label: string;
  side: number;
  colors: number;
  dither: boolean;
}

export interface Aspect {
  id: string;
  label: string;
  ratio: number;
}

export interface FadeChoice {
  n: number;
  label: string;
}

export const PRESETS: Preset[] = [
  { id: "chat", label: "Small for chat", side: 320, colors: 64, dither: false },
  { id: "balanced", label: "Balanced", side: 480, colors: 128, dither: true },
  { id: "high", label: "High quality", side: 800, colors: 256, dither: true },
  { id: "max", label: "Maximum", side: 1280, colors: 256, dither: true },
];

export const SIDES: number[] = [240, 320, 480, 640, 800, 1080, 1280];
export const COLOR_CHOICES: number[] = [32, 64, 128, 256];
export const DELAYS: number[] = [0.1, 0.2, 0.3, 0.5, 1, 1.5, 2, 3, 5];
export const HOLDS: number[] = [0, 0.1, 0.2, 0.5, 1, 2, 3, 5];

export const FADES: FadeChoice[] = [
  { n: 0, label: "Off" },
  { n: 2, label: "Quick" },
  { n: 4, label: "Smooth" },
  { n: 6, label: "Very smooth" },
];

export const ASPECTS: Aspect[] = [
  { id: "first", label: "Like the first photo", ratio: 0 },
  { id: "1:1", label: "Square 1:1", ratio: 1 },
  { id: "16:9", label: "Wide 16:9", ratio: 16 / 9 },
  { id: "4:3", label: "Landscape 4:3", ratio: 4 / 3 },
  { id: "4:5", label: "Portrait 4:5", ratio: 0.8 },
  { id: "9:16", label: "Tall 9:16", ratio: 9 / 16 },
];

export function clampInt(n: number, lo: number, hi: number): number {
  const v = Math.round(Number.isFinite(n) ? n : lo);
  return Math.max(lo, Math.min(hi, v));
}

export function formatBytes(n: number): string {
  if (n < 1024) return String(n) + " B";
  if (n < 1048576) return (n / 1024).toFixed(1) + " KB";
  if (n < 1073741824) return (n / 1048576).toFixed(1) + " MB";
  return (n / 1073741824).toFixed(2) + " GB";
}

export function ensureGifName(name: string): string {
  const bad: number[] = [34, 42, 47, 58, 60, 62, 63, 92, 124];
  let out = "";
  for (let i = 0; i < name.length; i++) {
    const code = name.charCodeAt(i);
    if (!bad.some((c) => c === code)) out += name.charAt(i);
  }
  out = out.trim();
  if (out.toLowerCase().endsWith(".gif")) out = out.slice(0, out.length - 4);
  if (out.length === 0) out = "images-slideshow";
  return out + ".gif";
}

export function outputSize(aspectId: string, side: number, firstW: number, firstH: number) {
  const a = ASPECTS.find((x) => x.id === aspectId);
  let ratio = a ? a.ratio : 0;
  if (ratio <= 0) ratio = firstW > 0 && firstH > 0 ? firstW / firstH : 1;
  const s = clampInt(side, 16, MAX_SIDE);
  let w = s;
  let h = s;
  if (ratio >= 1) h = Math.round(s / ratio);
  else w = Math.round(s * ratio);
  return { w: Math.max(16, w), h: Math.max(16, h) };
}

export function planFrames(holds: number[], opts: GifOptions): PlanItem[] {
  const n = holds.length;
  const out: PlanItem[] = [];
  if (n === 0) return out;
  const seq: number[] = [];
  for (let i = 0; i < n; i++) seq.push(i);
  if (opts.pingPong && n > 2) {
    for (let i = n - 2; i >= 1; i--) seq.push(i);
  }
  const fade = opts.bg === "transparent" ? 0 : Math.max(0, Math.floor(opts.fade));
  for (let p = 0; p < seq.length; p++) {
    const a = seq[p] ?? 0;
    const hold = holds[a] ?? 0;
    const sec = hold > 0 ? hold : opts.delay;
    out.push({ a, b: a, t: 0, cs: Math.max(2, Math.round(sec * 100)) });
    const isLast = p === seq.length - 1;
    const wrap = isLast && opts.loopForever && seq.length > 1;
    if (fade > 0 && (!isLast || wrap)) {
      const b = isLast ? (seq[0] ?? 0) : (seq[p + 1] ?? 0);
      for (let k = 1; k <= fade; k++) {
        out.push({ a, b, t: k / (fade + 1), cs: FADE_CS });
      }
    }
  }
  return out;
}

function pause(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

async function decodeBitmap(blob: Blob): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(blob, { imageOrientation: "from-image" });
  } catch {
    return await createImageBitmap(blob);
  }
}

export async function makeThumb(blob: Blob, side: number): Promise<Thumb> {
  const bmp = await decodeBitmap(blob);
  try {
    const w = bmp.width;
    const h = bmp.height;
    if (w * h > MAX_SOURCE_PIXELS) throw new Error("too-large");
    const s = Math.min(1, side / Math.max(w, h));
    const tw = Math.max(1, Math.round(w * s));
    const th = Math.max(1, Math.round(h * s));
    const canvas = document.createElement("canvas");
    canvas.width = tw;
    canvas.height = th;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no-canvas");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, tw, th);
    ctx.drawImage(bmp, 0, 0, tw, th);
    return { w, h, url: canvas.toDataURL("image/jpeg", 0.75) };
  } finally {
    bmp.close();
  }
}

class ByteSink {
  chunks: Uint8Array[] = [];
  cur: Uint8Array;
  pos = 0;
  size: number;
  constructor(size: number) {
    this.size = size;
    this.cur = new Uint8Array(size);
  }
  roll(): void {
    this.chunks.push(this.cur.subarray(0, this.pos));
    this.cur = new Uint8Array(this.size);
    this.pos = 0;
  }
  byte(b: number): void {
    if (this.pos >= this.cur.length) this.roll();
    this.cur[this.pos] = b & 255;
    this.pos++;
  }
  u16(n: number): void {
    this.byte(n & 255);
    this.byte((n >> 8) & 255);
  }
  text(s: string): void {
    for (let i = 0; i < s.length; i++) this.byte(s.charCodeAt(i));
  }
  bytes(a: Uint8Array): void {
    for (let i = 0; i < a.length; i++) this.byte(a[i] ?? 0);
  }
  block(a: Uint8Array): void {
    if (this.pos > 0) this.roll();
    this.chunks.push(a);
  }
  parts(): Uint8Array[] {
    const out = this.chunks.slice();
    if (this.pos > 0) out.push(this.cur.subarray(0, this.pos));
    return out;
  }
  toBytes(): Uint8Array {
    const all = this.parts();
    let total = 0;
    for (const c of all) total += c.length;
    const out = new Uint8Array(total);
    let o = 0;
    for (const c of all) {
      out.set(c, o);
      o += c.length;
    }
    return out;
  }
}

const HSIZE = 16384;

function lzwEncode(indices: Uint8Array, count: number, minCode: number, sink: ByteSink): void {
  const hKey = new Int32Array(HSIZE);
  const hVal = new Int32Array(HSIZE);
  const hGen = new Int32Array(HSIZE);
  let gen = 1;
  const clearCode = 1 << minCode;
  const eoi = clearCode + 1;
  let next = eoi + 1;
  let codeSize = minCode + 1;
  let acc = 0;
  let nbits = 0;
  const block = new Uint8Array(255);
  let blen = 0;
  const putByte = (b: number) => {
    block[blen] = b;
    blen++;
    if (blen === 255) {
      sink.byte(255);
      sink.bytes(block);
      blen = 0;
    }
  };
  const emit = (code: number) => {
    acc += code << nbits;
    nbits += codeSize;
    while (nbits >= 8) {
      putByte(acc & 255);
      acc = acc >>> 8;
      nbits -= 8;
    }
  };
  emit(clearCode);
  let prefix = indices[0] ?? 0;
  for (let i = 1; i < count; i++) {
    const c = indices[i] ?? 0;
    const key = prefix * 256 + c;
    let slot = Math.imul(key, 2654435769) >>> 18;
    let found = -1;
    while (hGen[slot] === gen) {
      if (hKey[slot] === key) {
        found = hVal[slot] ?? -1;
        break;
      }
      slot = (slot + 1) & (HSIZE - 1);
    }
    if (found >= 0) {
      prefix = found;
      continue;
    }
    emit(prefix);
    if (next < 4096) {
      hGen[slot] = gen;
      hKey[slot] = key;
      hVal[slot] = next;
      if (next === 1 << codeSize && codeSize < 12) codeSize++;
      next++;
    } else {
      emit(clearCode);
      gen++;
      next = eoi + 1;
      codeSize = minCode + 1;
    }
    prefix = c;
  }
  emit(prefix);
  if (next === 1 << codeSize && codeSize < 12) codeSize++;
  emit(eoi);
  if (nbits > 0) putByte(acc & 255);
  if (blen > 0) {
    sink.byte(blen);
    for (let j = 0; j < blen; j++) sink.byte(block[j] ?? 0);
  }
  sink.byte(0);
}

interface Box {
  lo: number;
  hi: number;
  pop: number;
  range: number;
  ch: number;
}

function expand5(v: number): number {
  return (v << 3) + (v >> 2);
}

function chan(k: number, ch: number): number {
  return ch === 0 ? k >> 10 : ch === 1 ? (k >> 5) & 31 : k & 31;
}

function measure(keys: number[], hist: Int32Array, lo: number, hi: number): Box {
  let pop = 0;
  let rMin = 31;
  let rMax = 0;
  let gMin = 31;
  let gMax = 0;
  let bMin = 31;
  let bMax = 0;
  for (let i = lo; i < hi; i++) {
    const k = keys[i] ?? 0;
    pop += hist[k] ?? 0;
    const r = k >> 10;
    const g = (k >> 5) & 31;
    const b = k & 31;
    if (r < rMin) rMin = r;
    if (r > rMax) rMax = r;
    if (g < gMin) gMin = g;
    if (g > gMax) gMax = g;
    if (b < bMin) bMin = b;
    if (b > bMax) bMax = b;
  }
  const rr = rMax - rMin;
  const gr = gMax - gMin;
  const br = bMax - bMin;
  let ch = 0;
  let range = rr;
  if (gr > range) {
    ch = 1;
    range = gr;
  }
  if (br > range) {
    ch = 2;
    range = br;
  }
  return { lo, hi, pop, range, ch };
}

function buildPalette(hist: Int32Array, maxCols: number): number[] {
  const keys: number[] = [];
  for (let k = 0; k < 32768; k++) {
    if ((hist[k] ?? 0) > 0) keys.push(k);
  }
  const out: number[] = [];
  if (keys.length === 0) {
    out.push(0, 0, 0);
    return out;
  }
  if (keys.length <= maxCols) {
    for (const k of keys) {
      out.push(expand5(k >> 10), expand5((k >> 5) & 31), expand5(k & 31));
    }
    return out;
  }
  const boxes: Box[] = [measure(keys, hist, 0, keys.length)];
  while (boxes.length < maxCols) {
    let bi = -1;
    let best = -1;
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (!b) continue;
      if (b.hi - b.lo < 2) continue;
      const score = b.pop * (b.range + 1);
      if (score > best) {
        best = score;
        bi = i;
      }
    }
    if (bi < 0) break;
    const box = boxes[bi];
    if (!box) break;
    const ch = box.ch;
    const part = keys.slice(box.lo, box.hi);
    part.sort((x, y) => chan(x, ch) - chan(y, ch));
    for (let i = 0; i < part.length; i++) keys[box.lo + i] = part[i] ?? 0;
    const half = box.pop / 2;
    let cum = 0;
    let s = box.lo + 1;
    for (let i = box.lo; i < box.hi - 1; i++) {
      cum += hist[keys[i] ?? 0] ?? 0;
      s = i + 1;
      if (cum >= half) break;
    }
    boxes[bi] = measure(keys, hist, box.lo, s);
    boxes.push(measure(keys, hist, s, box.hi));
  }
  for (const b of boxes) {
    let sr = 0;
    let sg = 0;
    let sb = 0;
    let sp = 0;
    for (let i = b.lo; i < b.hi; i++) {
      const k = keys[i] ?? 0;
      const c = hist[k] ?? 0;
      sr += expand5(k >> 10) * c;
      sg += expand5((k >> 5) & 31) * c;
      sb += expand5(k & 31) * c;
      sp += c;
    }
    if (sp <= 0) sp = 1;
    out.push(Math.round(sr / sp), Math.round(sg / sp), Math.round(sb / sp));
  }
  return out;
}

function nearest(pal: number[], n: number, r: number, g: number, b: number): number {
  let best = 0;
  let bd = 1e12;
  for (let i = 0; i < n; i++) {
    const dr = (pal[i * 3] ?? 0) - r;
    const dg = (pal[i * 3 + 1] ?? 0) - g;
    const db = (pal[i * 3 + 2] ?? 0) - b;
    const d = dr * dr * 2 + dg * dg * 4 + db * db * 3;
    if (d < bd) {
      bd = d;
      best = i;
    }
  }
  return best;
}

interface Quantized {
  indices: Uint8Array;
  palette: Uint8Array;
  bits: number;
}

function quantizeFrame(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  colors: number,
  dither: boolean,
  transparent: boolean
): Quantized {
  let bits = 1;
  while (1 << bits < colors && bits < 8) bits++;
  const size = 1 << bits;
  const offset = transparent ? 1 : 0;
  const maxCols = size - offset;
  const total = w * h;
  const hist = new Int32Array(32768);
  for (let i = 0, p = 0; i < total; i++, p += 4) {
    if (transparent && (data[p + 3] ?? 255) < 128) continue;
    const key = ((data[p] ?? 0) >> 3) * 1024 + ((data[p + 1] ?? 0) >> 3) * 32 + ((data[p + 2] ?? 0) >> 3);
    hist[key] = (hist[key] ?? 0) + 1;
  }
  const pal = buildPalette(hist, maxCols);
  const n = Math.max(1, Math.floor(pal.length / 3));
  const palette = new Uint8Array(size * 3);
  for (let i = 0; i < n; i++) {
    palette[(i + offset) * 3] = pal[i * 3] ?? 0;
    palette[(i + offset) * 3 + 1] = pal[i * 3 + 1] ?? 0;
    palette[(i + offset) * 3 + 2] = pal[i * 3 + 2] ?? 0;
  }
  const indices = new Uint8Array(total);
  const cache = new Int16Array(32768).fill(-1);
  if (!dither) {
    for (let i = 0, p = 0; i < total; i++, p += 4) {
      if (transparent && (data[p + 3] ?? 255) < 128) {
        indices[i] = 0;
        continue;
      }
      const r5 = (data[p] ?? 0) >> 3;
      const g5 = (data[p + 1] ?? 0) >> 3;
      const b5 = (data[p + 2] ?? 0) >> 3;
      const key = r5 * 1024 + g5 * 32 + b5;
      let c = cache[key] ?? -1;
      if (c < 0) {
        c = nearest(pal, n, expand5(r5), expand5(g5), expand5(b5));
        cache[key] = c;
      }
      indices[i] = c + offset;
    }
    return { indices, palette, bits };
  }
  const rowLen = (w + 2) * 3;
  let cur = new Float32Array(rowLen);
  let nxt = new Float32Array(rowLen);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const p = i * 4;
      if (transparent && (data[p + 3] ?? 255) < 128) {
        indices[i] = 0;
        continue;
      }
      const ex = (x + 1) * 3;
      const rr = Math.max(0, Math.min(255, Math.round((data[p] ?? 0) + (cur[ex] ?? 0))));
      const gg = Math.max(0, Math.min(255, Math.round((data[p + 1] ?? 0) + (cur[ex + 1] ?? 0))));
      const bb = Math.max(0, Math.min(255, Math.round((data[p + 2] ?? 0) + (cur[ex + 2] ?? 0))));
      const r5 = rr >> 3;
      const g5 = gg >> 3;
      const b5 = bb >> 3;
      const key = r5 * 1024 + g5 * 32 + b5;
      let c = cache[key] ?? -1;
      if (c < 0) {
        c = nearest(pal, n, expand5(r5), expand5(g5), expand5(b5));
        cache[key] = c;
      }
      indices[i] = c + offset;
      const er = rr - (pal[c * 3] ?? 0);
      const eg = gg - (pal[c * 3 + 1] ?? 0);
      const eb = bb - (pal[c * 3 + 2] ?? 0);
      for (let ch = 0; ch < 3; ch++) {
        const e = ch === 0 ? er : ch === 1 ? eg : eb;
        cur[ex + 3 + ch] = (cur[ex + 3 + ch] ?? 0) + (e * 7) / 16;
        nxt[ex - 3 + ch] = (nxt[ex - 3 + ch] ?? 0) + (e * 3) / 16;
        nxt[ex + ch] = (nxt[ex + ch] ?? 0) + (e * 5) / 16;
        nxt[ex + 3 + ch] = (nxt[ex + 3 + ch] ?? 0) + e / 16;
      }
    }
    const tmp = cur;
    cur = nxt;
    nxt = tmp;
    nxt.fill(0);
  }
  return { indices, palette, bits };
}

function encodeFrameBody(q: Quantized, w: number, h: number): Uint8Array {
  const sink = new ByteSink(65536);
  sink.byte(0x2c);
  sink.u16(0);
  sink.u16(0);
  sink.u16(w);
  sink.u16(h);
  sink.byte(128 + (q.bits - 1));
  sink.bytes(q.palette);
  const minCode = Math.max(2, q.bits);
  sink.byte(minCode);
  lzwEncode(q.indices, w * h, minCode, sink);
  return sink.toBytes();
}

function drawFit(
  ctx: CanvasRenderingContext2D,
  bmp: ImageBitmap,
  w: number,
  h: number,
  fit: string,
  alpha: number
): void {
  const iw = Math.max(1, bmp.width);
  const ih = Math.max(1, bmp.height);
  const s = fit === "fill" ? Math.max(w / iw, h / ih) : Math.min(w / iw, h / ih);
  const dw = iw * s;
  const dh = ih * s;
  ctx.globalAlpha = alpha;
  ctx.drawImage(bmp, (w - dw) / 2, (h - dh) / 2, dw, dh);
  ctx.globalAlpha = 1;
}

interface Slot {
  idx: number;
  bmp: ImageBitmap;
}

export async function buildGif(
  sources: GifSource[],
  opts: GifOptions,
  onProgress: (done: number, total: number) => void,
  shouldCancel: () => boolean
): Promise<GifResult> {
  const plan = planFrames(
    sources.map((s) => s.hold),
    opts
  );
  if (plan.length === 0) throw new Error("empty");
  const w = clampInt(opts.width, 16, MAX_SIDE);
  const h = clampInt(opts.height, 16, MAX_SIDE);
  const transparent = opts.bg === "transparent";
  const bgCss = opts.bg === "black" ? "#000000" : "#ffffff";
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("no-canvas");
  ctx.imageSmoothingQuality = "high";
  const slots: Slot[] = [];
  const getBmp = async (i: number): Promise<ImageBitmap> => {
    for (let k = 0; k < slots.length; k++) {
      const s = slots[k];
      if (s && s.idx === i) {
        slots.splice(k, 1);
        slots.push(s);
        return s.bmp;
      }
    }
    const src = sources[i];
    if (!src) throw new Error("missing");
    const bmp = await decodeBitmap(src.blob);
    slots.push({ idx: i, bmp });
    while (slots.length > 2) {
      const old = slots.shift();
      if (old) old.bmp.close();
    }
    return bmp;
  };
  const sink = new ByteSink(1048576);
  sink.text("GIF89a");
  sink.u16(w);
  sink.u16(h);
  sink.byte(0x70);
  sink.byte(0);
  sink.byte(0);
  if (opts.loopForever) {
    sink.byte(0x21);
    sink.byte(0xff);
    sink.byte(0x0b);
    sink.text("NETSCAPE2.0");
    sink.byte(3);
    sink.byte(1);
    sink.u16(0);
    sink.byte(0);
  }
  const cache: Uint8Array[] = [];
  let totalCs = 0;
  try {
    for (let f = 0; f < plan.length; f++) {
      if (shouldCancel()) throw new Error("cancelled");
      const item = plan[f];
      if (!item) continue;
      onProgress(f, plan.length);
      await pause(0);
      let body: Uint8Array = new Uint8Array(0);
      let have = false;
      if (item.t === 0) {
        const hit = cache[item.a];
        if (hit) {
          body = hit;
          have = true;
        }
      }
      if (!have) {
        const bmpA = await getBmp(item.a);
        if (transparent) {
          ctx.clearRect(0, 0, w, h);
        } else {
          ctx.globalAlpha = 1;
          ctx.fillStyle = bgCss;
          ctx.fillRect(0, 0, w, h);
        }
        drawFit(ctx, bmpA, w, h, opts.fit, 1);
        if (item.t > 0) {
          const bmpB = await getBmp(item.b);
          drawFit(ctx, bmpB, w, h, opts.fit, item.t);
        }
        const img = ctx.getImageData(0, 0, w, h);
        const q = quantizeFrame(img.data, w, h, opts.colors, opts.dither, transparent);
        body = encodeFrameBody(q, w, h);
        if (item.t === 0) cache[item.a] = body;
      }
      sink.byte(0x21);
      sink.byte(0xf9);
      sink.byte(4);
      sink.byte(transparent ? 9 : 4);
      sink.u16(item.cs);
      sink.byte(0);
      sink.byte(0);
      sink.block(body);
      totalCs += item.cs;
    }
    sink.byte(0x3b);
    onProgress(plan.length, plan.length);
  } finally {
    for (const s of slots) s.bmp.close();
  }
  const parts = sink.parts();
  const blobParts = parts.map((p) => p as BlobPart);
  const blob = new Blob(blobParts, { type: "image/gif" });
  return { blob, frames: plan.length, width: w, height: h, durationMs: totalCs * 10 };
}
