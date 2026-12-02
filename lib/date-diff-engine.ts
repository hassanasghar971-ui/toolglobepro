export interface Ymd {
  y: number;
  m: number;
  d: number;
}

export interface ParsedDate {
  ok: boolean;
  date: Ymd;
}

export interface DiffResult {
  ok: boolean;
  error: string;
  swapped: boolean;
  years: number;
  months: number;
  days: number;
  totalMonths: number;
  totalDays: number;
  weeks: number;
  weekRemDays: number;
  weekdays: number;
  hours: number;
  minutes: number;
  summary: string;
}

export interface AgeResult {
  ok: boolean;
  error: string;
  diff: DiffResult;
  bornWeekday: string;
  nextDate: string;
  daysUntil: number;
  turning: number;
  birthdayToday: boolean;
}

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const DAY_MS = 86400000;

export function isLeap(y: number): boolean {
  if (y % 400 === 0) return true;
  if (y % 100 === 0) return false;
  return y % 4 === 0;
}

export function daysInMonth(y: number, m: number): number {
  const table = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (m === 2 && isLeap(y)) return 29;
  return table[m - 1] ?? 30;
}

export function parseYmd(str: string): ParsedDate {
  const bad: ParsedDate = { ok: false, date: { y: 1970, m: 1, d: 1 } };
  const found = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
  if (!found) return bad;
  const y = Number(found[1] ?? "0");
  const m = Number(found[2] ?? "0");
  const d = Number(found[3] ?? "0");
  if (y < 1000 || y > 9999) return bad;
  if (m < 1 || m > 12) return bad;
  if (d < 1 || d > daysInMonth(y, m)) return bad;
  return { ok: true, date: { y: y, m: m, d: d } };
}

export function dayNum(d: Ymd): number {
  return Math.round(Date.UTC(d.y, d.m - 1, d.d) / DAY_MS);
}

export function weekdayIndex(n: number): number {
  return ((n % 7) + 7 + 4) % 7;
}

function pad2(n: number): string {
  return n < 10 ? "0" + n : String(n);
}

export function todayString(): string {
  const t = new Date();
  return t.getFullYear() + "-" + pad2(t.getMonth() + 1) + "-" + pad2(t.getDate());
}

export function formatDate(d: Ymd): string {
  return (MONTHS[d.m - 1] ?? "") + " " + d.d + ", " + d.y;
}

export function formatNumber(n: number): string {
  return n.toLocaleString("en-US");
}

function plural(n: number, word: string): string {
  return n + " " + word + (n === 1 ? "" : "s");
}

function buildSummary(y: number, m: number, d: number): string {
  const parts: string[] = [];
  if (y > 0) parts.push(plural(y, "year"));
  if (m > 0) parts.push(plural(m, "month"));
  if (d > 0) parts.push(plural(d, "day"));
  if (parts.length === 0) return "0 days";
  if (parts.length === 1) return parts[0] ?? "";
  if (parts.length === 2) return (parts[0] ?? "") + " and " + (parts[1] ?? "");
  return (parts[0] ?? "") + ", " + (parts[1] ?? "") + " and " + (parts[2] ?? "");
}

function addMonths(a: Ymd, n: number): Ymd {
  const total = a.y * 12 + (a.m - 1) + n;
  const y = Math.floor(total / 12);
  const m = (total - y * 12) + 1;
  return { y: y, m: m, d: Math.min(a.d, daysInMonth(y, m)) };
}

function countWeekdays(startN: number, endN: number): number {
  const total = endN - startN;
  if (total <= 0) return 0;
  const full = Math.floor(total / 7);
  let count = full * 5;
  const rem = total - full * 7;
  for (let i = 0; i < rem; i++) {
    const idx = weekdayIndex(startN + full * 7 + i);
    if (idx >= 1 && idx <= 5) count += 1;
  }
  return count;
}

function emptyDiff(error: string): DiffResult {
  return {
    ok: false,
    error: error,
    swapped: false,
    years: 0,
    months: 0,
    days: 0,
    totalMonths: 0,
    totalDays: 0,
    weeks: 0,
    weekRemDays: 0,
    weekdays: 0,
    hours: 0,
    minutes: 0,
    summary: "",
  };
}

function measure(start: Ymd, end: Ymd, includeEnd: boolean, swapped: boolean): DiffResult {
  const sn = dayNum(start);
  const en = dayNum(end);
  let months = (end.y - start.y) * 12 + (end.m - start.m);
  if (dayNum(addMonths(start, months)) > en) months -= 1;
  if (months < 0) months = 0;
  const anchor = addMonths(start, months);
  const days = en - dayNum(anchor);
  const years = Math.floor(months / 12);
  const restMonths = months - years * 12;
  const total = en - sn + (includeEnd ? 1 : 0);
  const weeks = Math.floor(total / 7);
  return {
    ok: true,
    error: "",
    swapped: swapped,
    years: years,
    months: restMonths,
    days: days,
    totalMonths: months,
    totalDays: total,
    weeks: weeks,
    weekRemDays: total - weeks * 7,
    weekdays: countWeekdays(sn, sn + total),
    hours: total * 24,
    minutes: total * 1440,
    summary: buildSummary(years, restMonths, days),
  };
}

export function dateDifference(fromStr: string, toStr: string, includeEnd: boolean): DiffResult {
  const a = parseYmd(fromStr);
  const b = parseYmd(toStr);
  if (!a.ok) return emptyDiff("Choose a valid start date.");
  if (!b.ok) return emptyDiff("Choose a valid end date.");
  let start = a.date;
  let end = b.date;
  let swapped = false;
  if (dayNum(start) > dayNum(end)) {
    start = b.date;
    end = a.date;
    swapped = true;
  }
  return measure(start, end, includeEnd, swapped);
}

function emptyAge(error: string): AgeResult {
  return {
    ok: false,
    error: error,
    diff: emptyDiff(error),
    bornWeekday: "",
    nextDate: "",
    daysUntil: 0,
    turning: 0,
    birthdayToday: false,
  };
}

function birthdayIn(birth: Ymd, year: number): Ymd {
  return { y: year, m: birth.m, d: Math.min(birth.d, daysInMonth(year, birth.m)) };
}

export function calcAge(birthStr: string, asOfStr: string): AgeResult {
  const b = parseYmd(birthStr);
  const t = parseYmd(asOfStr);
  if (!b.ok) return emptyAge("Choose a valid birth date.");
  if (!t.ok) return emptyAge("Choose a valid date to measure the age at.");
  const bn = dayNum(b.date);
  const tn = dayNum(t.date);
  if (bn > tn) return emptyAge("The birth date is after the date you are measuring to.");

  const diff = measure(b.date, t.date, false, false);

  let next = birthdayIn(b.date, t.date.y);
  if (dayNum(next) < tn) next = birthdayIn(b.date, t.date.y + 1);
  const daysUntil = dayNum(next) - tn;

  return {
    ok: true,
    error: "",
    diff: diff,
    bornWeekday: WEEKDAYS[weekdayIndex(bn)] ?? "",
    nextDate: formatDate(next),
    daysUntil: daysUntil,
    turning: next.y - b.date.y,
    birthdayToday: daysUntil === 0,
  };
}
