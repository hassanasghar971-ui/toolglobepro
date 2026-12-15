/* Invoice, quotation and receipt generator: pure maths and helpers, no DOM. */

export const TAB_IDS = ["invoice", "quote", "receipt"];
export const PAGE_IDS = ["a4", "letter"];
export const ACCENTS = [
  { id: "slate", hex: "#334155" },
  { id: "blue", hex: "#1d4ed8" },
  { id: "green", hex: "#15803d" },
  { id: "red", hex: "#b91c1c" },
  { id: "purple", hex: "#7e22ce" },
  { id: "orange", hex: "#c2410c" },
];
export const MAX_ITEMS = 60;

const MAX_MONEY = 1000000000000;
const MAX_QTY = 1000000000;
const SHORT_MAX = 120;
const LONG_MAX = 1500;

export interface Item {
  id: string;
  desc: string;
  qty: string;
  price: string;
}

export interface DocState {
  tab: string;
  cur: string;
  page: string;
  accent: string;
  fromName: string;
  fromAddr: string;
  fromContact: string;
  toName: string;
  toAddr: string;
  numInvoice: string;
  numQuote: string;
  numReceipt: string;
  issueDate: string;
  dueDate: string;
  ref: string;
  payMethod: string;
  items: Item[];
  discType: string;
  discount: string;
  taxLabel: string;
  taxPct: string;
  extraLabel: string;
  extra: string;
  paid: string;
  notes: string;
  terms: string;
}

export function makeItem(id: string, desc: string, qty: string, price: string): Item {
  return { id, desc, qty, price };
}

let idCounter = 0;
export function newItemId(): string {
  idCounter += 1;
  return "n" + Date.now().toString(36) + idCounter;
}

export const EMPTY_STATE: DocState = {
  tab: "invoice",
  cur: "$",
  page: "a4",
  accent: "slate",
  fromName: "",
  fromAddr: "",
  fromContact: "",
  toName: "",
  toAddr: "",
  numInvoice: "INV-001",
  numQuote: "QUO-001",
  numReceipt: "REC-001",
  issueDate: "",
  dueDate: "",
  ref: "",
  payMethod: "",
  items: [makeItem("r0", "", "", "")],
  discType: "pct",
  discount: "",
  taxLabel: "",
  taxPct: "",
  extraLabel: "",
  extra: "",
  paid: "",
  notes: "",
  terms: "",
};

export const EXAMPLE_STATE: DocState = {
  ...EMPTY_STATE,
  fromName: "Bright Studio",
  fromAddr: "24 Orchard Lane\nSpringfield",
  fromContact: "hello@brightstudio.example\n+1 555 0100\nTax ID: 123-456",
  toName: "Northwind Traders",
  toAddr: "88 Harbour Street\nPort Town",
  issueDate: "2027-01-05",
  dueDate: "2027-01-19",
  ref: "INV-001",
  payMethod: "Bank transfer",
  items: [
    makeItem("e0", "Website design", "1", "1200"),
    makeItem("e1", "Logo package", "1", "350"),
    makeItem("e2", "Consulting (hours)", "6.5", "80"),
  ],
  discType: "pct",
  discount: "10",
  taxLabel: "VAT",
  taxPct: "5",
  extraLabel: "Handling",
  extra: "25",
  paid: "500",
  notes: "Thank you for your business.",
  terms: "Please pay within 14 days by bank transfer.\nAccount name: Bright Studio",
};

export interface RowRead {
  blank: boolean;
  err: string;
  qty: number;
  price: number;
  amount: number;
}

export interface Line {
  desc: string;
  qty: number;
  price: number;
  amount: number;
}

export interface Calc {
  state: string;
  err: string;
  errAt: number;
  lines: Line[];
  subtotal: number;
  discount: number;
  discPct: number;
  afterDiscount: number;
  taxRate: number;
  tax: number;
  extra: number;
  total: number;
  paid: number;
  balance: number;
}

