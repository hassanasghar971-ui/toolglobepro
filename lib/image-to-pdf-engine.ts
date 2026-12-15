/* Image to PDF engine: pure functions, no DOM access. */

export const TABS = ["images", "setup"] as const;
export type TabId = (typeof TABS)[number];

export const SIZES = ["a4", "letter", "fit"] as const;
export const ORIENTS = ["auto", "portrait", "landscape"] as const;
export const MARGINS = ["none", "small", "medium"] as const;
export const MAX_SIDES = [1600, 2480, 4000] as const;
export const QUALITIES = [60, 80, 92] as const;
export const OUTPUTS = ["one", "each"] as const;

export const MAX_FILES = 100;
export const MAX_FILE_BYTES = 40 * 1024 * 1024;
export const MAX_TOTAL_BYTES = 300 * 1024 * 1024;
export const MAX_PIXELS = 100000000;

const PX_TO_PT = 0.75;
const MAX_PAGE_PT = 14400;
const BAD_CHARS = "\\/:*?\"<>\u007c";

export interface Settings {
  size: string;
  orient: string;
  margin: string;
  maxSide: number;
  quality: number;
  output: string;
  fname: string;
}

export const DEFAULTS: Settings = {
  size: "a4",
  orient: "auto",
  margin: "small",
  maxSide: 2480,
  quality: 80,
  output: "one",
  fname: "images",
};

function pickStr(v: unknown, list: readonly string[], fallback: string): string {
  if (typeof v !== "string") return fallback;
  return list.includes(v) ? v : fallback;
}

function pickNum(v: unknown, list: readonly number[], fallback: number): number {
  if (typeof v !== "number") return fallback;
  return list.includes(v) ? v : fallback;
}

export function sanitizeSettings(raw: unknown): Settings {
  if (raw === null) return { ...DEFAULTS };
  if (typeof raw !== "object") return { ...DEFAULTS };
  const o = raw as Record<string, unknown>;
  return {
    size: pickStr(o.size, SIZES, DEFAULTS.size),
    orient: pickStr(o.orient, ORIENTS, DEFAULTS.orient),
    margin: pickStr(o.margin, MARGINS, DEFAULTS.margin),
    maxSide: pickNum(o.maxSide, MAX_SIDES, DEFAULTS.maxSide),
    quality: pickNum(o.quality, QUALITIES, DEFAULTS.quality),
    output: pickStr(o.output, OUTPUTS, DEFAULTS.output),
    fname: typeof o.fname === "string" ? Array.from(o.fname).slice(0, 80).join("") : DEFAULTS.fname,
  };
}

export function compareNames(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
}

export function safeFileName(raw: string): string {
  let out = "";
  for (const ch of Array.from(raw.trim())) {
    if (ch.charCodeAt(0) < 32) continue;
    out += BAD_CHARS.includes(ch) ? "-" : ch;
  }
  const lower = out.toLowerCase();
  if (lower.endsWith(".pdf")) {
    out = out.slice(0, -4);
  } else if (lower.endsWith(".zip")) {
    out = out.slice(0, -4);
  }
  out = out.trim();
  while (out.endsWith(".")) {
    out = out.slice(0, -1);
  }
  out = Array.from(out).slice(0, 80).join("").trim();
  return out === "" ? "images" : out;
}

export function baseName(fileName: string): string {
  const dot = fileName.lastIndexOf(".");
  const base = dot > 0 ? fileName.slice(0, dot) : fileName;
  return safeFileName(base);
}

export function uniqueNames(bases: string[], ext: string): string[] {
  const used = new Set<string>();
  const out: string[] = [];
  for (const base of bases) {
    let name = base;
    let k = 2;
    while (used.has((name + ext).toLowerCase())) {
      name = base + "-" + String(k);
      k += 1;
    }
    used.add((name + ext).toLowerCase());
    out.push(name + ext);
  }
  return out;
}

function marginPt(margin: string): number {
  if (margin === "small") return 18;
  if (margin === "medium") return 36;
  return 0;
}

