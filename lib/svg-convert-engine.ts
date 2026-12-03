export const MAX_FILES = 50;
export const MAX_FILE_BYTES = 20971520;
export const MAX_SIDE = 8192;
export const MAX_PIXELS = 24000000;
export const MAX_PASTE_CHARS = 5000000;

const SVG_NS = "http:" + "//www.w3.org/2000/svg";

export interface FormatDef {
  id: string;
  label: string;
  mime: string;
  ext: string;
  lossy: boolean;
  alpha: boolean;
}

const PNG_FORMAT: FormatDef = {
  id: "png",
  label: "PNG",
  mime: "image/png",
  ext: "png",
  lossy: false,
  alpha: true,
};

const JPG_FORMAT: FormatDef = {
  id: "jpg",
  label: "JPG",
  mime: "image/jpeg",
  ext: "jpg",
  lossy: true,
  alpha: false,
};

const WEBP_FORMAT: FormatDef = {
  id: "webp",
  label: "WebP",
  mime: "image/webp",
  ext: "webp",
  lossy: true,
  alpha: true,
};

export const FORMATS: FormatDef[] = [PNG_FORMAT, JPG_FORMAT, WEBP_FORMAT];

export const SIZE_MODES = [
  { id: "scale", label: "Scale" },
  { id: "width", label: "Exact width" },
  { id: "height", label: "Exact height" },
];

export const SCALE_LIST: number[] = [1, 2, 3, 4];
export const WIDTH_PRESETS: number[] = [256, 512, 1024, 2048, 4096];

export const BACKGROUNDS = [
  { id: "transparent", label: "Transparent" },
  { id: "white", label: "White" },
  { id: "black", label: "Black" },
  { id: "custom", label: "Custom colour" },
];

export interface ConvertOptions {
  format: string;
  sizeMode: string;
  scale: number;
  width: number;
  height: number;
  background: string;
  customColor: string;
  quality: number;
  padding: number;
}

export const DEFAULT_OPTIONS: ConvertOptions = {
  format: "png",
  sizeMode: "scale",
  scale: 2,
  width: 1024,
  height: 1024,
  background: "transparent",
  customColor: "#ffffff",
  quality: 92,
  padding: 0,
};

export interface SvgInfo {
  ok: boolean;
  error: string;
  text: string;
  width: number;
  height: number;
  warnings: string[];
}

export interface SizeResult {
  innerWidth: number;
  innerHeight: number;
  width: number;
  height: number;
  error: string;
}

export interface RasterOut {
  blob: Blob;
  width: number;
  height: number;
  mime: string;
}

export interface ZipEntry {
  name: string;
  blob: Blob;
}

export interface ReportRow {
  file: string;
  status: string;
  svgWidth: number;
  svgHeight: number;
  outputFile: string;
  outputWidth: number;
  outputHeight: number;
  outputBytes: number;
  message: string;
}

export function clampInt(value: number, min: number, max: number): number {
  const n = Math.round(Number.isFinite(value) ? value : min);
  return Math.min(max, Math.max(min, n));
}

export function validHex(value: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(value);
}

export function formatOf(id: string): FormatDef {
  return FORMATS.find((f) => f.id === id) ?? PNG_FORMAT;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + " KB";
  if (bytes < 1073741824) return (bytes / 1048576).toFixed(2) + " MB";
  return (bytes / 1073741824).toFixed(2) + " GB";
}

export function isSvgFile(name: string, type: string): boolean {
  return name.toLowerCase().endsWith(".svg") ? true : type === "image/svg+xml";
}

export function sanitizeOptions(o: ConvertOptions): ConvertOptions {
  const formatIds: string[] = ["png", "jpg", "webp"];
  const modeIds: string[] = ["scale", "width", "height"];
  const bgIds: string[] = ["transparent", "white", "black", "custom"];
  return {
    format: formatIds.includes(o.format) ? o.format : DEFAULT_OPTIONS.format,
    sizeMode: modeIds.includes(o.sizeMode) ? o.sizeMode : DEFAULT_OPTIONS.sizeMode,
    scale: SCALE_LIST.includes(o.scale) ? o.scale : DEFAULT_OPTIONS.scale,
    width: clampInt(Number(o.width), 1, MAX_SIDE),
    height: clampInt(Number(o.height), 1, MAX_SIDE),
    background: bgIds.includes(o.background) ? o.background : DEFAULT_OPTIONS.background,
    customColor: validHex(String(o.customColor)) ? o.customColor : DEFAULT_OPTIONS.customColor,
    quality: clampInt(Number(o.quality), 10, 100),
    padding: clampInt(Number(o.padding), 0, 1000),
  };
}

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

