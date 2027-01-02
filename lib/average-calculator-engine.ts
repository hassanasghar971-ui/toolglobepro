export const MAX_NUMBERS = 5000;
export const MAX_CHARS = 100000;
export const MAX_ABS = 1000000000000;
export const MAX_SHARE_CHARS = 1500;
export const TAB_IDS: string[] = ["stats", "weighted"];
export const DEC_IDS: string[] = ["auto", "0", "2", "4", "6"];
export const Q_IDS: string[] = ["halves", "inc"];

export interface Settings {
  tab: string;
  dec: string;
  q: string;
}

export interface Form {
  text: string;
  wtext: string;
}

export interface Decoded {
  ok: boolean;
  form: Form;
  settings: Settings;
}

export interface Row {
  id: string;
  value: string;
  code: string;
}

export interface Step {
  id: string;
  v: string[];
}

export interface Parsed {
  values: number[];
  bad: string[];
  badCount: number;
  tooMany: boolean;
}

export interface Pair {
  v: number;
  w: number;
}

export interface ParsedPairs {
  pairs: Pair[];
  badLines: number[];
  tooMany: boolean;
}

export interface Stats {
  n: number;
  sum: number;
  mean: number;
  median: number;
  modes: number[];
  modeCount: number;
  hasMode: boolean;
  min: number;
  max: number;
  range: number;
  q1: number;
  q3: number;
  iqr: number;
  lowFence: number;
  highFence: number;
  outliers: number[];
  ss: number;
  varS: number;
  sdS: number;
  varP: number;
  sdP: number;
  sorted: number[];
}

export interface Weighted {
  n: number;
  sumW: number;
  sumVW: number;
  mean: number;
  plainMean: number;
  err: string;
}

export function defaultSettings(): Settings {
  return { tab: "stats", dec: "auto", q: "halves" };
}

export function emptyForm(): Form {
  return { text: "", wtext: "" };
}

export function cleanSettings(raw: unknown): Settings {
  const r = (raw ?? {}) as Record<string, unknown>;
  const tab = String(r["tab"] ?? "");
  const dec = String(r["dec"] ?? "");
  const q = String(r["q"] ?? "");
  return {
    tab: TAB_IDS.includes(tab) ? tab : "stats",
    dec: DEC_IDS.includes(dec) ? dec : "auto",
    q: Q_IDS.includes(q) ? q : "halves",
  };
}

const NUM_RE = /^[+-]?\d+\.?\d*(e[+-]?\d+)?$/i;

export function parseToken(raw: string, allowPercent: boolean): number {
  let s = raw.replace(/\u2212/g, "-");
  if (allowPercent && s.endsWith("%")) {
    s = s.slice(0, s.length - 1);
  }
  s = s.replace(/^([+-]?)\./, (_m: string, sign: string) => sign + "0.");
  if (!NUM_RE.test(s)) return Number.NaN;
  const n = Number(s);
  if (!Number.isFinite(n)) return Number.NaN;
  if (Math.abs(n) > MAX_ABS) return Number.NaN;
  return n;
}

function shortToken(t: string): string {
  return t.length > 20 ? t.slice(0, 20) + "..." : t;
}

export function parseList(text: string): Parsed {
  const tokens = text.split(/[\s,;]+/).filter((t: string) => t.length > 0);
  const values: number[] = [];
  const bad: string[] = [];
  let badCount = 0;
  let tooMany = false;
  for (const t of tokens) {
    const n = parseToken(t, false);
    if (Number.isNaN(n)) {
      badCount += 1;
      if (bad.length < 5) bad.push(shortToken(t));
      continue;
    }
    if (values.length >= MAX_NUMBERS) {
      tooMany = true;
      continue;
    }
    values.push(n);
  }
  return { values, bad, badCount, tooMany };
}