export interface PageLayout {
  pageW: number;
  pageH: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

export function layoutPage(imgW: number, imgH: number, size: string, orient: string, margin: string): PageLayout {
  const m = marginPt(margin);
  if (size === "fit") {
    let w = imgW * PX_TO_PT;
    let h = imgH * PX_TO_PT;
    const longest = Math.max(w, h) + 2 * m;
    if (longest > MAX_PAGE_PT) {
      const k = (MAX_PAGE_PT - 2 * m) / Math.max(w, h);
      w = w * k;
      h = h * k;
    }
    return { pageW: w + 2 * m, pageH: h + 2 * m, x: m, y: m, w, h };
  }
  const baseW = size === "letter" ? 612 : 595;
  const baseH = size === "letter" ? 792 : 842;
  const landscape = orient === "landscape" ? true : orient === "portrait" ? false : imgW > imgH;
  const pageW = landscape ? baseH : baseW;
  const pageH = landscape ? baseW : baseH;
  const k = Math.min((pageW - 2 * m) / imgW, (pageH - 2 * m) / imgH);
  const w = imgW * k;
  const h = imgH * k;
  return { pageW, pageH, x: (pageW - w) / 2, y: (pageH - h) / 2, w, h };
}

export function joinBytes(chunks: Uint8Array[]): Uint8Array {
  let total = 0;
  for (const c of chunks) {
    total += c.length;
  }
  const out = new Uint8Array(total);
  let at = 0;
  for (const c of chunks) {
    out.set(c, at);
    at += c.length;
  }
  return out;
}

export interface PdfPage {
  jpeg: Uint8Array;
  imgW: number;
  imgH: number;
  layout: PageLayout;
}

function num(n: number): string {
  return n.toFixed(2);
}

/* Writes a PDF 1.4 file: one JPEG image per page, no metadata added. */
export function buildPdf(pages: PdfPage[]): Uint8Array {
  const enc = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0];
  let offset = 0;
  const put = (b: Uint8Array): void => {
    chunks.push(b);
    offset += b.length;
  };
  const text = (s: string): void => {
    put(enc.encode(s));
  };
  const begin = (id: number): void => {
    offsets[id] = offset;
    text(String(id) + " 0 obj\n");
  };
  const count = pages.length;
  const total = 2 + count * 3;
  text("%PDF-1.4\n");
  put(Uint8Array.from([37, 226, 227, 207, 211, 10]));
  begin(1);
  text("<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  const kids = pages.map((_, i) => String(3 + i * 3) + " 0 R").join(" ");
  begin(2);
  text("<< /Type /Pages /Kids [" + kids + "] /Count " + String(count) + " >>\nendobj\n");
  pages.forEach((p, i) => {
    const pageId = 3 + i * 3;
    const contentId = pageId + 1;
    const imageId = pageId + 2;
    const L = p.layout;
    begin(pageId);
    text(
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " +
        num(L.pageW) +
        " " +
        num(L.pageH) +
        "] /Resources << /XObject << /Im0 " +
        String(imageId) +
        " 0 R >> >> /Contents " +
        String(contentId) +
        " 0 R >>\nendobj\n",
    );
    const content = "q " + num(L.w) + " 0 0 " + num(L.h) + " " + num(L.x) + " " + num(L.y) + " cm /Im0 Do Q\n";
    begin(contentId);
    text("<< /Length " + String(content.length) + " >>\nstream\n" + content + "endstream\nendobj\n");
    begin(imageId);
    text(
      "<< /Type /XObject /Subtype /Image /Width " +
        String(p.imgW) +
        " /Height " +
        String(p.imgH) +
        " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " +
        String(p.jpeg.length) +
        " >>\nstream\n",
    );
    put(p.jpeg);
    text("\nendstream\nendobj\n");
  });
  const xrefAt = offset;
  text("xref\n0 " + String(total + 1) + "\n");
  text("0000000000 65535 f \n");
  for (let id = 1; id <= total; id++) {
    text(String(offsets[id] ?? 0).padStart(10, "0") + " 00000 n \n");
  }
  text("trailer\n<< /Size " + String(total + 1) + " /Root 1 0 R >>\nstartxref\n" + String(xrefAt) + "\n%%EOF\n");
  return joinBytes(chunks);
}

let crcCache: number[] = [];
function crcTable(): number[] {
  if (crcCache.length === 256) return crcCache;
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    t.push(c >>> 0);
  }
  crcCache = t;
  return t;
}

export function crc32(data: Uint8Array): number {
  const t = crcTable();
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    c = (t[(c ^ (data[i] ?? 0)) & 255] ?? 0) ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function le16(v: number): number[] {
  return [v & 255, (v >>> 8) & 255];
}

function le32(v: number): number[] {
  return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
}

export function dosStamp(d: Date): { time: number; date: number } {
  const year = Math.max(1980, d.getFullYear());
  return {
    time: d.getHours() * 2048 + d.getMinutes() * 32 + Math.floor(d.getSeconds() / 2),
    date: (year - 1980) * 512 + (d.getMonth() + 1) * 32 + d.getDate(),
  };
}

export interface ZipEntry {
  name: string;
  data: Uint8Array;
}

/* Writes a ZIP file with stored (uncompressed) entries. PDFs hardly shrink anyway. */
export function buildZip(entries: ZipEntry[], dosTime: number, dosDate: number): Uint8Array {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  let centralSize = 0;
  for (const e of entries) {
    const name = enc.encode(e.name);
    const crc = crc32(e.data);
    const size = e.data.length;
    const local = Uint8Array.from([
      ...le32(0x04034b50),
      ...le16(20),
      ...le16(0x0800),
      ...le16(0),
      ...le16(dosTime),
      ...le16(dosDate),
      ...le32(crc),
      ...le32(size),
      ...le32(size),
      ...le16(name.length),
      ...le16(0),
    ]);
    parts.push(local, name, e.data);
    const head = Uint8Array.from([
      ...le32(0x02014b50),
      ...le16(20),
      ...le16(20),
      ...le16(0x0800),
      ...le16(0),
      ...le16(dosTime),
      ...le16(dosDate),
      ...le32(crc),
      ...le32(size),
      ...le32(size),
      ...le16(name.length),
      ...le16(0),
      ...le16(0),
      ...le16(0),
      ...le16(0),
      ...le32(0),
      ...le32(offset),
    ]);
    central.push(head, name);
    centralSize += head.length + name.length;
    offset += local.length + name.length + size;
  }
  const end = Uint8Array.from([
    ...le32(0x06054b50),
    ...le16(0),
    ...le16(0),
    ...le16(entries.length),
    ...le16(entries.length),
    ...le32(centralSize),
    ...le32(offset),
    ...le16(0),
  ]);
  return joinBytes([...parts, ...central, end]);
}
