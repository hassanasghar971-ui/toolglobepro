export const SETTINGS_KEY = "tgp-work-hours-data";
export const MAX_ROWS = 31;
export const MAX_ITEMS = 5000;
export const MAX_TEXT = 200000;
export const MAX_MINUTES = 600000000;
export const TAB_IDS: string[] = ["timesheet", "add", "convert"];
export const UNIT_IDS: string[] = ["hours", "minutes"];
export const ROUND_CHOICES: number[] = [0, 5, 6, 10, 15, 30];
export const MULTIPLIER_CHOICES: string[] = ["1.25", "1.5", "2"];
export const CHART_MINUTES: number[] = [1, 5, 6, 10, 12, 15, 18, 20, 24, 30, 36, 40, 45, 48, 50, 54, 59];
export const EXAMPLE_ADD = "1:30\n2h 15m\n45 min\n0.5";
export const EXAMPLE_CONVERT = "7:45";

const DIGITS = "0123456789";
const NUM_CHARS = "0123456789.";
const LETTERS = "abcdefghijklmnopqrstuvwxyz";
const HOUR_WORDS: string[] = ["h", "hr", "hrs", "hour", "hours"];
const MIN_WORDS: string[] = ["m", "min", "mins", "minute", "minutes"];
const SEC_WORDS: string[] = ["s", "sec", "secs", "second", "seconds"];
const SPLIT_RE = /[\n\r;,+\u060c\u061b]+/;

export interface DayRow {
  id: number;
  label: string;
  start: string;
  end: string;
  breakMin: string;
}

export interface RowResult {
  status: string;
  worked: number;
  span: number;
  breakMinutes: number;
  overnight: boolean;
}

export interface SheetResult {
  results: RowResult[];
  totalMinutes: number;
  daysWorked: number;
  problems: number;
  averageMinutes: number;
  hasRate: boolean;
  hasOvertime: boolean;
  regularMinutes: number;
  overtimeMinutes: number;
  regularPay: number;
  overtimePay: number;
  totalPay: number;
  settingsError: string;
}

export interface DurationItem {
  raw: string;
  minutes: number;
  ok: boolean;
}

export interface AddResult {
  items: DurationItem[];
  totalMinutes: number;
  goodCount: number;
  badCount: number;
  truncated: boolean;
}

export interface WorkSettings {
  tab: string;
  rows: DayRow[];
  rate: string;
  otAfter: string;
  otMult: string;
  currency: string;
  roundTo: number;
  plainUnit: string;
}

export const EMPTY_ADD: AddResult = {
  items: [],
  totalMinutes: 0,
  goodCount: 0,
  badCount: 0,
  truncated: false,
};

let idCounter = 1;

export function newId(): number {
  idCounter += 1;
  return idCounter;
}

export function makeRow(label: string, start: string, end: string, breakMin: string): DayRow {
  return { id: newId(), label, start, end, breakMin };
}

export function defaultRows(names: string[]): DayRow[] {
  const rows: DayRow[] = [];
  for (let i = 0; i < 5; i += 1) {
    rows.push(makeRow(names[i] ?? "", "09:00", "17:00", "30"));
  }
  return rows;
}

export function exampleRows(names: string[]): DayRow[] {
  const n = (i: number) => names[i] ?? "";
  return [
    makeRow(n(0), "09:00", "17:30", "30"),
    makeRow(n(1), "09:00", "17:30", "30"),
    makeRow(n(2), "08:30", "18:00", "45"),
    makeRow(n(3), "09:00", "17:30", "30"),
    makeRow(n(4), "09:00", "16:00", "30"),
    makeRow(n(5), "20:00", "02:30", "0"),
    makeRow(n(6), "", "", ""),
  ];
}

function isDigits(text: string): boolean {
  if (text.length === 0) return false;
  for (let i = 0; i < text.length; i += 1) {
    if (!DIGITS.includes(text.charAt(i))) return false;
  }
  return true;
}

function isPlainNumber(text: string): boolean {
  if (text.length === 0) return false;
  let dots = 0;
  let digits = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text.charAt(i);
    if (ch === ".") {
      dots += 1;
    } else if (DIGITS.includes(ch)) {
      digits += 1;
    } else {
      return false;
    }
  }
  return dots <= 1 && digits > 0;
}

