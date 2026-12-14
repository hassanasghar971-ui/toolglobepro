export const SETTINGS_KEY = "tgp-cron-settings";
export const MAX_EXPRESSION = 200;
export const MAX_COMMAND = 300;
export const MAX_SEARCH_DAYS = 3000;
export const EXAMPLE_EXPR = "30 9 * * 1-5";

export const TAB_IDS = ["explain", "builder"] as const;
export const COUNT_IDS = ["5", "10", "20"] as const;
export const ZONE_IDS = ["local", "utc"] as const;
export const KIND_IDS = ["minutes", "hours", "daily", "weekly", "monthly", "yearly"] as const;

export const FIELD_TOTALS = [60, 24, 31, 12, 7];
export const FIELD_MINS = [0, 0, 1, 1, 0];

export const PRESETS: { id: string; expr: string }[] = [
  { id: "everyMinute", expr: "* * * * *" },
  { id: "every5", expr: "*/5 * * * *" },
  { id: "every15", expr: "*/15 * * * *" },
  { id: "hourly", expr: "0 * * * *" },
  { id: "daily", expr: "0 0 * * *" },
  { id: "daily9", expr: "0 9 * * *" },
  { id: "weekdays9", expr: "0 9 * * 1-5" },
  { id: "weekly", expr: "0 0 * * 0" },
  { id: "monthly", expr: "0 0 1 * *" },
  { id: "yearly", expr: "0 0 1 1 *" },
  { id: "every6h", expr: "0 */6 * * *" },
  { id: "twice", expr: "0 8,20 * * *" },
];

const MACROS: { [key: string]: string } = {
  "@yearly": "0 0 1 1 *",
  "@annually": "0 0 1 1 *",
  "@monthly": "0 0 1 * *",
  "@weekly": "0 0 * * 0",
  "@daily": "0 0 * * *",
  "@midnight": "0 0 * * *",
  "@hourly": "0 * * * *",
};

const MONTH_UP = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const DOW_UP = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

export interface BuilderState {
  kind: string;
  everyMinutes: string;
  everyHours: string;
  minute: string;
  hour: string;
  weekdays: number[];
  dom: string;
  month: string;
}

export interface Settings {
  tab: string;
  expr: string;
  zone: string;
  count: string;
  start: string;
  command: string;
  builder: BuilderState;
}

export interface FieldResult {
  raw: string;
  values: number[];
  star: boolean;
  code: string;
  detail: string;
}

export interface Parsed {
  ok: boolean;
  code: string;
  detail: string;
  fieldIndex: number;
  macro: string;
  normalised: string;
  fields: FieldResult[];
}

export interface Warning {
  code: string;
  detail: string;
}

export interface RunTime {
  ms: number;
  deltaMinutes: number;
}

export interface RunsResult {
  runs: RunTime[];
  capped: boolean;
}

export interface Snippets {
  crontab: string;
  github: string;
  kube: string;
}

export interface DescribeWords {
  everyMinute: string;
  everyNMinutes: (n: number) => string;
  everyNHours: (n: number, minute: number) => string;
  atTimes: (list: string) => string;
  atMinutesEveryHour: (list: string, count: number) => string;
  betweenHours: (from: string, to: string) => string;
  inHours: (list: string) => string;
  atMinutesPastHours: (minutes: string, minuteCount: number, hours: string, hourCount: number) => string;
  numberRange: (from: number, to: number) => string;
  onDays: (list: string, count: number) => string;
  everyNthDay: (n: number) => string;
  inMonths: (list: string) => string;
  onWeekdays: (list: string) => string;
  weekdayRange: (from: string, to: string) => string;
  domOrDow: (dayOfMonth: string, dayOfWeek: string) => string;
  join: (parts: string[]) => string;
  list: (items: string[]) => string;
  dayNames: string[];
  monthNames: string[];
}

interface FieldSpec {
  min: number;
  max: number;
  starMax: number;
  names: string[];
  nameBase: number;
}

const FALLBACK_SPEC: FieldSpec = { min: 0, max: 59, starMax: 59, names: [], nameBase: 0 };

