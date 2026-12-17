/* UUID generator engine. Pure helpers: no DOM, no storage. */

export const TAB_KEYS: string[] = ["make", "check"];
export const KIND_KEYS: string[] = ["v4", "v7", "ulid", "nano"];
export const LAYOUT_KEYS: string[] = ["lines", "commas", "json"];
export const MAX_COUNT = 1000;
export const MIN_NANO = 6;
export const MAX_NANO = 64;
export const DEFAULT_NANO = 21;
export const MAX_CHECK_TOKENS = 500;
export const MAX_CHECK_CHARS = 60000;

const ULID_ALPHA = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const NANO_ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-";
const HEX = "0123456789abcdef";

export type Rng = (n: number) => Uint8Array;

export interface Settings {
  tab: string;
  kind: string;
  count: string;
  upper: boolean;
  hyphens: boolean;
  braces: boolean;
  nanoLen: string;
  layout: string;
}

export const DEFAULT_SETTINGS: Settings = {
  tab: "make",
  kind: "v4",
  count: "5",
  upper: false,
  hyphens: true,
  braces: false,
  nanoLen: "21",
  layout: "lines",
};

export function mergeSettings(raw: unknown): Settings {
  const out: Settings = { ...DEFAULT_SETTINGS };
  if (typeof raw !== "object") return out;
  if (raw === null) return out;
  const r = raw as Partial<Settings>;
  if (typeof r.tab === "string" && TAB_KEYS.indexOf(r.tab) >= 0) out.tab = r.tab;
  if (typeof r.kind === "string" && KIND_KEYS.indexOf(r.kind) >= 0) out.kind = r.kind;
  if (typeof r.layout === "string" && LAYOUT_KEYS.indexOf(r.layout) >= 0) out.layout = r.layout;
  if (typeof r.count === "string") out.count = r.count.slice(0, 5);
  if (typeof r.nanoLen === "string") out.nanoLen = r.nanoLen.slice(0, 5);
  if (typeof r.upper === "boolean") out.upper = r.upper;
  if (typeof r.hyphens === "boolean") out.hyphens = r.hyphens;
  if (typeof r.braces === "boolean") out.braces = r.braces;
  return out;
}

export interface WholeResult {
  ok: boolean;
  n: number;
  reason: string;
}

export function parseWhole(s: string, lo: number, hi: number): WholeResult {
  const t = s.trim();
  if (t.length === 0) return { ok: false, n: 0, reason: "empty" };
  if (!/^\d+$/.test(t)) return { ok: false, n: 0, reason: "nan" };
  if (t.length > 6) return { ok: false, n: 0, reason: "range" };
  const n = parseInt(t, 10);
  if (n < lo) return { ok: false, n: 0, reason: "range" };
  if (n > hi) return { ok: false, n: 0, reason: "range" };
  return { ok: true, n: n, reason: "" };
}

export function defaultRng(n: number): Uint8Array {
  const out = new Uint8Array(n);
  const g = globalThis as unknown as { crypto?: { getRandomValues?: (a: Uint8Array) => Uint8Array } };
  const c = g.crypto;
  if (c === undefined) throw new Error("NO_CRYPTO");
  const f = c.getRandomValues;
  if (typeof f !== "function") throw new Error("NO_CRYPTO");
  f.call(c, out);
  return out;
}

function toHex(b: Uint8Array): string {
  let s = "";
  for (let i = 0; i < b.length; i++) {
    const h = (b[i] ?? 0).toString(16);
    s += h.length < 2 ? "0" + h : h;
  }
  return s;
}

function uuidBytes4(rng: Rng): Uint8Array {
  const b = rng(16);
  b[6] = 64 + ((b[6] ?? 0) % 16);
  b[8] = 128 + ((b[8] ?? 0) % 64);
  return b;
}

function uuidBytes7(rng: Rng, nowMs: number): Uint8Array {
  const r = rng(10);
  const b = new Uint8Array(16);
  const t = Math.floor(nowMs);
  for (let i = 0; i < 6; i++) {
    b[i] = Math.floor(t / Math.pow(256, 5 - i)) % 256;
  }
  b[6] = 112 + ((r[0] ?? 0) % 16);
  b[7] = r[1] ?? 0;
  b[8] = 128 + ((r[2] ?? 0) % 64);
  for (let j = 3; j < 10; j++) {
    b[j + 6] = r[j] ?? 0;
  }
  return b;
}

