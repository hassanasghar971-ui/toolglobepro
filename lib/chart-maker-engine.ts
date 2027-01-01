/* Chart maker engine. Pure functions, no DOM. */

export const KIND_KEYS = ["column", "bar", "line", "pie", "donut"] as const;
export const PALETTE_KEYS = ["fresh", "ocean", "warm", "safe"] as const;
export const SIZE_KEYS = ["wide", "square", "tall"] as const;
export const BG_KEYS = ["white", "dark", "clear"] as const;
export const SORT_KEYS = ["off", "desc", "asc"] as const;

export const MAX_TEXT_CHARS = 50000;
export const MAX_FILE_BYTES = 1000000;
export const MAX_ROWS = 200;
export const MAX_SERIES = 6;
export const MAX_SLICES = 12;
export const MAX_TITLE = 80;
export const MAX_AFFIX = 6;
export const BACKUP_APP = "toolglobe-chart-maker";

export interface Settings {
  kind: string;
  palette: string;
  size: string;
  bg: string;
  sort: string;
  showValues: boolean;
  grid: boolean;
  title: string;
  prefix: string;
  suffix: string;
}

export const DEFAULTS: Settings = {
  kind: "column",
  palette: "fresh",
  size: "wide",
  bg: "white",
  sort: "off",
  showValues: true,
  grid: true,
  title: "",
  prefix: "",
  suffix: "",
};

export interface Words {
  series: string;
  other: string;
}

export interface Series {
  name: string;
  values: number[];
}

export interface ChartData {
  labels: string[];
  series: Series[];
  skipped: number;
  badCells: number;
  rowsCut: number;
  seriesCut: number;
}

export interface BuildResult {
  ok: boolean;
  reason: string;
  svg: string;
  width: number;
  height: number;
  rows: number;
  seriesCount: number;
  skipped: number;
  badCells: number;
  ignored: number;
  grouped: number;
  rowsCut: number;
  seriesCut: number;
  firstOnly: boolean;
  crowded: boolean;
}

export interface BackupRead {
  ok: boolean;
  settings: Settings;
  text: string;
}

export const EXAMPLE_DATA =
  "Month, Sales, Costs\nJan, 120, 80\nFeb, 150, 90\nMar, 90, 70\nApr, 180, 110\nMay, 210, 120\n";

const FRESH = ["#22c55e", "#3b82f6", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4", "#ec4899", "#84cc16"];

const PALETTES: Record<string, string[]> = {
  fresh: FRESH,
  ocean: ["#0ea5e9", "#0369a1", "#38bdf8", "#14b8a6", "#6366f1", "#0f766e", "#7dd3fc", "#1e3a8a"],
  warm: ["#ef4444", "#f97316", "#f59e0b", "#eab308", "#dc2626", "#ea580c", "#b45309", "#fb7185"],
  safe: ["#0072B2", "#E69F00", "#009E73", "#D55E00", "#CC79A7", "#56B4E9", "#F0E442", "#999999"],
};

const SIZES: Record<string, number[]> = {
  wide: [1200, 675],
  square: [1080, 1080],
  tall: [1080, 1350],
};

const FONT = "Arial, Helvetica, sans-serif";

interface Geo {
  W: number;
  H: number;
  fs: number;
  ax: number;
  vf: number;
  pad: number;
  top: number;
  bottom: number;
}

interface Theme {
  bg: string;
  text: string;
  grid: string;
  axis: string;
}

interface Scale {
  min: number;
  max: number;
  step: number;
}

interface Piece {
  label: string;
  value: number;
}

interface LegendItem {
  label: string;
  color: string;
}

interface LegendPos {
  x: number;
  y: number;
  item: LegendItem;
}

function has(keys: readonly string[], v: string): boolean {
  return keys.indexOf(v) >= 0;
}

export function cleanSettings(p: Partial<Settings>): Settings {
  const pick = (v: unknown, keys: readonly string[], fb: string): string =>
    typeof v === "string" && has(keys, v) ? v : fb;
  const str = (v: unknown, max: number): string => (typeof v === "string" ? v.slice(0, max) : "");
  return {
    kind: pick(p.kind, KIND_KEYS, DEFAULTS.kind),
    palette: pick(p.palette, PALETTE_KEYS, DEFAULTS.palette),
    size: pick(p.size, SIZE_KEYS, DEFAULTS.size),
    bg: pick(p.bg, BG_KEYS, DEFAULTS.bg),
    sort: pick(p.sort, SORT_KEYS, DEFAULTS.sort),
    showValues: p.showValues !== false,
    grid: p.grid !== false,
    title: str(p.title, MAX_TITLE),
    prefix: str(p.prefix, MAX_AFFIX),
    suffix: str(p.suffix, MAX_AFFIX),
  };
}

export function makeBackup(s: Settings, text: string): string {
  return JSON.stringify({ app: BACKUP_APP, version: 1, settings: s, text });
}

export function readBackup(raw: string): BackupRead {
  const bad: BackupRead = { ok: false, settings: DEFAULTS, text: "" };
  try {
    const o = JSON.parse(raw) as { app?: unknown; settings?: unknown; text?: unknown };
    if (o.app !== BACKUP_APP) return bad;
    const st = cleanSettings((o.settings ?? {}) as Partial<Settings>);
    const tx = typeof o.text === "string" ? o.text.slice(0, MAX_TEXT_CHARS) : "";
    return { ok: true, settings: st, text: tx };
  } catch {
    return bad;
  }
}

export function fileStem(title: string): string {
  const t = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+/, "")
    .replace(/-+$/, "")
    .slice(0, 40);
  return t === "" ? "chart" : t;
}

