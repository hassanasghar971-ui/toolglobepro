/* Signature maker engine: pure geometry, settings and backup helpers. No DOM in this file. */

export interface Pt {
  x: number;
  y: number;
}

export type Stroke = Pt[];

export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface ColorChoice {
  id: string;
  hex: string;
}

export interface PenChoice {
  id: string;
  w: number;
}

export interface TypeStyle {
  id: string;
  fontStyle: string;
  weight: string;
  family: string;
}

export interface OutputSize {
  w: number;
  h: number;
  scale: number;
}

export interface SigSettings {
  tab: string;
  colorId: string;
  penId: string;
  typedText: string;
  styleId: string;
  exportMode: string;
  widthPx: number;
  trim: boolean;
  previewBg: string;
  keepDrawing: boolean;
}

export interface BackupResult {
  ok: boolean;
  error: string;
  settings: SigSettings;
  strokes: Stroke[];
}

export interface SvgOptions {
  colorId: string;
  penId: string;
  widthPx: number;
  trim: boolean;
  white: boolean;
}

/* The drawing area is a fixed 600 x 240 logical space, so rotating the phone never distorts a drawing. */
export const PAD_W = 600;
export const PAD_H = 240;
export const TRIM_PAD = 12;
export const MAX_STROKES = 150;
export const MAX_POINTS_PER_STROKE = 2500;
export const MAX_TOTAL_POINTS = 30000;
export const MAX_OUTPUT_HEIGHT = 3000;
export const MAX_TYPED_CHARS = 40;
export const MAX_BACKUP_CHARS = 1500000;
export const UNDO_LIMIT = 30;
export const BACKUP_APP = "toolglobe-signature";

export const TABS: string[] = ["draw", "type"];
export const EXPORT_MODES: string[] = ["png-transparent", "png-white", "jpg-white"];
export const PREVIEW_BGS: string[] = ["checker", "white", "dark"];
export const OUTPUT_WIDTHS: number[] = [400, 800, 1200, 2000];

export const PEN_COLORS: ColorChoice[] = [
  { id: "black", hex: "#111827" },
  { id: "blue", hex: "#1d4ed8" },
  { id: "navy", hex: "#1e3a8a" },
  { id: "red", hex: "#991b1b" },
];

export const PEN_SIZES: PenChoice[] = [
  { id: "thin", w: 2 },
  { id: "medium", w: 3.5 },
  { id: "bold", w: 5.5 },
];

export const TYPE_STYLES: TypeStyle[] = [
  {
    id: "script",
    fontStyle: "italic",
    weight: "400",
    family: "'Snell Roundhand','Segoe Script','Brush Script MT',cursive",
  },
  {
    id: "boldscript",
    fontStyle: "italic",
    weight: "700",
    family: "'Snell Roundhand','Segoe Script','Brush Script MT',cursive",
  },
  {
    id: "classic",
    fontStyle: "italic",
    weight: "400",
    family: "Georgia,'Times New Roman',serif",
  },
  {
    id: "modern",
    fontStyle: "italic",
    weight: "400",
    family: "system-ui,'Helvetica Neue',Arial,sans-serif",
  },
];

export const DEFAULT_SETTINGS: SigSettings = {
  tab: "draw",
  colorId: "black",
  penId: "medium",
  typedText: "",
  styleId: "script",
  exportMode: "png-transparent",
  widthPx: 800,
  trim: true,
  previewBg: "checker",
  keepDrawing: false,
};

export function clamp(n: number, lo: number, hi: number): number {
  if (!Number.isFinite(n)) return lo;
  return Math.min(hi, Math.max(lo, n));
}

export function finiteOr(v: number, fallback: number): number {
  return Number.isFinite(v) ? v : fallback;
}

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function fmt(n: number): string {
  return String(Math.round(n * 100) / 100);
}

export function colorHex(id: string): string {
  const found = PEN_COLORS.find((c) => c.id === id);
  return found ? found.hex : "#111827";
}

export function penWidth(id: string): number {
  const found = PEN_SIZES.find((p) => p.id === id);
  return found ? found.w : 3.5;
}

export function typedFont(styleId: string, px: number): string {
  const fallback = TYPE_STYLES[0];
  const found = TYPE_STYLES.find((s) => s.id === styleId) ?? fallback;
  const size = Math.round(px * 10) / 10;
  if (!found) return "italic 400 " + size + "px cursive";
  return found.fontStyle + " " + found.weight + " " + size + "px " + found.family;
}

export function mimeForMode(mode: string): string {
  return mode === "jpg-white" ? "image/jpeg" : "image/png";
}

export function fileNameFor(mode: string): string {
  if (mode === "jpg-white") return "signature.jpg";
  if (mode === "png-white") return "signature-white.png";
  return "signature.png";
}

