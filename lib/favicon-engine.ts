export const SETTINGS_KEY = "tgp-favicon-settings";
export const MAX_FILE_BYTES = 25 * 1024 * 1024;
export const MAX_PIXELS = 60000000;
export const MAX_TEXT = 3;
export const MAX_PADDING = 40;

export const SOURCE_IDS: string[] = ["image", "text"];
export const SHAPE_IDS: string[] = ["square", "rounded", "circle"];
export const FIT_IDS: string[] = ["contain", "cover"];
export const FONT_IDS: string[] = ["sans", "serif", "mono"];
export const PREVIEW_SIZES: number[] = [16, 32, 64, 180];

const ICO_SIZES: number[] = [16, 32, 48];
const EMOJI_FONTS = ', "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji"';

export interface Settings {
  source: string;
  shape: string;
  fit: string;
  padding: number;
  transparent: boolean;
  background: string;
  text: string;
  textColor: string;
  font: string;
  bold: boolean;
  appName: string;
  themeColor: string;
}

export interface PackFile {
  name: string;
  mime: string;
  bytes: Uint8Array;
}

export interface Pack {
  files: PackFile[];
  zip: Uint8Array;
}

interface PngSpec {
  name: string;
  size: number;
  apple: boolean;
  show: boolean;
}

interface IcoItem {
  size: number;
  png: Uint8Array;
}

interface ZipEntry {
  name: string;
  bytes: Uint8Array;
}

interface ZipRecord {
  name: Uint8Array;
  crc: number;
  data: Uint8Array;
  offset: number;
}

const PNG_SPECS: PngSpec[] = [
  { name: "favicon-16x16.png", size: 16, apple: false, show: true },
  { name: "favicon-32x32.png", size: 32, apple: false, show: true },
  { name: "favicon-48x48.png", size: 48, apple: false, show: false },
  { name: "apple-touch-icon.png", size: 180, apple: true, show: true },
  { name: "android-chrome-192x192.png", size: 192, apple: false, show: true },
  { name: "android-chrome-512x512.png", size: 512, apple: false, show: true },
];

export function defaultSettings(): Settings {
  return {
    source: "text",
    shape: "rounded",
    fit: "contain",
    padding: 8,
    transparent: false,
    background: "#2563eb",
    text: "T",
    textColor: "#ffffff",
    font: "sans",
    bold: true,
    appName: "",
    themeColor: "#2563eb",
  };
}

function clamp(n: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, n));
}

export function limitText(value: string): string {
  return Array.from(value).slice(0, MAX_TEXT).join("");
}

export function cleanHex(value: string, fallback: string): string {
  const v = value.trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(v)) {
    return v;
  }
  if (/^#[0-9a-f]{3}$/.test(v)) {
    return "#" + v.charAt(1) + v.charAt(1) + v.charAt(2) + v.charAt(2) + v.charAt(3) + v.charAt(3);
  }
  return fallback;
}

function readString(r: { [key: string]: unknown }, key: string, fallback: string): string {
  const v = r[key];
  return typeof v === "string" ? v : fallback;
}

function readBool(r: { [key: string]: unknown }, key: string, fallback: boolean): boolean {
  const v = r[key];
  return typeof v === "boolean" ? v : fallback;
}

function readNumber(r: { [key: string]: unknown }, key: string, fallback: number): number {
  const v = r[key];
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}

