export const MAX_FILES = 50;
export const MAX_FILE_BYTES = 50 * 1024 * 1024;
export const MAX_TOTAL_BYTES = 300 * 1024 * 1024;
export const MAX_INPUT_PIXELS = 100000000;
export const MAX_OUT_SIDE = 8192;
export const MAX_OUT_PIXELS = 50000000;
export const MIN_PERCENT = 1;
export const MAX_PERCENT = 400;
export const DEFAULT_QUALITY = 85;
export const MAX_TARGET_KB = 20000;
export const ACCEPT = "image/jpeg,image/png,image/webp,image/gif,image/bmp,image/avif";

export type ResizeOptions = {
  mode: string;
  basis: string;
  width: number;
  height: number;
  percent: number;
  presetId: string;
  fit: string;
  format: string;
  quality: number;
  rotate: number;
  flipH: boolean;
  flipV: boolean;
  noEnlarge: boolean;
  background: string;
  targetKB: number;
};

export type SizePreset = {
  id: string;
  label: string;
  width: number;
  height: number;
  group: string;
};

export type Plan = {
  outW: number;
  outH: number;
  fit: string;
  error: string;
};

export type LoadedImage = {
  img: HTMLImageElement;
  url: string;
  width: number;
  height: number;
  error: string;
};

export type ProcessResult = {
  ok: boolean;
  blob: Blob;
  width: number;
  height: number;
  name: string;
  note: string;
  error: string;
};

export type ZipEntry = {
  name: string;
  blob: Blob;
};

export const PRESET_GROUPS = ["Social media", "Screen and web", "Print and ID"];

const IG_SQUARE: SizePreset = {
  id: "ig-square",
  label: "Instagram post",
  width: 1080,
  height: 1080,
  group: "Social media",
};

export const PRESETS: SizePreset[] = [
  IG_SQUARE,
  { id: "ig-portrait", label: "Instagram portrait", width: 1080, height: 1350, group: "Social media" },
  { id: "story", label: "Story / Reel / TikTok", width: 1080, height: 1920, group: "Social media" },
  { id: "yt-thumb", label: "YouTube thumbnail", width: 1280, height: 720, group: "Social media" },
  { id: "fb-cover", label: "Facebook cover", width: 820, height: 312, group: "Social media" },
  { id: "x-header", label: "X header", width: 1500, height: 500, group: "Social media" },
  { id: "li-banner", label: "LinkedIn banner", width: 1584, height: 396, group: "Social media" },
  { id: "wa-dp", label: "WhatsApp profile", width: 500, height: 500, group: "Social media" },
  { id: "og", label: "Link preview (OG)", width: 1200, height: 630, group: "Screen and web" },
  { id: "hd", label: "Full HD", width: 1920, height: 1080, group: "Screen and web" },
  { id: "uhd", label: "4K", width: 3840, height: 2160, group: "Screen and web" },
  { id: "icon", label: "Icon / favicon", width: 512, height: 512, group: "Screen and web" },
  { id: "passport", label: "Passport 35x45 mm (300 dpi)", width: 413, height: 531, group: "Print and ID" },
  { id: "photo-4x6", label: "Photo 4x6 in (300 dpi)", width: 1800, height: 1200, group: "Print and ID" },
  { id: "a4", label: "A4 page (300 dpi)", width: 2480, height: 3508, group: "Print and ID" },
];

export function getPreset(id: string) {
  return PRESETS.find((p) => p.id === id) ?? IG_SQUARE;
}

const SUPPORTED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/bmp",
  "image/avif",
];
const SUPPORTED_EXT = ["jpg", "jpeg", "png", "webp", "gif", "bmp", "avif"];
const BAD_CHARS = ["\\", "/", ":", "*", "?", "\"", "<", ">", "\u007c"];

function extOf(name: string) {
  const i = name.lastIndexOf(".");
  return i >= 0 ? name.slice(i + 1).toLowerCase() : "";
}

export function isSupportedImage(name: string, type: string) {
  if (SUPPORTED_TYPES.includes(type.toLowerCase())) return true;
  return SUPPORTED_EXT.includes(extOf(name));
}

export function guessMime(name: string, type: string) {
  if (type.toLowerCase().startsWith("image/")) return type.toLowerCase();
  const ext = extOf(name);
  if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
  if (ext === "webp") return "image/webp";
  if (ext === "gif") return "image/gif";
  if (ext === "bmp") return "image/bmp";
  if (ext === "avif") return "image/avif";
  return "image/png";
}

