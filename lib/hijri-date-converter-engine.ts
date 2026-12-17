/* Hijri date converter engine. No DOM. Intl is used only for the Umm al-Qura calendar. */

export const TAB_KEYS: string[] = ["g2h", "h2g", "keys", "hawl"];
export const METHOD_KEYS: string[] = ["umalqura", "civil"];
export const ADJ_KEYS: string[] = ["-2", "-1", "0", "1", "2"];
export const MIN_GREG_YEAR = 1900;
export const MAX_GREG_YEAR = 2100;
export const MIN_HIJRI_YEAR = 1318;
export const MAX_HIJRI_YEAR = 1520;

export interface EventDef {
  key: string;
  month: number;
  day: number;
}

export const EVENTS: EventDef[] = [
  { key: "newyear", month: 1, day: 1 },
  { key: "ashura", month: 1, day: 10 },
  { key: "mawlid", month: 3, day: 12 },
  { key: "shaban", month: 8, day: 15 },
  { key: "ramadan", month: 9, day: 1 },
  { key: "eidfitr", month: 10, day: 1 },
  { key: "arafah", month: 12, day: 9 },
  { key: "eidadha", month: 12, day: 10 },
];

export interface HijriDate {
  year: number;
  month: number;
  day: number;
}

export interface GregDate {
  year: number;
  month: number;
  day: number;
}

export interface HijriOptions {
  tab: string;
  method: string;
  adj: string;
}

export const DEFAULT_OPTIONS: HijriOptions = {
  tab: "g2h",
  method: "umalqura",
  adj: "0",
};

function cleanText(x: unknown): string {
  return typeof x === "string" ? x.slice(0, 20) : "";
}

export function cleanOptions(raw: unknown): HijriOptions {
  const o = (raw !== null && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const tab = cleanText(o["tab"]);
  const method = cleanText(o["method"]);
  const adj = cleanText(o["adj"]);
  return {
    tab: TAB_KEYS.indexOf(tab) >= 0 ? tab : DEFAULT_OPTIONS.tab,
    method: METHOD_KEYS.indexOf(method) >= 0 ? method : DEFAULT_OPTIONS.method,
    adj: ADJ_KEYS.indexOf(adj) >= 0 ? adj : DEFAULT_OPTIONS.adj,
  };
}

export function adjNumber(key: string): number {
  const n = Number(key);
  if (!Number.isFinite(n)) return 0;
  if (n < -2) return -2;
  if (n > 2) return 2;
  return Math.round(n);
}

/* Gregorian calendar helpers (day numbers are Julian Day Numbers at noon). */

export function isLeap(y: number): boolean {
  if (y % 400 === 0) return true;
  if (y % 100 === 0) return false;
  return y % 4 === 0;
}

export function daysInGregMonth(y: number, m: number): number {
  const t = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (m === 2 && isLeap(y)) return 29;
  return t[m - 1] ?? 30;
}

export function gregToJdn(y: number, m: number, d: number): number {
  const a = Math.floor((14 - m) / 12);
  const y2 = y + 4800 - a;
  const m2 = m + 12 * a - 3;
  return (
    d +
    Math.floor((153 * m2 + 2) / 5) +
    365 * y2 +
    Math.floor(y2 / 4) -
    Math.floor(y2 / 100) +
    Math.floor(y2 / 400) -
    32045
  );
}

export function jdnToGreg(jdn: number): GregDate {
  const a = jdn + 32044;
  const b = Math.floor((4 * a + 3) / 146097);
  const c = a - Math.floor((146097 * b) / 4);
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor((1461 * d) / 4);
  const m = Math.floor((5 * e + 2) / 153);
  const day = e - Math.floor((153 * m + 2) / 5) + 1;
  const month = m + 3 - 12 * Math.floor(m / 10);
  const year = 100 * b + d - 4800 + Math.floor(m / 10);
  return { year, month, day };
}

/* 0 = Sunday ... 6 = Saturday */
export function weekdayOf(jdn: number): number {
  return (jdn + 1) % 7;
}

export function todayJdn(): number {
  const n = new Date();
  return gregToJdn(n.getFullYear(), n.getMonth() + 1, n.getDate());
}

/* Tabular civil Islamic calendar (fixed arithmetic rule, 30-year cycle). */

export function civilToJdn(y: number, m: number, d: number): number {
  return (
    d +
    Math.ceil(29.5 * (m - 1)) +
    (y - 1) * 354 +
    Math.floor((3 + 11 * y) / 30) +
    1948439
  );
}

export function jdnToCivil(jdn: number): HijriDate {
  const year = Math.floor((30 * (jdn - 1948440) + 10646) / 10631);
  const start = civilToJdn(year, 1, 1);
  const month = Math.min(12, Math.ceil((jdn - 29 - start) / 29.5) + 1);
  const day = jdn - civilToJdn(year, month, 1) + 1;
  return { year, month, day };
}

/* Umm al-Qura calendar, read from the browser's own calendar data. */

const umState = {
  fmt: undefined as unknown as Intl.DateTimeFormat,
  tried: false,
  ok: false,
};

function getUm(): Intl.DateTimeFormat {
  if (!umState.tried) {
    umState.tried = true;
    try {
      const f = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", {
        year: "numeric",
        month: "numeric",
        day: "numeric",
        timeZone: "UTC",
      });
      umState.ok = f.resolvedOptions().calendar === "islamic-umalqura";
      umState.fmt = f;
    } catch {
      umState.ok = false;
    }
  }
  return umState.fmt;
}

