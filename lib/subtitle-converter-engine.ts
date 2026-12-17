/* Subtitle converter engine. Pure functions, no DOM. */

export const TAB_KEYS = ["one", "many"] as const;
export const OUT_KEYS = ["srt", "vtt", "sbv", "txt"] as const;
export const STRETCH_KEYS = ["off", "a", "b", "c", "d"] as const;
export const ENC_KEYS = ["auto", "utf-8", "windows-1252", "windows-1256"] as const;

export const MAX_TEXT_CHARS = 1000000;
export const MAX_FILE_BYTES = 2000000;
export const MAX_FILES = 40;
export const MAX_SHIFT_SECONDS = 36000;

export interface Settings {
  tab: string;
  out: string;
  stretch: string;
  enc: string;
  strip: boolean;
  crlf: boolean;
  shift: string;
}

export const DEFAULTS: Settings = {
  tab: "one",
  out: "vtt",
  stretch: "off",
  enc: "auto",
  strip: false,
  crlf: false,
  shift: "0",
};

export interface Cue {
  start: number;
  end: number;
  lines: string[];
}

export interface ParseResult {
  cues: Cue[];
  skipped: number;
  loose: number;
  firstBad: string;
}

export interface ChangeResult {
  cues: Cue[];
  dropped: number;
  clamped: number;
}

export interface ConvertResult {
  ok: boolean;
  reason: string;
  output: string;
  count: number;
  skipped: number;
  loose: number;
  dropped: number;
  clamped: number;
  detected: string;
  firstBad: string;
}

export interface Decoded {
  text: string;
  used: string;
}

export interface ZipEntry {
  name: string;
  data: Uint8Array;
}

/* subtitle frame rate to video frame rate: new time = old time * num / den */
const STRETCH_TABLE: Record<string, number[]> = {
  a: [25025, 24000],
  b: [24000, 25025],
  c: [25, 24],
  d: [24, 25],
};

export const EXAMPLE_SRT =
  "1\n00:00:01,000 --> 00:00:03,500\nWelcome to the show.\n\n" +
  "2\n00:00:04,000 --> 00:00:06,250\n<i>This is a sample line</i>\nthat spans two lines.\n\n" +
  "3\n00:00:07,000 --> 00:00:09,000\nLast line.\n";

export const EXAMPLE_VTT =
  "WEBVTT\n\n00:00:02.000 --> 00:00:04.000\nSecond file, first line.\n\n" +
  "00:00:05.000 --> 00:00:07.500\nSecond file, second line.\n";

function has(keys: readonly string[], v: string): boolean {
  return keys.indexOf(v) >= 0;
}

function two(n: number): string {
  return String(n).padStart(2, "0");
}

export function cleanSettings(p: Partial<Settings>): Settings {
  const pick = (v: unknown, keys: readonly string[], fb: string): string =>
    typeof v === "string" && has(keys, v) ? v : fb;
  return {
    tab: pick(p.tab, TAB_KEYS, DEFAULTS.tab),
    out: pick(p.out, OUT_KEYS, DEFAULTS.out),
    stretch: pick(p.stretch, STRETCH_KEYS, DEFAULTS.stretch),
    enc: pick(p.enc, ENC_KEYS, DEFAULTS.enc),
    strip: p.strip === true,
    crlf: p.crlf === true,
    shift: "0",
  };
}

export function emptyResult(): ConvertResult {
  return {
    ok: false,
    reason: "empty",
    output: "",
    count: 0,
    skipped: 0,
    loose: 0,
    dropped: 0,
    clamped: 0,
    detected: "",
    firstBad: "",
  };
}

function normalise(text: string): string {
  return text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
}

/* "1.5", "-2", "2,5" to milliseconds. NaN when it cannot be read or is too large. */
export function parseShiftMs(text: string): number {
  const t = text.trim().replace(",", ".");
  if (t === "") return 0;
  const v = Number(t);
  if (!Number.isFinite(v)) return NaN;
  if (Math.abs(v) > MAX_SHIFT_SECONDS) return NaN;
  return Math.round(v * 1000);
}

