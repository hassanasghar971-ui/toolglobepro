export const SETTINGS_KEY = "tgp-css-studio-settings";
export const MIN_STOPS = 2;
export const MAX_STOPS = 8;
export const MAX_LAYERS = 6;
export const TAB_IDS: string[] = ["gradient", "shadow", "radius"];
export const KIND_IDS: string[] = ["linear", "radial", "conic"];
export const SHAPE_IDS: string[] = ["circle", "ellipse"];
export const UNIT_IDS: string[] = ["px", "%"];

export interface SizeOption {
  id: string;
  label: string;
  w: number;
  h: number;
}

export const SIZES: SizeOption[] = [
  { id: "hd", label: "1920 x 1080", w: 1920, h: 1080 },
  { id: "square", label: "1080 x 1080", w: 1080, h: 1080 },
  { id: "story", label: "1080 x 1920", w: 1080, h: 1920 },
  { id: "uhd", label: "3840 x 2160", w: 3840, h: 2160 },
];

export const DEFAULT_SIZE: SizeOption = { id: "hd", label: "1920 x 1080", w: 1920, h: 1080 };

export interface ColorStop {
  id: number;
  color: string;
  alpha: number;
  pos: number;
}

export interface GradientState {
  kind: string;
  angle: number;
  posX: number;
  posY: number;
  shape: string;
  stops: ColorStop[];
}

export interface ShadowLayer {
  id: number;
  x: number;
  y: number;
  blur: number;
  spread: number;
  color: string;
  alpha: number;
  inset: boolean;
}

export interface ShadowState {
  layers: ShadowLayer[];
  boxColor: string;
  pageColor: string;
  radius: number;
}

export interface RadiusState {
  advanced: boolean;
  unit: string;
  h: number[];
  v: number[];
}

export interface CssSettings {
  tab: string;
  sizeId: string;
  gradient: GradientState;
  shadow: ShadowState;
  radius: RadiusState;
}

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

let idCounter = 1;

export function newId(): number {
  idCounter += 1;
  return idCounter;
}

export function normalizeHex(text: string): string {
  let t = text.trim().toLowerCase();
  if (t.startsWith("#")) t = t.slice(1);
  if (t.length === 3) t = t.split("").map((ch) => ch + ch).join("");
  return /^[0-9a-f]{6}$/.test(t) ? "#" + t : "";
}

export function hexToRgb(hex: string): Rgb {
  const clean = normalizeHex(hex);
  if (clean === "") return { r: 0, g: 0, b: 0 };
  return {
    r: parseInt(clean.slice(1, 3), 16),
    g: parseInt(clean.slice(3, 5), 16),
    b: parseInt(clean.slice(5, 7), 16),
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const part = (n: number): string => Math.max(0, Math.min(255, n)).toString(16).padStart(2, "0");
  return "#" + part(r) + part(g) + part(b);
}

export function mixHex(a: string, b: string): string {
  const x = hexToRgb(a);
  const y = hexToRgb(b);
  return rgbToHex(Math.round((x.r + y.r) / 2), Math.round((x.g + y.g) / 2), Math.round((x.b + y.b) / 2));
}

function trimNumber(n: number): string {
  return String(Math.round(n * 100) / 100);
}

export function colorCss(hex: string, alpha: number): string {
  const clean = normalizeHex(hex);
  const base = clean === "" ? "#000000" : clean;
  if (alpha >= 100) return base;
  const rgb = hexToRgb(base);
  return "rgba(" + rgb.r + ", " + rgb.g + ", " + rgb.b + ", " + trimNumber(alpha / 100) + ")";
}

function asRecord(value: unknown): { [key: string]: unknown } {
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    return value as { [key: string]: unknown };
  }
  return {};
}

function num(value: unknown, low: number, high: number, fallback: number): number {
  if (typeof value !== "number") return fallback;
  if (!Number.isFinite(value)) return fallback;
  return Math.min(high, Math.max(low, Math.round(value)));
}

function pick(value: unknown, allowed: string[], fallback: string): string {
  if (typeof value === "string" && allowed.includes(value)) return value;
  return fallback;
}

function colorOr(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const hex = normalizeHex(value);
  return hex === "" ? fallback : hex;
}

function stop(color: string, pos: number): ColorStop {
  return { id: newId(), color, alpha: 100, pos };
}

