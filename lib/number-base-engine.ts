export const SETTINGS_KEY = "tgp-number-base-settings";
export const TAB_IDS = ["convert", "list", "bits"];
export const FROM_IDS = ["auto", "2", "8", "10", "16", "other"];
export const TO_IDS = ["2", "8", "10", "16", "other"];
export const WIDTHS = [8, 16, 32, 64];
export const DIGITS = "0123456789abcdefghijklmnopqrstuvwxyz";
export const MAX_DIGITS = 2000;
export const MAX_INPUT_CHARS = 5000;
export const MAX_LINES = 2000;
export const MAX_LIST_CHARS = 200000;

export const ZERO = BigInt(0);
const ONE = BigInt(1);
const TWO = BigInt(2);

export interface ConvertExample {
  text: string;
  from: string;
  custom: number;
}

export const CONVERT_EXAMPLES: ConvertExample[] = [
  { text: "255", from: "10", custom: 36 },
  { text: "11111111", from: "2", custom: 36 },
  { text: "0xDEADBEEF", from: "auto", custom: 36 },
  { text: "-42", from: "10", custom: 36 },
  { text: "18446744073709551615", from: "10", custom: 36 },
  { text: "zz", from: "other", custom: 36 },
];

export const LIST_EXAMPLE = ["10", "255", "0xFF", "0b1010", "1,000,000", "hello"].join("\n");

export interface FormatOptions {
  group: boolean;
  upper: boolean;
  prefix: boolean;
}

export interface BaseSettings {
  tab: string;
  fromId: string;
  customFrom: number;
  toCustom: number;
  listToId: string;
  group: boolean;
  upper: boolean;
  prefix: boolean;
  width: number;
}

export const DEFAULT_SETTINGS: BaseSettings = {
  tab: "convert",
  fromId: "auto",
  customFrom: 36,
  toCustom: 36,
  listToId: "2",
  group: true,
  upper: true,
  prefix: false,
  width: 8,
};

export interface ParseResult {
  ok: boolean;
  negative: boolean;
  value: bigint;
  base: number;
  digits: number;
  error: string;
  bad: string;
}

export interface ListRow {
  line: number;
  input: string;
  output: string;
  error: string;
  bad: string;
  base: number;
}

export interface ListResult {
  rows: ListRow[];
  okCount: number;
  badCount: number;
  blank: number;
  beyond: number;
}

export interface BitsView {
  unsigned: string;
  signed: string;
  binary: string;
  octal: string;
  hex: string;
  ones: number;
}

export function clampBase(n: number): number {
  return Number.isFinite(n) ? Math.min(36, Math.max(2, Math.round(n))) : 10;
}

export function baseOf(id: string, custom: number): number {
  if (id === "auto") return 0;
  if (id === "other") return clampBase(custom);
  return clampBase(Number(id));
}

export function pow2(k: number): bigint {
  let result = ONE;
  for (let i = 0; i < k; i += 1) {
    result = result * TWO;
  }
  return result;
}

function asciiDigits(text: string): string {
  return Array.from(text)
    .map((ch) => {
      const code = ch.codePointAt(0) ?? 0;
      if (code >= 0x660 && code <= 0x669) return String(code - 0x660);
      if (code >= 0x6f0 && code <= 0x6f9) return String(code - 0x6f0);
      return ch;
    })
    .join("");
}

function failure(error: string, bad: string, base: number): ParseResult {
  return { ok: false, negative: false, value: ZERO, base, digits: 0, error, bad };
}

export function parseNumber(input: string, fromBase: number): ParseResult {
  let text = asciiDigits(input).toLowerCase();
  text = text.replace(/\u2212/g, "-");
  text = text.replace(/[\s_,']/g, "");
  const startBase = fromBase === 0 ? 10 : fromBase;
  if (text.length === 0) return failure("empty", "", startBase);
  let negative = false;
  const first = text.charAt(0);
  if (first === "-") {
    negative = true;
    text = text.slice(1);
  } else if (first === "+") {
    text = text.slice(1);
  }
  let base = startBase;
  const lead = text.slice(0, 2);
  const leadBase = lead === "0x" ? 16 : lead === "0b" ? 2 : lead === "0o" ? 8 : 0;
  if (leadBase > 0 && (fromBase === 0 || fromBase === leadBase)) {
    text = text.slice(2);
    base = leadBase;
  }
  if (text.length === 0) return failure("empty", "", base);
  if (text.length > MAX_DIGITS) return failure("tooLong", "", base);
  const bigBase = BigInt(base);
  let acc = ZERO;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text.charAt(i);
    const d = DIGITS.indexOf(ch);
    const valid = d >= 0 && d < base;
    if (!valid) return failure("badDigit", ch, base);
    acc = acc * bigBase + BigInt(d);
  }
  return {
    ok: true,
    negative: negative && acc !== ZERO,
    value: negative ? ZERO - acc : acc,
    base,
    digits: text.length,
    error: "",
    bad: "",
  };
}

export function groupFromRight(text: string, size: number, sep: string): string {
  const parts: string[] = [];
  let end = text.length;
  while (end > 0) {
    const start = Math.max(0, end - size);
    parts.unshift(text.slice(start, end));
    end = start;
  }
  return parts.join(sep);
}

export function groupSizeOf(base: number): number {
  return base === 10 ? 3 : base === 8 ? 3 : 4;
}

export function groupSepOf(base: number): string {
  return base === 10 ? "," : " ";
}

export function formatNumber(value: bigint, base: number, options: FormatOptions): string {
  const negative = value < ZERO;
  const absolute = negative ? ZERO - value : value;
  let digits = absolute.toString(base);
  if (options.upper) digits = digits.toUpperCase();
  if (options.group) digits = groupFromRight(digits, groupSizeOf(base), groupSepOf(base));
  const mark = options.prefix ? (base === 2 ? "0b" : base === 8 ? "0o" : base === 16 ? "0x" : "") : "";
  return (negative ? "-" : "") + mark + digits;
}

export function bitLengthOf(value: bigint): number {
  const absolute = value < ZERO ? ZERO - value : value;
  return absolute.toString(2).length;
}

export function convertList(text: string, fromBase: number, toBase: number, options: FormatOptions): ListResult {
  const lines = text.split(/\r?\n/);
  const rows: ListRow[] = [];
  let okCount = 0;
  let badCount = 0;
  let blank = 0;
  let beyond = 0;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i] ?? "";
    if (line.trim().length === 0) {
      blank += 1;
      continue;
    }
    if (rows.length >= MAX_LINES) {
      beyond += 1;
      continue;
    }
    const parsed = parseNumber(line, fromBase);
    if (parsed.ok) {
      rows.push({
        line: i + 1,
        input: line.trim(),
        output: formatNumber(parsed.value, toBase, options),
        error: "",
        bad: "",
        base: parsed.base,
      });
      okCount += 1;
    } else {
      rows.push({ line: i + 1, input: line.trim(), output: "", error: parsed.error, bad: parsed.bad, base: parsed.base });
      badCount += 1;
    }
  }
  return { rows, okCount, badCount, blank, beyond };
}

