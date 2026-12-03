export const MAX_VIDEO_BYTES = 629145600;
export const MAX_FRAMES = 900;
export const MAX_TOTAL_PIXELS = 400000000;
export const MAX_OUT_SIDE = 1280;
export const MAX_CAPTION_CHARS = 140;
export const MIN_CLIP_SECONDS = 0.1;
export const MAX_PENDING_FRAMES = 3;

export const WIDTH_OPTIONS = [240, 320, 480, 640, 800, 1024, 1280] as const;
export const FPS_OPTIONS = [5, 8, 10, 12, 15, 20, 24, 30] as const;
export const SPEED_OPTIONS = [0.25, 0.5, 1, 1.5, 2, 3, 4] as const;
export const COLOR_OPTIONS = [16, 32, 64, 128, 256] as const;
export const END_PAUSE_OPTIONS = [0, 0.5, 1, 2] as const;

export const LOOP_OPTIONS = [
  { label: "Forever", value: 0 },
  { label: "Once", value: 1 },
  { label: "2 times", value: 2 },
  { label: "3 times", value: 3 },
  { label: "5 times", value: 5 },
  { label: "10 times", value: 10 },
] as const;

export const DITHER_OPTIONS = [
  { key: "off", label: "Off", strength: 0 },
  { key: "light", label: "Light", strength: 0.5 },
  { key: "full", label: "Full", strength: 1 },
] as const;

export const CROP_OPTIONS = [
  { key: "original", label: "Original", ratio: 0 },
  { key: "1:1", label: "Square 1:1", ratio: 1 },
  { key: "16:9", label: "Wide 16:9", ratio: 16 / 9 },
  { key: "9:16", label: "Tall 9:16", ratio: 9 / 16 },
  { key: "4:3", label: "4:3", ratio: 4 / 3 },
  { key: "4:5", label: "4:5", ratio: 4 / 5 },
] as const;

export const CAPTION_POSITIONS = [
  { key: "top", label: "Top" },
  { key: "center", label: "Middle" },
  { key: "bottom", label: "Bottom" },
] as const;

export const CAPTION_SIZES = [
  { value: 6, label: "Small" },
  { value: 9, label: "Medium" },
  { value: 13, label: "Large" },
] as const;

export const CAPTION_COLORS = [
  { key: "white", label: "White", fill: "#ffffff", stroke: "#000000" },
  { key: "yellow", label: "Yellow", fill: "#ffe600", stroke: "#000000" },
  { key: "black", label: "Black", fill: "#000000", stroke: "#ffffff" },
] as const;

export const PRESETS = [
  { key: "chat", label: "Chat (small)", width: 320, fps: 10, colors: 64, dither: "light", optimize: true },
  { key: "balanced", label: "Balanced", width: 480, fps: 12, colors: 128, dither: "light", optimize: true },
  { key: "high", label: "High quality", width: 800, fps: 15, colors: 256, dither: "light", optimize: true },
  { key: "max", label: "Maximum", width: 1280, fps: 24, colors: 256, dither: "full", optimize: true },
] as const;

export interface GifSettings {
  width: number;
  fps: number;
  speed: number;
  loops: number;
  colors: number;
  dither: string;
  crop: string;
  optimize: boolean;
  endPause: number;
  reverse: boolean;
  boomerang: boolean;
  capPos: string;
  capSize: number;
  capColor: string;
}

export const DEFAULT_SETTINGS: GifSettings = {
  width: 480,
  fps: 12,
  speed: 1,
  loops: 0,
  colors: 128,
  dither: "light",
  crop: "original",
  optimize: true,
  endPause: 0,
  reverse: false,
  boomerang: false,
  capPos: "bottom",
  capSize: 9,
  capColor: "white",
};

export interface WorkerIn {
  type: string;
  width?: number;
  height?: number;
  loops?: number;
  colors?: number;
  strength?: number;
  optimize?: boolean;
  tolerance?: number;
  index?: number;
  pixels?: ArrayBuffer;
  delay?: number;
}

