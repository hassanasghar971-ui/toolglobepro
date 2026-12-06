export const MAX_FILE_BYTES = 50 * 1024 * 1024;
export const MAX_INPUT_PIXELS = 100000000;
export const MAX_OUT_SIDE = 8192;
export const MAX_OUT_PIXELS = 50000000;
export const DEFAULT_QUALITY = 90;
export const HISTORY_LIMIT = 50;

export type CropRect = { x: number; y: number; w: number; h: number };
export type AspectOption = { id: string; label: string; w: number; h: number };
export type CropPreset = { id: string; label: string; group: string; w: number; h: number };

export const ASPECTS: AspectOption[] = [
  { id: "free", label: "Free", w: 0, h: 0 },
  { id: "original", label: "Original", w: 0, h: 0 },
  { id: "1:1", label: "1:1 Square", w: 1, h: 1 },
  { id: "4:5", label: "4:5", w: 4, h: 5 },
  { id: "5:4", label: "5:4", w: 5, h: 4 },
  { id: "3:4", label: "3:4", w: 3, h: 4 },
  { id: "4:3", label: "4:3", w: 4, h: 3 },
  { id: "2:3", label: "2:3", w: 2, h: 3 },
  { id: "3:2", label: "3:2", w: 3, h: 2 },
  { id: "16:9", label: "16:9", w: 16, h: 9 },
  { id: "9:16", label: "9:16", w: 9, h: 16 },
  { id: "3:1", label: "3:1", w: 3, h: 1 },
  { id: "custom", label: "Custom", w: 0, h: 0 },
];

export const PRESETS: CropPreset[] = [
  { id: "ig-square", label: "Instagram square 1080x1080", group: "Social media", w: 1080, h: 1080 },
  { id: "ig-portrait", label: "Instagram portrait 1080x1350", group: "Social media", w: 1080, h: 1350 },
  { id: "story", label: "Story, Reel, TikTok 1080x1920", group: "Social media", w: 1080, h: 1920 },
  { id: "profile", label: "Profile picture 500x500", group: "Social media", w: 500, h: 500 },
  { id: "fb-cover", label: "Facebook cover 820x312", group: "Social media", w: 820, h: 312 },
  { id: "x-header", label: "X header 1500x500", group: "Social media", w: 1500, h: 500 },
  { id: "li-banner", label: "LinkedIn banner 1584x396", group: "Social media", w: 1584, h: 396 },
  { id: "yt-thumb", label: "YouTube thumbnail 1280x720", group: "Web and video", w: 1280, h: 720 },
  { id: "og", label: "Link preview image 1200x630", group: "Web and video", w: 1200, h: 630 },
  { id: "icon", label: "App icon 512x512", group: "Web and video", w: 512, h: 512 },
];

const SUPPORTED_TYPES: string[] = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/bmp",
  "image/avif",
  "image/heic",
  "image/heif",
];

const SUPPORTED_EXT: string[] = [".jpg", ".jpeg", ".png", ".webp", ".gif", ".bmp", ".avif", ".heic", ".heif"];

export function clamp(n: number, lo: number, hi: number) {
  return Math.min(Math.max(n, lo), hi);
}

export function parseNum(text: string, fallback: number) {
  const n = parseFloat(text);
  return Number.isFinite(n) ? n : fallback;
}

export function isSupportedImage(type: string, name: string) {
  const t = type.toLowerCase();
  if (t.includes("svg")) return false;
  if (SUPPORTED_TYPES.includes(t)) return true;
  const n = name.toLowerCase();
  return SUPPORTED_EXT.some((e) => n.endsWith(e));
}

export function baseName(name: string) {
  const dot = name.lastIndexOf(".");
  const raw = dot > 0 ? name.slice(0, dot) : name;
  const clean = raw.replace(/[^a-zA-Z0-9_ -]+/g, "").trim().replace(/\s+/g, "-");
  return clean === "" ? "image" : clean.slice(0, 60);
}

export function transformedSize(iw: number, ih: number, rot: number) {
  return rot % 2 === 1 ? { w: ih, h: iw } : { w: iw, h: ih };
}

export function sameRect(a: CropRect, b: CropRect) {
  return a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;
}

export function normalizeRect(r: CropRect, tw: number, th: number) {
  const w = clamp(Math.round(r.w), 1, tw);
  const h = clamp(Math.round(r.h), 1, th);
  const x = clamp(Math.round(r.x), 0, tw - w);
  const y = clamp(Math.round(r.y), 0, th - h);
  return { x: x, y: y, w: w, h: h };
}

