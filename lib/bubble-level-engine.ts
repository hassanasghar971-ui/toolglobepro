/* lib/bubble-level-engine.ts - pure logic, no DOM, no user-facing strings */

export const TAB_KEYS: string[] = ["level", "edge", "slope"];
export const UNIT_KEYS: string[] = ["deg", "pct", "mmm"];
export const TOL_KEYS: string[] = ["0.1", "0.5", "1", "2"];
export const SLOPE_MODES: string[] = ["deg", "pct", "ratio", "mmm", "riserun"];
export const RANGE_DEG = 10;
export const FIELD_MAX = 12;

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Reading {
  x: number;
  y: number;
  z: number;
  ang: number;
}

export interface Settings {
  tab: string;
  unit: string;
  tol: string;
  offX: number;
  offY: number;
  offFlatAng: number;
  offEdge: number;
  offEdgeAng: number;
  slopeMode: string;
  slopeA: string;
  slopeB: string;
}

export interface SlopeOut {
  deg: number;
  pct: number;
  ratio: number;
  mmm: number;
  flat: boolean;
}

export interface SlopeRes {
  ok: boolean;
  reason: string;
  out: SlopeOut;
}

export function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

export function defaultSettings(): Settings {
  return {
    tab: "level",
    unit: "deg",
    tol: "0.5",
    offX: 0,
    offY: 0,
    offFlatAng: 0,
    offEdge: 0,
    offEdgeAng: 0,
    slopeMode: "deg",
    slopeA: "",
    slopeB: "",
  };
}

export function exampleSlope(): Partial<Settings> {
  return { slopeMode: "riserun", slopeA: "150", slopeB: "1800" };
}

function numIn(v: unknown, lo: number, hi: number, def: number): number {
  return typeof v === "number" && isFinite(v) ? clamp(v, lo, hi) : def;
}

function strIn(v: unknown, def: string): string {
  return typeof v === "string" ? v.slice(0, FIELD_MAX) : def;
}

function keyIn(v: unknown, keys: string[], def: string): string {
  return typeof v === "string" && keys.indexOf(v) >= 0 ? v : def;
}

export function mergeSettings(raw: unknown): Settings {
  const base = defaultSettings();
  if (raw === null || typeof raw !== "object") return base;
  const r = raw as Record<string, unknown>;
  return {
    tab: keyIn(r.tab, TAB_KEYS, base.tab),
    unit: keyIn(r.unit, UNIT_KEYS, base.unit),
    tol: keyIn(r.tol, TOL_KEYS, base.tol),
    offX: numIn(r.offX, -90, 90, 0),
    offY: numIn(r.offY, -90, 90, 0),
    offFlatAng: numIn(r.offFlatAng, 0, 359, 0),
    offEdge: numIn(r.offEdge, -90, 90, 0),
    offEdgeAng: numIn(r.offEdgeAng, 0, 359, 0),
    slopeMode: keyIn(r.slopeMode, SLOPE_MODES, base.slopeMode),
    slopeA: strIn(r.slopeA, ""),
    slopeB: strIn(r.slopeB, ""),
  };
}

const RAD = Math.PI / 180;

/* World "up" in the phone's own frame, from the W3C beta and gamma angles. */
export function upVector(beta: number, gamma: number): Vec3 {
  const b = beta * RAD;
  const g = gamma * RAD;
  return {
    x: -Math.cos(b) * Math.sin(g),
    y: Math.sin(b),
    z: Math.cos(b) * Math.cos(g),
  };
}

/* Turn the phone-frame vector into the frame the user sees (screen turned 0, 90, 180, 270). */
export function toScreen(v: Vec3, ang: number): Reading {
  const q = ((Math.round(ang / 90) % 4) + 4) % 4;
  if (q === 1) return { x: -v.y, y: v.x, z: v.z, ang };
  if (q === 2) return { x: -v.x, y: -v.y, z: v.z, ang };
  if (q === 3) return { x: v.y, y: -v.x, z: v.z, ang };
  return { x: v.x, y: v.y, z: v.z, ang };
}

export function smoothVec(prev: Vec3, next: Vec3, k: number): Vec3 {
  const x = prev.x + (next.x - prev.x) * k;
  const y = prev.y + (next.y - prev.y) * k;
  const z = prev.z + (next.z - prev.z) * k;
  const len = Math.sqrt(x * x + y * y + z * z);
  if (len < 0.000001) return next;
  return { x: x / len, y: y / len, z: z / len };
}