const SPECS: FieldSpec[] = [
  FALLBACK_SPEC,
  { min: 0, max: 23, starMax: 23, names: [], nameBase: 0 },
  { min: 1, max: 31, starMax: 31, names: [], nameBase: 1 },
  { min: 1, max: 12, starMax: 12, names: MONTH_UP, nameBase: 1 },
  { min: 0, max: 7, starMax: 6, names: DOW_UP, nameBase: 0 },
];

const EMPTY_FIELD: FieldResult = { raw: "", values: [], star: false, code: "", detail: "" };

function specAt(index: number): FieldSpec {
  return SPECS.find((spec, at) => at === index) ?? FALLBACK_SPEC;
}

export function pad2(n: number): string {
  return n < 10 ? "0" + String(n) : String(n);
}

function tokenValue(token: string, spec: FieldSpec): number {
  if (/^\d+$/.test(token)) {
    return Number(token);
  }
  const at = spec.names.indexOf(token.toUpperCase());
  return at < 0 ? -1 : at + spec.nameBase;
}

function outside(value: number, spec: FieldSpec): boolean {
  return value < spec.min ? true : value > spec.max;
}

function isQuartzLike(part: string): boolean {
  if (/[?#]/.test(part)) {
    return true;
  }
  const up = part.toUpperCase();
  if (up === "L") {
    return true;
  }
  if (/^\d+[LW]$/.test(up)) {
    return true;
  }
  return up.startsWith("L-");
}

export function parseField(raw: string, index: number): FieldResult {
  const spec = specAt(index);
  const star = raw.startsWith("*");
  const fail = (code: string, detail: string): FieldResult => ({ raw, values: [], star, code, detail });
  const collected: number[] = [];
  const parts = raw.split(",");
  for (let p = 0; p < parts.length; p += 1) {
    const part = parts[p] ?? "";
    if (part === "") {
      return fail("badValue", raw);
    }
    if (isQuartzLike(part)) {
      return fail("quartz", part);
    }
    const slash = part.split("/");
    if (slash.length > 2) {
      return fail("badStep", part);
    }
    let step = 1;
    if (slash.length === 2) {
      const stepText = slash[1] ?? "";
      if (!/^\d+$/.test(stepText)) {
        return fail("badStep", part);
      }
      step = Number(stepText);
      if (step < 1) {
        return fail("badStep", part);
      }
      if (step > spec.max) {
        return fail("badStep", part);
      }
    }
    const base = slash[0] ?? "";
    let lo = 0;
    let hi = 0;
    if (base === "*") {
      lo = spec.min;
      hi = spec.starMax;
    } else if (base.includes("-")) {
      const ends = base.split("-");
      if (ends.length !== 2) {
        return fail("badValue", part);
      }
      lo = tokenValue(ends[0] ?? "", spec);
      hi = tokenValue(ends[1] ?? "", spec);
      if (lo < 0) {
        return fail("badValue", part);
      }
      if (hi < 0) {
        return fail("badValue", part);
      }
      if (outside(lo, spec)) {
        return fail("outOfRange", ends[0] ?? "");
      }
      if (outside(hi, spec)) {
        return fail("outOfRange", ends[1] ?? "");
      }
      if (lo > hi) {
        return fail("badRange", part);
      }
    } else {
      lo = tokenValue(base, spec);
      if (lo < 0) {
        return fail("badValue", part);
      }
      if (outside(lo, spec)) {
        return fail("outOfRange", base);
      }
      hi = slash.length === 2 ? Math.max(lo, spec.starMax) : lo;
    }
    for (let v = lo; v <= hi; v += step) {
      collected.push(index === 4 && v === 7 ? 0 : v);
    }
  }
  const values = Array.from(new Set(collected)).sort((a, b) => a - b);
  if (values.length === 0) {
    return fail("badValue", raw);
  }
  return { raw, values, star, code: "", detail: "" };
}

function failed(code: string, detail: string, fieldIndex: number): Parsed {
  return { ok: false, code, detail, fieldIndex, macro: "", normalised: "", fields: [] };
}

export function parseExpression(input: string): Parsed {
  const text = input.trim().replace(/\s+/g, " ");
  if (text === "") {
    return failed("empty", "", -1);
  }
  if (text.length > MAX_EXPRESSION) {
    return failed("tooLong", "", -1);
  }
  let macro = "";
  let expr = text;
  if (text.startsWith("@")) {
    const key = text.toLowerCase();
    if (key === "@reboot") {
      return failed("reboot", text, -1);
    }
    const found = MACROS[key];
    if (found === undefined) {
      return failed("badMacro", text, -1);
    }
    macro = key;
    expr = found;
  }
  const tokens = expr.split(" ");
  if (tokens.length !== 5) {
    return failed(tokens.length > 5 ? "extraFields" : "fieldCount", String(tokens.length), -1);
  }
  const fields: FieldResult[] = [];
  for (let i = 0; i < 5; i += 1) {
    const result = parseField(tokens[i] ?? "", i);
    if (result.code !== "") {
      return { ok: false, code: result.code, detail: result.detail, fieldIndex: i, macro, normalised: "", fields };
    }
    fields.push(result);
  }
  return { ok: true, code: "", detail: "", fieldIndex: -1, macro, normalised: tokens.join(" "), fields };
}

function fieldAt(p: Parsed, index: number): FieldResult {
  return p.fields.find((field, at) => at === index) ?? EMPTY_FIELD;
}

function stepOf(raw: string): number {
  const found = /^\*\/(\d+)$/.exec(raw);
  if (found === null) {
    return 0;
  }
  return Number(found[1] ?? "0");
}

function isRun(values: number[]): boolean {
  if (values.length === 0) {
    return false;
  }
  const first = values[0] ?? 0;
  const last = values[values.length - 1] ?? 0;
  return last - first + 1 === values.length;
}

function hoursPhrase(hv: number[], w: DescribeWords): string {
  const first = hv[0] ?? 0;
  const last = hv[hv.length - 1] ?? 0;
  if (isRun(hv)) {
    return w.betweenHours(pad2(first) + ":00", pad2(last) + ":59");
  }
  return w.inHours(w.list(hv.map((v) => String(v))));
}

function timePhrase(p: Parsed, w: DescribeWords): string {
  const mf = fieldAt(p, 0);
  const hf = fieldAt(p, 1);
  const mv = mf.values;
  const hv = hf.values;
  const allMin = mv.length === 60;
  const allHour = hv.length === 24;
  if (allMin && allHour) {
    return w.everyMinute;
  }
  const mStep = stepOf(mf.raw);
  const hStep = stepOf(hf.raw);
  if (mStep > 1 && 60 % mStep === 0) {
    if (allHour) {
      return w.everyNMinutes(mStep);
    }
    return w.join([w.everyNMinutes(mStep), hoursPhrase(hv, w)]);
  }
  if (allMin) {
    return w.join([w.everyMinute, hoursPhrase(hv, w)]);
  }
  if (mv.length === 1 && hStep > 1 && 24 % hStep === 0) {
    return w.everyNHours(hStep, mv[0] ?? 0);
  }
  if (mv.length * hv.length <= 8) {
    const times: string[] = [];
    hv.forEach((h) => {
      mv.forEach((m) => {
        times.push(pad2(h) + ":" + pad2(m));
      });
    });
    return w.atTimes(w.list(times));
  }
  const minuteList = w.list(mv.map((v) => String(v)));
  if (allHour) {
    return w.atMinutesEveryHour(minuteList, mv.length);
  }
  const hourList =
    isRun(hv) && hv.length >= 3
      ? w.numberRange(hv[0] ?? 0, hv[hv.length - 1] ?? 0)
      : w.list(hv.map((v) => String(v)));
  return w.atMinutesPastHours(minuteList, mv.length, hourList, hv.length);
}

function domPhrase(dom: FieldResult, w: DescribeWords): string {
  if (dom.values.length === 31) {
    return "";
  }
  const step = stepOf(dom.raw);
  if (step > 1) {
    return w.everyNthDay(step);
  }
  return w.onDays(w.list(dom.values.map((v) => String(v))), dom.values.length);
}

function monPhrase(mon: FieldResult, w: DescribeWords): string {
  if (mon.values.length === 12) {
    return "";
  }
  return w.inMonths(w.list(mon.values.map((v) => w.monthNames[v - 1] ?? "")));
}

function dowPhrase(dow: FieldResult, w: DescribeWords): string {
  if (dow.values.length === 7) {
    return "";
  }
  const first = dow.values[0] ?? 0;
  const last = dow.values[dow.values.length - 1] ?? 0;
  if (isRun(dow.values) && dow.values.length >= 3) {
    return w.weekdayRange(w.dayNames[first] ?? "", w.dayNames[last] ?? "");
  }
  return w.onWeekdays(w.list(dow.values.map((v) => w.dayNames[v] ?? "")));
}

export function describeParsed(p: Parsed, w: DescribeWords): string {
  if (!p.ok) {
    return "";
  }
  const parts: string[] = [timePhrase(p, w)];
  const dom = fieldAt(p, 2);
  const mon = fieldAt(p, 3);
  const dow = fieldAt(p, 4);
  const domText = domPhrase(dom, w);
  const dowText = dowPhrase(dow, w);
  if (domText !== "" && dowText !== "" && !dom.star && !dow.star) {
    parts.push(w.domOrDow(domText, dowText));
  } else {
    if (domText !== "") {
      parts.push(domText);
    }
    if (dowText !== "") {
      parts.push(dowText);
    }
  }
  const monText = monPhrase(mon, w);
  if (monText !== "") {
    parts.push(monText);
  }
  return w.join(parts);
}

export function findWarnings(p: Parsed): Warning[] {
  const out: Warning[] = [];
  if (!p.ok) {
    return out;
  }
  const mf = fieldAt(p, 0);
  const hf = fieldAt(p, 1);
  const dom = fieldAt(p, 2);
  const dow = fieldAt(p, 4);
  if (!dom.star && !dow.star) {
    out.push({ code: "orRule", detail: "" });
  }
  if (mf.values.length === 60 && hf.values.length === 24) {
    out.push({ code: "frequent", detail: "" });
  }
  const mStep = stepOf(mf.raw);
  if (mStep > 1 && 60 % mStep !== 0) {
    out.push({ code: "unevenMinutes", detail: String(mStep) });
  }
  const hStep = stepOf(hf.raw);
  if (hStep > 1 && 24 % hStep !== 0) {
    out.push({ code: "unevenHours", detail: String(hStep) });
  }
  return out;
}

interface DateParts {
  y: number;
  mo: number;
  d: number;
  h: number;
  mi: number;
  dow: number;
}

function partsOf(ms: number, utc: boolean): DateParts {
  const dt = new Date(ms);
  if (utc) {
    return {
      y: dt.getUTCFullYear(),
      mo: dt.getUTCMonth(),
      d: dt.getUTCDate(),
      h: dt.getUTCHours(),
      mi: dt.getUTCMinutes(),
      dow: dt.getUTCDay(),
    };
  }
  return {
    y: dt.getFullYear(),
    mo: dt.getMonth(),
    d: dt.getDate(),
    h: dt.getHours(),
    mi: dt.getMinutes(),
    dow: dt.getDay(),
  };
}

function dayMatches(day: DateParts, dom: FieldResult, month: FieldResult, dow: FieldResult): boolean {
  if (!month.values.includes(day.mo + 1)) {
    return false;
  }
  const domOk = dom.values.includes(day.d);
  const dowOk = dow.values.includes(day.dow);
  if (!dom.star && !dow.star) {
    return domOk ? true : dowOk;
  }
  return domOk ? dowOk : false;
}

function sameClock(t: number, utc: boolean, h: number, m: number): boolean {
  const c = partsOf(t, utc);
  return c.h === h ? c.mi === m : false;
}

export function nextRuns(p: Parsed, startMs: number, count: number, utc: boolean): RunsResult {
  const runs: RunTime[] = [];
  if (!p.ok) {
    return { runs, capped: false };
  }
  if (Number.isNaN(startMs)) {
    return { runs, capped: false };
  }
  const minutes = fieldAt(p, 0).values;
  const hours = fieldAt(p, 1).values;
  const dom = fieldAt(p, 2);
  const month = fieldAt(p, 3);
  const dow = fieldAt(p, 4);
  const start = partsOf(startMs, utc);
  let dayOffset = 0;
  while (dayOffset < MAX_SEARCH_DAYS && runs.length < count) {
    const dayMs = utc
      ? Date.UTC(start.y, start.mo, start.d + dayOffset)
      : new Date(start.y, start.mo, start.d + dayOffset).getTime();
    const day = partsOf(dayMs, utc);
    if (dayMatches(day, dom, month, dow)) {
      for (let hi = 0; hi < hours.length && runs.length < count; hi += 1) {
        const h = hours[hi] ?? 0;
        for (let mi = 0; mi < minutes.length && runs.length < count; mi += 1) {
          const m = minutes[mi] ?? 0;
          const t = utc
            ? Date.UTC(day.y, day.mo, day.d, h, m)
            : new Date(day.y, day.mo, day.d, h, m).getTime();
          if (t > startMs && sameClock(t, utc, h, m)) {
            runs.push({ ms: t, deltaMinutes: Math.round((t - startMs) / 60000) });
          }
        }
      }
    }
    dayOffset += 1;
  }
  return { runs, capped: runs.length < count };
}

export function formatRun(ms: number, utc: boolean, dayShort: string[], monthShort: string[]): string {
  const p = partsOf(ms, utc);
  return (
    (dayShort[p.dow] ?? "") + " " + pad2(p.d) + " " + (monthShort[p.mo] ?? "") + " " + String(p.y) + ", " + pad2(p.h) + ":" + pad2(p.mi)
  );
}

export function parseStart(value: string, utc: boolean): number {
  const found = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value.trim());
  if (found === null) {
    return Number.NaN;
  }
  const y = Number(found[1]);
  const mo = Number(found[2]);
  const d = Number(found[3]);
  const h = Number(found[4]);
  const mi = Number(found[5]);
  const t = utc ? Date.UTC(y, mo - 1, d, h, mi) : new Date(y, mo - 1, d, h, mi).getTime();
  const back = partsOf(t, utc);
  if (back.y !== y) {
    return Number.NaN;
  }
  if (back.mo !== mo - 1) {
    return Number.NaN;
  }
  if (back.d !== d) {
    return Number.NaN;
  }
  if (back.h !== h) {
    return Number.NaN;
  }
  return back.mi === mi ? t : Number.NaN;
}

