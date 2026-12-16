/* CSV and Excel engine. Pure code. Reading .xlsx needs DOMParser and DecompressionStream, both built into modern browsers. */

export const MAX_FILES = 10;
export const MAX_XLSX_FILES = 5;
export const MAX_FILE_BYTES = 4000000;
export const MAX_PASTE_CHARS = 1000000;
export const MAX_CELLS = 250000;
export const MAX_COLS = 16384;
export const MAX_ROWS = 1048576;
export const MAX_READ_ROWS = 200000;
export const MAX_READ_COLS = 1000;
export const MAX_GRID = 1000000;
export const MAX_SHEETS = 30;
export const MAX_UNZIPPED_BYTES = 40000000;
export const MAX_CELL_CHARS = 32767;
export const MAX_COPY_CHARS = 300000;
export const DELIMS = ["auto", "comma", "semicolon", "tab"];
export const OUT_DELIMS = ["comma", "semicolon", "tab"];
export const LAYOUTS = ["one", "many"];
export const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

const OX = "http:" + "//schemas.openxmlformats.org/";
const NS_MAIN = OX + "spreadsheetml/2006/main";
const NS_R = OX + "officeDocument/2006/relationships";
const NS_REL = OX + "package/2006/relationships";
const NS_CT = OX + "package/2006/content-types";
const XML_HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';

export interface ZipEntry {
  name: string;
  data: Uint8Array;
}

export interface ZipFileInfo {
  name: string;
  method: number;
  compSize: number;
  size: number;
  offset: number;
}

export interface SheetInput {
  name: string;
  rows: string[][];
}

export interface SheetData {
  name: string;
  rows: string[][];
  truncated: boolean;
}

export interface WorkbookData {
  sheets: SheetData[];
  omitted: number;
}

export interface BuildOptions {
  header: boolean;
  numbers: boolean;
  dates: boolean;
}

export interface BuildResult {
  data: Uint8Array;
  clipped: number;
}

export interface DecodedText {
  text: string;
  encoding: string;
}

export interface CellInfo {
  kind: string;
  value: string;
}

export interface Counts {
  numbers: number;
  dates: number;
  text: number;
}

export const DEFAULT_BUILD: BuildOptions = { header: true, numbers: true, dates: true };

/* ---------- small helpers ---------- */

export function delimChar(name: string): string {
  if (name === "semicolon") return ";";
  if (name === "tab") return "\t";
  return ",";
}

function pad2(n: number): string {
  return n < 10 ? "0" + n : String(n);
}

export function decodeText(bytes: Uint8Array): DecodedText {
  if (bytes.length >= 2) {
    const a = bytes[0] ?? 0;
    const b = bytes[1] ?? 0;
    if (a === 255 && b === 254) {
      return { text: new TextDecoder("utf-16le").decode(bytes.subarray(2)), encoding: "UTF-16" };
    }
    if (a === 254 && b === 255) {
      return { text: new TextDecoder("utf-16be").decode(bytes.subarray(2)), encoding: "UTF-16" };
    }
  }
  try {
    return { text: new TextDecoder("utf-8", { fatal: true }).decode(bytes), encoding: "UTF-8" };
  } catch {
    return { text: new TextDecoder("windows-1252").decode(bytes), encoding: "Windows-1252" };
  }
}

export function detectDelimiter(text: string): string {
  const cands = [",", ";", "\t"];
  const counts = [0, 0, 0];
  let start = 0;
  while (start < text.length) {
    const c = text.charAt(start);
    if (c === "\n") {
      start += 1;
    } else if (c === "\r") {
      start += 1;
    } else {
      break;
    }
  }
  const limit = Math.min(text.length, start + 20000);
  let inQ = false;
  for (let i = start; i < limit; i += 1) {
    const ch = text.charAt(i);
    if (ch === '"') {
      inQ = !inQ;
      continue;
    }
    if (inQ) continue;
    if (ch === "\n") break;
    if (ch === "\r") break;
    const idx = cands.indexOf(ch);
    if (idx >= 0) counts[idx] = (counts[idx] ?? 0) + 1;
  }
  let best = 0;
  for (let k = 1; k < cands.length; k += 1) {
    if ((counts[k] ?? 0) > (counts[best] ?? 0)) best = k;
  }
  return (counts[best] ?? 0) > 0 ? (cands[best] ?? ",") : ",";
}

