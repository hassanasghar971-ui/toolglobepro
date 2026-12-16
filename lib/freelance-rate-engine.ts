/* Freelance rate engine: pure maths, no DOM. */

export const MAX_FIELD = 14;
export const MAX_CURRENCY = 6;
export const MAX_MONEY = 1000000000;
export const MAX_RATE = 10000000;
export const MAX_LINK_CHARS = 2000;
export const MAX_HASH_CHARS = 6000;
export const MAX_BACKUP_CHARS = 20000;
export const BACKUP_APP = "toolglobe-freelance-rate";
export const SHARES = [40, 50, 60, 70, 80];

export interface Inputs {
  currency: string;
  targetPeriod: string;
  target: string;
  rate: string;
  expenses: string;
  tax: string;
  fee: string;
  hoursWeek: string;
  daysWeek: string;
  weeksOff: string;
  billable: string;
}

export interface Snapshot {
  mode: string;
  inputs: Inputs;
}

export const DEFAULT_INPUTS: Inputs = {
  currency: "$",
  targetPeriod: "month",
  target: "",
  rate: "",
  expenses: "",
  tax: "",
  fee: "",
  hoursWeek: "",
  daysWeek: "",
  weeksOff: "",
  billable: "",
};

export const EXAMPLE_INPUTS: Inputs = {
  currency: "$",
  targetPeriod: "month",
  target: "4000",
  rate: "60",
  expenses: "300",
  tax: "25",
  fee: "3",
  hoursWeek: "40",
  daysWeek: "5",
  weeksOff: "5",
  billable: "60",
};

export interface Problem {
  code: string;
  level: string;
  field: string;
}

export const NO_PROBLEM: Problem = { code: "", level: "", field: "" };

export interface Values {
  targetYear: number;
  rate: number;
  expensesYear: number;
  tax: number;
  fee: number;
  hoursWeek: number;
  daysWeek: number;
  weeksOff: number;
  billable: number;
}

export const ZERO_VALUES: Values = {
  targetYear: 0,
  rate: 0,
  expensesYear: 0,
  tax: 0,
  fee: 0,
  hoursWeek: 0,
  daysWeek: 0,
  weeksOff: 0,
  billable: 0,
};

export interface Result {
  revenueYear: number;
  revenueMonth: number;
  hourly: number;
  daily: number;
  feesYear: number;
  expensesYear: number;
  taxYear: number;
  takeYear: number;
  takeMonth: number;
  billableHours: number;
  billableDays: number;
  workWeeks: number;
  realHourly: number;
  breakEven: number;
  loss: boolean;
}

export const ZERO_RESULT: Result = {
  revenueYear: 0,
  revenueMonth: 0,
  hourly: 0,
  daily: 0,
  feesYear: 0,
  expensesYear: 0,
  taxYear: 0,
  takeYear: 0,
  takeMonth: 0,
  billableHours: 0,
  billableDays: 0,
  workWeeks: 0,
  realHourly: 0,
  breakEven: 0,
  loss: false,
};

export interface ScenarioRow {
  share: number;
  value: number;
}

export interface Evaluation {
  ok: boolean;
  problem: Problem;
  v: Values;
  r: Result;
  rows: ScenarioRow[];
}

export const EMPTY_EVALUATION: Evaluation = {
  ok: false,
  problem: NO_PROBLEM,
  v: ZERO_VALUES,
  r: ZERO_RESULT,
  rows: [],
};

export function isBlank(s: string): boolean {
  return s.trim() === "";
}

export function parseNum(raw: string): number {
  let s = raw.trim().replace(/\s+/g, "");
  if (s === "") return Number.NaN;
  if (/^\d{1,3}(,\d{2,3})+(\.\d+)?$/.test(s)) {
    s = s.replace(/,/g, "");
  } else if (/^\d+,\d{1,2}$/.test(s)) {
    s = s.replace(",", ".");
  }
  if (!/^\d*\.?\d*$/.test(s)) return Number.NaN;
  if (!/\d/.test(s)) return Number.NaN;
  const n = Number(s);
  return Number.isFinite(n) ? n : Number.NaN;
}