export interface WorkerOut {
  type: string;
  bytes?: ArrayBuffer;
  frame?: number;
  message?: string;
}

function pickNumber(v: unknown, list: readonly number[], fallback: number): number {
  if (typeof v === "number" && list.includes(v)) return v;
  return fallback;
}

function pickString(v: unknown, list: readonly string[], fallback: string): string {
  if (typeof v === "string" && list.includes(v)) return v;
  return fallback;
}

export function parseSettings(raw: string): GifSettings {
  const base: GifSettings = { ...DEFAULT_SETTINGS };
  try {
    const o = JSON.parse(raw) as Record<string, unknown>;
    if (typeof o !== "object") return base;
    if (o === null) return base;
    base.width = pickNumber(o["width"], WIDTH_OPTIONS, base.width);
    base.fps = pickNumber(o["fps"], FPS_OPTIONS, base.fps);
    base.speed = pickNumber(o["speed"], SPEED_OPTIONS, base.speed);
    base.loops = pickNumber(o["loops"], LOOP_OPTIONS.map((x) => x.value), base.loops);
    base.colors = pickNumber(o["colors"], COLOR_OPTIONS, base.colors);
    base.dither = pickString(o["dither"], DITHER_OPTIONS.map((x) => x.key), base.dither);
    base.crop = pickString(o["crop"], CROP_OPTIONS.map((x) => x.key), base.crop);
    base.endPause = pickNumber(o["endPause"], END_PAUSE_OPTIONS, base.endPause);
    base.capPos = pickString(o["capPos"], CAPTION_POSITIONS.map((x) => x.key), base.capPos);
    base.capSize = pickNumber(o["capSize"], CAPTION_SIZES.map((x) => x.value), base.capSize);
    base.capColor = pickString(o["capColor"], CAPTION_COLORS.map((x) => x.key), base.capColor);
    base.optimize = typeof o["optimize"] === "boolean" ? o["optimize"] : base.optimize;
    base.reverse = typeof o["reverse"] === "boolean" ? o["reverse"] : base.reverse;
    base.boomerang = typeof o["boomerang"] === "boolean" ? o["boomerang"] : base.boomerang;
    return base;
  } catch {
    return base;
  }
}

export function ditherStrength(key: string): number {
  for (const d of DITHER_OPTIONS) {
    if (d.key === key) return d.strength;
  }
  return 0.5;
}

export function cropRatio(key: string): number {
  for (const c of CROP_OPTIONS) {
    if (c.key === key) return c.ratio;
  }
  return 0;
}

export function captionColor(key: string) {
  for (const c of CAPTION_COLORS) {
    if (c.key === key) return { fill: c.fill, stroke: c.stroke };
  }
  return { fill: "#ffffff", stroke: "#000000" };
}

export function formatBytes(n: number): string {
  if (n < 1024) return Math.round(n) + " B";
  if (n < 1048576) return (n / 1024).toFixed(1) + " KB";
  if (n < 1073741824) return (n / 1048576).toFixed(1) + " MB";
  return (n / 1073741824).toFixed(2) + " GB";
}

export function formatClock(sec: number): string {
  const safe = sec > 0 ? sec : 0;
  const m = Math.floor(safe / 60);
  const s = safe - m * 60;
  return m + ":" + s.toFixed(1).padStart(4, "0");
}

export function cropGeometry(srcW: number, srcH: number, ratio: number, targetWidth: number) {
  let sw = srcW;
  let sh = srcH;
  if (ratio > 0) {
    if (srcW / srcH > ratio) {
      sw = Math.round(srcH * ratio);
    } else {
      sh = Math.round(srcW / ratio);
    }
  }
  sw = Math.max(1, Math.min(srcW, sw));
  sh = Math.max(1, Math.min(srcH, sh));
  const sx = Math.floor((srcW - sw) / 2);
  const sy = Math.floor((srcH - sh) / 2);
  let ow = Math.max(2, Math.min(targetWidth, sw));
  let oh = Math.max(2, Math.round((ow * sh) / sw));
  const big = Math.max(ow, oh);
  if (big > MAX_OUT_SIDE) {
    const k = MAX_OUT_SIDE / big;
    ow = Math.max(2, Math.round(ow * k));
    oh = Math.max(2, Math.round(oh * k));
  }
  return { sx, sy, sw, sh, ow, oh };
}

