export const SETTINGS_KEY = "tgp-date-calc-settings";
export const TAB_IDS: string[] = ["between", "add", "working", "info", "countdown"];
export const WEEKEND_IDS: string[] = ["satsun", "frisat", "sun", "none"];
export const MIN_YEAR = 1;
export const MAX_YEAR = 9999;
export const MAX_HOLIDAYS = 1000;
export const MAX_WORKING_MOVE = 100000;
export const MAX_AMOUNT = 1000000;

const DAY_MS = 86400000;
const GUARD_STEPS = 400000;

export interface YMD {
  y: number;
  m: number;
  d: number;
}

export interface Parsed {
  ok: boolean;
  y: number;
  m: number;
  d: number;
}

export interface Span {
  years: number;
  months: number;
  days: number;
}

const NO_DATE: Parsed = { ok: false, y: 0, m: 0, d: 0 };

export function isoOf(y: number, m: number, d: number): string {
  return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export function isLeapYear(y: number): boolean {
  if (y % 400 === 0) return true;
  if (y % 100 === 0) return false;
  return y % 4 === 0;
}

export function daysInMonth(y: number, m: number): number {
  if (m === 2) return isLeapYear(y) ? 29 : 28;
  return [4, 6, 9, 11].includes(m) ? 30 : 31;
}

export function toDayNumber(y: number, m: number, d: number): number {
  const t = new Date(0);
  t.setUTCFullYear(y, m - 1, d);
  return Math.round(t.getTime() / DAY_MS);
}

export function fromDayNumber(n: number): YMD {
  const t = new Date(n * DAY_MS);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}

export function weekdayOf(n: number): number {
  return (((n + 4) % 7) + 7) % 7;
}

export const MIN_DAY = toDayNumber(MIN_YEAR, 1, 1);
export const MAX_DAY = toDayNumber(MAX_YEAR, 12, 31);

export function inRange(n: number): boolean {
  return n >= MIN_DAY && n <= MAX_DAY;
}

export function isoFromDay(n: number): string {
  const p = fromDayNumber(n);
  return isoOf(p.y, p.m, p.d);
}

export function todayIso(): string {
  const t = new Date();
  return isoOf(t.getFullYear(), t.getMonth() + 1, t.getDate());
}

export function parseIso(text: string): Parsed {
  const found = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text.trim());
  if (!found) return NO_DATE;
  const y = Number(found[1]);
  const m = Number(found[2]);
  const d = Number(found[3]);
  if (y < MIN_YEAR) return NO_DATE;
  if (m < 1) return NO_DATE;
  if (m > 12) return NO_DATE;
  if (d < 1) return NO_DATE;
  if (d > daysInMonth(y, m)) return NO_DATE;
  return { ok: true, y, m, d };
}

export function todayNumber(): number {
  const p = parseIso(todayIso());
  return toDayNumber(p.y, p.m, p.d);
}

export function addDaysIso(text: string, k: number): string {
  const p = parseIso(text);
  if (p.ok === false) return text;
  const n = toDayNumber(p.y, p.m, p.d) + k;
  if (inRange(n) === false) return text;
  return isoFromDay(n);
}

export function nextOccurrence(month: number, day: number): string {
  const today = todayIso();
  const t = parseIso(today);
  const thisYear = isoOf(t.y, month, day);
  return thisYear > today ? thisYear : isoOf(t.y + 1, month, day);
}

export function dayOfYearOf(n: number): number {
  const p = fromDayNumber(n);
  return n - toDayNumber(p.y, 1, 1) + 1;
}

export interface IsoWeek {
  week: number;
  year: number;
}

export function isoWeekOf(n: number): IsoWeek {
  const wd = weekdayOf(n);
  const mondayBased = wd === 0 ? 7 : wd;
  const thursday = n + 4 - mondayBased;
  const ty = fromDayNumber(thursday).y;
  const week = Math.floor((thursday - toDayNumber(ty, 1, 1)) / 7) + 1;
  return { week, year: ty };
}

export function addMonthsTo(p: YMD, k: number): number {
  const total = p.y * 12 + (p.m - 1) + k;
  const ny = Math.floor(total / 12);
  const nm = total - ny * 12 + 1;
  const nd = Math.min(p.d, daysInMonth(ny, nm));
  return toDayNumber(ny, nm, nd);
}

