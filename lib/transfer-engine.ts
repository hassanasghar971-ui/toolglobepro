export interface SpeedUnit {
  id: string;
  label: string;
  bits: number;
}

export interface SpeedRow {
  label: string;
  value: number;
}

export interface TransferSettings {
  tab: string;
  sizeBase: number;
  sizeUnit: number;
  speedUnit: string;
  efficiency: string;
}

export interface DurationWords {
  day: string;
  hour: string;
  minute: string;
  second: string;
  under: string;
  over: string;
}

export interface ParsedSize {
  ok: boolean;
  value: number;
  unitIndex: number;
}

export interface BestSize {
  value: number;
  unitIndex: number;
}

export interface QueueItem {
  id: number;
  bytes: number;
}

export interface SizePreset {
  value: number;
  unit: number;
}

export const SETTINGS_KEY = "tgp-download-time-settings";
export const MAX_VALUE = 1000000000000;
export const MAX_QUEUE = 50;

export const TAB_IDS: string[] = ["time", "needed", "data", "units"];
export const SIZE_UNIT_LABELS: string[] = ["B", "KB", "MB", "GB", "TB"];
export const BIT_UNIT_LABELS: string[] = ["bps", "Kbps", "Mbps", "Gbps"];
export const BIT_UNIT_DIVISORS: number[] = [1, 1000, 1000000, 1000000000];

export const SPEED_UNITS: SpeedUnit[] = [
  { id: "kbit", label: "Kbps", bits: 1000 },
  { id: "mbit", label: "Mbps", bits: 1000000 },
  { id: "gbit", label: "Gbps", bits: 1000000000 },
  { id: "kbyte", label: "KB/s", bits: 8000 },
  { id: "mbyte", label: "MB/s", bits: 8000000 },
  { id: "gbyte", label: "GB/s", bits: 8000000000 },
];

export const SIZE_PRESETS: SizePreset[] = [
  { value: 4, unit: 2 },
  { value: 8, unit: 2 },
  { value: 150, unit: 2 },
  { value: 4, unit: 3 },
  { value: 60, unit: 3 },
];

export const SPEED_PRESETS: number[] = [5, 10, 25, 50, 100, 300, 1000];
export const COMPARE_SPEEDS: number[] = [2, 5, 10, 25, 50, 100, 300, 500, 1000];
export const BITRATE_KBPS: number[] = [128, 320, 1500, 5000, 15000];
export const EFFICIENCY_CHIPS: number[] = [100, 90, 80, 70, 50];

export const EXAMPLE = { size: "4", speed: "50", hours: "1" };

export const DEFAULT_SETTINGS: TransferSettings = {
  tab: "time",
  sizeBase: 1000,
  sizeUnit: 3,
  speedUnit: "mbit",
  efficiency: "90",
};

const SIZE_ALIASES: [string, number][] = [
  ["b", 0],
  ["byte", 0],
  ["bytes", 0],
  ["k", 1],
  ["kb", 1],
  ["kib", 1],
  ["kilobyte", 1],
  ["kilobytes", 1],
  ["m", 2],
  ["mb", 2],
  ["mib", 2],
  ["megabyte", 2],
  ["megabytes", 2],
  ["g", 3],
  ["gb", 3],
  ["gib", 3],
  ["gigabyte", 3],
  ["gigabytes", 3],
  ["t", 4],
  ["tb", 4],
  ["tib", 4],
  ["terabyte", 4],
  ["terabytes", 4],
];

export function normalizeDigits(text: string): string {
  return Array.from(text)
    .map((ch) => {
      const code = ch.codePointAt(0) ?? 0;
      if (code >= 1632 && code <= 1641) return String(code - 1632);
      if (code >= 1776 && code <= 1785) return String(code - 1776);
      if (code === 1643) return ".";
      if (code === 1644) return ",";
      return ch;
    })
    .join("");
}

export function parseNumber(text: string): number {
  const t = normalizeDigits(text).trim().replace(/\s/g, "");
  if (t === "") return Number.NaN;
  const thousands = /^\d{1,3}(,\d{3})+(\.\d+)?$/;
  const clean = thousands.test(t) ? t.replace(/,/g, "") : t.replace(",", ".");
  const plain = /^\d*\.?\d+$/.test(clean);
  const trailing = /^\d+\.$/.test(clean);
  if (!plain && !trailing) return Number.NaN;
  return Number(clean);
}

export function clampEfficiency(text: string): number {
  const n = parseNumber(text);
  if (!Number.isFinite(n)) return Number.NaN;
  if (n < 1 || n > 100) return Number.NaN;
  return n;
}

function partValue(text: string): number {
  if (text.trim() === "") return 0;
  return parseNumber(text);
}

export function totalSeconds(h: string, m: string, s: string): number {
  const hv = partValue(h);
  const mv = partValue(m);
  const sv = partValue(s);
  if (!Number.isFinite(hv + mv + sv)) return Number.NaN;
  if (hv > MAX_VALUE) return Number.NaN;
  if (mv > MAX_VALUE) return Number.NaN;
  if (sv > MAX_VALUE) return Number.NaN;
  const total = hv * 3600 + mv * 60 + sv;
  if (total <= 0) return Number.NaN;
  return total;
}

export function sizeToBytes(value: number, unitIndex: number, base: number): number {
  return value * Math.pow(base, unitIndex);
}

export function bytesToBest(bytes: number, base: number): BestSize {
  for (let i = 4; i >= 1; i -= 1) {
    const size = Math.pow(base, i);
    if (bytes >= size) return { value: bytes / size, unitIndex: i };
  }
  return { value: bytes, unitIndex: 0 };
}

