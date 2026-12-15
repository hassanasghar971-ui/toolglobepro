/* YouTube earnings calculator: pure maths, no DOM. Every rate is typed by the user. */

export const TAB_IDS = ["ads", "month", "sponsor", "goal"];

const MAX_VIEWS = 1000000000000;
const MAX_MONEY = 1000000000000;
const MAX_RATE = 1000000;
const FIELD_MAX = 40;

export interface EarnState {
  tab: string;
  cur: string;
  mode: string;
  rpmLow: string;
  rpmHigh: string;
  cpmLow: string;
  cpmHigh: string;
  adPct: string;
  sharePct: string;
  views: string;
  videos: string;
  avgViews: string;
  growth: string;
  sponsorCpm: string;
  dealVideos: string;
  uplift: string;
  agency: string;
  tax: string;
  offer: string;
  goal: string;
  other: string;
}

export const EMPTY_STATE: EarnState = {
  tab: "ads",
  cur: "$",
  mode: "rpm",
  rpmLow: "",
  rpmHigh: "",
  cpmLow: "",
  cpmHigh: "",
  adPct: "",
  sharePct: "",
  views: "",
  videos: "",
  avgViews: "",
  growth: "",
  sponsorCpm: "",
  dealVideos: "",
  uplift: "",
  agency: "",
  tax: "",
  offer: "",
  goal: "",
  other: "",
};

export const EXAMPLE_STATE: EarnState = {
  ...EMPTY_STATE,
  mode: "rpm",
  rpmLow: "2",
  rpmHigh: "5",
  cpmLow: "8",
  cpmHigh: "12",
  adPct: "60",
  sharePct: "50",
  views: "250k",
  videos: "8",
  avgViews: "40k",
  growth: "3",
  sponsorCpm: "20",
  dealVideos: "2",
  uplift: "10",
  agency: "15",
  tax: "20",
  offer: "700",
  goal: "2000",
  other: "300",
};

export interface Row {
  id: string;
  kind: string;
  value: number;
  value2: number;
}

export interface MonthRow {
  n: number;
  views: number;
  low: number;
  high: number;
}

export interface Calc {
  state: string;
  err: string;
  head: string;
  verdict: string;
  rows: Row[];
  months: MonthRow[];
}

export interface RpmRange {
  ok: boolean;
  err: string;
  low: number;
  high: number;
}

export function makeRow(id: string, kind: string, value: number, value2: number = NaN): Row {
  return { id, kind, value, value2 };
}

function blank(s: string): boolean {
  return s.trim() === "";
}

function badNum(n: number, min: number, max: number): boolean {
  if (!Number.isFinite(n)) return true;
  if (n < min) return true;
  return n > max;
}

function emptyCalc(): Calc {
  return { state: "empty", err: "", head: "", verdict: "", rows: [], months: [] };
}

function errCalc(err: string): Calc {
  return { state: "error", err, head: "", verdict: "", rows: [], months: [] };
}

function okCalc(head: string, rows: Row[], verdict: string, months: MonthRow[]): Calc {
  return { state: "ok", err: "", head, verdict, rows, months };
}

/* Accepts 250000, 250k, 1.2m, 1,234.50, 1.234,50, 3,20 and currency or percent signs. Returns NaN when unusable. */
export function parseAmount(raw: string): number {
  let s = raw.trim().toLowerCase();
  if (s === "") return NaN;
  s = s.replace(/[\s\u0024\u20ac\u00a3\u20b9%]/g, "");
  let mult = 1;
  const last = s.charAt(s.length - 1);
  if (last === "k") mult = 1000;
  else if (last === "m") mult = 1000000;
  else if (last === "b") mult = 1000000000;
  if (mult > 1) s = s.slice(0, -1);
  if (!/^-?[0-9.,]+$/.test(s)) return NaN;
  if (!/[0-9]/.test(s)) return NaN;
  const neg = s.charAt(0) === "-";
  if (neg) s = s.slice(1);
  const lastDot = s.lastIndexOf(".");
  const lastComma = s.lastIndexOf(",");
  if (lastDot >= 0 && lastComma >= 0) {
    if (lastComma > lastDot) {
      s = s.replace(/\./g, "").replace(",", ".");
    } else {
      s = s.replace(/,/g, "");
    }
  } else if (lastComma >= 0) {
    const parts = s.split(",");
    const tail = parts[parts.length - 1] ?? "";
    if (parts.length === 2 && tail.length !== 3) {
      s = parts.join(".");
    } else {
      s = s.replace(/,/g, "");
    }
  } else if (s.split(".").length > 2) {
    s = s.replace(/\./g, "");
  }
  const n = Number(s);
  if (!Number.isFinite(n)) return NaN;
  return (neg ? -n : n) * mult;
}