function makeGradient(kind: string, angle: number, stops: ColorStop[]): GradientState {
  return { kind, angle, posX: 50, posY: 50, shape: "circle", stops };
}

export function defaultGradient(): GradientState {
  return makeGradient("linear", 135, [stop("#6366f1", 0), stop("#ec4899", 100)]);
}

export function gradientPreset(id: string): GradientState {
  switch (id) {
    case "sunset":
      return makeGradient("linear", 135, [stop("#ff7e5f", 0), stop("#feb47b", 100)]);
    case "ocean":
      return makeGradient("linear", 135, [stop("#2193b0", 0), stop("#6dd5ed", 100)]);
    case "mint":
      return makeGradient("linear", 90, [stop("#11998e", 0), stop("#38ef7d", 100)]);
    case "peach":
      return makeGradient("linear", 135, [stop("#ed4264", 0), stop("#ffedbc", 100)]);
    case "midnight":
      return makeGradient("linear", 180, [stop("#0f2027", 0), stop("#203a43", 50), stop("#2c5364", 100)]);
    case "aurora":
      return makeGradient("linear", 120, [stop("#12c2e9", 0), stop("#c471ed", 50), stop("#f64f59", 100)]);
    case "neon":
      return makeGradient("linear", 90, [stop("#f857a6", 0), stop("#ff5858", 100)]);
    case "gold":
      return makeGradient("linear", 135, [stop("#f7971e", 0), stop("#ffd200", 100)]);
    case "spotlight":
      return { ...makeGradient("radial", 0, [stop("#fde68a", 0), stop("#7c2d12", 100)]), posY: 30 };
    case "wheel":
      return makeGradient("conic", 0, [
        stop("#ff0000", 0),
        stop("#ffff00", 17),
        stop("#00ff00", 33),
        stop("#00ffff", 50),
        stop("#0000ff", 67),
        stop("#ff00ff", 83),
        stop("#ff0000", 100),
      ]);
    default:
      return defaultGradient();
  }
}

export function sortedStops(stops: ColorStop[]): ColorStop[] {
  return [...stops].sort((a, b) => a.pos - b.pos);
}

export function reverseStops(stops: ColorStop[]): ColorStop[] {
  return sortedStops(stops)
    .map((s) => ({ ...s, pos: 100 - s.pos }))
    .reverse();
}

export function spreadStops(stops: ColorStop[]): ColorStop[] {
  const list = sortedStops(stops);
  const last = list.length - 1;
  return list.map((s, i) => ({ ...s, pos: last <= 0 ? 0 : Math.round((i * 100) / last) }));
}

export function insertStop(stops: ColorStop[]): ColorStop[] {
  if (stops.length >= MAX_STOPS) return stops;
  const list = sortedStops(stops);
  let bestIndex = 0;
  let bestGap = -1;
  for (let i = 0; i < list.length - 1; i += 1) {
    const a = list[i];
    const b = list[i + 1];
    if (a !== undefined && b !== undefined) {
      const gap = b.pos - a.pos;
      if (gap > bestGap) {
        bestGap = gap;
        bestIndex = i;
      }
    }
  }
  const left = list[bestIndex];
  const right = list[bestIndex + 1];
  if (left === undefined) return stops;
  if (right === undefined) return stops;
  const added: ColorStop = {
    id: newId(),
    color: mixHex(left.color, right.color),
    alpha: Math.round((left.alpha + right.alpha) / 2),
    pos: Math.round((left.pos + right.pos) / 2),
  };
  return [...stops, added];
}

function hslToHex(h: number, s: number, l: number): string {
  const sat = s / 100;
  const light = l / 100;
  const k = (n: number): number => (n + h / 30) % 12;
  const a = sat * Math.min(light, 1 - light);
  const f = (n: number): number => light - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const toHex = (x: number): string => Math.round(x * 255).toString(16).padStart(2, "0");
  return "#" + toHex(f(0)) + toHex(f(8)) + toHex(f(4));
}

export function randomGradient(current: GradientState): GradientState {
  const count = 2 + Math.floor(Math.random() * 3);
  const base = Math.floor(Math.random() * 360);
  const step = 30 + Math.floor(Math.random() * 60);
  const stops: ColorStop[] = [];
  for (let i = 0; i < count; i += 1) {
    const color = hslToHex(
      (base + i * step) % 360,
      70 + Math.floor(Math.random() * 20),
      50 + Math.floor(Math.random() * 15),
    );
    stops.push(stop(color, Math.round((i * 100) / (count - 1))));
  }
  const angle = Math.floor(Math.random() * 24) * 15;
  return { ...current, angle, stops };
}

