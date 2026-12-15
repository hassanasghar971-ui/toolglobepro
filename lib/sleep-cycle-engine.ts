/* Sleep cycle engine: pure functions, no DOM access. */

export const TABS = ["wake", "bed", "nap"] as const;
export type TabId = (typeof TABS)[number];

export const CYCLE_OPTIONS = [80, 90, 100, 110] as const;
export const LATENCY_OPTIONS = [0, 5, 10, 15, 20, 30, 45] as const;
export const WAKE_CYCLES = [6, 5, 4, 3] as const;
export const BED_CYCLES = [3, 4, 5, 6] as const;
export const NAP_LENGTHS = [20, 30, 60, 90] as const;

export const QUALITIES = ["veryShort", "short", "good", "long"] as const;
export type Quality = (typeof QUALITIES)[number];

export interface Settings {
  tab: TabId;
  wake: string;
  bed: string;
  nap: string;
  cycle: number;
  latency: number;
  hour12: boolean;
}

export const DEFAULTS: Settings = {
  tab: "wake",
  wake: "07:00",
  bed: "23:00",
  nap: "13:00",
  cycle: 90,
  latency: 15,
  hour12: true,
};

export const EXAMPLE: Settings = { ...DEFAULTS, wake: "06:30" };

export interface SleepRow {
  cycles: number;
  sleepMinutes: number;
  clock: number;
  dayShift: number;
  quality: Quality;
}

export interface NapRow {
  length: number;
  clock: number;
  dayShift: number;
}

export function parseTime(v: string): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(v.trim());
  if (!m) return -1;
  const h = Number(m[1]);
  const mi = Number(m[2]);
  if (h > 23) return -1;
  if (mi > 59) return -1;
  return h * 60 + mi;
}

export function toTimeValue(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const mi = minutes - h * 60;
  const hh = h < 10 ? "0" + String(h) : String(h);
  const mm = mi < 10 ? "0" + String(mi) : String(mi);
  return hh + ":" + mm;
}

export function minutesNow(d: Date): number {
  return d.getHours() * 60 + d.getMinutes();
}

export function toClock(total: number): { minutes: number; dayShift: number } {
  const dayShift = Math.floor(total / 1440);
  return { minutes: total - dayShift * 1440, dayShift };
}

export function qualityOf(sleepMinutes: number): Quality {
  if (sleepMinutes < 300) return "veryShort";
  if (sleepMinutes < 420) return "short";
  if (sleepMinutes <= 540) return "good";
  return "long";
}

function makeRow(cycles: number, cycle: number, raw: number): SleepRow {
  const sleepMinutes = cycles * cycle;
  const c = toClock(raw);
  return { cycles, sleepMinutes, clock: c.minutes, dayShift: c.dayShift, quality: qualityOf(sleepMinutes) };
}

/* Wake-up time known: count back whole cycles, plus time to fall asleep. */
export function bedtimesFor(wakeMinutes: number, cycle: number, latency: number): SleepRow[] {
  return WAKE_CYCLES.map((n) => makeRow(n, cycle, wakeMinutes - n * cycle - latency));
}

/* Bedtime known: count forward from falling asleep. */
export function wakeTimesFor(bedMinutes: number, cycle: number, latency: number): SleepRow[] {
  return BED_CYCLES.map((n) => makeRow(n, cycle, bedMinutes + latency + n * cycle));
}

export function napRows(startMinutes: number, latency: number): NapRow[] {
  return NAP_LENGTHS.map((len) => {
    const c = toClock(startMinutes + latency + len);
    return { length: len, clock: c.minutes, dayShift: c.dayShift };
  });
}

function pickTime(v: unknown, fallback: string): string {
  if (typeof v !== "string") return fallback;
  return parseTime(v) >= 0 ? v : fallback;
}

function pickFrom(v: unknown, list: readonly number[], fallback: number): number {
  if (typeof v !== "number") return fallback;
  return list.includes(v) ? v : fallback;
}

export function sanitizeSettings(raw: unknown): Settings {
  if (raw === null) return { ...DEFAULTS };
  if (typeof raw !== "object") return { ...DEFAULTS };
  const o = raw as Record<string, unknown>;
  const tab = (TABS as readonly string[]).includes(String(o.tab)) ? (o.tab as TabId) : DEFAULTS.tab;
  return {
    tab,
    wake: pickTime(o.wake, DEFAULTS.wake),
    bed: pickTime(o.bed, DEFAULTS.bed),
    nap: pickTime(o.nap, DEFAULTS.nap),
    cycle: pickFrom(o.cycle, CYCLE_OPTIONS, DEFAULTS.cycle),
    latency: pickFrom(o.latency, LATENCY_OPTIONS, DEFAULTS.latency),
    hour12: o.hour12 === false ? false : true,
  };
}