export function aspectValue(id: string, customW: number, customH: number, tw: number, th: number) {
  if (id === "original") return th > 0 ? tw / th : 0;
  if (id === "custom") return customW > 0 && customH > 0 ? customW / customH : 0;
  const found = ASPECTS.find((a) => a.id === id);
  if (found && found.w > 0 && found.h > 0) return found.w / found.h;
  return 0;
}

export function rectForAspect(tw: number, th: number, aspect: number) {
  if (!(aspect > 0)) return { x: 0, y: 0, w: tw, h: th };
  let w = tw;
  let h = w / aspect;
  if (h > th) {
    h = th;
    w = h * aspect;
  }
  return normalizeRect({ x: (tw - w) / 2, y: (th - h) / 2, w: w, h: h }, tw, th);
}

export function fitInside(r: CropRect, aspect: number, tw: number, th: number) {
  let w = Math.min(r.w, tw);
  let h = Math.min(r.h, th);
  if (aspect > 0) {
    w = Math.min(w, th * aspect);
    h = w / aspect;
  }
  return normalizeRect({ x: r.x, y: r.y, w: w, h: h }, tw, th);
}

export function moveRect(start: CropRect, dx: number, dy: number, tw: number, th: number) {
  return {
    x: clamp(start.x + dx, 0, tw - start.w),
    y: clamp(start.y + dy, 0, th - start.h),
    w: start.w,
    h: start.h,
  };
}

function minSide(tw: number, th: number) {
  return Math.max(1, Math.min(16, Math.floor(Math.min(tw, th) / 2)));
}

export function scaleRect(r: CropRect, factor: number, aspect: number, tw: number, th: number) {
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  const min = minSide(tw, th);
  let w = clamp(r.w * factor, min, tw);
  let h = clamp(r.h * factor, min, th);
  if (aspect > 0) {
    w = clamp(r.w * factor, min, Math.min(tw, th * aspect));
    h = w / aspect;
  }
  return normalizeRect({ x: cx - w / 2, y: cy - h / 2, w: w, h: h }, tw, th);
}

export function resizeRect(
  start: CropRect,
  mode: string,
  dx: number,
  dy: number,
  aspect: number,
  tw: number,
  th: number
) {
  const min = minSide(tw, th);
  const hasW = mode.includes("w");
  const hasE = mode.includes("e");
  const hasN = mode.includes("n");
  const hasS = mode.includes("s");
  if (!(aspect > 0)) {
    let l = start.x;
    let r = start.x + start.w;
    let t = start.y;
    let b = start.y + start.h;
    if (hasW) l = clamp(l + dx, 0, r - min);
    if (hasE) r = clamp(r + dx, l + min, tw);
    if (hasN) t = clamp(t + dy, 0, b - min);
    if (hasS) b = clamp(b + dy, t + min, th);
    return { x: l, y: t, w: r - l, h: b - t };
  }
  const corner = (hasW ? 1 : 0) + (hasE ? 1 : 0) + (hasN ? 1 : 0) + (hasS ? 1 : 0) === 2;
  const minW = Math.max(min, min * aspect);
  if (corner) {
    const ax = hasE ? start.x : start.x + start.w;
    const ay = hasS ? start.y : start.y + start.h;
    const availW = hasE ? tw - ax : ax;
    const availH = hasS ? th - ay : ay;
    const maxW = Math.min(availW, availH * aspect);
    const wFromX = start.w + (hasE ? dx : -dx);
    const wFromY = (start.h + (hasS ? dy : -dy)) * aspect;
    const pick = Math.abs(wFromX - start.w) >= Math.abs(wFromY - start.w) ? wFromX : wFromY;
    const w = clamp(pick, Math.min(minW, maxW), maxW);
    const h = w / aspect;
    return { x: hasE ? ax : ax - w, y: hasS ? ay : ay - h, w: w, h: h };
  }
  if (hasE || hasW) {
    const ax = hasE ? start.x : start.x + start.w;
    const availW = hasE ? tw - ax : ax;
    const maxW = Math.min(availW, th * aspect);
    const w = clamp(start.w + (hasE ? dx : -dx), Math.min(minW, maxW), maxW);
    const h = w / aspect;
    const cy = start.y + start.h / 2;
    return { x: hasE ? ax : ax - w, y: clamp(cy - h / 2, 0, th - h), w: w, h: h };
  }
  const ay = hasS ? start.y : start.y + start.h;
  const availH = hasS ? th - ay : ay;
  const maxH = Math.min(availH, tw / aspect);
  const h = clamp(start.h + (hasS ? dy : -dy), Math.min(min, maxH), maxH);
  const w = h * aspect;
  const cx = start.x + start.w / 2;
  return { x: clamp(cx - w / 2, 0, tw - w), y: hasS ? ay : ay - h, w: w, h: h };
}

