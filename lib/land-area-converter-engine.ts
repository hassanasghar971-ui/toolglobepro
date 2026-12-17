/* Land area converter engine: pure maths and helpers, no DOM. */

export const TAB_KEYS = ["convert", "plot", "price"];
export const UNIT_KEYS = ["sqft", "sqyd", "sqm", "marla", "kanal", "acre", "hectare", "custom"];
export const DIM_KEYS = ["ft", "yd", "m"];
export const MODE_KEYS = ["unit", "total"];
export const DECIMAL_CHOICES = [0, 2, 4, 6];
export const SQFT_PER_SQM = 10.763910416709722;
export const FEET_PER_METRE = 3.280839895013123;
export const DEFAULT_MARLA_SQFT = 272.25;
export const DEFAULT_MARLAS_PER_KANAL = 20;
export const MARLA_PRESETS = [272.25, 225];
export const MAX_VALUE = 1000000000000;
export const MAX_FIELD_CHARS = 30;
export const MAX_CUR_CHARS = 6;

export interface Form {
  tab: string;
  val: string;
  unit: string;
  w: string;
  l: string;
  dim: string;
  pMode: string;
  price: string;
  pUnit: string;
  aVal: string;
  aUnit: string;
  marla: string;
  ratio: string;
  cust: string;
  custName: string;
  dec: number;
  cur: string;
}

export const DEFAULT_FORM: Form = {
  tab: "convert",
  val: "",
  unit: "marla",
  w: "",
  l: "",
  dim: "ft",
  pMode: "unit",
  price: "",
  pUnit: "marla",
  aVal: "",
  aUnit: "marla",
  marla: "272.25",
  ratio: "20",
  cust: "",
  custName: "",
  dec: 2,
  cur: "",
};

export const SETTING_KEYS = ["tab", "unit", "dim", "pMode", "pUnit", "aUnit", "marla", "ratio", "cust", "custName", "dec", "cur"];
export const STR_KEYS = ["tab", "val", "unit", "w", "l", "dim", "pMode", "price", "pUnit", "aVal", "aUnit", "marla", "ratio", "cust", "custName", "cur"];

export interface Basis {
  marlaSqft: number;
  marlasPerKanal: number;
  customSqft: number;
}

export interface BasisResult {
  basis: Basis;
  issues: string[];
}

export interface ParseResult {
  value: number;
  code: string;
}

export interface Row {
  key: string;
  amount: number;
}

export interface ConvResult {
  field: string;
  code: string;
  value: number;
  sqft: number;
}

export interface PlotResult {
  field: string;
  code: string;
  sqft: number;
}

export interface PriceResult {
  field: string;
  code: string;
  total: number;
  perSqft: number;
  areaSqft: number;
  rows: Row[];
}

export const EMPTY_PRICE: PriceResult = { field: "", code: "", total: 0, perSqft: 0, areaSqft: 0, rows: [] };

export function exampleFor(tab: string): Partial<Form> {
  if (tab === "plot") return { w: "25", l: "50", dim: "ft" };
  if (tab === "price") return { pMode: "unit", price: "2500000", pUnit: "marla", aVal: "7", aUnit: "marla", cur: "Rs" };
  return { val: "10", unit: "marla" };
}

/* Plain number reader. Commas, spaces and underscores are treated as digit separators. */
export function parseAmount(raw: string): ParseResult {
  let s = raw.replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (ch) => {
    const c = ch.charCodeAt(0);
    return String(c >= 0x6f0 ? c - 0x6f0 : c - 0x660);
  });
  s = s.replace(/\u066b/g, ".").replace(/[\u066c\s,_]/g, "");
  if (s === "") return { value: 0, code: "empty" };
  if (s.startsWith("-")) return { value: 0, code: "negative" };
  if (s.startsWith(".")) s = "0" + s;
  if (!/^[0-9]+\.?[0-9]*$/.test(s)) return { value: 0, code: "format" };
  const v = Number(s);
  if (!isFinite(v)) return { value: 0, code: "big" };
  if (v > MAX_VALUE) return { value: 0, code: "big" };
  return { value: v, code: "" };
}

export function makeBasis(marlaText: string, ratioText: string, custText: string): BasisResult {
  const issues: string[] = [];
  let marlaSqft = DEFAULT_MARLA_SQFT;
  let marlasPerKanal = DEFAULT_MARLAS_PER_KANAL;
  let customSqft = 0;
  const m = parseAmount(marlaText);
  if (m.code === "" && m.value > 0 && m.value <= 1000000) {
    marlaSqft = m.value;
  } else {
    issues.push("marla");
  }
  const r = parseAmount(ratioText);
  if (r.code === "" && r.value > 0 && r.value <= 1000) {
    marlasPerKanal = r.value;
  } else {
    issues.push("ratio");
  }
  if (custText.trim() !== "") {
    const c = parseAmount(custText);
    if (c.code === "" && c.value > 0) {
      customSqft = c.value;
    } else {
      issues.push("custom");
    }
  }
  return { basis: { marlaSqft, marlasPerKanal, customSqft }, issues };
}

