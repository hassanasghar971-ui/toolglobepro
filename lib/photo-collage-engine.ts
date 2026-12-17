export const MAX_PHOTOS = 12;
export const MAX_FILE_BYTES = 40000000;
export const MAX_SIDE = 2000;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Layout {​lib/photo-collage-engine.ts
  id: string;
  count: number;
  cells: number[][];
}

export interface Aspect {
  id: string;
  w: number;
  h: number;
}

export interface Look {
  layout: string;
  aspect: string;
  gap: number;
  pad: number;
  radius: number;
  bg: string;
  fmt: string;
  big: boolean;
}

export interface Photo {
  id: number;
  name: string;
  zoom: number;
  sx: number;
  sy: number;
  rot: number;
}

export interface SrcRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

function gridCells(cols: number, rows: number): number[][] {
  const out: number[][] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      out.push([c / cols, r / rows, 1 / cols, 1 / rows]);
    }
  }
  return out;
}

const FIRST_LAYOUT: Layout = { id: "one", count: 1, cells: [[0, 0, 1, 1]] };

export const LAYOUTS: Layout[] = [
  FIRST_LAYOUT,
  { id: "two-side", count: 2, cells: [[0, 0, 0.5, 1], [0.5, 0, 0.5, 1]] },
  { id: "two-stack", count: 2, cells: [[0, 0, 1, 0.5], [0, 0.5, 1, 0.5]] },
  { id: "three-row", count: 3, cells: gridCells(3, 1) },
  { id: "three-column", count: 3, cells: gridCells(1, 3) },
  {
    id: "three-left",
    count: 3,
    cells: [[0, 0, 2 / 3, 1], [2 / 3, 0, 1 / 3, 0.5], [2 / 3, 0.5, 1 / 3, 0.5]],
  },
  {
    id: "three-top",
    count: 3,
    cells: [[0, 0, 1, 2 / 3], [0, 2 / 3, 0.5, 1 / 3], [0.5, 2 / 3, 0.5, 1 / 3]],
  },
  { id: "four-grid", count: 4, cells: gridCells(2, 2) },
  {
    id: "four-top",
    count: 4,
    cells: [
      [0, 0, 1, 2 / 3],
      [0, 2 / 3, 1 / 3, 1 / 3],
      [1 / 3, 2 / 3, 1 / 3, 1 / 3],
      [2 / 3, 2 / 3, 1 / 3, 1 / 3],
    ],
  },
  {
    id: "four-left",
    count: 4,
    cells: [
      [0, 0, 0.6, 1],
      [0.6, 0, 0.4, 1 / 3],
      [0.6, 1 / 3, 0.4, 1 / 3],
      [0.6, 2 / 3, 0.4, 1 / 3],
    ],
  },
  {
    id: "five-mix",
    count: 5,
    cells: [
      [0, 0, 0.5, 0.5],
      [0.5, 0, 0.5, 0.5],
      [0, 0.5, 1 / 3, 0.5],
      [1 / 3, 0.5, 1 / 3, 0.5],
      [2 / 3, 0.5, 1 / 3, 0.5],
    ],
  },
  { id: "six-wide", count: 6, cells: gridCells(3, 2) },
  { id: "six-tall", count: 6, cells: gridCells(2, 3) },
  { id: "eight-grid", count: 8, cells: gridCells(4, 2) },
  { id: "nine-grid", count: 9, cells: gridCells(3, 3) },
  { id: "twelve-grid", count: 12, cells: gridCells(3, 4) },
];

const FIRST_ASPECT: Aspect = { id: "square", w: 1080, h: 1080 };

export const ASPECTS: Aspect[] = [
  FIRST_ASPECT,
  { id: "portrait", w: 1080, h: 1350 },
  { id: "story", w: 1080, h: 1920 },
  { id: "wide", w: 1920, h: 1080 },
  { id: "classic", w: 1620, h: 1080 },
  { id: "page", w: 1080, h: 1527 },
];

export const SWATCHES: string[] = [
  "#ffffff",
  "#000000",
  "#f3f4f6",
  "#0f172a",
  "#fef3c7",
  "#dcfce7",
];

export const DEFAULT_LOOK: Look = {
  layout: "four-grid",
  aspect: "square",
  gap: 12,
  pad: 12,
  radius: 0,
  bg: "#ffffff",
  fmt: "png",
  big: false,
};

export function layoutById(id: string): Layout {
  return LAYOUTS.find((l) => l.id === id) ?? FIRST_LAYOUT;
}

export function aspectById(id: string): Aspect {
  return ASPECTS.find((a) => a.id === id) ?? FIRST_ASPECT;
}

