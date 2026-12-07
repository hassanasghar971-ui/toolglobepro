export const MAX_FILE_BYTES = 52428800;
export const MAX_INPUT_PIXELS = 100000000;
export const MAX_WORK_PIXELS = 25000000;
export const PREVIEW_SIDE = 1400;
export const MAX_REGIONS = 200;
export const MAX_HISTORY = 60;
const MIN_SIZE = 0.01;

export const HANDLE_NAMES = ["nw", "n", "ne", "e", "se", "s", "sw", "w"] as const;

export class RedactError extends Error {
  code: string;
  constructor(code: string, message?: string) {
    super(message ?? code);
    this.name = "RedactError";
    this.code = code;
  }
}

export function errorCode(e: unknown): string {
  if (e instanceof RedactError) return e.code;
  return "unknown";
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Region {
  id: number;
  shape: string;
  kind: string;
  x: number;
  y: number;
  w: number;
  h: number;
  strength: number;
  color: string;
}

export interface Defaults {
  kind: string;
  shape: string;
  strength: number;
  color: string;
}

export interface RegionPatch {
  kind?: string;
  shape?: string;
  strength?: number;
  color?: string;
}

export interface LoadedImage {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  origWidth: number;
  origHeight: number;
  scaled: boolean;
}

export interface SampleResult {
  canvas: HTMLCanvasElement;
  regions: Region[];
}

export function defaultDefaults(): Defaults {
  return { kind: "blur", shape: "rect", strength: 60, color: "#000000" };
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

export function pause(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

export function formatBytes(n: number): string {
  if (n < 1024) return n + " B";
  if (n < 1048576) return (n / 1024).toFixed(1) + " KB";
  return (n / 1048576).toFixed(1) + " MB";
}

export function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

export function supportsBlurFilter(): boolean {
  try {
    const c = makeCanvas(2, 2);
    const ctx = c.getContext("2d");
    if (!ctx) return false;
    ctx.filter = "blur(2px)";
    return ctx.filter === "blur(2px)";
  } catch {
    return false;
  }
}

function hasExt(name: string, list: string[]): boolean {
  return list.some((ext) => name.endsWith(ext));
}

export function checkFile(file: File): string {
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  if (hasExt(name, [".heic", ".heif"])) return "heic";
  if (["image/heic", "image/heif"].includes(type)) return "heic";
  if (hasExt(name, [".svg"])) return "svg";
  if (type === "image/svg+xml") return "svg";
  if (hasExt(name, [".pdf"])) return "pdf";
  if (type === "application/pdf") return "pdf";
  if (file.size > MAX_FILE_BYTES) return "toobig";
  if (type !== "" && !type.startsWith("image/")) return "notimage";
  return "";
}

function guessType(name: string): string {
  const n = name.toLowerCase();
  if (n.endsWith(".png")) return "image/png";
  if (n.endsWith(".webp")) return "image/webp";
  if (n.endsWith(".gif")) return "image/gif";
  if (n.endsWith(".bmp")) return "image/bmp";
  if (n.endsWith(".avif")) return "image/avif";
  return "image/jpeg";
}

function readWithReader(file: File): Promise<ArrayBuffer> {
  return new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (result instanceof ArrayBuffer) resolve(result);
      else reject(new RedactError("read"));
    };
    reader.onerror = () => reject(new RedactError("read"));
    reader.readAsArrayBuffer(file);
  });
}

export async function readFileBuffer(file: File): Promise<ArrayBuffer> {
  try {
    return await file.arrayBuffer();
  } catch {
    try {
      return await readWithReader(file);
    } catch {
      await pause(150);
      try {
        return await readWithReader(file);
      } catch {
        throw new RedactError("read");
      }
    }
  }
}

interface Decoded {
  source: CanvasImageSource;
  width: number;
  height: number;
  release: () => void;
}

function decodeWithElement(blob: Blob): Promise<Decoded> {
  return new Promise<Decoded>((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      resolve({
        source: img,
        width: img.naturalWidth,
        height: img.naturalHeight,
        release: () => URL.revokeObjectURL(url),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new RedactError("decode"));
    };
    img.src = url;
  });
}

