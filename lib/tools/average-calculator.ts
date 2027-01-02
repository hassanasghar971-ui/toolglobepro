import type { ToolDefinition } from "@/lib/types";

export const T = {
  tabAria: "Calculator type",
  tabs: {
    stats: "Mean, median, mode",
    weighted: "Weighted average",
  } as Record<string, string>,

  numbersTitle: "Your numbers",
  numbersHint:
    "Separate numbers with spaces, commas, semicolons or new lines. Use a dot for decimals. You can paste a spreadsheet column.",
  numbersPlaceholder: "Example: 12, 15, 18, 22, 22, 25",
  pairsTitle: "Value and weight, one pair per line",
  pairsHint:
    "Write the value, then its weight, on each line. A weight may end with %, for example 85, 30%.",
  pairsPlaceholder: "85, 30%\n90, 20%\n70, 50%",
  exampleStats: "2, 4, 4, 4, 5, 5, 7, 9",
  exampleWeighted: "85, 30%\n90, 20%\n70, 50%",
  foundNumbers: (n: number): string =>
    n === 1 ? "1 number found" : n + " numbers found",
  foundPairs: (n: number): string =>
    n === 1 ? "1 line used" : n + " lines used",

  loadExample: "Load example",
  paste: "Paste",
  copy: "Copy",
  copyAll: "Copy all",
  copyLink: "Copy link",
  download: "Download CSV",
  undo: "Undo",
  reset: "Reset",
  resetArmed: "Tap again to clear",

  decTitle: "Decimal places",
  decNames: {
    auto: "Auto",
    "0": "0",
    "2": "2",
    "4": "4",
    "6": "6",
  } as Record<string, string>,
  qTitle: "Quartile method",
  qNames: {
    halves: "Median of halves",
    inc: "Excel style",
  } as Record<string, string>,
  qHelp:
    "Quartiles can be worked out in more than one accepted way. If you are comparing with a spreadsheet or a textbook, try both.",

  resultTitle: "Results",
  workingTitle: "How it was worked out",
  emptyTitle: "Add some numbers",
  emptyText:
    "Type or paste numbers above and the results appear here at once. Tap Load example to see how it looks.",

  rowLabels: {
    count: "How many numbers",
    sum: "Sum",
    mean: "Mean (average)",
    median: "Median",
    mode: "Mode",
    min: "Smallest",
    max: "Largest",
    range: "Range",
    q1: "Lower quartile (Q1)",
    q3: "Upper quartile (Q3)",
    iqr: "Interquartile range",
    sdS: "Standard deviation (sample)",
    varS: "Variance (sample)",
    sdP: "Standard deviation (population)",
    varP: "Variance (population)",
    outliers: "Possible outliers",
    wmean: "Weighted average",
    sumW: "Total of the weights",
    sumVW: "Sum of value times weight",
    plain: "Plain average, weights ignored",
  } as Record<string, string>,
  rowShort: {
    mean: "Mean",
    median: "Median",
    mode: "Mode",
    wmean: "Weighted average",
  } as Record<string, string>,
  notes: {
    noMode: "No mode: no number repeats",
    needTwo: "Needs at least 2 numbers",
    needFour: "Needs at least 4 numbers",
    none: "None found",
  } as Record<string, string>,

  errors: {
    noNumbers:
      "Nothing there looks like a number. Type or paste numbers separated by spaces, commas or new lines, or tap Load example.",
    noPairs:
      "No usable lines yet. Write a value and a weight on each line, for example 85, 30%. Weights cannot be negative.",
    zeroW:
      "The weights add up to 0, so a weighted average cannot be worked out. Give at least one line a weight above 0.",
    fail:
      "Something went wrong while working this out. Tap Reset and try again. If you pasted a very large list, try fewer numbers.",
  } as Record<string, string>,
  badNote: (count: number, list: string[]): string =>
    "Left out " +
    count +
    (count === 1 ? " entry" : " entries") +
    " that could not be read as a number (for example " +
    list.join(", ") +
    "). Use a dot for decimals. Numbers above 1,000,000,000,000 are not accepted.",
  badLinesNote: (lines: number[]): string =>
    "Left out line " +
    lines.slice(0, 5).join(", ") +
    (lines.length > 5 ? " and more" : "") +
    ". Each line needs exactly two numbers: a value and a weight that is not negative.",
  tooManyNote: (max: number): string =>
    "That is more than the limit. Only the first " + max + " are used.",
  truncated: (max: number): string =>
    "That was too long. Only the first " + max + " characters are used.",

  stepText: (id: string, v: string[]): string => {
    const g = (i: number): string => v[i] ?? "";
    switch (id) {
      case "sorted":
        return "Put the numbers in order, smallest first: " + g(0);
      case "sum":
        return "Add them up: " + g(0) + " = " + g(1);
      case "mean":
        return "Mean: " + g(0) + " divided by " + g(1) + " numbers = " + g(2);
      case "medianOdd":
        return (
          "Median: the middle number is number " +
          g(0) +
          " in the ordered list, which is " +
          g(1)
        );
      case "medianEven":
        return (
          "Median: the two middle numbers are number " +
          g(0) +
          " and number " +
          g(1) +
          " (" +
          g(2) +
          " and " +
          g(3) +
          "). Their average is " +
          g(4)
        );
      case "mode":
        return (
          "Mode: " +
          g(0) +
          (g(0).includes(",") ? " (each appears " : " (appears ") +
          g(1) +
          " times, the most of any number)"
        );
      case "modeNone":
        return "Mode: every number appears only once, so there is no mode.";
      case "ss":
        return (
          "Spread: take each number's distance from the mean (" +
          g(1) +
          "), square it, and add the squares. Total = " +
          g(0)
        );
      case "varS":
        return (
          "Sample: " +
          g(0) +
          " divided by " +
          g(1) +
          " = variance " +
          g(2) +
          ". Its square root, the standard deviation, is " +
          g(3)
        );
      case "varP":
        return (
          "Population: " +
          g(0) +
          " divided by " +
          g(1) +
          " = variance " +
          g(2) +
          ". Its square root, the standard deviation, is " +
          g(3)
        );
      case "quart":
        return (
          "Quartiles: Q1 = " +
          g(0) +
          " and Q3 = " +
          g(1) +
          ", so the interquartile range is " +
          g(2)
        );
      case "fencesNone":
        return (
          "Outlier check: numbers below " +
          g(0) +
          " or above " +
          g(1) +
          " would be flagged (1.5 times the interquartile range beyond the quartiles). None are."
        );
      case "fences":
        return (
          "Outlier check: numbers below " +
          g(0) +
          " or above " +
          g(1) +
          " are flagged (1.5 times the interquartile range beyond the quartiles). Flagged: " +
          g(2)
        );
      case "wpairs":
        return "Multiply each value by its weight: " + g(0);
      case "wsumP":
        return "Add those products: " + g(0);
      case "wsumW":
        return "Add the weights: " + g(0);
      case "wmean":
        return (
          "Weighted average: " + g(0) + " divided by " + g(1) + " = " + g(2)
        );
      default:
        return "";
    }
  },

  csvMeasure: "Measure",
  csvValue: "Value",
  csvFile: "average-results.csv",

  headEmpty: "Add some numbers to see the results",
  copied: (what: string): string => "Copied: " + what,
  copiedAll: "Copied all results",
  copyFail: "Could not copy automatically. Select the text and copy it by hand.",
  linkCopied: "Link copied. It holds your numbers in plain text.",
  linkTooLong:
    "Too many numbers for a link (limit about 1,500 characters). Copy the results instead.",
  nothingYet: "Add some numbers first.",
  pasted: "Pasted",
  pasteFail:
    "Could not read the clipboard. Press and hold in the box and choose Paste.",
  exampleLoaded: "Example loaded",
  undone: "Undone",
  cleared: "Cleared. Tap Undo to bring it back.",
  armedNote: "Tap Reset again within 5 seconds to clear the numbers.",
  downloaded: "Downloaded average-results.csv",
  sharedLoaded: "Opened from a shared link.",
  sharedBad: "That link could not be read, so it was ignored.",

  limitsTitle: "What this tool can do, and its limits",
  limits: [
    "It works out the mean, median, mode, range, quartiles, standard deviation, variance and a simple outlier check for a list of numbers, and a weighted average for value and weight pairs.",
    "Up to 5,000 numbers and 100,000 characters at a time. Anything beyond that is left out, and the page tells you.",
    "A comma separates numbers, so 1,234 is read as 1 and 234. Use a dot for decimals and leave out thousands separators.",
    "Numbers above 1,000,000,000,000 are not accepted.",
    "Results are rounded for display. The sums use ordinary computer arithmetic, so extremely tiny differences can appear in the last digits.",
    "Quartiles depend on the method you pick. It changes Q1, Q3, the interquartile range and the outlier check.",
    "The outlier check is a common rule of thumb. It does not prove a number is wrong.",
    "Sample standard deviation suits a sample taken from a larger group. Population suits a list that is the whole group.",
    "It is a checking aid, not a replacement for statistical software.",
  ],
  privacy:
    "Everything is worked out in this browser. Your numbers are never uploaded and are not saved between visits. Only your option choices are remembered.",
  savedAt: (t: string): string => "Saved in this browser at " + t,
  savedHint: "Your option choices are saved in this browser as you change them.",
  shareWarn:
    "A shared link holds your numbers in plain text. Only share it if that is fine.",
};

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
    if (pairs.length >= MAX_NUMBERS) {
      tooMany = true;
      continue;
    }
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
    pairs.push({ v, w });
  }
  return { pairs, badLines, tooMany };
}