function encodeTime(ms: number): string {
  let t = Math.max(0, Math.floor(ms));
  let out = "";
  for (let i = 0; i < 10; i++) {
    out = ULID_ALPHA.charAt(t % 32) + out;
    t = Math.floor(t / 32);
  }
  return out;
}

function makeUlid(rng: Rng, nowMs: number): string {
  const b = rng(16);
  let s = encodeTime(nowMs);
  for (let i = 0; i < 16; i++) {
    s += ULID_ALPHA.charAt((b[i] ?? 0) % 32);
  }
  return s;
}

function makeNano(len: number, rng: Rng): string {
  const b = rng(len);
  let s = "";
  for (let i = 0; i < len; i++) {
    s += NANO_ALPHA.charAt((b[i] ?? 0) % 64);
  }
  return s;
}

export function makeRaw(kind: string, nanoLen: number, rng: Rng, nowMs: number): string {
  if (kind === "v7") return toHex(uuidBytes7(rng, nowMs));
  if (kind === "ulid") return makeUlid(rng, nowMs);
  if (kind === "nano") return makeNano(nanoLen, rng);
  return toHex(uuidBytes4(rng));
}

export function makeRawBatch(kind: string, count: number, nanoLen: number, rng: Rng, nowMs: number): string[] {
  const list: string[] = [];
  for (let i = 0; i < count; i++) {
    list.push(makeRaw(kind, nanoLen, rng, nowMs));
  }
  if (kind === "v7") list.sort();
  if (kind === "ulid") list.sort();
  return list;
}

export function formatId(raw: string, kind: string, upper: boolean, hyphens: boolean, braces: boolean): string {
  if (kind === "ulid") return raw;
  if (kind === "nano") return raw;
  if (raw.length !== 32) return raw;
  let s = raw;
  if (hyphens) {
    s = raw.slice(0, 8) + "-" + raw.slice(8, 12) + "-" + raw.slice(12, 16) + "-" + raw.slice(16, 20) + "-" + raw.slice(20);
  }
  if (upper) s = s.toUpperCase();
  if (braces) s = "{" + s + "}";
  return s;
}