async function decodeBlob(blob: Blob): Promise<Decoded> {
  if (typeof createImageBitmap === "function") {
    try {
      const bmp = await createImageBitmap(blob);
      return {
        source: bmp,
        width: bmp.width,
        height: bmp.height,
        release: () => bmp.close(),
      };
    } catch {
      /* fall back to an image element */
    }
  }
  return decodeWithElement(blob);
}

export async function loadImageFile(file: File): Promise<LoadedImage> {
  const buffer = await readFileBuffer(file);
  const type = file.type !== "" ? file.type : guessType(file.name);
  const blob = new Blob([buffer as BlobPart], { type });
  const dec = await decodeBlob(blob);
  try {
    const ow = dec.width;
    const oh = dec.height;
    if (ow < 1 || oh < 1) throw new RedactError("decode");
    if (ow * oh > MAX_INPUT_PIXELS) throw new RedactError("toolarge");
    let w = ow;
    let h = oh;
    let scaled = false;
    if (w * h > MAX_WORK_PIXELS) {
      const k = Math.sqrt(MAX_WORK_PIXELS / (w * h));
      w = Math.max(1, Math.floor(w * k));
      h = Math.max(1, Math.floor(h * k));
      scaled = true;
    }
    const canvas = makeCanvas(w, h);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new RedactError("memory");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(dec.source, 0, 0, w, h);
    return { canvas, width: w, height: h, origWidth: ow, origHeight: oh, scaled };
  } finally {
    dec.release();
  }
}

export function makePreviewSource(base: HTMLCanvasElement): HTMLCanvasElement {
  const k = Math.min(1, PREVIEW_SIDE / Math.max(base.width, base.height));
  const w = Math.max(1, Math.round(base.width * k));
  const h = Math.max(1, Math.round(base.height * k));
  const c = makeCanvas(w, h);
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(base, 0, 0, w, h);
  }
  return c;
}

export function regionRect(r: Region, cw: number, ch: number): Rect {
  const x = Math.min(cw - 1, Math.floor(clamp(r.x, 0, 1) * cw));
  const y = Math.min(ch - 1, Math.floor(clamp(r.y, 0, 1) * ch));
  const x2 = Math.min(cw, Math.ceil(clamp(r.x + r.w, 0, 1) * cw));
  const y2 = Math.min(ch, Math.ceil(clamp(r.y + r.h, 0, 1) * ch));
  return { x, y, w: Math.max(1, x2 - x), h: Math.max(1, y2 - y) };
}

function tracePath(ctx: CanvasRenderingContext2D, shape: string, rect: Rect): void {
  ctx.beginPath();
  if (shape === "oval") {
    ctx.ellipse(rect.x + rect.w / 2, rect.y + rect.h / 2, rect.w / 2, rect.h / 2, 0, 0, Math.PI * 2);
  } else {
    ctx.rect(rect.x, rect.y, rect.w, rect.h);
  }
}

function averageColor(ctx: CanvasRenderingContext2D, rect: Rect): string {
  const one = makeCanvas(1, 1);
  const octx = one.getContext("2d");
  if (!octx) return "rgb(128,128,128)";
  octx.drawImage(ctx.canvas, rect.x, rect.y, rect.w, rect.h, 0, 0, 1, 1);
  const d = octx.getImageData(0, 0, 1, 1).data;
  return "rgb(" + String(d[0] ?? 0) + "," + String(d[1] ?? 0) + "," + String(d[2] ?? 0) + ")";
}

