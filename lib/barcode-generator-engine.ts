/* Barcode generator engine. Pure helpers: no DOM, no storage. */

export const TAB_KEYS: string[] = ["one", "many"];
export const TYPE_KEYS: string[] = ["code128", "ean13", "upca", "ean8", "code39"];
export const SIZE_KEYS: string[] = ["s", "m", "l"];
export const FORMAT_KEYS: string[] = ["png", "svg"];
export const MAX_ITEMS = 300;
export const MAX_VALUE = 80;
export const MAX_CODE39 = 40;
export const MAX_TEXT_CHARS = 60000;
export const QUIET = 11;

export interface Settings {
  tab: string;
  type: string;
  size: string;
  showText: boolean;
  format: string;
}

export const DEFAULT_SETTINGS: Settings = {
  tab: "one",
  type: "code128",
  size: "m",
  showText: true,
  format: "png",
};

export function mergeSettings(raw: unknown): Settings {
  const out: Settings = { ...DEFAULT_SETTINGS };
  if (typeof raw !== "object") return out;
  if (raw === null) return out;
  const r = raw as Partial<Settings>;
  if (typeof r.tab === "string" && TAB_KEYS.indexOf(r.tab) >= 0) out.tab = r.tab;
  if (typeof r.type === "string" && TYPE_KEYS.indexOf(r.type) >= 0) out.type = r.type;
  if (typeof r.size === "string" && SIZE_KEYS.indexOf(r.size) >= 0) out.size = r.size;
  if (typeof r.format === "string" && FORMAT_KEYS.indexOf(r.format) >= 0) out.format = r.format;
  if (typeof r.showText === "boolean") out.showText = r.showText;
  return out;
}

export interface Encoded {
  ok: boolean;
  reason: string;
  expected: string;
  note: string;
  used: string;
  display: string;
  widths: number[];
}

export function failEnc(reason: string, expected: string): Encoded {
  return { ok: false, reason: reason, expected: expected, note: "", used: "", display: "", widths: [] };
}

/* Code 128 bar and space widths, value 0 to 106 (106 is the stop symbol). */
const C128: string[] = [
  "212222", "222122", "222221", "121223", "121322", "131222", "122213", "122312", "132212", "221213",
  "221312", "231212", "112232", "122132", "122231", "113222", "123122", "123221", "223211", "221132",
  "221231", "213212", "223112", "312131", "311222", "321122", "321221", "312212", "322112", "322211",
  "212123", "212321", "232121", "111323", "131123", "131321", "112313", "132113", "132311", "211313",
  "231113", "231311", "112133", "112331", "132131", "113123", "113321", "133121", "313121", "211331",
  "231131", "213113", "213311", "213131", "311123", "311321", "331121", "312113", "312311", "332111",
  "314111", "221411", "431111", "111224", "111422", "121124", "121421", "141122", "141221", "112214",
  "112412", "122114", "122411", "142112", "142211", "241211", "221114", "413111", "241112", "134111",
  "111242", "121142", "121241", "114212", "124112", "124211", "411212", "421112", "421211", "212141",
  "214121", "412121", "111143", "111341", "131141", "114113", "114311", "411113", "411311", "113141",
  "114131", "311141", "411131", "211412", "211214", "211232", "2331112",
];

/* Code 39: first character is the symbol, the rest is n (narrow) or w (wide), bar first. */
const C39: string[] = [
  "0nnnwwnwnn", "1wnnwnnnnw", "2nnwwnnnnw", "3wnwwnnnnn", "4nnnwwnnnw", "5wnnwwnnnn", "6nnwwwnnnn",
  "7nnnwnnwnw", "8wnnwnnwnn", "9nnwwnnwnn",
  "Awnnnnwnnw", "Bnnwnnwnnw", "Cwnwnnwnnn", "Dnnnnwwnnw", "Ewnnnwwnnn", "Fnnwnwwnnn", "Gnnnnnwwnw",
  "Hwnnnnwwnn", "Innwnnwwnn", "Jnnnnwwwnn", "Kwnnnnnnww", "Lnnwnnnnww", "Mwnwnnnnwn", "Nnnnnwnnww",
  "Ownnnwnnwn", "Pnnwnwnnwn", "Qnnnnnnwww", "Rwnnnnnwwn", "Snnwnnnwwn", "Tnnnnwnwwn", "Uwwnnnnnnw",
  "Vnwwnnnnnw", "Wwwwnnnnnn", "Xnwnnwnnnw", "Ywwnnwnnnn", "Znwwnwnnnn",
  "-nwnnnnwnw", ".wwnnnnwnn", " nwwnnnwnn", "$nwnwnwnnn", "/nwnwnnnwn", "+nwnnnwnwn", "%nnnwnwnwn",
  "*nwnnwnwnn",
];

