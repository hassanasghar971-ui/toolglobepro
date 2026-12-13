export const SETTINGS_KEY = "tgp-palette-settings";
export const SAVED_KEY = "tgp-palette-saved";
export const MAX_SAVED = 24;
export const MAX_PREFIX = 20;
export const MIN_COUNT = 3;
export const MAX_COUNT = 8;
export const MAX_ANY = 12;
export const COUNT_CHOICES: number[] = [3, 4, 5, 6, 7, 8];
export const TAB_IDS: string[] = ["harmony", "shades", "random"];
export const SCHEME_IDS: string[] = ["analogous", "complementary", "split", "triadic", "tetradic", "monochrome"];
export const EXPORT_IDS: string[] = ["hex", "css", "scss", "tailwind3", "tailwind4", "json", "rgb", "hsl"];
export const SCALE_STEPS: string[] = ["50", "100", "200", "300", "400", "500", "600", "700", "800", "900", "950"];

const SCALE_LIGHTNESS: number[] = [96, 92, 84, 74, 62, 50, 41, 33, 26, 19, 11];
const FALLBACK_BASE = "#2563eb";

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

export interface Hsl {
  h: number;
  s: number;
  l: number;
}

export interface Settings {
  tab: string;
  scheme: string;
  base: string;
  count: number;
  exportKind: string;
  prefix: string;
}

export interface SavedPalette {
  id: number;
  colors: string[];
  name: string;
}

export interface Roles {
  background: string;
  text: string;
  accent: string;
  accentText: string;
  soft: string;
}

export function defaultSettings(): Settings {
  return {
    tab: "harmony",
    scheme: "analogous",
    base: FALLBACK_BASE,
    count: 5,
    exportKind: "css",
    prefix: "brand",
  };
}

export function clamp(n: number, lo: number, hi: number): number {
  if (!Number.isFinite(n)) {
    return lo;
  }
  return Math.min(hi, Math.max(lo, n));
}

export function cleanHex(input: string): string {
  const raw = String(input ?? "").trim().toLowerCase().replace(/^#/, "");
  if (/^[0-9a-f]{6}$/.test(raw)) {
    return "#" + raw;
  }
  if (/^[0-9a-f]{3}$/.test(raw)) {
    return "#" + raw.charAt(0) + raw.charAt(0) + raw.charAt(1) + raw.charAt(1) + raw.charAt(2) + raw.charAt(2);
  }
  return "";
}

export function hexToRgb(hex: string): Rgb {
  const h = cleanHex(hex);
  if (h === "") {
    return { r: 0, g: 0, b: 0 };
  }
  return {
    r: parseInt(h.slice(1, 3), 16),
    g: parseInt(h.slice(3, 5), 16),
    b: parseInt(h.slice(5, 7), 16),
  };
}

function toHex2(n: number): string {
  const v = Math.round(clamp(n, 0, 255));
  return (v < 16 ? "0" : "") + v.toString(16);
}

export function rgbToHex(r: number, g: number, b: number): string {
  return "#" + toHex2(r) + toHex2(g) + toHex2(b);
}

export function rgbToHsl(rgb: Rgb): Hsl {
  const r = rgb.r / 255;
  const g = rgb.g / 255;
  const b = rgb.b / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  let h = 0;
  let s = 0;
  if (d > 0) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) {
      h = ((g - b) / d) % 6;
    } else if (max === g) {
      h = (b - r) / d + 2;
    } else {
      h = (r - g) / d + 4;
    }
    h = h * 60;
    if (h < 0) {
      h += 360;
    }
  }
  return { h: h, s: s * 100, l: l * 100 };
}

function hueToChannel(p: number, q: number, tIn: number): number {
  let t = tIn;
  if (t < 0) {
    t += 1;
  }
  if (t > 1) {
    t -= 1;
  }
  if (t < 1 / 6) {
    return p + (q - p) * 6 * t;
  }
  if (t < 1 / 2) {
    return q;
  }
  if (t < 2 / 3) {
    return p + (q - p) * (2 / 3 - t) * 6;
  }
  return p;
}

export function hslToRgb(h: number, s: number, l: number): Rgb {
  const hh = (((h % 360) + 360) % 360) / 360;
  const ss = clamp(s, 0, 100) / 100;
  const ll = clamp(l, 0, 100) / 100;
  if (ss === 0) {
    const v = ll * 255;
    return { r: v, g: v, b: v };
  }
  const q = ll < 0.5 ? ll * (1 + ss) : ll + ss - ll * ss;
  const p = 2 * ll - q;
  return {
    r: hueToChannel(p, q, hh + 1 / 3) * 255,
    g: hueToChannel(p, q, hh) * 255,
    b: hueToChannel(p, q, hh - 1 / 3) * 255,
  };
}