export function parsePairs(text: string): ParsedPairs {
  const lines = text.split(/\r?\n/);
  const pairs: Pair[] = [];
  const badLines: number[] = [];
  let tooMany = false;
  for (let i = 0; i < lines.length; i++) {
    const line = (lines[i] ?? "").trim();
    if (line.length === 0) continue;
    const parts = line.split(/[\s,;:]+/).filter((t: string) => t.length > 0);
    let ok = parts.length === 2;
    let v = 0;
    let w = 0;
    if (ok) {
      v = parseToken(parts[0] ?? "", false);
      w = parseToken(parts[1] ?? "", true);
      ok = !Number.isNaN(v) && !Number.isNaN(w) && w >= 0;
    }
    if (!ok) {
      if (badLines.length < 100) badLines.push(i + 1);
      continue;
    }
    if (pairs.length >= MAX_NUMBERS) {
      tooMany = true;
      continue;
    }
    pairs.push({ v, w });
  }
  return { pairs, badLines, tooMany };
}

export function fmt(x: number, dec: string): string {
  if (!Number.isFinite(x)) return "-";
  const c = Number(x.toPrecision(12));
  const places = dec === "auto" ? 8 : Number(dec);
  let s = c.toFixed(places);
  if (dec === "auto" && s.indexOf(".") >= 0) {
    s = s.replace(/0+$/, "");
    s = s.replace(/\.$/, "");
  }
  if (s.indexOf("e") < 0 && Number(s) === 0) {
    s = s.replace("-", "");
  }
  return s;
}

export function medianOf(a: number[]): number {
  const n = a.length;
  if (n === 0) return 0;
  const mid = Math.floor(n / 2);
  if (n % 2 === 1) return a[mid] ?? 0;
  return ((a[mid - 1] ?? 0) + (a[mid] ?? 0)) / 2;
}

function interp(sorted: number[], p: number): number {
  const pos = (sorted.length - 1) * p;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  const a = sorted[lo] ?? 0;
  const b = sorted[hi] ?? 0;
  return a + (b - a) * (pos - lo);
}

function quartiles(sorted: number[], method: string): number[] {
  const n = sorted.length;
  if (n === 0) return [0, 0];
  if (n === 1) return [sorted[0] ?? 0, sorted[0] ?? 0];
  if (method === "inc") {
    return [interp(sorted, 0.25), interp(sorted, 0.75)];
  }
  const h = Math.floor(n / 2);
  return [medianOf(sorted.slice(0, h)), medianOf(sorted.slice(n - h))];
}

export function computeStats(values: number[], q: string): Stats {
  const sorted = values.slice().sort((a: number, b: number) => a - b);
  const n = sorted.length;
  let sum = 0;
  for (const x of sorted) sum += x;
  const mean = n > 0 ? sum / n : 0;
  const median = medianOf(sorted);
  let ss = 0;
  for (const x of sorted) {
    const d = x - mean;
    ss += d * d;
  }
  let best = 0;
  const modes: number[] = [];
  let i = 0;
  while (i < n) {
    let j = i;
    while (j < n && sorted[j] === sorted[i]) j += 1;
    const c = j - i;
    if (c > best) {
      best = c;
      modes.length = 0;
      modes.push(sorted[i] ?? 0);
    } else if (c === best) {
      modes.push(sorted[i] ?? 0);
    }
    i = j;
  }
  const qs = quartiles(sorted, q);
  const q1 = qs[0] ?? 0;
  const q3 = qs[1] ?? 0;
  const iqr = q3 - q1;
  const lowFence = q1 - 1.5 * iqr;
  const highFence = q3 + 1.5 * iqr;
  const outliers =
    n >= 4
      ? sorted
          .filter((x: number) => x < lowFence)
          .concat(sorted.filter((x: number) => x > highFence))
      : [];
  const varP = n > 0 ? ss / n : 0;
  const varS = n > 1 ? ss / (n - 1) : 0;
  return {
    n,
    sum,
    mean,
    median,
    modes,
    modeCount: best,
    hasMode: best > 1,
    min: sorted[0] ?? 0,
    max: sorted[n - 1] ?? 0,
    range: (sorted[n - 1] ?? 0) - (sorted[0] ?? 0),
    q1,
    q3,
    iqr,
    lowFence,
    highFence,
    outliers,
    ss,
    varS,
    sdS: Math.sqrt(varS),
    varP,
    sdP: Math.sqrt(varP),
    sorted,
  };
}