function blurRegion(ctx: CanvasRenderingContext2D, rect: Rect, radius: number, hasFilter: boolean): void {
  const cw = ctx.canvas.width;
  const ch = ctx.canvas.height;
  const pad = hasFilter ? Math.ceil(radius * 2) : 0;
  const sx = Math.max(0, rect.x - pad);
  const sy = Math.max(0, rect.y - pad);
  const ex = Math.min(cw, rect.x + rect.w + pad);
  const ey = Math.min(ch, rect.y + rect.h + pad);
  const sw = Math.max(1, ex - sx);
  const sh = Math.max(1, ey - sy);
  const tmp = makeCanvas(sw, sh);
  const tctx = tmp.getContext("2d");
  if (!tctx) return;
  if (hasFilter) {
    tctx.fillStyle = averageColor(ctx, rect);
    tctx.fillRect(0, 0, sw, sh);
    tctx.filter = "blur(" + radius.toFixed(2) + "px)";
    tctx.drawImage(ctx.canvas, sx, sy, sw, sh, 0, 0, sw, sh);
    tctx.filter = "none";
  } else {
    const factor = Math.max(2, Math.round(radius * 1.2));
    const smallW = Math.max(1, Math.round(sw / factor));
    const smallH = Math.max(1, Math.round(sh / factor));
    const small = makeCanvas(smallW, smallH);
    const sctx = small.getContext("2d");
    if (!sctx) return;
    sctx.imageSmoothingQuality = "high";
    sctx.drawImage(ctx.canvas, sx, sy, sw, sh, 0, 0, smallW, smallH);
    tctx.imageSmoothingQuality = "high";
    tctx.drawImage(small, 0, 0, smallW, smallH, 0, 0, sw, sh);
  }
  ctx.drawImage(tmp, 0, 0, sw, sh, sx, sy, sw, sh);
}

function pixelateRegion(ctx: CanvasRenderingContext2D, rect: Rect, block: number): void {
  const bw = Math.max(1, Math.ceil(rect.w / block));
  const bh = Math.max(1, Math.ceil(rect.h / block));
  const tmp = makeCanvas(bw, bh);
  const tctx = tmp.getContext("2d");
  if (!tctx) return;
  tctx.imageSmoothingQuality = "high";
  tctx.drawImage(ctx.canvas, rect.x, rect.y, rect.w, rect.h, 0, 0, bw, bh);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(tmp, 0, 0, bw, bh, rect.x, rect.y, rect.w, rect.h);
  ctx.imageSmoothingEnabled = true;
}

function applyOne(
  ctx: CanvasRenderingContext2D,
  r: Region,
  cw: number,
  ch: number,
  longSide: number,
  hasFilter: boolean,
): void {
  const rect = regionRect(r, cw, ch);
  ctx.save();
  tracePath(ctx, r.shape, rect);
  if (r.kind === "fill") {
    ctx.fillStyle = r.color;
    ctx.fill();
    ctx.restore();
    return;
  }
  ctx.clip();
  if (r.kind === "pixelate") {
    const block = Math.max(4, (r.strength * longSide) / 3000);
    pixelateRegion(ctx, rect, block);
  } else {
    const radius = Math.min(200, Math.max(1, (r.strength * longSide) / 2500));
    blurRegion(ctx, rect, radius, hasFilter);
  }
  ctx.restore();
}

export function drawRegions(ctx: CanvasRenderingContext2D, regions: Region[], hasFilter: boolean): void {
  const cw = ctx.canvas.width;
  const ch = ctx.canvas.height;
  const longSide = Math.max(cw, ch);
  for (const r of regions) {
    applyOne(ctx, r, cw, ch, longSide, hasFilter);
  }
}

export function handlePoint(r: Region, name: string): { x: number; y: number } {
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  const hx = name.includes("w") ? r.x : name.includes("e") ? r.x + r.w : cx;
  const hy = name.includes("n") ? r.y : name.includes("s") ? r.y + r.h : cy;
  return { x: hx, y: hy };
}

export function drawOverlay(
  ctx: CanvasRenderingContext2D,
  regions: Region[],
  selectedId: number,
  unit: number,
): void {
  const cw = ctx.canvas.width;
  const ch = ctx.canvas.height;
  ctx.save();
  for (const r of regions) {
    const rect = regionRect(r, cw, ch);
    const sel = r.id === selectedId;
    tracePath(ctx, r.shape, rect);
    ctx.setLineDash(sel ? [] : [6 * unit, 4 * unit]);
    ctx.lineWidth = 3.5 * unit;
    ctx.strokeStyle = "rgba(0,0,0,0.65)";
    ctx.stroke();
    ctx.lineWidth = 1.8 * unit;
    ctx.strokeStyle = sel ? "#22c55e" : "#ffffff";
    ctx.stroke();
  }
  const chosen = regions.find((r) => r.id === selectedId);
  if (chosen) {
    ctx.setLineDash([]);
    const s = 12 * unit;
    for (const name of HANDLE_NAMES) {
      const p = handlePoint(chosen, name);
      const hx = p.x * cw;
      const hy = p.y * ch;
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#16a34a";
      ctx.lineWidth = 2 * unit;
      ctx.fillRect(hx - s / 2, hy - s / 2, s, s);
      ctx.strokeRect(hx - s / 2, hy - s / 2, s, s);
    }
  }
  ctx.restore();
}