function stopList(stops: ColorStop[]): string {
  return sortedStops(stops)
    .map((s) => colorCss(s.color, s.alpha) + " " + s.pos + "%")
    .join(", ");
}

export function gradientValue(g: GradientState): string {
  const list = stopList(g.stops);
  if (g.kind === "radial") {
    return "radial-gradient(" + g.shape + " at " + g.posX + "% " + g.posY + "%, " + list + ")";
  }
  if (g.kind === "conic") {
    return "conic-gradient(from " + g.angle + "deg at " + g.posX + "% " + g.posY + "%, " + list + ")";
  }
  return "linear-gradient(" + g.angle + "deg, " + list + ")";
}

function tw(value: string): string {
  return value.replace(/ \/ /g, "/").replace(/ /g, "_");
}

export function gradientCss(g: GradientState): string {
  const first = sortedStops(g.stops)[0];
  const fallback = first === undefined ? "#000000" : first.color;
  return "background: " + fallback + ";\nbackground: " + gradientValue(g) + ";";
}

export function gradientTailwind(g: GradientState): string {
  return "bg-[" + tw(gradientValue(g)) + "]";
}

export function paintGradient(ctx: CanvasRenderingContext2D, g: GradientState, w: number, h: number): boolean {
  const stops = sortedStops(g.stops);
  const addStops = (grad: CanvasGradient): void => {
    for (const s of stops) {
      grad.addColorStop(Math.min(1, Math.max(0, s.pos / 100)), colorCss(s.color, s.alpha));
    }
  };
  if (g.kind === "linear") {
    const rad = (g.angle * Math.PI) / 180;
    const dx = Math.sin(rad);
    const dy = -Math.cos(rad);
    const len = Math.abs(w * Math.sin(rad)) + Math.abs(h * Math.cos(rad));
    const cx = w / 2;
    const cy = h / 2;
    const grad = ctx.createLinearGradient(
      cx - (dx * len) / 2,
      cy - (dy * len) / 2,
      cx + (dx * len) / 2,
      cy + (dy * len) / 2,
    );
    addStops(grad);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    return true;
  }
  const cx = (g.posX / 100) * w;
  const cy = (g.posY / 100) * h;
  if (g.kind === "radial") {
    const rxs = Math.max(cx, w - cx);
    const rys = Math.max(cy, h - cy);
    let rx = Math.hypot(rxs, rys);
    let ry = rx;
    if (g.shape === "ellipse") {
      rx = Math.SQRT2 * rxs;
      ry = Math.SQRT2 * rys;
    }
    rx = Math.max(rx, 0.001);
    ry = Math.max(ry, 0.001);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(rx, ry);
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    addStops(grad);
    ctx.fillStyle = grad;
    ctx.fillRect(-cx / rx, -cy / ry, w / rx, h / ry);
    ctx.restore();
    return true;
  }
  if (typeof ctx.createConicGradient !== "function") return false;
  const grad = ctx.createConicGradient(((g.angle - 90) * Math.PI) / 180, cx, cy);
  addStops(grad);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  return true;
}

function layer(
  x: number,
  y: number,
  blur: number,
  spread: number,
  color: string,
  alpha: number,
  inset: boolean,
): ShadowLayer {
  return { id: newId(), x, y, blur, spread, color, alpha, inset };
}

export function newLayer(): ShadowLayer {
  return layer(0, 4, 12, 0, "#000000", 20, false);
}