function readLength(value: string): number {
  const v = value.trim();
  if (v === "") return 0;
  const m = /^([0-9]*\.?[0-9]+)\s*([a-z]*)$/i.exec(v);
  if (!m) return 0;
  const n = parseFloat(m[1] ?? "0");
  const unit = (m[2] ?? "").toLowerCase();
  const known: string[] = ["", "px", "in", "cm", "mm", "pt", "pc", "em", "ex"];
  if (!known.includes(unit)) return 0;
  const factor =
    unit === "in"
      ? 96
      : unit === "cm"
        ? 96 / 2.54
        : unit === "mm"
          ? 96 / 25.4
          : unit === "pt"
            ? 96 / 72
            : unit === "pc"
              ? 16
              : unit === "em"
                ? 16
                : unit === "ex"
                  ? 8
                  : 1;
  const result = n * factor;
  return Number.isFinite(result) ? result : 0;
}

function failInfo(message: string): SvgInfo {
  return { ok: false, error: message, text: "", width: 0, height: 0, warnings: [] };
}

function parseDoc(text: string): Document {
  return new DOMParser().parseFromString(text, "image/svg+xml");
}

export function parseSvg(raw: string): SvgInfo {
  let text = raw.replace(/^\uFEFF/, "").trim();
  if (text === "") return failInfo("The SVG code is empty.");
  if (!/<svg[\s>]/i.test(text)) {
    return failInfo("No svg tag found. This does not look like an SVG file.");
  }

  const warnings: string[] = [];
  if (/<text[\s>]/i.test(text)) {
    warnings.push(
      "This SVG contains text. It is drawn with fonts installed on your device, so it may look different. Convert text to outlines in your design tool for an exact look."
    );
  }
  if (/<foreignObject/i.test(text)) {
    warnings.push("foreignObject content may not render in every browser.");
  }
  if (/href\s*=\s*["']https?:/i.test(text)) {
    warnings.push(
      "This SVG links to something on the web. Linked images and fonts are not loaded here, so embed them inside the SVG."
    );
  }
  if (/<script/i.test(text)) {
    warnings.push("Scripts inside the SVG are ignored. They never run here.");
  }

  let doc = parseDoc(text);
  let root = doc.documentElement;
  if (
    doc.getElementsByTagName("parsererror").length === 0 &&
    root.localName === "svg" &&
    root.namespaceURI !== SVG_NS
  ) {
    text = text.replace(/<svg/i, '<svg xmlns="' + SVG_NS + '"');
    doc = parseDoc(text);
    root = doc.documentElement;
  }
  if (doc.getElementsByTagName("parsererror").length > 0) {
    return failInfo(
      "This is not valid SVG. Check for missing closing tags, or a prefix like xlink that is not declared."
    );
  }
  if (root.localName !== "svg" || root.namespaceURI !== SVG_NS) {
    return failInfo("The main element must be an SVG element.");
  }

  const attrW = readLength(root.getAttribute("width") ?? "");
  const attrH = readLength(root.getAttribute("height") ?? "");
  const vbParts = (root.getAttribute("viewBox") ?? "")
    .trim()
    .split(/[\s,]+/)
    .map((p) => parseFloat(p));
  const vbW = vbParts.length === 4 ? (vbParts[2] ?? 0) : 0;
  const vbH = vbParts.length === 4 ? (vbParts[3] ?? 0) : 0;
  const vbOk = vbParts.every((n) => Number.isFinite(n)) && vbW > 0 && vbH > 0;

  let width = attrW;
  let height = attrH;
  if (width > 0 && height > 0) {
    width = attrW;
  } else if (vbOk) {
    if (width > 0) {
      height = (width * vbH) / vbW;
    } else if (height > 0) {
      width = (height * vbW) / vbH;
    } else {
      width = vbW;
      height = vbH;
    }
  } else if (width > 0) {
    height = width;
    warnings.push("This SVG has no height or viewBox. A square shape was assumed.");
  } else if (height > 0) {
    width = height;
    warnings.push("This SVG has no width or viewBox. A square shape was assumed.");
  } else {
    width = 300;
    height = 150;
    warnings.push("This SVG has no size information. 300 x 150 was assumed.");
  }

  if (!(width > 0 && height > 0)) {
    return failInfo("Could not work out the size of this SVG.");
  }

  if (!vbOk) {
    root.setAttribute("viewBox", "0 0 " + round3(width) + " " + round3(height));
  }
  root.setAttribute("width", String(round3(width)));
  root.setAttribute("height", String(round3(height)));
  const normalized = new XMLSerializer().serializeToString(doc);

  return {
    ok: true,
    error: "",
    text: normalized,
    width: round3(width),
    height: round3(height),
    warnings,
  };
}

export function computeSize(info: SvgInfo, o: ConvertOptions): SizeResult {
  const ratio = info.width > 0 && info.height > 0 ? info.width / info.height : 1;
  let w = info.width;
  let h = info.height;
  if (o.sizeMode === "width") {
    w = o.width;
    h = w / ratio;
  } else if (o.sizeMode === "height") {
    h = o.height;
    w = h * ratio;
  } else {
    w = info.width * o.scale;
    h = info.height * o.scale;
  }
  const innerWidth = Math.max(1, Math.round(w));
  const innerHeight = Math.max(1, Math.round(h));
  const pad = clampInt(o.padding, 0, 1000);
  const width = innerWidth + pad * 2;
  const height = innerHeight + pad * 2;
  let error = "";
  if (width > MAX_SIDE || height > MAX_SIDE) {
    error =
      "Output would be " +
      width +
      " x " +
      height +
      " px. Each side must stay under " +
      MAX_SIDE +
      " px. Use a smaller scale, width or padding.";
  } else if (width * height > MAX_PIXELS) {
    error =
      "Output would be " +
      width +
      " x " +
      height +
      " px, which is too many pixels for a browser canvas. Use a smaller size.";
  }
  return { innerWidth, innerHeight, width, height, error };
}

function backgroundFor(o: ConvertOptions, fmt: FormatDef): string {
  if (o.background === "white") return "#ffffff";
  if (o.background === "black") return "#000000";
  if (o.background === "custom") return validHex(o.customColor) ? o.customColor : "#ffffff";
  return fmt.alpha ? "" : "#ffffff";
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error("The browser could not draw this SVG. Check the code for errors."));
    img.src = url;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error("The browser could not create the image. Try a smaller size."));
            return;
          }
          if (blob.type !== mime) {
            reject(
              new Error("This browser cannot save this format. Choose PNG instead.")
            );
            return;
          }
          resolve(blob);
        },
        mime,
        quality
      );
    } catch {
      reject(
        new Error("The browser blocked exporting this image. The SVG uses an unsupported feature.")
      );
    }
  });
}

