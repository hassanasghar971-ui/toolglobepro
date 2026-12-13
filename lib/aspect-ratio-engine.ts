export interface Pair {
  w: number;
  h: number;
}

export interface Ratio {
  id: string;
  w: number;
  h: number;
}

export interface Paper {
  id: string;
  name: string;
  wmm: number;
  hmm: number;
}

export interface SizePreset {
  id: string;
  w: number;
  h: number;
}

export interface ScreenPreset {
  id: string;
  diag: number;
  w: number;
  h: number;
}

export interface Closest {
  id: string;
  diff: number;
}

export interface Form {
  tab: string;
  w1: string;
  h1: string;
  solve: string;
  w2: string;
  h2: string;
  cw: string;
  ch: string;
  tw: string;
  th: string;
  printMode: string;
  paperId: string;
  landscape: string;
  unit: string;
  cuw: string;
  cuh: string;
  dpi: string;
  pxw: string;
  pxh: string;
  pxdpi: string;
  diag: string;
  diagUnit: string;
  sw: string;
  sh: string;
}

export interface RatioCalc {
  problem: string;
  hasRatio: boolean;
  hasNew: boolean;
  w: number;
  h: number;
  simple: Pair;
  decimal: number;
  orientation: string;
  closestId: string;
  closestDiff: number;
  megapixels: number;
  newW: number;
  newH: number;
  newWr: number;
  newHr: number;
  scale: number;
  css: string;
  padding: string;
}

export interface CropCalc {
  problem: string;
  same: boolean;
  w: number;
  h: number;
  cropW: number;
  cropH: number;
  offX: number;
  offY: number;
  cropExact: boolean;
  padW: number;
  padH: number;
  padLeft: number;
  padRight: number;
  padTop: number;
  padBottom: number;
  padExact: boolean;
}

export interface DpiRow {
  dpi: number;
  w: number;
  h: number;
}

export interface PrintCalc {
  problem: string;
  name: string;
  dpi: number;
  wMm: number;
  hMm: number;
  wCm: number;
  hCm: number;
  wIn: number;
  hIn: number;
  wPx: number;
  hPx: number;
  rows: DpiRow[];
}

export interface SizeRow {
  dpi: number;
  wIn: number;
  hIn: number;
  wCm: number;
  hCm: number;
}

export interface PixelsCalc {
  problem: string;
  dpi: number;
  wIn: number;
  hIn: number;
  wCm: number;
  hCm: number;
  wMm: number;
  hMm: number;
  quality: string;
  fits: string[];
  rows: SizeRow[];
}

export interface ScreenCalc {
  problem: string;
  ppi: number;
  wIn: number;
  hIn: number;
  wCm: number;
  hCm: number;
  pitchMm: number;
  totalPx: number;
  megapixels: number;
  ratio: Pair;
  closestId: string;
  closestDiff: number;
}

export interface AllCalc {
  ratio: RatioCalc;
  crop: CropCalc;
  paper: PrintCalc;
  pixels: PixelsCalc;
  screen: ScreenCalc;
}

export const SETTINGS_KEY = "tgp-aspect-ratio-settings";
export const MIN_VALUE = 0.0001;
export const MAX_VALUE = 1000000;
export const MAX_DPI = 2400;
export const MAX_DECIMALS = 4;

export const TAB_IDS: string[] = ["ratio", "crop", "print", "screen"];
export const SOLVE_IDS: string[] = ["height", "width"];
export const PRINT_MODE_IDS: string[] = ["paper", "pixels"];
export const UNIT_IDS: string[] = ["mm", "cm", "in"];
export const DIAG_UNIT_IDS: string[] = ["in", "cm"];
export const DPI_CHOICES: number[] = [72, 96, 150, 300, 600];

export const COMMON_RATIOS: Ratio[] = [
  { id: "1:1", w: 1, h: 1 },
  { id: "5:4", w: 5, h: 4 },
  { id: "4:3", w: 4, h: 3 },
  { id: "3:2", w: 3, h: 2 },
  { id: "16:10", w: 16, h: 10 },
  { id: "16:9", w: 16, h: 9 },
  { id: "21:9", w: 21, h: 9 },
  { id: "2:1", w: 2, h: 1 },
  { id: "4:5", w: 4, h: 5 },
  { id: "3:4", w: 3, h: 4 },
  { id: "2:3", w: 2, h: 3 },
  { id: "9:16", w: 9, h: 16 },
];