function modeText(s: Stats, dec: string): string {
  const shown = s.modes.slice(0, 20).map((x: number) => fmt(x, dec)).join(", ");
  return shown + (s.modes.length > 20 ? ", ..." : "");
}

export function rowsForStats(s: Stats, dec: string): Row[] {
  const f = (x: number): string => fmt(x, dec);
  const rows: Row[] = [];
  rows.push({ id: "count", value: String(s.n), code: "" });
  rows.push({ id: "sum", value: f(s.sum), code: "" });
  rows.push({ id: "mean", value: f(s.mean), code: "" });
  rows.push({ id: "median", value: f(s.median), code: "" });
  if (s.hasMode) {
    rows.push({ id: "mode", value: modeText(s, dec), code: "" });
  } else {
    rows.push({ id: "mode", value: "", code: "noMode" });
  }
  rows.push({ id: "min", value: f(s.min), code: "" });
  rows.push({ id: "max", value: f(s.max), code: "" });
  rows.push({ id: "range", value: f(s.range), code: "" });
  rows.push({ id: "q1", value: f(s.q1), code: "" });
  rows.push({ id: "q3", value: f(s.q3), code: "" });
  rows.push({ id: "iqr", value: f(s.iqr), code: "" });
  if (s.n > 1) {
    rows.push({ id: "sdS", value: f(s.sdS), code: "" });
    rows.push({ id: "varS", value: f(s.varS), code: "" });
  } else {
    rows.push({ id: "sdS", value: "", code: "needTwo" });
    rows.push({ id: "varS", value: "", code: "needTwo" });
  }
  rows.push({ id: "sdP", value: f(s.sdP), code: "" });
  rows.push({ id: "varP", value: f(s.varP), code: "" });
  if (s.n < 4) {
    rows.push({ id: "outliers", value: "", code: "needFour" });
  } else if (s.outliers.length === 0) {
    rows.push({ id: "outliers", value: "", code: "none" });
  } else {
    const list = s.outliers.slice(0, 20).map((x: number) => f(x)).join(", ");
    rows.push({
      id: "outliers",
      value: list + (s.outliers.length > 20 ? ", ..." : ""),
      code: "",
    });
  }
  return rows;
}

function listText(arr: number[], sep: string, max: number): string {
  const part = arr.slice(0, max).map((x: number) => fmt(x, "auto")).join(sep);
  return part + (arr.length > max ? sep + "..." : "");
}

export function stepsForStats(s: Stats, dec: string): Step[] {
  const f = (x: number): string => fmt(x, dec);
  const g = (x: number): string => fmt(x, "auto");
  const steps: Step[] = [];
  if (s.n === 0) return steps;
  steps.push({ id: "sorted", v: [listText(s.sorted, ", ", 30)] });
  steps.push({ id: "sum", v: [listText(s.sorted, " + ", 12), f(s.sum)] });
  steps.push({ id: "mean", v: [f(s.sum), String(s.n), f(s.mean)] });
  if (s.n % 2 === 1) {
    steps.push({ id: "medianOdd", v: [String((s.n + 1) / 2), f(s.median)] });
  } else {
    const k = s.n / 2;
    steps.push({
      id: "medianEven",
      v: [
        String(k),
        String(k + 1),
        g(s.sorted[k - 1] ?? 0),
        g(s.sorted[k] ?? 0),
        f(s.median),
      ],
    });
  }
  if (s.hasMode) {
    steps.push({ id: "mode", v: [modeText(s, dec), String(s.modeCount)] });
  } else {
    steps.push({ id: "modeNone", v: [] });
  }
  steps.push({ id: "ss", v: [f(s.ss), f(s.mean)] });
  if (s.n > 1) {
    steps.push({
      id: "varS",
      v: [f(s.ss), String(s.n - 1), f(s.varS), f(s.sdS)],
    });
  }
  steps.push({ id: "varP", v: [f(s.ss), String(s.n), f(s.varP), f(s.sdP)] });
  if (s.n >= 2) {
    steps.push({ id: "quart", v: [f(s.q1), f(s.q3), f(s.iqr)] });
  }
  if (s.n >= 4) {
    if (s.outliers.length === 0) {
      steps.push({ id: "fencesNone", v: [f(s.lowFence), f(s.highFence)] });
    } else {
      steps.push({
        id: "fences",
        v: [
          f(s.lowFence),
          f(s.highFence),
          s.outliers.slice(0, 20).map((x: number) => f(x)).join(", "),
        ],
      });
    }
  }
  return steps;
}