export async function rasterize(info: SvgInfo, o: ConvertOptions): Promise<RasterOut> {
  const size = computeSize(info, o);
  if (size.error !== "") throw new Error(size.error);
  const fmt = formatOf(o.format);
  const pad = clampInt(o.padding, 0, 1000);

  const doc = parseDoc(info.text);
  const root = doc.documentElement;
  root.setAttribute("width", String(size.innerWidth));
  root.setAttribute("height", String(size.innerHeight));
  const markup = new XMLSerializer().serializeToString(doc);
  const svgBlob = new Blob([markup], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(svgBlob);

  try {
    const img = await loadImage(url);
    const canvas = document.createElement("canvas");
    canvas.width = size.width;
    canvas.height = size.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Your browser does not support canvas drawing.");
    const bg = backgroundFor(o, fmt);
    if (bg !== "") {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size.width, size.height);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, pad, pad, size.innerWidth, size.innerHeight);
    const q = Math.min(1, Math.max(0.1, o.quality / 100));
    const blob = await canvasToBlob(canvas, fmt.mime, fmt.lossy ? q : undefined);
    canvas.width = 0;
    canvas.height = 0;
    return { blob, width: size.width, height: size.height, mime: fmt.mime };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function makeOutputName(sourceName: string, o: ConvertOptions): string {
  let stem = sourceName.replace(/\.svg$/i, "").replace(/[\\/:*?"<>]/g, "-").trim();
  if (stem === "") stem = "image";
  if (stem.length > 80) stem = stem.slice(0, 80);
  let suffix = "";
  if (o.sizeMode === "scale" && o.scale > 1) suffix = "@" + o.scale + "x";
  if (o.sizeMode === "width") suffix = "-" + o.width + "w";
  if (o.sizeMode === "height") suffix = "-" + o.height + "h";
  return stem + suffix + "." + formatOf(o.format).ext;
}

export function uniqueName(name: string, usedLower: string[]): string {
  if (!usedLower.includes(name.toLowerCase())) return name;
  const dot = name.lastIndexOf(".");
  const stem = dot > 0 ? name.slice(0, dot) : name;
  const ext = dot > 0 ? name.slice(dot) : "";
  let i = 2;
  while (usedLower.includes((stem + "-" + i + ext).toLowerCase())) i += 1;
  return stem + "-" + i + ext;
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => reject(new Error("Could not read the image."));
    reader.readAsDataURL(blob);
  });
}

export function csvCell(value: string): string {
  let v = value;
  const first = v.charAt(0);
  const second = v.charAt(1);
  const risky = ["=", "+", "@", "\t", "\r"].includes(first)
    ? true
    : first === "-" && !/[0-9]/.test(second);
  if (risky) v = "'" + v;
  if (/[",\n\r]/.test(v)) {
    return '"' + v.replace(/"/g, '""') + '"';
  }
  return v;
}

export function buildReportCsv(rows: ReportRow[]): string {
  const head = [
    "file",
    "status",
    "svg_width",
    "svg_height",
    "output_file",
    "output_width",
    "output_height",
    "output_bytes",
    "message",
  ].join(",");
  const lines = rows.map((r) =>
    [
      csvCell(r.file),
      csvCell(r.status),
      String(r.svgWidth),
      String(r.svgHeight),
      csvCell(r.outputFile),
      String(r.outputWidth),
      String(r.outputHeight),
      String(r.outputBytes),
      csvCell(r.message),
    ].join(",")
  );
  return "\uFEFF" + [head].concat(lines).join("\r\n");
}

function makeCrcTable(): number[] {
  const table: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table.push(c >>> 0);
  }
  return table;
}

const CRC_TABLE = makeCrcTable();

function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    const idx = (c ^ (data[i] ?? 0)) & 255;
    c = (CRC_TABLE[idx] ?? 0) ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

export async function buildZip(files: ZipEntry[]): Promise<Blob> {
  const encoder = new TextEncoder();
  const parts: BlobPart[] = [];
  const central: BlobPart[] = [];
  let offset = 0;
  let centralSize = 0;
  const now = new Date();
  const dosTime = (now.getHours() << 11) + (now.getMinutes() << 5) + Math.floor(now.getSeconds() / 2);
  const dosDate = ((now.getFullYear() - 1980) << 9) + ((now.getMonth() + 1) << 5) + now.getDate();

  for (const f of files) {
    const data = new Uint8Array(await f.blob.arrayBuffer());
    const nameBytes = encoder.encode(f.name);
    const crc = crc32(data);

    const local = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, dosTime, true);
    lv.setUint16(12, dosDate, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    local.set(nameBytes, 30);

    const cen = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(cen.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, dosTime, true);
    cv.setUint16(14, dosDate, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    cen.set(nameBytes, 46);

    parts.push(local as BlobPart);
    parts.push(data as BlobPart);
    central.push(cen as BlobPart);
    centralSize += cen.length;
    offset += local.length + data.length;
  }

  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  return new Blob(parts.concat(central, [end as BlobPart]), { type: "application/zip" });
}

export const EXAMPLES: { name: string; svg: string }[] = [
  {
    name: "logo.svg",
    svg: `<svg xmlns="${SVG_NS}" width="256" height="256" viewBox="0 0 256 256"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6366f1"/><stop offset="1" stop-color="#22c55e"/></linearGradient></defs><circle cx="128" cy="128" r="112" fill="url(#g)"/><path d="M84 132l32 32 56-72" fill="none" stroke="#ffffff" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  },
  {
    name: "icon-viewbox-only.svg",
    svg: `<svg xmlns="${SVG_NS}" viewBox="0 0 64 64"><rect x="6" y="6" width="52" height="52" rx="12" fill="#0ea5e9"/><circle cx="32" cy="32" r="14" fill="none" stroke="#ffffff" stroke-width="6"/><circle cx="32" cy="32" r="4" fill="#ffffff"/></svg>`,
  },
  {
    name: "banner.svg",
    svg: `<svg xmlns="${SVG_NS}" width="600" height="200" viewBox="0 0 600 200"><defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f97316"/><stop offset="1" stop-color="#ec4899"/></linearGradient></defs><rect width="600" height="200" rx="20" fill="url(#b)"/><circle cx="110" cy="100" r="54" fill="#ffffff" fill-opacity="0.85"/><circle cx="470" cy="60" r="34" fill="#ffffff" fill-opacity="0.35"/><polyline points="190,140 260,80 330,120 420,50 540,150" fill="none" stroke="#ffffff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  },
];