export function pickSettings(raw: unknown): Settings {
  const d = defaultSettings();
  if (typeof raw !== "object") {
    return d;
  }
  if (raw === null) {
    return d;
  }
  const r = raw as { [key: string]: unknown };
  const source = readString(r, "source", d.source);
  const shape = readString(r, "shape", d.shape);
  const fit = readString(r, "fit", d.fit);
  const font = readString(r, "font", d.font);
  return {
    source: SOURCE_IDS.includes(source) ? source : d.source,
    shape: SHAPE_IDS.includes(shape) ? shape : d.shape,
    fit: FIT_IDS.includes(fit) ? fit : d.fit,
    padding: clamp(Math.round(readNumber(r, "padding", d.padding)), 0, MAX_PADDING),
    transparent: readBool(r, "transparent", d.transparent),
    background: cleanHex(readString(r, "background", d.background), d.background),
    text: limitText(readString(r, "text", d.text)),
    textColor: cleanHex(readString(r, "textColor", d.textColor), d.textColor),
    font: FONT_IDS.includes(font) ? font : d.font,
    bold: readBool(r, "bold", d.bold),
    appName: readString(r, "appName", d.appName).slice(0, 60),
    themeColor: cleanHex(readString(r, "themeColor", d.themeColor), d.themeColor),
  };
}

export function loadSettings(): Settings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (raw === null) {
      return defaultSettings();
    }
    return pickSettings(JSON.parse(raw));
  } catch {
    return defaultSettings();
  }
}

export function saveSettings(s: Settings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    return;
  }
}

function fontFamily(id: string): string {
  if (id === "serif") {
    return 'Georgia, "Times New Roman", serif' + EMOJI_FONTS;
  }
  if (id === "mono") {
    return 'ui-monospace, Menlo, Consolas, "Courier New", monospace' + EMOJI_FONTS;
  }
  return 'system-ui, "Segoe UI", Roboto, Arial, sans-serif' + EMOJI_FONTS;
}

function roundedPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.arcTo(x + w, y, x + w, y + rad, rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.arcTo(x + w, y + h, x + w - rad, y + h, rad);
  ctx.lineTo(x + rad, y + h);
  ctx.arcTo(x, y + h, x, y + h - rad, rad);
  ctx.lineTo(x, y + rad);
  ctx.arcTo(x, y, x + rad, y, rad);
  ctx.closePath();
}

function shapePath(ctx: CanvasRenderingContext2D, size: number, shape: string): void {
  const radius = shape === "circle" ? size / 2 : shape === "rounded" ? size * 0.22 : 0;
  roundedPath(ctx, 0, 0, size, size, radius);
}

function pictureSize(image: HTMLImageElement): { w: number; h: number } {
  return {
    w: image.naturalWidth > 0 ? image.naturalWidth : 512,
    h: image.naturalHeight > 0 ? image.naturalHeight : 512,
  };
}

function drawPicture(
  ctx: CanvasRenderingContext2D,
  size: number,
  pad: number,
  box: number,
  fit: string,
  image: HTMLImageElement,
): void {
  const dims = pictureSize(image);
  const scale = fit === "cover" ? Math.max(box / dims.w, box / dims.h) : Math.min(box / dims.w, box / dims.h);
  const w = dims.w * scale;
  const h = dims.h * scale;
  const x = (size - w) / 2;
  const y = (size - h) / 2;
  if (fit === "cover") {
    ctx.save();
    ctx.beginPath();
    ctx.rect(pad, pad, box, box);
    ctx.clip();
    ctx.drawImage(image, x, y, w, h);
    ctx.restore();
    return;
  }
  ctx.drawImage(image, x, y, w, h);
}

function drawText(ctx: CanvasRenderingContext2D, size: number, box: number, s: Settings): void {
  const text = limitText(s.text);
  if (text.length === 0) {
    return;
  }
  const count = Array.from(text).length;
  const factor = count === 1 ? 0.8 : count === 2 ? 0.58 : 0.44;
  let px = box * factor;
  const family = fontFamily(s.font);
  const weight = s.bold ? "700" : "400";
  ctx.font = weight + " " + px + "px " + family;
  const width = ctx.measureText(text).width;
  const limit = box * 0.96;
  if (width > limit) {
    px = (px * limit) / width;
    ctx.font = weight + " " + px + "px " + family;
  }
  ctx.fillStyle = s.textColor;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, size / 2, size / 2 + px * 0.04);
}

