export const SETTINGS_KEY = "tgp-roman-settings";
export const MAX_ROMAN = 3999;
export const MAX_FIELD = 40;
export const MAX_CHARS = 100000;
export const MAX_LINES = 2000;
export const MAX_SHOWN = 300;

export const TAB_IDS = ["number", "roman", "many", "date", "table"] as const;
export const FORM_IDS = ["standard", "additive"] as const;
export const CASE_IDS = ["upper", "lower"] as const;
export const READ_IDS = ["strict", "loose"] as const;
export const PARTS_IDS = ["month", "all"] as const;
export const SEP_IDS = ["dot", "slash", "dash", "space"] as const;
export const EXAMPLE_NUMBERS = ["4", "9", "14", "49", "99", "1994", "2026", "3999"] as const;
export const EXAMPLE_ROMANS = ["IV", "XIV", "XLIX", "MCMXCIV", "MMXXVI", "MMMCMXCIX"] as const;
export const RANGE_CHOICES = [
  ["1", "10"],
  ["1", "20"],
  ["1", "50"],
  ["1", "100"],
  ["1", "1000"],
  ["1", "3999"],
] as const;
export const EXAMPLE_MANY = "1994\nMMXXVI\n49\nXLIX\n3999\n4000\nIIII\nabc";

const LETTER_ORDER = "IVXLCDM";
const LETTER_VALUES = [1, 5, 10, 50, 100, 500, 1000];
const VALUES_STD = [1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1];
const SYMBOLS_STD = ["M", "CM", "D", "CD", "C", "XC", "L", "XL", "X", "IX", "V", "IV", "I"];
const VALUES_OLD = [1000, 500, 100, 50, 10, 5, 1];
const SYMBOLS_OLD = ["M", "D", "C", "L", "X", "V", "I"];
const UNICODE_LETTERS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "L", "C", "D", "M"];

export interface Settings {
  tab: string;
  number: string;
  roman: string;
  many: string;
  day: string;
  month: string;
  year: string;
  from: string;
  to: string;
  form: string;
  letters: string;
  read: string;
  parts: string;
  sep: string;
}

export interface IntResult {
  state: string;
  value: number;
}

export interface RomanParse {
  state: string;
  value: number;
  letters: string;
  standard: string;
}

export interface Token {
  text: string;
  value: number;
}

export interface DateParts {
  state: string;
  day: number;
  month: number;
  year: number;
}

export interface ManyRow {
  index: number;
  input: string;
  output: string;
  state: string;
}

export interface ManyResult {
  rows: ManyRow[];
  good: number;
  bad: number;
  cut: boolean;
}

export interface TableRow {
  n: number;
  roman: string;
}

export interface TableResult {
  state: string;
  rows: TableRow[];
}

export function defaultSettings(): Settings {
  return {
    tab: "number",
    number: "",
    roman: "",
    many: "",
    day: "",
    month: "",
    year: "",
    from: "1",
    to: "100",
    form: "standard",
    letters: "upper",
    read: "strict",
    parts: "month",
    sep: "dot",
  };
}

export function styleRoman(text: string, lower: boolean): string {
  return lower ? text.toLowerCase() : text;
}

export function normalizeDigits(text: string): string {
  return Array.from(text)
    .map((ch) => {
      const code = ch.codePointAt(0) ?? 0;
      if (code >= 0x0660 && code <= 0x0669) {
        return String(code - 0x0660);
      }
      if (code >= 0x06f0 && code <= 0x06f9) {
        return String(code - 0x06f0);
      }
      return ch;
    })
    .join("");
}

