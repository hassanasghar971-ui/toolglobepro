/* Pure maths for the platform fee tool. No DOM, no network. */

import { isBlank, parseNum, splitFields } from "./profit-margin-engine";

export const MAX_ROWS = 2000;
export const MAX_CHARS = 200000;
export const MAX_AMOUNT = 1000000000000;

export interface Rates {
  code: string;
  pct: number;
  extra: number;
  fixed: number;
  total: number;
}

function badRates(code: string): Rates {
  return { code, pct: 0, extra: 0, fixed: 0, total: 0 };
}

/* Reads the three fee boxes. Blank boxes count as zero. */
export function readRates(pctT: string, extraT: string, fixedT: string): Rates {
  const pct = isBlank(pctT) ? 0 : parseNum(pctT);
  const extra = isBlank(extraT) ? 0 : parseNum(extraT);
  const fixed = isBlank(fixedT) ? 0 : parseNum(fixedT);
  const all = [pct, extra, fixed];
  if (all.some((v) => Number.isNaN(v))) return badRates("number");
  if (all.some((v) => v < 0)) return badRates("negative");
  if (pct + extra >= 100) return badRates("percent");
  if (pct === 0 && extra === 0 && fixed === 0) return badRates("norates");
  return { code: "", pct, extra, fixed, total: pct + extra };
}

export function feeFor(amount: number, pct: number, extra: number, fixed: number) {
  const percentFee = (amount * (pct + extra)) / 100;
  const fee = percentFee + fixed;
  return {
    percentFee,
    fixedFee: fixed,
    fee,
    net: amount - fee,
    effPct: amount > 0 ? (fee / amount) * 100 : Number.NaN,
  };
}

function readAmount(text: string): { code: string; value: number } {
  if (isBlank(text)) return { code: "empty", value: 0 };
  const v = parseNum(text);
  if (Number.isNaN(v)) return { code: "number", value: 0 };
  if (v <= 0) return { code: "amountZero", value: 0 };
  if (v > MAX_AMOUNT) return { code: "toobig", value: 0 };
  return { code: "", value: v };
}

/* ---------- You receive ---------- */

export interface ReceiveResult {
  code: string;
  amount: number;
  percentFee: number;
  fixedFee: number;
  fee: number;
  net: number;
  effPct: number;
}

function failReceive(code: string): ReceiveResult {
  return { code, amount: 0, percentFee: 0, fixedFee: 0, fee: 0, net: 0, effPct: 0 };
}

export function calcReceive(amountT: string, r: Rates): ReceiveResult {
  const a = readAmount(amountT);
  if (a.code === "empty") return failReceive("empty");
  if (r.code !== "") return failReceive(r.code);
  if (a.code !== "") return failReceive(a.code);
  const f = feeFor(a.value, r.pct, r.extra, r.fixed);
  return {
    code: "",
    amount: a.value,
    percentFee: f.percentFee,
    fixedFee: f.fixedFee,
    fee: f.fee,
    net: f.net,
    effPct: f.effPct,
  };
}

/* ---------- What to charge ---------- */

export interface ChargeResult {
  code: string;
  wanted: number;
  price: number;
  fee: number;
  effPct: number;
  raisePct: number;
}

function failCharge(code: string): ChargeResult {
  return { code, wanted: 0, price: 0, fee: 0, effPct: 0, raisePct: 0 };
}

export function chargeFor(wanted: number, r: Rates) {
  const price = (wanted + r.fixed) / (1 - r.total / 100);
  const fee = price - wanted;
  return {
    price,
    fee,
    effPct: price > 0 ? (fee / price) * 100 : Number.NaN,
    raisePct: wanted > 0 ? (fee / wanted) * 100 : Number.NaN,
  };
}

export function calcCharge(wantedT: string, r: Rates): ChargeResult {
  const a = readAmount(wantedT);
  if (a.code === "empty") return failCharge("empty");
  if (r.code !== "") return failCharge(r.code);
  if (a.code !== "") return failCharge(a.code);
  const c = chargeFor(a.value, r);
  return {
    code: "",
    wanted: a.value,
    price: c.price,
    fee: c.fee,
    effPct: c.effPct,
    raisePct: c.raisePct,
  };
}

/* ---------- Compare ---------- */

export interface PresetRate {
  id: string;
  label: string;
  pct: string;
  fixed: string;
}

export interface CompareLine {
  id: string;
  label: string;
  fee: number;
  net: number;
  effPct: number;
}