export function umAvailable(): boolean {
  getUm();
  return umState.ok;
}

export function jdnToUm(jdn: number): HijriDate {
  const f = getUm();
  if (!umState.ok) return { year: 0, month: 0, day: 0 };
  const g = jdnToGreg(jdn);
  const parts = f.formatToParts(new Date(Date.UTC(g.year, g.month - 1, g.day, 12)));
  let year = 0;
  let month = 0;
  let day = 0;
  parts.forEach((p) => {
    if (p.type === "year") year = Number(p.value);
    if (p.type === "month") month = Number(p.value);
    if (p.type === "day") day = Number(p.value);
  });
  return { year, month, day };
}

export function effectiveMethod(method: string): string {
  return method === "umalqura" && umAvailable() ? "umalqura" : "civil";
}

export function hijriFromJdn(method: string, jdn: number): HijriDate {
  if (effectiveMethod(method) === "umalqura") {
    const u = jdnToUm(jdn);
    if (u.year > 0 && u.month > 0 && u.day > 0) return u;
  }
  return jdnToCivil(jdn);
}

/* Returns -1 when that Hijri date does not exist in the chosen calendar. */
export function jdnFromHijri(method: string, y: number, m: number, d: number): number {
  if (effectiveMethod(method) === "umalqura") {
    const guess = civilToJdn(y, m, d);
    for (let k = -3; k <= 3; k++) {
      const p = jdnToUm(guess + k);
      if (p.year === y && p.month === m && p.day === d) return guess + k;
    }
    return -1;
  }
  const j = civilToJdn(y, m, d);
  const back = jdnToCivil(j);
  return back.year === y && back.month === m && back.day === d ? j : -1;
}

/* Reading typed values. */

export interface IntRead {
  blank: boolean;
  bad: boolean;
  value: number;
}

function normDigits(s: string): string {
  return s.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (ch) => {
    const c = ch.charCodeAt(0);
    return String(c >= 0x06f0 ? c - 0x06f0 : c - 0x0660);
  });
}

export function readInt(raw: string): IntRead {
  const s = normDigits((raw ?? "").trim());
  if (s === "") return { blank: true, bad: false, value: 0 };
  if (!/^\d{1,4}$/.test(s)) return { blank: false, bad: true, value: 0 };
  return { blank: false, bad: false, value: Number(s) };
}

export interface DateRead {
  ok: boolean;
  blank: boolean;
  code: string;
  jdn: number;
  max: number;
  year: number;
  month: number;
  day: number;
}

function nope(code: string, blank: boolean, max: number): DateRead {
  return { ok: false, blank, code, jdn: 0, max, year: 0, month: 0, day: 0 };
}

export function readGreg(dRaw: string, mRaw: string, yRaw: string): DateRead {
  const d = readInt(dRaw);
  const m = readInt(mRaw);
  const y = readInt(yRaw);
  if (d.blank && m.blank && y.blank) return nope("partial", true, 0);
  if (d.bad) return nope("bad", false, 0);
  if (m.bad) return nope("bad", false, 0);
  if (y.bad) return nope("bad", false, 0);
  if (d.blank) return nope("partial", false, 0);
  if (m.blank) return nope("partial", false, 0);
  if (y.blank) return nope("partial", false, 0);
  if (y.value < MIN_GREG_YEAR) return nope("year", false, 0);
  if (y.value > MAX_GREG_YEAR) return nope("year", false, 0);
  if (m.value < 1) return nope("month", false, 0);
  if (m.value > 12) return nope("month", false, 0);
  const max = daysInGregMonth(y.value, m.value);
  if (d.value < 1) return nope("day", false, max);
  if (d.value > max) return nope("day", false, max);
  return {
    ok: true,
    blank: false,
    code: "",
    jdn: gregToJdn(y.value, m.value, d.value),
    max,
    year: y.value,
    month: m.value,
    day: d.value,
  };
}

