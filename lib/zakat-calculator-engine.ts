/* Zakat calculator engine. Pure functions, no DOM, no network. */

export const NISAB_KEYS: string[] = ["silver", "gold", "own"];
export const UNIT_KEYS: string[] = ["gram", "tola"];
export const GOLD_NISAB_GRAMS = 87.48;
export const SILVER_NISAB_GRAMS = 612.36;
export const GRAMS_PER_TOLA = 11.664;
export const DEFAULT_RATE = 2.5;
export const MAX_VALUE = 1000000000000;
export const MAX_FIELD_CHARS = 30;
export const MAX_CURRENCY_CHARS = 6;
export const MAX_BACKUP_BYTES = 100000;
export const MAX_HASH_CHARS = 3000;
export const BACKUP_APP = "toolglobe-zakat-calculator";
export const SHARE_PREFIX = "#s=";

export const DATA_KEYS: string[] = [
  "cash",
  "bank",
  "goldWeight",
  "goldPrice",
  "silverWeight",
  "silverPrice",
  "investments",
  "business",
  "owed",
  "other",
  "debts",
  "bills",
  "ownNisab",
];

export interface ZakatOptions {
  nisab: string;
  unit: string;
  currency: string;
  rate: string;
}

export interface ZakatData {
  cash: string;
  bank: string;
  goldWeight: string;
  goldPrice: string;
  silverWeight: string;
  silverPrice: string;
  investments: string;
  business: string;
  owed: string;
  other: string;
  debts: string;
  bills: string;
  ownNisab: string;
}

export interface Amount {
  blank: boolean;
  bad: boolean;
  value: number;
}

export interface ZakatIssue {
  code: string;
  field: string;
}

export interface ZakatLine {
  key: string;
  amount: number;
}

export interface ZakatResult {
  lines: ZakatLine[];
  assets: number;
  liabilities: number;
  net: number;
  nisab: number;
  nisabKnown: boolean;
  due: boolean;
  zakat: number;
  rate: number;
  issues: ZakatIssue[];
  anyInput: boolean;
}

export interface BackupResult {
  ok: boolean;
  reason: string;
  options: ZakatOptions;
  data: ZakatData;
}

export const DEFAULT_OPTIONS: ZakatOptions = {
  nisab: "silver",
  unit: "gram",
  currency: "",
  rate: "2.5",
};

export function emptyData(): ZakatData {
  return {
    cash: "",
    bank: "",
    goldWeight: "",
    goldPrice: "",
    silverWeight: "",
    silverPrice: "",
    investments: "",
    business: "",
    owed: "",
    other: "",
    debts: "",
    bills: "",
    ownNisab: "",
  };
}

export const EXAMPLE_DATA: ZakatData = {
  cash: "50000",
  bank: "300000",
  goldWeight: "40",
  goldPrice: "30000",
  silverWeight: "100",
  silverPrice: "350",
  investments: "150000",
  business: "",
  owed: "25000",
  other: "",
  debts: "100000",
  bills: "20000",
  ownNisab: "",
};

export function getField(d: ZakatData, key: string): string {
  const rec = d as unknown as Record<string, string>;
  return rec[key] ?? "";
}

export function setField(d: ZakatData, key: string, value: string): ZakatData {
  const copy = { ...d } as unknown as Record<string, string>;
  copy[key] = value;
  return copy as unknown as ZakatData;
}

function round2(x: number): number {
  return Math.round(x * 100) / 100;
}