export function countPoints(strokes: Stroke[]): number {
  let total = 0;
  for (const s of strokes) {
    total += s.length;
  }
  return total;
}

export function canAddStroke(strokes: Stroke[]): boolean {
  return strokes.length < MAX_STROKES && countPoints(strokes) < MAX_TOTAL_POINTS - 1;
}

/* Adds a point unless it is too close to the last one or the stroke is already full. */
export function appendPoint(stroke: Stroke, p: Pt, minDist: number): Stroke {
  if (stroke.length >= MAX_POINTS_PER_STROKE) return stroke;
  const q = { x: round1(clamp(p.x, 0, PAD_W)), y: round1(clamp(p.y, 0, PAD_H)) };
  const last = stroke[stroke.length - 1];
  if (last) {
    if (Math.hypot(q.x - last.x, q.y - last.y) < minDist) return stroke;
  }
  return stroke.concat([q]);
}

export function inkBounds(strokes: Stroke[]): { ok: boolean; box: Box } {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  let any = false;
  for (const s of strokes) {
    for (const p of s) {
      any = true;
      if (p.x < x0) x0 = p.x;
      if (p.y < y0) y0 = p.y;
      if (p.x > x1) x1 = p.x;
      if (p.y > y1) y1 = p.y;
    }
  }
  if (!any) return { ok: false, box: { x0: 0, y0: 0, x1: PAD_W, y1: PAD_H } };
  return { ok: true, box: { x0: x0, y0: y0, x1: x1, y1: y1 } };
}

export function growBox(b: Box, by: number): Box {
  return { x0: b.x0 - by, y0: b.y0 - by, x1: b.x1 + by, y1: b.y1 + by };
}

/* Output size for a content box: the width is the chosen width unless the height cap forces it smaller. */
export function computeOutput(contentW: number, contentH: number, targetW: number): OutputSize {
  const cw = Math.max(1, contentW);
  const ch = Math.max(1, contentH);
  let scale = targetW / cw;
  if (ch * scale > MAX_OUTPUT_HEIGHT) scale = MAX_OUTPUT_HEIGHT / ch;
  return {
    w: Math.max(1, Math.round(cw * scale)),
    h: Math.max(1, Math.round(ch * scale)),
    scale: scale,
  };
}

/* How much to scale text measured at 100 px so it fits the box, never more than maxFactor. */
export function fitFactor(inkW: number, inkH: number, maxW: number, maxH: number, maxFactor: number): number {
  if (!(inkW > 0)) return 0;
  if (!(inkH > 0)) return 0;
  return Math.min(maxW / inkW, maxH / inkH, maxFactor);
}

export function pushHistory(stack: Stroke[][], item: Stroke[]): Stroke[][] {
  const next = stack.concat([item]);
  return next.length > UNDO_LIMIT ? next.slice(next.length - UNDO_LIMIT) : next;
}

/* Smooth path through the midpoints of the points, the same curve the canvas draws. */
export function strokeToPath(stroke: Stroke, ox: number, oy: number, scale: number): string {
  if (stroke.length < 2) return "";
  const first = stroke[0];
  if (!first) return "";
  const pt = (p: Pt): string => fmt((p.x - ox) * scale) + " " + fmt((p.y - oy) * scale);
  let d = "M" + pt(first);
  for (let i = 1; i < stroke.length - 1; i += 1) {
    const a = stroke[i];
    const b = stroke[i + 1];
    if (!a || !b) continue;
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    d += " Q" + pt(a) + " " + pt(mid);
  }
  const last = stroke[stroke.length - 1];
  if (last) d += " L" + pt(last);
  return d;
}

export function buildSvg(strokes: Stroke[], o: SvgOptions): string {
  const ink = inkBounds(strokes);
  if (!ink.ok) return "";
  const pen = penWidth(o.penId);
  const box = o.trim ? growBox(ink.box, pen / 2 + TRIM_PAD) : { x0: 0, y0: 0, x1: PAD_W, y1: PAD_H };
  const size = computeOutput(box.x1 - box.x0, box.y1 - box.y0, o.widthPx);
  const color = colorHex(o.colorId);
  const parts: string[] = [];
  const ns = "http://www.w3.org/" + "2000/svg";
  parts.push(
    '<svg xmlns="' + ns + '" width="' + size.w + '" height="' + size.h + '" viewBox="0 0 ' + size.w + " " + size.h + '">',
  );
  if (o.white) parts.push('<rect width="100%" height="100%" fill="#ffffff"/>');
  parts.push(
    '<g fill="none" stroke="' + color + '" stroke-width="' + fmt(pen * size.scale) + '" stroke-linecap="round" stroke-linejoin="round">',
  );
  for (const s of strokes) {
    const first = s[0];
    if (!first) continue;
    if (s.length === 1) {
      parts.push(
        '<circle cx="' + fmt((first.x - box.x0) * size.scale) + '" cy="' + fmt((first.y - box.y0) * size.scale) +
          '" r="' + fmt((pen / 2) * size.scale) + '" fill="' + color + '" stroke="none"/>',
      );
      continue;
    }
    parts.push('<path d="' + strokeToPath(s, box.x0, box.y0, size.scale) + '"/>');
  }
  parts.push("</g>");
  parts.push("</svg>");
  return parts.join("\n");
}