export function bestBitSpeed(bps: number): BestSize {
  for (let i = 3; i >= 1; i -= 1) {
    const div = BIT_UNIT_DIVISORS[i] ?? 1;
    if (bps >= div) return { value: bps / div, unitIndex: i };
  }
  return { value: bps, unitIndex: 0 };
}

export function speedUnitBits(id: string): number {
  const found = SPEED_UNITS.find((u) => u.id === id);
  return found === undefined ? 1000000 : found.bits;
}

export function speedUnitLabel(id: string): string {
  const found = SPEED_UNITS.find((u) => u.id === id);
  return found === undefined ? "Mbps" : found.label;
}

export function isByteUnit(id: string): boolean {
  return id.indexOf("byte") >= 0;
}

export function speedTable(bps: number): SpeedRow[] {
  return SPEED_UNITS.map((unit) => ({ label: unit.label, value: bps / unit.bits }));
}

export function transferSeconds(bytes: number, bps: number, effPct: number): number {
  return (bytes * 8) / (bps * (effPct / 100));
}

export function requiredBps(bytes: number, seconds: number, effPct: number): number {
  return (bytes * 8) / seconds / (effPct / 100);
}

export function bytesInTime(bps: number, seconds: number, effPct: number): number {
  return (bps * (effPct / 100) * seconds) / 8;
}

export function formatNumber(n: number): string {
  if (!Number.isFinite(n)) return "-";
  const a = Math.abs(n);
  if (a > 0 && a < 0.000001) return "<0.000001";
  const digits = a >= 1000 ? 0 : a >= 100 ? 1 : a >= 1 ? 2 : a >= 0.01 ? 4 : 6;
  const rounded = Number(n.toFixed(digits));
  return rounded.toLocaleString("en-US", { maximumFractionDigits: digits });
}

export function formatDuration(seconds: number, words: DurationWords): string {
  if (!Number.isFinite(seconds)) return "-";
  if (seconds < 1) return words.under;
  if (seconds > 3153600000) return words.over;
  const total = Math.round(seconds);
  const d = Math.floor(total / 86400);
  const h = Math.floor((total % 86400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const parts: string[] = [];
  if (d > 0) {
    parts.push(d.toLocaleString("en-US") + " " + words.day);
    if (h > 0) parts.push(h + " " + words.hour);
    if (m > 0) parts.push(m + " " + words.minute);
  } else if (h > 0) {
    parts.push(h + " " + words.hour);
    if (m > 0) parts.push(m + " " + words.minute);
    if (s > 0) parts.push(s + " " + words.second);
  } else if (m > 0) {
    parts.push(m + " " + words.minute);
    if (s > 0) parts.push(s + " " + words.second);
  } else {
    parts.push(s + " " + words.second);
  }
  return parts.join(" ");
}

export function finishText(seconds: number, nowMs: number): string {
  if (!Number.isFinite(seconds)) return "";
  if (seconds > 31536000) return "";
  const end = new Date(nowMs + seconds * 1000);
  const now = new Date(nowMs);
  const time = end.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  if (end.toDateString() === now.toDateString()) return time;
  const day = end.toLocaleDateString([], { day: "numeric", month: "short" });
  return day + ", " + time;
}

export function parseSize(text: string, defaultUnit: number): ParsedSize {
  const t = normalizeDigits(text).trim();
  let end = 0;
  while (end < t.length && "0123456789.,".includes(t.charAt(end))) {
    end += 1;
  }
  const value = parseNumber(t.slice(0, end));
  const word = t.slice(end).trim().toLowerCase().replace(/[.]+$/, "");
  if (!Number.isFinite(value)) return { ok: false, value: 0, unitIndex: defaultUnit };
  if (word === "") return { ok: true, value: value, unitIndex: defaultUnit };
  const found = SIZE_ALIASES.find((pair) => pair[0] === word);
  if (found === undefined) return { ok: false, value: 0, unitIndex: defaultUnit };
  return { ok: true, value: value, unitIndex: found[1] };
}

export function loadSettings(): TransferSettings {
  try {
    const text = window.localStorage.getItem(SETTINGS_KEY);
    if (text === null) return DEFAULT_SETTINGS;
    const raw = JSON.parse(text) as { [key: string]: unknown };
    const tabRaw = raw["tab"];
    const baseRaw = raw["sizeBase"];
    const unitRaw = raw["sizeUnit"];
    const speedRaw = raw["speedUnit"];
    const effRaw = raw["efficiency"];
    const tab = typeof tabRaw === "string" && TAB_IDS.includes(tabRaw) ? tabRaw : DEFAULT_SETTINGS.tab;
    const sizeBase = baseRaw === 1024 ? 1024 : 1000;
    const sizeUnit =
      typeof unitRaw === "number" && unitRaw >= 0 && unitRaw <= 4 ? Math.floor(unitRaw) : DEFAULT_SETTINGS.sizeUnit;
    const speedUnit =
      typeof speedRaw === "string" && SPEED_UNITS.some((u) => u.id === speedRaw)
        ? speedRaw
        : DEFAULT_SETTINGS.speedUnit;
    const efficiency =
      typeof effRaw === "string" && Number.isFinite(clampEfficiency(effRaw)) ? effRaw : DEFAULT_SETTINGS.efficiency;
    return { tab: tab, sizeBase: sizeBase, sizeUnit: sizeUnit, speedUnit: speedUnit, efficiency: efficiency };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: TransferSettings): boolean {
  try {
    const good = Number.isFinite(clampEfficiency(settings.efficiency));
    const clean: TransferSettings = {
      tab: settings.tab,
      sizeBase: settings.sizeBase,
      sizeUnit: settings.sizeUnit,
      speedUnit: settings.speedUnit,
      efficiency: good ? settings.efficiency : DEFAULT_SETTINGS.efficiency,
    };
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(clean));
    return true;
  } catch {
    return false;
  }
}
