export const SETTINGS_KEY = "tgp-tip-calc-settings";
export const MAX_AMOUNT = 1000000000;
export const MAX_TIP = 100;
export const MAX_PEOPLE = 100;
export const MAX_ROWS = 30;
export const MAX_NAME = 40;
export const MAX_FIELD = 24;

export const TAB_IDS: string[] = ["split", "uneven", "table"];
export const BASE_IDS: string[] = ["pre", "post"];
export const ROUND_IDS: string[] = ["none", "personUp", "personNearest", "totalUp", "totalNearest"];
export const GROUP_IDS: string[] = ["intl", "indian", "none"];
export const TIP_CHOICES: string[] = ["0", "5", "10", "12", "15", "18", "20", "25"];
export const DECIMAL_CHOICES: number[] = [0, 1, 2, 3];
export const SYMBOL_CHOICES: string[] = ["", "$", "\u00a3", "\u20ac", "\u20b9", "Rs", "AED", "SAR"];
export const TABLE_RATES: number[] = [0, 5, 10, 12, 15, 18, 20, 25];

export interface Person {
  name: string;
  amount: string;
}

export interface Settings {
  tab: string;
  bill: string;
  tax: string;
  tip: string;
  people: string;
  base: string;
  round: string;
  symbol: string;
  decimals: number;
  grouping: string;
  persons: Person[];
}

export interface Inputs {
  ok: boolean;
  empty: boolean;
  problems: string[];
  bill: number;
  tax: number;
  rate: number;
  people: number;
}

export interface Core {
  preTax: number;
  tipBase: number;
  planned: number;
  tip: number;
  total: number;
  perPerson: number;
  tipPerPerson: number;
  effective: number;
  extra: number;
}

export interface SplitResult {
  ok: boolean;
  empty: boolean;
  problems: string[];
  bill: number;
  tax: number;
  rate: number;
  people: number;
  core: Core;
}

export interface ShareRow {
  name: string;
  state: string;
  amount: number;
  tax: number;
  tip: number;
  total: number;
}

export interface UnevenResult {
  ok: boolean;
  empty: boolean;
  problems: string[];
  rows: ShareRow[];
  items: number;
  tax: number;
  tip: number;
  total: number;
  badCount: number;
}

export interface TableRow {
  rate: number;
  tip: number;
  total: number;
  perPerson: number;
  current: boolean;
}

export function emptyPerson(): Person {
  return { name: "", amount: "" };
}

export function defaultPersons(): Person[] {
  return [emptyPerson(), emptyPerson(), emptyPerson()];
}

export function examplePersons(): Person[] {
  return [
    { name: "Ayesha", amount: "24.50" },
    { name: "Bilal", amount: "18.00" },
    { name: "Sara", amount: "32.75" },
    { name: "Omar", amount: "12.25" },
  ];
}

export function defaultSettings(): Settings {
  return {
    tab: "split",
    bill: "",
    tax: "",
    tip: "15",
    people: "1",
    base: "pre",
    round: "none",
    symbol: "",
    decimals: 2,
    grouping: "intl",
    persons: defaultPersons(),
  };
}

export function roundTo(value: number, decimals: number): number {
  const f = Math.pow(10, decimals);
  return Math.round(value * f + 1e-6) / f;
}

export function isBlank(text: string): boolean {
  return text.trim() === "";
}

export function parseAmount(text: string): number {
  const t = text.replace(/[,\s]/g, "");
  if (t === "") return Number.NaN;
  const shapeOk = /^\d+\.?\d*$/.test(t) ? true : /^\.\d+$/.test(t);
  if (!shapeOk) return Number.NaN;
  const n = Number(t);
  if (!Number.isFinite(n)) return Number.NaN;
  if (n > MAX_AMOUNT) return Number.NaN;
  return n;
}

export function parseRate(text: string): number {
  const n = parseAmount(text.replace(/%/g, "").trim());
  if (Number.isNaN(n)) return Number.NaN;
  if (n > MAX_TIP) return Number.NaN;
  return n;
}

export function parseCount(text: string): number {
  const t = text.trim();
  if (!/^\d{1,3}$/.test(t)) return Number.NaN;
  const n = Number(t);
  if (n < 1) return Number.NaN;
  if (n > MAX_PEOPLE) return Number.NaN;
  return n;
}

export function firstNumber(text: string): string {
  const m = text.match(/\d[\d,]*(?:\.\d+)?/);
  if (!m) return "";
  const found = m[0] ?? "";
  return found.replace(/,/g, "");
}

export function trimNumber(n: number): string {
  return String(Math.round(n * 100) / 100);
}