const LCODE: string[] = [
  "0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011",
];
const PARITY: string[] = [
  "LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL",
];

function patternWidths(p: string): number[] {
  const out: number[] = [];
  for (let i = 0; i < p.length; i++) {
    out.push(parseInt(p.charAt(i), 10));
  }
  return out;
}

export function encodeCode128(v: string): Encoded {
  if (v.length === 0) return failEnc("empty", "");
  if (v.length > MAX_VALUE) return failEnc("toolong", "");
  const digits = /^\d+$/.test(v);
  const useC = digits && v.length % 2 === 0;
  const codes: number[] = [];
  if (useC) {
    codes.push(105);
    for (let i = 0; i < v.length; i += 2) {
      codes.push(parseInt(v.slice(i, i + 2), 10));
    }
  } else {
    codes.push(104);
    for (let j = 0; j < v.length; j++) {
      const cc = v.charCodeAt(j);
      if (cc < 32) return failEnc("c128chars", "");
      if (cc > 126) return failEnc("c128chars", "");
      codes.push(cc - 32);
    }
  }
  let sum = codes[0] ?? 0;
  for (let k = 1; k < codes.length; k++) {
    sum += k * (codes[k] ?? 0);
  }
  codes.push(sum % 103);
  codes.push(106);
  let widths: number[] = [];
  for (let m = 0; m < codes.length; m++) {
    widths = widths.concat(patternWidths(C128[codes[m] ?? 0] ?? ""));
  }
  return { ok: true, reason: "", expected: "", note: "", used: v, display: v, widths: widths };
}

export function encodeCode39(v: string): Encoded {
  if (v.length === 0) return failEnc("empty", "");
  if (v.length > MAX_CODE39) return failEnc("toolong39", "");
  const up = v.toUpperCase();
  if (up.indexOf("*") >= 0) return failEnc("star", "");
  if (!/^[A-Za-z0-9 .$\/+%-]+$/.test(v)) return failEnc("c39chars", "");
  const full = "*" + up + "*";
  let widths: number[] = [];
  for (let i = 0; i < full.length; i++) {
    const ch = full.charAt(i);
    let pat = "";
    for (let j = 0; j < C39.length; j++) {
      const e = C39[j] ?? "";
      if (e.charAt(0) === ch) {
        pat = e.slice(1);
        break;
      }
    }
    if (pat.length === 0) return failEnc("c39chars", "");
    for (let k = 0; k < pat.length; k++) {
      widths.push(pat.charAt(k) === "w" ? 3 : 1);
    }
    if (i < full.length - 1) widths.push(1);
  }
  return {
    ok: true,
    reason: "",
    expected: "",
    note: up !== v ? "upper" : "",
    used: up,
    display: up,
    widths: widths,
  };
}

export function gtinCheck(body: string): number {
  let sum = 0;
  let w = 3;
  for (let i = body.length - 1; i >= 0; i--) {
    sum += w * (body.charCodeAt(i) - 48);
    w = w === 3 ? 1 : 3;
  }
  return (10 - (sum % 10)) % 10;
}

function lBits(d: number): string {
  return LCODE[d] ?? "";
}

function rBits(d: number): string {
  const l = lBits(d);
  let s = "";
  for (let i = 0; i < l.length; i++) {
    s += l.charAt(i) === "0" ? "1" : "0";
  }
  return s;
}

function gBits(d: number): string {
  return rBits(d).split("").reverse().join("");
}

