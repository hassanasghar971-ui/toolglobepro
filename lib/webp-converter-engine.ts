export const MAX_FILE_BYTES = 100 * 1024 * 1024;
export const MAX_BATCH_BYTES = 600 * 1024 * 1024;
export const MAX_FILES = 200;
export const SETTINGS_KEY = "tgp-webp-settings";

export const DIM_PRESETS = [
  { value: 0, label: "Keep original size" },
  { value: 3840, label: "Max 3840 px (4K)" },
  { value: 2560, label: "Max 2560 px" },
  { value: 1920, label: "Max 1920 px (Full HD)" },
  { value: 1280, label: "Max 1280 px" },
  { value: 1080, label: "Max 1080 px" },
  { value: 800, label: "Max 800 px" },
] as const;

export interface WebpSettings {
  mode: string;
  quality: number;
  targetKB: number;
  maxDim: number;
}

export const DEFAULT_SETTINGS: WebpSettings = {
  mode: "quality",
  quality: 80,
  targetKB: 200,
  maxDim: 0,
};

export interface WorkerReply {
  type: string;
  id: number;
  blob?: Blob;
  w?: number;
  h?: number;
  ow?: number;
  oh?: number;
  crc?: number;
  q?: number;
  missed?: boolean;
  code?: string;
}

export interface ZipEntry {
  name: string;
  blob: Blob;
  crc: number;
}

const IMAGE_EXT = ["jpg", "jpeg", "png", "gif", "bmp", "webp", "avif", "heic", "heif"];

function anyOf(list: boolean[]): boolean {
  return list.includes(true);
}

export function clampNum(n: number, min: number, max: number, fallback: number): number {
  if (typeof n !== "number") return fallback;
  if (!Number.isFinite(n)) return fallback;
  if (n < min) return min;
  if (n > max) return max;
  return n;
}