export function planOutput(crop: CropRect, outWidth: number, targetW: number, targetH: number) {
  if (targetW > 0 && targetH > 0) return { w: targetW, h: targetH };
  if (outWidth > 0) {
    return { w: outWidth, h: Math.max(1, Math.round((outWidth * crop.h) / crop.w)) };
  }
  return { w: crop.w, h: crop.h };
}

export function outputProblem(w: number, h: number) {
  if (Math.max(w, h) > MAX_OUT_SIDE) {
    return "The output would be wider or taller than 8192 px. Choose a smaller output width.";
  }
  if (w * h > MAX_OUT_PIXELS) {
    return "The output would be over 50 megapixels. Choose a smaller output width.";
  }
  return "";
}

export function resolveFormat(fmt: string, type: string) {
  if (fmt !== "same") return fmt;
  const t = type.toLowerCase();
  if (t.includes("png")) return "png";
  if (t.includes("webp")) return "webp";
  return "jpeg";
}

export function mimeFor(fmt: string) {
  if (fmt === "jpeg") return "image/jpeg";
  if (fmt === "webp") return "image/webp";
  return "image/png";
}

export function extFor(mime: string) {
  if (mime === "image/jpeg") return "jpg";
  if (mime === "image/webp") return "webp";
  return "png";
}

export function fmtLabel(fmt: string) {
  if (fmt === "jpeg") return "JPG";
  if (fmt === "webp") return "WebP";
  return "PNG";
}

export function loadImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("decode"));
    img.src = url;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality: number) {
  return new Promise<Blob>((resolve) => {
    canvas.toBlob((b) => resolve(b ?? new Blob([])), mime, quality);
  });
}

function paintBackground(ctx: CanvasRenderingContext2D, w: number, h: number, color: string) {
  ctx.save();
  ctx.globalCompositeOperation = "destination-over";
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

export type RenderParams = {
  crop: CropRect;
  rot: number;
  flipX: boolean;
  flipY: boolean;
  outW: number;
  outH: number;
  shape: string;
  fmt: string;
  quality: number;
  bg: string;
};

export async function renderCrop(img: HTMLImageElement, p: RenderParams) {
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const tsz = transformedSize(iw, ih, p.rot);
  const canvas = document.createElement("canvas");
  canvas.width = p.outW;
  canvas.height = p.outH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.save();
  ctx.scale(p.outW / p.crop.w, p.outH / p.crop.h);
  ctx.translate(-p.crop.x, -p.crop.y);
  ctx.translate(tsz.w / 2, tsz.h / 2);
  ctx.rotate((p.rot * Math.PI) / 2);
  ctx.scale(p.flipX ? -1 : 1, p.flipY ? -1 : 1);
  ctx.drawImage(img, -iw / 2, -ih / 2);
  ctx.restore();
  if (p.shape === "circle") {
    ctx.save();
    ctx.globalCompositeOperation = "destination-in";
    ctx.beginPath();
    ctx.ellipse(p.outW / 2, p.outH / 2, p.outW / 2, p.outH / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  let mime = mimeFor(p.fmt);
  if (mime === "image/jpeg") paintBackground(ctx, p.outW, p.outH, p.bg);
  let blob = await canvasToBlob(canvas, mime, p.quality / 100);
  let fellBack = false;
  if (mime === "image/webp" && blob.type !== "image/webp") {
    fellBack = true;
    if (p.shape === "circle") {
      mime = "image/png";
    } else {
      mime = "image/jpeg";
      paintBackground(ctx, p.outW, p.outH, p.bg);
    }
    blob = await canvasToBlob(canvas, mime, p.quality / 100);
  }
  canvas.width = 0;
  canvas.height = 0;
  if (blob.size === 0) throw new Error("encode");
  return { blob: blob, mime: mime, fellBack: fellBack };
}