/* Square feet in one of the given unit. */
export function unitFactor(unit: string, b: Basis): number {
  if (unit === "sqft") return 1;
  if (unit === "sqyd") return 9;
  if (unit === "sqm") return SQFT_PER_SQM;
  if (unit === "marla") return b.marlaSqft;
  if (unit === "kanal") return b.marlaSqft * b.marlasPerKanal;
  if (unit === "acre") return 43560;
  if (unit === "hectare") return 10000 * SQFT_PER_SQM;
  if (unit === "custom") return b.customSqft;
  return 1;
}

export function fromSqft(sqft: number, unit: string, b: Basis): number {
  const f = unitFactor(unit, b);
  return f > 0 ? sqft / f : 0;
}

export function allUnits(b: Basis): string[] {
  const out: string[] = [];
  for (const k of UNIT_KEYS) {
    if (k === "custom" && b.customSqft <= 0) continue;
    out.push(k);
  }
  return out;
}

export function convertRows(sqft: number, b: Basis): Row[] {
  return allUnits(b).map((k) => ({ key: k, amount: sqft / unitFactor(k, b) }));
}

export function convSqft(valText: string, unit: string, b: Basis): ConvResult {
  const p = parseAmount(valText);
  if (p.code !== "") return { field: "value", code: p.code, value: 0, sqft: 0 };
  const f = unitFactor(unit, b);
  if (f <= 0) return { field: "unit", code: "customSize", value: p.value, sqft: 0 };
  return { field: "value", code: "", value: p.value, sqft: p.value * f };
}

export function dimFactor(dim: string): number {
  if (dim === "yd") return 3;
  if (dim === "m") return FEET_PER_METRE;
  return 1;
}

export function plotSqft(wText: string, lText: string, dim: string): PlotResult {
  const w = parseAmount(wText);
  if (w.code !== "") return { field: "width", code: w.code, sqft: 0 };
  const l = parseAmount(lText);
  if (l.code !== "") return { field: "length", code: l.code, sqft: 0 };
  const df = dimFactor(dim);
  return { field: "", code: "", sqft: w.value * df * (l.value * df) };
}

export function priceCalc(mode: string, priceText: string, pUnit: string, areaText: string, aUnit: string, b: Basis): PriceResult {
  const fail = (field: string, code: string): PriceResult => ({ field, code, total: 0, perSqft: 0, areaSqft: 0, rows: [] });
  const price = parseAmount(priceText);
  if (price.code !== "") return fail("price", price.code);
  const area = parseAmount(areaText);
  if (area.code !== "") return fail("area", area.code);
  const pf = unitFactor(pUnit, b);
  const af = unitFactor(aUnit, b);
  if (af <= 0) return fail("unit", "customSize");
  if (mode !== "total" && pf <= 0) return fail("unit", "customSize");
  const areaSqft = area.value * af;
  if (areaSqft <= 0) return fail("area", "zero");
  let perSqft = 0;
  let total = 0;
  if (mode === "total") {
    total = price.value;
    perSqft = total / areaSqft;
  } else {
    perSqft = price.value / pf;
    total = perSqft * areaSqft;
  }
  const rows = allUnits(b).map((k) => ({ key: k, amount: perSqft * unitFactor(k, b) }));
  return { field: "", code: "", total, perSqft, areaSqft, rows };
}

export function fmtNum(n: number, decimals: number, grouped: boolean): string {
  if (!isFinite(n)) return "-";
  const d = Math.max(0, Math.min(6, Math.round(decimals)));
  if (n !== 0 && Math.abs(n) < Math.pow(10, 0 - d) / 2) {
    return n.toLocaleString("en-US", { maximumSignificantDigits: 3, useGrouping: grouped });
  }
  return n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: grouped });
}

export function sanitizeForm(o: Record<string, unknown>): Partial<Form> {
  const out: Partial<Form> = {};
  if (!o) return out;
  const rec = out as unknown as Record<string, unknown>;
  for (const k of STR_KEYS) {
    const v = o[k];
    if (typeof v === "string") rec[k] = v.slice(0, MAX_FIELD_CHARS);
  }
  const d = o["dec"];
  if (typeof d === "number" && d >= 0 && d <= 6) out.dec = Math.round(d);
  if (out.tab !== undefined && !TAB_KEYS.includes(out.tab)) delete out.tab;
  if (out.unit !== undefined && !UNIT_KEYS.includes(out.unit)) delete out.unit;
  if (out.pUnit !== undefined && !UNIT_KEYS.includes(out.pUnit)) delete out.pUnit;
  if (out.aUnit !== undefined && !UNIT_KEYS.includes(out.aUnit)) delete out.aUnit;
  if (out.dim !== undefined && !DIM_KEYS.includes(out.dim)) delete out.dim;
  if (out.pMode !== undefined && !MODE_KEYS.includes(out.pMode)) delete out.pMode;
  if (out.cur !== undefined) out.cur = out.cur.slice(0, MAX_CUR_CHARS);
  if (out.custName !== undefined) out.custName = out.custName.slice(0, 20);
  return out;
}

export function pickKeys(f: Form, keys: string[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const src = f as unknown as Record<string, unknown>;
  for (const k of keys) out[k] = src[k];
  return out;
}

export function encodeForm(f: Form): string {
  return encodeURIComponent(JSON.stringify(f));
}

export function decodeForm(text: string): Partial<Form> {
  try {
    const o = JSON.parse(decodeURIComponent(text)) as Record<string, unknown>;
    return sanitizeForm(o);
  } catch (e) {
    return {};
  }
}