export function ymdBetween(fromN: number, toN: number): Span {
  const a = fromDayNumber(fromN);
  const b = fromDayNumber(toN);
  let months = (b.y - a.y) * 12 + (b.m - a.m);
  let anchor = addMonthsTo(a, months);
  if (anchor > toN) {
    months -= 1;
    anchor = addMonthsTo(a, months);
  }
  if (months < 0) {
    return { years: 0, months: 0, days: toN - fromN };
  }
  return { years: Math.floor(months / 12), months: months % 12, days: toN - anchor };
}

export function weekendDays(id: string): number[] {
  switch (id) {
    case "frisat":
      return [5, 6];
    case "sun":
      return [0];
    case "none":
      return [];
    default:
      return [6, 0];
  }
}

export interface RangeCount {
  working: number;
  weekendDays: number;
  holidayDays: number;
}

export function walkRange(fromN: number, toN: number, weekend: number[], holidays: number[]): RangeCount {
  const hol = new Set(holidays);
  const out: RangeCount = { working: 0, weekendDays: 0, holidayDays: 0 };
  for (let n = fromN; n <= toN; n += 1) {
    if (weekend.includes(weekdayOf(n))) {
      out.weekendDays += 1;
    } else if (hol.has(n)) {
      out.holidayDays += 1;
    } else {
      out.working += 1;
    }
  }
  return out;
}

export function amountOf(text: string): number {
  const clean = text.trim();
  if (clean === "") return 0;
  if (/^\d+$/.test(clean) === false) return Number.NaN;
  const v = Number(clean);
  return v > MAX_AMOUNT ? Number.NaN : v;
}

export interface HolidayParse {
  days: number[];
  bad: string[];
  over: boolean;
}

export function parseHolidays(text: string): HolidayParse {
  const days: number[] = [];
  const bad: string[] = [];
  const seen = new Set<number>();
  let over = false;
  for (const token of text.split(/[\s,;]+/)) {
    if (token.length > 0) {
      const p = parseIso(token);
      if (p.ok === false) {
        bad.push(token);
      } else {
        const n = toDayNumber(p.y, p.m, p.d);
        if (seen.has(n) === false) {
          if (days.length >= MAX_HOLIDAYS) {
            over = true;
          } else {
            seen.add(n);
            days.push(n);
          }
        }
      }
    }
  }
  days.sort((a, b) => a - b);
  return { days, bad, over };
}

export interface BetweenResult {
  ok: boolean;
  problem: string;
  reversed: boolean;
  lo: number;
  hi: number;
  days: number;
  weeks: number;
  restDays: number;
  years: number;
  months: number;
  monthDays: number;
  hours: number;
  minutes: number;
  seconds: number;
  working: number;
  weekendDays: number;
  holidayDays: number;
}

const NO_BETWEEN: BetweenResult = {
  ok: false,
  problem: "",
  reversed: false,
  lo: 0,
  hi: 0,
  days: 0,
  weeks: 0,
  restDays: 0,
  years: 0,
  months: 0,
  monthDays: 0,
  hours: 0,
  minutes: 0,
  seconds: 0,
  working: 0,
  weekendDays: 0,
  holidayDays: 0,
};

export function computeBetween(
  startText: string,
  endText: string,
  includeEnd: boolean,
  weekend: number[],
  holidays: number[],
): BetweenResult {
  const a = parseIso(startText);
  const b = parseIso(endText);
  if (a.ok === false) return { ...NO_BETWEEN, problem: "start" };
  if (b.ok === false) return { ...NO_BETWEEN, problem: "end" };
  const sn = toDayNumber(a.y, a.m, a.d);
  const en = toDayNumber(b.y, b.m, b.d);
  const lo = Math.min(sn, en);
  const hi = Math.max(sn, en);
  const days = hi - lo + (includeEnd ? 1 : 0);
  const span = ymdBetween(lo, includeEnd ? hi + 1 : hi);
  const counts = walkRange(lo, includeEnd ? hi : hi - 1, weekend, holidays);
  return {
    ok: true,
    problem: "",
    reversed: sn > en,
    lo,
    hi,
    days,
    weeks: Math.floor(days / 7),
    restDays: days % 7,
    years: span.years,
    months: span.months,
    monthDays: span.days,
    hours: days * 24,
    minutes: days * 1440,
    seconds: days * 86400,
    working: counts.working,
    weekendDays: counts.weekendDays,
    holidayDays: counts.holidayDays,
  };
}