export function wrapBits(value: bigint, width: number): bigint {
  const m = pow2(width);
  const r = value % m;
  return r < ZERO ? r + m : r;
}

export function signedOf(unsigned: bigint, width: number): bigint {
  const m = pow2(width);
  return unsigned >= m / TWO ? unsigned - m : unsigned;
}

export function fitsWidth(value: bigint, width: number): boolean {
  const m = pow2(width);
  const low = ZERO - m / TWO;
  return value >= low && value < m;
}

export function padBinary(unsigned: bigint, width: number): string {
  return unsigned.toString(2).padStart(width, "0");
}

export function padHex(unsigned: bigint, width: number): string {
  return unsigned.toString(16).padStart(width / 4, "0");
}

export function isBitSet(unsigned: bigint, k: number, width: number): boolean {
  return padBinary(unsigned, width).charAt(width - 1 - k) === "1";
}

export function toggleBit(unsigned: bigint, k: number, width: number): bigint {
  const weight = pow2(k);
  return isBitSet(unsigned, k, width) ? unsigned - weight : unsigned + weight;
}

export function allOnes(width: number): bigint {
  return pow2(width) - ONE;
}

export function invertBits(unsigned: bigint, width: number): bigint {
  return allOnes(width) - unsigned;
}

export function negateBits(unsigned: bigint, width: number): bigint {
  return wrapBits(pow2(width) - unsigned, width);
}

export function shiftLeftBits(unsigned: bigint, width: number): bigint {
  return (unsigned * TWO) % pow2(width);
}

export function shiftRightBits(unsigned: bigint): bigint {
  return unsigned / TWO;
}

export function countOnes(bits: string): number {
  let n = 0;
  for (let i = 0; i < bits.length; i += 1) {
    if (bits.charAt(i) === "1") n += 1;
  }
  return n;
}

export function bitsView(unsigned: bigint, width: number, options: FormatOptions): BitsView {
  const bin = padBinary(unsigned, width);
  const hexRaw = padHex(unsigned, width);
  const hex = options.upper ? hexRaw.toUpperCase() : hexRaw;
  return {
    unsigned: formatNumber(unsigned, 10, options),
    signed: formatNumber(signedOf(unsigned, width), 10, options),
    binary: (options.prefix ? "0b" : "") + (options.group ? groupFromRight(bin, 4, " ") : bin),
    octal: formatNumber(unsigned, 8, options),
    hex: (options.prefix ? "0x" : "") + (options.group ? groupFromRight(hex, 4, " ") : hex),
    ones: countOnes(bin),
  };
}

function pickString(value: unknown, allowed: string[], fallback: string): string {
  return typeof value === "string" && allowed.includes(value) ? value : fallback;
}

function pickNumber(value: unknown, allowed: number[], fallback: number): number {
  return typeof value === "number" && allowed.includes(value) ? value : fallback;
}

function pickBool(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function pickBase(value: unknown, fallback: number): number {
  return typeof value === "number" ? clampBase(value) : fallback;
}

export function loadSettings(): BaseSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (raw === null) return DEFAULT_SETTINGS;
    const data = JSON.parse(raw) as { [key: string]: unknown };
    return {
      tab: pickString(data["tab"], TAB_IDS, DEFAULT_SETTINGS.tab),
      fromId: pickString(data["fromId"], FROM_IDS, DEFAULT_SETTINGS.fromId),
      customFrom: pickBase(data["customFrom"], DEFAULT_SETTINGS.customFrom),
      toCustom: pickBase(data["toCustom"], DEFAULT_SETTINGS.toCustom),
      listToId: pickString(data["listToId"], TO_IDS, DEFAULT_SETTINGS.listToId),
      group: pickBool(data["group"], DEFAULT_SETTINGS.group),
      upper: pickBool(data["upper"], DEFAULT_SETTINGS.upper),
      prefix: pickBool(data["prefix"], DEFAULT_SETTINGS.prefix),
      width: pickNumber(data["width"], WIDTHS, DEFAULT_SETTINGS.width),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: BaseSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    return;
  }
}