/* Reads a typed amount. Accepts 1500, 1,500.50, 1.500,50, 1,00,000 and 12,5. */
export function parseAmount(raw: string): Amount {
  const s = (raw ?? "").replace(/[\s_]/g, "");
  if (s === "") return { blank: true, bad: false, value: 0 };
  if (!/^[\d.,]+$/.test(s)) return { blank: false, bad: true, value: 0 };
  if (!/\d/.test(s)) return { blank: false, bad: true, value: 0 };
  const lastDot = s.lastIndexOf(".");
  const lastComma = s.lastIndexOf(",");
  let norm = s;
  if (lastDot >= 0 && lastComma >= 0) {
    norm =
      lastDot > lastComma
        ? s.replace(/,/g, "")
        : s.replace(/\./g, "").replace(",", ".");
  } else if (lastComma >= 0) {
    const parts = s.split(",");
    const head = parts[0] ?? "";
    const tail = parts[parts.length - 1] ?? "";
    norm =
      parts.length === 2 && head.length > 0 && tail.length > 0 && tail.length <= 2
        ? head + "." + tail
        : s.replace(/,/g, "");
  } else if (lastDot >= 0) {
    const dots = s.split(".").length - 1;
    norm = dots > 1 ? s.replace(/\./g, "") : s;
  }
  const v = Number(norm);
  if (!Number.isFinite(v)) return { blank: false, bad: true, value: 0 };
  if (v < 0) return { blank: false, bad: true, value: 0 };
  if (v > MAX_VALUE) return { blank: false, bad: true, value: 0 };
  return { blank: false, bad: false, value: v };
}

export function emptyResult(): ZakatResult {
  return {
    lines: [],
    assets: 0,
    liabilities: 0,
    net: 0,
    nisab: 0,
    nisabKnown: false,
    due: false,
    zakat: 0,
    rate: DEFAULT_RATE,
    issues: [],
    anyInput: false,
  };
}

export function compute(opts: ZakatOptions, data: ZakatData): ZakatResult {
  const issues: ZakatIssue[] = [];
  const st = { any: false };
  const read = (key: string): number => {
    const a = parseAmount(getField(data, key));
    if (a.bad) issues.push({ code: "bad", field: key });
    if (!a.blank) st.any = true;
    return a.bad ? 0 : a.value;
  };

  const per = opts.unit === "tola" ? GRAMS_PER_TOLA : 1;
  const cash = read("cash");
  const bank = read("bank");
  const goldW = read("goldWeight");
  const goldP = read("goldPrice");
  const silverW = read("silverWeight");
  const silverP = read("silverPrice");
  const investments = read("investments");
  const business = read("business");
  const owed = read("owed");
  const other = read("other");
  const debts = read("debts");
  const bills = read("bills");

  const goldValue = round2(goldW * goldP);
  const silverValue = round2(silverW * silverP);
  if (goldW > 0 && goldP <= 0) issues.push({ code: "noPrice", field: "gold" });
  if (silverW > 0 && silverP <= 0) issues.push({ code: "noPrice", field: "silver" });

  const assets = round2(
    cash + bank + goldValue + silverValue + investments + business + owed + other,
  );
  const liabilities = round2(debts + bills);
  const net = round2(assets - liabilities);

  let nisab = 0;
  let nisabKnown = false;
  if (opts.nisab === "own") {
    nisab = read("ownNisab");
    nisabKnown = nisab > 0;
  } else {
    const grams = opts.nisab === "gold" ? GOLD_NISAB_GRAMS : SILVER_NISAB_GRAMS;
    const price = opts.nisab === "gold" ? goldP : silverP;
    if (price > 0) {
      nisab = round2((grams / per) * price);
      nisabKnown = true;
    }
  }
  if (!nisabKnown) issues.push({ code: "noNisab", field: opts.nisab });

  let rate = DEFAULT_RATE;
  const rr = parseAmount(opts.rate);
  if (!rr.blank) {
    if (rr.bad) {
      issues.push({ code: "rateBad", field: "rate" });
    } else if (rr.value <= 0) {
      issues.push({ code: "rateBad", field: "rate" });
    } else if (rr.value > 100) {
      issues.push({ code: "rateBad", field: "rate" });
    } else {
      rate = rr.value;
    }
  }

  const due = nisabKnown && net > 0 && net >= nisab;
  const zakat = due ? round2((net * rate) / 100) : 0;

  const lines: ZakatLine[] = [];
  const add = (key: string, amount: number): void => {
    if (amount > 0) lines.push({ key, amount });
  };
  add("cash", cash);
  add("bank", bank);
  add("gold", goldValue);
  add("silver", silverValue);
  add("investments", investments);
  add("business", business);
  add("owed", owed);
  add("other", other);

  return {
    lines,
    assets,
    liabilities,
    net,
    nisab,
    nisabKnown,
    due,
    zakat,
    rate,
    issues,
    anyInput: st.any,
  };
}

