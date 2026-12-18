export const MIN_YEAR = 2000;
export const MAX_YEAR = 2100;
export const METHOD_IDS: string[] = ["lmp", "conception", "ivf", "scan"];
export const IVF_DAYS: number[] = [3, 5, 6];
export const MILESTONE_WEEKS: number[] = [8, 12, 14, 20, 28, 37];
export const MIN_CYCLE = 20;
export const MAX_CYCLE = 45;
export const MIN_SCAN_WEEKS = 4;
export const MAX_SCAN_WEEKS = 42;
export const WEEK_ROWS = 42;
const DAY_MS = 86400000;

export interface Ymd {
  y: number;
  m: number;
  d: number;
}

export function dayNum(y: number, m: number, d: number): number {
  return Math.round(Date.UTC(y, m - 1, d) / DAY_MS);
}

export function fromDayNum(n: number): Ymd {
  const dt = new Date(n * DAY_MS);
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
}

export function dayNumOfDate(dt: Date): number {
  return dayNum(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
}

function pad2(n: number): string {
  return n < 10 ? "0" + String(n) : String(n);
}

export function toIso(n: number): string {
  const v = fromDayNum(n);
  return String(v.y) + "-" + pad2(v.m) + "-" + pad2(v.d);
}

export function parseIso(s: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
  if (!m) return NaN;
  const y = Number(m[1] ?? "0");
  const mo = Number(m[2] ?? "0");
  const d = Number(m[3] ?? "0");
  if (y < MIN_YEAR) return NaN;
  if (y > MAX_YEAR) return NaN;
  if (mo < 1) return NaN;
  if (mo > 12) return NaN;
  if (d < 1) return NaN;
  if (d > 31) return NaN;
  const n = dayNum(y, mo, d);
  const back = fromDayNum(n);
  if (back.m !== mo) return NaN;
  if (back.d !== d) return NaN;
  return n;
}

export function fmtDate(n: number, long: boolean): string {
  try {
    const opts: Intl.DateTimeFormatOptions = long
      ? { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }
      : { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" };
    return new Intl.DateTimeFormat("en-GB", opts).format(new Date(n * DAY_MS));
  } catch (err) {
    return toIso(n);
  }
}

export interface Input {
  method: string;
  date: string;
  cycle: string;
  ivfDay: string;
  scanWeeks: string;
  scanDays: string;
}

export interface Calc {
  problem: string;
  start: number;
  due: number;
  conception: number;
}

function whole(s: string): number {
  const t = s.trim();
  if (!/^\d{1,3}$/.test(t)) return NaN;
  return Number(t);
}

function bad(code: string): Calc {
  return { problem: code, start: 0, due: 0, conception: 0 };
}

export function calculate(inp: Input): Calc {
  const date = parseIso(inp.date);
  if (Number.isNaN(date)) return bad(inp.date.trim() === "" ? "nodate" : "baddate");
  let start = 0;
  if (inp.method === "lmp") {
    const cycle = whole(inp.cycle);
    if (Number.isNaN(cycle)) return bad("cycle");
    if (cycle < MIN_CYCLE) return bad("cycle");
    if (cycle > MAX_CYCLE) return bad("cycle");
    start = date + (cycle - 28);
  } else if (inp.method === "conception") {
    start = date - 14;
  } else if (inp.method === "ivf") {
    const k = whole(inp.ivfDay);
    if (IVF_DAYS.indexOf(k) < 0) return bad("ivfday");
    start = date - 14 - k;
  } else {
    const w = whole(inp.scanWeeks);
    const dd = whole(inp.scanDays);
    if (Number.isNaN(w)) return bad("scanweeks");
    if (w < MIN_SCAN_WEEKS) return bad("scanweeks");
    if (w > MAX_SCAN_WEEKS) return bad("scanweeks");
    if (Number.isNaN(dd)) return bad("scandays");
    if (dd > 6) return bad("scandays");
    start = date - (w * 7 + dd);
  }
  return { problem: "", start, due: start + 280, conception: start + 14 };
}

export interface Progress {
  total: number;
  weeks: number;
  days: number;
  inWeek: number;
  trimester: number;
  daysLeft: number;
  warn: string;
}

export function progress(c: Calc, today: number): Progress {
  const total = today - c.start;
  const t = total < 0 ? 0 : total;
  const weeks = Math.floor(t / 7);
  const days = t - weeks * 7;
  let trimester = 0;
  if (total >= 0) {
    trimester = 3;
    if (weeks < 28) trimester = 2;
    if (weeks < 14) trimester = 1;
  }
  let warn = "";
  if (total < 0) warn = "future";
  else if (total > 44 * 7) warn = "longago";
  return { total, weeks, days, inWeek: weeks + 1, trimester, daysLeft: c.due - today, warn };
}

export interface MilestoneRow {
  week: number;
  date: number;
}

export function milestones(start: number): MilestoneRow[] {
  return MILESTONE_WEEKS.map((w) => ({ week: w, date: start + w * 7 }));
}

export interface WeekRow {
  week: number;
  from: number;
  to: number;
}

export function weekRows(start: number): WeekRow[] {
  const out: WeekRow[] = [];
  for (let w = 1; w <= WEEK_ROWS; w += 1) {
    const from = start + (w - 1) * 7;
    out.push({ week: w, from, to: from + 6 });
  }
  return out;
}

export interface CalEvent {
  date: number;
  title: string;
}

function icsText(s: string): string {
  return s
    .replace(/\\/g, "\\\\")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;")
    .replace(/\r?\n/g, " ");
}

function icsDate(n: number): string {
  const v = fromDayNum(n);
  return String(v.y) + pad2(v.m) + pad2(v.d);
}

export function icsStamp(dt: Date): string {
  return dt.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
}

export function buildIcs(events: CalEvent[], stamp: string, prodName: string): string {
  const lines: string[] = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//" + prodName + "//EN", "CALSCALE:GREGORIAN"];
  events.forEach((e, i) => {
    lines.push("BEGIN:VEVENT");
    lines.push("UID:tgp-due-" + String(e.date) + "-" + String(i) + "@toolglobepro");
    lines.push("DTSTAMP:" + stamp);
    lines.push("DTSTART;VALUE=DATE:" + icsDate(e.date));
    lines.push("DTEND;VALUE=DATE:" + icsDate(e.date + 1));
    lines.push("SUMMARY:" + icsText(e.title));
    lines.push("END:VEVENT");
  });
  lines.push("END:VCALENDAR");
  return lines.join("\r\n") + "\r\n";
}

export interface Settings {
  tab: string;
  ivfDay: string;
  withKey: boolean;
}

export const DEFAULT_SETTINGS: Settings = { tab: "lmp", ivfDay: "5", withKey: false };

export function cleanSettings(raw: Partial<Settings>): Settings {
  const tabRaw = String(raw.tab ?? "");
  const ivfRaw = String(raw.ivfDay ?? "");
  const tab = METHOD_IDS.indexOf(tabRaw) >= 0 ? tabRaw : DEFAULT_SETTINGS.tab;
  const ivfDay = ["3", "5", "6"].indexOf(ivfRaw) >= 0 ? ivfRaw : DEFAULT_SETTINGS.ivfDay;
  return { tab, ivfDay, withKey: raw.withKey === true };
}

export function exampleLmp(today: number): string {
  return toIso(today - 87);
}