export function compressNumbers(values: number[]): string {
  const sorted = Array.from(new Set(values)).sort((a, b) => a - b);
  const out: string[] = [];
  let i = 0;
  while (i < sorted.length) {
    let j = i;
    while (j + 1 < sorted.length && (sorted[j + 1] ?? 0) - (sorted[j] ?? 0) === 1) {
      j += 1;
    }
    const a = sorted[i] ?? 0;
    const b = sorted[j] ?? 0;
    if (j - i >= 2) {
      out.push(String(a) + "-" + String(b));
    } else {
      out.push(String(a));
      if (j > i) {
        out.push(String(b));
      }
    }
    i = j + 1;
  }
  return out.join(",");
}

function clampInt(text: string, min: number, max: number, fallback: number): number {
  const n = Number.parseInt(text.trim(), 10);
  if (Number.isNaN(n)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, n));
}

export function defaultBuilder(): BuilderState {
  return {
    kind: "daily",
    everyMinutes: "15",
    everyHours: "2",
    minute: "0",
    hour: "9",
    weekdays: [1, 2, 3, 4, 5],
    dom: "1",
    month: "1",
  };
}

export function buildExpression(b: BuilderState): string {
  const minute = clampInt(b.minute, 0, 59, 0);
  const hour = clampInt(b.hour, 0, 23, 9);
  if (b.kind === "minutes") {
    const n = clampInt(b.everyMinutes, 1, 59, 15);
    return n === 1 ? "* * * * *" : "*/" + String(n) + " * * * *";
  }
  if (b.kind === "hours") {
    const n = clampInt(b.everyHours, 1, 23, 2);
    return String(minute) + " " + (n === 1 ? "*" : "*/" + String(n)) + " * * *";
  }
  const dom = clampInt(b.dom, 1, 31, 1);
  const month = clampInt(b.month, 1, 12, 1);
  const time = String(minute) + " " + String(hour);
  if (b.kind === "weekly") {
    const days = b.weekdays.length === 0 ? "*" : compressNumbers(b.weekdays);
    return time + " * * " + days;
  }
  if (b.kind === "monthly") {
    return time + " " + String(dom) + " * *";
  }
  if (b.kind === "yearly") {
    return time + " " + String(dom) + " " + String(month) + " *";
  }
  return time + " * * *";
}