export function hslToHex(h: number, s: number, l: number): string {
  const c = hslToRgb(h, s, l);
  return rgbToHex(c.r, c.g, c.b);
}

function channel(v: number): number {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

export function luminance(hex: string): number {
  const c = hexToRgb(hex);
  return 0.2126 * channel(c.r) + 0.7152 * channel(c.g) + 0.0722 * channel(c.b);
}

export function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  const hi = Math.max(la, lb);
  const lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}

export function readableOn(hex: string): string {
  return contrastRatio(hex, "#ffffff") >= contrastRatio(hex, "#000000") ? "#ffffff" : "#000000";
}

export function ratingFor(ratio: number): string {
  if (ratio >= 7) {
    return "aaa";
  }
  if (ratio >= 4.5) {
    return "aa";
  }
  if (ratio >= 3) {
    return "large";
  }
  return "low";
}

function anchorsFor(scheme: string): number[] {
  if (scheme === "complementary") {
    return [0, 180];
  }
  if (scheme === "split") {
    return [0, 150, 210];
  }
  if (scheme === "triadic") {
    return [0, 120, 240];
  }
  if (scheme === "tetradic") {
    return [0, 90, 180, 270];
  }
  return [0];
}

export function buildHarmony(base: string, scheme: string, count: number): string[] {
  const hex = cleanHex(base);
  const start = hex === "" ? FALLBACK_BASE : hex;
  const hsl = rgbToHsl(hexToRgb(start));
  const n = Math.round(clamp(count, MIN_COUNT, MAX_ANY));
  const out: string[] = [];
  if (scheme === "analogous") {
    const first = Math.floor((n - 1) / 2);
    for (let i = 0; i < n; i += 1) {
      const offset = (i - first) * 30;
      out.push(offset === 0 ? start : hslToHex(hsl.h + offset, hsl.s, hsl.l));
    }
    return out;
  }
  if (scheme === "monochrome") {
    for (let i = 0; i < n; i += 1) {
      out.push(hslToHex(hsl.h, hsl.s, 14 + (i * 76) / (n - 1)));
    }
    return out;
  }
  const anchors = anchorsFor(scheme);
  const up = hsl.l <= 60;
  for (let k = 0; k < n; k += 1) {
    const anchor = anchors[k % anchors.length] ?? 0;
    const round = Math.floor(k / anchors.length);
    if (round === 0) {
      out.push(anchor === 0 ? start : hslToHex(hsl.h + anchor, hsl.s, hsl.l));
    } else {
      const steps = Math.ceil(round / 2);
      const goesUp = round % 2 === 1 ? up : !up;
      const dir = goesUp ? 1 : -1;
      out.push(hslToHex(hsl.h + anchor, hsl.s, clamp(hsl.l + dir * 16 * steps, 8, 94)));
    }
  }
  return out;
}

export function buildScale(base: string): string[] {
  const hex = cleanHex(base);
  const start = hex === "" ? FALLBACK_BASE : hex;
  const hsl = rgbToHsl(hexToRgb(start));
  const out: string[] = [];
  let nearest = 0;
  let best = 1000;
  for (let i = 0; i < SCALE_LIGHTNESS.length; i += 1) {
    const target = SCALE_LIGHTNESS[i] ?? 50;
    const gap = Math.abs(target - hsl.l);
    if (gap < best) {
      best = gap;
      nearest = i;
    }
    out.push(hslToHex(hsl.h, hsl.s, target));
  }
  out[nearest] = start;
  return out;
}

function between(lo: number, hi: number): number {
  return lo + Math.random() * (hi - lo);
}

function shuffle(list: string[]): string[] {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = a[i] ?? "";
    a[i] = a[j] ?? "";
    a[j] = t;
  }
  return a;
}

export function randomPalette(count: number, kept: string[]): string[] {
  const n = Math.round(clamp(count, MIN_COUNT, MAX_ANY));
  let seed = "";
  for (let i = 0; i < kept.length; i += 1) {
    const k = cleanHex(kept[i] ?? "");
    if (k !== "" && seed === "") {
      seed = k;
    }
  }
  const baseHex = seed !== "" ? seed : hslToHex(between(0, 360), between(45, 85), between(40, 62));
  const schemes = ["analogous", "complementary", "split", "triadic", "tetradic"];
  const scheme = schemes[Math.floor(Math.random() * schemes.length)] ?? "analogous";
  const made = buildHarmony(baseHex, scheme, n);
  if (seed !== "") {
    const at = made.indexOf(baseHex);
    if (at >= 0) {
      made.splice(at, 1);
    }
  }
  const mixed = shuffle(made);
  const out: string[] = [];
  let used = 0;
  for (let i = 0; i < n; i += 1) {
    const k = cleanHex(kept[i] ?? "");
    if (k !== "") {
      out.push(k);
    } else {
      out.push(mixed[used] ?? baseHex);
      used += 1;
    }
  }
  return out;
}