export function fmt(x: number, dec: string): string {
  if (!Number.isFinite(x)) return "-";
  const c = Number(x.toPrecision(12));
  const rawPlaces = dec === "auto" ? 8 : Number(dec);
  const places = Number.isFinite(rawPlaces)
    ? Math.min(100, Math.max(0, Math.round(rawPlaces)))
    : 8;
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
    return '"' + s.replace(/"/g, '""') + '"';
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
    if (typeof o !== "object" || o === null) return bad;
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

export const averageCalculatorTool: ToolDefinition = {
  slug: "average-calculator",
  name: "Average Calculator",
  h1: "Free Average Calculator: Mean, Median, Mode and Standard Deviation",
  tagline: "Paste a list of numbers and get every average, with the working shown.",
  metaTitle: "Free Average Calculator, No Sign-Up",
  metaDescription:
    "Find the mean, median, mode, range and standard deviation of any list of numbers, plus a weighted average. Free online, no sign-up.",
  category: "math-calculators",
  icon: "trending-up",
  keywords: [
    "average calculator",
    "mean median mode calculator",
    "standard deviation calculator",
    "weighted average calculator",
    "range calculator",
    "quartile calculator",
    "variance calculator",
    "find the average of numbers",
    "outlier calculator",
  ],
  intro:
    "This free average calculator works out the mean, median and mode of any list of numbers, together with the range, quartiles, standard deviation, variance and a simple outlier check. Paste a column from a spreadsheet or type numbers separated by spaces or commas, and the answers appear straight away with the working written out underneath, so you can follow every step. A second tab handles a weighted average, where some values count for more than others. Everything runs online in your browser with no sign-up, and the numbers you type are never sent anywhere.",
  howTo: [
    "Choose the Mean, median, mode tab for a plain list, or Weighted average if each number has its own weight.",
    "Type or paste your numbers into the box. Separate them with spaces, commas, semicolons or new lines, and use a dot for decimals.",
    "Read the three large tiles for the mean, median and mode, then scroll down for the range, quartiles and standard deviation.",
    "Change the decimal places or the quartile method if you need to match a textbook or a spreadsheet.",
    "Open the working to see each step, then copy one result, copy everything, download a CSV file, or copy a link to the same numbers.",
  ],
  sections: [
    {
      heading: "What you get from one list of numbers",
      paragraphs: [
        "Most people arrive wanting one figure, usually the mean. A list of numbers can say much more, so the page shows the whole picture at once: how many numbers there are, their sum, the mean, the median, the mode, the smallest and largest values and the range between them.",
        "Below those come the lower and upper quartiles, the interquartile range, two kinds of standard deviation and variance, and a short list of values that sit unusually far from the rest. Each row has its own Copy button, and a working section explains how every figure was reached.",
      ],
    },
    {
      heading: "Mean, median or mode: which one fits",
      paragraphs: [
        "The mean adds everything up and divides by the count. It uses every value, which is useful, but one very large or very small number can drag it away from what feels typical.",
        "The median is the middle value once the list is in order. It barely moves when one number is extreme, which is why it is often used for things like house prices or waiting times. The mode is the value that appears most often, and a list can have more than one mode or none at all. Seeing all three side by side shows quickly whether a list is evenly spread or lopsided.",
      ],
    },
    {
      heading: "Sample or population standard deviation",
      paragraphs: [
        "Standard deviation describes how spread out the numbers are. The population version divides by the count and fits a list that contains everyone or everything you care about. The sample version divides by one less than the count and fits a list that is only a sample taken from a larger group.",
        "This page shows both so you can pick the one your course, report or spreadsheet formula expects. If you are unsure, the sample figure is the usual choice for survey or experiment data.",
      ],
    },
    {
      heading: "How a weighted average works",
      paragraphs: [
        "In a weighted average each value is multiplied by its weight, those products are added, and the total is divided by the sum of the weights. A value with a bigger weight pulls the answer toward itself.",
        "Weights can be plain numbers or end with a percent sign, and they do not have to add up to 100. The page also shows the plain average with the weights ignored, so you can see how much the weighting changes the answer.",
      ],
    },
    {
      heading: "A worked example you can check",
      paragraphs: [
        "Take the list 2, 4, 4, 4, 5, 5, 7, 9. The eight numbers add up to 40, so the mean is 5. The two middle values are 4 and 5, which makes the median 4.5, and the mode is 4. The population standard deviation is 2, while the sample figure is about 2.138.",
        "The same list shows why the quartile method matters. Median of halves gives an upper quartile of 6, but Excel style gives 5.5. The lower quartile is 4 either way.",
        "For a weighted example, suppose scores of 85, 90 and 70 carry weights of 30%, 20% and 50%. The weighted average is 78.5, while the plain average is about 81.67, because the lowest score carries the most weight.",
      ],
    },
  ],
  faqs: [
    {
      q: "Is the average the same as the mean?",
      a: "In everyday use, yes: add the numbers and divide by how many there are. Strictly, the median and the mode are also kinds of average, which is why all three are shown together.",
    },
    {
      q: "What happens if two numbers appear equally often?",
      a: "Then the list has more than one mode and all of them are shown, separated by commas. If every number appears only once, the page says there is no mode.",
    },
    {
      q: "Why does my spreadsheet show a different quartile?",
      a: "There is more than one accepted way to work out quartiles. Switch between Median of halves and Excel style to see both results, then use the one that matches your source.",
    },
    {
      q: "Which standard deviation should I use?",
      a: "Use the sample figure when your numbers are a sample from a bigger group, and the population figure when your list is the whole group. Both are listed so you can choose.",
    },
    {
      q: "How does the outlier check decide?",
      a: "It flags values more than 1.5 times the interquartile range below the lower quartile or above the upper quartile. It is a common rule of thumb and needs at least four numbers. A flagged value is worth a second look, not proof of a mistake.",
    },
    {
      q: "Can I paste numbers that have thousands separators?",
      a: "Not directly. A comma is treated as a separator between numbers, so 1,234 becomes 1 and 234. Remove the separators first and use a dot for decimals.",
    },
    {
      q: "Do the weights have to add up to 100?",
      a: "No. The calculation divides by the total of the weights, so any non-negative weights work, as long as they do not all equal zero. A weight may end with a percent sign.",
    },
    {
      q: "Are my numbers stored or sent anywhere?",
      a: "No. The work happens in your browser and your numbers are not saved between visits. A link made with Copy link carries the numbers in plain text, so share it only when that is fine.",
    },
    {
      q: "How many numbers can I enter?",
      a: "Up to 5,000 numbers and 100,000 characters at once. If you go over, the extra entries are left out and a message tells you so.",
    },
  ],
  features: [
    "Mean, median and mode in three large tiles",
    "Range, smallest and largest values",
    "Lower and upper quartiles with two methods",
    "Sample and population standard deviation and variance",
    "Simple outlier check",
    "Weighted average with a plain-average comparison",
    "Step-by-step working for every result",
    "Copy one row, copy all, download CSV or copy a link",
    "No sign-up, no upload, free forever",
  ],
  schemaType: "WebApplication",
  related: [
    "percentage-calculator",
    "scientific-calculator",
    "fraction-calculator",
    "chart-maker",
    "gpa-calculator",
    "compound-interest-calculator",
  ],
  datePublished: "2026-12-26",
  dateModified: "2027-01-02",
};

export default averageCalculatorTool;
