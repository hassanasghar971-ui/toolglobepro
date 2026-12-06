export const MAX_FILES = 50;
export const MAX_FILE_BYTES = 50 * 1024 * 1024;
export const MAX_TOTAL_BYTES = 300 * 1024 * 1024;
export const MAX_INPUT_PIXELS = 100000000;
export const MAX_OUT_PIXELS = 50000000;
export const MAX_LOGO_BYTES = 10 * 1024 * 1024;
export const PREVIEW_SIDE = 900;

export type WmSettings = {
  kind: string;
  text: string;
  font: string;
  bold: boolean;
  italic: boolean;
  color: string;
  shadow: boolean;
  placement: string;
  posX: number;
  posY: number;
  size: number;
  opacity: number;
  rotation: number;
  margin: number;
  gap: number;
  fmt: string;
  quality: number;
};

export const DEFAULT_SETTINGS: WmSettings = {
  kind: "text",
  text: "\u00a9 {year} Your Name",
  font: "sans",
  bold: true,
  italic: false,
  color: "#ffffff",
  shadow: true,
  placement: "br",
  posX: 50,
  posY: 50,
  size: 5,
  opacity: 80,
  rotation: 0,
  margin: 3,
  gap: 80,
  fmt: "same",
  quality: 90,
};

export const PRESETS = [
  { id: "credit", label: "Corner credit", placement: "br", size: 4, opacity: 85, rotation: 0, margin: 3, gap: 80, shadow: true },
  { id: "banner", label: "Bottom centre", placement: "bc", size: 5, opacity: 75, rotation: 0, margin: 2, gap: 80, shadow: true },
  { id: "stamp", label: "Centre stamp", placement: "mc", size: 12, opacity: 35, rotation: -20, margin: 3, gap: 80, shadow: false },
  { id: "pattern", label: "Diagonal pattern", placement: "tile", size: 5, opacity: 22, rotation: -30, margin: 3, gap: 80, shadow: false },
] as const;

export function clamp(v: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, v));
}

function pickStr(v: unknown, allowed: string[], fb: string) {
  return typeof v === "string" && allowed.includes(v) ? v : fb;
}

function pickNum(v: unknown, lo: number, hi: number, fb: number) {
  return typeof v === "number" && Number.isFinite(v) ? clamp(Math.round(v), lo, hi) : fb;
}

function pickBool(v: unknown, fb: boolean) {
  return typeof v === "boolean" ? v : fb;
}

export function sanitizeSettings(raw: unknown): WmSettings {
  const d = DEFAULT_SETTINGS;
  if (typeof raw !== "object") return d;
  if (raw === null) return d;
  const r = raw as Record<string, unknown>;
  const color = typeof r.color === "string" && /^#[0-9a-fA-F]{6}$/.test(r.color) ? r.color : d.color;
  return {
    kind: "text",
    text: typeof r.text === "string" ? r.text.slice(0, 200) : d.text,
    font: pickStr(r.font, ["sans", "serif", "mono", "hand"], d.font),
    bold: pickBool(r.bold, d.bold),
    italic: pickBool(r.italic, d.italic),
    color: color,
    shadow: pickBool(r.shadow, d.shadow),
    placement: pickStr(r.placement, ["tl", "tc", "tr", "ml", "mc", "mr", "bl", "bc", "br", "tile", "custom"], d.placement),
    posX: pickNum(r.posX, 0, 100, d.posX),
    posY: pickNum(r.posY, 0, 100, d.posY),
    size: pickNum(r.size, 1, 100, d.size),
    opacity: pickNum(r.opacity, 5, 100, d.opacity),
    rotation: pickNum(r.rotation, -90, 90, d.rotation),
    margin: pickNum(r.margin, 0, 20, d.margin),
    gap: pickNum(r.gap, 0, 200, d.gap),
    fmt: pickStr(r.fmt, ["same", "jpg", "png", "webp"], d.fmt),
    quality: pickNum(r.quality, 40, 100, d.quality),
  };
}

const IMAGE_EXTS = ["jpg", "jpeg", "png", "webp", "gif", "bmp", "avif", "heic", "heif"];