export function normalizeDigits(text: string): string {
  let out = "";
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code >= 0x0660 && code <= 0x0669) {
      out += String(code - 0x0660);
    } else if (code >= 0x06f0 && code <= 0x06f9) {
      out += String(code - 0x06f0);
    } else if (code === 0x066b) {
      out += ".";
    } else if (code === 0x200e) {
      out += "";
    } else if (code === 0x200f) {
      out += "";
    } else {
      out += text.charAt(i);
    }
  }
  return out;
}

export function parseNumber(text: string): number {
  let s = normalizeDigits(text).split(" ").join("").trim();
  if (s === "") return Number.NaN;
  if (s.includes(".")) {
    s = s.split(",").join("");
  } else {
    const parts = s.split(",");
    if (parts.length === 2) {
      const tail = parts[1] ?? "";
      s = tail.length === 3 ? parts.join("") : parts.join(".");
    } else if (parts.length > 2) {
      s = parts.join("");
    }
  }
  if (!isPlainNumber(s)) return Number.NaN;
  const value = Number(s);
  return Number.isFinite(value) ? value : Number.NaN;
}

export function parseClock(value: string): number {
  const text = value.trim();
  if (text.length !== 5) return -1;
  if (text.charAt(2) !== ":") return -1;
  const hh = text.slice(0, 2);
  const mm = text.slice(3);
  if (!isDigits(hh)) return -1;
  if (!isDigits(mm)) return -1;
  const h = Number(hh);
  const m = Number(mm);
  if (h > 23) return -1;
  if (m > 59) return -1;
  return h * 60 + m;
}

function fromColon(text: string): number {
  const parts = text.split(":");
  if (parts.length < 2) return Number.NaN;
  if (parts.length > 3) return Number.NaN;
  const hText = (parts[0] ?? "").trim();
  const mText = (parts[1] ?? "").trim();
  const sText = parts.length === 3 ? (parts[2] ?? "").trim() : "0";
  if (!isDigits(hText)) return Number.NaN;
  if (!isDigits(mText)) return Number.NaN;
  if (!isDigits(sText)) return Number.NaN;
  const h = Number(hText);
  const m = Number(mText);
  const sec = Number(sText);
  if (m > 59) return Number.NaN;
  if (sec > 59) return Number.NaN;
  return h * 60 + m + sec / 60;
}

function scanUnits(input: string): number {
  const s = input.split(" and ").join(" ");
  let total = 0;
  let found = 0;
  let i = 0;
  while (i < s.length) {
    if (s.charAt(i) === " ") {
      i += 1;
      continue;
    }
    let numText = "";
    while (i < s.length && NUM_CHARS.includes(s.charAt(i))) {
      numText += s.charAt(i);
      i += 1;
    }
    if (numText === "") return Number.NaN;
    while (i < s.length && s.charAt(i) === " ") {
      i += 1;
    }
    let word = "";
    while (i < s.length && LETTERS.includes(s.charAt(i))) {
      word += s.charAt(i);
      i += 1;
    }
    if (!isPlainNumber(numText)) return Number.NaN;
    const n = Number(numText);
    if (HOUR_WORDS.includes(word)) {
      total += n * 60;
    } else if (MIN_WORDS.includes(word)) {
      total += n;
    } else if (SEC_WORDS.includes(word)) {
      total += n / 60;
    } else {
      return Number.NaN;
    }
    found += 1;
  }
  return found > 0 ? total : Number.NaN;
}

export function parseDuration(raw: string, plainUnit: string): number {
  let s = normalizeDigits(raw).trim().toLowerCase();
  let sign = 1;
  if (s.length > 0 && "-\u2212".includes(s.charAt(0))) {
    sign = -1;
    s = s.slice(1).trim();
  }
  if (s === "") return Number.NaN;
  let value = Number.NaN;
  if (s.includes(":")) {
    value = fromColon(s);
  } else {
    const plain = parseNumber(s);
    value = Number.isNaN(plain) ? scanUnits(s) : plain * (plainUnit === "minutes" ? 1 : 60);
  }
  if (Number.isNaN(value)) return Number.NaN;
  if (value > MAX_MINUTES) return Number.NaN;
  return value * sign;
}

