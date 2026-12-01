/* Teleprompter engine. Pure functions, no browser APIs.
   Scrolling speed is measured in CSS pixels per second. */

export const MAX_CHARS = 1000000;
export const LARGE_CHARS = 300000;
export const BIG_CHARS = 150000;
export const PREVIEW_CHARS = 20000;
export const MAX_FILE_BYTES = 4 * 1024 * 1024;
export const SCRIPT_SAVE_MAX = 200000;
export const BLOCK_MAX = 3000;

export const SPEED_MIN = 5;
export const SPEED_MAX = 300;
export const SPEED_STEP = 5;
export const FONT_MIN = 24;
export const FONT_MAX = 160;
export const FONT_STEP = 4;
export const WIDTH_MIN = 40;
export const WIDTH_MAX = 100;
export const COUNTDOWN_SECONDS = 3;
export const READING_WPM = 150;

export const STORAGE_KEY = "tgp-teleprompter-settings";
export const SCRIPT_KEY = "tgp-teleprompter-script";

export const TEXT_EXTENSIONS: string[] = [".txt", ".md", ".markdown", ".text"];

export const PACE_WPM = [120, 150, 180] as const;

export const SPEED_PRESETS = [
  { id: "slow", label: "Slow", value: 25 },
  { id: "normal", label: "Normal", value: 40 },
  { id: "fast", label: "Fast", value: 65 },
  { id: "veryfast", label: "Very fast", value: 100 },
] as const;

export const LINE_HEIGHTS = [
  { id: "tight", label: "Tight", value: 1.3 },
  { id: "normal", label: "Normal", value: 1.5 },
  { id: "relaxed", label: "Relaxed", value: 1.8 },
  { id: "wide", label: "Wide", value: 2.1 },
] as const;

export const ALIGNS = [
  { id: "start", label: "Start (follows the language)" },
  { id: "center", label: "Centre" },
] as const;

export const THEMES = [
  { id: "dark", label: "White on black", bg: "#000000", fg: "#ffffff" },
  { id: "yellow", label: "Yellow on black", bg: "#000000", fg: "#fde047" },
  { id: "green", label: "Green on black", bg: "#000000", fg: "#86efac" },
  { id: "light", label: "Black on white", bg: "#ffffff", fg: "#111111" },
  { id: "paper", label: "Dark on paper", bg: "#f4ecd8", fg: "#3b2f1e" },
] as const;

export const SAMPLE_SCRIPT =
  "Welcome to my channel. Today I want to show you a simple way to record videos without forgetting what to say.\n\nFirst, write your script in short sentences. One idea per line is easier to read out loud.\n\nSecond, set the speed so that you can read comfortably without rushing. Use the pace buttons if you want to aim for about 150 words per minute.\n\nThird, look at the camera lens, not at the screen. Keep your face relaxed and smile when you say hello.\n\nThat is all. Press play, take a breath, and start talking.";

export type Settings = {
  speed: number;
  fontSize: number;
  width: number;
  lineHeight: number;
  theme: string;
  align: string;
  mirror: boolean;
  guide: boolean;
  countdown: boolean;
};

export type Block = {
  text: string;
  gapAfter: boolean;
};

export const DEFAULT_SETTINGS: Settings = {
  speed: 40,
  fontSize: 48,
  width: 80,
  lineHeight: 1.5,
  theme: "dark",
  align: "start",
  mirror: false,
  guide: true,
  countdown: true,
};

const SPACE_CODES: number[] = [9, 10, 11, 12, 13, 32, 160, 8232, 8233, 12288];

export function clamp(v: number, min: number, max: number): number {
  if (v < min) {
    return min;
  }
  if (v > max) {
    return max;
  }
  return v;
}

function pickNumber(v: unknown, min: number, max: number, fallback: number): number {
  if (typeof v !== "number") {
    return fallback;
  }
  if (!Number.isFinite(v)) {
    return fallback;
  }
  return clamp(v, min, max);
}

function pickBool(v: unknown, fallback: boolean): boolean {
  return typeof v === "boolean" ? v : fallback;
}

function pickId(v: unknown, ids: string[], fallback: string): string {
  if (typeof v !== "string") {
    return fallback;
  }
  return ids.includes(v) ? v : fallback;
}