export function isSupportedImage(name: string, type: string) {
  if (type.indexOf("svg") >= 0) return false;
  if (type.indexOf("image/") === 0) return true;
  const dot = name.lastIndexOf(".");
  const ext = dot >= 0 ? name.slice(dot + 1).toLowerCase() : "";
  return IMAGE_EXTS.includes(ext);
}

export function baseName(name: string) {
  const dot = name.lastIndexOf(".");
  const stem = dot > 0 ? name.slice(0, dot) : name;
  return stem === "" ? "photo" : stem;
}

export function uniqueName(name: string, used: string[]) {
  if (!used.includes(name)) return name;
  const dot = name.lastIndexOf(".");
  const stem = dot > 0 ? name.slice(0, dot) : name;
  const ext = dot > 0 ? name.slice(dot) : "";
  let n = 2;
  while (used.includes(stem + "-" + n + ext)) n++;
  return stem + "-" + n + ext;
}

export function fmtLabel(fmt: string) {
  if (fmt === "jpg") return "JPG";
  if (fmt === "png") return "PNG";
  if (fmt === "webp") return "WebP";
  return "same format as each photo";
}

export function mimeFor(fmt: string, srcType: string) {
  if (fmt === "jpg") return "image/jpeg";
  if (fmt === "png") return "image/png";
  if (fmt === "webp") return "image/webp";
  if (srcType.indexOf("png") >= 0) return "image/png";
  if (srcType.indexOf("gif") >= 0) return "image/png";
  if (srcType.indexOf("webp") >= 0) return "image/webp";
  return "image/jpeg";
}

export function extFor(mime: string) {
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  return "jpg";
}

export function planOutput(w: number, h: number) {
  const px = w * h;
  const k = px > MAX_OUT_PIXELS ? Math.sqrt(MAX_OUT_PIXELS / px) : 1;
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)), scaled: k < 1 };
}

export function pause(ms: number) {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

function readWithReader(file: Blob) {
  return new Promise<ArrayBuffer>((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => {
      if (fr.result instanceof ArrayBuffer) resolve(fr.result);
      else reject(new Error("read"));
    };
    fr.onerror = () => reject(new Error("read"));
    fr.readAsArrayBuffer(file);
  });
}

export async function readFileBytes(file: File) {
  try {
    return await file.arrayBuffer();
  } catch {
  }
  try {
    return await readWithReader(file);
  } catch {
  }
  await pause(300);
  try {
    return await file.slice(0, file.size).arrayBuffer();
  } catch {
  }
  throw new Error("read");
}

export function loadImage(blob: Blob) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      if (img.naturalWidth * img.naturalHeight > MAX_INPUT_PIXELS) reject(new Error("pixels"));
      else resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("decode"));
    };
    img.src = url;
  });
}

export function fontCss(id: string) {
  if (id === "serif") return "Georgia, 'Times New Roman', serif";
  if (id === "mono") return "'Courier New', Courier, monospace";
  if (id === "hand") return "'Brush Script MT', 'Segoe Script', cursive";
  return "Arial, Helvetica, sans-serif";
}

export function expandText(t: string) {
  const d = new Date();
  const y = String(d.getFullYear());
  const mm = String(d.getMonth() + 1);
  const dd = String(d.getDate());
  const iso = y + "-" + (mm.length < 2 ? "0" + mm : mm) + "-" + (dd.length < 2 ? "0" + dd : dd);
  return t.split("{year}").join(y).split("{date}").join(iso);
}