export function computeWeighted(pairs: Pair[]): Weighted {
  let sumW = 0;
  let sumVW = 0;
  let sumV = 0;
  for (const p of pairs) {
    sumW += p.w;
    sumVW += p.v * p.w;
    sumV += p.v;
  }
  const n = pairs.length;
  const plainMean = n > 0 ? sumV / n : 0;
  if (n === 0) {
    return { n, sumW, sumVW, mean: 0, plainMean, err: "noPairs" };
  }
  if (!(sumW > 0)) {
    return { n, sumW, sumVW, mean: 0, plainMean, err: "zeroW" };
  }
  return { n, sumW, sumVW, mean: sumVW / sumW, plainMean, err: "" };
}

export function rowsForWeighted(w: Weighted, dec: string): Row[] {
  const f = (x: number): string => fmt(x, dec);
  return [
    { id: "wmean", value: f(w.mean), code: "" },
    { id: "sumW", value: f(w.sumW), code: "" },
    { id: "sumVW", value: f(w.sumVW), code: "" },
    { id: "plain", value: f(w.plainMean), code: "" },
    { id: "count", value: String(w.n), code: "" },
  ];
}

export function stepsForWeighted(pairs: Pair[], w: Weighted, dec: string): Step[] {
  const f = (x: number): string => fmt(x, dec);
  const g = (x: number): string => fmt(x, "auto");
  const lines = pairs
    .slice(0, 12)
    .map((p: Pair) => g(p.v) + " \u00d7 " + g(p.w) + " = " + g(p.v * p.w));
  const text = lines.join("; ") + (pairs.length > 12 ? "; ..." : "");
  return [
    { id: "wpairs", v: [text] },
    { id: "wsumP", v: [f(w.sumVW)] },
    { id: "wsumW", v: [f(w.sumW)] },
    { id: "wmean", v: [f(w.sumVW), f(w.sumW), f(w.mean)] },
  ];
}

export function csvCell(s: string): string {
  if (/[",\r\n]/.test(s)) {
    return "\"" + s.replace(/"/g, "\"\"") + "\"";
  }
  return s;
}

export function encodeShare(f: Form, s: Settings): string {
  const body = JSON.stringify({
    t: s.tab,
    d: s.dec,
    q: s.q,
    x: f.text,
    w: f.wtext,
  });
  if (body.length > MAX_SHARE_CHARS) return "";
  return encodeURIComponent(body);
}

export function decodeShare(raw: string): Decoded {
  const bad: Decoded = {
    ok: false,
    form: emptyForm(),
    settings: defaultSettings(),
  };
  if (!raw || raw.length > MAX_SHARE_CHARS * 9) return bad;
  try {
    const o = JSON.parse(decodeURIComponent(raw)) as Record<string, unknown>;
    if (typeof o !== "object") return bad;
    if (o === null) return bad;
    const x = String(o["x"] ?? "");
    const w = String(o["w"] ?? "");
    return {
      ok: true,
      form: { text: x.slice(0, MAX_CHARS), wtext: w.slice(0, MAX_CHARS) },
      settings: cleanSettings({ tab: o["t"], dec: o["d"], q: o["q"] }),
    };
  } catch {
    return bad;
  }
}