export function countFrames(
  start: number,
  end: number,
  fps: number,
  speed: number,
  boomerang: boolean
): number {
  const step = speed / fps;
  const base = Math.max(1, Math.floor((end - start) / step + 0.000001));
  if (boomerang && base > 2) return base + (base - 2);
  return base;
}

export function buildFrameTimes(
  start: number,
  end: number,
  fps: number,
  speed: number,
  reverse: boolean,
  boomerang: boolean
): number[] {
  const step = speed / fps;
  const base = Math.max(1, Math.floor((end - start) / step + 0.000001));
  const lastAllowed = Math.max(start, end - 0.001);
  let forward: number[] = [];
  for (let i = 0; i < base; i += 1) {
    forward.push(Math.min(start + i * step, lastAllowed));
  }
  if (reverse) forward = forward.slice().reverse();
  if (boomerang && forward.length > 2) {
    const back = forward.slice(1, forward.length - 1).reverse();
    return forward.concat(back);
  }
  return forward;
}

export function frameDelays(count: number, fps: number, endPauseSeconds: number): number[] {
  const out: number[] = [];
  let prev = 0;
  for (let i = 0; i < count; i += 1) {
    const cum = Math.round(((i + 1) * 100) / fps);
    out.push(Math.max(2, cum - prev));
    prev = cum;
  }
  if (count > 0 && endPauseSeconds > 0) {
    out[count - 1] = (out[count - 1] ?? 2) + Math.round(endPauseSeconds * 100);
  }
  return out;
}

export function estimateBytes(
  ow: number,
  oh: number,
  frames: number,
  colors: number,
  optimize: boolean,
  strength: number
) {
  const bits = Math.log2(colors);
  const scale = 0.5 + (0.5 * bits) / 8;
  let low = 0.12 * scale;
  let high = 0.45 * scale;
  if (optimize) {
    low = low * 0.45;
    high = high * 0.8;
  }
  if (strength > 0) {
    low = low * 1.2;
    high = high * 1.4;
  }
  const px = ow * oh * frames;
  return { low: px * low, high: px * high };
}

export function checkLimits(frames: number, ow: number, oh: number): string {
  if (frames > MAX_FRAMES) {
    return (
      "That would be " +
      frames +
      " frames, and the limit is " +
      MAX_FRAMES +
      ". Lower the FPS, pick a shorter part, or raise the speed."
    );
  }
  if (frames * ow * oh > MAX_TOTAL_PIXELS) {
    return (
      "This is too much for a single GIF (" +
      frames +
      " frames at " +
      ow +
      " x " +
      oh +
      "). Lower the width or FPS, or pick a shorter part."
    );
  }
  return "";
}

export class ByteSink {
  data: Uint8Array;
  length: number;

  constructor(capacity: number) {
    this.data = new Uint8Array(Math.max(256, Math.floor(capacity)));
    this.length = 0;
  }

  ensure(extra: number) {
    const need = this.length + extra;
    if (need <= this.data.length) return;
    let size = this.data.length;
    while (size < need) size = size * 2;
    const next = new Uint8Array(size);
    next.set(this.data.subarray(0, this.length));
    this.data = next;
  }

  push(b: number) {
    this.ensure(1);
    this.data[this.length] = b & 255;
    this.length += 1;
  }

  pushWord(v: number) {
    this.push(v & 255);
    this.push((v >> 8) & 255);
  }

  pushBytes(bytes: Uint8Array) {
    this.ensure(bytes.length);
    this.data.set(bytes, this.length);
    this.length += bytes.length;
  }