export function shadowPreset(id: string): ShadowState {
  switch (id) {
    case "layered":
      return {
        layers: [
          layer(0, 1, 1, 0, "#000000", 7, false),
          layer(0, 2, 2, 0, "#000000", 7, false),
          layer(0, 4, 4, 0, "#000000", 7, false),
          layer(0, 8, 8, 0, "#000000", 7, false),
          layer(0, 16, 16, 0, "#000000", 7, false),
        ],
        boxColor: "#ffffff",
        pageColor: "#f1f5f9",
        radius: 16,
      };
    case "lift":
      return {
        layers: [layer(0, 1, 3, 0, "#000000", 12, false), layer(0, 12, 28, -6, "#000000", 22, false)],
        boxColor: "#ffffff",
        pageColor: "#f8fafc",
        radius: 12,
      };
    case "hard":
      return {
        layers: [layer(6, 6, 0, 0, "#000000", 100, false)],
        boxColor: "#fde047",
        pageColor: "#ffffff",
        radius: 8,
      };
    case "glow":
      return {
        layers: [layer(0, 0, 24, 4, "#6366f1", 60, false), layer(0, 0, 60, 10, "#6366f1", 30, false)],
        boxColor: "#1e293b",
        pageColor: "#0f172a",
        radius: 16,
      };
    case "pressed":
      return {
        layers: [layer(0, 3, 8, 0, "#000000", 30, true), layer(0, -1, 0, 0, "#ffffff", 70, true)],
        boxColor: "#e2e8f0",
        pageColor: "#f1f5f9",
        radius: 16,
      };
    case "neumorphic":
      return {
        layers: [layer(9, 9, 16, 0, "#a3b1c6", 100, false), layer(-9, -9, 16, 0, "#ffffff", 100, false)],
        boxColor: "#e0e5ec",
        pageColor: "#e0e5ec",
        radius: 24,
      };
    default:
      return {
        layers: [layer(0, 10, 30, -8, "#0f172a", 25, false)],
        boxColor: "#ffffff",
        pageColor: "#f1f5f9",
        radius: 16,
      };
  }
}

function px(n: number): string {
  return n === 0 ? "0" : n + "px";
}

function layerCss(l: ShadowLayer): string {
  const parts = [l.inset ? "inset" : "", px(l.x), px(l.y), px(l.blur), px(l.spread), colorCss(l.color, l.alpha)];
  return parts.filter((p) => p !== "").join(" ");
}

export function shadowValue(layers: ShadowLayer[]): string {
  if (layers.length === 0) return "none";
  return layers.map(layerCss).join(", ");
}

export function shadowCss(s: ShadowState): string {
  if (s.layers.length === 0) return "box-shadow: none;";
  if (s.layers.length === 1) return "box-shadow: " + shadowValue(s.layers) + ";";
  return "box-shadow:\n    " + s.layers.map(layerCss).join(",\n    ") + ";";
}

export function shadowTailwind(s: ShadowState): string {
  if (s.layers.length === 0) return "shadow-none";
  return "shadow-[" + tw(s.layers.map(layerCss).join(",")) + "]";
}

function corners(n: number): number[] {
  return [n, n, n, n];
}

export function radiusPreset(id: string): RadiusState {
  switch (id) {
    case "square":
      return { advanced: false, unit: "px", h: corners(0), v: corners(0) };
    case "round":
      return { advanced: false, unit: "px", h: corners(24), v: corners(24) };
    case "pill":
      return { advanced: false, unit: "px", h: corners(100), v: corners(100) };
    case "circle":
      return { advanced: false, unit: "%", h: corners(50), v: corners(50) };
    case "leaf":
      return { advanced: false, unit: "%", h: [0, 50, 0, 50], v: [0, 50, 0, 50] };
    case "blob":
      return { advanced: true, unit: "%", h: [30, 70, 70, 30], v: [30, 30, 70, 70] };
    case "egg":
      return { advanced: true, unit: "%", h: corners(50), v: [60, 60, 40, 40] };
    case "bubble":
      return { advanced: false, unit: "px", h: [20, 20, 20, 0], v: [20, 20, 20, 0] };
    default:
      return { advanced: false, unit: "px", h: corners(12), v: corners(12) };
  }
}

function sizeText(n: number, unit: string): string {
  return n === 0 ? "0" : String(n) + unit;
}

function cornerList(v: number[], unit: string): string {
  const a = v[0] ?? 0;
  const b = v[1] ?? 0;
  const c = v[2] ?? 0;
  const d = v[3] ?? 0;
  const ta = sizeText(a, unit);
  const tb = sizeText(b, unit);
  const tc = sizeText(c, unit);
  const td = sizeText(d, unit);
  if (a === b && b === c && c === d) return ta;
  if (a === c && b === d) return ta + " " + tb;
  if (b === d) return ta + " " + tb + " " + tc;
  return ta + " " + tb + " " + tc + " " + td;
}