export function parseSettings(raw: string): WebpSettings {
  try {
    const o = JSON.parse(raw) as Record<string, unknown>;
    const mode = o.mode === "target" ? "target" : "quality";
    const q = typeof o.quality === "number" ? o.quality : DEFAULT_SETTINGS.quality;
    const t = typeof o.targetKB === "number" ? o.targetKB : DEFAULT_SETTINGS.targetKB;
    const d = typeof o.maxDim === "number" ? o.maxDim : 0;
    const dimOk = DIM_PRESETS.some((p) => p.value === d);
    return {
      mode: mode,
      quality: clampNum(q, 1, 100, DEFAULT_SETTINGS.quality),
      targetKB: clampNum(t, 10, 50000, DEFAULT_SETTINGS.targetKB),
      maxDim: dimOk ? d : 0,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function formatBytes(n: number): string {
  if (!(n >= 0)) return "0 B";
  if (n < 1024) return Math.round(n) + " B";
  if (n < 1048576) return (n / 1024).toFixed(1) + " KB";
  if (n < 1073741824) return (n / 1048576).toFixed(1) + " MB";
  return (n / 1073741824).toFixed(2) + " GB";
}

export function savedPercent(orig: number, out: number): number {
  if (orig <= 0) return 0;
  return Math.round((1 - out / orig) * 100);
}

export function outputName(name: string): string {
  const lower = name.toLowerCase();
  const dot = name.lastIndexOf(".");
  const base = dot > 0 ? name.slice(0, dot) : name;
  const clean = base.replace(/[\\\/:*?"<>\u007c]/g, "_").trim();
  const safe = clean === "" ? "image" : clean;
  if (lower.endsWith(".webp")) return safe + "-compressed.webp";
  return safe + ".webp";
}

export function uniqueName(name: string, used: string[]): string {
  if (!used.includes(name)) return name;
  const base = name.endsWith(".webp") ? name.slice(0, name.length - 5) : name;
  let n = 2;
  let candidate = base + " (" + n + ").webp";
  while (used.includes(candidate)) {
    n += 1;
    candidate = base + " (" + n + ").webp";
  }
  return candidate;
}

export function describeError(code: string): string {
  if (code === "NO_OFFSCREEN") return "This browser cannot process images in the background.";
  if (code === "NO_WEBP") return "This browser cannot create WebP files. Try a current Chrome, Edge or Firefox.";
  if (code === "TOO_BIG") return "This image is larger than about 100 megapixels.";
  if (code === "DECODE") {
    return "Could not read this image. It may be corrupt or in a format your browser cannot open (for example HEIC outside Safari).";
  }
  if (code === "CRASH") {
    return "The browser ran out of memory or the worker stopped. Try a smaller image or a lower max size.";
  }
  return "Conversion failed for this image.";
}

export function validateFiles(
  existingBytes: number,
  existingCount: number,
  files: { name: string; size: number; type: string }[],
): { accepted: number[]; messages: string[] } {
  const accepted: number[] = [];
  const messages: string[] = [];
  let bytes = existingBytes;
  let count = existingCount;
  let countWarned = false;

  files.forEach((f, idx) => {
    const lower = f.name.toLowerCase();
    const ext = lower.slice(lower.lastIndexOf(".") + 1);
    const isSvg = anyOf([f.type === "image/svg+xml", lower.endsWith(".svg")]);
    const isImage = anyOf([f.type.startsWith("image/"), IMAGE_EXT.includes(ext)]);

    if (isSvg) {
      messages.push(f.name + ": SVG is a vector format and is not supported here.");
      return;
    }
    if (!isImage) {
      messages.push(f.name + ": not an image file, skipped.");
      return;
    }
    if (f.size <= 0) {
      messages.push(f.name + ": the file is empty.");
      return;
    }
    if (f.size > MAX_FILE_BYTES) {
      messages.push(f.name + ": " + formatBytes(f.size) + " is over the 100 MB per-file limit.");
      return;
    }
    if (count >= MAX_FILES) {
      if (!countWarned) {
        messages.push("Only " + MAX_FILES + " images can be queued at once. Extra files were skipped.");
        countWarned = true;
      }
      return;
    }
    if (bytes + f.size > MAX_BATCH_BYTES) {
      messages.push(f.name + ": adding it would go over the 600 MB batch limit.");
      return;
    }
    bytes += f.size;
    count += 1;
    accepted.push(idx);
  });

  if (messages.length > 6) {
    const extra = messages.length - 6;
    return { accepted: accepted, messages: messages.slice(0, 6).concat(["...and " + extra + " more notices."]) };
  }
  return { accepted: accepted, messages: messages };
}

function dosDateTime(d: Date): { time: number; date: number } {
  const year = Math.max(1980, d.getFullYear());
  const time = d.getHours() * 2048 + d.getMinutes() * 32 + Math.floor(d.getSeconds() / 2);
  const date = (year - 1980) * 512 + (d.getMonth() + 1) * 32 + d.getDate();
  return { time: time, date: date };
}

/* Store-only ZIP (no compression, WebP is already compressed).
   CRC values come from the worker, so no big file is read here. */
export function buildZip(entries: ZipEntry[]): Blob {
  const enc = new TextEncoder();
  const parts: BlobPart[] = [];
  const central: ArrayBuffer[] = [];
  const now = dosDateTime(new Date());
  let offset = 0;

  entries.forEach((e) => {
    const nameBytes = enc.encode(e.name);
    const size = e.blob.size;

    const head = new ArrayBuffer(30 + nameBytes.length);
    const dv = new DataView(head);
    dv.setUint32(0, 0x04034b50, true);
    dv.setUint16(4, 20, true);
    dv.setUint16(6, 0x0800, true);
    dv.setUint16(8, 0, true);
    dv.setUint16(10, now.time, true);
    dv.setUint16(12, now.date, true);
    dv.setUint32(14, e.crc, true);
    dv.setUint32(18, size, true);
    dv.setUint32(22, size, true);
    dv.setUint16(26, nameBytes.length, true);
    dv.setUint16(28, 0, true);
    new Uint8Array(head).set(nameBytes, 30);
    parts.push(head);
    parts.push(e.blob);

    const cd = new ArrayBuffer(46 + nameBytes.length);
    const cv = new DataView(cd);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, now.time, true);
    cv.setUint16(14, now.date, true);
    cv.setUint32(16, e.crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    new Uint8Array(cd).set(nameBytes, 46);
    central.push(cd);

    offset += head.byteLength + size;
  });

  let cdSize = 0;
  central.forEach((c) => {
    parts.push(c);
    cdSize += c.byteLength;
  });

  const end = new ArrayBuffer(22);
  const ev = new DataView(end);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, cdSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);
  parts.push(end);

  return new Blob(parts, { type: "application/zip" });
}