export function fromCorners(base: Region, x1: number, y1: number, x2: number, y2: number): Region {
  const l0 = clamp(Math.min(x1, x2), 0, 1);
  const r0 = clamp(Math.max(x1, x2), 0, 1);
  const t0 = clamp(Math.min(y1, y2), 0, 1);
  const b0 = clamp(Math.max(y1, y2), 0, 1);
  const w = Math.max(r0 - l0, MIN_SIZE);
  const h = Math.max(b0 - t0, MIN_SIZE);
  return { ...base, x: Math.min(l0, 1 - w), y: Math.min(t0, 1 - h), w, h };
}

export function makeRegion(id: number, d: Defaults, x1: number, y1: number, x2: number, y2: number): Region {
  const base: Region = {
    id,
    shape: d.shape,
    kind: d.kind,
    x: 0,
    y: 0,
    w: 0,
    h: 0,
    strength: d.strength,
    color: d.color,
  };
  return fromCorners(base, x1, y1, x2, y2);
}

export function moveRegion(start: Region, dx: number, dy: number): Region {
  return {
    ...start,
    x: clamp(start.x + dx, 0, 1 - start.w),
    y: clamp(start.y + dy, 0, 1 - start.h),
  };
}

export function resizeRegion(start: Region, handle: string, dx: number, dy: number): Region {
  let left = start.x;
  let right = start.x + start.w;
  let top = start.y;
  let bottom = start.y + start.h;
  if (handle.includes("w")) left += dx;
  if (handle.includes("e")) right += dx;
  if (handle.includes("n")) top += dy;
  if (handle.includes("s")) bottom += dy;
  return fromCorners(start, left, top, right, bottom);
}

export function insideRegion(r: Region, nx: number, ny: number): boolean {
  if (r.shape === "oval") {
    const ex = (nx - (r.x + r.w / 2)) / (r.w / 2);
    const ey = (ny - (r.y + r.h / 2)) / (r.h / 2);
    return ex * ex + ey * ey <= 1;
  }
  return nx >= r.x && nx <= r.x + r.w && ny >= r.y && ny <= r.y + r.h;
}

export function hitRegion(list: Region[], nx: number, ny: number): number {
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const r = list[i];
    if (r && insideRegion(r, nx, ny)) return r.id;
  }
  return 0;
}

export function hitHandle(
  r: Region,
  px: number,
  py: number,
  cssW: number,
  cssH: number,
  tol: number,
): string {
  const smallSide = Math.min(r.w * cssW, r.h * cssH);
  const reach = Math.min(tol, Math.max(8, smallSide / 3));
  let best = "";
  let bestD = reach * reach;
  for (const name of HANDLE_NAMES) {
    const p = handlePoint(r, name);
    const dx = p.x * cssW - px;
    const dy = p.y * cssH - py;
    const d = dx * dx + dy * dy;
    if (d <= bestD) {
      best = name;
      bestD = d;
    }
  }
  return best;
}

export function autoFormat(type: string): string {
  if (type === "image/png") return "png";
  if (type === "image/webp") return "webp";
  return "jpeg";
}

export function formatMime(format: string): string {
  if (format === "png") return "image/png";
  if (format === "webp") return "image/webp";
  return "image/jpeg";
}

export function extForType(type: string): string {
  if (type === "image/png") return "png";
  if (type === "image/webp") return "webp";
  return "jpg";
}

export function baseName(name: string): string {
  const dot = name.lastIndexOf(".");
  const stem = dot > 0 ? name.slice(0, dot) : name;
  const clean = stem
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+/, "")
    .replace(/-+$/, "");
  return clean !== "" ? clean.slice(0, 60) : "photo";
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality: number): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new RedactError("encode"));
      },
      mime,
      quality,
    );
  });
}