export interface TotalLabels {
  subtotal: string;
  discount: string;
  discountPct: (p: string) => string;
  afterDiscount: string;
  taxDefault: string;
  taxLine: (label: string, pct: string) => string;
  extraDefault: string;
  total: string;
  received: string;
  paid: string;
  balance: string;
}

export interface TotalRow {
  id: string;
  label: string;
  value: number;
  strong: boolean;
}

function blank(s: string): boolean {
  return s.trim() === "";
}

function badNum(n: number, min: number, max: number): boolean {
  if (!Number.isFinite(n)) return true;
  if (n < min) return true;
  return n > max;
}

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/* Accepts 1234.5, 1,234.50, 1.234,50, 3,20 and currency or percent signs. Returns NaN when unusable. */
export function parseNumber(raw: string): number {
  let s = raw.trim();
  if (s === "") return NaN;
  s = s.replace(/[\s\u0024\u20ac\u00a3\u20b9%]/g, "");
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
  return neg ? -n : n;
}

function readOpt(raw: string, min: number, max: number, fallback: number): number {
  if (blank(raw)) return fallback;
  const n = parseNumber(raw);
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

export function money(n: number, cur: string): string {
  if (!Number.isFinite(n)) return "-";
  const body = Math.abs(n).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const isZero = Number(body.replace(/,/g, "")) === 0;
  return (n < 0 && !isZero ? "-" : "") + cur + body;
}

export function plain2(n: number): string {
  if (!Number.isFinite(n)) return "";
  const v = Math.abs(n) < 0.005 ? 0 : n;
  return v.toFixed(2);
}

export function fmtDate(iso: string, months: string[]): string {
  const m = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(iso.trim());
  if (!m) return "";
  const year = m[1] ?? "";
  const mo = Number(m[2] ?? "");
  const day = Number(m[3] ?? "");
  if (mo < 1) return "";
  if (mo > 12) return "";
  if (day < 1) return "";
  if (day > 31) return "";
  return day + " " + (months[mo - 1] ?? "") + " " + year;
}

export function todayIso(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return d.getFullYear() + "-" + mm + "-" + dd;
}

export function accentHex(id: string): string {
  const a = ACCENTS.find((x) => x.id === id);
  return a ? a.hex : "#334155";
}

export function numberKeyFor(tab: string): string {
  if (tab === "quote") return "numQuote";
  if (tab === "receipt") return "numReceipt";
  return "numInvoice";
}

export function docNumber(s: DocState): string {
  const rec = s as unknown as Record<string, string>;
  return (rec[numberKeyFor(s.tab)] ?? "").trim();
}

/* INV-009 becomes INV-010. Text with no trailing digits is returned unchanged. */
export function incNumber(v: string): string {
  const m = /^(.*?)([0-9]+)$/.exec(v);
  if (!m) return v;
  const head = m[1] ?? "";
  const digits = m[2] ?? "";
  if (digits.length > 15) return v;
  return head + String(Number(digits) + 1).padStart(digits.length, "0");
}

export function newDocument(s: DocState): DocState {
  const out: DocState = {
    ...s,
    toName: "",
    toAddr: "",
    issueDate: "",
    dueDate: "",
    ref: "",
    payMethod: "",
    items: [makeItem("r0", "", "", "")],
    discount: "",
    extra: "",
    paid: "",
  };
  const dst = out as unknown as Record<string, string>;
  dst[numberKeyFor(s.tab)] = incNumber(docNumber(s));
  return out;
}

export function readRow(it: Item): RowRead {
  const d = it.desc.trim();
  const q = it.qty.trim();
  const p = it.price.trim();
  if (d === "" && q === "" && p === "") {
    return { blank: true, err: "", qty: 0, price: 0, amount: 0 };
  }
  const qty = q === "" ? 1 : parseNumber(q);
  if (badNum(qty, 0, MAX_QTY)) return { blank: false, err: "qtyBad", qty: 0, price: 0, amount: 0 };
  const price = p === "" ? 0 : parseNumber(p);
  if (badNum(price, -MAX_MONEY, MAX_MONEY)) {
    return { blank: false, err: "priceBad", qty: 0, price: 0, amount: 0 };
  }
  const amount = round2(qty * price);
  if (!Number.isFinite(amount)) return { blank: false, err: "priceBad", qty: 0, price: 0, amount: 0 };
  return { blank: false, err: "", qty, price, amount };
}

function baseCalc(state: string): Calc {
  return {
    state,
    err: "",
    errAt: 0,
    lines: [],
    subtotal: 0,
    discount: 0,
    discPct: 0,
    afterDiscount: 0,
    taxRate: 0,
    tax: 0,
    extra: 0,
    total: 0,
    paid: 0,
    balance: 0,
  };
}

function failCalc(err: string, at: number): Calc {
  return { ...baseCalc("error"), err, errAt: at };
}

export function calcDoc(s: DocState): Calc {
  const lines: Line[] = [];
  let subtotal = 0;
  for (let i = 0; i < s.items.length; i += 1) {
    const it = s.items[i];
    if (!it) continue;
    const r = readRow(it);
    if (r.blank) continue;
    if (r.err !== "") return failCalc(r.err, i + 1);
    lines.push({ desc: it.desc.trim(), qty: r.qty, price: r.price, amount: r.amount });
    subtotal += r.amount;
  }
  if (lines.length === 0) return baseCalc("empty");
  subtotal = round2(subtotal);
  if (Math.abs(subtotal) > MAX_MONEY) return failCalc("tooBig", 0);

  let discount = 0;
  let discPct = 0;
  if (s.discType === "amt") {
    const a = readOpt(s.discount, 0, MAX_MONEY, 0);
    if (Number.isNaN(a)) return failCalc("discAmt", 0);
    if (a > Math.max(subtotal, 0)) return failCalc("discBig", 0);
    discount = round2(a);
  } else {
    const pct = readOpt(s.discount, 0, 100, 0);
    if (Number.isNaN(pct)) return failCalc("discPct", 0);
    discPct = pct;
    discount = round2((subtotal * pct) / 100);
  }
  const afterDiscount = round2(subtotal - discount);

  const taxRate = readOpt(s.taxPct, 0, 100, 0);
  if (Number.isNaN(taxRate)) return failCalc("taxBad", 0);
  const tax = round2((afterDiscount * taxRate) / 100);

  const extra = readOpt(s.extra, 0, MAX_MONEY, 0);
  if (Number.isNaN(extra)) return failCalc("extraBad", 0);

  const total = round2(afterDiscount + tax + extra);
  if (Math.abs(total) > MAX_MONEY) return failCalc("tooBig", 0);

  let paid = 0;
  if (s.tab === "invoice") {
    const p = readOpt(s.paid, 0, MAX_MONEY, 0);
    if (Number.isNaN(p)) return failCalc("paidBad", 0);
    if (p > Math.max(total, 0)) return failCalc("paidBig", 0);
    paid = round2(p);
  }
  const balance = round2(total - paid);
  return {
    state: "ok",
    err: "",
    errAt: 0,
    lines,
    subtotal,
    discount,
    discPct,
    afterDiscount,
    taxRate,
    tax,
    extra: round2(extra),
    total,
    paid,
    balance,
  };
}

/* One list of total rows used by the preview, the summary, the text copy and the CSV. */
export function buildTotals(s: DocState, c: Calc, L: TotalLabels): TotalRow[] {
  const rows: TotalRow[] = [];
  if (c.state !== "ok") return rows;
  const hasDisc = c.discount > 0;
  const hasTax = c.tax > 0;
  const hasExtra = c.extra !== 0;
  const anyExtra = hasDisc ? true : hasTax ? true : hasExtra;
  if (anyExtra) rows.push({ id: "subtotal", label: L.subtotal, value: c.subtotal, strong: false });
  if (hasDisc) {
    const dl = s.discType === "amt" ? L.discount : L.discountPct(fmtNum(c.discPct, 2));
    rows.push({ id: "discount", label: dl, value: -c.discount, strong: false });
    if (hasTax) {
      rows.push({ id: "afterDiscount", label: L.afterDiscount, value: c.afterDiscount, strong: false });
    }
  }
  if (hasTax) {
    const name = s.taxLabel.trim() === "" ? L.taxDefault : s.taxLabel.trim();
    rows.push({ id: "tax", label: L.taxLine(name, fmtNum(c.taxRate, 2)), value: c.tax, strong: false });
  }
  if (hasExtra) {
    const name = s.extraLabel.trim() === "" ? L.extraDefault : s.extraLabel.trim();
    rows.push({ id: "extra", label: name, value: c.extra, strong: false });
  }
  const hasPaid = s.tab === "invoice" && c.paid > 0;
  const totalLabel = s.tab === "receipt" ? L.received : L.total;
  rows.push({ id: "total", label: totalLabel, value: c.total, strong: !hasPaid });
  if (hasPaid) {
    rows.push({ id: "paid", label: L.paid, value: -c.paid, strong: false });
    rows.push({ id: "balance", label: L.balance, value: c.balance, strong: true });
  }
  return rows;
}

export function csvCell(v: string): string {
  let t = v;
  const numeric = /^-?[0-9]+(\.[0-9]+)?$/.test(t);
  if (!numeric && t.length > 0 && "=+-@".includes(t.charAt(0))) t = "'" + t;
  if (/[",\r\n]/.test(t)) t = '"' + t.replace(/"/g, '""') + '"';
  return t;
}

export function buildCsv(table: string[][]): string {
  return table.map((r) => r.map((c) => csvCell(c)).join(",")).join("\r\n");
}

export function escapeHtml(v: string): string {
  return v
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const SHORT_KEYS = [
  "cur",
  "fromName",
  "toName",
  "numInvoice",
  "numQuote",
  "numReceipt",
  "issueDate",
  "dueDate",
  "ref",
  "payMethod",
  "discount",
  "taxLabel",
  "taxPct",
  "extraLabel",
  "extra",
  "paid",
];
const LONG_KEYS = ["fromAddr", "fromContact", "toAddr", "notes", "terms"];

function clip(v: unknown, n: number): string {
  return typeof v === "string" ? v.slice(0, n) : "";
}

export function sanitizeState(p: Partial<DocState>): DocState {
  const out: DocState = { ...EMPTY_STATE, items: [makeItem("r0", "", "", "")] };
  const src = p as unknown as Record<string, unknown>;
  const dst = out as unknown as Record<string, unknown>;
  SHORT_KEYS.forEach((k) => {
    const v = src[k];
    if (typeof v === "string") dst[k] = v.slice(0, SHORT_MAX);
  });
  LONG_KEYS.forEach((k) => {
    const v = src[k];
    if (typeof v === "string") dst[k] = v.slice(0, LONG_MAX);
  });
  const tab = clip(src["tab"], 20);
  out.tab = TAB_IDS.includes(tab) ? tab : "invoice";
  const page = clip(src["page"], 20);
  out.page = PAGE_IDS.includes(page) ? page : "a4";
  const accent = clip(src["accent"], 20);
  out.accent = ACCENTS.some((a) => a.id === accent) ? accent : "slate";
  out.discType = clip(src["discType"], 10) === "amt" ? "amt" : "pct";
  out.cur = out.cur.slice(0, 4);
  const rawItems = src["items"];
  if (Array.isArray(rawItems)) {
    const list: Item[] = [];
    rawItems.slice(0, MAX_ITEMS).forEach((r, i) => {
      const o = (r ?? {}) as Record<string, unknown>;
      list.push(makeItem("r" + i, clip(o["desc"], 240), clip(o["qty"], 40), clip(o["price"], 40)));
    });
    if (list.length > 0) out.items = list;
  }
  return out;
}