/* Reads "1200", "1,200", "1.200,50", "1,20,000", "0,125", "$5", "45%", "-3". NaN when it is not a number. */
export function parseNumber(cell: string): number {
  const t = cell.replace(/[\s\u00a0]/g, "");
  const m = t.match(/^([-+]?)[\u0024\u20ac\u00a3\u00a5\u20b9]?([-+]?)(\.?\d[\d.,]*)%?$/);
  if (!m) return NaN;
  const neg = m[1] === "-" ? true : m[2] === "-";
  let body = m[3] ?? "";
  const hasC = body.indexOf(",") >= 0;
  const hasD = body.indexOf(".") >= 0;
  if (hasC && hasD) {
    if (body.lastIndexOf(",") > body.lastIndexOf(".")) {
      body = body.replace(/\./g, "").replace(",", ".");
    } else {
      body = body.replace(/,/g, "");
    }
  } else if (hasC) {
    if (/^[1-9]\d{0,2}(,\d{3})+$/.test(body) || /^[1-9]\d?(,\d{2})+,\d{3}$/.test(body)) {
      body = body.replace(/,/g, "");
    } else if (/^\d+,\d+$/.test(body)) body = body.replace(",", ".");
    else return NaN;
  } else if (hasD) {
    if (/^\d{1,3}(\.\d{3}){2,}$/.test(body)) body = body.replace(/\./g, "");
  }
  const v = Number(body);
  if (!Number.isFinite(v)) return NaN;
  if (Math.abs(v) > 1e15) return NaN;
  return neg ? 0 - v : v;
}

export function fmtNum(v: number, maxDec: number): string {
  const f = Math.pow(10, maxDec);
  const rounded = Math.round(v * f) / f;
  const neg = rounded < 0;
  const abs = Math.abs(rounded);
  const parts = abs.toFixed(maxDec).split(".");
  const intPart = (parts[0] ?? "0").replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const frac = (parts[1] ?? "").replace(/0+$/, "");
  return (neg ? "-" : "") + intPart + (frac !== "" ? "." + frac : "");
}

function pickDelimiter(lines: string[]): string {
  const most = (d: string): boolean =>
    lines.filter((l) => l.indexOf(d) >= 0).length > lines.length / 2;
  if (most("\t")) return "\t";
  if (most(";")) return ";";
  return ",";
}