export function buildSnippets(expr: string, command: string): Snippets {
  const cmd = command.trim() === "" ? "/path/to/command" : command.trim();
  const kubeCmd = command.trim() === "" ? "date" : command.trim();
  return {
    crontab: expr + " " + cmd,
    github: ["on:", "  schedule:", "    - cron: '" + expr + "'"].join("\n"),
    kube: [
      "apiVersion: batch/v1",
      "kind: CronJob",
      "metadata:",
      "  name: scheduled-job",
      "spec:",
      "  schedule: \"" + expr + "\"",
      "  jobTemplate:",
      "    spec:",
      "      template:",
      "        spec:",
      "          containers:",
      "            - name: job",
      "              image: busybox",
      "              command: [\"/bin/sh\", \"-c\", " + JSON.stringify(kubeCmd) + "]",
      "          restartPolicy: OnFailure",
    ].join("\n"),
  };
}

export function defaultSettings(): Settings {
  return {
    tab: "explain",
    expr: "0 9 * * 1-5",
    zone: "local",
    count: "10",
    start: "",
    command: "/path/to/command",
    builder: defaultBuilder(),
  };
}

function strOf(value: unknown, fallback: string, maxLength: number): string {
  return typeof value === "string" ? value.slice(0, maxLength) : fallback;
}

