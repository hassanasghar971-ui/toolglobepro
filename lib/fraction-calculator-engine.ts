// File path: lib/fraction-calculator-engine.ts (verify exact path in your repo)
export const MAX_DIGITS = 4;
export const MAX_INT_DIGITS = 6;
export const MAX_FRAC_DIGITS = 9;
export const OP_IDS: string[] = ["add", "sub", "mul", "div", "cmp"];
export const TAB_IDS: string[] = ["calc", "simplify", "decimal"];
export const DEN_LIMITS: number[] = [10, 16, 100, 1000];
export interface Frac {
  n: number;
  d: number;
}
export interface Operand {
  neg: boolean;
  whole: string;
  top: string;
  bottom: string;
}
export interface Form {
  tab: string;
  op: string;
  maxBottom: string;
  a: Operand;
  b: Operand;
  s: Operand;
  dec: string;
}
export interface Settings {
  tab: string;
  op: string;
  maxBottom: string;
}
export interface Step {
  id: string;
  v: number[];
}
export interface Row {
  id: string;
  value: string;
  note: string;
}
export interface View {
  problem: string;
  which: string;
  answer: string;
  cmp: number;
  steps: Step[];
  rows: Row[];
  errText: string;
}
export interface Mixed {
  neg: boolean;
  whole: number;
  top: number;
  bottom: number;
}
export function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}
export function reduce(n: number, d: number): Frac {
  if (n === 0) return { n: 0, d: 1 };
  const g = gcd(n, d);
  const s = d < 0 ? -1 : 1;
  return { n: (s * n) / g, d: (s * d) / g };
}
function bigBad(vals: number[]): boolean {
  return vals.some((x) => !Number.isSafeInteger(x));
}
export function digitsOnly(s: string): string {
  return s.replace(/[^0-9]/g, "").slice(0, MAX_DIGITS);
}
export function cleanDecimalText(s: string): string {
  return s.replace(/[^0-9.,-]/g, "").slice(0, 20);
}
export function fmtFrac(f: Frac): string {
  return f.d === 1 ? String(f.n) : String(f.n) + "/" + String(f.d);
}
export function toMixed(f: Frac): Mixed {
  const a = Math.abs(f.n);
  const whole = Math.floor(a / f.d);
  return { neg: f.n < 0, whole, top: a - whole * f.d, bottom: f.d };
}
export function fmtMixed(m: Mixed): string {
  const sign = m.neg ? "-" : "";
  if (m.top === 0) return sign + String(m.whole);
  if (m.whole === 0) return sign + String(m.top) + "/" + String(m.bottom);
  return sign + String(m.whole) + " " + String(m.top) + "/" + String(m.bottom);
}
function trimZeros(s: string): string {
  if (s.indexOf(".") < 0) return s;
  const t = s.replace(/0+$/, "").replace(/\.$/, "");
  return t === "-0" ? "0" : t;
}
function clampPlaces(places: number): number {
  if (!Number.isFinite(places)) return 8;
  return Math.min(100, Math.max(0, Math.round(places)));
}
export interface DecOut {
  text: string;
  kind: string;
}
export function decimalOf(f: Frac, places: number): DecOut {
  const safePlaces = clampPlaces(places);
  let rest = f.d;
  let twos = 0;
  let fives = 0;
  while (rest % 2 === 0) {
    rest = rest / 2;
    twos += 1;
  }
  while (rest % 5 === 0) {
    rest = rest / 5;
    fives += 1;
  }
  const k = twos > fives ? twos : fives;
  const v = f.n / f.d;
  if (rest === 1 && k <= safePlaces) {
    return { text: trimZeros(v.toFixed(k)), kind: "exact" };
  }
  const kind = rest === 1 ? "rounded" : "repeats";
  return { text: trimZeros(v.toFixed(safePlaces)), kind };
}
function percentRow(f: Frac): Row | null {
  const p = f.n * 100;
  if (!Number.isSafeInteger(p)) return null;
  const d = decimalOf(reduce(p, f.d), 4);
  return { id: "percent", value: d.text + "%", note: d.kind === "exact" ? "" : d.kind };
}
export function errText(e: number): string {
  const safe = Number.isFinite(e) ? Math.max(0, e) : 0;
  const t = trimZeros(safe.toFixed(8));
  return t === "0" ? "less than 0.00000001" : "about " + t;
}
export const EMPTY_OPERAND: Operand = { neg: false, whole: "", top: "", bottom: "" };
export function emptyForm(): Form {
  return {
    tab: "calc",
    op: "add",
    maxBottom: "100",
    a: { ...EMPTY_OPERAND },
    b: { ...EMPTY_OPERAND },
    s: { ...EMPTY_OPERAND },
    dec: "",
  };
}
export function cleanSettings(raw: Partial<Settings>): Settings {
  const tabRaw = String(raw.tab ?? "");
  const opRaw = String(raw.op ?? "");
  const maxRaw = String(raw.maxBottom ?? "");
  return {
    tab: TAB_IDS.indexOf(tabRaw) >= 0 ? tabRaw : "calc",
    op: OP_IDS.indexOf(opRaw) >= 0 ? opRaw : "add",
    maxBottom: DEN_LIMITS.map((k) => String(k)).indexOf(maxRaw) >= 0 ? maxRaw : "100",
  };
}
export function operandLabel(o: Operand): string {
  const w = o.whole.trim();
  const t = o.top.trim();
  const b = o.bottom.trim();
  const frac = t !== "" && b !== "" ? t + "/" + b : "";
  const body = w !== "" && frac !== "" ? w + " " + frac : w !== "" ? w : frac;
  return (o.neg && body !== "" ? "-" : "") + body;
}
export interface Parsed {
  problem: string;
  frac: Frac;
  rawN: number;
  rawD: number;
}
function badParsed(problem: string): Parsed {
  return { problem, frac: { n: 0, d: 1 }, rawN: 0, rawD: 1 };
}
export function parseOperand(o: Operand): Parsed {
  const w = o.whole.trim();
  const t = o.top.trim();
  const b = o.bottom.trim();
  if (w === "" && t === "" && b === "") return badParsed("empty");
  if (t === "" && b !== "") return badParsed("needtop");
  if (t !== "" && b === "") return badParsed("needbottom");
  const okDigits = (s: string): boolean => (s === "" ? true : /^\d+$/.test(s));
  if (!okDigits(w)) return badParsed("digits");
  if (!okDigits(t)) return badParsed("digits");
  if (!okDigits(b)) return badParsed("digits");
  const whole = w === "" ? 0 : Number(w);
  const top = t === "" ? 0 : Number(t);
  const bottom = b === "" ? 1 : Number(b);
  if (!Number.isSafeInteger(whole) || !Number.isSafeInteger(top) || !Number.isSafeInteger(bottom)) {
    return badParsed("toobig");
  }
  if (bottom === 0) return badParsed("zerobottom");
  const total = whole * bottom + top;
  if (!Number.isSafeInteger(total)) return badParsed("toobig");
  const rawN = o.neg ? 0 - total : total;
  return { problem: "", frac: reduce(rawN, bottom), rawN, rawD: bottom };
}
export interface CalcResult {
  problem: string;
  frac: Frac;
  steps: Step[];
  cmp: number;
}
function failCalc(code: string): CalcResult {
  return { problem: code, frac: { n: 0, d: 1 }, steps: [], cmp: 0 };
}
function pushSimplify(steps: Step[], n: number, d: number): Frac {
  const r = reduce(n, d);
  const g = gcd(n, d);
  if (g > 1) steps.push({ id: "simplify", v: [n, d, g, r.n, r.d] });
  return r;
}
export function calcTwo(a: Frac, b: Frac, op: string): CalcResult {
  const steps: Step[] = [{ id: "improper", v: [a.n, a.d, b.n, b.d] }];
  if (op === "cmp") {
    const x = a.n * b.d;
    const y = b.n * a.d;
    if (bigBad([x, y])) return failCalc("toobig");
    steps.push({ id: "cross", v: [x, y] });
    return { problem: "", frac: { n: 0, d: 1 }, steps, cmp: x > y ? 1 : x < y ? -1 : 0 };
  }
  if (op === "add" || op === "sub") {
    const L = (a.d / gcd(a.d, b.d)) * b.d;
    const x = a.n * (L / a.d);
    const y = b.n * (L / b.d);
    const z = op === "add" ? x + y : x - y;
    if (bigBad([L, x, y, z])) return failCalc("toobig");
    steps.push({ id: "common", v: [L] });
    steps.push({ id: "rewrite", v: [x, y, L] });
    steps.push({ id: op, v: [x, y, z, L] });
    const frac = pushSimplify(steps, z, L);
    return { problem: "", frac, steps, cmp: 0 };
  }
  if (op === "mul") {
    const pn = a.n * b.n;
    const pd = a.d * b.d;
    if (bigBad([pn, pd])) return failCalc("toobig");
    steps.push({ id: "mul", v: [a.n, b.n, a.d, b.d, pn, pd] });
    const frac = pushSimplify(steps, pn, pd);
    return { problem: "", frac, steps, cmp: 0 };
  }
  if (b.n === 0) return failCalc("divzero");
  const flipN = b.n < 0 ? 0 - b.d : b.d;
  const flipD = Math.abs(b.n);
  steps.push({ id: "flip", v: [b.n, b.d, flipN, flipD] });
  const pn = a.n * flipN;
  const pd = a.d * flipD;
  if (bigBad([flipN, flipD, pn, pd])) return failCalc("toobig");
  steps.push({ id: "mul", v: [a.n, flipN, a.d, flipD, pn, pd] });
  const frac = pushSimplify(steps, pn, pd);
  return { problem: "", frac, steps, cmp: 0 };
}
function emptyView(problem: string, which: string): View {
  return { problem, which, answer: "", cmp: 0, steps: [], rows: [], errText: "" };
}
function decRow(id: string, f: Frac): Row {
  const d = decimalOf(f, 8);
  return { id, value: d.text, note: d.kind === "exact" ? "" : d.kind };
}
function fracRows(f: Frac): Row[] {
  const rows: Row[] = [{ id: "simple", value: fmtFrac(f), note: "" }];
  const m = toMixed(f);
  if (m.whole > 0 && m.top > 0) rows.push({ id: "mixed", value: fmtMixed(m), note: "" });
  rows.push(decRow("decimal", f));
  const pct = percentRow(f);
  if (pct) rows.push(pct);
  return rows;
}
function computeCalc(f: Form): View {
  const pa = parseOperand(f.a);
  if (pa.problem !== "") return emptyView(pa.problem, "a");
  const pb = parseOperand(f.b);
  if (pb.problem !== "") return emptyView(pb.problem, "b");
  const r = calcTwo(pa.frac, pb.frac, f.op);
  if (r.problem !== "") return emptyView(r.problem, r.problem === "divzero" ? "b" : "");
  const steps: Step[] = [];
  for (const [o, p] of [[f.a, pa], [f.b, pb]] as const) {
    if (o.whole.trim() !== "" && o.top.trim() !== "") {
      steps.push({ id: "single", v: [p.rawN, p.rawD] });
    }
  }
  steps.push(...r.steps);
  if (f.op === "cmp") {
    return {
      problem: "",
      which: "",
      answer: "",
      cmp: r.cmp,
      steps,
      rows: [decRow("decA", pa.frac), decRow("decB", pb.frac)],
      errText: "",
    };
  }
  return { problem: "", which: "", answer: fmtFrac(r.frac), cmp: 0, steps, rows: fracRows(r.frac), errText: "" };
}
function computeSimplify(f: Form): View {
  const p = parseOperand(f.s);
  if (p.problem !== "") return emptyView(p.problem, "s");
  const steps: Step[] = [];
  if (f.s.whole.trim() !== "" && f.s.top.trim() !== "") steps.push({ id: "single", v: [p.rawN, p.rawD] });
  const g = gcd(p.rawN, p.rawD);
  if (g > 1) steps.push({ id: "simplify", v: [p.rawN, p.rawD, g, p.frac.n, p.frac.d] });
  else steps.push({ id: "already", v: [] });
  return { problem: "", which: "", answer: fmtFrac(p.frac), cmp: 0, steps, rows: fracRows(p.frac), errText: "" };
}
function computeDecimal(f: Form): View {
  const s = f.dec.trim().replace(",", ".");
  if (s === "") return emptyView("empty", "dec");
  const m = /^(-?)(\d*)(\.(\d*))?$/.exec(s);
  if (!m) return emptyView("baddec", "dec");
  const neg = (m[1] ?? "") === "-";
  const ip = m[2] ?? "";
  const fp = m[4] ?? "";
  if (ip === "" && fp === "") return emptyView("baddec", "dec");
  if (ip.length > MAX_INT_DIGITS) return emptyView("toolong", "dec");
  if (fp.length > MAX_FRAC_DIGITS) return emptyView("toomany", "dec");
  const digits = Number(ip + fp);
  if (!Number.isSafeInteger(digits)) return emptyView("toolong", "dec");
  const scale = Math.pow(10, fp.length);
  const signed = neg ? 0 - digits : digits;
  const exact = reduce(signed, scale);
  const value = signed / scale;
  const limit = Number(f.maxBottom);
  const maxBottom = Number.isFinite(limit) && limit >= 1 ? limit : 100;
  const a = Math.abs(value);
  let bestN = 0;
  let bestD = 1;
  let bestErr = Infinity;
  for (let q = 1; q <= maxBottom; q += 1) {
    const p = Math.round(a * q);
    const e = Math.abs(a - p / q);
    if (e < bestErr - 1e-12) {
      bestErr = e;
      bestN = p;
      bestD = q;
    }
  }
  const near = reduce(value < 0 ? 0 - bestN : bestN, bestD);
  const steps: Step[] = [{ id: "over", v: [signed, scale] }];
  pushSimplify(steps, signed, scale);
  steps.push({ id: "nearest", v: [maxBottom] });
  const rows: Row[] = [{ id: "exact", value: fmtFrac(exact), note: "" }];
  const mx = toMixed(exact);
  if (mx.whole > 0 && mx.top > 0) rows.push({ id: "mixed", value: fmtMixed(mx), note: "" });
  const same = near.n === exact.n && near.d === exact.d;
  rows.push({ id: "closest", value: fmtFrac(near), note: same ? "same" : "near" });
  return { problem: "", which: "", answer: fmtFrac(exact), cmp: 0, steps, rows, errText: errText(bestErr) };
}
export function compute(f: Form): View {
  if (f.tab === "decimal") return computeDecimal(f);
  if (f.tab === "simplify") return computeSimplify(f);
  return computeCalc(f);
}
export function encodeForm(f: Form): string {
  const op = (o: Operand): string[] => [o.neg ? "1" : "0", o.whole, o.top, o.bottom];
  return [f.tab, f.op, f.maxBottom].concat(op(f.a), op(f.b), op(f.s), [f.dec]).join("~");
}
export interface Decoded {
  ok: boolean;
  form: Form;
}
export function decodeForm(raw: string): Decoded {
  const base = emptyForm();
  if (!raw || raw.length > 2000) return { ok: false, form: base };
  const p = raw.split("~");
  if (p.length !== 16) return { ok: false, form: base };
  const g = (i: number): string => p[i] ?? "";
  const operand = (i: number): Operand => ({
    neg: g(i) === "1",
    whole: digitsOnly(g(i + 1)),
    top: digitsOnly(g(i + 2)),
    bottom: digitsOnly(g(i + 3)),
  });
  const s = cleanSettings({ tab: g(0), op: g(1), maxBottom: g(2) });
  return {
    ok: true,
    form: {
      tab: s.tab,
      op: s.op,
      maxBottom: s.maxBottom,
      a: operand(3),
      b: operand(7),
      s: operand(11),
      dec: cleanDecimalText(g(15)),
    },
  };
}