function digitAt(s: string, i: number): number {
  return s.charCodeAt(i) - 48;
}

function ean13Bits(d13: string): string {
  const par = PARITY[digitAt(d13, 0)] ?? "LLLLLL";
  let bits = "101";
  for (let i = 1; i <= 6; i++) {
    bits += par.charAt(i - 1) === "L" ? lBits(digitAt(d13, i)) : gBits(digitAt(d13, i));
  }
  bits += "01010";
  for (let j = 7; j <= 12; j++) {
    bits += rBits(digitAt(d13, j));
  }
  return bits + "101";
}

function ean8Bits(d8: string): string {
  let bits = "101";
  for (let i = 0; i < 4; i++) {
    bits += lBits(digitAt(d8, i));
  }
  bits += "01010";
  for (let j = 4; j < 8; j++) {
    bits += rBits(digitAt(d8, j));
  }
  return bits + "101";
}

export function runsFromBits(bits: string): number[] {
  const out: number[] = [];
  if (bits.length === 0) return out;
  let cur = bits.charAt(0);
  let n = 0;
  for (let i = 0; i < bits.length; i++) {
    const ch = bits.charAt(i);
    if (ch === cur) {
      n += 1;
    } else {
      out.push(n);
      cur = ch;
      n = 1;
    }
  }
  out.push(n);
  return out;
}

function encodeNumeric(v: string, type: string): Encoded {
  const clean = v.split(" ").join("").split("-").join("");
  if (clean.length === 0) return failEnc("empty", "");
  if (!/^\d+$/.test(clean)) return failEnc("digits", "");
  const bodyLen = type === "ean13" ? 12 : type === "upca" ? 11 : 7;
  let full = clean;
  let note = "";
  let exp = "";
  if (clean.length === bodyLen) {
    exp = String(gtinCheck(clean));
    full = clean + exp;
    note = "checkAdded";
  } else if (clean.length === bodyLen + 1) {
    exp = String(gtinCheck(clean.slice(0, bodyLen)));
    if (exp !== clean.charAt(bodyLen)) return failEnc("check", exp);
  } else {
    return failEnc("len_" + type, "");
  }
  let bits = "";
  let display = "";
  if (type === "ean8") {
    bits = ean8Bits(full);
    display = full.slice(0, 4) + " " + full.slice(4);
  } else if (type === "upca") {
    bits = ean13Bits("0" + full);
    display = full.slice(0, 1) + " " + full.slice(1, 6) + " " + full.slice(6, 11) + " " + full.slice(11);
  } else {
    bits = ean13Bits(full);
    display = full.slice(0, 1) + " " + full.slice(1, 7) + " " + full.slice(7);
  }
  return {
    ok: true,
    reason: "",
    expected: exp,
    note: note,
    used: full,
    display: display,
    widths: runsFromBits(bits),
  };
}

export function encode(value: string, type: string): Encoded {
  const v = value.trim();
  if (v.length === 0) return failEnc("empty", "");
  if (type === "ean13") return encodeNumeric(v, "ean13");
  if (type === "upca") return encodeNumeric(v, "upca");
  if (type === "ean8") return encodeNumeric(v, "ean8");
  if (type === "code39") return encodeCode39(v);
  return encodeCode128(v);
}

export interface Look {
  scale: number;
  barH: number;
  font: number;
}

export function lookFor(size: string): Look {
  if (size === "s") return { scale: 2, barH: 60, font: 16 };
  if (size === "l") return { scale: 4, barH: 120, font: 26 };
  return { scale: 3, barH: 90, font: 21 };
}

export interface Geo {
  w: number;
  h: number;
  bars: number[][];
  barY: number;
  barH: number;
  textY: number;
  font: number;
  showText: boolean;
}

export function emptyGeo(): Geo {
  return { w: 0, h: 0, bars: [], barY: 0, barH: 0, textY: 0, font: 0, showText: false };
}