export function parseColorList(text: string): string[] {
  const out: string[] = [];
  const parts = String(text ?? "").split(/[^#0-9a-fA-F]+/);
  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i] ?? "";
    const hashed = part.charAt(0) === "#";
    let ok = false;
    if (part.length === 6) {
      ok = true;
    }
    if (hashed && part.length === 4) {
      ok = true;
    }
    if (hashed && part.length === 7) {
      ok = true;
    }
    if (!ok) {
      continue;
    }
    const hex = cleanHex(part);
    if (hex !== "") {
      out.push(hex);
    }
    if (out.length >= MAX_ANY) {
      break;
    }
  }
  return out;
}

export function pickRoles(colors: string[]): Roles {
  const list: string[] = [];
  for (let i = 0; i < colors.length; i += 1) {
    const c = cleanHex(colors[i] ?? "");
    if (c !== "") {
      list.push(c);
    }
  }
  if (list.length === 0) {
    return { background: "#ffffff", text: "#111827", accent: FALLBACK_BASE, accentText: "#ffffff", soft: "#f3f4f6" };
  }
  const sorted = list.slice().sort((a, b) => luminance(a) - luminance(b));
  const dark = sorted[0] ?? "#111827";
  const light = sorted[sorted.length - 1] ?? "#ffffff";
  const soft = sorted.length > 2 ? (sorted[sorted.length - 2] ?? light) : light;
  const text = contrastRatio(light, dark) >= 4.5 ? dark : readableOn(light);
  let accent = list[0] ?? FALLBACK_BASE;
  let best = -1;
  for (let i = 0; i < list.length; i += 1) {
    const c = list[i] ?? "";
    const hsl = rgbToHsl(hexToRgb(c));
    const score = hsl.s * (1 - Math.abs(hsl.l - 50) / 50);
    if (c !== light && score > best) {
      best = score;
      accent = c;
    }
  }
  return { background: light, text: text, accent: accent, accentText: readableOn(accent), soft: soft };
}

export function cleanPrefix(input: string): string {
  const p = String(input ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+/, "")
    .replace(/-+$/, "")
    .slice(0, MAX_PREFIX);
  return p === "" ? "color" : p;
}

export function fileNameFor(kind: string): string {
  if (kind === "css") {
    return "palette.css";
  }
  if (kind === "scss") {
    return "palette.scss";
  }
  if (kind === "tailwind3") {
    return "tailwind-colors.js";
  }
  if (kind === "tailwind4") {
    return "tailwind-theme.css";
  }
  if (kind === "json") {
    return "palette.json";
  }
  return "palette.txt";
}

export function exportPalette(colors: string[], labels: string[], kind: string, prefix: string, scale: boolean): string {
  const pre = cleanPrefix(prefix);
  const lines: string[] = [];
  const name = (i: number): string => pre + "-" + (labels[i] ?? String(i + 1));
  if (kind === "css") {
    lines.push(":root {");
    for (let i = 0; i < colors.length; i += 1) {
      lines.push("  --" + name(i) + ": " + (colors[i] ?? "") + ";");
    }
    lines.push("}");
    return lines.join("\n");
  }
  if (kind === "scss") {
    for (let i = 0; i < colors.length; i += 1) {
      lines.push("$" + name(i) + ": " + (colors[i] ?? "") + ";");
    }
    return lines.join("\n");
  }
  if (kind === "tailwind4") {
    lines.push("@theme {");
    for (let i = 0; i < colors.length; i += 1) {
      lines.push("  --color-" + name(i) + ": " + (colors[i] ?? "") + ";");
    }
    lines.push("}");
    return lines.join("\n");
  }
  if (kind === "tailwind3") {
    lines.push("module.exports = {");
    lines.push("  theme: {");
    lines.push("    extend: {");
    lines.push("      colors: {");
    if (scale) {
      lines.push('        "' + pre + '": {');
      for (let i = 0; i < colors.length; i += 1) {
        lines.push("          " + (labels[i] ?? String(i + 1)) + ': "' + (colors[i] ?? "") + '",');
      }
      lines.push("        },");
    } else {
      for (let i = 0; i < colors.length; i += 1) {
        lines.push('        "' + name(i) + '": "' + (colors[i] ?? "") + '",');
      }
    }
    lines.push("      },");
    lines.push("    },");
    lines.push("  },");
    lines.push("};");
    return lines.join("\n");
  }
  if (kind === "json") {
    const obj: { [key: string]: string } = {};
    for (let i = 0; i < colors.length; i += 1) {
      obj[name(i)] = colors[i] ?? "";
    }
    return JSON.stringify(obj, null, 2);
  }
  if (kind === "rgb") {
    for (let i = 0; i < colors.length; i += 1) {
      const c = hexToRgb(colors[i] ?? "");
      lines.push("rgb(" + c.r + ", " + c.g + ", " + c.b + ")");
    }
    return lines.join("\n");
  }
  if (kind === "hsl") {
    for (let i = 0; i < colors.length; i += 1) {
      const c = rgbToHsl(hexToRgb(colors[i] ?? ""));
      lines.push("hsl(" + Math.round(c.h) + ", " + Math.round(c.s) + "%, " + Math.round(c.l) + "%)");
    }
    return lines.join("\n");
  }
  for (let i = 0; i < colors.length; i += 1) {
    lines.push((colors[i] ?? "").toUpperCase());
  }
  return lines.join("\n");
}