export const PAPERS: Paper[] = [
  { id: "a0", name: "A0", wmm: 841, hmm: 1189 },
  { id: "a1", name: "A1", wmm: 594, hmm: 841 },
  { id: "a2", name: "A2", wmm: 420, hmm: 594 },
  { id: "a3", name: "A3", wmm: 297, hmm: 420 },
  { id: "a4", name: "A4", wmm: 210, hmm: 297 },
  { id: "a5", name: "A5", wmm: 148, hmm: 210 },
  { id: "a6", name: "A6", wmm: 105, hmm: 148 },
  { id: "a7", name: "A7", wmm: 74, hmm: 105 },
  { id: "b4", name: "B4", wmm: 250, hmm: 353 },
  { id: "b5", name: "B5", wmm: 176, hmm: 250 },
  { id: "letter", name: "US Letter", wmm: 215.9, hmm: 279.4 },
  { id: "legal", name: "US Legal", wmm: 215.9, hmm: 355.6 },
  { id: "tabloid", name: "Tabloid", wmm: 279.4, hmm: 431.8 },
  { id: "executive", name: "Executive", wmm: 184.15, hmm: 266.7 },
  { id: "photo4x6", name: "4 x 6 in photo", wmm: 101.6, hmm: 152.4 },
  { id: "photo5x7", name: "5 x 7 in photo", wmm: 127, hmm: 177.8 },
  { id: "photo8x10", name: "8 x 10 in photo", wmm: 203.2, hmm: 254 },
  { id: "card", name: "US business card", wmm: 50.8, hmm: 88.9 },
];

export const SIZE_PRESETS: SizePreset[] = [
  { id: "hd", w: 1280, h: 720 },
  { id: "fullhd", w: 1920, h: 1080 },
  { id: "qhd", w: 2560, h: 1440 },
  { id: "uhd4k", w: 3840, h: 2160 },
  { id: "square", w: 1080, h: 1080 },
  { id: "igPortrait", w: 1080, h: 1350 },
  { id: "vertical", w: 1080, h: 1920 },
  { id: "ultrawide", w: 2560, h: 1080 },
];

export const SCREEN_PRESETS: ScreenPreset[] = [
  { id: "monitor24", diag: 24, w: 1920, h: 1080 },
  { id: "monitor27", diag: 27, w: 2560, h: 1440 },
  { id: "monitor27uhd", diag: 27, w: 3840, h: 2160 },
  { id: "laptop156", diag: 15.6, w: 1920, h: 1080 },
  { id: "phone65", diag: 6.5, w: 1080, h: 2400 },
  { id: "tv55", diag: 55, w: 3840, h: 2160 },
];

export function defaultForm(): Form {
  return {
    tab: "ratio",
    w1: "1920",
    h1: "1080",
    solve: "height",
    w2: "1280",
    h2: "720",
    cw: "4000",
    ch: "3000",
    tw: "16",
    th: "9",
    printMode: "paper",
    paperId: "a4",
    landscape: "no",
    unit: "mm",
    cuw: "210",
    cuh: "297",
    dpi: "300",
    pxw: "3000",
    pxh: "2000",
    pxdpi: "300",
    diag: "27",
    diagUnit: "in",
    sw: "2560",
    sh: "1440",
  };
}

export function loadForm(): Form {
  const base = defaultForm();
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (raw === null) return base;
    const data = JSON.parse(raw) as { [key: string]: unknown };
    const out = { ...base } as unknown as { [key: string]: string };
    for (const key of Object.keys(base)) {
      const v = data[key];
      if (typeof v === "string") out[key] = v;
    }
    if (!TAB_IDS.includes(out.tab ?? "")) out.tab = base.tab;
    if (!SOLVE_IDS.includes(out.solve ?? "")) out.solve = base.solve;
    if (!PRINT_MODE_IDS.includes(out.printMode ?? "")) out.printMode = base.printMode;
    if (!UNIT_IDS.includes(out.unit ?? "")) out.unit = base.unit;
    if (!DIAG_UNIT_IDS.includes(out.diagUnit ?? "")) out.diagUnit = base.diagUnit;
    if (!["yes", "no"].includes(out.landscape ?? "")) out.landscape = base.landscape;
    const pid = out.paperId ?? "";
    if (pid !== "custom" && PAPERS.find((p) => p.id === pid) === undefined) {
      out.paperId = base.paperId;
    }
    return out as unknown as Form;
  } catch {
    return base;
  }
}

export function saveForm(form: Form): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(form));
  } catch {
    return;
  }
}