  pushText(t: string) {
    for (let i = 0; i < t.length; i += 1) {
      this.push(t.charCodeAt(i));
    }
  }

  toBytes(): Uint8Array {
    return this.data.slice(0, this.length);
  }
}

export function gifHeader(width: number, height: number, loops: number): Uint8Array {
  const s = new ByteSink(64);
  s.pushText("GIF89a");
  s.pushWord(width);
  s.pushWord(height);
  s.push(0);
  s.push(0);
  s.push(0);
  if (loops !== 1) {
    const repeat = loops === 0 ? 0 : loops - 1;
    s.push(0x21);
    s.push(0xff);
    s.push(0x0b);
    s.pushText("NETSCAPE2.0");
    s.push(3);
    s.push(1);
    s.pushWord(repeat);
    s.push(0);
  }
  return s.toBytes();
}

export class LzwEncoder {
  table = new Int32Array(1048576);
  stamps = new Int32Array(1048576);
  gen = 0;

  encode(indices: Uint8Array, minCodeSize: number): Uint8Array {
    const clear = 1 << minCodeSize;
    const eoi = clear + 1;
    const raw = new ByteSink(Math.floor(indices.length / 2) + 1024);
    let next = eoi + 1;
    let size = minCodeSize + 1;
    let cur = 0;
    let shift = 0;
    this.gen += 1;

    const emit = (code: number) => {
      cur = cur + (code << shift);
      shift += size;
      while (shift >= 8) {
        raw.push(cur & 255);
        cur = cur >> 8;
        shift -= 8;
      }
    };

    emit(clear);
    let prefix = indices[0] ?? 0;
    for (let i = 1; i < indices.length; i += 1) {
      const k = indices[i] ?? 0;
      const key = prefix * 256 + k;
      if (this.stamps[key] === this.gen) {
        prefix = this.table[key] ?? 0;
      } else {
        emit(prefix);
        if (next === 4096) {
          emit(clear);
          this.gen += 1;
          next = eoi + 1;
          size = minCodeSize + 1;
        } else {
          if (next >= 1 << size) size += 1;
          this.stamps[key] = this.gen;
          this.table[key] = next;
          next += 1;
        }
        prefix = k;
      }
    }
    emit(prefix);
    emit(eoi);
    if (shift > 0) raw.push(cur & 255);

    const out = new ByteSink(raw.length + Math.floor(raw.length / 255) + 16);
    out.push(minCodeSize);
    let p = 0;
    while (p < raw.length) {
      const n = Math.min(255, raw.length - p);
      out.push(n);
      out.pushBytes(raw.data.subarray(p, p + n));
      p += n;
    }
    out.push(0);
    return out.toBytes();
  }
}

function channelOf(key: number, axis: number): number {
  if (axis === 0) return (key >> 10) & 31;
  if (axis === 1) return (key >> 5) & 31;
  return key & 31;
}

function measureBox(keys: Int32Array, hist: Uint32Array, s: number, e: number) {
  if (e - s < 2) return { score: -1, axis: 0 };
  let minR = 31;
  let maxR = 0;
  let minG = 31;
  let maxG = 0;
  let minB = 31;
  let maxB = 0;
  let count = 0;
  for (let i = s; i < e; i += 1) {
    const k = keys[i] ?? 0;
    const r = (k >> 10) & 31;
    const g = (k >> 5) & 31;
    const b = k & 31;
    if (r < minR) minR = r;
    if (r > maxR) maxR = r;
    if (g < minG) minG = g;
    if (g > maxG) maxG = g;
    if (b < minB) minB = b;
    if (b > maxB) maxB = b;
    count += hist[k] ?? 0;
  }
  const wr = (maxR - minR) * 3;
  const wg = (maxG - minG) * 4;
  const wb = (maxB - minB) * 2;
  let axis = 0;
  let best = wr;
  if (wg > best) {
    best = wg;
    axis = 1;
  }
  if (wb > best) {
    best = wb;
    axis = 2;
  }
  if (best <= 0) return { score: -1, axis: 0 };
  return { score: best * Math.sqrt(count), axis };
}