export function fmtAmount(n: number): string {
  const v = Math.round(n * 100) / 100;
  return v.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

export function fmtMoney(n: number, label: string): string {
  const t = fmtAmount(n);
  const l = label.trim();
  return l === "" ? t : l + " " + t;
}

function asRecord(x: unknown): Record<string, unknown> {
  return x !== null && typeof x === "object" ? (x as Record<string, unknown>) : {};
}

function cleanText(x: unknown): string {
  if (typeof x === "string") return x.slice(0, MAX_FIELD_CHARS);
  if (typeof x === "number" && Number.isFinite(x)) return String(x).slice(0, MAX_FIELD_CHARS);
  return "";
}

export function cleanOptions(raw: unknown): ZakatOptions {
  const o = asRecord(raw);
  const nisab = cleanText(o["nisab"]);
  const unit = cleanText(o["unit"]);
  return {
    nisab: NISAB_KEYS.indexOf(nisab) >= 0 ? nisab : DEFAULT_OPTIONS.nisab,
    unit: UNIT_KEYS.indexOf(unit) >= 0 ? unit : DEFAULT_OPTIONS.unit,
    currency: cleanText(o["currency"]).slice(0, MAX_CURRENCY_CHARS),
    rate: o["rate"] === undefined ? DEFAULT_OPTIONS.rate : cleanText(o["rate"]),
  };
}

export function cleanData(raw: unknown): ZakatData {
  const o = asRecord(raw);
  let d = emptyData();
  DATA_KEYS.forEach((k) => {
    d = setField(d, k, cleanText(o[k]));
  });
  return d;
}

export function makeBackup(opts: ZakatOptions, data: ZakatData): string {
  return JSON.stringify(
    {
      app: BACKUP_APP,
      version: 1,
      savedAt: new Date().toISOString(),
      options: opts,
      data: data,
    },
    null,
    2,
  );
}

function failResult(reason: string): BackupResult {
  return { ok: false, reason, options: DEFAULT_OPTIONS, data: emptyData() };
}

export function readBackup(text: string): BackupResult {
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(text.replace(/^\uFEFF/, ""));
  } catch {
    return failResult("badjson");
  }
  const root = asRecord(parsed);
  if (root["app"] !== BACKUP_APP) return failResult("notbackup");
  return {
    ok: true,
    reason: "",
    options: cleanOptions(root["options"]),
    data: cleanData(root["data"]),
  };
}

export function makeShareHash(opts: ZakatOptions, data: ZakatData): string {
  const arr = [opts.nisab, opts.unit, opts.currency, opts.rate].concat(
    DATA_KEYS.map((k) => getField(data, k)),
  );
  return SHARE_PREFIX + encodeURIComponent(JSON.stringify(arr));
}

export function readShareHash(hash: string): BackupResult {
  if (hash.indexOf(SHARE_PREFIX) !== 0) return failResult("nolink");
  if (hash.length > MAX_HASH_CHARS) return failResult("toobig");
  let arr: unknown = null;
  try {
    arr = JSON.parse(decodeURIComponent(hash.slice(SHARE_PREFIX.length)));
  } catch {
    return failResult("badjson");
  }
  if (!Array.isArray(arr)) return failResult("badjson");
  const items = arr as unknown[];
  if (items.length < 4 + DATA_KEYS.length) return failResult("badjson");
  const options = cleanOptions({
    nisab: items[0],
    unit: items[1],
    currency: items[2],
    rate: items[3],
  });
  const rec: Record<string, unknown> = {};
  DATA_KEYS.forEach((k, n) => {
    rec[k] = items[4 + n];
  });
  return { ok: true, reason: "", options, data: cleanData(rec) };
}
