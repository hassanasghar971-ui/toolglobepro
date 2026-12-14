export const SETTINGS_KEY = "tgp-vat-gst-settings";
export const MAX_AMOUNT = 1000000000000;
export const MAX_RATE = 100;
export const MAX_LINES = 100;
export const MAX_NAME = 80;
export const MAX_FIELD = 24;

export const TAB_IDS: string[] = ["single", "discount", "bill"];
export const DIR_IDS: string[] = ["add", "remove"];
export const KIND_IDS: string[] = ["percent", "amount"];
export const GROUP_IDS: string[] = ["intl", "indian", "none"];
export const RATE_CHOICES: string[] = ["0", "5", "7", "10", "12", "15", "18", "20", "25"];
export const DECIMAL_CHOICES: number[] = [0, 1, 2, 3];
export const SYMBOL_CHOICES: string[] = ["", "$", "\u00a3", "\u20ac", "\u20b9", "Rs", "AED", "SAR"];

export interface Line {
  name: string;
  amount: string;
  qty: string;
  rate: string;
}

export interface Settings {
  tab: string;
  dir: string;
  rate: string;
  symbol: string;
  decimals: number;
  grouping: string;
  split: boolean;
  amount: string;
  price: string;
  discKind: string;
  discValue: string;
  include: boolean;
  lines: Line[];
}

export interface TaxResult {
  net: number;
  tax: number;
  gross: number;
}

export interface DiscountResult {
  price: number;
  saving: number;
  percentOff: number;
  discounted: number;
  tax: number;
  total: number;
}

export interface LineResult {
  state: string;
  name: string;
  qty: number;
  unit: number;
  rate: number;
  net: number;
  tax: number;
  gross: number;
}

export interface RateGroup {
  rate: number;
  net: number;
  tax: number;
  gross: number;
}

export interface BillResult {
  lines: LineResult[];
  groups: RateGroup[];
  net: number;
  tax: number;
  gross: number;
  used: number;
  bad: number;
  skipped: number;
}

export function emptyLine(): Line {
  return { name: "", amount: "", qty: "1", rate: "" };
}

export function defaultLines(): Line[] {
  return [emptyLine(), emptyLine(), emptyLine()];
}

export function exampleLines(): Line[] {
  return [
    { name: "Notebook", amount: "120", qty: "3", rate: "18" },
    { name: "Pen set", amount: "45.50", qty: "2", rate: "12" },
    { name: "Delivery", amount: "60", qty: "1", rate: "" },
  ];
}

export function defaultSettings(): Settings {
  return {
    tab: "single",
    dir: "add",
    rate: "18",
    symbol: "",
    decimals: 2,
    grouping: "intl",
    split: false,
    amount: "",
    price: "",
    discKind: "percent",
    discValue: "",
    include: false,
    lines: defaultLines(),
  };
}

export function roundTo(n: number, decimals: number): number {
  const f = Math.pow(10, decimals);
  const nudge = n >= 0 ? 1e-9 : -1e-9;
  return Math.round(n * f + nudge) / f;
}

export function parseAmount(text: string): number {
  const cleaned = text.replace(/[,\s]/g, "");
  if (cleaned === "") return NaN;
  if (cleaned === ".") return NaN;
  if (!/^\d*\.?\d*$/.test(cleaned)) return NaN;
  const n = Number(cleaned);
  if (!Number.isFinite(n)) return NaN;
  if (n > MAX_AMOUNT) return NaN;
  return n;
}

export function parseRate(text: string): number {
  const n = parseAmount(text.replace(/%/g, ""));
  if (Number.isNaN(n)) return NaN;
  if (n > MAX_RATE) return NaN;
  return n;
}

export function firstNumber(text: string): string {
  const m = text.match(/\d[\d,]*(\.\d+)?/);
  if (m === null) return "";
  return (m[0] ?? "").replace(/,/g, "");
}

export function trimNumber(n: number): string {
  return String(Math.round(n * 100) / 100);
}