function clamp255(v: number): number {
  if (v < 0) return 0;
  if (v > 255) return 255;
  return v;
}

function spread(cur: Float32Array, nxt: Float32Array, ei: number, err: number, s: number) {
  const a = err * s;
  cur[ei + 3] = (cur[ei + 3] ?? 0) + (a * 7) / 16;
  nxt[ei - 3] = (nxt[ei - 3] ?? 0) + (a * 3) / 16;
  nxt[ei] = (nxt[ei] ?? 0) + (a * 5) / 16;
  nxt[ei + 3] = (nxt[ei + 3] ?? 0) + a / 16;
}

export class FrameEncoder {
  width: number;
  height: number;
  bits: number;
  tableSize: number;
  strength: number;
  optimize: boolean;
  tolerance: number;
  hist = new Uint32Array(32768);
  sumR = new Uint32Array(32768);
  sumG = new Uint32Array(32768);
  sumB = new Uint32Array(32768);
  lut = new Int16Array(32768);
  palette = new Uint8Array(768);
  paletteCount = 0;
  prev: Uint8Array;
  hasPrev = false;
  errA: Float32Array;
  errB: Float32Array;
  lzw = new LzwEncoder();

  constructor(
    width: number,
    height: number,
    colors: number,
    strength: number,
    optimize: boolean,
    tolerance: number
  ) {
    this.width = width;
    this.height = height;
    this.bits = Math.max(2, Math.round(Math.log2(colors)));
    this.tableSize = 1 << this.bits;
    this.strength = strength;
    this.optimize = optimize;
    this.tolerance = tolerance;
    this.prev = new Uint8Array(width * height * 3);
    this.errA = new Float32Array((width + 2) * 3);
    this.errB = new Float32Array((width + 2) * 3);
  }

  buildPalette(rgba: Uint8Array, maxColors: number) {
    const hist = this.hist;
    const sumR = this.sumR;
    const sumG = this.sumG;
    const sumB = this.sumB;
    hist.fill(0);
    sumR.fill(0);
    sumG.fill(0);
    sumB.fill(0);

    const n = this.width * this.height;
    const stride = Math.max(1, Math.floor(n / 250000));
    for (let i = 0; i < n; i += stride) {
      const o = i * 4;
      const r = rgba[o] ?? 0;
      const g = rgba[o + 1] ?? 0;
      const b = rgba[o + 2] ?? 0;
      const key = ((r >> 3) << 10) + ((g >> 3) << 5) + (b >> 3);
      hist[key] = (hist[key] ?? 0) + 1;
      sumR[key] = (sumR[key] ?? 0) + r;
      sumG[key] = (sumG[key] ?? 0) + g;
      sumB[key] = (sumB[key] ?? 0) + b;
    }

    const keys = new Int32Array(32768);
    let m = 0;
    for (let k = 0; k < 32768; k += 1) {
      if ((hist[k] ?? 0) > 0) {
        keys[m] = k;
        m += 1;
      }
    }

    const first = measureBox(keys, hist, 0, m);
    const boxS: number[] = [0];
    const boxE: number[] = [m];
    const boxScore: number[] = [first.score];
    const boxAxis: number[] = [first.axis];

    while (boxS.length < maxColors) {
      let bi = -1;
      let bs = 0;
      for (let i = 0; i < boxS.length; i += 1) {
        const sc = boxScore[i] ?? -1;
        if (sc > bs) {
          bs = sc;
          bi = i;
        }
      }
      if (bi < 0) break;
      const s = boxS[bi] ?? 0;
      const e = boxE[bi] ?? 0;
      const axis = boxAxis[bi] ?? 0;
      keys.subarray(s, e).sort((a, b) => channelOf(a, axis) - channelOf(b, axis));
      let total = 0;
      for (let i = s; i < e; i += 1) {
        total += hist[keys[i] ?? 0] ?? 0;
      }
      let acc = 0;
      let mid = s + 1;
      for (let i = s; i < e - 1; i += 1) {
        acc += hist[keys[i] ?? 0] ?? 0;
        mid = i + 1;
        if (acc * 2 >= total) break;
      }
      boxE[bi] = mid;
      const a = measureBox(keys, hist, s, mid);
      boxScore[bi] = a.score;
      boxAxis[bi] = a.axis;
      const b = measureBox(keys, hist, mid, e);
      boxS.push(mid);
      boxE.push(e);
      boxScore.push(b.score);
      boxAxis.push(b.axis);
    }

    const count = boxS.length;
    for (let i = 0; i < count; i += 1) {
      const s = boxS[i] ?? 0;
      const e = boxE[i] ?? 0;
      let cnt = 0;
      let sr = 0;
      let sg = 0;
      let sb = 0;
      for (let j = s; j < e; j += 1) {
        const k = keys[j] ?? 0;
        cnt += hist[k] ?? 0;
        sr += sumR[k] ?? 0;
        sg += sumG[k] ?? 0;
        sb += sumB[k] ?? 0;
      }
      const div = Math.max(1, cnt);
      this.palette[i * 3] = Math.round(sr / div);
      this.palette[i * 3 + 1] = Math.round(sg / div);
      this.palette[i * 3 + 2] = Math.round(sb / div);
    }
    this.paletteCount = count;
  }