export function geometry(widths: number[], look: Look, showText: boolean): Geo {
  let mods = 0;
  for (let i = 0; i < widths.length; i++) {
    mods += widths[i] ?? 0;
  }
  const sc = look.scale;
  const w = (mods + 2 * QUIET) * sc;
  const pad = 4 * sc;
  const barY = pad;
  const textY = barY + look.barH + look.font + 2 * sc;
  const h = showText ? textY + 3 * sc : barY + look.barH + pad;
  const bars: number[][] = [];
  let x = QUIET * sc;
  for (let j = 0; j < widths.length; j++) {
    const bw = (widths[j] ?? 0) * sc;
    if (j % 2 === 0) bars.push([x, bw]);
    x += bw;
  }
  return { w: w, h: h, bars: bars, barY: barY, barH: look.barH, textY: textY, font: look.font, showText: showText };
}

function escapeXml(s: string): string {
  return s
    .split("\u0026").join("\u0026amp;")
    .split("\u003c").join("\u0026lt;")
    .split("\u003e").join("\u0026gt;")
    .split("\"").join("\u0026quot;");
}

export function toSvg(geo: Geo, text: string): string {
  let rects = "";
  for (let i = 0; i < geo.bars.length; i++) {
    const b = geo.bars[i] ?? [0, 0];
    rects += '<rect x="' + (b[0] ?? 0) + '" y="' + geo.barY + '" width="' + (b[1] ?? 0) + '" height="' + geo.barH + '"/>';
  }
  let svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="' + geo.w + '" height="' + geo.h +
    '" viewBox="0 0 ' + geo.w + " " + geo.h + '">';
  svg += '<rect width="' + geo.w + '" height="' + geo.h + '" fill="#ffffff"/>';
  svg += '<g fill="#000000" shape-rendering="crispEdges">' + rects + "</g>";
  if (geo.showText) {
    svg +=
      '<text x="' + geo.w / 2 + '" y="' + geo.textY + '" font-family="Arial, Helvetica, sans-serif" font-size="' +
      geo.font + '" text-anchor="middle" xml:space="preserve" fill="#000000">' + escapeXml(text) + "</text>";
  }
  return svg + "</svg>";
}

export interface Item {
  line: number;
  input: string;
  enc: Encoded;
}

export interface Batch {
  items: Item[];
  ok: number;
  bad: number;
  skipped: number;
  cut: boolean;
  failed: boolean;
}

export function emptyBatch(failed: boolean): Batch {
  return { items: [], ok: 0, bad: 0, skipped: 0, cut: false, failed: failed };
}

export function processLines(text: string, type: string): Batch {
  const out = emptyBatch(false);
  out.cut = text.length > MAX_TEXT_CHARS;
  const lines = text.slice(0, MAX_TEXT_CHARS).split(/\r?\n/);
  if (out.cut) lines.pop();
  for (let i = 0; i < lines.length; i++) {
    const s = (lines[i] ?? "").trim();
    if (s.length === 0) continue;
    if (out.items.length >= MAX_ITEMS) {
      out.skipped += 1;
      continue;
    }
    const enc = encode(s, type);
    if (enc.ok) {
      out.ok += 1;
    } else {
      out.bad += 1;
    }
    const input = s.length > MAX_VALUE ? s.slice(0, MAX_VALUE) + "..." : s;
    out.items.push({ line: i + 1, input: input, enc: enc });
  }
  return out;
}

export function exampleOne(type: string): string {
  if (type === "ean13") return "400638133393";
  if (type === "upca") return "03600029145";
  if (type === "ean8") return "9638507";
  if (type === "code39") return "PART-0042";
  return "ORDER-2026-0042";
}

export function exampleMany(type: string): string {
  if (type === "ean13") {
    return ["400638133393", "5901234123457", "4006381333932", "123", "590123412345"].join("\n");
  }
  if (type === "upca") {
    return ["03600029145", "036000291452", "012345678905", "12345", "036000291453"].join("\n");
  }
  if (type === "ean8") {
    return ["9638507", "96385074", "5512345", "1234", "96385075"].join("\n");
  }
  if (type === "code39") {
    return ["PART-0042", "part-0043", "HELLO WORLD", "AB*CD", "ABC_1"].join("\n");
  }
  return ["ORDER-0001", "ORDER-0002", "SKU 12345678", "12345678", "Caf\u00e9"].join("\n");
}