export function radiusValue(r: RadiusState): string {
  const across = cornerList(r.h, r.unit);
  if (!r.advanced) return across;
  const down = cornerList(r.v, r.unit);
  return down === across ? across : across + " / " + down;
}

export function radiusCss(r: RadiusState): string {
  return "border-radius: " + radiusValue(r) + ";";
}

export function radiusTailwind(r: RadiusState): string {
  return "rounded-[" + tw(radiusValue(r)) + "]";
}

export function defaultSettings(): CssSettings {
  return {
    tab: "gradient",
    sizeId: "hd",
    gradient: defaultGradient(),
    shadow: shadowPreset("soft"),
    radius: radiusPreset("soft"),
  };
}

function cleanGradient(value: unknown, fallback: GradientState): GradientState {
  const raw = asRecord(value);
  const list = Array.isArray(raw["stops"]) ? (raw["stops"] as unknown[]) : [];
  const stops: ColorStop[] = [];
  for (const item of list) {
    if (stops.length >= MAX_STOPS) break;
    const s = asRecord(item);
    stops.push({
      id: newId(),
      color: colorOr(s["color"], "#000000"),
      alpha: num(s["alpha"], 0, 100, 100),
      pos: num(s["pos"], 0, 100, 0),
    });
  }
  if (stops.length < MIN_STOPS) return fallback;
  return {
    kind: pick(raw["kind"], KIND_IDS, fallback.kind),
    angle: num(raw["angle"], 0, 360, fallback.angle),
    posX: num(raw["posX"], 0, 100, 50),
    posY: num(raw["posY"], 0, 100, 50),
    shape: pick(raw["shape"], SHAPE_IDS, fallback.shape),
    stops,
  };
}

function cleanShadow(value: unknown, fallback: ShadowState): ShadowState {
  const raw = asRecord(value);
  const hasLayers = Array.isArray(raw["layers"]);
  const list = hasLayers ? (raw["layers"] as unknown[]) : [];
  const layers: ShadowLayer[] = [];
  for (const item of list) {
    if (layers.length >= MAX_LAYERS) break;
    const l = asRecord(item);
    layers.push({
      id: newId(),
      x: num(l["x"], -100, 100, 0),
      y: num(l["y"], -100, 100, 4),
      blur: num(l["blur"], 0, 200, 12),
      spread: num(l["spread"], -100, 100, 0),
      color: colorOr(l["color"], "#000000"),
      alpha: num(l["alpha"], 0, 100, 20),
      inset: l["inset"] === true,
    });
  }
  return {
    layers: hasLayers ? layers : fallback.layers,
    boxColor: colorOr(raw["boxColor"], fallback.boxColor),
    pageColor: colorOr(raw["pageColor"], fallback.pageColor),
    radius: num(raw["radius"], 0, 100, fallback.radius),
  };
}

function cleanFour(value: unknown, max: number, fallback: number[]): number[] {
  const list = Array.isArray(value) ? (value as unknown[]) : [];
  return [0, 1, 2, 3].map((i) => num(list[i], 0, max, fallback[i] ?? 0));
}

function cleanRadius(value: unknown, fallback: RadiusState): RadiusState {
  const raw = asRecord(value);
  const unit = pick(raw["unit"], UNIT_IDS, fallback.unit);
  const max = unit === "%" ? 100 : 200;
  return {
    advanced: raw["advanced"] === true,
    unit,
    h: cleanFour(raw["h"], max, fallback.h),
    v: cleanFour(raw["v"], max, fallback.v),
  };
}

export function loadSettings(): CssSettings {
  const base = defaultSettings();
  try {
    const stored = window.localStorage.getItem(SETTINGS_KEY);
    if (stored === null) return base;
    const raw = asRecord(JSON.parse(stored));
    return {
      tab: pick(raw["tab"], TAB_IDS, base.tab),
      sizeId: pick(
        raw["sizeId"],
        SIZES.map((s) => s.id),
        base.sizeId,
      ),
      gradient: cleanGradient(raw["gradient"], base.gradient),
      shadow: cleanShadow(raw["shadow"], base.shadow),
      radius: cleanRadius(raw["radius"], base.radius),
    };
  } catch {
    return base;
  }
}

export function saveSettings(settings: CssSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    return;
  }
}