export function renderIcon(size: number, s: Settings, image?: HTMLImageElement, forApple?: boolean): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx === null) {
    return canvas;
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  const apple = forApple === true;
  const shape = apple ? "square" : s.shape;
  const paintBg = apple ? true : !s.transparent;
  const bgColor = apple && s.transparent ? "#ffffff" : s.background;
  ctx.save();
  shapePath(ctx, size, shape);
  ctx.clip();
  if (paintBg) {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, size, size);
  }
  const pad = size * (s.padding / 100);
  const box = size - pad * 2;
  if (s.source === "text") {
    drawText(ctx, size, box, s);
  } else if (image !== undefined) {
    drawPicture(ctx, size, pad, box, s.fit, image);
  }
  ctx.restore();
  return canvas;
}

function canvasToBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  return new Promise<Uint8Array>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob === null) {
        reject(new Error("png"));
        return;
      }
      blob
        .arrayBuffer()
        .then((buf) => {
          resolve(new Uint8Array(buf));
        })
        .catch(() => {
          reject(new Error("png"));
        });
    }, "image/png");
  });
}

function makeCrcTable(): number[] {
  const table: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) === 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table.push(c >>> 0);
  }
  return table;
}

const CRC_TABLE: number[] = makeCrcTable();

export function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i] ?? 0;
    c = (CRC_TABLE[(c ^ b) & 0xff] ?? 0) ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

export function buildIco(items: IcoItem[]): Uint8Array {
  const count = items.length;
  let total = 6 + 16 * count;
  for (const it of items) {
    total += it.png.length;
  }
  const out = new Uint8Array(total);
  const view = new DataView(out.buffer);
  view.setUint16(0, 0, true);
  view.setUint16(2, 1, true);
  view.setUint16(4, count, true);
  let offset = 6 + 16 * count;
  let index = 0;
  for (const it of items) {
    const at = 6 + 16 * index;
    out[at] = it.size >= 256 ? 0 : it.size;
    out[at + 1] = it.size >= 256 ? 0 : it.size;
    out[at + 2] = 0;
    out[at + 3] = 0;
    view.setUint16(at + 4, 1, true);
    view.setUint16(at + 6, 32, true);
    view.setUint32(at + 8, it.png.length, true);
    view.setUint32(at + 12, offset, true);
    out.set(it.png, offset);
    offset += it.png.length;
    index += 1;
  }
  return out;
}

export function buildZip(entries: ZipEntry[], when: Date): Uint8Array {
  const enc = new TextEncoder();
  const records: ZipRecord[] = [];
  let localSize = 0;
  let centralSize = 0;
  for (const entry of entries) {
    const n = enc.encode(entry.name);
    records.push({ name: n, crc: crc32(entry.bytes), data: entry.bytes, offset: 0 });
    localSize += 30 + n.length + entry.bytes.length;
    centralSize += 46 + n.length;
  }
  const out = new Uint8Array(localSize + centralSize + 22);
  const view = new DataView(out.buffer);
  const year = Math.max(1980, when.getFullYear());
  const dosDate = (year - 1980) * 512 + (when.getMonth() + 1) * 32 + when.getDate();
  const dosTime = when.getHours() * 2048 + when.getMinutes() * 32 + Math.floor(when.getSeconds() / 2);
  let pos = 0;
  for (const r of records) {
    r.offset = pos;
    view.setUint32(pos, 0x04034b50, true);
    view.setUint16(pos + 4, 20, true);
    view.setUint16(pos + 6, 0x0800, true);
    view.setUint16(pos + 8, 0, true);
    view.setUint16(pos + 10, dosTime, true);
    view.setUint16(pos + 12, dosDate, true);
    view.setUint32(pos + 14, r.crc, true);
    view.setUint32(pos + 18, r.data.length, true);
    view.setUint32(pos + 22, r.data.length, true);
    view.setUint16(pos + 26, r.name.length, true);
    view.setUint16(pos + 28, 0, true);
    out.set(r.name, pos + 30);
    out.set(r.data, pos + 30 + r.name.length);
    pos += 30 + r.name.length + r.data.length;
  }
  const centralStart = pos;
  for (const r of records) {
    view.setUint32(pos, 0x02014b50, true);
    view.setUint16(pos + 4, 20, true);
    view.setUint16(pos + 6, 20, true);
    view.setUint16(pos + 8, 0x0800, true);
    view.setUint16(pos + 10, 0, true);
    view.setUint16(pos + 12, dosTime, true);
    view.setUint16(pos + 14, dosDate, true);
    view.setUint32(pos + 16, r.crc, true);
    view.setUint32(pos + 20, r.data.length, true);
    view.setUint32(pos + 24, r.data.length, true);
    view.setUint16(pos + 28, r.name.length, true);
    view.setUint16(pos + 30, 0, true);
    view.setUint16(pos + 32, 0, true);
    view.setUint16(pos + 34, 0, true);
    view.setUint16(pos + 36, 0, true);
    view.setUint32(pos + 38, 0, true);
    view.setUint32(pos + 42, r.offset, true);
    out.set(r.name, pos + 46);
    pos += 46 + r.name.length;
  }
  const centralSizeBytes = pos - centralStart;
  view.setUint32(pos, 0x06054b50, true);
  view.setUint16(pos + 4, 0, true);
  view.setUint16(pos + 6, 0, true);
  view.setUint16(pos + 8, records.length, true);
  view.setUint16(pos + 10, records.length, true);
  view.setUint32(pos + 12, centralSizeBytes, true);
  view.setUint32(pos + 16, centralStart, true);
  view.setUint16(pos + 20, 0, true);
  return out;
}