interface Spec {
  field: string;
  raw: string;
  required: boolean;
  min: number;
  max: number;
  minExclusive: boolean;
}

function blankP(code: string, field: string): Problem {
  return { code, level: "info", field };
}

function badP(code: string, field: string): Problem {
  return { code, level: "warn", field };
}

export function readValues(mode: string, i: Inputs): { problem: Problem; v: Values } {
  const v: Values = { ...ZERO_VALUES };
  const specs: Spec[] = [];
  if (mode === "need") {
    specs.push({ field: "target", raw: i.target, required: true, min: 0, max: MAX_MONEY, minExclusive: true });
  } else {
    specs.push({ field: "rate", raw: i.rate, required: true, min: 0, max: MAX_RATE, minExclusive: true });
  }
  specs.push({ field: "expenses", raw: i.expenses, required: false, min: 0, max: MAX_MONEY, minExclusive: false });
  specs.push({ field: "tax", raw: i.tax, required: true, min: 0, max: 90, minExclusive: false });
  specs.push({ field: "fee", raw: i.fee, required: false, min: 0, max: 90, minExclusive: false });
  specs.push({ field: "hoursWeek", raw: i.hoursWeek, required: true, min: 0, max: 100, minExclusive: true });
  specs.push({ field: "daysWeek", raw: i.daysWeek, required: true, min: 0, max: 7, minExclusive: true });
  specs.push({ field: "weeksOff", raw: i.weeksOff, required: false, min: 0, max: 51, minExclusive: false });
  specs.push({ field: "billable", raw: i.billable, required: true, min: 0, max: 100, minExclusive: true });

  const nums: Record<string, number> = {};
  for (const s of specs) {
    if (isBlank(s.raw)) {
      if (s.required) return { problem: blankP(s.field + "Blank", s.field), v };
      nums[s.field] = 0;
      continue;
    }
    const n = parseNum(s.raw);
    let ok = !Number.isNaN(n);
    if (ok && (s.minExclusive ? n <= s.min : n < s.min)) ok = false;
    if (ok && n > s.max) ok = false;
    if (!ok) return { problem: badP(s.field + "Bad", s.field), v };
    nums[s.field] = n;
  }
  const get = (k: string): number => nums[k] ?? 0;
  v.targetYear = mode === "need" ? get("target") * (i.targetPeriod === "year" ? 1 : 12) : 0;
  v.rate = get("rate");
  v.expensesYear = get("expenses") * 12;
  v.tax = get("tax") / 100;
  v.fee = get("fee") / 100;
  v.hoursWeek = get("hoursWeek");
  v.daysWeek = get("daysWeek");
  v.weeksOff = get("weeksOff");
  v.billable = get("billable") / 100;
  return { problem: NO_PROBLEM, v };
}

function requiredRevenue(v: Values): number {
  return (v.targetYear / (1 - v.tax) + v.expensesYear) / (1 - v.fee);
}

function takeFrom(revenue: number, v: Values) {
  const fees = revenue * v.fee;
  const profit = revenue - fees - v.expensesYear;
  const tax = profit > 0 ? profit * v.tax : 0;
  return { fees, profit, tax, take: profit - tax };
}

export function calculate(mode: string, v: Values): Result {
  const workWeeks = 52 - v.weeksOff;
  const allHours = v.hoursWeek * workWeeks;
  const billableHours = allHours * v.billable;
  const billableDays = v.daysWeek * workWeeks * v.billable;
  const revenue = mode === "need" ? requiredRevenue(v) : v.rate * billableHours;
  const t = takeFrom(revenue, v);
  return {
    revenueYear: revenue,
    revenueMonth: revenue / 12,
    hourly: billableHours > 0 ? revenue / billableHours : 0,
    daily: billableDays > 0 ? revenue / billableDays : 0,
    feesYear: t.fees,
    expensesYear: v.expensesYear,
    taxYear: t.tax,
    takeYear: t.take,
    takeMonth: t.take / 12,
    billableHours,
    billableDays,
    workWeeks,
    realHourly: allHours > 0 ? t.take / allHours : 0,
    breakEven: billableHours > 0 ? v.expensesYear / (1 - v.fee) / billableHours : 0,
    loss: t.take < 0,
  };
}