function readOpt(raw: string, min: number, max: number, fallback: number): number {
  if (blank(raw)) return fallback;
  const n = parseAmount(raw);
  if (badNum(n, min, max)) return NaN;
  return n;
}

export function fmtNum(n: number, maxFrac: number): string {
  if (!Number.isFinite(n)) return "-";
  const p = Math.pow(10, maxFrac);
  const r = Math.round(n * p) / p;
  const v = r === 0 ? 0 : r;
  return v.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: maxFrac });
}

export function fmtMoney(n: number, cur: string, fine: boolean, signed: boolean): string {
  if (!Number.isFinite(n)) return "-";
  const body = Math.abs(n).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: fine ? 5 : 2,
  });
  const isZero = Number(body.replace(/,/g, "")) === 0;
  const sign = isZero ? "" : n < 0 ? "-" : signed ? "+" : "";
  return sign + cur + body;
}

export function fmtOne(kind: string, n: number, cur: string): string {
  if (kind === "count") return fmtNum(Math.round(n), 0);
  if (kind === "pct") return fmtNum(n, 2) + "%";
  if (kind === "pctSigned") return (n > 0 ? "+" : "") + fmtNum(n, 2) + "%";
  if (kind === "moneyFine") return fmtMoney(n, cur, true, false);
  if (kind === "moneySigned") return fmtMoney(n, cur, false, true);
  return fmtMoney(n, cur, false, false);
}

export function fmtRow(row: Row, cur: string, to: string): string {
  const a = fmtOne(row.kind, row.value, cur);
  if (!Number.isFinite(row.value2)) return a;
  const b = fmtOne(row.kind, row.value2, cur);
  return a === b ? a : a + " " + to + " " + b;
}

function rangeFail(err: string): RpmRange {
  return { ok: false, err, low: 0, high: 0 };
}

/* Turns the typed RPM, or the typed CPM plus two percentages, into a low and high RPM. */
export function resolveRpm(s: EarnState): RpmRange {
  const useCpm = s.mode === "cpm";
  const lowRaw = useCpm ? s.cpmLow : s.rpmLow;
  const highRaw = useCpm ? s.cpmHigh : s.rpmHigh;
  if (blank(lowRaw)) return rangeFail(useCpm ? "cpmMissing" : "rpmMissing");
  const lo = parseAmount(lowRaw);
  if (badNum(lo, 0, MAX_RATE)) return rangeFail(useCpm ? "cpmBad" : "rpmBad");
  let hi = lo;
  if (!blank(highRaw)) {
    hi = parseAmount(highRaw);
    if (badNum(hi, 0, MAX_RATE)) return rangeFail(useCpm ? "cpmBad" : "rpmBad");
  }
  let factor = 1;
  if (useCpm) {
    if (blank(s.adPct)) return rangeFail("adMissing");
    const ad = parseAmount(s.adPct);
    if (badNum(ad, 0, 100)) return rangeFail("pctRange");
    if (blank(s.sharePct)) return rangeFail("shareMissing");
    const sh = parseAmount(s.sharePct);
    if (badNum(sh, 0, 100)) return rangeFail("pctRange");
    factor = (ad / 100) * (sh / 100);
  }
  const a = lo * factor;
  const b = hi * factor;
  return { ok: true, err: "", low: Math.min(a, b), high: Math.max(a, b) };
}

