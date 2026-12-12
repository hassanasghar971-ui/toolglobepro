export const SETTINGS_KEY = "tgp-device-test-settings";

export const TAB_IDS: string[] = ["webcam", "mic", "speakers", "screen", "keyboard"];
export const RESOLUTION_IDS: string[] = ["auto", "480", "720", "1080"];
export const CLIP_SECONDS: number[] = [5, 10, 30];
export const TONE_FREQUENCIES: number[] = [60, 250, 440, 1000, 4000, 10000, 16000];
export const SWEEP_SECONDS = 10;
export const SWEEP_FROM = 20;
export const SWEEP_TO = 20000;

export interface DeviceSettings {
  tab: string;
  mirror: boolean;
  raw: boolean;
  volume: number;
  clipSeconds: number;
  resolution: string;
  facing: string;
  freq: number;
}

export const DEFAULT_SETTINGS: DeviceSettings = {
  tab: "webcam",
  mirror: true,
  raw: false,
  volume: 0.3,
  clipSeconds: 5,
  resolution: "auto",
  facing: "user",
  freq: 1000,
};

export interface LevelReading {
  rms: number;
  peak: number;
}

export interface ScreenColor {
  id: string;
  hex: string;
}

export interface KeySpec {
  code: string;
  label: string;
  w: number;
}

export interface KeyGroup {
  id: string;
  rows: KeySpec[][];
}

export function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}

export function measureLevel(samples: Float32Array): LevelReading {
  let sum = 0;
  let peak = 0;
  for (let i = 0; i < samples.length; i++) {
    const v = samples[i] ?? 0;
    sum += v * v;
    const a = Math.abs(v);
    if (a > peak) {
      peak = a;
    }
  }
  const rms = samples.length > 0 ? Math.sqrt(sum / samples.length) : 0;
  return { rms: rms, peak: peak };
}

export function levelToDb(x: number): number {
  if (x <= 0.00001) {
    return -100;
  }
  return clamp(20 * Math.log10(x), -100, 0);
}

export function dbToPercent(db: number): number {
  return clamp(((db + 80) / 80) * 100, 0, 100);
}

export function levelWord(rmsDb: number, peakAmp: number): string {
  if (peakAmp >= 0.99) {
    return "clipping";
  }
  if (rmsDb < -65) {
    return "silent";
  }
  if (rmsDb < -45) {
    return "quiet";
  }
  if (rmsDb < -8) {
    return "good";
  }
  return "loud";
}

export function averageLuma(data: ArrayLike<number>): number {
  let sum = 0;
  let count = 0;
  for (let i = 0; i + 2 < data.length; i += 4) {
    const r = data[i] ?? 0;
    const g = data[i + 1] ?? 0;
    const b = data[i + 2] ?? 0;
    sum += 0.2126 * r + 0.7152 * g + 0.0722 * b;
    count += 1;
  }
  return count > 0 ? sum / count : 0;
}

export function brightnessWord(avg: number): string {
  if (avg < 35) {
    return "dark";
  }
  if (avg < 70) {
    return "dim";
  }
  if (avg < 200) {
    return "good";
  }
  return "bright";
}

export function resolutionSize(id: string): number[] {
  if (id === "480") {
    return [640, 480];
  }
  if (id === "720") {
    return [1280, 720];
  }
  if (id === "1080") {
    return [1920, 1080];
  }
  return [0, 0];
}

export function sweepFrequency(elapsed: number): number {
  const t = clamp(elapsed / SWEEP_SECONDS, 0, 1);
  return SWEEP_FROM * Math.pow(SWEEP_TO / SWEEP_FROM, t);
}

export function hzText(n: number): string {
  if (n >= 1000) {
    return String(Math.round(n / 100) / 10) + " kHz";
  }
  return String(Math.round(n)) + " Hz";
}

export function clipExtension(mime: string): string {
  if (mime.includes("webm")) {
    return "webm";
  }
  if (mime.includes("mp4")) {
    return "m4a";
  }
  if (mime.includes("ogg")) {
    return "ogg";
  }
  return "audio";
}

export function formatBytes(n: number): string {
  if (n < 1024) {
    return String(n) + " B";
  }
  if (n < 1024 * 1024) {
    return (n / 1024).toFixed(1) + " KB";
  }
  return (n / (1024 * 1024)).toFixed(2) + " MB";
}

export const SCREEN_COLORS: ScreenColor[] = [
  { id: "black", hex: "#000000" },
  { id: "white", hex: "#ffffff" },
  { id: "red", hex: "#ff0000" },
  { id: "green", hex: "#00ff00" },
  { id: "blue", hex: "#0000ff" },
  { id: "yellow", hex: "#ffff00" },
  { id: "cyan", hex: "#00ffff" },
  { id: "magenta", hex: "#ff00ff" },
  { id: "grey", hex: "#808080" },
];

export function colorAt(i: number): ScreenColor {
  const n = SCREEN_COLORS.length;
  const idx = ((i % n) + n) % n;
  return SCREEN_COLORS[idx] ?? { id: "black", hex: "#000000" };
}

export function colorNumber(i: number): number {
  const n = SCREEN_COLORS.length;
  return ((i % n) + n) % n + 1;
}

function k(code: string, label: string, w?: number): KeySpec {
  return { code: code, label: label, w: w ?? 1 };
}

function sp(w?: number): KeySpec {
  return { code: "", label: "", w: w ?? 1 };
}

function letters(s: string): KeySpec[] {
  return s.split("").map((c) => k("Key" + c, c));
}