export function parseInteger(text: string): IntResult {
  const cleaned = normalizeDigits(text)
    .replace(/\u066b/g, ".")
    .replace(/[\s,_\u066c\u060c]/g, "");
  if (cleaned === "") {
    return { state: "empty", value: 0 };
  }
  if (cleaned.startsWith("-")) {
    return { state: "negative", value: 0 };
  }
  if (cleaned.includes(".")) {
    return { state: "decimal", value: 0 };
  }
  if (!/^\d+$/.test(cleaned)) {
    return { state: "bad", value: 0 };
  }
  if (cleaned.length > 12) {
    return { state: "tooBig", value: 0 };
  }
  const n = Number(cleaned);
  if (n < 1) {
    return { state: "zero", value: 0 };
  }
  if (n > MAX_ROMAN) {
    return { state: "tooBig", value: n };
  }
  return { state: "ok", value: n };
}

export function toRoman(n: number, additive: boolean): string {
  if (!Number.isInteger(n)) {
    return "";
  }
  if (n < 1) {
    return "";
  }
  if (n > MAX_ROMAN) {
    return "";
  }
  const values = additive ? VALUES_OLD : VALUES_STD;
  const symbols = additive ? SYMBOLS_OLD : SYMBOLS_STD;
  let rest = n;
  let out = "";
  for (let i = 0; i < values.length; i += 1) {
    const v = values[i] ?? 1;
    const s = symbols[i] ?? "";
    while (rest >= v) {
      out += s;
      rest -= v;
    }
  }
  return out;
}

export function normalizeRoman(text: string): string {
  return Array.from(text)
    .map((ch) => {
      const code = ch.codePointAt(0) ?? 0;
      if (code >= 0x2160 && code <= 0x216f) {
        return UNICODE_LETTERS[code - 0x2160] ?? "";
      }
      if (code >= 0x2170 && code <= 0x217f) {
        return UNICODE_LETTERS[code - 0x2170] ?? "";
      }
      return ch.toUpperCase();
    })
    .join("")
    .replace(/\s/g, "");
}

export function letterValue(ch: string): number {
  if (ch.length !== 1) {
    return 0;
  }
  const index = LETTER_ORDER.indexOf(ch);
  return index < 0 ? 0 : (LETTER_VALUES[index] ?? 0);
}

export function parseRoman(text: string, strict: boolean): RomanParse {
  const letters = normalizeRoman(text);
  if (letters === "") {
    return { state: "empty", value: 0, letters: "", standard: "" };
  }
  if (letters.length > MAX_FIELD) {
    return { state: "tooLong", value: 0, letters, standard: "" };
  }
  if (!/^[IVXLCDM]+$/.test(letters)) {
    return { state: "badChar", value: 0, letters, standard: "" };
  }
  let total = 0;
  for (let i = 0; i < letters.length; i += 1) {
    const here = letterValue(letters.charAt(i));
    const next = i + 1 < letters.length ? letterValue(letters.charAt(i + 1)) : 0;
    const part = here < next ? 0 - here : here;
    total += part;
  }
  if (total > MAX_ROMAN) {
    return { state: "tooBig", value: total, letters, standard: "" };
  }
  if (total < 1) {
    return { state: "zero", value: 0, letters, standard: "" };
  }
  const standard = toRoman(total, false);
  if (standard === letters) {
    return { state: "ok", value: total, letters, standard };
  }
  return { state: strict ? "notStandard" : "okOld", value: total, letters, standard };
}

export function readTokens(letters: string): Token[] {
  const out: Token[] = [];
  let i = 0;
  while (i < letters.length) {
    const here = letterValue(letters.charAt(i));
    const next = i + 1 < letters.length ? letterValue(letters.charAt(i + 1)) : 0;
    if (here < next) {
      out.push({ text: letters.charAt(i) + letters.charAt(i + 1), value: next - here });
      i += 2;
    } else {
      out.push({ text: letters.charAt(i), value: here });
      i += 1;
    }
  }
  return out;
}

export function tokensLine(tokens: Token[]): string {
  return tokens.map((t) => t.text + " (" + String(t.value) + ")").join(" + ");
}

function wholeNumber(text: string): number {
  const cleaned = normalizeDigits(text).replace(/[\s,_]/g, "");
  if (!/^\d+$/.test(cleaned)) {
    return -1;
  }
  if (cleaned.length > 9) {
    return -1;
  }
  return Number(cleaned);
}

