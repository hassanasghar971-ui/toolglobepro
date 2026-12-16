/* Electricity bill calculator engine. Pure functions, no DOM, no network. */

export const BACKUP_APP = "toolglobe-electricity-bill";
export const MAX_APPLIANCES = 30;
export const MAX_TIERS = 8;
export const MAX_NAME = 60;
export const MAX_FIELD = 14;
export const MAX_CURRENCY = 6;
export const MAX_UNITS = 1000000;
export const MAX_BACKUP_CHARS = 300000;
export const MAX_HASH_CHARS = 20000;
export const MAX_LINK_CHARS = 8000;
export const UNDO_LIMIT = 10;
export const MODES = ["flat", "incremental", "whole"];
export const HOWS = ["units", "readings"];
export const TABS = ["bill", "appliances"];

let idCounter = 100;
export function newId(): number {
  idCounter += 1;
  return idCounter;
}

export interface Appliance {
  id: number;
  name: string;
  watts: string;
  qty: string;
  hours: string;
  days: string;
}

export interface Tier {
  id: number;
  upTo: string;
  rate: string;
}

export interface Pricing {
  mode: string;
  flatRate: string;
  tiers: Tier[];
  perUnitAdd: string;
  fixedCharge: string;
  taxPct: string;
  flatFees: string;
  currency: string;
}

export interface Snapshot {
  tab: string;
  how: string;
  units: string;
  prev: string;
  curr: string;
  pricing: Pricing;
  appliances: Appliance[];
}

export interface PlainPricing {
  mode: string;
  flatRate: string;
  tiers: string[][];
  perUnitAdd: string;
  fixedCharge: string;
  taxPct: string;
  flatFees: string;
  currency: string;
}

export interface PlainSnapshot {
  tab: string;
  how: string;
  units: string;
  prev: string;
  curr: string;
  pricing: PlainPricing;
  appliances: string[][];
}

export interface BillLine {
  from: number;
  to: number;
  units: number;
  rate: number;
  amount: number;
}

export interface BillResult {
  ok: boolean;
  problems: string[];
  units: number;
  lines: BillLine[];
  energy: number;
  addRate: number;
  adjust: number;
  fixed: number;
  subtotal: number;
  taxPct: number;
  tax: number;
  fees: number;
  total: number;
  perUnit: number;
}

export interface ApplianceRowResult {
  id: number;
  state: string;
  problem: string;
  kwh: number;
}

export interface ApplianceSummary {
  rows: ApplianceRowResult[];
  totalKwh: number;
  counted: number;
  bad: number;
}

export interface AllResult {
  bill: BillResult;
  appl: ApplianceSummary;
  applBill: BillResult;
}

export interface ParsedSnapshot {
  ok: boolean;
  problem: string;
  snap: Snapshot;
}

/* ---------- small helpers ---------- */