export function serializeStrokes(strokes: Stroke[]): number[][] {
  return strokes.map((s) => {
    const flat: number[] = [];
    for (const p of s) {
      flat.push(p.x, p.y);
    }
    return flat;
  });
}

/* Accepts anything, keeps only valid numbers, and enforces the size limits. */
export function parseStrokes(raw: unknown): Stroke[] {
  if (!Array.isArray(raw)) return [];
  const out: Stroke[] = [];
  let total = 0;
  for (const item of raw) {
    if (out.length >= MAX_STROKES) break;
    if (!Array.isArray(item)) continue;
    const s: Stroke = [];
    for (let i = 0; i + 1 < item.length && s.length < MAX_POINTS_PER_STROKE; i += 2) {
      const x = Number(item[i]);
      const y = Number(item[i + 1]);
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      s.push({ x: round1(clamp(x, 0, PAD_W)), y: round1(clamp(y, 0, PAD_H)) });
    }
    if (s.length === 0) continue;
    if (total + s.length > MAX_TOTAL_POINTS) break;
    total += s.length;
    out.push(s);
  }
  return out;
}

export function normalizeSettings(raw: unknown): SigSettings {
  const d = DEFAULT_SETTINGS;
  if (typeof raw !== "object" || raw === null) return { ...d };
  const r = raw as Record<string, unknown>;
  const pick = (key: string, allowed: string[], fallback: string): string => {
    const v = r[key];
    return typeof v === "string" && allowed.includes(v) ? v : fallback;
  };
  const width = Number(r["widthPx"]);
  const text = r["typedText"];
  return {
    tab: pick("tab", TABS, d.tab),
    colorId: pick("colorId", PEN_COLORS.map((c) => c.id), d.colorId),
    penId: pick("penId", PEN_SIZES.map((p) => p.id), d.penId),
    typedText: typeof text === "string" ? text.slice(0, MAX_TYPED_CHARS) : d.typedText,
    styleId: pick("styleId", TYPE_STYLES.map((s) => s.id), d.styleId),
    exportMode: pick("exportMode", EXPORT_MODES, d.exportMode),
    widthPx: OUTPUT_WIDTHS.includes(width) ? width : d.widthPx,
    trim: typeof r["trim"] === "boolean" ? r["trim"] === true : d.trim,
    previewBg: pick("previewBg", PREVIEW_BGS, d.previewBg),
    keepDrawing: typeof r["keepDrawing"] === "boolean" ? r["keepDrawing"] === true : d.keepDrawing,
  };
}

export function buildBackup(settings: SigSettings, strokes: Stroke[]): string {
  return JSON.stringify({
    app: BACKUP_APP,
    version: 1,
    settings: settings,
    drawing: serializeStrokes(strokes),
  });
}

export function readBackup(rawText: string): BackupResult {
  const bad = (error: string): BackupResult => ({
    ok: false,
    error: error,
    settings: { ...DEFAULT_SETTINGS },
    strokes: [],
  });
  if (rawText.length > MAX_BACKUP_CHARS) return bad("tooBig");
  const text = rawText.charCodeAt(0) === 0xfeff ? rawText.slice(1) : rawText;
  let data: unknown = null;
  try {
    data = JSON.parse(text);
  } catch {
    return bad("notJson");
  }
  if (typeof data !== "object" || data === null) return bad("notBackup");
  const o = data as Record<string, unknown>;
  if (o["app"] !== BACKUP_APP) return bad("notBackup");
  return {
    ok: true,
    error: "",
    settings: normalizeSettings(o["settings"]),
    strokes: parseStrokes(o["drawing"]),
  };
}

/* A sample scribble (loops plus an underline) so Load example gives a visible result at once. */
export function exampleStrokes(): Stroke[] {
  const wave: Stroke = [];
  const steps = 140;
  for (let i = 0; i <= steps; i += 1) {
    const u = i / steps;
    wave.push({
      x: round1(70 + 440 * u + 24 * Math.cos(u * Math.PI * 9)),
      y: round1(128 - 52 * (1 - 0.45 * u) * Math.sin(u * Math.PI * 9)),
    });
  }
  const line: Stroke = [];
  for (let i = 0; i <= 24; i += 1) {
    const u = i / 24;
    line.push({
      x: round1(90 + 380 * u),
      y: round1(204 - 24 * u + 3 * Math.sin(u * Math.PI * 2)),
    });
  }
  return [wave, line];
}