export interface AddResult {
  ok: boolean;
  problem: string;
  n: number;
  shift: number;
}

export function computeAdd(
  dateText: string,
  yearsText: string,
  monthsText: string,
  weeksText: string,
  daysText: string,
  subtract: boolean,
): AddResult {
  const a = parseIso(dateText);
  if (a.ok === false) return { ok: false, problem: "date", n: 0, shift: 0 };
  const y = amountOf(yearsText);
  const mo = amountOf(monthsText);
  const w = amountOf(weeksText);
  const d = amountOf(daysText);
  if (Number.isNaN(y + mo + w + d)) return { ok: false, problem: "amount", n: 0, shift: 0 };
  const sign = subtract ? -1 : 1;
  const afterMonths = addMonthsTo(a, sign * (y * 12 + mo));
  const n = afterMonths + sign * (w * 7 + d);
  if (inRange(n) === false) return { ok: false, problem: "range", n: 0, shift: 0 };
  return { ok: true, problem: "", n, shift: n - toDayNumber(a.y, a.m, a.d) };
}

export interface WorkCountResult {
  ok: boolean;
  problem: string;
  reversed: boolean;
  lo: number;
  hi: number;
  total: number;
  working: number;
  weekendDays: number;
  holidayDays: number;
}

const NO_WORK_COUNT: WorkCountResult = {
  ok: false,
  problem: "",
  reversed: false,
  lo: 0,
  hi: 0,
  total: 0,
  working: 0,
  weekendDays: 0,
  holidayDays: 0,
};

export function computeWorkCount(
  startText: string,
  endText: string,
  weekend: number[],
  holidays: number[],
): WorkCountResult {
  const a = parseIso(startText);
  const b = parseIso(endText);
  if (a.ok === false) return { ...NO_WORK_COUNT, problem: "start" };
  if (b.ok === false) return { ...NO_WORK_COUNT, problem: "end" };
  const sn = toDayNumber(a.y, a.m, a.d);
  const en = toDayNumber(b.y, b.m, b.d);
  const lo = Math.min(sn, en);
  const hi = Math.max(sn, en);
  const counts = walkRange(lo, hi, weekend, holidays);
  return {
    ok: true,
    problem: "",
    reversed: sn > en,
    lo,
    hi,
    total: hi - lo + 1,
    working: counts.working,
    weekendDays: counts.weekendDays,
    holidayDays: counts.holidayDays,
  };
}

export interface WorkAddResult {
  ok: boolean;
  problem: string;
  n: number;
  shift: number;
  count: number;
}

const NO_WORK_ADD: WorkAddResult = { ok: false, problem: "", n: 0, shift: 0, count: 0 };

export function computeWorkAdd(
  dateText: string,
  countText: string,
  backwards: boolean,
  weekend: number[],
  holidays: number[],
): WorkAddResult {
  const a = parseIso(dateText);
  if (a.ok === false) return { ...NO_WORK_ADD, problem: "date" };
  const count = amountOf(countText);
  if (Number.isNaN(count)) return { ...NO_WORK_ADD, problem: "amount" };
  if (count > MAX_WORKING_MOVE) return { ...NO_WORK_ADD, problem: "amount" };
  const startN = toDayNumber(a.y, a.m, a.d);
  const hol = new Set(holidays);
  const step = backwards ? -1 : 1;
  let n = startN;
  let left = count;
  let guard = 0;
  while (left > 0) {
    n += step;
    guard += 1;
    if (guard > GUARD_STEPS) return { ...NO_WORK_ADD, problem: "range" };
    if (inRange(n) === false) return { ...NO_WORK_ADD, problem: "range" };
    const off = weekend.includes(weekdayOf(n)) ? true : hol.has(n);
    if (off === false) left -= 1;
  }
  return { ok: true, problem: "", n, shift: n - startN, count };
}

export interface DayInfo {
  ok: boolean;
  n: number;
  weekday: number;
  dayOfYear: number;
  daysInYear: number;
  daysLeft: number;
  week: number;
  weekYear: number;
  quarter: number;
  monthDays: number;
  leap: boolean;
}