/* Reads saved settings safely. Anything invalid falls back to the default. */
export function parseSettings(raw: string): Settings {
  let data: unknown = null;
  try {
    data = JSON.parse(raw);
  } catch {
    return DEFAULT_SETTINGS;
  }
  if (typeof data !== "object") {
    return DEFAULT_SETTINGS;
  }
  if (data === null) {
    return DEFAULT_SETTINGS;
  }
  const o = data as Record<string, unknown>;
  const themeIds: string[] = THEMES.map((t) => t.id);
  const alignIds: string[] = ALIGNS.map((a) => a.id);
  const d = DEFAULT_SETTINGS;
  return {
    speed: pickNumber(o.speed, SPEED_MIN, SPEED_MAX, d.speed),
    fontSize: pickNumber(o.fontSize, FONT_MIN, FONT_MAX, d.fontSize),
    width: pickNumber(o.width, WIDTH_MIN, WIDTH_MAX, d.width),
    lineHeight: pickNumber(o.lineHeight, 1.1, 2.5, d.lineHeight),
    theme: pickId(o.theme, themeIds, d.theme),
    align: pickId(o.align, alignIds, d.align),
    mirror: pickBool(o.mirror, d.mirror),
    guide: pickBool(o.guide, d.guide),
    countdown: pickBool(o.countdown, d.countdown),
  };
}

export function getTheme(id: string) {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}

export function normalizeText(text: string): string {
  return text.replace(/\r\n?/g, "\n").replace(/\uFEFF/g, "");
}

/* Counts words with a plain loop, so a huge script does not create a big array. */
export function countWords(text: string): number {
  let n = 0;
  let inWord = false;
  for (let i = 0; i < text.length; i++) {
    const space = SPACE_CODES.includes(text.charCodeAt(i));
    if (space) {
      inWord = false;
    } else if (!inWord) {
      inWord = true;
      n += 1;
    }
  }
  return n;
}

export function estimateSeconds(words: number, wpm: number): number {
  if (wpm <= 0) {
    return 0;
  }
  return (words / wpm) * 60;
}

/* Scroll speed (px per second) that reads the whole script at the given words per minute. */
export function speedForWpm(scrollPx: number, words: number, wpm: number): number {
  if (words <= 0) {
    return DEFAULT_SETTINGS.speed;
  }
  if (scrollPx <= 0) {
    return DEFAULT_SETTINGS.speed;
  }
  return Math.round((scrollPx * wpm) / (words * 60));
}

export function formatTime(sec: number): string {
  const total = Math.max(0, Math.round(sec));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const ss = (s < 10 ? "0" : "") + String(s);
  if (h > 0) {
    return String(h) + ":" + (m < 10 ? "0" : "") + String(m) + ":" + ss;
  }
  return String(m) + ":" + ss;
}

/* Splits a script into paragraph blocks. A block longer than BLOCK_MAX is cut at a
   space or line break. gapAfter is false for the pieces of a cut paragraph, so no gap
   shows in the middle of it. */
export function splitBlocks(raw: string): Block[] {
  const text = normalizeText(raw);
  const parts = text.split(/\n[ \t]*\n/);
  const out: Block[] = [];
  for (const part of parts) {
    const body = part.replace(/^\n+/, "").trimEnd();
    if (body.trim() === "") {
      continue;
    }
    let pos = 0;
    const len = body.length;
    while (len - pos > BLOCK_MAX) {
      const limit = pos + BLOCK_MAX;
      let cut = body.lastIndexOf(" ", limit);
      const nl = body.lastIndexOf("\n", limit);
      if (nl > cut) {
        cut = nl;
      }
      if (cut <= pos + BLOCK_MAX / 2) {
        cut = limit;
      }
      const prev = body.charCodeAt(cut - 1);
      if (prev >= 0xd800 && prev <= 0xdbff) {
        cut -= 1;
      }
      const piece = body.slice(pos, cut).trim();
      if (piece !== "") {
        out.push({ text: piece, gapAfter: false });
      }
      pos = cut;
    }
    const tail = body.slice(pos).trim();
    if (tail !== "") {
      out.push({ text: tail, gapAfter: true });
    } else {
      const lastBlock = out[out.length - 1];
      if (lastBlock !== undefined) {
        lastBlock.gapAfter = true;
      }
    }
  }
  return out;
}