export function joinOutput(list: string[], layout: string): string {
  if (layout === "commas") return list.join(", ");
  if (layout === "json") return JSON.stringify(list, null, 2);
  return list.join("\n");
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

export function fmtUtc(ms: number): string {
  const d = new Date(ms);
  if (isNaN(d.getTime())) return "";
  const y = d.getUTCFullYear();
  if (y < 0) return "";
  if (y > 9999) return "";
  return d.toISOString().slice(0, 19).replace("T", " ") + " UTC";
}

export interface CheckRow {
  raw: string;
  kind: string;
  canonical: string;
  version: number;
  variant: string;
  special: string;
  hasTime: boolean;
  time: string;
  reason: string;
  dup: boolean;
}

export interface CheckResult {
  rows: CheckRow[];
  skipped: number;
  cut: boolean;
  valid: number;
  bad: number;
  dups: number;
  failed: boolean;
}

export function emptyCheck(failed: boolean): CheckResult {
  return { rows: [], skipped: 0, cut: false, valid: 0, bad: 0, dups: 0, failed: failed };
}

export const EXAMPLE_CHECK = [
  "017f22e2-79b0-7cc3-98c4-dc0c0c07398f",
  "01ARYZ6S41TSV4RRFFQ69G5FAV",
  "123e4567-e89b-12d3-a456-426614174000",
  "{550E8400-E29B-41D4-A716-446655440000}",
  "not-an-id",
].join("\n");

function isHex(s: string): boolean {
  if (s.length === 0) return false;
  for (let i = 0; i < s.length; i++) {
    if (HEX.indexOf(s.charAt(i).toLowerCase()) < 0) return false;
  }
  return true;
}

function v1Ms(hex: string): number {
  const hi = parseInt(hex.slice(13, 16) + hex.slice(8, 12), 16);
  const lo = parseInt(hex.slice(0, 8), 16);
  return Math.floor((hi * 4294967296 + lo) / 10000 - 12219292800000);
}

function fillUuid(hex: string, row: CheckRow): CheckRow {
  row.kind = "uuid";
  row.canonical = hex.slice(0, 8) + "-" + hex.slice(8, 12) + "-" + hex.slice(12, 16) + "-" + hex.slice(16, 20) + "-" + hex.slice(20);
  if (hex === "0".repeat(32)) {
    row.special = "nil";
    return row;
  }
  if (hex === "f".repeat(32)) {
    row.special = "max";
    return row;
  }
  row.version = parseInt(hex.charAt(12), 16);
  const vn = parseInt(hex.charAt(16), 16);
  row.variant = vn < 8 ? "ncs" : vn < 12 ? "rfc" : vn < 14 ? "ms" : "future";
  if (row.variant === "rfc" && row.version === 7) {
    row.hasTime = true;
    row.time = fmtUtc(parseInt(hex.slice(0, 12), 16));
  }
  if (row.variant === "rfc" && row.version === 1) {
    row.hasTime = true;
    row.time = fmtUtc(v1Ms(hex));
  }
  return row;
}

function checkUlid(t: string, row: CheckRow): CheckRow {
  const up = t.toUpperCase();
  for (let i = 0; i < up.length; i++) {
    if (ULID_ALPHA.indexOf(up.charAt(i)) < 0) {
      row.reason = "chars";
      return row;
    }
  }
  if (ULID_ALPHA.indexOf(up.charAt(0)) > 7) {
    row.reason = "ulidRange";
    return row;
  }
  let v = 0;
  for (let j = 0; j < 10; j++) {
    v = v * 32 + ULID_ALPHA.indexOf(up.charAt(j));
  }
  row.kind = "ulid";
  row.canonical = up;
  row.hasTime = true;
  row.time = fmtUtc(v);
  return row;
}

export function checkOne(token: string): CheckRow {
  let t = token;
  if (t.toLowerCase().indexOf("urn:uuid:") === 0) t = t.slice(9);
  const row: CheckRow = {
    raw: token.length > 80 ? token.slice(0, 80) + "..." : token,
    kind: "bad",
    canonical: "",
    version: 0,
    variant: "",
    special: "",
    hasTime: false,
    time: "",
    reason: "",
    dup: false,
  };
  const n = t.length;
  let hex = "";
  if (n === 36) {
    const shaped = t.charAt(8) === "-" && t.charAt(13) === "-" && t.charAt(18) === "-" && t.charAt(23) === "-";
    if (!shaped) {
      row.reason = "shape";
      return row;
    }
    hex = t.slice(0, 8) + t.slice(9, 13) + t.slice(14, 18) + t.slice(19, 23) + t.slice(24);
  } else if (n === 32) {
    hex = t;
  } else if (n === 26) {
    return checkUlid(t, row);
  } else {
    row.reason = "length";
    return row;
  }
  if (!isHex(hex)) {
    row.reason = "chars";
    return row;
  }
  return fillUuid(hex.toLowerCase(), row);
}

export function checkText(text: string): CheckResult {
  const res = emptyCheck(false);
  res.cut = text.length > MAX_CHECK_CHARS;
  const parts = text.slice(0, MAX_CHECK_CHARS).split(/[\s,;"'\[\]{}()]+/);
  const seen = new Map<string, number>();
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i] ?? "";
    if (p.length === 0) continue;
    if (res.rows.length >= MAX_CHECK_TOKENS) {
      res.skipped += 1;
      continue;
    }
    const row = checkOne(p);
    if (row.kind === "bad") {
      res.bad += 1;
    } else {
      res.valid += 1;
      const had = seen.get(row.canonical) ?? 0;
      if (had > 0) {
        row.dup = true;
        res.dups += 1;
      }
      seen.set(row.canonical, had + 1);
    }
    res.rows.push(row);
  }
  return res;
}
