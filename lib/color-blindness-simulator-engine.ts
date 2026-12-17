/* Color Blindness Simulator engine. Pure functions, no DOM. */

export const TAB_KEYS = ["photo", "colors"];
export const TYPE_KEYS = ["protan", "deutan", "tritan", "achroma"];
export const STRENGTH_CHOICES = [25, 50, 75, 100];
export const DEFAULT_STRENGTH = 100;
export const MAX_COLORS = 12;
export const MAX_COLOR_CHARS = 2000;
export const MAX_WORK_SIDE = 2000;
export const MAX_PREVIEW_SIDE = 640;
export const MAX_FILE_MB = 25;
export const MAX_PIXELS = 60000000;
export const WELL_APART_FROM = 20;
export const LOOK_ALIKE_BELOW = 10;

const IDENTITY = [1, 0, 0, 0, 1, 0, 0, 0, 1];

/* Row-major 3x3 matrices applied to linear RGB. */
const MATRICES: Record<string, number[]> = {
  protan: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
  deutan: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881],
  tritan: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039],
  achroma: [0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722],
};

function buildDecode() {
  const lut = new Float32Array(256);
  for (let i = 0; i < 256; i++) {
    const c = i / 255;
    lut[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }
  return lut;
}

const ENC_MAX = 4095;

function buildEncode() {
  const lut = new Uint8Array(ENC_MAX + 1);
  for (let i = 0; i <= ENC_MAX; i++) {
    const x = i / ENC_MAX;
    const v = x <= 0.0031308 ? x * 12.92 : 1.055 * Math.pow(x, 1 / 2.4) - 0.055;
    lut[i] = Math.max(0, Math.min(255, Math.round(v * 255)));
  }
  return lut;
}

const DECODE = buildDecode();
const ENCODE = buildEncode();

function encodeLinear(x: number) {
  if (!(x > 0)) return 0;
  if (x >= 1) return 255;
  return ENCODE[Math.round(x * ENC_MAX)] ?? 0;
}

function clampByte(v: number) {
  return Math.max(0, Math.min(255, Math.round(v)));
}

export function clampStrength(v: number) {
  if (!Number.isFinite(v)) return DEFAULT_STRENGTH;
  return Math.max(0, Math.min(100, Math.round(v)));
}

export function mixMatrix(type: string, strength: number) {
  const m = MATRICES[type] ?? IDENTITY;
  const s = clampStrength(strength) / 100;
  const out: number[] = [];
  for (let i = 0; i < 9; i++) {
    const id = IDENTITY[i] ?? 0;
    const mv = m[i] ?? 0;
    out.push(id * (1 - s) + mv * s);
  }
  return out;
}

export function simulateInto(
  src: Uint8ClampedArray,
  dst: Uint8ClampedArray,
  fromPx: number,
  toPx: number,
  m: number[]
) {
  const m0 = m[0] ?? 1;
  const m1 = m[1] ?? 0;
  const m2 = m[2] ?? 0;
  const m3 = m[3] ?? 0;
  const m4 = m[4] ?? 1;
  const m5 = m[5] ?? 0;
  const m6 = m[6] ?? 0;
  const m7 = m[7] ?? 0;
  const m8 = m[8] ?? 1;
  for (let p = fromPx; p < toPx; p++) {
    const i = p * 4;
    const r = DECODE[src[i] ?? 0] ?? 0;
    const g = DECODE[src[i + 1] ?? 0] ?? 0;
    const b = DECODE[src[i + 2] ?? 0] ?? 0;
    dst[i] = encodeLinear(m0 * r + m1 * g + m2 * b);
    dst[i + 1] = encodeLinear(m3 * r + m4 * g + m5 * b);
    dst[i + 2] = encodeLinear(m6 * r + m7 * g + m8 * b);
    dst[i + 3] = src[i + 3] ?? 255;
  }
}

export function simulateRgb(r: number, g: number, b: number, m: number[]): [number, number, number] {
  const lr = DECODE[clampByte(r)] ?? 0;
  const lg = DECODE[clampByte(g)] ?? 0;
  const lb = DECODE[clampByte(b)] ?? 0;
  const m0 = m[0] ?? 1;
  const m1 = m[1] ?? 0;
  const m2 = m[2] ?? 0;
  const m3 = m[3] ?? 0;
  const m4 = m[4] ?? 1;
  const m5 = m[5] ?? 0;
  const m6 = m[6] ?? 0;
  const m7 = m[7] ?? 0;
  const m8 = m[8] ?? 1;
  return [
    encodeLinear(m0 * lr + m1 * lg + m2 * lb),
    encodeLinear(m3 * lr + m4 * lg + m5 * lb),
    encodeLinear(m6 * lr + m7 * lg + m8 * lb),
  ];
}

export function fitSize(w: number, h: number, max: number) {
  const longest = Math.max(w, h);
  if (longest <= max || longest <= 0) {
    return { w: Math.max(1, Math.round(w)), h: Math.max(1, Math.round(h)) };
  }
  const k = max / longest;
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
}

function hex2(n: number) {
  const v = clampByte(n);
  return (v < 16 ? "0" : "") + v.toString(16);
}

export function toHex(r: number, g: number, b: number) {
  return "#" + hex2(r) + hex2(g) + hex2(b);
}

/* ---------- Color text parsing ---------- */

export interface ParsedColor {
  ok: boolean;
  r: number;
  g: number;
  b: number;
  code: string;
}

export interface ColorItem {
  r: number;
  g: number;
  b: number;
  hex: string;
}

export interface ColorParse {
  items: ColorItem[];
  bad: string[];
  dups: number;
  tooMany: number;
  capped: boolean;
}

const HEX_DIGITS = "0123456789abcdef";
const DEC_DIGITS = "0123456789";

function allIn(s: string, set: string) {
  if (s.length === 0) return false;
  for (const ch of s) {
    if (set.indexOf(ch) < 0) return false;
  }
  return true;
}

function failColor(code: string): ParsedColor {
  return { ok: false, r: 0, g: 0, b: 0, code };
}

export function parseColor(token: string): ParsedColor {
  const t = token.trim().toLowerCase();
  if (t.length === 0) return failColor("empty");
  if (t.startsWith("rgb(") && t.endsWith(")")) {
    const inner = t.slice(4, t.length - 1);
    const parts = inner.split(/[,\s]+/).filter((p) => p.length > 0);
    if (parts.length !== 3) return failColor("rgb");
    const nums: number[] = [];
    for (const p of parts) {
      if (!allIn(p, DEC_DIGITS) || p.length > 3) return failColor("rgb");
      const n = Number(p);
      if (n > 255) return failColor("range");
      nums.push(n);
    }
    return { ok: true, r: nums[0] ?? 0, g: nums[1] ?? 0, b: nums[2] ?? 0, code: "" };
  }
  const hasHash = t.startsWith("#");
  let h = hasHash ? t.slice(1) : t;
  if (!allIn(h, HEX_DIGITS)) return failColor("format");
  if (!hasHash && h.length !== 6) return failColor("format");
  if (h.length === 3) {
    h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
  }
  if (h.length !== 6) return failColor("hexlen");
  return {
    ok: true,
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
    code: "",
  };
}

export function parseColors(text: string): ColorParse {
  const capped = text.length > MAX_COLOR_CHARS;
  const src = capped ? text.slice(0, MAX_COLOR_CHARS) : text;
  const tokens: string[] = [];
  const lines = src.split(/\r?\n/);
  for (const line of lines) {
    const l = line.trim();
    if (l.length === 0) continue;
    if (l.indexOf("(") >= 0) {
      tokens.push(l);
    } else {
      for (const part of l.split(/[,;\s]+/)) {
        if (part.length > 0) tokens.push(part);
      }
    }
  }
  const items: ColorItem[] = [];
  const bad: string[] = [];
  const seen = new Set<string>();
  let dups = 0;
  let tooMany = 0;
  for (const tok of tokens) {
    const c = parseColor(tok);
    if (!c.ok) {
      if (bad.length < 5) bad.push(tok.length > 20 ? tok.slice(0, 20) + "..." : tok);
      continue;
    }
    const hex = toHex(c.r, c.g, c.b);
    if (seen.has(hex)) {
      dups++;
      continue;
    }
    if (items.length >= MAX_COLORS) {
      tooMany++;
      continue;
    }
    seen.add(hex);
    items.push({ r: c.r, g: c.g, b: c.b, hex });
  }
  return { items, bad, dups, tooMany, capped };
}

/* ---------- Color difference (CIE Lab, simple Euclidean) ---------- */

function labF(t: number) {
  return t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
}

export function rgbToLab(r: number, g: number, b: number): [number, number, number] {
  const lr = DECODE[clampByte(r)] ?? 0;
  const lg = DECODE[clampByte(g)] ?? 0;
  const lb = DECODE[clampByte(b)] ?? 0;
  const x = (0.4124564 * lr + 0.3575761 * lg + 0.1804375 * lb) / 0.95047;
  const y = 0.2126729 * lr + 0.7151522 * lg + 0.072175 * lb;
  const z = (0.0193339 * lr + 0.119192 * lg + 0.9503041 * lb) / 1.08883;
  const fx = labF(x);
  const fy = labF(y);
  const fz = labF(z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

export function deltaE(a: number[], b: number[]) {
  const dl = (a[0] ?? 0) - (b[0] ?? 0);
  const da = (a[1] ?? 0) - (b[1] ?? 0);
  const db = (a[2] ?? 0) - (b[2] ?? 0);
  return Math.sqrt(dl * dl + da * da + db * db);
}

export interface Confusion {
  type: string;
  a: number;
  b: number;
  before: number;
  after: number;
}

export function findConfusions(items: ColorItem[], strength: number) {
  const out: Confusion[] = [];
  if (items.length < 2) return out;
  const origs: number[][] = items.map((c) => rgbToLab(c.r, c.g, c.b));
  for (const type of TYPE_KEYS) {
    const m = mixMatrix(type, strength);
    const sims: number[][] = items.map((c) => {
      const s = simulateRgb(c.r, c.g, c.b, m);
      return rgbToLab(s[0], s[1], s[2]);
    });
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const before = deltaE(origs[i] ?? [0, 0, 0], origs[j] ?? [0, 0, 0]);
        const after = deltaE(sims[i] ?? [0, 0, 0], sims[j] ?? [0, 0, 0]);
        if (before >= WELL_APART_FROM && after < LOOK_ALIKE_BELOW) {
          out.push({ type, a: i, b: j, before, after });
        }
      }
    }
  }
  return out;
}