const NO_INFO: DayInfo = {
  ok: false,
  n: 0,
  weekday: 0,
  dayOfYear: 0,
  daysInYear: 0,
  daysLeft: 0,
  week: 0,
  weekYear: 0,
  quarter: 0,
  monthDays: 0,
  leap: false,
};

export function computeInfo(text: string): DayInfo {
  const p = parseIso(text);
  if (p.ok === false) return NO_INFO;
  const n = toDayNumber(p.y, p.m, p.d);
  const leap = isLeapYear(p.y);
  const daysInYear = leap ? 366 : 365;
  const dayOfYear = dayOfYearOf(n);
  const iso = isoWeekOf(n);
  return {
    ok: true,
    n,
    weekday: weekdayOf(n),
    dayOfYear,
    daysInYear,
    daysLeft: daysInYear - dayOfYear,
    week: iso.week,
    weekYear: iso.year,
    quarter: Math.floor((p.m - 1) / 3) + 1,
    monthDays: daysInMonth(p.y, p.m),
    leap,
  };
}

export interface Remaining {
  ok: boolean;
  problem: string;
  past: boolean;
  targetN: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalHours: number;
}

const NO_REMAINING: Remaining = {
  ok: false,
  problem: "",
  past: false,
  targetN: 0,
  days: 0,
  hours: 0,
  minutes: 0,
  seconds: 0,
  totalHours: 0,
};

export function remainingUntil(dateText: string, timeText: string, nowMs: number): Remaining {
  const a = parseIso(dateText);
  if (a.ok === false) return { ...NO_REMAINING, problem: "date" };
  let hh = 0;
  let mm = 0;
  const clean = timeText.trim();
  if (clean !== "") {
    const tm = /^(\d{2}):(\d{2})/.exec(clean);
    if (!tm) return { ...NO_REMAINING, problem: "time" };
    hh = Number(tm[1]);
    mm = Number(tm[2]);
    if (hh > 23) return { ...NO_REMAINING, problem: "time" };
    if (mm > 59) return { ...NO_REMAINING, problem: "time" };
  }
  const target = new Date(2000, 0, 1, 0, 0, 0, 0);
  target.setFullYear(a.y, a.m - 1, a.d);
  target.setHours(hh, mm, 0, 0);
  const diff = target.getTime() - nowMs;
  const past = diff < 0;
  const abs = Math.abs(diff);
  const totalSeconds = Math.floor(abs / 1000);
  return {
    ok: true,
    problem: "",
    past,
    targetN: toDayNumber(a.y, a.m, a.d),
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
    totalHours: Math.floor(totalSeconds / 3600),
  };
}

export interface DateSettings {
  tab: string;
  weekend: string;
  includeEnd: boolean;
  holidays: string;
  cdDate: string;
  cdTime: string;
  cdLabel: string;
}

export function defaultSettings(): DateSettings {
  return {
    tab: "between",
    weekend: "satsun",
    includeEnd: false,
    holidays: "",
    cdDate: "",
    cdTime: "00:00",
    cdLabel: "",
  };
}

function asRecord(value: unknown): { [key: string]: unknown } {
  if (typeof value === "object" && value !== null) {
    return value as { [key: string]: unknown };
  }
  return {};
}

function str(value: unknown, max: number): string {
  return typeof value === "string" ? value.slice(0, max) : "";
}

function pick(value: unknown, list: string[], fallback: string): string {
  return typeof value === "string" && list.includes(value) ? value : fallback;
}

export function loadSettings(): DateSettings {
  const base = defaultSettings();
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (raw === null) return base;
    const data = asRecord(JSON.parse(raw));
    const cdDate = str(data.cdDate, 10);
    const cdTime = str(data.cdTime, 5);
    return {
      tab: pick(data.tab, TAB_IDS, base.tab),
      weekend: pick(data.weekend, WEEKEND_IDS, base.weekend),
      includeEnd: data.includeEnd === true,
      holidays: str(data.holidays, 20000),
      cdDate: parseIso(cdDate).ok ? cdDate : "",
      cdTime: /^\d{2}:\d{2}$/.test(cdTime) ? cdTime : "00:00",
      cdLabel: str(data.cdLabel, 60),
    };
  } catch {
    return base;
  }
}

export function saveSettings(settings: DateSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    return;
  }
}