export function formatBytes(n: number) {
  if (n < 1024) return n + " B";
  if (n < 1048576) return (n / 1024).toFixed(n < 10240 ? 1 : 0) + " KB";
  return (n / 1048576).toFixed(n < 10485760 ? 2 : 1) + " MB";
}

export function baseName(name: string) {
  const i = name.lastIndexOf(".");
  const stem = i > 0 ? name.slice(0, i) : name;
  const clean = Array.from(stem)
    .filter((ch) => !BAD_CHARS.includes(ch))
    .join("")
    .trim();
  return clean === "" ? "image" : clean;
}

export function uniqueName(name: string, used: string[]) {
  if (!used.includes(name)) return name;
  const i = name.lastIndexOf(".");
  const stem = i > 0 ? name.slice(0, i) : name;
  const ext = i > 0 ? name.slice(i) : "";
  let n = 2;
  while (used.includes(stem + "-" + n + ext)) n += 1;
  return stem + "-" + n + ext;
}

function clamp(v: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, v));
}

function isHex(v: string) {
  return /^#[0-9a-fA-F]{6}$/.test(v);
}

function bgColor(v: string) {
  return isHex(v) ? v : "#ffffff";
}

export function planSize(srcW: number, srcH: number, o: ResizeOptions): Plan {
  const swap = [90, 270].includes(o.rotate);
  const w = swap ? srcH : srcW;
  const h = swap ? srcW : srcH;
  const bad = (msg: string): Plan => ({ outW: 0, outH: 0, fit: "stretch", error: msg });
  if (w < 1 || h < 1) return bad("This photo has no size.");
  let outW = w;
  let outH = h;
  let fit = "stretch";
  if (o.mode === "percent") {
    if (!(o.percent >= MIN_PERCENT)) return bad("Enter a percent from 1 to 400.");
    let f = Math.min(o.percent, MAX_PERCENT) / 100;
    if (o.noEnlarge && f > 1) f = 1;
    outW = Math.round(w * f);
    outH = Math.round(h * f);
  } else if (o.mode === "preset") {
    const p = getPreset(o.presetId);
    outW = p.width;
    outH = p.height;
    fit = o.fit;
  } else if (o.basis === "width") {
    if (o.width < 1) return bad("Enter a width in pixels.");
    let f = o.width / w;
    if (o.noEnlarge && f > 1) f = 1;
    outW = Math.round(w * f);
    outH = Math.round(h * f);
  } else if (o.basis === "height") {
    if (o.height < 1) return bad("Enter a height in pixels.");
    let f = o.height / h;
    if (o.noEnlarge && f > 1) f = 1;
    outW = Math.round(w * f);
    outH = Math.round(h * f);
  } else {
    if (o.width < 1) return bad("Enter a width in pixels.");
    if (o.height < 1) return bad("Enter a height in pixels.");
    outW = o.width;
    outH = o.height;
    fit = o.fit;
  }
  outW = Math.max(1, outW);
  outH = Math.max(1, outH);
  if (outW > MAX_OUT_SIDE || outH > MAX_OUT_SIDE) {
    return bad("The longest side can be at most " + MAX_OUT_SIDE + " pixels.");
  }
  if (outW * outH > MAX_OUT_PIXELS) {
    return bad("That output is more than " + MAX_OUT_PIXELS / 1000000 + " megapixels. Choose a smaller size.");
  }
  return { outW: outW, outH: outH, fit: fit, error: "" };
}

export function loadImage(file: Blob) {
  return new Promise<LoadedImage>((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({ img: img, url: url, width: img.naturalWidth, height: img.naturalHeight, error: "" });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({
        img: img,
        url: "",
        width: 0,
        height: 0,
        error: "This file could not be opened as an image. HEIC photos do not open in every browser, so save them as JPG first.",
      });
    };
    img.src = url;
  });
}

export async function readSize(file: Blob) {
  const loaded = await loadImage(file);
  if (loaded.error !== "") return { width: 0, height: 0, error: loaded.error };
  URL.revokeObjectURL(loaded.url);
  if (loaded.width * loaded.height > MAX_INPUT_PIXELS) {
    const mp = Math.round((loaded.width * loaded.height) / 1000000);
    return {
      width: 0,
      height: 0,
      error: "This image is " + mp + " megapixels, above the " + MAX_INPUT_PIXELS / 1000000 + " megapixel limit.",
    };
  }
  return { width: loaded.width, height: loaded.height, error: "" };
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality?: number) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error("encode failed"));
      },
      mime,
      quality
    );
  });
}

let webpState = 0;