export async function renderOutput(
  base: HTMLCanvasElement,
  regions: Region[],
  format: string,
  quality: number,
  hasFilter: boolean,
): Promise<Blob> {
  const out = makeCanvas(base.width, base.height);
  const ctx = out.getContext("2d");
  if (!ctx) throw new RedactError("memory");
  if (format === "jpeg") {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, out.width, out.height);
  }
  ctx.drawImage(base, 0, 0);
  drawRegions(ctx, regions, hasFilter);
  try {
    return await canvasToBlob(out, formatMime(format), clamp(quality, 40, 100) / 100);
  } finally {
    out.width = 1;
    out.height = 1;
  }
}

function sampleRegion(
  kind: string,
  shape: string,
  strength: number,
  px: number,
  py: number,
  pw: number,
  ph: number,
  w: number,
  h: number,
): Region {
  return {
    id: 0,
    shape,
    kind,
    x: px / w,
    y: py / h,
    w: pw / w,
    h: ph / h,
    strength,
    color: "#000000",
  };
}

export function makeSample(): SampleResult {
  const w = 1200;
  const h = 760;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext("2d");
  const regions = [] as Region[];
  if (!ctx) return { canvas, regions };
  ctx.fillStyle = "#e2e8f0";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(60, 60, 1080, 640);
  ctx.fillStyle = "#1d4ed8";
  ctx.fillRect(60, 60, 1080, 90);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 40px sans-serif";
  ctx.textBaseline = "middle";
  ctx.fillText("SAMPLE ID CARD (NOT REAL)", 100, 105);
  ctx.fillStyle = "#fcd9b6";
  ctx.beginPath();
  ctx.arc(260, 330, 120, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1f2937";
  ctx.beginPath();
  ctx.arc(220, 300, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(300, 300, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#1f2937";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(260, 350, 50, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 46px sans-serif";
  ctx.fillText("Jane Sample", 470, 250);
  ctx.font = "40px sans-serif";
  ctx.fillText("ID No: 4210-1234567-8", 470, 340);
  ctx.fillText("Address: 12 Example Street", 470, 430);
  ctx.fillText("Phone: +00 123 4567890", 470, 520);
  ctx.fillStyle = "#475569";
  ctx.font = "32px sans-serif";
  ctx.fillText("Made in your browser. Nothing here is real.", 100, 650);
  regions.push(sampleRegion("blur", "oval", 60, 105, 175, 310, 310, w, h));
  regions.push(sampleRegion("fill", "rect", 60, 455, 300, 640, 80, w, h));
  regions.push(sampleRegion("pixelate", "rect", 55, 455, 390, 640, 80, w, h));
  return { canvas, regions };
}

interface FaceBox {
  boundingBox: { x: number; y: number; width: number; height: number };
}

interface FaceDetectorLike {
  detect: (image: CanvasImageSource) => Promise<FaceBox[]>;
}

interface FaceDetectorCtor {
  new (options?: object): FaceDetectorLike;
}

export function faceDetectorSupported(): boolean {
  return typeof window !== "undefined" && "FaceDetector" in window;
}

export async function detectFaces(source: HTMLCanvasElement): Promise<Rect[]> {
  const holder = window as unknown as { FaceDetector?: FaceDetectorCtor };
  const Ctor = holder.FaceDetector;
  if (!Ctor) return [];
  const detector = new Ctor({ fastMode: false, maxDetectedFaces: 30 });
  const faces = await detector.detect(source);
  return faces.map((f) => {
    const b = f.boundingBox;
    const padX = b.width * 0.25;
    const padY = b.height * 0.3;
    const x = clamp((b.x - padX) / source.width, 0, 1);
    const y = clamp((b.y - padY) / source.height, 0, 1);
    const x2 = clamp((b.x + b.width + padX) / source.width, 0, 1);
    const y2 = clamp((b.y + b.height + padY) / source.height, 0, 1);
    return { x, y, w: Math.max(0.01, x2 - x), h: Math.max(0.01, y2 - y) };
  });
}