export function paintPalette(canvas: HTMLCanvasElement, colors: string[], labels: string[]): boolean {
  const n = colors.length;
  if (n === 0) {
    return false;
  }
  const w = 1600;
  const h = 600;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx === null) {
    return false;
  }
  const fontSize = Math.max(18, Math.min(44, Math.floor(w / n / 5.4)));
  for (let i = 0; i < n; i += 1) {
    const hex = colors[i] ?? "#000000";
    const x0 = Math.round((i * w) / n);
    const x1 = Math.round(((i + 1) * w) / n);
    ctx.fillStyle = hex;
    ctx.fillRect(x0, 0, x1 - x0, h);
    ctx.fillStyle = readableOn(hex);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const cx = (x0 + x1) / 2;
    ctx.globalAlpha = 0.75;
    ctx.font = "600 " + Math.round(fontSize * 0.62) + "px sans-serif";
    ctx.fillText(labels[i] ?? String(i + 1), cx, h - 110);
    ctx.globalAlpha = 1;
    ctx.font = "700 " + fontSize + "px sans-serif";
    ctx.fillText(hex.toUpperCase(), cx, h - 60);
  }
  return true;
}

export function pickSettings(raw: unknown): Settings {
  const d = defaultSettings();
  if (typeof raw !== "object") {
    return d;
  }
  if (raw === null) {
    return d;
  }
  const o = raw as { [key: string]: unknown };
  const tab = o["tab"];
  const scheme = o["scheme"];
  const base = o["base"];
  const count = o["count"];
  const kind = o["exportKind"];
  const prefix = o["prefix"];
  return {
    tab: typeof tab === "string" && TAB_IDS.includes(tab) ? tab : d.tab,
    scheme: typeof scheme === "string" && SCHEME_IDS.includes(scheme) ? scheme : d.scheme,
    base: typeof base === "string" && cleanHex(base) !== "" ? cleanHex(base) : d.base,
    count: typeof count === "number" ? Math.round(clamp(count, MIN_COUNT, MAX_COUNT)) : d.count,
    exportKind: typeof kind === "string" && EXPORT_IDS.includes(kind) ? kind : d.exportKind,
    prefix: typeof prefix === "string" ? prefix.slice(0, MAX_PREFIX) : d.prefix,
  };
}

export function loadSettings(): Settings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (raw === null) {
      return defaultSettings();
    }
    return pickSettings(JSON.parse(raw));
  } catch {
    return defaultSettings();
  }
}

export function saveSettings(s: Settings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    return;
  }
}

export function loadSaved(): SavedPalette[] {
  try {
    const raw = window.localStorage.getItem(SAVED_KEY);
    if (raw === null) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    const out: SavedPalette[] = [];
    for (let i = 0; i < parsed.length && out.length < MAX_SAVED; i += 1) {
      const item: unknown = parsed[i];
      if (typeof item !== "object") {
        continue;
      }
      if (item === null) {
        continue;
      }
      const o = item as { [key: string]: unknown };
      const rawColors = o["colors"];
      if (!Array.isArray(rawColors)) {
        continue;
      }
      const colors: string[] = [];
      for (let j = 0; j < rawColors.length && colors.length < MAX_ANY; j += 1) {
        const c = cleanHex(String(rawColors[j] ?? ""));
        if (c !== "") {
          colors.push(c);
        }
      }
      if (colors.length < MIN_COUNT) {
        continue;
      }
      const idRaw = o["id"];
      const nameRaw = o["name"];
      out.push({
        id: typeof idRaw === "number" ? idRaw : i + 1,
        colors: colors,
        name: typeof nameRaw === "string" ? nameRaw : "",
      });
    }
    return out;
  } catch {
    return [];
  }
}

export function saveSaved(list: SavedPalette[]): void {
  try {
    window.localStorage.setItem(SAVED_KEY, JSON.stringify(list));
  } catch {
    return;
  }
}

export function nextSavedId(list: SavedPalette[]): number {
  let top = 0;
  for (let i = 0; i < list.length; i += 1) {
    const id = list[i]?.id ?? 0;
    if (id > top) {
      top = id;
    }
  }
  return top + 1;
}