async function webpWorks() {
  if (webpState === 1) return true;
  if (webpState === 2) return false;
  try {
    const c = document.createElement("canvas");
    c.width = 2;
    c.height = 2;
    const b = await canvasToBlob(c, "image/webp", 0.8);
    webpState = b.type === "image/webp" ? 1 : 2;
  } catch {
    webpState = 2;
  }
  return webpState === 1;
}

function outputMime(format: string, fileType: string, fileName: string) {
  if (format === "jpeg") return "image/jpeg";
  if (format === "png") return "image/png";
  if (format === "webp") return "image/webp";
  const t = guessMime(fileName, fileType);
  if (t === "image/jpeg") return t;
  if (t === "image/webp") return t;
  return "image/png";
}

function extForMime(mime: string) {
  if (mime === "image/jpeg") return "jpg";
  if (mime === "image/webp") return "webp";
  return "png";
}

async function encodeToTarget(canvas: HTMLCanvasElement, mime: string, targetBytes: number) {
  let best = new Blob([]);
  let found = false;
  let bestQuality = 0.05;
  let lo = 0.05;
  let hi = 0.95;
  for (let i = 0; i < 7; i++) {
    const mid = (lo + hi) / 2;
    const b = await canvasToBlob(canvas, mime, mid);
    if (b.size <= targetBytes) {
      best = b;
      found = true;
      bestQuality = mid;
      lo = mid;
    } else {
      hi = mid;
    }
  }
  if (found) return { blob: best, reached: true, quality: bestQuality };
  const floor = await canvasToBlob(canvas, mime, 0.05);
  return { blob: floor, reached: floor.size <= targetBytes, quality: 0.05 };
}

export async function resizeOne(file: Blob, fileName: string, o: ResizeOptions): Promise<ProcessResult> {
  const empty = new Blob([]);
  const fail = (msg: string): ProcessResult => ({
    ok: false,
    blob: empty,
    width: 0,
    height: 0,
    name: fileName,
    note: "",
    error: msg,
  });
  const loaded = await loadImage(file);
  if (loaded.error !== "") return fail(loaded.error);
  const temps: HTMLCanvasElement[] = [];
  let canvas = document.createElement("canvas");
  try {
    if (loaded.width * loaded.height > MAX_INPUT_PIXELS) {
      return fail("This image is larger than " + MAX_INPUT_PIXELS / 1000000 + " megapixels.");
    }
    const plan = planSize(loaded.width, loaded.height, o);
    if (plan.error !== "") return fail(plan.error);
    const notes: string[] = [];
    let mime = outputMime(o.format, file.type, fileName);
    if (mime === "image/webp") {
      const ok = await webpWorks();
      if (!ok) {
        mime = "image/jpeg";
        notes.push("This browser cannot save WebP, so JPG was used.");
      }
    }
    const swap = [90, 270].includes(o.rotate);
    const rw = swap ? loaded.height : loaded.width;
    const rh = swap ? loaded.width : loaded.height;
    let dw = plan.outW;
    let dh = plan.outH;
    if (plan.fit === "cover") {
      const s = Math.max(plan.outW / rw, plan.outH / rh);
      dw = rw * s;
      dh = rh * s;
    } else if (plan.fit === "contain") {
      const s = Math.min(plan.outW / rw, plan.outH / rh);
      dw = rw * s;
      dh = rh * s;
    }
    const iw = swap ? dh : dw;
    const ih = swap ? dw : dh;
    let source: CanvasImageSource = loaded.img;
    let sw = loaded.width;
    let sh = loaded.height;
    while (sw >= iw * 2 && sh >= ih * 2) {
      const nw = Math.max(1, Math.floor(sw / 2));
      const nh = Math.max(1, Math.floor(sh / 2));
      const step = document.createElement("canvas");
      step.width = nw;
      step.height = nh;
      const sctx = step.getContext("2d");
      if (!sctx) break;
      sctx.imageSmoothingEnabled = true;
      sctx.imageSmoothingQuality = "high";
      sctx.drawImage(source, 0, 0, nw, nh);
      temps.push(step);
      source = step;
      sw = nw;
      sh = nh;
    }
    canvas.width = plan.outW;
    canvas.height = plan.outH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return fail("Your browser could not create a drawing surface.");
    const keepAlpha = mime !== "image/jpeg" && o.background === "transparent";
    if (!keepAlpha) {
      ctx.fillStyle = bgColor(o.background);
      ctx.fillRect(0, 0, plan.outW, plan.outH);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.save();
    ctx.translate(plan.outW / 2, plan.outH / 2);
    ctx.scale(o.flipH ? -1 : 1, o.flipV ? -1 : 1);
    ctx.rotate((o.rotate * Math.PI) / 180);
    ctx.drawImage(source, -iw / 2, -ih / 2, iw, ih);
    ctx.restore();
    const lossy = mime !== "image/png";
    const targetBytes = Math.round(o.targetKB * 1024);
    let blob = new Blob([]);
    if (lossy && targetBytes > 0) {
      const t = await encodeToTarget(canvas, mime, targetBytes);
      blob = t.blob;
      if (t.reached) {
        notes.push("Quality set to about " + Math.round(t.quality * 100) + "% to fit your size target.");
      } else {
        notes.push(
          "Closest possible was " + formatBytes(t.blob.size) + ", above your target. Try a smaller pixel size."
        );
      }
    } else {
      blob = await canvasToBlob(canvas, mime, lossy ? clamp(o.quality, 10, 100) / 100 : undefined);
      if (!lossy && targetBytes > 0) {
        notes.push("Size target skipped because PNG is lossless. Choose JPG or WebP to use it.");
      }
    }
    const name = baseName(fileName) + "-" + plan.outW + "x" + plan.outH + "." + extForMime(mime);
    return {
      ok: true,
      blob: blob,
      width: plan.outW,
      height: plan.outH,
      name: name,
      note: notes.join(" "),
      error: "",
    };
  } catch {
    return fail("This photo could not be resized. It may be too large for your device memory. Try a smaller size.");
  } finally {
    if (loaded.url !== "") URL.revokeObjectURL(loaded.url);
    for (const t of temps) {
      t.width = 0;
      t.height = 0;
    }
    canvas.width = 0;
    canvas.height = 0;
    canvas = document.createElement("canvas");
  }
}

const CRC_TABLE: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) === 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE.push(c >>> 0);
}