function isLeap(year: number): boolean {
  const div4 = year % 4 === 0;
  const div100 = year % 100 === 0;
  const div400 = year % 400 === 0;
  return div400 ? true : div4 && !div100;
}

function daysInMonth(year: number, month: number): number {
  if (month === 2) {
    return isLeap(year) ? 29 : 28;
  }
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

export function parseDate(dayText: string, monthText: string, yearText: string): DateParts {
  const blanks = [dayText, monthText, yearText].filter((t) => t.trim() === "").length;
  if (blanks === 3) {
    return { state: "empty", day: 0, month: 0, year: 0 };
  }
  if (blanks > 0) {
    return { state: "incomplete", day: 0, month: 0, year: 0 };
  }
  const day = wholeNumber(dayText);
  const month = wholeNumber(monthText);
  const year = wholeNumber(yearText);
  if ([day, month, year].includes(-1)) {
    return { state: "dateBad", day: 0, month: 0, year: 0 };
  }
  if (!(year >= 1 && year <= MAX_ROMAN)) {
    return { state: "yearRange", day, month, year };
  }
  if (!(month >= 1 && month <= 12)) {
    return { state: "invalid", day, month, year };
  }
  if (!(day >= 1 && day <= daysInMonth(year, month))) {
    return { state: "invalid", day, month, year };
  }
  return { state: "ok", day, month, year };
}

export function formatDate(date: DateParts, parts: string, sep: string, additive: boolean, lower: boolean): string {
  if (date.state !== "ok") {
    return "";
  }
  const joiner = sep === "slash" ? "/" : sep === "dash" ? "-" : sep === "space" ? " " : ".";
  const all = parts === "all";
  const dayText = all ? toRoman(date.day, additive) : String(date.day);
  const monthText = toRoman(date.month, additive);
  const yearText = all ? toRoman(date.year, additive) : String(date.year);
  return styleRoman([dayText, monthText, yearText].join(joiner), lower);
}

export function convertMany(text: string, additive: boolean, strict: boolean, lower: boolean): ManyResult {
  const cutChars = text.length > MAX_CHARS;
  const source = cutChars ? text.slice(0, MAX_CHARS) : text;
  const all = source.split(/\r?\n/);
  const cut = cutChars ? true : all.length > MAX_LINES;
  const lines = all.slice(0, MAX_LINES);
  const rows: ManyRow[] = [];
  let good = 0;
  let bad = 0;
  lines.forEach((line, i) => {
    const trimmed = line.trim();
    if (trimmed === "") {
      rows.push({ index: i + 1, input: "", output: "", state: "blank" });
      return;
    }
    const normal = normalizeDigits(trimmed);
    if (/^[-+.0-9]/.test(normal)) {
      const p = parseInteger(trimmed);
      if (p.state === "ok") {
        rows.push({ index: i + 1, input: trimmed, output: styleRoman(toRoman(p.value, additive), lower), state: "ok" });
        good += 1;
      } else {
        rows.push({ index: i + 1, input: trimmed, output: "", state: p.state });
        bad += 1;
      }
      return;
    }
    const r = parseRoman(trimmed, strict);
    if (["ok", "okOld"].includes(r.state)) {
      rows.push({ index: i + 1, input: trimmed, output: String(r.value), state: r.state });
      good += 1;
    } else {
      rows.push({ index: i + 1, input: trimmed, output: "", state: r.state });
      bad += 1;
    }
  });
  return { rows, good, bad, cut };
}

export function manyResultsText(rows: ManyRow[]): string {
  return rows
    .map((r) => (r.state === "blank" ? "" : r.output === "" ? "?" : r.output))
    .join("\n");
}

export function manyPairsText(rows: ManyRow[]): string {
  return rows
    .filter((r) => r.state !== "blank")
    .map((r) => r.input + " = " + (r.output === "" ? "?" : r.output))
    .join("\n");
}

export function csvCell(value: string): string {
  let text = value;
  if (/^[=+\-@\t\r]/.test(text)) {
    text = "'" + text;
  }
  if (/[",\r\n]/.test(text)) {
    return '"' + text.split('"').join('""') + '"';
  }
  return text;
}

export function manyToCsv(
  rows: ManyRow[],
  labels: { input: string; result: string; status: string },
  noteOf: (state: string) => string,
): string {
  const lines = [[labels.input, labels.result, labels.status].map((c) => csvCell(c)).join(",")];
  rows.forEach((row) => {
    if (row.state === "blank") {
      return;
    }
    lines.push([row.input, row.output, noteOf(row.state)].map((c) => csvCell(c)).join(","));
  });
  return lines.join("\r\n");
}

export function buildTable(fromText: string, toText: string, additive: boolean, lower: boolean): TableResult {
  const from = parseInteger(fromText);
  const to = parseInteger(toText);
  if (from.state !== "ok") {
    return { state: "fromBad", rows: [] };
  }
  if (to.state !== "ok") {
    return { state: "toBad", rows: [] };
  }
  if (from.value > to.value) {
    return { state: "order", rows: [] };
  }
  const rows: TableRow[] = [];
  for (let n = from.value; n <= to.value; n += 1) {
    rows.push({ n, roman: styleRoman(toRoman(n, additive), lower) });
  }
  return { state: "ok", rows };
}

export function tableToText(rows: TableRow[]): string {
  return rows.map((r) => String(r.n) + " = " + r.roman).join("\n");
}

export function tableToCsv(rows: TableRow[], labels: { number: string; roman: string }): string {
  const lines = [[labels.number, labels.roman].map((c) => csvCell(c)).join(",")];
  rows.forEach((row) => {
    lines.push([String(row.n), row.roman].map((c) => csvCell(c)).join(","));
  });
  return lines.join("\r\n");
}

function pickText(raw: { [key: string]: unknown }, key: string, fallback: string, max: number): string {
  const v = raw[key];
  return typeof v === "string" ? v.slice(0, max) : fallback;
}

function pickChoice(raw: { [key: string]: unknown }, key: string, ids: readonly string[], fallback: string): string {
  const v = raw[key];
  return typeof v === "string" && ids.includes(v) ? v : fallback;
}

export function pickSettings(raw: unknown): Settings {
  const base = defaultSettings();
  if (typeof raw !== "object") {
    return base;
  }
  if (raw === null) {
    return base;
  }
  const obj = raw as { [key: string]: unknown };
  return {
    tab: pickChoice(obj, "tab", TAB_IDS, base.tab),
    number: pickText(obj, "number", base.number, MAX_FIELD),
    roman: pickText(obj, "roman", base.roman, MAX_FIELD),
    many: pickText(obj, "many", base.many, MAX_CHARS),
    day: pickText(obj, "day", base.day, MAX_FIELD),
    month: pickText(obj, "month", base.month, MAX_FIELD),
    year: pickText(obj, "year", base.year, MAX_FIELD),
    from: pickText(obj, "from", base.from, MAX_FIELD),
    to: pickText(obj, "to", base.to, MAX_FIELD),
    form: pickChoice(obj, "form", FORM_IDS, base.form),
    letters: pickChoice(obj, "letters", CASE_IDS, base.letters),
    read: pickChoice(obj, "read", READ_IDS, base.read),
    parts: pickChoice(obj, "parts", PARTS_IDS, base.parts),
    sep: pickChoice(obj, "sep", SEP_IDS, base.sep),
  };
}

export function loadSettings(): Settings {
  if (typeof window === "undefined") {
    return defaultSettings();
  }
  try {
    const stored = window.localStorage.getItem(SETTINGS_KEY);
    if (stored === null) {
      return defaultSettings();
    }
    return pickSettings(JSON.parse(stored));
  } catch {
    return defaultSettings();
  }
}

export function saveSettings(settings: Settings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    return;
  }
}