export function clearForm(): void {
  try {
    window.localStorage.removeItem(SETTINGS_KEY);
  } catch {
    return;
  }
}

export function toAsciiDigits(text: string): string {
  let out = "";
  for (const ch of Array.from(text)) {
    const code = ch.codePointAt(0) ?? 0;
    if (code >= 0x660 && code <= 0x669) {
      out += String(code - 0x660);
    } else if (code >= 0x6f0 && code <= 0x6f9) {
      out += String(code - 0x6f0);
    } else {
      out += ch;
    }
  }
  return out;
}

export function parseNumber(text: string): number {
  let s = toAsciiDigits(text)
    .replace(/[\s\u00A0\u2009']/g, "")
    .replace(/\u066B/g, ".");
  if (s.length === 0) return NaN;
  if (s.includes(",")) {
    if (s.includes(".")) {
      s = s.replace(/,/g, "");
    } else if (/^\d{1,3}(,\d{3})+$/.test(s)) {
      s = s.replace(/,/g, "");
    } else {
      s = s.replace(/,/g, ".");
    }
  }
  if (!/^\d*\.?\d+$/.test(s)) return NaN;
  return Number(s);
}

export function checkField(text: string): string {
  if (text.trim() === "") return "empty";
  const n = parseNumber(text);
  if (!Number.isFinite(n)) return "bad";
  if (n < MIN_VALUE) return "range";
  if (n > MAX_VALUE) return "range";
  return "";
}

export function checkDpi(text: string): string {
  if (text.trim() === "") return "empty";
  const n = parseNumber(text);
  if (!Number.isFinite(n)) return "bad";
  if (n < 1) return "dpi";
  if (n > MAX_DPI) return "dpi";
  return "";
}

export function firstProblem(values: string[]): string {
  let worst = "";
  for (const v of values) {
    const p = checkField(v);
    if (["bad", "range"].includes(p)) return p;
    if (p === "empty" && worst === "") worst = p;
  }
  return worst;
}

export function snap(n: number): number {
  return Math.round(n * 1000000) / 1000000;
}

export function formatNumber(n: number, max: number): string {
  if (!Number.isFinite(n)) return "";
  return n.toLocaleString("en-US", { maximumFractionDigits: max, useGrouping: false });
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y > 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

export function decimalsOf(n: number): number {
  const text = n.toFixed(MAX_DECIMALS).replace(/0+$/, "");
  const dot = text.indexOf(".");
  if (dot < 0) return 0;
  return text.length - dot - 1;
}

export function simplify(w: number, h: number): Pair {
  const k = Math.max(decimalsOf(w), decimalsOf(h));
  const f = Math.pow(10, k);
  const a = Math.round(w * f);
  const b = Math.round(h * f);
  const g = gcd(a, b);
  if (g === 0) return { w: a, h: b };
  return { w: a / g, h: b / g };
}

export function orientationOf(w: number, h: number): string {
  if (w === h) return "square";
  return w > h ? "landscape" : "portrait";
}

export function closestRatio(decimal: number): Closest {
  let bestId = "1:1";
  let bestDiff = Infinity;
  for (const r of COMMON_RATIOS) {
    const target = r.w / r.h;
    const diff = (Math.abs(decimal - target) / target) * 100;
    if (diff < bestDiff) {
      bestDiff = diff;
      bestId = r.id;
    }
  }
  return { id: bestId, diff: bestDiff };
}

export function mmToPx(mm: number, dpi: number): number {
  return Math.round(snap((mm / 25.4) * dpi));
}

export function toMm(value: number, unit: string): number {
  if (unit === "in") return value * 25.4;
  if (unit === "cm") return value * 10;
  return value;
}

export function qualityOf(dpi: number): string {
  if (dpi >= 300) return "sharp";
  if (dpi >= 200) return "good";
  if (dpi >= 150) return "fair";
  return "soft";
}

export function paperFits(pxW: number, pxH: number, dpi: number): string[] {
  const big = Math.max(pxW, pxH);
  const small = Math.min(pxW, pxH);
  const out: string[] = [];
  for (const p of PAPERS) {
    const a = mmToPx(Math.max(p.wmm, p.hmm), dpi);
    const b = mmToPx(Math.min(p.wmm, p.hmm), dpi);
    if (a <= big && b <= small) out.push(p.name);
  }
  return out;
}

export function emptyRatio(problem: string): RatioCalc {
  return {
    problem,
    hasRatio: false,
    hasNew: false,
    w: 0,
    h: 0,
    simple: { w: 0, h: 0 },
    decimal: 0,
    orientation: "",
    closestId: "",
    closestDiff: 0,
    megapixels: 0,
    newW: 0,
    newH: 0,
    newWr: 0,
    newHr: 0,
    scale: 0,
    css: "",
    padding: "",
  };
}

export function computeRatio(f: Form): RatioCalc {
  const known = f.solve === "height" ? f.w2 : f.h2;
  const origProblem = firstProblem([f.w1, f.h1]);
  if (origProblem !== "") return emptyRatio(origProblem);
  const w = parseNumber(f.w1);
  const h = parseNumber(f.h1);
  const simple = simplify(w, h);
  const decimal = w / h;
  const near = closestRatio(decimal);
  const out = emptyRatio("");
  out.hasRatio = true;
  out.w = w;
  out.h = h;
  out.simple = simple;
  out.decimal = decimal;
  out.orientation = orientationOf(w, h);
  out.closestId = near.id;
  out.closestDiff = near.diff;
  out.megapixels = (w * h) / 1000000;
  out.css = "aspect-ratio: " + simple.w + " / " + simple.h + ";";
  out.padding = formatNumber((simple.h / simple.w) * 100, 4) + "%";
  const newProblem = checkField(known);
  out.problem = newProblem;
  if (newProblem !== "") return out;
  const value = parseNumber(known);
  let nw = 0;
  let nh = 0;
  if (f.solve === "height") {
    nw = value;
    nh = snap((value * h) / w);
  } else {
    nh = value;
    nw = snap((value * w) / h);
  }
  out.hasNew = true;
  out.newW = nw;
  out.newH = nh;
  out.newWr = Math.round(nw);
  out.newHr = Math.round(nh);
  out.scale = snap((nw / w) * 100);
  return out;
}

export function emptyCrop(problem: string): CropCalc {
  return {
    problem,
    same: false,
    w: 0,
    h: 0,
    cropW: 0,
    cropH: 0,
    offX: 0,
    offY: 0,
    cropExact: true,
    padW: 0,
    padH: 0,
    padLeft: 0,
    padRight: 0,
    padTop: 0,
    padBottom: 0,
    padExact: true,
  };
}

export function computeCrop(f: Form): CropCalc {
  const problem = firstProblem([f.cw, f.ch, f.tw, f.th]);
  if (problem !== "") return emptyCrop(problem);
  const w = parseNumber(f.cw);
  const h = parseNumber(f.ch);
  if (!Number.isInteger(w)) return emptyCrop("whole");
  if (!Number.isInteger(h)) return emptyCrop("whole");
  const tw = parseNumber(f.tw);
  const th = parseNumber(f.th);
  const same = Math.abs(w * th - h * tw) / (h * tw) < 0.000001;
  let rawCw = w;
  let rawCh = h;
  let rawPw = w;
  let rawPh = h;
  if (w * th > h * tw) {
    rawCw = (h * tw) / th;
    rawPh = (w * th) / tw;
  } else {
    rawCh = (w * th) / tw;
    rawPw = (h * tw) / th;
  }
  const cropW = Math.max(1, Math.floor(snap(rawCw)));
  const cropH = Math.max(1, Math.floor(snap(rawCh)));
  const padW = Math.max(w, Math.ceil(snap(rawPw)));
  const padH = Math.max(h, Math.ceil(snap(rawPh)));
  const offX = Math.floor((w - cropW) / 2);
  const offY = Math.floor((h - cropH) / 2);
  const dx = padW - w;
  const dy = padH - h;
  const padLeft = Math.floor(dx / 2);
  const padTop = Math.floor(dy / 2);
  return {
    problem: "",
    same,
    w,
    h,
    cropW,
    cropH,
    offX,
    offY,
    cropExact: snap(rawCw) === cropW && snap(rawCh) === cropH,
    padW,
    padH,
    padLeft,
    padRight: dx - padLeft,
    padTop,
    padBottom: dy - padTop,
    padExact: snap(rawPw) === padW && snap(rawPh) === padH,
  };
}

export function emptyPrint(problem: string): PrintCalc {
  return {
    problem,
    name: "",
    dpi: 0,
    wMm: 0,
    hMm: 0,
    wCm: 0,
    hCm: 0,
    wIn: 0,
    hIn: 0,
    wPx: 0,
    hPx: 0,
    rows: [],
  };
}

export function computePrint(f: Form): PrintCalc {
  const dpiProblem = checkDpi(f.dpi);
  if (dpiProblem !== "") return emptyPrint(dpiProblem);
  let wMm = 0;
  let hMm = 0;
  let name = "";
  if (f.paperId === "custom") {
    const p = firstProblem([f.cuw, f.cuh]);
    if (p !== "") return emptyPrint(p);
    wMm = toMm(parseNumber(f.cuw), f.unit);
    hMm = toMm(parseNumber(f.cuh), f.unit);
  } else {
    const paper = PAPERS.find((x) => x.id === f.paperId);
    if (paper === undefined) return emptyPrint("paper");
    wMm = paper.wmm;
    hMm = paper.hmm;
    name = paper.name;
  }
  if (f.landscape === "yes") {
    const t = wMm;
    wMm = hMm;
    hMm = t;
  }
  const dpi = parseNumber(f.dpi);
  const rows: DpiRow[] = DPI_CHOICES.map((d) => ({
    dpi: d,
    w: mmToPx(wMm, d),
    h: mmToPx(hMm, d),
  }));
  return {
    problem: "",
    name,
    dpi,
    wMm,
    hMm,
    wCm: wMm / 10,
    hCm: hMm / 10,
    wIn: wMm / 25.4,
    hIn: hMm / 25.4,
    wPx: mmToPx(wMm, dpi),
    hPx: mmToPx(hMm, dpi),
    rows,
  };
}

export function emptyPixels(problem: string): PixelsCalc {
  return {
    problem,
    dpi: 0,
    wIn: 0,
    hIn: 0,
    wCm: 0,
    hCm: 0,
    wMm: 0,
    hMm: 0,
    quality: "",
    fits: [],
    rows: [],
  };
}

export function computePixels(f: Form): PixelsCalc {
  const p = firstProblem([f.pxw, f.pxh]);
  if (p !== "") return emptyPixels(p);
  const d = checkDpi(f.pxdpi);
  if (d !== "") return emptyPixels(d);
  const w = parseNumber(f.pxw);
  const h = parseNumber(f.pxh);
  const dpi = parseNumber(f.pxdpi);
  const rows: SizeRow[] = DPI_CHOICES.map((x) => ({
    dpi: x,
    wIn: w / x,
    hIn: h / x,
    wCm: (w / x) * 2.54,
    hCm: (h / x) * 2.54,
  }));
  return {
    problem: "",
    dpi,
    wIn: w / dpi,
    hIn: h / dpi,
    wCm: (w / dpi) * 2.54,
    hCm: (h / dpi) * 2.54,
    wMm: (w / dpi) * 25.4,
    hMm: (h / dpi) * 25.4,
    quality: qualityOf(dpi),
    fits: paperFits(w, h, dpi),
    rows,
  };
}

export function emptyScreen(problem: string): ScreenCalc {
  return {
    problem,
    ppi: 0,
    wIn: 0,
    hIn: 0,
    wCm: 0,
    hCm: 0,
    pitchMm: 0,
    totalPx: 0,
    megapixels: 0,
    ratio: { w: 0, h: 0 },
    closestId: "",
    closestDiff: 0,
  };
}

export function computeScreen(f: Form): ScreenCalc {
  const p = firstProblem([f.diag, f.sw, f.sh]);
  if (p !== "") return emptyScreen(p);
  const diagRaw = parseNumber(f.diag);
  const diagIn = f.diagUnit === "cm" ? diagRaw / 2.54 : diagRaw;
  const wpx = parseNumber(f.sw);
  const hpx = parseNumber(f.sh);
  const diagPx = Math.sqrt(wpx * wpx + hpx * hpx);
  const ppi = diagPx / diagIn;
  const wIn = (diagIn * wpx) / diagPx;
  const hIn = (diagIn * hpx) / diagPx;
  const near = closestRatio(wpx / hpx);
  return {
    problem: "",
    ppi,
    wIn,
    hIn,
    wCm: wIn * 2.54,
    hCm: hIn * 2.54,
    pitchMm: 25.4 / ppi,
    totalPx: wpx * hpx,
    megapixels: (wpx * hpx) / 1000000,
    ratio: simplify(wpx, hpx),
    closestId: near.id,
    closestDiff: near.diff,
  };
}

export function computeAll(f: Form): AllCalc {
  return {
    ratio: computeRatio(f),
    crop: computeCrop(f),
    paper: computePrint(f),
    pixels: computePixels(f),
    screen: computeScreen(f),
  };
}