export interface CompareResult {
  code: string;
  lines: CompareLine[];
  bestNet: number;
}

export function calcCompare(
  amountT: string,
  r: Rates,
  presets: PresetRate[],
  customLabel: string,
): CompareResult {
  const a = readAmount(amountT);
  if (a.code === "empty") return { code: "empty", lines: [], bestNet: 0 };
  if (r.code !== "" && r.code !== "norates") return { code: r.code, lines: [], bestNet: 0 };
  if (a.code !== "") return { code: a.code, lines: [], bestNet: 0 };
  const lines: CompareLine[] = [];
  if (r.code === "") {
    const f = feeFor(a.value, r.pct, r.extra, r.fixed);
    lines.push({ id: "custom", label: customLabel, fee: f.fee, net: f.net, effPct: f.effPct });
  }
  for (const p of presets) {
    const pp = parseNum(p.pct);
    const pf = parseNum(p.fixed);
    const f = feeFor(a.value, Number.isNaN(pp) ? 0 : pp, r.extra, Number.isNaN(pf) ? 0 : pf);
    lines.push({ id: p.id, label: p.label, fee: f.fee, net: f.net, effPct: f.effPct });
  }
  let best = lines.length > 0 ? (lines[0] ? lines[0].net : 0) : 0;
  for (const l of lines) {
    if (l.net > best) best = l.net;
  }
  return { code: "", lines, bestNet: best };
}

/* ---------- Bulk amounts ---------- */

export interface FeeRow {
  line: number;
  name: string;
  paid: number;
  fee: number;
  net: number;
  effPct: number;
}

export interface FeeBad {
  line: number;
  reason: string;
}

export interface FeeBulk {
  rows: FeeRow[];
  bad: FeeBad[];
  skippedHeader: boolean;
  truncated: boolean;
  tooLong: boolean;
  totalPaid: number;
  totalFee: number;
  totalNet: number;
  effPct: number;
}

function emptyBulk(): FeeBulk {
  return {
    rows: [],
    bad: [],
    skippedHeader: false,
    truncated: false,
    tooLong: false,
    totalPaid: 0,
    totalFee: 0,
    totalNet: 0,
    effPct: Number.NaN,
  };
}

/* Modes: recv = amounts are what customers pay, charge = amounts are what you want to keep. */
export function calcFeeBulk(text: string, r: Rates, mode: string): FeeBulk {
  const out = emptyBulk();
  if (text.length > MAX_CHARS) {
    out.tooLong = true;
    return out;
  }
  if (r.code !== "") return out;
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
    let amountT = "";
    let shapeOk = true;
    if (f.length === 1) {
      amountT = f[0] ?? "";
    } else if (f.length === 2) {
      name = f[0] ?? "";
      amountT = f[1] ?? "";
    } else {
      shapeOk = false;
    }
    if (!seenData) {
      seenData = true;
      if (shapeOk && Number.isNaN(parseNum(amountT))) {
        out.skippedHeader = true;
        continue;
      }
    }
    if (!shapeOk) {
      out.bad.push({ line: lineNo, reason: "fields" });
      continue;
    }
    if (name !== "" && !Number.isNaN(parseNum(name))) {
      out.bad.push({ line: lineNo, reason: "twonumbers" });
      continue;
    }
    if (out.rows.length >= MAX_ROWS) {
      out.truncated = true;
      break;
    }
    const v = parseNum(amountT);
    if (Number.isNaN(v)) {
      out.bad.push({ line: lineNo, reason: "number" });
      continue;
    }
    if (v <= 0 || v > MAX_AMOUNT) {
      out.bad.push({ line: lineNo, reason: "amount" });
      continue;
    }
    if (mode === "charge") {
      const c = chargeFor(v, r);
      out.rows.push({ line: lineNo, name, paid: c.price, fee: c.fee, net: v, effPct: c.effPct });
    } else {
      const g = feeFor(v, r.pct, r.extra, r.fixed);
      out.rows.push({ line: lineNo, name, paid: v, fee: g.fee, net: g.net, effPct: g.effPct });
    }
  }
  for (const row of out.rows) {
    out.totalPaid += row.paid;
    out.totalFee += row.fee;
    out.totalNet += row.net;
  }
  out.effPct = out.totalPaid > 0 ? (out.totalFee / out.totalPaid) * 100 : Number.NaN;
  return out;
}