  nearest(r: number, g: number, b: number): number {
    const pal = this.palette;
    let best = 0;
    let bestD = 1000000000;
    for (let i = 0; i < this.paletteCount; i += 1) {
      const dr = r - (pal[i * 3] ?? 0);
      const dg = g - (pal[i * 3 + 1] ?? 0);
      const db = b - (pal[i * 3 + 2] ?? 0);
      const d = dr * dr * 2 + dg * dg * 4 + db * db * 3;
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    return best;
  }

  lookup(key: number): number {
    const cached = this.lut[key] ?? -1;
    if (cached >= 0) return cached;
    const c = this.hist[key] ?? 0;
    let r: number;
    let g: number;
    let b: number;
    if (c > 0) {
      r = (this.sumR[key] ?? 0) / c;
      g = (this.sumG[key] ?? 0) / c;
      b = (this.sumB[key] ?? 0) / c;
    } else {
      r = ((key >> 10) & 31) * 8 + 4;
      g = ((key >> 5) & 31) * 8 + 4;
      b = (key & 31) * 8 + 4;
    }
    const idx = this.nearest(r, g, b);
    this.lut[key] = idx;
    return idx;
  }

  quantize(rgba: Uint8Array, out: Uint8Array) {
    const w = this.width;
    const h = this.height;
    this.lut.fill(-1);
    if (this.strength <= 0) {
      const n = w * h;
      for (let i = 0; i < n; i += 1) {
        const o = i * 4;
        const key =
          (((rgba[o] ?? 0) >> 3) << 10) +
          (((rgba[o + 1] ?? 0) >> 3) << 5) +
          ((rgba[o + 2] ?? 0) >> 3);
        out[i] = this.lookup(key);
      }
      return;
    }
    const pal = this.palette;
    const s = this.strength;
    let cur = this.errA;
    let nxt = this.errB;
    cur.fill(0);
    nxt.fill(0);
    for (let y = 0; y < h; y += 1) {
      nxt.fill(0);
      for (let x = 0; x < w; x += 1) {
        const o = (y * w + x) * 4;
        const ei = (x + 1) * 3;
        const r = clamp255((rgba[o] ?? 0) + (cur[ei] ?? 0));
        const g = clamp255((rgba[o + 1] ?? 0) + (cur[ei + 1] ?? 0));
        const b = clamp255((rgba[o + 2] ?? 0) + (cur[ei + 2] ?? 0));
        const key =
          ((Math.round(r) >> 3) << 10) +
          ((Math.round(g) >> 3) << 5) +
          (Math.round(b) >> 3);
        const idx = this.lookup(key);
        out[y * w + x] = idx;
        spread(cur, nxt, ei, r - (pal[idx * 3] ?? 0), s);
        spread(cur, nxt, ei + 1, g - (pal[idx * 3 + 1] ?? 0), s);
        spread(cur, nxt, ei + 2, b - (pal[idx * 3 + 2] ?? 0), s);
      }
      const t = cur;
      cur = nxt;
      nxt = t;
    }
  }

  encode(rgba: Uint8Array, delay: number): Uint8Array {
    const w = this.width;
    const h = this.height;
    const n = w * h;
    const reserve = this.optimize ? 1 : 0;
    this.buildPalette(rgba, this.tableSize - reserve);
    const indices = new Uint8Array(n);
    this.quantize(rgba, indices);
    const transIdx = this.tableSize - 1;
    const pal = this.palette;

    let bx = 0;
    let by = 0;
    let bw = w;
    let bh = h;
    let sub: Uint8Array = indices;

    if (this.optimize) {
      const prev = this.prev;
      if (this.hasPrev) {
        const tol = this.tolerance;
        let minX = w;
        let minY = h;
        let maxX = -1;
        let maxY = -1;
        for (let y = 0; y < h; y += 1) {
          for (let x = 0; x < w; x += 1) {
            const i = y * w + x;
            const po = (indices[i] ?? 0) * 3;
            const q = i * 3;
            const r = pal[po] ?? 0;
            const g = pal[po + 1] ?? 0;
            const b = pal[po + 2] ?? 0;
            const d =
              Math.abs(r - (prev[q] ?? 0)) +
              Math.abs(g - (prev[q + 1] ?? 0)) +
              Math.abs(b - (prev[q + 2] ?? 0));
            if (d <= tol) {
              indices[i] = transIdx;
            } else {
              prev[q] = r;
              prev[q + 1] = g;
              prev[q + 2] = b;
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }
        if (maxX < 0) {
          bw = 1;
          bh = 1;
          sub = new Uint8Array(1);
          sub[0] = transIdx;
        } else {
          bx = minX;
          by = minY;
          bw = maxX - minX + 1;
          bh = maxY - minY + 1;
          if (!(bw === w && bh === h)) {
            const rows = new Uint8Array(bw * bh);
            for (let y2 = 0; y2 < bh; y2 += 1) {
              const from = (by + y2) * w + bx;
              rows.set(indices.subarray(from, from + bw), y2 * bw);
            }
            sub = rows;
          }
        }
      } else {
        for (let i = 0; i < n; i += 1) {
          const po = (indices[i] ?? 0) * 3;
          prev[i * 3] = pal[po] ?? 0;
          prev[i * 3 + 1] = pal[po + 1] ?? 0;
          prev[i * 3 + 2] = pal[po + 2] ?? 0;
        }
        this.hasPrev = true;
      }
    }

    const lzw = this.lzw.encode(sub, this.bits);
    const out = new ByteSink(lzw.length + this.tableSize * 3 + 64);
    out.push(0x21);
    out.push(0xf9);
    out.push(4);
    out.push(4 + (this.optimize ? 1 : 0));
    out.pushWord(delay);
    out.push(this.optimize ? transIdx : 0);
    out.push(0);
    out.push(0x2c);
    out.pushWord(bx);
    out.pushWord(by);
    out.pushWord(bw);
    out.pushWord(bh);
    out.push(128 + (this.bits - 1));
    const tableBytes = this.tableSize * 3;
    const used = this.paletteCount * 3;
    for (let i = 0; i < tableBytes; i += 1) {
      out.push(i < used ? (pal[i] ?? 0) : 0);
    }
    out.pushBytes(lzw);
    return out.toBytes();
  }
}
