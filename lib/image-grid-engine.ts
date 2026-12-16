/* Image grid splitter engine. Pure maths and ZIP writing. No DOM. */

export const MAX_ROWS = 10;
export const MAX_COLS = 10;
export const MAX_TILES = 50;
export const MIN_TILE = 8;
export const MAX_FILE_BYTES = 30000000;
export const MAX_PIXELS = 80000000;
export const MAX_SIDE = 4096;
export const SHAPE_KEYS: string[] = ["free", "square", "portrait45", "portrait34"];
export const SIZE_KEYS: string[] = ["original", "w1080", "w720"];
export const FORMAT_KEYS: string[] = ["jpg", "png"];
export const ORDER_KEYS: string[] = ["posting", "reading"];
/* Each preset is [rows, columns]. */
export const PRESETS: number[][] = [
  [1, 2],
  [1, 3],
  [1, 4],
  [2, 3],
  [3, 3],
  [4, 3],
];

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface OutSize {
  w: number;
  h: number;
}

export interface TilePlan {
  row: number;
  col: number;
  number: number;
  x: number;
  y: number;
  w: number;
  h: number;
  outW: number;
  outH: number;
}

export interface ZipEntry {
  name: string;
  data: Uint8Array;
}

export function clampInt(v: number, lo: number, hi: number): number {
  if (!Number.isFinite(v)) return lo;
  return Math.min(hi, Math.max(lo, Math.round(v)));
}

export function shapeRatio(key: string): number {
  if (key === "square") return 1;
  if (key === "portrait45") return 0.8;
  if (key === "portrait34") return 0.75;
  return 0;
}

export function computeCrop(
  srcW: number,
  srcH: number,
  rows: number,
  cols: number,
  shape: string,
  pos: number
): Rect {
  const r = shapeRatio(shape);
  let cw = srcW;
  let ch = srcH;
  if (r > 0) {
    const gridRatio = (cols * r) / rows;
    if (srcW / srcH > gridRatio) {
      cw = Math.round(srcH * gridRatio);
    } else {
      ch = Math.round(srcW / gridRatio);
    }
  }
  cw = Math.min(srcW, Math.max(cols, Math.floor(cw / cols) * cols));
  ch = Math.min(srcH, Math.max(rows, Math.floor(ch / rows) * rows));
  const p = clampInt(pos, 0, 100);
  return {
    x: Math.round(((srcW - cw) * p) / 100),
    y: Math.round(((srcH - ch) * p) / 100),
    w: cw,
    h: ch,
  };
}

export function gridProblem(srcW: number, srcH: number, crop: Rect, rows: number, cols: number): string {
  if (srcW < cols * MIN_TILE) return "tiny";
  if (srcH < rows * MIN_TILE) return "tiny";
  if (Math.floor(crop.w / cols) < MIN_TILE) return "tiny";
  if (Math.floor(crop.h / rows) < MIN_TILE) return "tiny";
  return "";
}

export function outputSize(tw: number, th: number, sizeKey: string): OutSize {
  let scale = 1;
  if (sizeKey === "w1080") scale = 1080 / tw;
  if (sizeKey === "w720") scale = 720 / tw;
  const longest = Math.max(tw, th) * scale;
  if (longest > MAX_SIDE) scale = scale * (MAX_SIDE / longest);
  return {
    w: Math.max(1, Math.round(tw * scale)),
    h: Math.max(1, Math.round(th * scale)),
  };
}

export function tileNumber(row: number, col: number, rows: number, cols: number, order: string): number {
  const idx = row * cols + col;
  const total = rows * cols;
  return order === "posting" ? total - idx : idx + 1;
}

export function tilePlans(crop: Rect, rows: number, cols: number, order: string, sizeKey: string): TilePlan[] {
  const tw = Math.floor(crop.w / cols);
  const th = Math.floor(crop.h / rows);
  const out = outputSize(tw, th, sizeKey);
  const plans: TilePlan[] = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      plans.push({
        row: r,
        col: c,
        number: tileNumber(r, c, rows, cols, order),
        x: crop.x + c * tw,
        y: crop.y + r * th,
        w: tw,
        h: th,
        outW: out.w,
        outH: out.h,
      });
    }
  }
  return plans;
}

export function safeBase(name: string): string {
  const dot = name.lastIndexOf(".");
  const stem = dot > 0 ? name.slice(0, dot) : name;
  const cleaned = stem
    .replace(/[^A-Za-z0-9_-]+/g, "-")
    .replace(/^-+/, "")
    .replace(/-+$/, "")
    .slice(0, 30);
  return cleaned === "" ? "grid" : cleaned;
}