export function parseDelimited(input: string, delim: string): string[][] {
  const text = input.charCodeAt(0) === 65279 ? input.slice(1) : input;
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  let touched = false;
  let stopped = false;
  let cellCount = 0;
  const n = text.length;
  let i = 0;
  while (i < n) {
    const ch = text.charAt(i);
    if (inQuotes) {
      if (ch === '"') {
        if (text.charAt(i + 1) === '"') {
          field += '"';
          i += 2;
        } else {
          inQuotes = false;
          i += 1;
        }
      } else {
        field += ch;
        i += 1;
      }
      continue;
    }
    if (ch === '"' && field === "") {
      inQuotes = true;
      touched = true;
      i += 1;
      continue;
    }
    if (ch === delim) {
      row.push(field);
      field = "";
      touched = true;
      i += 1;
      continue;
    }
    if (ch === "\r") {
      i += 1;
      if (text.charAt(i) === "\n") i += 1;
      row.push(field);
      cellCount += row.length;
      rows.push(row);
      row = [];
      field = "";
      touched = false;
      if (cellCount > MAX_CELLS) {
        stopped = true;
        break;
      }
      continue;
    }
    if (ch === "\n") {
      i += 1;
      row.push(field);
      cellCount += row.length;
      rows.push(row);
      row = [];
      field = "";
      touched = false;
      if (cellCount > MAX_CELLS) {
        stopped = true;
        break;
      }
      continue;
    }
    field += ch;
    touched = true;
    i += 1;
  }
  if (!stopped) {
    if (touched) {
      row.push(field);
      rows.push(row);
    } else if (field !== "") {
      row.push(field);
      rows.push(row);
    } else if (row.length > 0) {
      row.push(field);
      rows.push(row);
    }
  }
  return rows;
}

export function trimTrailingEmpty(rows: string[][]): string[][] {
  let end = rows.length;
  while (end > 0) {
    const r = rows[end - 1] ?? [];
    if (r.every((c) => c === "")) {
      end -= 1;
    } else {
      break;
    }
  }
  return end === rows.length ? rows : rows.slice(0, end);
}

/* ---------- cell typing ---------- */

export function isPlainNumber(s: string): boolean {
  if (!/^-?\d+(\.\d+)?$/.test(s)) return false;
  const digits = s.replace(/[^0-9]/g, "");
  if (digits.length > 15) return false;
  const intPart = s.replace("-", "").split(".")[0] ?? "";
  if (intPart.length > 1 && intPart.startsWith("0")) return false;
  return true;
}

export function isoToSerial(s: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return -1;
  const y = Number(s.slice(0, 4));
  const m = Number(s.slice(5, 7));
  const d = Number(s.slice(8, 10));
  const ms = Date.UTC(y, m - 1, d);
  const chk = new Date(ms);
  if (chk.getUTCFullYear() !== y) return -1;
  if (chk.getUTCMonth() !== m - 1) return -1;
  if (chk.getUTCDate() !== d) return -1;
  const serial = Math.round((ms - Date.UTC(1899, 11, 30)) / 86400000);
  return serial >= 61 && serial <= 2958465 ? serial : -1;
}

export function serialToText(serial: number): string {
  if (!(serial >= 0)) return String(serial);
  if (serial > 2958465) return String(serial);
  let days = Math.floor(serial);
  let secs = Math.round((serial - days) * 86400);
  if (secs >= 86400) {
    secs -= 86400;
    days += 1;
  }
  const hh = Math.floor(secs / 3600);
  const mm = Math.floor((secs % 3600) / 60);
  const ss = secs % 60;
  const time = pad2(hh) + ":" + pad2(mm) + ":" + pad2(ss);
  if (days === 0) return time;
  const iso = new Date(Date.UTC(1899, 11, 30) + days * 86400000).toISOString().slice(0, 10);
  return secs > 0 ? iso + " " + time : iso;
}