export function parseStamp(s: string): number {
  const m = s.trim().match(/^(?:(\d+):)?(\d{1,2}):(\d{2})[.,](\d{1,3})$/);
  if (!m) return -1;
  const h = m[1] ? Number(m[1]) : 0;
  const mi = Number(m[2] ?? "0");
  const se = Number(m[3] ?? "0");
  const frac = Number(((m[4] ?? "0") + "00").slice(0, 3));
  if (mi > 59) return -1;
  if (se > 59) return -1;
  return ((h * 60 + mi) * 60 + se) * 1000 + frac;
}

export function stampText(ms: number, sep: string, padHour: boolean): string {
  const t = Math.max(0, Math.round(ms));
  const h = Math.floor(t / 3600000);
  const m = Math.floor((t % 3600000) / 60000);
  const s = Math.floor((t % 60000) / 1000);
  const f = t % 1000;
  const hh = padHour ? two(h) : String(h);
  return hh + ":" + two(m) + ":" + two(s) + sep + String(f).padStart(3, "0");
}

function splitBlocks(text: string): string[][] {
  const blocks: string[][] = [];
  let cur: string[] = [];
  const all = normalise(text).split("\n");
  for (const raw of all) {
    if (raw.trim() === "") {
      if (cur.length > 0) {
        blocks.push(cur);
        cur = [];
      }
    } else {
      cur.push(raw.replace(/\s+$/, ""));
    }
  }
  if (cur.length > 0) blocks.push(cur);
  return blocks;
}

function tryTiming(line: string): number[] {
  if (line.indexOf("-->") >= 0) {
    const parts = line.split("-->");
    const a = parseStamp((parts[0] ?? "").trim());
    const rest = ((parts[1] ?? "").trim().split(/\s+/)[0]) ?? "";
    const b = parseStamp(rest);
    if (a >= 0 && b >= 0) return [a, b];
    return [];
  }
  const m = line
    .trim()
    .match(/^(\d+:\d{2}:\d{2}[.,]\d{1,3})\s*,\s*(\d+:\d{2}:\d{2}[.,]\d{1,3})$/);
  if (!m) return [];
  const a = parseStamp(m[1] ?? "");
  const b = parseStamp(m[2] ?? "");
  if (a >= 0 && b >= 0) return [a, b];
  return [];
}

export function detectFormat(text: string): string {
  const t = normalise(text).trim();
  if (t === "") return "";
  if (t.toUpperCase().startsWith("WEBVTT")) return "vtt";
  if (/\d:\d{2}:\d{2},\d{1,3}\s*-->/.test(t)) return "srt";
  if (/\d:\d{2}[.]\d{1,3}\s*-->/.test(t)) return "vtt";
  if (/^\d+:\d{2}:\d{2}[.]\d{1,3},\d+:\d{2}:\d{2}[.]\d{1,3}/m.test(t)) return "sbv";
  return "";
}

export function parseSubtitles(text: string): ParseResult {
  const cues: Cue[] = [];
  let skipped = 0;
  let loose = 0;
  let firstBad = "";
  const blocks = splitBlocks(text);
  for (const block of blocks) {
    let idx = -1;
    let arrow = -1;
    let t: number[] = [];
    const limit = Math.min(2, block.length);
    for (let i = 0; i < limit; i++) {
      const line = block[i] ?? "";
      const r = tryTiming(line);
      if (r.length === 2) {
        idx = i;
        t = r;
        break;
      }
      if (arrow < 0 && line.indexOf("-->") >= 0) arrow = i;
    }
    if (idx >= 0) {
      const s = t[0] ?? 0;
      const e = t[1] ?? 0;
      if (e < s) {
        skipped += 1;
        if (firstBad === "") firstBad = (block[idx] ?? "").slice(0, 80);
      } else {
        cues.push({ start: s, end: e, lines: block.slice(idx + 1) });
      }
      continue;
    }
    if (arrow >= 0) {
      skipped += 1;
      if (firstBad === "") firstBad = (block[arrow] ?? "").slice(0, 80);
      continue;
    }
    const first = (block[0] ?? "").trim();
    const up = first.toUpperCase();
    const isMeta = ["WEBVTT", "NOTE", "STYLE", "REGION"].some((k) => up.startsWith(k));
    const isNum = /^\d+$/.test(first) && block.length === 1;
    if (!isMeta && !isNum) loose += 1;
  }
  return { cues, skipped, loose, firstBad };
}