export function flatAngles(r: Reading) {
  return {
    x: Math.asin(clamp(r.x, -1, 1)) / RAD,
    y: Math.asin(clamp(r.y, -1, 1)) / RAD,
    ok: r.z > 0.7,
    faceDown: r.z < -0.7,
  };
}

/* Angle of the phone's left-right line against the horizon, folded to -90..90. Positive = right side higher. */
export function edgeAngle(r: Reading) {
  const m = Math.hypot(r.x, r.y);
  let a = Math.atan2(r.x, r.y) / RAD;
  if (a > 90) a = 180 - a;
  if (a < -90) a = -180 - a;
  return { angle: a, ok: m > 0.5 };
}

export function demoReading(tab: string): Reading {
  if (tab === "edge") {
    const a = 2.5 * RAD;
    return { x: Math.sin(a), y: Math.cos(a), z: 0, ang: 0 };
  }
  const x = Math.sin(3.2 * RAD);
  const y = Math.sin(-1.5 * RAD);
  return { x, y, z: Math.sqrt(Math.max(0, 1 - x * x - y * y)), ang: 0 };
}

export function convertAngle(deg: number, unit: string): number {
  if (unit === "pct") return Math.tan(deg * RAD) * 100;
  if (unit === "mmm") return Math.tan(deg * RAD) * 1000;
  return deg;
}

export function fmtNum(n: number, max: number): string {
  let f = n.toFixed(max);
  if (Number(f) === 0) f = (0).toFixed(max);
  if (f.indexOf(".") >= 0) f = f.replace(/0+$/, "").replace(/\.$/, "");
  return f;
}

export function parseField(s: string): { state: string; value: number } {
  const t = s.trim().replace(",", ".");
  if (t === "") return { state: "empty", value: 0 };
  if (!/^-?\d*\.?\d*$/.test(t)) return { state: "bad", value: 0 };
  if (!/\d/.test(t)) return { state: "bad", value: 0 };
  const n = Number(t);
  if (!isFinite(n)) return { state: "bad", value: 0 };
  if (n < 0) return { state: "neg", value: 0 };
  return { state: "ok", value: n };
}

const ZERO_OUT: SlopeOut = { deg: 0, pct: 0, ratio: 0, mmm: 0, flat: true };

function fail(reason: string): SlopeRes {
  return { ok: false, reason, out: ZERO_OUT };
}

function fromSlope(slope: number): SlopeRes {
  return {
    ok: true,
    reason: "",
    out: {
      deg: Math.atan(slope) / RAD,
      pct: slope * 100,
      ratio: slope > 0 ? 1 / slope : 0,
      mmm: slope * 1000,
      flat: slope === 0,
    },
  };
}

export function slopeFrom(mode: string, aStr: string, bStr: string): SlopeRes {
  const a = parseField(aStr);
  if (a.state !== "ok") return fail(a.state);
  if (mode === "deg") {
    if (a.value > 89.9) return fail("range");
    return fromSlope(Math.tan(a.value * RAD));
  }
  if (mode === "pct") {
    if (a.value > 100000) return fail("range");
    return fromSlope(a.value / 100);
  }
  if (mode === "ratio") {
    if (a.value < 0.01) return fail("range");
    if (a.value > 1000000) return fail("range");
    return fromSlope(1 / a.value);
  }
  if (mode === "mmm") {
    if (a.value > 100000) return fail("range");
    return fromSlope(a.value / 1000);
  }
  if (mode === "riserun") {
    if (a.value > 1000000000) return fail("range");
    const b = parseField(bStr);
    if (b.state !== "ok") return fail(b.state + "B");
    if (b.value <= 0) return fail("rangeB");
    if (b.value > 1000000000) return fail("rangeB");
    return fromSlope(a.value / b.value);
  }
  return fail("bad");
}

export function encodeShare(mode: string, a: string, b: string): string {
  return mode + ";" + a + ";" + b;
}

export function decodeShare(raw: string) {
  const bad = { ok: false, mode: "deg", a: "", b: "" };
  const p = raw.split(";");
  if (p.length !== 3) return bad;
  const mode = p[0] ?? "";
  const a = p[1] ?? "";
  const b = p[2] ?? "";
  if (SLOPE_MODES.indexOf(mode) < 0) return bad;
  if (a.length > FIELD_MAX) return bad;
  if (b.length > FIELD_MAX) return bad;
  if (!/^[\d.,-]*$/.test(a)) return bad;
  if (!/^[\d.,-]*$/.test(b)) return bad;
  return { ok: true, mode, a, b };
}