export function formatNumber(n: number, decimals: number, grouping: string): string {
  const safe = Number.isFinite(n) ? n : 0;
  if (grouping === "none") return safe.toFixed(decimals);
  const locale = grouping === "indian" ? "en-IN" : "en-US";
  try {
    return safe.toLocaleString(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  } catch {
    return safe.toFixed(decimals);
  }
}

export function symbolPrefix(symbol: string): string {
  if (symbol === "") return "";
  return /[A-Za-z]$/.test(symbol) ? symbol + " " : symbol;
}

export function money(n: number, symbol: string, decimals: number, grouping: string): string {
  return symbolPrefix(symbol) + formatNumber(n, decimals, grouping);
}

export function addTax(net: number, rate: number, decimals: number): TaxResult {
  const n = roundTo(net, decimals);
  const tax = roundTo((n * rate) / 100, decimals);
  return { net: n, tax, gross: roundTo(n + tax, decimals) };
}

export function removeTax(gross: number, rate: number, decimals: number): TaxResult {
  const g = roundTo(gross, decimals);
  const net = roundTo((g * 100) / (100 + rate), decimals);
  return { net, tax: roundTo(g - net, decimals), gross: g };
}

export function discountCalc(price: number, kind: string, value: number, rate: number, decimals: number): DiscountResult {
  const p = roundTo(price, decimals);
  const raw = kind === "amount" ? value : (p * value) / 100;
  const saving = roundTo(Math.min(raw, p), decimals);
  const discounted = roundTo(p - saving, decimals);
  const tax = roundTo((discounted * rate) / 100, decimals);
  const percentOff = p > 0 ? (saving / p) * 100 : 0;
  return { price: p, saving, percentOff, discounted, tax, total: roundTo(discounted + tax, decimals) };
}

export function billCalc(lines: Line[], defaultRate: number, includes: boolean, decimals: number): BillResult {
  const results: LineResult[] = [];
  const map = new Map<number, RateGroup>();
  let net = 0;
  let tax = 0;
  let gross = 0;
  let used = 0;
  let bad = 0;
  let skipped = 0;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i] ?? emptyLine();
    const blank: LineResult = { state: "skipped", name: line.name.trim(), qty: 0, unit: 0, rate: 0, net: 0, tax: 0, gross: 0 };
    const amountText = line.amount.trim();
    if (amountText === "") {
      skipped += 1;
      results.push(blank);
      continue;
    }
    const unit = parseAmount(amountText);
    const qtyText = line.qty.trim();
    const qty = qtyText === "" ? 1 : parseAmount(qtyText);
    const rateText = line.rate.trim();
    const rate = rateText === "" ? defaultRate : parseRate(rateText);
    let invalid = false;
    if (Number.isNaN(unit)) invalid = true;
    if (Number.isNaN(qty)) invalid = true;
    if (Number.isNaN(rate)) invalid = true;
    if (!invalid && qty <= 0) invalid = true;
    if (!invalid && unit * qty > MAX_AMOUNT) invalid = true;
    if (invalid) {
      bad += 1;
      results.push({ ...blank, state: "bad" });
      continue;
    }
    const total = roundTo(unit * qty, decimals);
    let lineNet = total;
    let lineTax = 0;
    let lineGross = total;
    if (includes) {
      lineNet = roundTo((total * 100) / (100 + rate), decimals);
      lineTax = roundTo(total - lineNet, decimals);
    } else {
      lineTax = roundTo((total * rate) / 100, decimals);
      lineGross = roundTo(total + lineTax, decimals);
    }
    results.push({ state: "ok", name: line.name.trim(), qty, unit, rate, net: lineNet, tax: lineTax, gross: lineGross });
    used += 1;
    net = roundTo(net + lineNet, decimals);
    tax = roundTo(tax + lineTax, decimals);
    gross = roundTo(gross + lineGross, decimals);
    const group = map.get(rate) ?? { rate, net: 0, tax: 0, gross: 0 };
    group.net = roundTo(group.net + lineNet, decimals);
    group.tax = roundTo(group.tax + lineTax, decimals);
    group.gross = roundTo(group.gross + lineGross, decimals);
    map.set(rate, group);
  }
  const groups = Array.from(map.values()).sort((a, b) => a.rate - b.rate);
  return { lines: results, groups, net, tax, gross, used, bad, skipped };
}