export function calcAds(s: EarnState): Calc {
  if (blank(s.views)) return emptyCalc();
  const views = parseAmount(s.views);
  if (badNum(views, 0, Number.MAX_VALUE)) return errCalc("viewsBad");
  if (views > MAX_VIEWS) return errCalc("tooBig");
  const r = resolveRpm(s);
  if (!r.ok) return errCalc(r.err);
  const k = views / 1000;
  const rows: Row[] = [
    makeRow("earn", "money", k * r.low, k * r.high),
    makeRow("rpmUsed", "money", r.low, r.high),
    makeRow("perView", "moneyFine", r.low / 1000, r.high / 1000),
    makeRow("per100k", "money", r.low * 100, r.high * 100),
  ];
  return okCalc("earn", rows, "", []);
}

export function calcMonth(s: EarnState): Calc {
  if (blank(s.videos) && blank(s.avgViews)) return emptyCalc();
  if (blank(s.videos)) return errCalc("videosMissing");
  if (blank(s.avgViews)) return errCalc("avgMissing");
  const videos = parseAmount(s.videos);
  if (badNum(videos, 0, 10000)) return errCalc("videosBad");
  if (videos <= 0) return errCalc("videosBad");
  const avg = parseAmount(s.avgViews);
  if (badNum(avg, 0, Number.MAX_VALUE)) return errCalc("avgBad");
  if (avg > MAX_VIEWS) return errCalc("tooBig");
  const g = readOpt(s.growth, -90, 200, 0);
  if (Number.isNaN(g)) return errCalc("growthRange");
  const r = resolveRpm(s);
  if (!r.ok) return errCalc(r.err);
  const months: MonthRow[] = [];
  let totalViews = 0;
  for (let i = 0; i < 12; i += 1) {
    const v = videos * avg * Math.pow(1 + g / 100, i);
    totalViews += v;
    months.push({ n: i + 1, views: v, low: (v / 1000) * r.low, high: (v / 1000) * r.high });
  }
  if (!Number.isFinite(totalViews)) return errCalc("tooBig");
  if (totalViews > 1000000000000000) return errCalc("tooBig");
  const m1 = months[0] ?? { n: 1, views: 0, low: 0, high: 0 };
  const yearLow = (totalViews / 1000) * r.low;
  const yearHigh = (totalViews / 1000) * r.high;
  const rows: Row[] = [
    makeRow("earnYear", "money", yearLow, yearHigh),
    makeRow("earnAvgMonth", "money", yearLow / 12, yearHigh / 12),
    makeRow("earnM1", "money", m1.low, m1.high),
    makeRow("perVideo", "money", (avg / 1000) * r.low, (avg / 1000) * r.high),
    makeRow("viewsM1", "count", m1.views),
    makeRow("viewsYear", "count", totalViews),
  ];
  return okCalc("earnYear", rows, "", months);
}