export function cellInfo(raw: string, opt: BuildOptions): CellInfo {
  if (raw === "") return { kind: "empty", value: "" };
  const t = raw.trim();
  if (opt.numbers && isPlainNumber(t)) return { kind: "number", value: t };
  if (opt.dates) {
    const serial = isoToSerial(t);
    if (serial > 0) return { kind: "date", value: String(serial) };
  }
  return { kind: "text", value: raw };
}

export function countKinds(rows: string[][], opt: BuildOptions): Counts {
  const c: Counts = { numbers: 0, dates: 0, text: 0 };
  for (let r = 0; r < rows.length; r += 1) {
    const row = rows[r] ?? [];
    for (let k = 0; k < row.length; k += 1) {
      const raw = row[k] ?? "";
      if (raw === "") continue;
      if (opt.header && r === 0) {
        c.text += 1;
        continue;
      }
      const info = cellInfo(raw, opt);
      if (info.kind === "number") {
        c.numbers += 1;
      } else if (info.kind === "date") {
        c.dates += 1;
      } else {
        c.text += 1;
      }
    }
  }
  return c;
}

/* ---------- names ---------- */

export function colName(i: number): string {
  let n = i + 1;
  let s = "";
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

function refCol(ref: string): number {
  let n = 0;
  let seen = false;
  for (let i = 0; i < ref.length; i += 1) {
    const c = ref.charCodeAt(i);
    let v = 0;
    if (c >= 65 && c <= 90) {
      v = c - 64;
    } else if (c >= 97 && c <= 122) {
      v = c - 96;
    } else {
      break;
    }
    n = n * 26 + v;
    seen = true;
  }
  return seen ? n - 1 : -1;
}

export function fileBase(name: string): string {
  const dot = name.lastIndexOf(".");
  const b = (dot > 0 ? name.slice(0, dot) : name).trim();
  return b === "" ? "file" : b;
}

export function safeFileName(s: string): string {
  const cleaned = s.replace(/[\\\/:*?"<>]/g, "-").trim();
  return cleaned === "" ? "file" : cleaned.slice(0, 80);
}

export function uniqueName(name: string, used: string[]): string {
  const dot = name.lastIndexOf(".");
  const stem = dot > 0 ? name.slice(0, dot) : name;
  const ext = dot > 0 ? name.slice(dot) : "";
  let out = name;
  let k = 2;
  while (used.indexOf(out.toLowerCase()) >= 0) {
    out = stem + "-" + k + ext;
    k += 1;
  }
  used.push(out.toLowerCase());
  return out;
}

export function uniqueSheetName(raw: string, used: string[], n: number): string {
  let base = raw.replace(/[\[\]:*?\/\\]/g, " ").replace(/\s+/g, " ").trim();
  while (base.startsWith("'")) base = base.slice(1);
  while (base.endsWith("'")) base = base.slice(0, -1);
  if (base === "") base = "Sheet" + n;
  base = base.slice(0, 31);
  let name = base;
  let k = 2;
  while (used.indexOf(name.toLowerCase()) >= 0) {
    const suffix = " " + k;
    name = base.slice(0, 31 - suffix.length) + suffix;
    k += 1;
  }
  used.push(name.toLowerCase());
  return name;
}

function xmlText(s: string): string {
  let out = "";
  let start = 0;
  for (let i = 0; i < s.length; i += 1) {
    const c = s.charCodeAt(i);
    let hit = true;
    let rep = "";
    if (c === 38) {
      rep = "&amp;";
    } else if (c === 60) {
      rep = "&lt;";
    } else if (c === 62) {
      rep = "&gt;";
    } else if (c === 34) {
      rep = "&quot;";
    } else if (c < 32 && c !== 9 && c !== 10 && c !== 13) {
      rep = "";
    } else {
      hit = false;
    }
    if (hit) {
      out += s.slice(start, i) + rep;
      start = i + 1;
    }
  }
  return out + s.slice(start);
}

/* ---------- ZIP writing and reading ---------- */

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

function view(data: Uint8Array): DataView {
  return new DataView(data.buffer, data.byteOffset, data.byteLength);
}

export function listZip(data: Uint8Array): ZipFileInfo[] {
  if (data.length < 22) throw new Error("notZip");
  const dv = view(data);
  let eocd = -1;
  const minPos = Math.max(0, data.length - 65557);
  for (let p = data.length - 22; p >= minPos; p -= 1) {
    if (dv.getUint32(p, true) === 0x06054b50) {
      eocd = p;
      break;
    }
  }
  if (eocd < 0) throw new Error("notZip");
  const count = dv.getUint16(eocd + 10, true);
  let p2 = dv.getUint32(eocd + 16, true);
  if (p2 >= data.length) throw new Error("badZip");
  const dec = new TextDecoder("utf-8");
  const out: ZipFileInfo[] = [];
  for (let i = 0; i < count; i += 1) {
    if (p2 + 46 > data.length) throw new Error("badZip");
    if (dv.getUint32(p2, true) !== 0x02014b50) throw new Error("badZip");
    const flags = dv.getUint16(p2 + 8, true);
    const method = dv.getUint16(p2 + 10, true);
    const compSize = dv.getUint32(p2 + 20, true);
    const size = dv.getUint32(p2 + 24, true);
    const nameLen = dv.getUint16(p2 + 28, true);
    const extraLen = dv.getUint16(p2 + 30, true);
    const commentLen = dv.getUint16(p2 + 32, true);
    const offset = dv.getUint32(p2 + 42, true);
    if ((flags & 1) !== 0) throw new Error("encrypted");
    if (compSize === 0xffffffff) throw new Error("zip64");
    if (p2 + 46 + nameLen > data.length) throw new Error("badZip");
    const name = dec.decode(data.subarray(p2 + 46, p2 + 46 + nameLen));
    out.push({ name, method, compSize, size, offset });
    p2 += 46 + nameLen + extraLen + commentLen;
  }
  return out;
}

async function inflateRaw(bytes: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === "undefined") throw new Error("noInflate");
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  const buf = await new Response(stream).arrayBuffer();
  if (buf.byteLength > MAX_UNZIPPED_BYTES) throw new Error("tooBig");
  return new Uint8Array(buf);
}

export async function readEntry(data: Uint8Array, info: ZipFileInfo): Promise<Uint8Array> {
  if (info.size > MAX_UNZIPPED_BYTES) throw new Error("tooBig");
  const dv = view(data);
  const p = info.offset;
  if (p + 30 > data.length) throw new Error("badZip");
  if (dv.getUint32(p, true) !== 0x04034b50) throw new Error("badZip");
  const nameLen = dv.getUint16(p + 26, true);
  const extraLen = dv.getUint16(p + 28, true);
  const start = p + 30 + nameLen + extraLen;
  const end = start + info.compSize;
  if (end > data.length) throw new Error("badZip");
  const raw = data.subarray(start, end);
  if (info.method === 0) return raw;
  if (info.method !== 8) throw new Error("badZip");
  return inflateRaw(raw);
}

async function readText(data: Uint8Array, info: ZipFileInfo): Promise<string> {
  const bytes = await readEntry(data, info);
  return new TextDecoder("utf-8").decode(bytes);
}

/* ---------- writing .xlsx ---------- */

function sheetXml(rows: string[][], opt: BuildOptions): { xml: string; clipped: number } {
  let width = 0;
  for (const r of rows) {
    if (r.length > width) width = r.length;
  }
  const names: string[] = [];
  for (let c = 0; c < width; c += 1) names.push(colName(c));
  let clipped = 0;
  const out: string[] = [];
  out.push(XML_HEAD);
  out.push('<worksheet xmlns="' + NS_MAIN + '">');
  const frozen = opt.header && rows.length > 1;
  out.push(
    '<sheetViews><sheetView workbookViewId="0">' +
      (frozen ? '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft"/>' : "") +
      "</sheetView></sheetViews>",
  );
  out.push('<sheetFormatPr defaultRowHeight="15"/>');
  if (width > 0) {
    const sample = Math.min(rows.length, 200);
    const cols: string[] = ["<cols>"];
    for (let c = 0; c < width; c += 1) {
      let best = 0;
      for (let r = 0; r < sample; r += 1) {
        const len = (rows[r]?.[c] ?? "").length;
        if (len > best) best = len;
      }
      const w = Math.min(50, Math.max(8, best + 2));
      cols.push('<col min="' + (c + 1) + '" max="' + (c + 1) + '" width="' + w + '" customWidth="1"/>');
    }
    cols.push("</cols>");
    out.push(cols.join(""));
  }
  out.push("<sheetData>");
  for (let r = 0; r < rows.length; r += 1) {
    const row = rows[r] ?? [];
    const isHead = opt.header && r === 0;
    const cells: string[] = [];
    for (let c = 0; c < row.length; c += 1) {
      const raw = row[c] ?? "";
      if (raw === "") continue;
      const ref = (names[c] ?? "A") + (r + 1);
      const info: CellInfo = isHead ? { kind: "text", value: raw } : cellInfo(raw, opt);
      if (info.kind === "number") {
        cells.push('<c r="' + ref + '"><v>' + info.value + "</v></c>");
      } else if (info.kind === "date") {
        cells.push('<c r="' + ref + '" s="2"><v>' + info.value + "</v></c>");
      } else {
        let text = info.value;
        if (text.length > MAX_CELL_CHARS) {
          text = text.slice(0, MAX_CELL_CHARS);
          clipped += 1;
        }
        cells.push(
          '<c r="' + ref + '" t="inlineStr"' + (isHead ? ' s="1"' : "") +
            '><is><t xml:space="preserve">' + xmlText(text) + "</t></is></c>",
        );
      }
    }
    if (cells.length > 0) out.push('<row r="' + (r + 1) + '">' + cells.join("") + "</row>");
  }
  out.push("</sheetData>");
  if (frozen && width > 0) {
    out.push('<autoFilter ref="A1:' + (names[width - 1] ?? "A") + rows.length + '"/>');
  }
  out.push("</worksheet>");
  return { xml: out.join(""), clipped };
}

const STYLES_XML =
  XML_HEAD +
  '<styleSheet xmlns="' + NS_MAIN + '">' +
  '<numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy-mm-dd"/></numFmts>' +
  '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
  '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
  '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
  '<cellXfs count="3">' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
  '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
  '<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
  "</cellXfs>" +
  '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
  "</styleSheet>";

export function buildWorkbook(sheets: SheetInput[], opt: BuildOptions): BuildResult {
  const enc = new TextEncoder();
  const entries: ZipEntry[] = [];
  const used: string[] = [];
  const sheetNames: string[] = [];
  const sheetFiles: string[] = [];
  let clipped = 0;
  let n = 0;
  for (const s of sheets) {
    n += 1;
    sheetNames.push(uniqueSheetName(s.name, used, n));
    const built = sheetXml(s.rows, opt);
    clipped += built.clipped;
    sheetFiles.push(built.xml);
  }
  const ct: string[] = [
    XML_HEAD,
    '<Types xmlns="' + NS_CT + '">',
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
    '<Default Extension="xml" ContentType="application/xml"/>',
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>',
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>',
  ];
  for (let i = 0; i < sheetFiles.length; i += 1) {
    ct.push(
      '<Override PartName="/xl/worksheets/sheet' + (i + 1) +
        '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>',
    );
  }
  ct.push("</Types>");
  const wb: string[] = [XML_HEAD, '<workbook xmlns="' + NS_MAIN + '" xmlns:r="' + NS_R + '"><sheets>'];
  const rels: string[] = [XML_HEAD, '<Relationships xmlns="' + NS_REL + '">'];
  for (let i = 0; i < sheetNames.length; i += 1) {
    wb.push('<sheet name="' + xmlText(sheetNames[i] ?? "") + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>');
    rels.push(
      '<Relationship Id="rId' + (i + 1) + '" Type="' + NS_R + '/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>',
    );
  }
  wb.push("</sheets></workbook>");
  rels.push(
    '<Relationship Id="rId' + (sheetNames.length + 1) + '" Type="' + NS_R + '/styles" Target="styles.xml"/>',
  );
  rels.push("</Relationships>");
  const rootRels =
    XML_HEAD +
    '<Relationships xmlns="' + NS_REL + '"><Relationship Id="rId1" Type="' + NS_R +
    '/officeDocument" Target="xl/workbook.xml"/></Relationships>';
  entries.push({ name: "[Content_Types].xml", data: enc.encode(ct.join("")) });
  entries.push({ name: "_rels/.rels", data: enc.encode(rootRels) });
  entries.push({ name: "xl/workbook.xml", data: enc.encode(wb.join("")) });
  entries.push({ name: "xl/_rels/workbook.xml.rels", data: enc.encode(rels.join("")) });
  entries.push({ name: "xl/styles.xml", data: enc.encode(STYLES_XML) });
  for (let i = 0; i < sheetFiles.length; i += 1) {
    entries.push({ name: "xl/worksheets/sheet" + (i + 1) + ".xml", data: enc.encode(sheetFiles[i] ?? "") });
  }
  return { data: buildZip(entries), clipped };
}

/* ---------- reading .xlsx ---------- */

function parseXml(text: string): Document {
  const doc = new DOMParser().parseFromString(text, "application/xml");
  if (doc.getElementsByTagName("parsererror").length > 0) throw new Error("badXml");
  return doc;
}

function kids(el: Element, name: string): Element[] {
  const out: Element[] = [];
  for (let i = 0; i < el.children.length; i += 1) {
    const k = el.children.item(i);
    if (!k) continue;
    if (k.localName === name) out.push(k);
  }
  return out;
}

function allText(el: Element): string {
  const ts = el.getElementsByTagNameNS("*", "t");
  let out = "";
  for (let i = 0; i < ts.length; i += 1) {
    const t = ts.item(i);
    if (!t) continue;
    const p = t.parentElement;
    if (p && p.localName === "rPh") continue;
    out += t.textContent ?? "";
  }
  return out;
}

function isDateFormat(id: number, code: string): boolean {
  if (code === "") {
    const ranges = [
      [14, 22],
      [27, 36],
      [45, 47],
      [50, 58],
    ];
    for (const r of ranges) {
      if (id >= (r[0] ?? 0) && id <= (r[1] ?? 0)) return true;
    }
    return false;
  }
  const cleaned = code.replace(/"[^"]*"/g, "").replace(/\[[^\]]*\]/g, "").replace(/\\./g, "");
  return /[ymdhs]/i.test(cleaned);
}

function readDateFlags(xml: string): boolean[] {
  const doc = parseXml(xml);
  const codes = new Map<number, string>();
  const nf = doc.getElementsByTagNameNS("*", "numFmt");
  for (let i = 0; i < nf.length; i += 1) {
    const el = nf.item(i);
    if (!el) continue;
    codes.set(Number(el.getAttribute("numFmtId") ?? ""), el.getAttribute("formatCode") ?? "");
  }
  const flags: boolean[] = [];
  const first = doc.getElementsByTagNameNS("*", "cellXfs").item(0);
  if (!first) return flags;
  for (let k = 0; k < first.children.length; k += 1) {
    const xf = first.children.item(k);
    if (!xf) continue;
    if (xf.localName !== "xf") continue;
    const id = Number(xf.getAttribute("numFmtId") ?? "0");
    flags.push(isDateFormat(id, codes.get(id) ?? ""));
  }
  return flags;
}

function cellText(el: Element, shared: string[], dateFlags: boolean[]): string {
  const t = el.getAttribute("t") ?? "";
  const vs = kids(el, "v");
  const first = vs[0];
  const v = first ? (first.textContent ?? "") : "";
  if (t === "inlineStr") {
    const is = kids(el, "is")[0];
    return is ? allText(is) : "";
  }
  if (t === "s") {
    const idx = Number(v);
    return Number.isInteger(idx) ? (shared[idx] ?? "") : "";
  }
  if (t === "b") return v === "1" ? "TRUE" : "FALSE";
  if (t === "str") return v;
  if (t === "e") return v;
  if (t === "d") return v;
  if (v === "") return "";
  const num = Number(v);
  if (!Number.isFinite(num)) return v;
  const sIdx = Number(el.getAttribute("s") ?? "0");
  if (dateFlags[sIdx] === true) return serialToText(num);
  return String(Number(num.toPrecision(15)));
}

function readSheet(
  xml: string,
  shared: string[],
  dateFlags: boolean[],
  budget: number,
): { rows: string[][]; truncated: boolean; cells: number } {
  const doc = parseXml(xml);
  const rowEls = doc.getElementsByTagNameNS("*", "row");
  const rows: string[][] = [];
  let cells = 0;
  let truncated = false;
  let seqRow = 0;
  for (let i = 0; i < rowEls.length; i += 1) {
    const rowEl = rowEls.item(i);
    if (!rowEl) continue;
    const rAttr = Number(rowEl.getAttribute("r") ?? "");
    const rowIdx = Number.isFinite(rAttr) && rAttr > 0 ? Math.floor(rAttr) : seqRow + 1;
    seqRow = rowIdx;
    if (rowIdx > MAX_READ_ROWS) {
      truncated = true;
      break;
    }
    const out: string[] = [];
    let seqCol = 0;
    let over = false;
    for (let k = 0; k < rowEl.children.length; k += 1) {
      const el = rowEl.children.item(k);
      if (!el) continue;
      if (el.localName !== "c") continue;
      const ref = el.getAttribute("r") ?? "";
      const refIdx = refCol(ref);
      const colIdx = refIdx >= 0 ? refIdx : seqCol;
      seqCol = colIdx + 1;
      if (colIdx >= MAX_READ_COLS) {
        truncated = true;
        continue;
      }
      const text = cellText(el, shared, dateFlags);
      if (text === "") continue;
      while (out.length < colIdx) out.push("");
      out[colIdx] = text;
      cells += 1;
      if (cells > budget) {
        truncated = true;
        over = true;
        break;
      }
    }
    while (rows.length < rowIdx - 1) rows.push([]);
    rows.push(out);
    if (over) break;
  }
  return { rows: finishRows(rows), truncated, cells };
}

function finishRows(input: string[][]): string[][] {
  const rows = trimTrailingEmpty(input);
  let width = 0;
  for (const r of rows) {
    if (r.length > width) width = r.length;
  }
  if (rows.length * width > MAX_GRID) throw new Error("tooBig");
  return rows.map((r) => {
    if (r.length >= width) return r;
    const padded = r.slice();
    while (padded.length < width) padded.push("");
    return padded;
  });
}

export async function readXlsx(data: Uint8Array): Promise<WorkbookData> {
  if (data.length >= 2) {
    if ((data[0] ?? 0) === 0xd0 && (data[1] ?? 0) === 0xcf) throw new Error("oldExcel");
  }
  const files = listZip(data);
  const byName = new Map<string, ZipFileInfo>();
  for (const f of files) byName.set(f.name.toLowerCase(), f);
  const wbInfo = byName.get("xl/workbook.xml");
  if (!wbInfo) throw new Error("notXlsx");
  const wbDoc = parseXml(await readText(data, wbInfo));
  const sheetEls = wbDoc.getElementsByTagNameNS("*", "sheet");
  const rels = new Map<string, string>();
  const relInfo = byName.get("xl/_rels/workbook.xml.rels");
  if (relInfo) {
    const relDoc = parseXml(await readText(data, relInfo));
    const rl = relDoc.getElementsByTagNameNS("*", "Relationship");
    for (let i = 0; i < rl.length; i += 1) {
      const el = rl.item(i);
      if (!el) continue;
      rels.set(el.getAttribute("Id") ?? "", el.getAttribute("Target") ?? "");
    }
  }
  const shared: string[] = [];
  const ssInfo = byName.get("xl/sharedstrings.xml");
  if (ssInfo) {
    const ssDoc = parseXml(await readText(data, ssInfo));
    const sis = ssDoc.getElementsByTagNameNS("*", "si");
    for (let i = 0; i < sis.length; i += 1) {
      const si = sis.item(i);
      shared.push(si ? allText(si) : "");
    }
  }
  let dateFlags: boolean[] = [];
  const stInfo = byName.get("xl/styles.xml");
  if (stInfo) dateFlags = readDateFlags(await readText(data, stInfo));
  const sheets: SheetData[] = [];
  let budget = MAX_CELLS;
  let omitted = 0;
  for (let i = 0; i < sheetEls.length; i += 1) {
    const el = sheetEls.item(i);
    if (!el) continue;
    if (sheets.length >= MAX_SHEETS) {
      omitted += 1;
      continue;
    }
    if (budget <= 0) {
      omitted += 1;
      continue;
    }
    const name = el.getAttribute("name") ?? "Sheet" + (i + 1);
    const rid = el.getAttributeNS(NS_R, "id") ?? el.getAttribute("r:id") ?? "";
    const target = rels.get(rid) ?? "";
    let path = "xl/worksheets/sheet" + (i + 1) + ".xml";
    if (target !== "") path = target.startsWith("/") ? target.slice(1) : "xl/" + target;
    const info = byName.get(path.toLowerCase());
    if (!info) continue;
    const res = readSheet(await readText(data, info), shared, dateFlags, budget);
    budget -= res.cells;
    sheets.push({ name, rows: res.rows, truncated: res.truncated });
  }
  return { sheets, omitted };
}

/* ---------- writing CSV ---------- */

function csvCell(raw: string, delim: string, protect: boolean): string {
  let v = raw;
  if (protect && v.length > 0) {
    const f = v.charAt(0);
    const risky = "=@".indexOf(f) >= 0 ? true : "+-".indexOf(f) >= 0 ? !/^[+-]?[0-9][0-9.,]*$/.test(v) : false;
    if (risky) v = "'" + v;
  }
  const needs = [delim, '"', "\n", "\r"].some((c) => v.indexOf(c) >= 0);
  return needs ? '"' + v.replace(/"/g, '""') + '"' : v;
}

export function toCsv(rows: string[][], delim: string, protect: boolean): string {
  const lines: string[] = [];
  for (const row of rows) {
    lines.push(row.map((v) => csvCell(v, delim, protect)).join(delim));
  }
  return lines.join("\r\n");
}

export function csvBytes(text: string, bom: boolean): Uint8Array {
  const body = new TextEncoder().encode(text);
  if (!bom) return body;
  const out = new Uint8Array(body.length + 3);
  out[0] = 239;
  out[1] = 187;
  out[2] = 191;
  out.set(body, 3);
  return out;
}

/* ---------- example data ---------- */

export const EXAMPLE_CSV = [
  "Date,Customer,Code,Qty,Price",
  "2026-12-01,Ayesha Khan,00123,3,4.50",
  '2026-12-02,"Smith, John",00124,10,2.25',
  "2026-12-03,Maria Lopez,00125,1,18.00",
  "2026-12-04,Omar Farooq,00126,2,25",
].join("\n");

export const EXAMPLE_SHEETS: SheetInput[] = [
  { name: "Orders", rows: parseDelimited(EXAMPLE_CSV, ",") },
  {
    name: "Customers",
    rows: [
      ["Customer", "City"],
      ["Ayesha Khan", "Lahore"],
      ["Smith, John", "Leeds"],
      ["Maria Lopez", "Madrid"],
    ],
  },
];
