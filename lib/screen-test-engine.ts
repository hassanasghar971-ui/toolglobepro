export const TAB_KEYS: string[] = ["colours", "greys", "touch", "refresh"];
export const CELL_KEYS: string[] = ["small", "medium", "large"];
export const CELL_SIZES: Record<string, number> = { small: 40, medium: 64, large: 96 };
export const MEASURE_MS = 2000;
export const COMMON_RATES: number[] = [24, 30, 48, 50, 60, 72, 75, 90, 120, 144, 165, 240];

export interface Settings {
  tab: string;
  cell: string;
  extra: boolean;
  full: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  tab: "colours",
  cell: "medium",
  extra: false,
  full: true,
};

export function mergeSettings(raw: unknown): Settings {
  const out: Settings = { ...DEFAULT_SETTINGS };
  if (typeof raw !== "object") return out;
  if (raw === null) return out;
  const r = raw as Partial<Settings>;
  if (typeof r.tab === "string") {
    if (TAB_KEYS.indexOf(r.tab) >= 0) out.tab = r.tab;
  }
  if (typeof r.cell === "string") {
    if (CELL_KEYS.indexOf(r.cell) >= 0) out.cell = r.cell;
  }
  if (typeof r.extra === "boolean") out.extra = r.extra;
  if (typeof r.full === "boolean") out.full = r.full;
  return out;
}

export interface ScreenDef {
  id: string;
  kind: string;
  color: string;
  values: number[];
}

export function pad2(n: number): string {
  return n < 10 ? "0" + n : String(n);
}

export function hex2(n: number): string {
  const v = Math.max(0, Math.min(255, Math.round(n)));
  const s = v.toString(16);
  return s.length < 2 ? "0" + s : s;
}

export function greyHex(n: number): string {
  const h = hex2(n);
  return "#" + h + h + h;
}

function seq(start: number, step: number, count: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < count; i++) out.push(start + i * step);
  return out;
}

export function colourScreens(extra: boolean): ScreenDef[] {
  const base: ScreenDef[] = [
    { id: "black", kind: "solid", color: "#000000", values: [] },
    { id: "white", kind: "solid", color: "#ffffff", values: [] },
    { id: "red", kind: "solid", color: "#ff0000", values: [] },
    { id: "green", kind: "solid", color: "#00ff00", values: [] },
    { id: "blue", kind: "solid", color: "#0000ff", values: [] },
  ];
  if (!extra) return base;
  return base.concat([
    { id: "yellow", kind: "solid", color: "#ffff00", values: [] },
    { id: "cyan", kind: "solid", color: "#00ffff", values: [] },
    { id: "magenta", kind: "solid", color: "#ff00ff", values: [] },
  ]);
}

export function greyScreens(): ScreenDef[] {
  return [
    { id: "bars16", kind: "bars", color: "", values: seq(0, 17, 16) },
    { id: "dark16", kind: "bars", color: "", values: seq(0, 2, 16) },
    { id: "light16", kind: "bars", color: "", values: seq(225, 2, 16) },
    { id: "ramp", kind: "ramp", color: "", values: [] },
  ];
}

/* index n (one past the last screen) is the "Finished" card */
export function stepIndex(current: number, dir: number, count: number): number {
  const next = current + (dir < 0 ? -1 : 1);
  return Math.max(0, Math.min(count, next));
}

export function isBackTap(x: number, width: number): boolean {
  if (width <= 0) return false;
  return x < width * 0.25;
}

export function percentOf(part: number, whole: number): number {
  if (whole <= 0) return 0;
  return Math.floor((100 * part) / whole);
}

export interface Grid {
  w: number;
  h: number;
  cols: number;
  rows: number;
  cw: number;
  ch: number;
  total: number;
}

export function makeGrid(w: number, h: number, cell: number): Grid {
  const width = Math.max(1, w);
  const height = Math.max(1, h);
  const c = Math.max(8, cell);
  const cols = Math.max(1, Math.ceil(width / c));
  const rows = Math.max(1, Math.ceil(height / c));
  return {
    w: width,
    h: height,
    cols,
    rows,
    cw: width / cols,
    ch: height / rows,
    total: cols * rows,
  };
}

export function cellIndexAt(x: number, y: number, g: Grid): number {
  if (x < 0) return -1;
  if (y < 0) return -1;
  if (x > g.w) return -1;
  if (y > g.h) return -1;
  const col = Math.min(g.cols - 1, Math.floor(x / g.cw));
  const row = Math.min(g.rows - 1, Math.floor(y / g.ch));
  return row * g.cols + col;
}

export function cellsOnSegment(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  g: Grid,
): number[] {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const step = Math.max(1, Math.min(g.cw, g.ch) / 2);
  const n = Math.max(1, Math.ceil(dist / step));
  const out: number[] = [];
  const seen: Record<number, boolean> = {};
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const idx = cellIndexAt(x0 + dx * t, y0 + dy * t, g);
    if (idx >= 0) {
      if (!seen[idx]) {
        seen[idx] = true;
        out.push(idx);
      }
    }
  }
  return out;
}

export interface RefreshResult {
  ok: boolean;
  frames: number;
  medianMs: number;
  slowestMs: number;
  hz: number;
  shown: number;
  snapped: boolean;
}

export const EMPTY_REFRESH: RefreshResult = {
  ok: false,
  frames: 0,
  medianMs: 0,
  slowestMs: 0,
  hz: 0,
  shown: 0,
  snapped: false,
};

export function estimateRefresh(stamps: number[]): RefreshResult {
  const deltas: number[] = [];
  for (let i = 1; i < stamps.length; i++) {
    const d = (stamps[i] ?? 0) - (stamps[i - 1] ?? 0);
    if (d > 0) deltas.push(d);
  }
  const usable = deltas.length > 20 ? deltas.slice(5) : deltas;
  if (usable.length < 10) return { ...EMPTY_REFRESH, frames: stamps.length };
  const sorted = usable.slice().sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median =
    sorted.length % 2 === 1
      ? (sorted[mid] ?? 0)
      : ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
  const slowest = sorted[sorted.length - 1] ?? 0;
  if (median < 2) return { ...EMPTY_REFRESH, frames: stamps.length };
  const hz = Math.round((1000 / median) * 10) / 10;
  let best = 0;
  let bestDiff = 1000000;
  for (const c of COMMON_RATES) {
    const d = Math.abs(c - hz);
    if (d < bestDiff) {
      bestDiff = d;
      best = c;
    }
  }
  const snapped = best > 0 && bestDiff / best <= 0.04;
  return {
    ok: true,
    frames: stamps.length,
    medianMs: Math.round(median * 10) / 10,
    slowestMs: Math.round(slowest * 10) / 10,
    hz,
    shown: snapped ? best : Math.round(hz),
    snapped,
  };
}