function stripMarkup(line: string): string {
  return line.replace(/<[^>]*>/g, "").replace(/\{\\[^}]*\}/g, "");
}

function decodeEntities(line: string): string {
  return line
    .replace(/\u0026nbsp;/g, " ")
    .replace(/\u0026lt;/g, "<")
    .replace(/\u0026gt;/g, ">")
    .replace(/\u0026amp;/g, "\u0026");
}

export function applyChanges(
  cues: Cue[],
  shiftMs: number,
  stretchKey: string,
  strip: boolean,
): ChangeResult {
  const pair = STRETCH_TABLE[stretchKey] ?? [1, 1];
  const num = pair[0] ?? 1;
  const den = pair[1] ?? 1;
  const out: Cue[] = [];
  let dropped = 0;
  let clamped = 0;
  for (const c of cues) {
    let s = Math.round((c.start * num) / den) + shiftMs;
    const e = Math.round((c.end * num) / den) + shiftMs;
    if (e < 0) {
      dropped += 1;
      continue;
    }
    if (s < 0) {
      s = 0;
      clamped += 1;
    }
    const lines = strip
      ? c.lines.map((l) => stripMarkup(l)).filter((l) => l.trim() !== "")
      : c.lines;
    out.push({ start: s, end: e, lines });
  }
  const sorted = out.slice().sort((x, y) => x.start - y.start);
  return { cues: sorted, dropped, clamped };
}

function plainLine(lines: string[]): string {
  return lines
    .map((l) => decodeEntities(stripMarkup(l)))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

export function formatCues(cues: Cue[], out: string, crlf: boolean): string {
  const nl = crlf ? "\r\n" : "\n";
  const chunks: string[] = [];
  if (out === "txt") {
    for (const c of cues) {
      const line = plainLine(c.lines);
      if (line !== "") chunks.push(line);
    }
    return chunks.join(nl) + (chunks.length > 0 ? nl : "");
  }
  let n = 0;
  for (const c of cues) {
    n += 1;
    let head = "";
    if (out === "srt") {
      head =
        String(n) + nl + stampText(c.start, ",", true) + " --> " + stampText(c.end, ",", true);
    } else if (out === "vtt") {
      head = stampText(c.start, ".", true) + " --> " + stampText(c.end, ".", true);
    } else {
      head = stampText(c.start, ".", false) + "," + stampText(c.end, ".", false);
    }
    chunks.push(head + nl + c.lines.join(nl));
  }
  const body = chunks.join(nl + nl) + (chunks.length > 0 ? nl : "");
  return out === "vtt" ? "WEBVTT" + nl + nl + body : body;
}

export function convertText(text: string, s: Settings): ConvertResult {
  const base = emptyResult();
  if (text.trim() === "") return base;
  if (text.length > MAX_TEXT_CHARS) return { ...base, reason: "toolong" };
  const shiftMs = parseShiftMs(s.shift);
  if (Number.isNaN(shiftMs)) return { ...base, reason: "shift" };
  const parsed = parseSubtitles(text);
  const detected = detectFormat(text);
  if (parsed.cues.length === 0) {
    return {
      ...base,
      reason: "nocues",
      detected,
      skipped: parsed.skipped,
      loose: parsed.loose,
      firstBad: parsed.firstBad,
    };
  }
  const ch = applyChanges(parsed.cues, shiftMs, s.stretch, s.strip);
  if (ch.cues.length === 0) {
    return {
      ...base,
      reason: "alldropped",
      detected,
      skipped: parsed.skipped,
      loose: parsed.loose,
      dropped: ch.dropped,
      firstBad: parsed.firstBad,
    };
  }
  return {
    ok: true,
    reason: "",
    output: formatCues(ch.cues, s.out, s.crlf),
    count: ch.cues.length,
    skipped: parsed.skipped,
    loose: parsed.loose,
    dropped: ch.dropped,
    clamped: ch.clamped,
    detected,
    firstBad: parsed.firstBad,
  };
}

function safeDecode(label: string, body: Uint8Array): string {
  try {
    return new TextDecoder(label).decode(body as BufferSource);
  } catch {
    return new TextDecoder("utf-8").decode(body as BufferSource);
  }
}

export function decodeBytes(bytes: Uint8Array, enc: string): Decoded {
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    return { text: safeDecode("utf-16le", bytes.subarray(2)), used: "utf-16le" };
  }
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    return { text: safeDecode("utf-16be", bytes.subarray(2)), used: "utf-16be" };
  }
  const hasBom =
    bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf;
  const body = hasBom ? bytes.subarray(3) : bytes;
  if (enc === "auto") {
    try {
      const t = new TextDecoder("utf-8", { fatal: true }).decode(body as BufferSource);
      return { text: t, used: "utf-8" };
    } catch {
      return { text: safeDecode("windows-1252", body), used: "windows-1252" };
    }
  }
  const label = has(ENC_KEYS, enc) ? enc : "utf-8";
  return { text: safeDecode(label, body), used: label };
}