export function calcSponsor(s: EarnState): Calc {
  if (blank(s.avgViews) && blank(s.sponsorCpm) && blank(s.offer)) return emptyCalc();
  if (blank(s.avgViews)) return errCalc("avgMissing");
  const avg = parseAmount(s.avgViews);
  if (badNum(avg, 0, MAX_VIEWS)) return errCalc("avgBad");
  if (blank(s.sponsorCpm)) return errCalc("sponsorCpmMissing");
  const cpm = parseAmount(s.sponsorCpm);
  if (badNum(cpm, 0, MAX_RATE)) return errCalc("sponsorCpmBad");
  const deal = readOpt(s.dealVideos, 1, 1000, 1);
  if (Number.isNaN(deal)) return errCalc("dealBad");
  const up = readOpt(s.uplift, -100, 1000, 0);
  if (Number.isNaN(up)) return errCalc("upliftRange");
  const ag = readOpt(s.agency, 0, 100, 0);
  if (Number.isNaN(ag)) return errCalc("agencyRange");
  const tx = readOpt(s.tax, 0, 100, 0);
  if (Number.isNaN(tx)) return errCalc("taxRange");
  let offer = NaN;
  if (!blank(s.offer)) {
    offer = parseAmount(s.offer);
    if (badNum(offer, 0, MAX_MONEY)) return errCalc("offerBad");
  }
  const base = (avg / 1000) * cpm;
  const perVideo = base * (1 + up / 100);
  const gross = perVideo * deal;
  const agencyCut = (gross * ag) / 100;
  const afterAgency = gross - agencyCut;
  const taxSet = (afterAgency * tx) / 100;
  const takeHome = afterAgency - taxSet;
  const rows: Row[] = [];
  if (up !== 0) rows.push(makeRow("base", "money", base));
  rows.push(makeRow("perVideo", "money", perVideo));
  if (deal !== 1) rows.push(makeRow("dealGross", "money", gross));
  if (ag > 0) rows.push(makeRow("agencyCut", "money", agencyCut));
  if (tx > 0) rows.push(makeRow("taxSet", "money", taxSet));
  rows.push(makeRow("takeHome", "money", takeHome));
  let verdict = "";
  if (Number.isFinite(offer)) {
    rows.push(makeRow("offerCpm", "money", avg > 0 ? (offer / avg) * 1000 : 0));
    rows.push(makeRow("offerDiff", "moneySigned", offer - perVideo));
    if (perVideo > 0) {
      const pct = ((offer - perVideo) / perVideo) * 100;
      rows.push(makeRow("offerPct", "pctSigned", pct));
      verdict = pct < -5 ? "below" : pct > 5 ? "above" : "close";
    } else {
      verdict = offer > 0 ? "above" : "close";
    }
  }
  return okCalc("takeHome", rows, verdict, []);
}

export function calcGoal(s: EarnState): Calc {
  if (blank(s.goal)) return emptyCalc();
  const goal = parseAmount(s.goal);
  if (badNum(goal, 0, MAX_MONEY)) return errCalc("goalBad");
  if (goal <= 0) return errCalc("goalBad");
  const other = readOpt(s.other, 0, MAX_MONEY, 0);
  if (Number.isNaN(other)) return errCalc("otherBad");
  let vids = 0;
  if (!blank(s.videos)) {
    vids = parseAmount(s.videos);
    if (badNum(vids, 0, 10000)) return errCalc("videosBad");
    if (vids <= 0) return errCalc("videosBad");
  }
  const need = goal - other;
  if (need <= 0) {
    return okCalc("needFromAds", [makeRow("needFromAds", "money", 0)], "covered", []);
  }
  const r = resolveRpm(s);
  if (!r.ok) return errCalc(r.err);
  if (r.low <= 0) return errCalc("rpmZero");
  const vHigh = (need / r.high) * 1000;
  const vLow = (need / r.low) * 1000;
  const rows: Row[] = [
    makeRow("needFromAds", "money", need),
    makeRow("viewsMonth", "count", vHigh, vLow),
  ];
  if (vids > 0) rows.push(makeRow("viewsVideo", "count", vHigh / vids, vLow / vids));
  rows.push(makeRow("viewsDay", "count", vHigh / 30, vLow / 30));
  return okCalc("viewsMonth", rows, "", []);
}

export function csvCell(v: string): string {
  let t = v;
  if (t.length > 0 && "=+-@".includes(t.charAt(0))) t = "'" + t;
  if (/[",\r\n]/.test(t)) t = '"' + t.replace(/"/g, '""') + '"';
  return t;
}

export function buildCsv(table: string[][]): string {
  return table.map((r) => r.map((c) => csvCell(c)).join(",")).join("\r\n");
}

export function sanitizeState(p: Partial<EarnState>): EarnState {
  const out: EarnState = { ...EMPTY_STATE };
  const src = p as unknown as Record<string, unknown>;
  const dst = out as unknown as Record<string, string>;
  for (const k of Object.keys(EMPTY_STATE)) {
    const v = src[k];
    if (typeof v === "string") dst[k] = v.slice(0, FIELD_MAX);
  }
  if (!TAB_IDS.includes(out.tab)) out.tab = "ads";
  if (out.mode !== "cpm") out.mode = "rpm";
  out.cur = out.cur.slice(0, 4);
  return out;
}