const fnRow: KeySpec[] = [k("Escape", "Esc")];
for (let i = 1; i <= 12; i++) {
  fnRow.push(k("F" + String(i), "F" + String(i)));
}

const numRow: KeySpec[] = [k("Backquote", "`")];
for (let i = 1; i <= 9; i++) {
  numRow.push(k("Digit" + String(i), String(i)));
}
numRow.push(k("Digit0", "0"));
numRow.push(k("Minus", "-"));
numRow.push(k("Equal", "="));
numRow.push(k("Backspace", "Bksp", 2));

const topRow: KeySpec[] = [k("Tab", "Tab", 1.5)]
  .concat(letters("QWERTYUIOP"))
  .concat([k("BracketLeft", "["), k("BracketRight", "]"), k("Backslash", "\u005c", 1.5)]);

const homeRow: KeySpec[] = [k("CapsLock", "Caps", 1.75)]
  .concat(letters("ASDFGHJKL"))
  .concat([k("Semicolon", ";"), k("Quote", "'"), k("Enter", "Enter", 2.25)]);

const bottomRow: KeySpec[] = [k("ShiftLeft", "Shift", 2.25)]
  .concat(letters("ZXCVBNM"))
  .concat([k("Comma", ","), k("Period", "."), k("Slash", "/"), k("ShiftRight", "Shift", 2.75)]);

const spaceRow: KeySpec[] = [
  k("ControlLeft", "Ctrl", 1.25),
  k("MetaLeft", "Win", 1.25),
  k("AltLeft", "Alt", 1.25),
  k("Space", "Space", 6.25),
  k("AltRight", "Alt", 1.25),
  k("MetaRight", "Win", 1.25),
  k("ContextMenu", "Menu", 1.25),
  k("ControlRight", "Ctrl", 1.25),
];

const navRows: KeySpec[][] = [
  [k("PrintScreen", "PrtSc"), k("ScrollLock", "ScrLk"), k("Pause", "Pause")],
  [k("Insert", "Ins"), k("Home", "Home"), k("PageUp", "PgUp")],
  [k("Delete", "Del"), k("End", "End"), k("PageDown", "PgDn")],
  [sp(), k("ArrowUp", "\u2191"), sp()],
  [k("ArrowLeft", "\u2190"), k("ArrowDown", "\u2193"), k("ArrowRight", "\u2192")],
];

const padRows: KeySpec[][] = [
  [k("NumLock", "Num"), k("NumpadDivide", "/"), k("NumpadMultiply", "*"), k("NumpadSubtract", "-")],
  [k("Numpad7", "7"), k("Numpad8", "8"), k("Numpad9", "9"), k("NumpadAdd", "+")],
  [k("Numpad4", "4"), k("Numpad5", "5"), k("Numpad6", "6"), sp()],
  [k("Numpad1", "1"), k("Numpad2", "2"), k("Numpad3", "3"), k("NumpadEnter", "Ent")],
  [k("Numpad0", "0", 2), k("NumpadDecimal", "."), sp()],
];

export const KEY_GROUPS: KeyGroup[] = [
  { id: "main", rows: [fnRow, numRow, topRow, homeRow, bottomRow, spaceRow] },
  { id: "nav", rows: navRows },
  { id: "numpad", rows: padRows },
];

export const ALL_KEY_CODES: string[] = [];
const LABELS: { [key: string]: string } = {};

KEY_GROUPS.forEach((g) => {
  g.rows.forEach((row) => {
    row.forEach((ks) => {
      if (ks.code !== "") {
        ALL_KEY_CODES.push(ks.code);
        LABELS[ks.code] = ks.label;
      }
    });
  });
});

export const TOTAL_KEYS = ALL_KEY_CODES.length;

export function labelForCode(code: string): string {
  return LABELS[code] ?? code;
}

export function pressedTotal(pressed: { [key: string]: boolean }): number {
  return ALL_KEY_CODES.filter((c) => pressed[c] === true).length;
}

export function missingCodes(pressed: { [key: string]: boolean }): string[] {
  return ALL_KEY_CODES.filter((c) => pressed[c] !== true);
}

export function loadSettings(): DeviceSettings {
  const out: DeviceSettings = { ...DEFAULT_SETTINGS };
  try {
    const stored = window.localStorage.getItem(SETTINGS_KEY);
    if (stored === null) {
      return out;
    }
    const o = JSON.parse(stored) as { [key: string]: unknown };
    const tab = o["tab"];
    if (typeof tab === "string" && TAB_IDS.includes(tab)) {
      out.tab = tab;
    }
    const mirror = o["mirror"];
    if (typeof mirror === "boolean") {
      out.mirror = mirror;
    }
    const rawSound = o["raw"];
    if (typeof rawSound === "boolean") {
      out.raw = rawSound;
    }
    const volume = o["volume"];
    if (typeof volume === "number" && volume >= 0.05 && volume <= 1) {
      out.volume = volume;
    }
    const clip = o["clipSeconds"];
    if (typeof clip === "number" && CLIP_SECONDS.includes(clip)) {
      out.clipSeconds = clip;
    }
    const res = o["resolution"];
    if (typeof res === "string" && RESOLUTION_IDS.includes(res)) {
      out.resolution = res;
    }
    const facing = o["facing"];
    if (typeof facing === "string" && ["user", "environment"].includes(facing)) {
      out.facing = facing;
    }
    const freq = o["freq"];
    if (typeof freq === "number" && TONE_FREQUENCIES.includes(freq)) {
      out.freq = freq;
    }
  } catch {
    return out;
  }
  return out;
}

export function saveSettings(s: DeviceSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    return;
  }
}