export function buildMark(s: WmSettings, outW: number, outH: number, logo?: HTMLImageElement) {
  const base = Math.min(outW, outH);
  if (s.kind === "logo") {
    if (!logo) return undefined;
    const lw = logo.naturalWidth;
    const lh = logo.naturalHeight;
    if (!(lw > 0)) return undefined;
    if (!(lh > 0)) return undefined;
    const w = Math.min(8192, Math.max(4, Math.round((outW * s.size) / 100)));
    const h = Math.max(4, Math.round((w * lh) / lw));
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    if (!ctx) return undefined;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(logo, 0, 0, w, h);
    return c;
  }
  const lines = expandText(s.text)
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0)
    .slice(0, 4);
  if (lines.length === 0) return undefined;
  const px = Math.max(6, Math.round((base * s.size) / 100));
  const font = (s.italic ? "italic " : "") + (s.bold ? "700 " : "400 ") + px + "px " + fontCss(s.font);
  const meas = document.createElement("canvas").getContext("2d");
  if (!meas) return undefined;
  meas.font = font;
  let widest = 1;
  lines.forEach((line) => {
    widest = Math.max(widest, meas.measureText(line).width);
  });
  const pad = Math.ceil(px * 0.3);
  const lineH = Math.round(px * 1.25);
  const w = Math.min(8192, Math.ceil(widest) + pad * 2);
  const h = Math.min(8192, lineH * lines.length + pad * 2);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) return undefined;
  ctx.font = font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = s.color;
  if (s.shadow) {
    ctx.shadowColor = "rgba(0,0,0,0.55)";
    ctx.shadowBlur = Math.max(1, px * 0.08);
    ctx.shadowOffsetX = px * 0.04;
    ctx.shadowOffsetY = px * 0.04;
  }
  lines.forEach((line, i) => {
    ctx.fillText(line, w / 2, pad + lineH * i + lineH / 2);
  });
  return c;
}

export function drawWatermarked(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  outW: number,
  outH: number,
  s: WmSettings,
  jpegBg: boolean,
  logo?: HTMLImageElement,
  noMark?: boolean
) {
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  if (jpegBg) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, outW, outH);
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, outW, outH);
  if (noMark === true) return;
  const mark = buildMark(s, outW, outH, logo);
  if (!mark) return;
  const alpha = clamp(s.opacity / 100, 0.02, 1);
  const ang = (s.rotation * Math.PI) / 180;
  if (s.placement === "tile") {
    const gapF = 1 + s.gap / 100;
    let stepX = mark.width * gapF;
    let stepY = mark.height * gapF;
    const diag = Math.hypot(outW, outH);
    let cols = Math.ceil(diag / stepX) + 2;
    let rows = Math.ceil(diag / stepY) + 2;
    if (cols * rows > 2500) {
      const f = Math.sqrt((cols * rows) / 2500);
      stepX = stepX * f;
      stepY = stepY * f;
      cols = Math.ceil(diag / stepX) + 2;
      rows = Math.ceil(diag / stepY) + 2;
    }
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(outW / 2, outH / 2);
    ctx.rotate(ang);
    for (let r = 0; r < rows; r++) {
      const y = (r - rows / 2) * stepY;
      const shift = r % 2 === 0 ? 0 : stepX / 2;
      for (let c = 0; c < cols; c++) {
        const x = (c - cols / 2) * stepX + shift;
        ctx.drawImage(mark, x - mark.width / 2, y - mark.height / 2);
      }
    }
    ctx.restore();
    return;
  }
  const cosA = Math.abs(Math.cos(ang));
  const sinA = Math.abs(Math.sin(ang));
  const bw = mark.width * cosA + mark.height * sinA;
  const bh = mark.width * sinA + mark.height * cosA;
  const m = (s.margin / 100) * Math.min(outW, outH);
  let cx = outW / 2;
  let cy = outH / 2;
  if (s.placement === "custom") {
    cx = (outW * s.posX) / 100;
    cy = (outH * s.posY) / 100;
  } else {
    const row = s.placement.charAt(0);
    const col = s.placement.charAt(1);
    if (col === "l") cx = m + bw / 2;
    else if (col === "r") cx = outW - m - bw / 2;
    if (row === "t") cy = m + bh / 2;
    else if (row === "b") cy = outH - m - bh / 2;
  }
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  ctx.rotate(ang);
  ctx.drawImage(mark, -mark.width / 2, -mark.height / 2);
  ctx.restore();
}

export function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality: number) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error("encode"));
      },
      mime,
      quality / 100
    );
  });
}