export function isBlank(text: string): boolean {
  return text.trim().length === 0;
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function round4(n: number): number {
  return Math.round((n + Number.EPSILON) * 10000) / 10000;
}

/* Returns NaN for blank, negative or invalid text. Accepts 1,500 and 1,50,000 and 1,5 */
export function parseNum(text: string): number {
  let s = text.replace(/\s/g, "");
  if (s.length === 0) return Number.NaN;
  if (s.indexOf(",") >= 0) {
    if (s.indexOf(".") >= 0) {
      s = s.split(",").join("");
    } else if (/^\d{1,3}(,\d{3})+$/.test(s)) {
      s = s.split(",").join("");
    } else if (/^\d{1,2}(,\d{2})+,\d{3}$/.test(s)) {
      s = s.split(",").join("");
    } else {
      s = s.split(",").join(".");
    }
  }
  if (!/^\d*\.?\d*$/.test(s)) return Number.NaN;
  const n = Number(s);
  return Number.isFinite(n) ? n : Number.NaN;
}

/* Blank means 0 (an optional box). Invalid means NaN. */
function optNum(text: string): number {
  return isBlank(text) ? 0 : parseNum(text);
}

export function fmtMoney(n: number, cur: string): string {
  const s = n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return cur.length > 0 ? cur + " " + s : s;
}

export function fmtUnits(n: number): string {
  return n.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

export function fmtRate(n: number): string {
  return n.toLocaleString("en-US", { maximumFractionDigits: 4 });
}

export function fmtPct(n: number): string {
  return n.toLocaleString("en-US", { maximumFractionDigits: 1 });
}

/* ---------- builders ---------- */

export function newAppliance(name: string, watts: string, hours: string): Appliance {
  return { id: newId(), name, watts, qty: "1", hours, days: "30" };
}

export function newTier(upTo: string, rate: string): Tier {
  return { id: newId(), upTo, rate };
}

export function defaultSnapshot(): Snapshot {
  return {
    tab: "bill",
    how: "units",
    units: "",
    prev: "",
    curr: "",
    pricing: {
      mode: "flat",
      flatRate: "",
      tiers: [newTier("", ""), newTier("", "")],
      perUnitAdd: "",
      fixedCharge: "",
      taxPct: "",
      flatFees: "",
      currency: "",
    },
    appliances: [newAppliance("", "", "")],
  };
}

const EXAMPLE_ROWS = [
  ["75", "3", "10"],
  ["10", "6", "6"],
  ["150", "1", "10"],
  ["1400", "1", "6"],
  ["80", "1", "4"],
];

export function exampleSnapshot(tab: string, names: string[]): Snapshot {
  const list: Appliance[] = EXAMPLE_ROWS.map((r, i) => ({
    id: newId(),
    name: names[i] ?? "",
    watts: r[0] ?? "",
    qty: r[1] ?? "1",
    hours: r[2] ?? "",
    days: "30",
  }));
  return {
    tab,
    how: "units",
    units: "350",
    prev: "1200",
    curr: "1550",
    pricing: {
      mode: "incremental",
      flatRate: "12",
      tiers: [newTier("100", "10"), newTier("200", "15"), newTier("", "20")],
      perUnitAdd: "1",
      fixedCharge: "100",
      taxPct: "10",
      flatFees: "35",
      currency: "Rs",
    },
    appliances: list,
  };
}

/* ---------- bill maths ---------- */

function emptyBill(problems: string[]): BillResult {
  return {
    ok: false,
    problems,
    units: 0,
    lines: [],
    energy: 0,
    addRate: 0,
    adjust: 0,
    fixed: 0,
    subtotal: 0,
    taxPct: 0,
    tax: 0,
    fees: 0,
    total: 0,
    perUnit: 0,
  };
}

function parseTiers(list: Tier[]): { problem: string; limits: number[]; rates: number[] } {
  const limits: number[] = [];
  const rates: number[] = [];
  if (list.length === 0) return { problem: "tierNone", limits, rates };
  let prev = 0;
  for (let i = 0; i < list.length; i += 1) {
    const t = list[i];
    if (!t) continue;
    const isLast = i === list.length - 1;
    if (isBlank(t.rate)) return { problem: "blankRate", limits, rates };
    const r = parseNum(t.rate);
    if (Number.isNaN(r)) return { problem: "tierRate", limits, rates };
    let lim = -1;
    if (isBlank(t.upTo)) {
      if (!isLast) return { problem: "tierBlankMiddle", limits, rates };
    } else {
      lim = parseNum(t.upTo);
      if (Number.isNaN(lim)) return { problem: "tierLimit", limits, rates };
      if (lim <= prev) return { problem: "tierOrder", limits, rates };
      prev = lim;
    }
    limits.push(lim);
    rates.push(r);
  }
  return { problem: "", limits, rates };
}

export function computeBill(units: number, unitsProblem: string, p: Pricing): BillResult {
  const problems: string[] = [];
  const add = optNum(p.perUnitAdd);
  const fixed = optNum(p.fixedCharge);
  const taxPct = optNum(p.taxPct);
  const fees = optNum(p.flatFees);

  if (unitsProblem.length > 0) {
    problems.push(unitsProblem);
  } else if (units > MAX_UNITS) {
    problems.push("unitsHuge");
  }

  let flat = 0;
  let limits: number[] = [];
  let rates: number[] = [];
  if (p.mode === "flat") {
    if (isBlank(p.flatRate)) {
      problems.push("blankRate");
    } else {
      flat = parseNum(p.flatRate);
      if (Number.isNaN(flat)) problems.push("flatRate");
    }
  } else {
    const t = parseTiers(p.tiers);
    if (t.problem.length > 0) problems.push(t.problem);
    limits = t.limits;
    rates = t.rates;
  }

  if (Number.isNaN(add)) problems.push("add");
  if (Number.isNaN(fixed)) problems.push("fixed");
  if (Number.isNaN(taxPct)) {
    problems.push("tax");
  } else if (taxPct > 100) {
    problems.push("taxBig");
  }
  if (Number.isNaN(fees)) problems.push("fees");

  const lastLimit = limits.length > 0 ? (limits[limits.length - 1] ?? -1) : -1;
  if (problems.length === 0 && p.mode !== "flat" && lastLimit >= 0 && units > lastLimit) {
    problems.push("tierShort");
  }
  if (problems.length > 0) return emptyBill(problems);

  const lines: BillLine[] = [];
  if (p.mode === "flat") {
    lines.push({ from: 0, to: -1, units, rate: flat, amount: units * flat });
  } else if (p.mode === "whole") {
    let idx = limits.length - 1;
    for (let i = 0; i < limits.length; i += 1) {
      const lim = limits[i] ?? -1;
      const fits = lim < 0 ? true : units <= lim;
      if (fits) {
        idx = i;
        break;
      }
    }
    const lo = idx > 0 ? (limits[idx - 1] ?? 0) : 0;
    const rate = rates[idx] ?? 0;
    lines.push({ from: lo, to: limits[idx] ?? -1, units, rate, amount: units * rate });
  } else {
    let prev = 0;
    for (let i = 0; i < limits.length; i += 1) {
      const lim = limits[i] ?? -1;
      const rate = rates[i] ?? 0;
      const top = lim < 0 ? units : Math.min(units, lim);
      const inTier = Math.max(0, top - prev);
      if (inTier > 0) {
        lines.push({ from: prev, to: lim, units: inTier, rate, amount: inTier * rate });
      }
      if (lim < 0) break;
      prev = lim;
    }
  }

  let sum = 0;
  for (const l of lines) sum += l.amount;
  const energy = round2(sum);
  const adjust = round2(units * add);
  const fixedR = round2(fixed);
  const feesR = round2(fees);
  const subtotal = round2(energy + adjust + fixedR);
  const tax = round2((subtotal * taxPct) / 100);
  const total = round2(subtotal + tax + feesR);
  const perUnit = units > 0 ? round2(total / units) : 0;

  return {
    ok: true,
    problems: [],
    units,
    lines,
    energy,
    addRate: add,
    adjust,
    fixed: fixedR,
    subtotal,
    taxPct,
    tax,
    fees: feesR,
    total,
    perUnit,
  };
}

export function billUnits(s: Snapshot): { value: number; problem: string } {
  if (s.how === "readings") {
    if (isBlank(s.prev)) return { value: 0, problem: "blankReadings" };
    if (isBlank(s.curr)) return { value: 0, problem: "blankReadings" };
    const a = parseNum(s.prev);
    const b = parseNum(s.curr);
    if (Number.isNaN(a)) return { value: 0, problem: "readings" };
    if (Number.isNaN(b)) return { value: 0, problem: "readings" };
    if (b < a) return { value: 0, problem: "readingsOrder" };
    return { value: round4(b - a), problem: "" };
  }
  if (isBlank(s.units)) return { value: 0, problem: "unitsBlank" };
  const u = parseNum(s.units);
  if (Number.isNaN(u)) return { value: 0, problem: "units" };
  return { value: u, problem: "" };
}

/* ---------- appliances ---------- */

function applianceRow(a: Appliance): ApplianceRowResult {
  const blank = isBlank(a.name) && isBlank(a.watts) && isBlank(a.hours);
  if (blank) return { id: a.id, state: "blank", problem: "", kwh: 0 };
  const w = parseNum(a.watts);
  const q = parseNum(a.qty);
  const h = parseNum(a.hours);
  const d = parseNum(a.days);
  if (Number.isNaN(w)) return { id: a.id, state: "bad", problem: "watts", kwh: 0 };
  if (w > 100000) return { id: a.id, state: "bad", problem: "watts", kwh: 0 };
  if (Number.isNaN(q)) return { id: a.id, state: "bad", problem: "qty", kwh: 0 };
  if (q <= 0) return { id: a.id, state: "bad", problem: "qty", kwh: 0 };
  if (q > 1000) return { id: a.id, state: "bad", problem: "qty", kwh: 0 };
  if (Number.isNaN(h)) return { id: a.id, state: "bad", problem: "hours", kwh: 0 };
  if (h > 24) return { id: a.id, state: "bad", problem: "hours", kwh: 0 };
  if (Number.isNaN(d)) return { id: a.id, state: "bad", problem: "days", kwh: 0 };
  if (d > 31) return { id: a.id, state: "bad", problem: "days", kwh: 0 };
  return { id: a.id, state: "ok", problem: "", kwh: round4((w * q * h * d) / 1000) };
}

export function summariseAppliances(list: Appliance[]): ApplianceSummary {
  const rows: ApplianceRowResult[] = [];
  let total = 0;
  let counted = 0;
  let bad = 0;
  for (const a of list) {
    const r = applianceRow(a);
    rows.push(r);
    if (r.state === "ok") {
      total += r.kwh;
      counted += 1;
    } else if (r.state === "bad") {
      bad += 1;
    }
  }
  return { rows, totalKwh: round4(total), counted, bad };
}

export function computeAll(s: Snapshot): AllResult {
  const bu = billUnits(s);
  const bill = computeBill(bu.value, bu.problem, s.pricing);
  const appl = summariseAppliances(s.appliances);
  const applBill =
    appl.counted > 0
      ? computeBill(appl.totalKwh, "", s.pricing)
      : computeBill(0, "blankAppliances", s.pricing);
  return { bill, appl, applBill };
}

/* ---------- CSV ---------- */

export function csvCell(v: string): string {
  let s = v;
  if (s.length > 0 && "=+-@".indexOf(s.charAt(0)) >= 0) s = "'" + s;
  return '"' + s.split('"').join('""') + '"';
}

export function appliancesCsv(
  list: Appliance[],
  sum: ApplianceSummary,
  headers: string[],
  totalLabel: string,
): string {
  const lines: string[] = [headers.map((h) => csvCell(h)).join(",")];
  list.forEach((a, i) => {
    const r = sum.rows[i];
    if (!r) return;
    if (r.state !== "ok") return;
    const share = sum.totalKwh > 0 ? (r.kwh / sum.totalKwh) * 100 : 0;
    const cells = [a.name, a.watts, a.qty, a.hours, a.days, String(r.kwh), fmtPct(share) + "%"];
    lines.push(cells.map((c) => csvCell(c)).join(","));
  });
  const totalCells = [totalLabel, "", "", "", "", String(sum.totalKwh), "100%"];
  lines.push(totalCells.map((c) => csvCell(c)).join(","));
  return lines.join("\r\n");
}

/* ---------- backup, storage, share link ---------- */

function str(v: unknown, max: number): string {
  if (typeof v === "string") return v.replace(/[\r\n\t]+/g, " ").slice(0, max);
  if (typeof v === "number") return String(v).slice(0, max);
  return "";
}

function obj(v: unknown): Record<string, unknown> {
  if (typeof v === "object" && v !== null && !Array.isArray(v)) {
    return v as Record<string, unknown>;
  }
  return {};
}

function arr(v: unknown): unknown[] {
  return Array.isArray(v) ? (v as unknown[]) : [];
}

export function toPlain(s: Snapshot): PlainSnapshot {
  return {
    tab: s.tab,
    how: s.how,
    units: s.units,
    prev: s.prev,
    curr: s.curr,
    pricing: {
      mode: s.pricing.mode,
      flatRate: s.pricing.flatRate,
      tiers: s.pricing.tiers.map((t) => [t.upTo, t.rate]),
      perUnitAdd: s.pricing.perUnitAdd,
      fixedCharge: s.pricing.fixedCharge,
      taxPct: s.pricing.taxPct,
      flatFees: s.pricing.flatFees,
      currency: s.pricing.currency,
    },
    appliances: s.appliances.map((a) => [a.name, a.watts, a.qty, a.hours, a.days]),
  };
}

export function cleanSnapshot(raw: unknown): Snapshot {
  const base = defaultSnapshot();
  const o = obj(raw);
  const pr = obj(o.pricing);
  const tabIn = str(o.tab, 12);
  const howIn = str(o.how, 12);
  const modeIn = str(pr.mode, 12);
  const tiers: Tier[] = [];
  for (const t of arr(pr.tiers).slice(0, MAX_TIERS)) {
    const a = arr(t);
    tiers.push({ id: newId(), upTo: str(a[0], MAX_FIELD), rate: str(a[1], MAX_FIELD) });
  }
  const list: Appliance[] = [];
  for (const x of arr(o.appliances).slice(0, MAX_APPLIANCES)) {
    const a = arr(x);
    list.push({
      id: newId(),
      name: str(a[0], MAX_NAME),
      watts: str(a[1], MAX_FIELD),
      qty: str(a[2], MAX_FIELD),
      hours: str(a[3], MAX_FIELD),
      days: str(a[4], MAX_FIELD),
    });
  }
  return {
    tab: TABS.indexOf(tabIn) >= 0 ? tabIn : base.tab,
    how: HOWS.indexOf(howIn) >= 0 ? howIn : base.how,
    units: str(o.units, MAX_FIELD),
    prev: str(o.prev, MAX_FIELD),
    curr: str(o.curr, MAX_FIELD),
    pricing: {
      mode: MODES.indexOf(modeIn) >= 0 ? modeIn : base.pricing.mode,
      flatRate: str(pr.flatRate, MAX_FIELD),
      tiers,
      perUnitAdd: str(pr.perUnitAdd, MAX_FIELD),
      fixedCharge: str(pr.fixedCharge, MAX_FIELD),
      taxPct: str(pr.taxPct, MAX_FIELD),
      flatFees: str(pr.flatFees, MAX_FIELD),
      currency: str(pr.currency, MAX_CURRENCY),
    },
    appliances: list,
  };
}

function failed(problem: string): ParsedSnapshot {
  return { ok: false, problem, snap: defaultSnapshot() };
}

export function parseStored(text: string): ParsedSnapshot {
  if (text.length > MAX_BACKUP_CHARS) return failed("tooBig");
  try {
    const raw = JSON.parse(text) as unknown;
    return { ok: true, problem: "", snap: cleanSnapshot(raw) };
  } catch {
    return failed("notJson");
  }
}

export function makeBackup(s: Snapshot): string {
  return JSON.stringify({ app: BACKUP_APP, version: 1, data: toPlain(s) }, null, 2);
}

export function parseBackup(text: string): ParsedSnapshot {
  if (text.length > MAX_BACKUP_CHARS) return failed("tooBig");
  try {
    const raw = JSON.parse(text) as unknown;
    const o = obj(raw);
    if (o.app !== BACKUP_APP) return failed("wrongFile");
    return { ok: true, problem: "", snap: cleanSnapshot(o.data) };
  } catch {
    return failed("notJson");
  }
}

export function shareHash(s: Snapshot): string {
  return "#s=" + encodeURIComponent(JSON.stringify(toPlain(s)));
}

export function parseShareHash(hash: string): ParsedSnapshot {
  if (hash.indexOf("#s=") !== 0) return failed("none");
  if (hash.length > MAX_HASH_CHARS) return failed("tooBig");
  try {
    return parseStored(decodeURIComponent(hash.slice(3)));
  } catch {
    return failed("notJson");
  }
}