function splitCells(line: string, delim: string): string[] {
  if (delim === "\t") return line.split("\t");
  const out: string[] = [];
  let cur = "";
  let inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line.charAt(i);
    if (ch === '"') {
      if (inQ && line.charAt(i + 1) === '"') {
        cur += '"';
        i += 1;
      } else {
        inQ = !inQ;
      }
    } else if (ch === delim && !inQ) {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

function rowHasNumber(cells: string[]): boolean {
  for (const c of cells) {
    if (!Number.isNaN(parseNumber(c))) return true;
  }
  return false;
}

export function parseData(text: string, words: Words): ChartData {
  const raw = text
    .replace(/^\uFEFF/, "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n");
  const lines = raw.filter((l) => l.trim() !== "");
  const delim = pickDelimiter(lines);
  const table: string[][] = lines.map((l) => {
    const spaced =
      delim === "," && !/,\s/.test(l)
        ? l.trim().match(/^([^,]*[^,\s])\s+([-+]?[$€£¥₹]?[1-9]\d{0,2}(?:,\d{3})+(?:\.\d+)?%?)$/)
        : null;
    if (spaced) return [spaced[1] ?? "", spaced[2] ?? ""];
    const cells = splitCells(l, delim);
    if (cells.length === 1) {
      const m = (cells[0] ?? "").trim().match(/^(.*\S)\s+(\S+)$/);
      if (m && !Number.isNaN(parseNumber(m[2] ?? ""))) return [m[1] ?? "", m[2] ?? ""];
    }
    return cells;
  });
  const first = table[0] ?? [];
  let hasHeader = false;
  if (table.length >= 2 && first.length >= 2 && !rowHasNumber(first.slice(1))) {
    for (let i = 1; i < table.length; i++) {
      if (rowHasNumber((table[i] ?? []).slice(1))) {
        hasHeader = true;
        break;
      }
    }
  }
  const isYear = (c: string): boolean => /^(19|20)\d{2}$/.test(c.trim());
  if (
    table.length >= 2 &&
    first.length >= 3 &&
    !isYear(first[0] ?? "") &&
    first.slice(1).every((c, i, a) => isYear(c) && (i === 0 || Number(c) > Number(a[i - 1])))
  ) {
    hasHeader = true;
  }
  const body = hasHeader ? table.slice(1) : table;
  let maxCells = 2;
  for (const row of body) maxCells = Math.max(maxCells, row.length);
  const wanted = maxCells - 1;
  const nSeries = Math.min(MAX_SERIES, wanted);
  const seriesCut = Math.max(0, wanted - MAX_SERIES);
  const seriesBase =
    typeof words?.series === "string" && words.series.trim() !== ""
      ? words.series.trim()
      : "Series";
  const series: Series[] = [];
  for (let j = 0; j < nSeries; j++) {
    const head = hasHeader ? (first[j + 1] ?? "").trim() : "";
    const name = head !== "" ? head : nSeries > 1 ? seriesBase + " " + String(j + 1) : "";
    series.push({ name: name.slice(0, 40), values: [] });
  }
  const labels: string[] = [];
  let skipped = 0;
  let badCells = 0;
  let rowsCut = 0;
  for (const row of body) {
    if (labels.length >= MAX_ROWS) {
      rowsCut += 1;
      continue;
    }
    const vals: number[] = [];
    let any = false;
    let bad = 0;
    for (let j = 0; j < nSeries; j++) {
      const cell = (row[j + 1] ?? "").trim();
      if (cell === "") {
        vals.push(0);
        continue;
      }
      const v = parseNumber(cell);
      if (Number.isNaN(v)) {
        vals.push(0);
        bad += 1;
      } else {
        vals.push(v);
        any = true;
      }
    }
    if (!any) {
      skipped += 1;
      continue;
    }
    badCells += bad;
    const label = (row[0] ?? "").trim();
    labels.push(label === "" ? String(labels.length + 1) : label.slice(0, 60));
    for (let j = 0; j < nSeries; j++) {
      const se = series[j];
      if (se) se.values.push(vals[j] ?? 0);
    }
  }
  return { labels, series, skipped, badCells, rowsCut, seriesCut };
}

function sortData(d: ChartData, mode: string, firstOnly: boolean): ChartData {
  if (mode !== "desc" && mode !== "asc") return d;
  const idx = d.labels.map((_, i) => i);
  const total = (i: number): number => {
    if (firstOnly) return d.series[0]?.values[i] ?? 0;
    let t = 0;
    for (const se of d.series) t += se.values[i] ?? 0;
    return t;
  };
  idx.sort((a, b) => (mode === "desc" ? total(b) - total(a) : total(a) - total(b)));
  return {
    labels: idx.map((i) => d.labels[i] ?? ""),
    series: d.series.map((se) => ({ name: se.name, values: idx.map((i) => se.values[i] ?? 0) })),
    skipped: d.skipped,
    badCells: d.badCells,
    rowsCut: d.rowsCut,
    seriesCut: d.seriesCut,
  };
}

function esc(s: string): string {
  return Array.from(s)
    .filter((c) => {
      const n = c.codePointAt(0) ?? 0;
      if (n < 32) return n === 9 || n === 10 || n === 13;
      return !(n >= 0xd800 && n <= 0xdfff) && n !== 0xfffe && n !== 0xffff;
    })
    .join("")
    .replace(/\u0026/g, "\u0026amp;")
    .replace(/\u003c/g, "\u0026lt;")
    .replace(/\u003e/g, "\u0026gt;")
    .replace(/"/g, "\u0026quot;");
}

function r1(n: number): string {
  return String(Math.round(n * 10) / 10);
}

function tw(text: string, size: number): number {
  return text.length * size * 0.56;
}

function clip(text: string, max: number): string {
  if (max < 2) return text.slice(0, 1);
  return text.length > max ? text.slice(0, max - 1) + "\u2026" : text;
}

function colorAt(colors: string[], i: number): string {
  return colors[i % Math.max(1, colors.length)] ?? "#3b82f6";
}

function lum(hex: string): number {
  const r = parseInt(hex.slice(1, 3), 16);
  const gr = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return (0.299 * r + 0.587 * gr + 0.114 * b) / 255;
}

function themeFor(key: string): Theme {
  if (key === "dark") return { bg: "#0f172a", text: "#f1f5f9", grid: "#334155", axis: "#94a3b8" };
  if (key === "clear") return { bg: "", text: "#111827", grid: "#d1d5db", axis: "#6b7280" };
  return { bg: "#ffffff", text: "#111827", grid: "#e5e7eb", axis: "#6b7280" };
}

function affixed(text: string, s: Settings): string {
  if (text.startsWith("-")) return "-" + s.prefix + text.slice(1) + s.suffix;
  return s.prefix + text + s.suffix;
}

function valText(v: number, s: Settings): string {
  const a = Math.abs(v);
  const dec = a > 0 && a < 1 ? Math.min(10, 1 - Math.floor(Math.log10(a))) : 2;
  return affixed(fmtNum(v, dec), s);
}

function tickDecimals(step: number): number {
  return Math.max(0, Math.min(10, -Math.floor(Math.log10(step) + 1e-9)));
}

function niceScale(lo: number, hi: number, maxTicks: number): Scale {
  const a = Math.min(lo, 0);
  let b = Math.max(hi, 0);
  if (b === a) b = a + 1;
  const raw = (b - a) / maxTicks;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  const nice = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10;
  const step = nice * mag;
  return {
    min: Math.floor(a / step + 1e-9) * step,
    max: Math.ceil(b / step - 1e-9) * step,
    step,
  };
}

function tickList(sc: Scale): number[] {
  const cnt = Math.min(12, Math.max(1, Math.round((sc.max - sc.min) / sc.step)));
  const out: number[] = [];
  for (let i = 0; i <= cnt; i++) out.push(Number((sc.min + i * sc.step).toFixed(10)));
  return out;
}

function txt(
  x: number,
  y: number,
  size: number,
  fill: string,
  content: string,
  anchor: string,
  extra: string,
): string {
  return (
    '<text x="' + r1(x) + '" y="' + r1(y) + '" font-size="' + r1(size) + '" fill="' + fill +
    '" text-anchor="' + anchor + '"' + extra + ">" + esc(content) + "</text>"
  );
}

function lineEl(x1: number, y1: number, x2: number, y2: number, stroke: string, width: number): string {
  return (
    '<line x1="' + r1(x1) + '" y1="' + r1(y1) + '" x2="' + r1(x2) + '" y2="' + r1(y2) +
    '" stroke="' + stroke + '" stroke-width="' + width + '"/>'
  );
}

function rangeOf(d: ChartData): number[] {
  let lo = 0;
  let hi = 0;
  for (const se of d.series) {
    for (const v of se.values) {
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
  }
  return [lo, hi];
}

function cartesian(
  d: ChartData,
  s: Settings,
  g: Geo,
  colors: string[],
  th: Theme,
  line: boolean,
): string {
  const n = d.labels.length;
  const m = d.series.length;
  const rg = rangeOf(d);
  const sc = niceScale(rg[0] ?? 0, rg[1] ?? 0, 5);
  const span = sc.max - sc.min;
  const ticks = tickList(sc);
  const tickDec = tickDecimals(sc.step);
  const tickTexts = ticks.map((t) => affixed(fmtNum(t, tickDec), s));
  let maxTick = 1;
  for (const t of tickTexts) maxTick = Math.max(maxTick, t.length);
  const px = g.pad + maxTick * g.ax * 0.56 + g.fs * 0.7;
  const pw = Math.max(100, g.W - g.pad - px);
  const slot = pw / n;
  let maxLab = 1;
  for (const l of d.labels) maxLab = Math.max(maxLab, l.length);
  const rotate = slot < Math.min(maxLab, 10) * g.ax * 0.56;
  const labMax = rotate ? 16 : Math.max(3, Math.floor(slot / (g.ax * 0.56)));
  const catH = rotate ? Math.min(maxLab, labMax) * g.ax * 0.56 * 0.7 + g.ax * 1.2 : g.ax * 2;
  const py = g.top + g.fs * 1.2;
  const ph = Math.max(80, g.bottom - catH - py);
  const yOf = (v: number): number => py + ph - ((v - sc.min) / span) * ph;
  const base = yOf(0);
  let out = "";
  for (let i = 0; i < ticks.length; i++) {
    const t = ticks[i] ?? 0;
    const y = yOf(t);
    if (s.grid && Math.abs(t) > 1e-12) out += lineEl(px, y, px + pw, y, th.grid, 1);
    out += txt(px - g.fs * 0.4, y + g.ax * 0.35, g.ax, th.axis, tickTexts[i] ?? "", "end", "");
  }
  out += lineEl(px, base, px + pw, base, th.axis, 1.5);
  for (let j = 0; j < m; j++) {
    const se = d.series[j];
    if (!se) continue;
    const color = colorAt(colors, j);
    if (line) {
      let path = "";
      let dots = "";
      for (let i = 0; i < n; i++) {
        const v = se.values[i] ?? 0;
        const x = px + (i + 0.5) * slot;
        const y = yOf(v);
        path += (i === 0 ? "M" : "L") + r1(x) + " " + r1(y) + " ";
        dots +=
          '<circle cx="' + r1(x) + '" cy="' + r1(y) + '" r="' + r1(g.fs * 0.3) +
          '" fill="' + color + '"/>';
        if (s.showValues) {
          const vt = valText(v, s);
          if (tw(vt, g.vf) <= slot * 1.05) dots += txt(x, y - g.vf * 0.9, g.vf, th.text, vt, "middle", "");
        }
      }
      out +=
        '<path d="' + path.trim() + '" fill="none" stroke="' + color + '" stroke-width="' +
        r1(g.fs * 0.18) + '" stroke-linejoin="round" stroke-linecap="round"/>' + dots;
    } else {
      const groupW = slot * 0.72;
      const barW = groupW / m;
      for (let i = 0; i < n; i++) {
        const v = se.values[i] ?? 0;
        const x = px + i * slot + (slot - groupW) / 2 + j * barW;
        const y = yOf(v);
        const topY = Math.min(y, base);
        const h = Math.abs(y - base);
        out +=
          '<rect x="' + r1(x) + '" y="' + r1(topY) + '" width="' + r1(Math.max(1, barW - 1)) +
          '" height="' + r1(h) + '" fill="' + color + '"/>';
        if (s.showValues) {
          const vt = valText(v, s);
          if (tw(vt, g.vf) <= (slot / m) * 1.05) {
            const ty = v >= 0 ? topY - g.vf * 0.4 : topY + h + g.vf * 1.1;
            out += txt(x + barW / 2, ty, g.vf, th.text, vt, "middle", "");
          }
        }
      }
    }
  }
  const need = rotate ? g.ax * 1.2 : Math.min(maxLab, labMax) * g.ax * 0.56 + g.ax * 0.3;
  const stepL = Math.max(1, Math.ceil(need / slot));
  for (let i = 0; i < n; i += stepL) {
    const x = px + (i + 0.5) * slot;
    const lab = clip(d.labels[i] ?? "", labMax);
    if (rotate) {
      const y = py + ph + g.ax * 0.9;
      out += txt(
        x, y, g.ax, th.text, lab, "end",
        ' transform="rotate(-40 ' + r1(x) + " " + r1(y) + ')"',
      );
    } else {
      out += txt(x, py + ph + g.ax * 1.4, g.ax, th.text, lab, "middle", "");
    }
  }
  return out;
}

function horizontal(d: ChartData, s: Settings, g: Geo, colors: string[], th: Theme): string {
  const n = d.labels.length;
  const m = d.series.length;
  const rg = rangeOf(d);
  const sc = niceScale(rg[0] ?? 0, rg[1] ?? 0, 5);
  const span = sc.max - sc.min;
  const ticks = tickList(sc);
  const tickDec = tickDecimals(sc.step);
  let maxLab = 1;
  for (const l of d.labels) maxLab = Math.max(maxLab, l.length);
  const labMax = Math.min(maxLab, 18);
  let valLen = 1;
  for (const se of d.series) {
    for (const v of se.values) valLen = Math.max(valLen, valText(v, s).length);
  }
  const room = s.showValues ? g.vf * 0.56 * valLen + g.vf * 0.6 : g.fs;
  const negRoom = s.showValues && sc.min < 0 ? room : 0;
  const labelEdge = g.pad + labMax * g.ax * 0.56 + g.fs * 0.7;
  const px = labelEdge + negRoom;
  const pw = Math.max(100, g.W - g.pad - room - px);
  const py = g.top;
  const ph = Math.max(80, g.bottom - g.ax * 2 - py);
  const slot = ph / n;
  const xOf = (v: number): number => px + ((v - sc.min) / span) * pw;
  const base = xOf(0);
  let out = "";
  for (const t of ticks) {
    const x = xOf(t);
    if (s.grid && Math.abs(t) > 1e-12) out += lineEl(x, py, x, py + ph, th.grid, 1);
    out += txt(x, py + ph + g.ax * 1.4, g.ax, th.axis, affixed(fmtNum(t, tickDec), s), "middle", "");
  }
  out += lineEl(base, py, base, py + ph, th.axis, 1.5);
  const groupH = slot * 0.72;
  const barH = groupH / m;
  for (let j = 0; j < m; j++) {
    const se = d.series[j];
    if (!se) continue;
    const color = colorAt(colors, j);
    for (let i = 0; i < n; i++) {
      const v = se.values[i] ?? 0;
      const y = py + i * slot + (slot - groupH) / 2 + j * barH;
      const x = xOf(v);
      const left = Math.min(x, base);
      const w = Math.abs(x - base);
      out +=
        '<rect x="' + r1(left) + '" y="' + r1(y) + '" width="' + r1(w) + '" height="' +
        r1(Math.max(1, barH - 1)) + '" fill="' + color + '"/>';
      if (s.showValues && barH >= g.vf * 0.9) {
        const vt = valText(v, s);
        if (v >= 0) out += txt(x + g.vf * 0.4, y + barH / 2 + g.vf * 0.35, g.vf, th.text, vt, "start", "");
        else out += txt(x - g.vf * 0.4, y + barH / 2 + g.vf * 0.35, g.vf, th.text, vt, "end", "");
      }
    }
  }
  const stepL = Math.max(1, Math.ceil((g.ax * 1.2) / slot));
  for (let i = 0; i < n; i += stepL) {
    const y = py + (i + 0.5) * slot + g.ax * 0.35;
    out += txt(labelEdge - g.fs * 0.4, y, g.ax, th.text, clip(d.labels[i] ?? "", labMax), "end", "");
  }
  return out;
}

function pieSvg(
  pieces: Piece[],
  s: Settings,
  g: Geo,
  colors: string[],
  th: Theme,
  donut: boolean,
): string {
  let total = 0;
  for (const p of pieces) total += p.value;
  if (total <= 0) return "";
  const avail = g.bottom - g.top;
  const r = Math.max(40, Math.min((g.W - 2 * g.pad) / 2, avail / 2) * 0.96);
  const cx = g.W / 2;
  const cy = g.top + avail / 2;
  const ri = donut ? r * 0.55 : 0;
  const edge = th.bg === "" ? "#ffffff" : th.bg;
  const labelAt = (mid: number, fill: string, pct: number): string => {
    const rad = donut ? (r + ri) / 2 : r * 0.65;
    const x = cx + rad * Math.cos(mid);
    const y = cy + rad * Math.sin(mid) + g.vf * 0.35;
    return txt(x, y, g.vf, lum(fill) > 0.6 ? "#111827" : "#ffffff", fmtNum(pct, 1) + "%", "middle", ' font-weight="bold"');
  };
  let out = "";
  if (pieces.length === 1) {
    const c = colorAt(colors, 0);
    if (donut) {
      out +=
        '<path d="M ' + r1(cx - r) + " " + r1(cy) + " a " + r1(r) + " " + r1(r) + " 0 1 0 " + r1(2 * r) +
        " 0 a " + r1(r) + " " + r1(r) + " 0 1 0 " + r1(-2 * r) + " 0 M " + r1(cx - ri) + " " + r1(cy) +
        " a " + r1(ri) + " " + r1(ri) + " 0 1 0 " + r1(2 * ri) + " 0 a " + r1(ri) + " " + r1(ri) +
        " 0 1 0 " + r1(-2 * ri) + ' 0" fill="' + c + '" fill-rule="evenodd"/>';
    } else {
      out += '<circle cx="' + r1(cx) + '" cy="' + r1(cy) + '" r="' + r1(r) + '" fill="' + c + '"/>';
    }
    if (s.showValues) out += labelAt(-Math.PI / 2, c, 100);
    return out;
  }
  let a0 = -Math.PI / 2;
  for (let i = 0; i < pieces.length; i++) {
    const p = pieces[i];
    if (!p) continue;
    const frac = p.value / total;
    const a1 = a0 + frac * Math.PI * 2;
    const end = a0 + Math.min(frac * Math.PI * 2, Math.PI * 2 - 0.005);
    const large = frac > 0.5 ? 1 : 0;
    const x0 = cx + r * Math.cos(a0);
    const y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(end);
    const y1 = cy + r * Math.sin(end);
    let path = "";
    if (donut) {
      const xi0 = cx + ri * Math.cos(a0);
      const yi0 = cy + ri * Math.sin(a0);
      const xi1 = cx + ri * Math.cos(end);
      const yi1 = cy + ri * Math.sin(end);
      path =
        "M " + r1(x0) + " " + r1(y0) + " A " + r1(r) + " " + r1(r) + " 0 " + large + " 1 " + r1(x1) + " " + r1(y1) +
        " L " + r1(xi1) + " " + r1(yi1) + " A " + r1(ri) + " " + r1(ri) + " 0 " + large + " 0 " + r1(xi0) + " " + r1(yi0) + " Z";
    } else {
      path =
        "M " + r1(cx) + " " + r1(cy) + " L " + r1(x0) + " " + r1(y0) + " A " + r1(r) + " " + r1(r) +
        " 0 " + large + " 1 " + r1(x1) + " " + r1(y1) + " Z";
    }
    const color = colorAt(colors, i);
    out += '<path d="' + path + '" fill="' + color + '" stroke="' + edge + '" stroke-width="2"/>';
    if (s.showValues && frac * 100 >= 4) out += labelAt((a0 + a1) / 2, color, frac * 100);
    a0 = a1;
  }
  return out;
}

function layoutLegend(
  items: LegendItem[],
  W: number,
  pad: number,
  fs: number,
  maxChars: number,
): { pos: LegendPos[]; height: number } {
  const pos: LegendPos[] = [];
  const itemH = fs * 1.7;
  let x = pad;
  let y = 0;
  for (const it of items) {
    const label = clip(it.label, maxChars);
    const w = fs * 1.4 + tw(label, fs * 0.9) + fs * 1.2;
    if (x + w > W - pad && x > pad) {
      x = pad;
      y += itemH;
    }
    pos.push({ x, y, item: { label, color: it.color } });
    x += w;
  }
  return { pos, height: items.length > 0 ? y + itemH : 0 };
}

function drawLegend(pos: LegendPos[], top: number, fs: number, th: Theme): string {
  let out = "";
  for (const p of pos) {
    const y = top + p.y;
    out +=
      '<rect x="' + r1(p.x) + '" y="' + r1(y + fs * 0.2) + '" width="' + r1(fs * 0.9) + '" height="' +
      r1(fs * 0.9) + '" fill="' + p.item.color + '"/>';
    out += txt(p.x + fs * 1.25, y + fs * 1.0, fs * 0.9, th.text, p.item.label, "start", "");
  }
  return out;
}

function failed(reason: string): BuildResult {
  return {
    ok: false,
    reason,
    svg: "",
    width: 0,
    height: 0,
    rows: 0,
    seriesCount: 0,
    skipped: 0,
    badCells: 0,
    ignored: 0,
    grouped: 0,
    rowsCut: 0,
    seriesCut: 0,
    firstOnly: false,
    crowded: false,
  };
}

export function buildChart(text: string, s: Settings, words: Words): BuildResult {
  if (text.trim() === "") return failed("empty");
  if (text.length > MAX_TEXT_CHARS) return failed("toolong");
  const parsed = parseData(text, words);
  if (parsed.labels.length === 0) {
    return { ...failed("nodata"), skipped: parsed.skipped, badCells: parsed.badCells };
  }
  const isPie = ["pie", "donut"].indexOf(s.kind) >= 0;
  const d = s.kind === "line" ? parsed : sortData(parsed, s.sort, isPie);
  const dims = SIZES[s.size] ?? [1200, 675];
  const W = dims[0] ?? 1200;
  const H = dims[1] ?? 675;
  const fs = Math.round(W / 48);
  const th = themeFor(s.bg);
  const colors = PALETTES[s.palette] ?? FRESH;
  const pad = fs * 1.3;
  let top = pad;
  let titleSvg = "";
  const title = s.title.trim();
  if (title !== "") {
    const maxW = W - 2 * pad;
    let size = fs * 1.5;
    if (tw(title, size) > maxW) size = Math.max(fs, maxW / (title.length * 0.56));
    const shown = tw(title, size) > maxW ? clip(title, Math.floor(maxW / (size * 0.56))) : title;
    titleSvg = txt(W / 2, pad + size, size, th.text, shown, "middle", ' font-weight="bold"');
    top = pad + size * 1.9;
  }
  let pieces: Piece[] = [];
  let ignored = 0;
  let grouped = 0;
  const items: LegendItem[] = [];
  if (isPie) {
    const vals = d.series[0]?.values ?? [];
    for (let i = 0; i < d.labels.length; i++) {
      const v = vals[i] ?? 0;
      if (v > 0) pieces.push({ label: d.labels[i] ?? "", value: v });
      else ignored += 1;
    }
    if (pieces.length === 0) return { ...failed("nopositive"), skipped: parsed.skipped };
    if (pieces.length > MAX_SLICES) {
      const order = pieces.map((p, i) => ({ i, v: p.value })).sort((a, b) => b.v - a.v);
      const keepIdx = order.slice(0, MAX_SLICES - 1).map((x) => x.i);
      const kept: Piece[] = [];
      let other = 0;
      pieces.forEach((p, i) => {
        if (keepIdx.indexOf(i) >= 0) {
          kept.push(p);
        } else {
          other += p.value;
          grouped += 1;
        }
      });
      kept.push({ label: words.other, value: other });
      pieces = kept;
    }
    pieces.forEach((p, i) => {
      const label = s.showValues ? p.label + " (" + valText(p.value, s) + ")" : p.label;
      items.push({ label, color: colorAt(colors, i) });
    });
  } else if (d.series.length > 1) {
    d.series.forEach((se, i) => {
      items.push({ label: se.name, color: colorAt(colors, i) });
    });
  }
  const lg = layoutLegend(items, W, pad, fs, isPie ? 40 : 28);
  const legendTop = H - pad - lg.height;
  const bottom = lg.height > 0 ? legendTop - fs * 0.5 : H - pad;
  const g: Geo = { W, H, fs, ax: fs * 0.85, vf: fs * 0.8, pad, top, bottom };
  let chart = "";
  if (isPie) chart = pieSvg(pieces, s, g, colors, th, s.kind === "donut");
  else if (s.kind === "bar") chart = horizontal(d, s, g, colors, th);
  else chart = cartesian(d, s, g, colors, th, s.kind === "line");
  const bgRect = th.bg === "" ? "" : '<rect width="' + W + '" height="' + H + '" fill="' + th.bg + '"/>';
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + " " + H +
    '" font-family="' + FONT + '" role="img"><title>' + esc(title === "" ? "Chart" : title) + "</title>" +
    bgRect + titleSvg + chart + drawLegend(lg.pos, legendTop, fs, th) + "</svg>";
  const limit = s.kind === "line" ? 60 : 30;
  return {
    ok: true,
    reason: "",
    svg,
    width: W,
    height: H,
    rows: d.labels.length,
    seriesCount: d.series.length,
    skipped: parsed.skipped,
    badCells: parsed.badCells,
    ignored,
    grouped,
    rowsCut: parsed.rowsCut,
    seriesCut: parsed.seriesCut,
    firstOnly: isPie && d.series.length > 1,
    crowded: !isPie && d.labels.length > limit,
  };
}