export async function renderBlob(img: HTMLImageElement, s: WmSettings, srcType: string, logo?: HTMLImageElement) {
  const plan = planOutput(img.naturalWidth, img.naturalHeight);
  const mime = mimeFor(s.fmt, srcType);
  const canvas = document.createElement("canvas");
  drawWatermarked(canvas, img, plan.w, plan.h, s, mime === "image/jpeg", logo);
  let blob = undefined as unknown as Blob;
  let ok = true;
  try {
    blob = await canvasToBlob(canvas, mime, s.quality);
  } catch {
    ok = false;
  }
  let outMime = mime;
  if (!(ok && blob.type === mime)) {
    if (mime === "image/png") throw new Error("encode");
    drawWatermarked(canvas, img, plan.w, plan.h, s, true, logo);
    blob = await canvasToBlob(canvas, "image/jpeg", s.quality);
    outMime = "image/jpeg";
  }
  if (blob.size === 0) throw new Error("encode");
  canvas.width = 1;
  canvas.height = 1;
  return { blob: blob, mime: outMime, ext: extFor(outMime), w: plan.w, h: plan.h };
}

function makeCrcTable() {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    t[n] = c >>> 0;
  }
  return t;
}

const CRC_TABLE = makeCrcTable();

function crc32(bytes: Uint8Array) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = (CRC_TABLE[(c ^ (bytes[i] ?? 0)) & 255] ?? 0) ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

export type ZipEntry = { name: string; bytes: Uint8Array };

export function buildZip(entries: ZipEntry[]) {
  const parts = [] as BlobPart[];
  const central = [] as BlobPart[];
  const enc = new TextEncoder();
  const now = new Date();
  const dosTime = now.getHours() * 2048 + now.getMinutes() * 32 + Math.floor(now.getSeconds() / 2);
  const dosDate = (now.getFullYear() - 1980) * 512 + (now.getMonth() + 1) * 32 + now.getDate();
  let offset = 0;
  let centralSize = 0;
  entries.forEach((e) => {
    const nameBytes = enc.encode(e.name);
    const len = e.bytes.length;
    const crc = crc32(e.bytes);
    const lhBuf = new ArrayBuffer(30);
    const lh = new DataView(lhBuf);
    lh.setUint32(0, 0x04034b50, true);
    lh.setUint16(4, 20, true);
    lh.setUint16(6, 2048, true);
    lh.setUint16(8, 0, true);
    lh.setUint16(10, dosTime, true);
    lh.setUint16(12, dosDate, true);
    lh.setUint32(14, crc, true);
    lh.setUint32(18, len, true);
    lh.setUint32(22, len, true);
    lh.setUint16(26, nameBytes.length, true);
    lh.setUint16(28, 0, true);
    parts.push(lhBuf);
    parts.push(nameBytes as BlobPart);
    parts.push(e.bytes as BlobPart);
    const chBuf = new ArrayBuffer(46);
    const ch = new DataView(chBuf);
    ch.setUint32(0, 0x02014b50, true);
    ch.setUint16(4, 20, true);
    ch.setUint16(6, 20, true);
    ch.setUint16(8, 2048, true);
    ch.setUint16(10, 0, true);
    ch.setUint16(12, dosTime, true);
    ch.setUint16(14, dosDate, true);
    ch.setUint32(16, crc, true);
    ch.setUint32(20, len, true);
    ch.setUint32(24, len, true);
    ch.setUint16(28, nameBytes.length, true);
    ch.setUint16(30, 0, true);
    ch.setUint16(32, 0, true);
    ch.setUint16(34, 0, true);
    ch.setUint16(36, 0, true);
    ch.setUint32(38, 0, true);
    ch.setUint32(42, offset, true);
    central.push(chBuf);
    central.push(nameBytes as BlobPart);
    offset += 30 + nameBytes.length + len;
    centralSize += 46 + nameBytes.length;
  });
  const endBuf = new ArrayBuffer(22);
  const end = new DataView(endBuf);
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(4, 0, true);
  end.setUint16(6, 0, true);
  end.setUint16(8, entries.length, true);
  end.setUint16(10, entries.length, true);
  end.setUint32(12, centralSize, true);
  end.setUint32(16, offset, true);
  end.setUint16(20, 0, true);
  return new Blob(parts.concat(central, [endBuf]), { type: "application/zip" });
}