function pickId(value: unknown, list: readonly string[], fallback: string): string {
  return typeof value === "string" && list.includes(value) ? value : fallback;
}

export function pickSettings(raw: unknown): Settings {
  const base = defaultSettings();
  if (typeof raw !== "object") {
    return base;
  }
  if (raw === null) {
    return base;
  }
  const r = raw as { [key: string]: unknown };
  const b: { [key: string]: unknown } =
    typeof r.builder === "object" && r.builder !== null ? (r.builder as { [key: string]: unknown }) : {};
  const days = Array.isArray(b.weekdays)
    ? (b.weekdays as unknown[])
        .filter((v) => typeof v === "number")
        .map((v) => Number(v))
        .filter((v) => v >= 0 && v <= 6 && Math.floor(v) === v)
    : base.builder.weekdays;
  return {
    tab: pickId(r.tab, TAB_IDS, base.tab),
    expr: strOf(r.expr, base.expr, MAX_EXPRESSION),
    zone: pickId(r.zone, ZONE_IDS, base.zone),
    count: pickId(r.count, COUNT_IDS, base.count),
    start: strOf(r.start, base.start, 40),
    command: strOf(r.command, base.command, MAX_COMMAND),
    builder: {
      kind: pickId(b.kind, KIND_IDS, base.builder.kind),
      everyMinutes: strOf(b.everyMinutes, base.builder.everyMinutes, 4),
      everyHours: strOf(b.everyHours, base.builder.everyHours, 4),
      minute: strOf(b.minute, base.builder.minute, 4),
      hour: strOf(b.hour, base.builder.hour, 4),
      weekdays: days,
      dom: strOf(b.dom, base.builder.dom, 4),
      month: strOf(b.month, base.builder.month, 4),
    },
  };
}

export function loadSettings(): Settings {
  try {
    const text = window.localStorage.getItem(SETTINGS_KEY);
    if (text === null) {
      return defaultSettings();
    }
    return pickSettings(JSON.parse(text));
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