export function outFileName(name: string, out: string): string {
  const dot = name.lastIndexOf(".");
  const ext = dot >= 0 ? name.slice(dot + 1).toLowerCase() : "";
  const known = ["srt", "vtt", "sbv", "txt", "sub", "ass", "ssa"];
  const stem = known.indexOf(ext) >= 0 ? name.slice(0, dot) : name;
  const safe = stem.replace(/[\\\/:*?"<>\u007c]/g, "_").trim();
  return (safe === "" ? "subtitles" : safe) + "." + out;
}

export function uniqueName(name: string, used: string[]): string {
  if (used.indexOf(name) < 0) return name;
  const dot = name.lastIndexOf(".");
  const stem = dot > 0 ? name.slice(0, dot) : name;
  const ext = dot > 0 ? name.slice(dot) : "";
  let n = 2;
  while (used.indexOf(stem + " (" + String(n) + ")" + ext) >= 0) n += 1;
  return stem + " (" + String(n) + ")" + ext;
}

const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    t.push(c >>> 0);
  }
  return t;
})();

export function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    c = (CRC_TABLE[(c ^ (data[i] ?? 0)) & 0xff] ?? 0) ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

/* Stored (no compression) ZIP writer. */
export function buildZip(entries: ZipEntry[]): Uint8Array {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  const now = new Date();
  const dosTime = (now.getHours() << 11) + (now.getMinutes() << 5) + Math.floor(now.getSeconds() / 2);
  const dosDate =
    ((Math.max(1980, now.getFullYear()) - 1980) << 9) + ((now.getMonth() + 1) << 5) + now.getDate();
  let offset = 0;
  for (const e of entries) {
    const name = enc.encode(e.name);
    const size = e.data.length;
    const crc = crc32(e.data);
    const head = new Uint8Array(30 + name.length);
    const hv = new DataView(head.buffer);
    hv.setUint32(0, 0x04034b50, true);
    hv.setUint16(4, 20, true);
    hv.setUint16(6, 0x0800, true);
    hv.setUint16(8, 0, true);
    hv.setUint16(10, dosTime, true);
    hv.setUint16(12, dosDate, true);
    hv.setUint32(14, crc, true);
    hv.setUint32(18, size, true);
    hv.setUint32(22, size, true);
    hv.setUint16(26, name.length, true);
    hv.setUint16(28, 0, true);
    head.set(name, 30);
    parts.push(head);
    parts.push(e.data);
    const cen = new Uint8Array(46 + name.length);
    const cv = new DataView(cen.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, dosTime, true);
    cv.setUint16(14, dosDate, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, name.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    cen.set(name, 46);
    central.push(cen);
    offset += head.length + size;
  }
  let cdSize = 0;
  for (const c of central) cdSize += c.length;
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, cdSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);
  const out = new Uint8Array(offset + cdSize + 22);
  let pos = 0;
  for (const p of parts) {
    out.set(p, pos);
    pos += p.length;
  }
  for (const c of central) {
    out.set(c, pos);
    pos += c.length;
  }
  out.set(end, pos);
  return out;
}