export function parseBreak(text: string): number {
  if (text.trim() === "") return 0;
  const v = parseDuration(text, "minutes");
  if (Number.isNaN(v)) return -1;
  if (v < 0) return -1;
  if (v > 1440) return -1;
  return v;
}

export function roundMinutes(minutes: number, step: number): number {
  if (step <= 1) return minutes;
  return Math.round(minutes / step) * step;
}

export function formatClock(totalMinutes: number): string {
  const rounded = Math.round(Math.abs(totalMinutes));
  const neg = totalMinutes < 0 && rounded > 0;
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  return (neg ? "-" : "") + String(h) + ":" + (m < 10 ? "0" : "") + String(m);
}

export function formatWords(totalMinutes: number): string {
  const rounded = Math.round(Math.abs(totalMinutes));
  const neg = totalMinutes < 0 && rounded > 0;
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  const body = h > 0 ? String(h) + "h " + String(m) + "m" : String(m) + "m";
  return neg ? "-" + body : body;
}

export function decimalHours(minutes: number): string {
  const text = (minutes / 60).toFixed(2);
  return text === "-0.00" ? "0.00" : text;
}

export function niceNumber(value: number): string {
  const r = Math.round(value * 100) / 100;
  return r === 0 ? "0" : String(r);
}

export function formatMoney(amount: number, currency: string): string {
  const sym = currency.trim();
  const body = amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (sym === "") return body;
  return (sym.length > 1 ? sym + " " : sym) + body;
}

export function csvCell(value: string): string {
  let v = value;
  if (v.length > 0 && "=+-@\t\r".includes(v.charAt(0))) {
    v = "'" + v;
  }
  return '"' + v.split('"').join('""') + '"';
}

export function computeRow(row: DayRow, roundTo: number): RowResult {
  const blank: RowResult = { status: "empty", worked: 0, span: 0, breakMinutes: 0, overnight: false };
  const start = row.start.trim();
  const end = row.end.trim();
  if (start === "" && end === "") return blank;
  if (start === "") return { ...blank, status: "incomplete" };
  if (end === "") return { ...blank, status: "incomplete" };
  const a = parseClock(start);
  const b = parseClock(end);
  if (a < 0) return { ...blank, status: "invalid" };
  if (b < 0) return { ...blank, status: "invalid" };
  let span = b - a;
  let overnight = false;
  if (span < 0) {
    span += 1440;
    overnight = true;
  }
  const brk = parseBreak(row.breakMin);
  if (brk < 0) return { ...blank, status: "invalid", span };
  if (brk > span) return { ...blank, status: "break", span, breakMinutes: brk, overnight };
  const worked = roundMinutes(span - brk, roundTo);
  return { status: "ok", worked, span, breakMinutes: brk, overnight };
}

export function computeSheet(
  rows: DayRow[],
  roundTo: number,
  rateText: string,
  otText: string,
  multText: string,
): SheetResult {
  const results = rows.map((row) => computeRow(row, roundTo));
  let total = 0;
  let days = 0;
  let problems = 0;
  results.forEach((r) => {
    if (r.status === "ok") {
      total += r.worked;
      if (r.worked > 0) days += 1;
    } else if (r.status !== "empty") {
      problems += 1;
    }
  });

  let settingsError = "";
  const fail = (code: string) => {
    if (settingsError === "") settingsError = code;
  };

  let rate = 0;
  let rateOk = false;
  if (rateText.trim() !== "") {
    const parsed = parseNumber(rateText);
    if (Number.isNaN(parsed)) {
      fail("rate");
    } else {
      rate = parsed;
      rateOk = true;
    }
  }

  let otAfter = 0;
  let mult = 1;
  let overtimeOk = false;
  if (otText.trim() !== "") {
    const parsedOt = parseNumber(otText);
    if (Number.isNaN(parsedOt)) {
      fail("overtime");
    } else if (parsedOt <= 0) {
      fail("overtime");
    } else {
      const parsedMult = parseNumber(multText);
      if (Number.isNaN(parsedMult)) {
        fail("multiplier");
      } else if (parsedMult < 1) {
        fail("multiplier");
      } else if (parsedMult > 10) {
        fail("multiplier");
      } else {
        otAfter = parsedOt;
        mult = parsedMult;
        overtimeOk = true;
      }
    }
  }

  const regular = overtimeOk ? Math.min(total, otAfter * 60) : total;
  const overtime = total - regular;
  const regularPay = rateOk ? (regular / 60) * rate : 0;
  const overtimePay = rateOk ? (overtime / 60) * rate * mult : 0;

  return {
    results,
    totalMinutes: total,
    daysWorked: days,
    problems,
    averageMinutes: days > 0 ? total / days : 0,
    hasRate: rateOk,
    hasOvertime: overtimeOk,
    regularMinutes: regular,
    overtimeMinutes: overtime,
    regularPay,
    overtimePay,
    totalPay: regularPay + overtimePay,
    settingsError,
  };
}