export function formatNumber(value: number, decimals: number, grouping: string): string {
  const fixed = value.toFixed(decimals);
  if (grouping === "none") return fixed;
  try {
    return value.toLocaleString(grouping === "indian" ? "en-IN" : "en-US", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  } catch {
    return fixed;
  }
}

export function symbolPrefix(symbol: string): string {
  if (symbol === "") return "";
  return /[A-Za-z]$/.test(symbol) ? symbol + " " : symbol;
}

export function money(value: number, symbol: string, decimals: number, grouping: string): string {
  const num = formatNumber(Math.abs(value), decimals, grouping);
  const sign = value < 0 ? "-" : "";
  return sign + symbolPrefix(symbol) + num;
}

export function readInputs(s: Settings): Inputs {
  const problems: string[] = [];
  const billBlank = isBlank(s.bill);
  const bill = billBlank ? 0 : parseAmount(s.bill);
  if (Number.isNaN(bill)) problems.push("bill");
  const tax = isBlank(s.tax) ? 0 : parseAmount(s.tax);
  if (Number.isNaN(tax)) problems.push("tax");
  const rate = isBlank(s.tip) ? 0 : parseRate(s.tip);
  if (Number.isNaN(rate)) problems.push("tip");
  const people = isBlank(s.people) ? 1 : parseCount(s.people);
  if (Number.isNaN(people)) problems.push("people");
  return {
    ok: problems.length === 0 && !billBlank,
    empty: billBlank,
    problems,
    bill: Number.isNaN(bill) ? 0 : bill,
    tax: Number.isNaN(tax) ? 0 : tax,
    rate: Number.isNaN(rate) ? 0 : rate,
    people: Number.isNaN(people) ? 1 : people,
  };
}

export function emptyCore(): Core {
  return {
    preTax: 0,
    tipBase: 0,
    planned: 0,
    tip: 0,
    total: 0,
    perPerson: 0,
    tipPerPerson: 0,
    effective: 0,
    extra: 0,
  };
}

export function calcAt(
  bill: number,
  tax: number,
  rate: number,
  people: number,
  base: string,
  round: string,
  d: number,
): Core {
  const preTax = roundTo(bill + tax, d);
  const tipBase = base === "post" ? preTax : roundTo(bill, d);
  const planned = roundTo((tipBase * rate) / 100, d);
  let total = roundTo(preTax + planned, d);
  if (round === "personUp") {
    total = roundTo(Math.ceil(total / people - 1e-9) * people, d);
  } else if (round === "personNearest") {
    let per = Math.round(total / people);
    if (per * people < preTax) per = Math.ceil(preTax / people - 1e-9);
    total = roundTo(per * people, d);
  } else if (round === "totalUp") {
    total = roundTo(Math.ceil(total - 1e-9), d);
  } else if (round === "totalNearest") {
    let t = Math.round(total);
    if (t < preTax) t = Math.ceil(preTax - 1e-9);
    total = roundTo(t, d);
  }
  const tip = roundTo(total - preTax, d);
  return {
    preTax,
    tipBase,
    planned,
    tip,
    total,
    perPerson: roundTo(total / people, d),
    tipPerPerson: roundTo(tip / people, d),
    effective: tipBase > 0 ? (tip / tipBase) * 100 : 0,
    extra: roundTo(tip - planned, d),
  };
}

export function splitCalc(s: Settings): SplitResult {
  const inp = readInputs(s);
  const core = inp.ok
    ? calcAt(inp.bill, inp.tax, inp.rate, inp.people, s.base, s.round, s.decimals)
    : emptyCore();
  return {
    ok: inp.ok,
    empty: inp.empty,
    problems: inp.problems,
    bill: inp.bill,
    tax: inp.tax,
    rate: inp.rate,
    people: inp.people,
    core,
  };
}

export function unevenCalc(s: Settings): UnevenResult {
  const d = s.decimals;
  const problems: string[] = [];
  const tax = isBlank(s.tax) ? 0 : parseAmount(s.tax);
  if (Number.isNaN(tax)) problems.push("tax");
  const rate = isBlank(s.tip) ? 0 : parseRate(s.tip);
  if (Number.isNaN(rate)) problems.push("tip");
  const rows: ShareRow[] = [];
  let items = 0;
  let badCount = 0;
  s.persons.forEach((p) => {
    const row: ShareRow = { name: p.name.trim(), state: "skipped", amount: 0, tax: 0, tip: 0, total: 0 };
    if (isBlank(p.amount)) {
      rows.push(row);
      return;
    }
    const a = parseAmount(p.amount);
    if (Number.isNaN(a)) {
      row.state = "bad";
      badCount += 1;
      rows.push(row);
      return;
    }
    row.state = "ok";
    row.amount = roundTo(a, d);
    items += row.amount;
    rows.push(row);
  });
  items = roundTo(items, d);
  const result: UnevenResult = {
    ok: false,
    empty: items <= 0,
    problems,
    rows,
    items,
    tax: 0,
    tip: 0,
    total: 0,
    badCount,
  };
  if (problems.length > 0) return result;
  if (items <= 0) return result;
  const taxV = roundTo(tax, d);
  const tipBase = s.base === "post" ? roundTo(items + taxV, d) : items;
  const tipV = roundTo((tipBase * rate) / 100, d);
  const grand = roundTo(items + taxV + tipV, d);
  let sum = 0;
  let biggest = -1;
  rows.forEach((r, i) => {
    if (r.state !== "ok") return;
    r.total = roundTo((grand * r.amount) / items, d);
    r.tax = roundTo((taxV * r.amount) / items, d);
    sum += r.total;
    const cur = biggest >= 0 ? rows[biggest] : undefined;
    if (cur === undefined) {
      biggest = i;
    } else if (r.amount > cur.amount) {
      biggest = i;
    }
  });
  const diff = roundTo(grand - sum, d);
  if (diff !== 0 && biggest >= 0) {
    const big = rows[biggest];
    if (big) big.total = roundTo(big.total + diff, d);
  }
  rows.forEach((r) => {
    if (r.state === "ok") r.tip = roundTo(r.total - r.amount - r.tax, d);
  });
  result.ok = true;
  result.tax = taxV;
  result.tip = tipV;
  result.total = grand;
  return result;
}

export function tableRates(current: number): number[] {
  const list = TABLE_RATES.slice();
  if (!Number.isNaN(current) && !list.includes(current)) list.push(current);
  list.sort((a, b) => a - b);
  return list;
}

export function tipTable(s: Settings): TableRow[] {
  const inp = readInputs(s);
  if (!inp.ok) return [];
  return tableRates(inp.rate).map((r) => {
    const c = calcAt(inp.bill, inp.tax, r, inp.people, s.base, s.round, s.decimals);
    return { rate: r, tip: c.tip, total: c.total, perPerson: c.perPerson, current: r === inp.rate };
  });
}

export function csvCell(value: string): string {
  let t = value;
  if (t.length > 0 && "=+-@".includes(t.charAt(0))) t = "'" + t;
  if (/[",\n\r]/.test(t)) t = '"' + t.replace(/"/g, '""') + '"';
  return t;
}

export function unevenToCsv(
  res: UnevenResult,
  labels: { name: string; items: string; tax: string; tip: string; total: string; grand: string },
  d: number,
  defaultName: (n: number) => string,
): string {
  const lines: string[] = [];
  lines.push([labels.name, labels.items, labels.tax, labels.tip, labels.total].map(csvCell).join(","));
  res.rows.forEach((r, i) => {
    if (r.state !== "ok") return;
    const name = r.name === "" ? defaultName(i + 1) : r.name;
    lines.push(
      [name, r.amount.toFixed(d), r.tax.toFixed(d), r.tip.toFixed(d), r.total.toFixed(d)]
        .map(csvCell)
        .join(","),
    );
  });
  lines.push(
    [labels.grand, res.items.toFixed(d), res.tax.toFixed(d), res.tip.toFixed(d), res.total.toFixed(d)]
      .map(csvCell)
      .join(","),
  );
  return lines.join("\r\n");
}

function str(v: unknown, fallback: string, max: number): string {
  return typeof v === "string" ? v.slice(0, max) : fallback;
}

function oneOf(v: unknown, list: string[], fallback: string): string {
  return typeof v === "string" && list.includes(v) ? v : fallback;
}

export function pickSettings(raw: unknown): Settings {
  const base = defaultSettings();
  const o = (raw ?? {}) as { [key: string]: unknown };
  const dec = o.decimals;
  const rawPersons = o.persons;
  const persons: Person[] = [];
  if (Array.isArray(rawPersons)) {
    rawPersons.slice(0, MAX_ROWS).forEach((p) => {
      const item = (p ?? {}) as { [key: string]: unknown };
      persons.push({ name: str(item.name, "", MAX_NAME), amount: str(item.amount, "", MAX_FIELD) });
    });
  }
  return {
    tab: oneOf(o.tab, TAB_IDS, base.tab),
    bill: str(o.bill, "", MAX_FIELD),
    tax: str(o.tax, "", MAX_FIELD),
    tip: str(o.tip, base.tip, MAX_FIELD),
    people: str(o.people, base.people, 3),
    base: oneOf(o.base, BASE_IDS, base.base),
    round: oneOf(o.round, ROUND_IDS, base.round),
    symbol: str(o.symbol, "", 6),
    decimals: typeof dec === "number" && DECIMAL_CHOICES.includes(dec) ? dec : base.decimals,
    grouping: oneOf(o.grouping, GROUP_IDS, base.grouping),
    persons: persons.length > 0 ? persons : defaultPersons(),
  };
}

export function loadSettings(): Settings {
  try {
    const text = window.localStorage.getItem(SETTINGS_KEY);
    if (text === null) return defaultSettings();
    return pickSettings(JSON.parse(text));
  } catch {
    return defaultSettings();
  }
}

export function saveSettings(s: Settings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    return;
  }
}