export function buildManifest(s: Settings): string {
  const name = s.appName.trim().length > 0 ? s.appName.trim() : "My Website";
  const data = {
    name: name,
    short_name: Array.from(name).slice(0, 12).join(""),
    icons: [
      { src: "/android-chrome-192x192.png", sizes: "192x192", type: "image/png" },
      { src: "/android-chrome-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    theme_color: s.themeColor,
    background_color: "#ffffff",
    display: "standalone",
  };
  return JSON.stringify(data, null, 2) + "\n";
}

export function buildHead(s: Settings): string {
  const lines = [
    '<link rel="icon" href="/favicon.ico" sizes="any">',
    '<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">',
    '<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">',
    '<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">',
    '<link rel="manifest" href="/site.webmanifest">',
    '<meta name="theme-color" content="' + s.themeColor + '">',
  ];
  return lines.join("\n") + "\n";
}

export function emptyPack(): Pack {
  return { files: [], zip: new Uint8Array(0) };
}

export async function buildPack(s: Settings, image?: HTMLImageElement): Promise<Pack> {
  const rendered = new Map<number, Uint8Array>();
  for (const spec of PNG_SPECS) {
    const canvas = renderIcon(spec.size, s, image, spec.apple);
    rendered.set(spec.size, await canvasToBytes(canvas));
  }
  const icoItems: IcoItem[] = [];
  for (const px of ICO_SIZES) {
    const data = rendered.get(px);
    if (data !== undefined) {
      icoItems.push({ size: px, png: data });
    }
  }
  const enc = new TextEncoder();
  const files: PackFile[] = [];
  files.push({ name: "favicon.ico", mime: "image/x-icon", bytes: buildIco(icoItems) });
  for (const spec of PNG_SPECS) {
    if (!spec.show) {
      continue;
    }
    const data = rendered.get(spec.size);
    if (data === undefined) {
      continue;
    }
    files.push({ name: spec.name, mime: "image/png", bytes: data });
  }
  files.push({ name: "site.webmanifest", mime: "application/manifest+json", bytes: enc.encode(buildManifest(s)) });
  files.push({ name: "head-snippet.txt", mime: "text/plain", bytes: enc.encode(buildHead(s)) });
  const zip = buildZip(
    files.map((f) => ({ name: f.name, bytes: f.bytes })),
    new Date(),
  );
  return { files: files, zip: zip };
}