function crc32(data: Uint8Array) {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    crc = (CRC_TABLE[(crc ^ (data[i] ?? 0)) & 0xff] ?? 0) ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function dosStamp(d: Date) {
  const time = d.getHours() * 2048 + d.getMinutes() * 32 + Math.floor(d.getSeconds() / 2);
  const date = (d.getFullYear() - 1980) * 512 + (d.getMonth() + 1) * 32 + d.getDate();
  return { time: time, date: date };
}

export async function buildZip(entries: ZipEntry[]) {
  const encoder = new TextEncoder();
  const parts: BlobPart[] = [];
  const central: BlobPart[] = [];
  const stamp = dosStamp(new Date());
  let offset = 0;
  let centralSize = 0;
  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const data = new Uint8Array(await entry.blob.arrayBuffer());
    const crc = crc32(data);
    const size = data.length;
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true);
    local.setUint16(8, 0, true);
    local.setUint16(10, stamp.time, true);
    local.setUint16(12, stamp.date, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, size, true);
    local.setUint32(22, size, true);
    local.setUint16(26, nameBytes.length, true);
    local.setUint16(28, 0, true);
    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true);
    cen.setUint16(4, 20, true);
    cen.setUint16(6, 20, true);
    cen.setUint16(8, 0x0800, true);
    cen.setUint16(10, 0, true);
    cen.setUint16(12, stamp.time, true);
    cen.setUint16(14, stamp.date, true);
    cen.setUint32(16, crc, true);
    cen.setUint32(20, size, true);
    cen.setUint32(24, size, true);
    cen.setUint16(28, nameBytes.length, true);
    cen.setUint16(30, 0, true);
    cen.setUint16(32, 0, true);
    cen.setUint16(34, 0, true);
    cen.setUint16(36, 0, true);
    cen.setUint32(38, 0, true);
    cen.setUint32(42, offset, true);
    parts.push(local.buffer as BlobPart);
    parts.push(nameBytes as BlobPart);
    parts.push(entry.blob);
    central.push(cen.buffer as BlobPart);
    central.push(nameBytes as BlobPart);
    offset += 30 + nameBytes.length + size;
    centralSize += 46 + nameBytes.length;
    if (offset > 4000000000) throw new Error("ZIP too large");
  }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(4, 0, true);
  end.setUint16(6, 0, true);
  end.setUint16(8, entries.length, true);
  end.setUint16(10, entries.length, true);
  end.setUint32(12, centralSize, true);
  end.setUint32(16, offset, true);
  end.setUint16(20, 0, true);
  for (const c of central) parts.push(c);
  parts.push(end.buffer as BlobPart);
  return new Blob(parts, { type: "application/zip" });
}