export function computeAdd(text: string, plainUnit: string): AddResult {
  const clipped = text.length > MAX_TEXT ? text.slice(0, MAX_TEXT) : text;
  const tokens = clipped
    .split(SPLIT_RE)
    .map((t) => t.trim())
    .filter((t) => t.length > 0);
  const items: DurationItem[] = [];
  let total = 0;
  let good = 0;
  let bad = 0;
  const limit = Math.min(tokens.length, MAX_ITEMS);
  for (let i = 0; i < limit; i += 1) {
    const raw = tokens[i] ?? "";
    const minutes = parseDuration(raw, plainUnit);
    if (Number.isNaN(minutes)) {
      bad += 1;
      items.push({ raw, minutes: 0, ok: false });
    } else {
      good += 1;
      total += minutes;
      items.push({ raw, minutes, ok: true });
    }
  }
  const truncated = text.length > MAX_TEXT ? true : tokens.length > MAX_ITEMS;
  return { items, totalMinutes: total, goodCount: good, badCount: bad, truncated };
}

export function defaultSettings(names: string[]): WorkSettings {
  return {
    tab: "timesheet",
    rows: defaultRows(names),
    rate: "",
    otAfter: "",
    otMult: "1.5",
    currency: "",
    roundTo: 0,
    plainUnit: "hours",
  };
}

function textOf(value: unknown, max: number): string {
  return typeof value === "string" ? value.slice(0, max) : "";
}

function clockOf(value: unknown): string {
  if (typeof value !== "string") return "";
  return parseClock(value) >= 0 ? value.trim() : "";
}

export function loadSettings(names: string[]): WorkSettings {
  const base = defaultSettings(names);
  try {
    const stored = window.localStorage.getItem(SETTINGS_KEY);
    if (!stored) return base;
    const raw = JSON.parse(stored) as { [key: string]: unknown };
    const tabValue = raw["tab"];
    const rowsValue = raw["rows"];
    const roundValue = raw["roundTo"];
    const unitValue = raw["plainUnit"];
    const rows: DayRow[] = [];
    if (Array.isArray(rowsValue)) {
      rowsValue.slice(0, MAX_ROWS).forEach((item: unknown) => {
        if (typeof item !== "object") return;
        if (item === null) return;
        const o = item as { [key: string]: unknown };
        rows.push(
          makeRow(textOf(o["label"], 30), clockOf(o["start"]), clockOf(o["end"]), textOf(o["breakMin"], 6)),
        );
      });
    }
    return {
      tab: typeof tabValue === "string" && TAB_IDS.includes(tabValue) ? tabValue : base.tab,
      rows: rows.length > 0 ? rows : base.rows,
      rate: textOf(raw["rate"], 12),
      otAfter: textOf(raw["otAfter"], 12),
      otMult: textOf(raw["otMult"], 12),
      currency: textOf(raw["currency"], 4),
      roundTo: typeof roundValue === "number" && ROUND_CHOICES.includes(roundValue) ? roundValue : 0,
      plainUnit: typeof unitValue === "string" && UNIT_IDS.includes(unitValue) ? unitValue : "hours",
    };
  } catch {
    return base;
  }
}

export function saveSettings(settings: WorkSettings): boolean {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}