export function outputSize(aspectId: string, big: boolean): { w: number; h: number } {
  const a = aspectById(aspectId);
  const k = big ? 2 : 1;
  return { w: a.w * k, h: a.h * k };
}

export function isHex(s: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(s);
}

function num(v: unknown, lo: number, hi: number, fallback: number): number {
  if (typeof v !== "number" || !Number.isFinite(v)) return fallback;
  return Math.min(hi, Math.max(lo, v));
}

export function cleanLook(raw: Partial<Look>): Look {
  const base = DEFAULT_LOOK;
  const layout = LAYOUTS.some((l) => l.id === raw.layout) ? String(raw.layout) : base.layout;
  const aspect = ASPECTS.some((a) => a.id === raw.aspect) ? String(raw.aspect) : base.aspect;
  const bg = typeof raw.bg === "string" && isHex(raw.bg) ? raw.bg.toLowerCase() : base.bg;
  return {
    layout,
    aspect,
    gap: Math.round(num(raw.gap, 0, 60, base.gap)),
    pad: Math.round(num(raw.pad, 0, 60, base.pad)),
    radius: Math.round(num(raw.radius, 0, 80, base.radius)),
    bg,
    fmt: raw.fmt === "jpg" ? "jpg" : "png",
    big: raw.big === true,
  };
}

export function suggestLayout(count: number): string {
  const n = Math.max(1, Math.min(12, count));
  const fit = LAYOUTS.filter((l) => l.count >= n);
  const first = fit[0];
  return first ? first.id : "twelve-grid";
}

export function cellRects(
  layoutId: string,
  width: number,
  height: number,
  gap: number,
  pad: number,
): Rect[] {
  const layout = layoutById(layoutId);
  const iw = Math.max(1, width - 2 * pad);
  const ih = Math.max(1, height - 2 * pad);
  const half = gap / 2;
  const eps = 0.000001;
  const out: Rect[] = [];
  for (const cell of layout.cells) {
    const fx = cell[0] ?? 0;
    const fy = cell[1] ?? 0;
    const fw = cell[2] ?? 1;
    const fh = cell[3] ?? 1;
    const left = fx < eps ? 0 : half;
    const right = fx + fw > 1 - eps ? 0 : half;
    const top = fy < eps ? 0 : half;
    const bottom = fy + fh > 1 - eps ? 0 : half;
    const x0 = pad + fx * iw + left;
    const x1 = pad + (fx + fw) * iw - right;
    const y0 = pad + fy * ih + top;
    const y1 = pad + (fy + fh) * ih - bottom;
    out.push({ x: x0, y: y0, w: Math.max(1, x1 - x0), h: Math.max(1, y1 - y0) });
  }
  return out;
}

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

export function sourceRect(
  srcW: number,
  srcH: number,
  cellW: number,
  cellH: number,
  zoom: number,
  shiftX: number,
  shiftY: number,
  rot: number,
): SrcRect {
  const turn = ((Math.round(rot) % 4) + 4) % 4;
  const ew = turn % 2 === 1 ? srcH : srcW;
  const eh = turn % 2 === 1 ? srcW : srcH;
  const aspect = cellW / Math.max(1, cellH);
  let cw = ew;
  let ch = eh;
  if (ew / eh > aspect) {
    ch = eh;
    cw = eh * aspect;
  } else {
    cw = ew;
    ch = ew / aspect;
  }
  const z = Math.min(4, Math.max(1, zoom));
  cw = cw / z;
  ch = ch / z;
  const fx = clamp01(0.5 - shiftX / 200);
  const fy = clamp01(0.5 - shiftY / 200);
  const ex = (ew - cw) * fx;
  const ey = (eh - ch) * fy;
  if (turn === 0) return { sx: ex, sy: ey, sw: cw, sh: ch };
  if (turn === 1) return { sx: ey, sy: srcH - ex - cw, sw: ch, sh: cw };
  if (turn === 2) return { sx: srcW - ex - cw, sy: srcH - ey - ch, sw: cw, sh: ch };
  return { sx: srcW - ey - ch, sy: ex, sw: ch, sh: cw };
}

export function moveItem<Item>(list: Item[], from: number, to: number): Item[] {
  if (from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const copy = list.slice();
  const taken = copy.splice(from, 1);
  copy.splice(to, 0, ...taken);
  return copy;
}

export function shortName(name: string): string {
  const t = name.trim();
  if (t.length === 0) return "photo";
  return t.length > 60 ? t.slice(0, 57) + "..." : t;
}