export function csvCell(value: string): string {
  let v = value;
  if (/^[=+\-@]/.test(v)) v = "'" + v;
  if (/[",\n\r]/.test(v)) v = '"' + v.replace(/"/g, '""') + '"';
  return v;
}

export function billToCsv(bill: BillResult, labels: { [key: string]: string }, decimals: number): string {
  const head = [
    labels["name"] ?? "",
    labels["qty"] ?? "",
    labels["unit"] ?? "",
    labels["rate"] ?? "",
    labels["net"] ?? "",
    labels["tax"] ?? "",
    labels["gross"] ?? "",
  ];
  const rows: string[] = [head.map((h) => csvCell(h)).join(",")];
  bill.lines.forEach((l) => {
    if (l.state !== "ok") return;
    rows.push(
      [
        csvCell(l.name),
        String(l.qty),
        String(l.unit),
        String(l.rate),
        l.net.toFixed(decimals),
        l.tax.toFixed(decimals),
        l.gross.toFixed(decimals),
      ].join(","),
    );
  });
  rows.push(
    [
      csvCell(labels["total"] ?? ""),
      "",
      "",
      "",
      bill.net.toFixed(decimals),
      bill.tax.toFixed(decimals),
      bill.gross.toFixed(decimals),
    ].join(","),
  );
  return rows.join("\n");
}

function str(value: unknown, max: number, fallback: string): string {
  return typeof value === "string" ? value.slice(0, max) : fallback;
}

function flag(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function choice(value: unknown, list: string[], fallback: string): string {
  return typeof value === "string" && list.includes(value) ? value : fallback;
}

function pickLine(raw: unknown): Line {
  if (typeof raw !== "object") return emptyLine();
  if (raw === null) return emptyLine();
  const r = raw as { [key: string]: unknown };
  return {
    name: str(r["name"], MAX_NAME, ""),
    amount: str(r["amount"], MAX_FIELD, ""),
    qty: str(r["qty"], MAX_FIELD, "1"),
    rate: str(r["rate"], MAX_FIELD, ""),
  };
}

export function pickSettings(raw: unknown): Settings {
  const base = defaultSettings();
  if (typeof raw !== "object") return base;
  if (raw === null) return base;
  const r = raw as { [key: string]: unknown };
  const decimalsRaw = r["decimals"];
  const decimals =
    typeof decimalsRaw === "number" && DECIMAL_CHOICES.includes(decimalsRaw) ? decimalsRaw : base.decimals;
  const rawLines = r["lines"];
  let lines = base.lines;
  if (Array.isArray(rawLines)) {
    lines = rawLines.slice(0, MAX_LINES).map((item) => pickLine(item));
    if (lines.length === 0) lines = base.lines;
  }
  return {
    tab: choice(r["tab"], TAB_IDS, base.tab),
    dir: choice(r["dir"], DIR_IDS, base.dir),
    rate: str(r["rate"], MAX_FIELD, base.rate),
    symbol: str(r["symbol"], 6, base.symbol),
    decimals,
    grouping: choice(r["grouping"], GROUP_IDS, base.grouping),
    split: flag(r["split"], base.split),
    amount: str(r["amount"], MAX_FIELD, base.amount),
    price: str(r["price"], MAX_FIELD, base.price),
    discKind: choice(r["discKind"], KIND_IDS, base.discKind),
    discValue: str(r["discValue"], MAX_FIELD, base.discValue),
    include: flag(r["include"], base.include),
    lines,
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

export function saveSettings(settings: Settings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    return;
  }
}