export function safeName(s: string): string {
  const t = s.replace(/[^A-Za-z0-9._-]/g, "_").slice(0, 40);
  return t.length === 0 ? "code" : t;
}

export function csvCell(v: string): string {
  let s = v;
  if (s.length > 0 && "=+-@".indexOf(s.charAt(0)) >= 0) s = "'" + s;
  if (/[",\r\n]/.test(s)) return "\"" + s.split("\"").join("\"\"") + "\"";
  return s;
}

export function toCsv(rows: string[][]): string {
  const lines: string[] = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i] ?? [];
    const cells: string[] = [];
    for (let j = 0; j < r.length; j++) {
      cells.push(csvCell(r[j] ?? ""));
    }
    lines.push(cells.join(","));
  }
  return lines.join("\r\n");
}

/* ZIP writer (stored, no compression). */

export interface ZipFile {
  name: string;
  data: Uint8Array;
}

let crcCache: number[] = [];

function crcTable(): number[] {
  if (crcCache.length > 0) return crcCache;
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

function le(n: number, bytes: number): number[] {
  const out: number[] = [];
  let v = n;
  for (let i = 0; i < bytes; i++) {
    out.push(v % 256);
    v = Math.floor(v / 256);
  }
  return out;
}

export function dosStamp(d: Date): number[] {
  const y = Math.max(1980, d.getFullYear());
  const time = d.getHours() * 2048 + d.getMinutes() * 32 + Math.floor(d.getSeconds() / 2);
  const date = (y - 1980) * 512 + (d.getMonth() + 1) * 32 + d.getDate();
  return [time, date];
}

export function buildZip(files: ZipFile[], dosTime: number, dosDate: number): Uint8Array {
  const chunks: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (let i = 0; i < files.length; i++) {
    const f = files[i];
    if (f === undefined) continue;
    const nameBytes = new Uint8Array(f.name.length);
    for (let c = 0; c < f.name.length; c++) {
      nameBytes[c] = f.name.charCodeAt(c) & 255;
    }
    const crc = crc32(f.data);
    const size = f.data.length;
    const head = new Uint8Array([
      0x50, 0x4b, 0x03, 0x04,
      ...le(20, 2), ...le(0, 2), ...le(0, 2),
      ...le(dosTime, 2), ...le(dosDate, 2),
      ...le(crc, 4), ...le(size, 4), ...le(size, 4),
      ...le(nameBytes.length, 2), ...le(0, 2),
    ]);
    chunks.push(head, nameBytes, f.data);
    const cen = new Uint8Array([
      0x50, 0x4b, 0x01, 0x02,
      ...le(20, 2), ...le(20, 2), ...le(0, 2), ...le(0, 2),
      ...le(dosTime, 2), ...le(dosDate, 2),
      ...le(crc, 4), ...le(size, 4), ...le(size, 4),
      ...le(nameBytes.length, 2), ...le(0, 2), ...le(0, 2),
      ...le(0, 2), ...le(0, 2), ...le(0, 4),
      ...le(offset, 4),
    ]);
    central.push(cen, nameBytes);
    offset += head.length + nameBytes.length + size;
  }
  let cdSize = 0;
  for (let j = 0; j < central.length; j++) {
    cdSize += (central[j] ?? new Uint8Array(0)).length;
  }
  const end = new Uint8Array([
    0x50, 0x4b, 0x05, 0x06,
    ...le(0, 2), ...le(0, 2),
    ...le(files.length, 2), ...le(files.length, 2),
    ...le(cdSize, 4), ...le(offset, 4), ...le(0, 2),
  ]);
  const all = chunks.concat(central, [end]);
  let total = 0;
  for (let k = 0; k < all.length; k++) {
    total += (all[k] ?? new Uint8Array(0)).length;
  }
  const out = new Uint8Array(total);
  let pos = 0;
  for (let m = 0; m < all.length; m++) {
    const part = all[m] ?? new Uint8Array(0);
    out.set(part, pos);
    pos += part.length;
  }
  return out;
}