export function scenarioRows(mode: string, v: Values): ScenarioRow[] {
  const allHours = v.hoursWeek * (52 - v.weeksOff);
  const rows: ScenarioRow[] = [];
  for (const share of SHARES) {
    const hours = allHours * (share / 100);
    if (hours <= 0) continue;
    if (mode === "need") {
      rows.push({ share, value: requiredRevenue(v) / hours });
    } else {
      rows.push({ share, value: takeFrom(v.rate * hours, v).take / 12 });
    }
  }
  return rows;
}

export function evaluate(mode: string, i: Inputs): Evaluation {
  const read = readValues(mode, i);
  if (read.problem.code !== "") {
    return { ok: false, problem: read.problem, v: read.v, r: ZERO_RESULT, rows: [] };
  }
  return {
    ok: true,
    problem: NO_PROBLEM,
    v: read.v,
    r: calculate(mode, read.v),
    rows: scenarioRows(mode, read.v),
  };
}

function fmtNum(n: number): string {
  try {
    return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  } catch {
    return n.toFixed(2);
  }
}

export function fmtMoney(n: number, cur: string): string {
  const c = cur.trim();
  const rounded = Math.round((Math.abs(n) + Number.EPSILON) * 100) / 100;
  const body = fmtNum(rounded);
  const text = c === "" ? body : /^[A-Za-z]/.test(c) ? c + " " + body : c + body;
  return n < 0 && rounded > 0 ? "-" + text : text;
}

export function fmtHours(n: number): string {
  return String(Math.round(n * 10) / 10);
}

const FIELD_KEYS = [
  "currency",
  "targetPeriod",
  "target",
  "rate",
  "expenses",
  "tax",
  "fee",
  "hoursWeek",
  "daysWeek",
  "weeksOff",
  "billable",
];

function pick(o: Record<string, unknown>, key: string, max: number, fallback: string): string {
  const v = o[key];
  return typeof v === "string" ? v.slice(0, max) : fallback;
}

function cleanInputs(o: Record<string, unknown>): Inputs {
  const out: Inputs = { ...DEFAULT_INPUTS };
  const rec = out as unknown as Record<string, string>;
  for (const k of FIELD_KEYS) {
    rec[k] = pick(o, k, k === "currency" ? MAX_CURRENCY : MAX_FIELD, rec[k] ?? "");
  }
  if (out.targetPeriod !== "month" && out.targetPeriod !== "year") out.targetPeriod = "month";
  return out;
}

function snapshotFrom(raw: unknown, needApp: boolean): Snapshot | null {
  if (typeof raw !== "object") return null;
  if (raw === null) return null;
  const o = raw as Record<string, unknown>;
  if (needApp && o["app"] !== BACKUP_APP) return null;
  const inRaw = o["inputs"];
  if (typeof inRaw !== "object") return null;
  if (inRaw === null) return null;
  const mode = o["mode"] === "earn" ? "earn" : "need";
  return { mode, inputs: cleanInputs(inRaw as Record<string, unknown>) };
}

export function shareHash(s: Snapshot): string {
  return "#s=" + encodeURIComponent(JSON.stringify(s));
}

export function parseShareHash(hash: string): Snapshot | null {
  if (hash.length > MAX_HASH_CHARS) return null;
  if (!hash.startsWith("#s=")) return null;
  try {
    return snapshotFrom(JSON.parse(decodeURIComponent(hash.slice(3))), false);
  } catch {
    return null;
  }
}

export function parseBackup(text: string): Snapshot | null {
  if (text.length > MAX_BACKUP_CHARS) return null;
  try {
    return snapshotFrom(JSON.parse(text), true);
  } catch {
    return null;
  }
}

export function parseStored(text: string): Snapshot | null {
  if (text.length > MAX_BACKUP_CHARS) return null;
  try {
    return snapshotFrom(JSON.parse(text), false);
  } catch {
    return null;
  }
}