export function readHijri(
  method: string,
  adj: number,
  dRaw: string,
  mRaw: string,
  yRaw: string,
): DateRead {
  const d = readInt(dRaw);
  const m = readInt(mRaw);
  const y = readInt(yRaw);
  if (d.blank && m.blank && y.blank) return nope("partial", true, 0);
  if (d.bad) return nope("bad", false, 0);
  if (m.bad) return nope("bad", false, 0);
  if (y.bad) return nope("bad", false, 0);
  if (d.blank) return nope("partial", false, 0);
  if (m.blank) return nope("partial", false, 0);
  if (y.blank) return nope("partial", false, 0);
  if (y.value < MIN_HIJRI_YEAR) return nope("year", false, 0);
  if (y.value > MAX_HIJRI_YEAR) return nope("year", false, 0);
  if (m.value < 1) return nope("month", false, 0);
  if (m.value > 12) return nope("month", false, 0);
  if (d.value < 1) return nope("day", false, 30);
  if (d.value > 30) return nope("day", false, 30);
  const j = jdnFromHijri(method, y.value, m.value, d.value);
  if (j < 0) return nope("nodate", false, 0);
  const jdn = j - adj;
  const g = jdnToGreg(jdn);
  if (g.year < MIN_GREG_YEAR) return nope("outRange", false, 0);
  if (g.year > MAX_GREG_YEAR) return nope("outRange", false, 0);
  return {
    ok: true,
    blank: false,
    code: "",
    jdn,
    max: 30,
    year: y.value,
    month: m.value,
    day: d.value,
  };
}

/* Conversions. */

export interface GregConv {
  hijri: HijriDate;
  other: HijriDate;
  hasOther: boolean;
  differs: boolean;
  weekday: number;
}

export function convertGreg(method: string, adj: number, jdn: number): GregConv {
  const eff = effectiveMethod(method);
  const otherKey = eff === "civil" ? "umalqura" : "civil";
  const hijri = hijriFromJdn(method, jdn + adj);
  const hasOther = effectiveMethod(otherKey) !== eff;
  const other = hijriFromJdn(otherKey, jdn + adj);
  const same =
    other.year === hijri.year && other.month === hijri.month && other.day === hijri.day;
  return {
    hijri,
    other,
    hasOther,
    differs: hasOther && !same,
    weekday: weekdayOf(jdn),
  };
}

export interface HijriConv {
  greg: GregDate;
  weekday: number;
  hasOther: boolean;
  otherGreg: GregDate;
  otherWeekday: number;
  differs: boolean;
}

export function convertHijri(
  method: string,
  adj: number,
  y: number,
  m: number,
  d: number,
  jdn: number,
): HijriConv {
  const eff = effectiveMethod(method);
  const otherKey = eff === "civil" ? "umalqura" : "civil";
  let otherJdn = -1;
  if (effectiveMethod(otherKey) !== eff) {
    const j = jdnFromHijri(otherKey, y, m, d);
    otherJdn = j < 0 ? -1 : j - adj;
  }
  const hasOther = otherJdn >= 0;
  const shown = hasOther ? otherJdn : jdn;
  return {
    greg: jdnToGreg(jdn),
    weekday: weekdayOf(jdn),
    hasOther,
    otherGreg: jdnToGreg(shown),
    otherWeekday: weekdayOf(shown),
    differs: hasOther && otherJdn !== jdn,
  };
}

export interface KeyDate {
  key: string;
  jdn: number;
  greg: GregDate;
  weekday: number;
  hijri: HijriDate;
}

export function keyDates(method: string, adj: number, gy: number): KeyDate[] {
  const first = hijriFromJdn(method, gregToJdn(gy, 1, 1) + adj).year;
  const last = hijriFromJdn(method, gregToJdn(gy, 12, 31) + adj).year;
  const out: KeyDate[] = [];
  for (let hy = first; hy <= last; hy++) {
    EVENTS.forEach((ev) => {
      const j = jdnFromHijri(method, hy, ev.month, ev.day);
      if (j < 0) return;
      const jdn = j - adj;
      const g = jdnToGreg(jdn);
      if (g.year !== gy) return;
      out.push({
        key: ev.key,
        jdn,
        greg: g,
        weekday: weekdayOf(jdn),
        hijri: { year: hy, month: ev.month, day: ev.day },
      });
    });
  }
  out.sort((a, b) => a.jdn - b.jdn);
  return out;
}

export interface HawlResult {
  ok: boolean;
  code: string;
  startHijri: HijriDate;
  endHijri: HijriDate;
  endGreg: GregDate;
  endWeekday: number;
  days: number;
  daysLeft: number;
  shortened: boolean;
}

export function hawlDates(
  method: string,
  adj: number,
  startJdn: number,
  today: number,
): HawlResult {
  const start = hijriFromJdn(method, startJdn + adj);
  const endYear = start.year + 1;
  let day = start.day;
  let shortened = false;
  let j = jdnFromHijri(method, endYear, start.month, day);
  if (j < 0 && day === 30) {
    day = 29;
    shortened = true;
    j = jdnFromHijri(method, endYear, start.month, day);
  }
  const base: HawlResult = {
    ok: false,
    code: "nodate",
    startHijri: start,
    endHijri: { year: endYear, month: start.month, day },
    endGreg: jdnToGreg(startJdn),
    endWeekday: 0,
    days: 0,
    daysLeft: 0,
    shortened,
  };
  if (j < 0) return base;
  const endJdn = j - adj;
  const g = jdnToGreg(endJdn);
  if (g.year > MAX_GREG_YEAR) return { ...base, code: "outRange" };
  return {
    ...base,
    ok: true,
    code: "",
    endGreg: g,
    endWeekday: weekdayOf(endJdn),
    days: endJdn - startJdn,
    daysLeft: endJdn - today,
  };
}