export function tileFileName(
  base: string,
  number: number,
  total: number,
  row: number,
  col: number,
  ext: string
): string {
  const width = String(total).length < 2 ? 2 : String(total).length;
  return base + "-" + String(number).padStart(width, "0") + "-r" + (row + 1) + "c" + (col + 1) + "." + ext;
}

export function zipFileName(base: string): string {
  return base + "-grid-tiles.zip";
}

export function formatBytes(n: number): string {
  if (n < 1024) return n + " B";
  if (n < 1048576) return (n / 1024).toFixed(0) + " KB";
  return (n / 1048576).toFixed(1) + " MB";
}

/* ---------- ZIP writer (stored, no compression) ---------- */

let CRC_TABLE = new Uint32Array(0);

function crcTable(): Uint32Array {
  if (CRC_TABLE.length === 256) return CRC_TABLE;
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? (0xedb88320 ^ (c >>> 1)) >>> 0 : c >>> 1;
    }
    t[n] = c >>> 0;
  }
  CRC_TABLE = t;
  return t;
}

export function crc32(data: Uint8Array): number {
  const table = crcTable();
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i += 1) {
    c = ((table[(c ^ (data[i] ?? 0)) & 255] ?? 0) ^ (c >>> 8)) >>> 0;
  }
  return (c ^ 0xffffffff) >>> 0;
}

export function buildZip(entries: ZipEntry[]): Uint8Array {
  const enc = new TextEncoder();
  const names: Uint8Array[] = [];
  let total = 22;
  for (const e of entries) {
    const nb = enc.encode(e.name);
    names.push(nb);
    total += 30 + nb.length + e.data.length + 46 + nb.length;
  }
  const out = new Uint8Array(total);
  const dv = new DataView(out.buffer);
  const now = new Date();
  const dosTime = now.getHours() * 2048 + now.getMinutes() * 32 + Math.floor(now.getSeconds() / 2);
  const dosDate = (Math.max(now.getFullYear(), 1980) - 1980) * 512 + (now.getMonth() + 1) * 32 + now.getDate();
  const offsets: number[] = [];
  const crcs: number[] = [];
  let pos = 0;
  for (let i = 0; i < entries.length; i += 1) {
    const e = entries[i];
    const nb = names[i];
    if (!e) continue;
    if (!nb) continue;
    const crc = crc32(e.data);
    offsets.push(pos);
    crcs.push(crc);
    dv.setUint32(pos, 0x04034b50, true);
    dv.setUint16(pos + 4, 20, true);
    dv.setUint16(pos + 6, 0x0800, true);
    dv.setUint16(pos + 8, 0, true);
    dv.setUint16(pos + 10, dosTime, true);
    dv.setUint16(pos + 12, dosDate, true);
    dv.setUint32(pos + 14, crc, true);
    dv.setUint32(pos + 18, e.data.length, true);
    dv.setUint32(pos + 22, e.data.length, true);
    dv.setUint16(pos + 26, nb.length, true);
    dv.setUint16(pos + 28, 0, true);
    out.set(nb, pos + 30);
    out.set(e.data, pos + 30 + nb.length);
    pos += 30 + nb.length + e.data.length;
  }
  const cdStart = pos;
  for (let i = 0; i < entries.length; i += 1) {
    const e = entries[i];
    const nb = names[i];
    if (!e) continue;
    if (!nb) continue;
    dv.setUint32(pos, 0x02014b50, true);
    dv.setUint16(pos + 4, 20, true);
    dv.setUint16(pos + 6, 20, true);
    dv.setUint16(pos + 8, 0x0800, true);
    dv.setUint16(pos + 10, 0, true);
    dv.setUint16(pos + 12, dosTime, true);
    dv.setUint16(pos + 14, dosDate, true);
    dv.setUint32(pos + 16, crcs[i] ?? 0, true);
    dv.setUint32(pos + 20, e.data.length, true);
    dv.setUint32(pos + 24, e.data.length, true);
    dv.setUint16(pos + 28, nb.length, true);
    dv.setUint16(pos + 30, 0, true);
    dv.setUint16(pos + 32, 0, true);
    dv.setUint16(pos + 34, 0, true);
    dv.setUint16(pos + 36, 0, true);
    dv.setUint32(pos + 38, 0, true);
    dv.setUint32(pos + 42, offsets[i] ?? 0, true);
    out.set(nb, pos + 46);
    pos += 46 + nb.length;
  }
  dv.setUint32(pos, 0x06054b50, true);
  dv.setUint16(pos + 4, 0, true);
  dv.setUint16(pos + 6, 0, true);
  dv.setUint16(pos + 8, entries.length, true);
  dv.setUint16(pos + 10, entries.length, true);
  dv.setUint32(pos + 12, pos - cdStart, true);
  dv.setUint32(pos + 16, cdStart, true);
  dv.setUint16(pos + 20, 0, true);
  return out;
}
