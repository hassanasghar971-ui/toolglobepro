/* Pure maths for the profit margin tool. No DOM, no network. */

export const MAX_BULK_ROWS = 2000;
export const MAX_BULK_CHARS = 200000;
export const MAX_UNITS = 1000000000;

export function isBlank(s: string): boolean {
  return s.trim() === "";
}

/* Reads a typed number. Accepts 1,234.50 and 1.234,50 and 3,20 and a leading currency sign. */
export function parseNum(text: string): number {
  let s = text.replace(/[\s_\u00a0]/g, "");
  s = s.replace(/[$\u20ac\u00a3\u00a5\u20b9]/g, "");
  if (s === "") return Number.NaN;
  if (!/^-?[0-9.,]+$/.test(s)) return Number.NaN;
  const hasComma = s.includes(",");
  const hasDot = s.includes(".");
  if (hasComma && hasDot) {
    if (s.lastIndexOf(",") > s.lastIndexOf(".")) {
      s = s.split(".").join("").replace(",", ".");
    } else {
      s = s.split(",").join("");
    }
  } else if (hasComma) {
    if (/^-?[0-9]{1,3}(,[0-9]{3})+$/.test(s)) {
      s = s.split(",").join("");
    } else {
      s = s.replace(",", ".");
    }
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : Number.NaN;
}

function optNum(text: string, fallback: number): number {
  return isBlank(text) ? fallback : parseNum(text);
}

export function fmtNum(n: number, na: string): string {
  if (!Number.isFinite(n)) return na;
  const v = Math.abs(n) < 0.005 ? 0 : n;
  return v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function fmtPct(n: number, na: string): string {
  if (!Number.isFinite(n)) return na;
  return fmtNum(n, na) + "%";
}

export function fmtMoney(n: number, symbol: string, na: string): string {
  if (!Number.isFinite(n)) return na;
  const v = Math.abs(n) < 0.005 ? 0 : n;
  return (v < 0 ? "-" : "") + symbol + fmtNum(Math.abs(v), na);
}

/* ---------- Margin and markup ---------- */

export interface MarginResult {
  code: string;
  cost: number;
  price: number;
  profit: number;
  marginPct: number;
  markupPct: number;
  units: number;
  totalRevenue: number;
  totalCost: number;
  totalProfit: number;
}

function failMargin(code: string): MarginResult {
  return {
    code,
    cost: 0,
    price: 0,
    profit: 0,
    marginPct: 0,
    markupPct: 0,
    units: 1,
    totalRevenue: 0,
    totalCost: 0,
    totalProfit: 0,
  };
}

/* Modes: cp = cost and price, pm = price from margin, pk = price from markup, cm = cost from margin. */
export function calcMargin(mode: string, a: string, b: string, unitsText: string): MarginResult {
  if (isBlank(a) || isBlank(b)) return failMargin("empty");
  const x = parseNum(a);
  const y = parseNum(b);
  if (Number.isNaN(x) || Number.isNaN(y)) return failMargin("number");
  const units = isBlank(unitsText) ? 1 : parseNum(unitsText);
  if (Number.isNaN(units) || units <= 0 || units > MAX_UNITS) return failMargin("units");
  let cost = 0;
  let price = 0;
  if (mode === "pm") {
    if (x < 0) return failMargin("negative");
    if (y >= 100) return failMargin("marginHigh");
    cost = x;
    price = cost / (1 - y / 100);
  } else if (mode === "pk") {
    if (x < 0) return failMargin("negative");
    if (y <= -100) return failMargin("markupLow");
    cost = x;
    price = cost * (1 + y / 100);
  } else if (mode === "cm") {
    if (x < 0) return failMargin("negative");
    if (y >= 100) return failMargin("marginHigh");
    price = x;
    cost = price * (1 - y / 100);
  } else {
    if (x < 0 || y < 0) return failMargin("negative");
    cost = x;
    price = y;
  }
  const profit = price - cost;
  const marginPct = price > 0 ? (profit / price) * 100 : Number.NaN;
  const markupPct = cost > 0 ? (profit / cost) * 100 : Number.NaN;
  return {
    code: "",
    cost,
    price,
    profit,
    marginPct,
    markupPct,
    units,
    totalRevenue: price * units,
    totalCost: cost * units,
    totalProfit: profit * units,
  };
}

/* ---------- Per order profit ---------- */

export interface OrderInput {
  price: string;
  cost: string;
  shipping: string;
  other: string;
  feePct: string;
  feeFixed: string;
  ad: string;
  returnsPct: string;
  units: string;
  targetPct: string;
}

export interface OrderLine {
  key: string;
  amount: number;
}

export interface OrderResult {
  code: string;
  price: number;
  units: number;
  revenueKept: number;
  returnsLoss: number;
  fees: number;
  beforeAds: number;
  profit: number;
  marginPct: number;
  beforeAdsMarginPct: number;
  markupPct: number;
  breakEvenPrice: number;
  targetPrice: number;
  totalProfit: number;
  lines: OrderLine[];
}

function failOrder(code: string): OrderResult {
  return {
    code,
    price: 0,
    units: 1,
    revenueKept: 0,
    returnsLoss: 0,
    fees: 0,
    beforeAds: 0,
    profit: 0,
    marginPct: 0,
    beforeAdsMarginPct: 0,
    markupPct: 0,
    breakEvenPrice: Number.NaN,
    targetPrice: Number.NaN,
    totalProfit: 0,
    lines: [],
  };
}

export function calcOrder(inp: OrderInput): OrderResult {
  if (isBlank(inp.price) || isBlank(inp.cost)) return failOrder("empty");
  const price = parseNum(inp.price);
  const cost = parseNum(inp.cost);
  const shipping = optNum(inp.shipping, 0);
  const other = optNum(inp.other, 0);
  const feePct = optNum(inp.feePct, 0);
  const feeFixed = optNum(inp.feeFixed, 0);
  const ad = optNum(inp.ad, 0);
  const returnsPct = optNum(inp.returnsPct, 0);
  const units = optNum(inp.units, 1);
  const targetBlank = isBlank(inp.targetPct);
  const target = targetBlank ? Number.NaN : parseNum(inp.targetPct);
  const all = [price, cost, shipping, other, feePct, feeFixed, ad, returnsPct, units];
  if (all.some((v) => Number.isNaN(v))) return failOrder("number");
  if (!targetBlank && Number.isNaN(target)) return failOrder("number");
  if (price <= 0) return failOrder("priceZero");
  if (cost < 0 || shipping < 0 || other < 0 || feeFixed < 0 || ad < 0) return failOrder("negative");
  if (feePct < 0 || feePct >= 100 || returnsPct < 0 || returnsPct >= 100) return failOrder("percent");
  if (!targetBlank && target >= 100) return failOrder("percent");
  if (units <= 0 || units > MAX_UNITS) return failOrder("units");

  const keep = 1 - returnsPct / 100;
  const returnsLoss = (price * returnsPct) / 100;
  const fees = (price * feePct) / 100 + feeFixed;
  const beforeAds = price * keep - cost - shipping - other - fees;
  const profit = beforeAds - ad;
  const fixedSum = cost + shipping + other + feeFixed + ad;
  const denom = keep - feePct / 100;
  const breakEvenPrice = denom > 0 ? fixedSum / denom : Number.NaN;
  const denomTarget = denom - (targetBlank ? 0 : target) / 100;
  const targetPrice = !targetBlank && denomTarget > 0 ? fixedSum / denomTarget : Number.NaN;

  const lines: OrderLine[] = [{ key: "cost", amount: cost }];
  if (shipping > 0) lines.push({ key: "shipping", amount: shipping });
  if (other > 0) lines.push({ key: "other", amount: other });
  if (fees > 0) lines.push({ key: "fees", amount: fees });
  if (returnsLoss > 0) lines.push({ key: "returns", amount: returnsLoss });
  if (ad > 0) lines.push({ key: "ad", amount: ad });

  return {
    code: "",
    price,
    units,
    revenueKept: price * keep,
    returnsLoss,
    fees,
    beforeAds,
    profit,
    marginPct: (profit / price) * 100,
    beforeAdsMarginPct: (beforeAds / price) * 100,
    markupPct: cost > 0 ? (profit / cost) * 100 : Number.NaN,
    breakEvenPrice,
    targetPrice,
    totalProfit: profit * units,
    lines,
  };
}

/* ---------- ROAS ---------- */

export interface RoasInput {
  spend: string;
  revenue: string;
  marginPct: string;
  aov: string;
  targetPct: string;
}

export interface RoasResult {
  code: string;
  roas: number;
  breakEvenRoas: number;
  profit: number;
  marginAfterAdsPct: number;
  acosPct: number;
  maxSpend: number;
  neededRoas: number;
  orders: number;
  cpa: number;
  breakEvenCpa: number;
  hasAov: boolean;
  hasTarget: boolean;
}

function failRoas(code: string): RoasResult {
  return {
    code,
    roas: 0,
    breakEvenRoas: 0,
    profit: 0,
    marginAfterAdsPct: 0,
    acosPct: 0,
    maxSpend: 0,
    neededRoas: Number.NaN,
    orders: Number.NaN,
    cpa: Number.NaN,
    breakEvenCpa: Number.NaN,
    hasAov: false,
    hasTarget: false,
  };
}

export function calcRoas(inp: RoasInput): RoasResult {
  if (isBlank(inp.spend) || isBlank(inp.revenue) || isBlank(inp.marginPct)) return failRoas("empty");
  const spend = parseNum(inp.spend);
  const revenue = parseNum(inp.revenue);
  const m = parseNum(inp.marginPct);
  const hasAov = !isBlank(inp.aov);
  const hasTarget = !isBlank(inp.targetPct);
  const aov = hasAov ? parseNum(inp.aov) : Number.NaN;
  const t = hasTarget ? parseNum(inp.targetPct) : Number.NaN;
  if (Number.isNaN(spend) || Number.isNaN(revenue) || Number.isNaN(m)) return failRoas("number");
  if (hasAov && Number.isNaN(aov)) return failRoas("number");
  if (hasTarget && Number.isNaN(t)) return failRoas("number");
  if (spend <= 0) return failRoas("spendZero");
  if (revenue < 0) return failRoas("negative");
  if (m <= 0 || m > 100) return failRoas("marginRange");
  if (hasAov && aov <= 0) return failRoas("aovZero");
  if (hasTarget && t >= 100) return failRoas("percent");

  const profit = (revenue * m) / 100 - spend;
  const orders = hasAov ? revenue / aov : Number.NaN;
  return {
    code: "",
    roas: revenue / spend,
    breakEvenRoas: 100 / m,
    profit,
    marginAfterAdsPct: revenue > 0 ? (profit / revenue) * 100 : Number.NaN,
    acosPct: revenue > 0 ? (spend / revenue) * 100 : Number.NaN,
    maxSpend: (revenue * m) / 100,
    neededRoas: hasTarget && m - t > 0 ? 100 / (m - t) : Number.NaN,
    orders,
    cpa: hasAov && orders > 0 ? spend / orders : Number.NaN,
    breakEvenCpa: hasAov ? (aov * m) / 100 : Number.NaN,
    hasAov,
    hasTarget,
  };
}

/* ---------- Bulk list ---------- */

export interface BulkRow {
  line: number;
  name: string;
  cost: number;
  price: number;
  qty: number;
  profit: number;
  marginPct: number;
  markupPct: number;
  lineProfit: number;
}

export interface BulkBad {
  line: number;
  reason: string;
}

export interface BulkResult {
  rows: BulkRow[];
  bad: BulkBad[];
  skippedHeader: boolean;
  truncated: boolean;
  tooLong: boolean;
  totalRevenue: number;
  totalCost: number;
  totalProfit: number;
  marginPct: number;
  markupPct: number;
}

function emptyBulk(): BulkResult {
  return {
    rows: [],
    bad: [],
    skippedHeader: false,
    truncated: false,
    tooLong: false,
    totalRevenue: 0,
    totalCost: 0,
    totalProfit: 0,
    marginPct: Number.NaN,
    markupPct: Number.NaN,
  };
}

export function splitFields(line: string, delim: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuote = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line.charAt(i);
    if (inQuote) {
      if (ch === "\"") {
        if (line.charAt(i + 1) === "\"") {
          cur += "\"";
          i++;
        } else {
          inQuote = false;
        }
      } else {
        cur += ch;
      }
    } else if (ch === "\"") {
      inQuote = true;
    } else if (ch === delim) {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

export function calcBulk(text: string): BulkResult {
  const out = emptyBulk();
  if (text.length > MAX_BULK_CHARS) {
    out.tooLong = true;
    return out;
  }
  if (text.trim() === "") return out;
  const delim = text.includes("\t") ? "\t" : text.includes(";") ? ";" : ",";
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  let seenData = false;
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i] ?? "";
    if (raw.trim() === "") continue;
    const lineNo = i + 1;
    const f = splitFields(raw, delim);
    let name = "";
    let costT = "";
    let priceT = "";
    let qtyT = "";
    let shapeOk = true;
    if (f.length >= 3) {
      name = f[0] ?? "";
      costT = f[1] ?? "";
      priceT = f[2] ?? "";
      qtyT = f[3] ?? "";
    } else if (f.length === 2) {
      costT = f[0] ?? "";
      priceT = f[1] ?? "";
    } else {
      shapeOk = false;
    }
    if (!seenData) {
      seenData = true;
      if (shapeOk && Number.isNaN(parseNum(costT))) {
        out.skippedHeader = true;
        continue;
      }
    }
    if (!shapeOk) {
      out.bad.push({ line: lineNo, reason: "fields" });
      continue;
    }
    if (out.rows.length >= MAX_BULK_ROWS) {
      out.truncated = true;
      break;
    }
    const cost = parseNum(costT);
    const price = parseNum(priceT);
    const qty = qtyT.trim() === "" ? 1 : parseNum(qtyT);
    if (Number.isNaN(cost) || Number.isNaN(price) || Number.isNaN(qty) || qty <= 0 || qty > MAX_UNITS) {
      out.bad.push({ line: lineNo, reason: "number" });
      continue;
    }
    if (cost < 0 || price < 0) {
      out.bad.push({ line: lineNo, reason: "negative" });
      continue;
    }
    const profit = price - cost;
    out.rows.push({
      line: lineNo,
      name,
      cost,
      price,
      qty,
      profit,
      marginPct: price > 0 ? (profit / price) * 100 : Number.NaN,
      markupPct: cost > 0 ? (profit / cost) * 100 : Number.NaN,
      lineProfit: profit * qty,
    });
    out.totalRevenue += price * qty;
    out.totalCost += cost * qty;
  }
  out.totalProfit = out.totalRevenue - out.totalCost;
  out.marginPct = out.totalRevenue > 0 ? (out.totalProfit / out.totalRevenue) * 100 : Number.NaN;
  out.markupPct = out.totalCost > 0 ? (out.totalProfit / out.totalCost) * 100 : Number.NaN;
  return out;
}

/* ---------- CSV helpers ---------- */

export function csvCell(text: string, guard: boolean): string {
  let t = text;
  if (guard && t.length > 0 && "=+-@".includes(t.charAt(0))) t = "'" + t;
  if (/[",\n\r]/.test(t)) t = "\"" + t.split("\"").join("\"\"") + "\"";
  return t;
}

export function toCsv(rows: string[][]): string {
  return rows.map((r) => r.join(",")).join("\r\n");
}
