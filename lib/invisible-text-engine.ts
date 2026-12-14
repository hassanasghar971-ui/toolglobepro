export const SETTINGS_KEY = "tgp-invisible-text-settings";
export const MAX_CHARS = 500000;
export const MAX_REPEAT = 1000;
export const MAX_LINES = 200;

export const TAB_IDS: string[] = ["make", "scan"];
export const CAT_IDS: string[] = ["zero", "joiner", "direction", "filler", "space", "soft", "control"];
export const PICK_CODES: number[] = [
  0x3164, 0x2800, 0x200b, 0x200c, 0x200d, 0x2060, 0x00a0, 0x2003, 0x2002, 0x2009, 0x3000, 0x115f, 0x2063,
];
export const REPEAT_CHOICES: number[] = [1, 2, 5, 10, 20, 50, 100, 500, 1000];
export const LINE_CHOICES: number[] = [1, 2, 3, 5, 10, 20, 50, 100, 200];

export const EXAMPLE_TEXT = "Meet\u200b me\u00a0at\u20035\u2060pm. \u3164\u00adOK\ufeff";

const CAT_CODES: { [key: string]: number[] } = {
  zero: [0x200b, 0x2060, 0xfeff, 0x2061, 0x2062, 0x2063, 0x2064, 0x180e],
  joiner: [0x200c, 0x200d],
  direction: [0x200e, 0x200f, 0x202a, 0x202b, 0x202c, 0x202d, 0x202e, 0x2066, 0x2067, 0x2068, 0x2069, 0x061c],
  filler: [0x3164, 0x115f, 0x1160, 0xffa0, 0x2800],
  space: [
    0x00a0, 0x1680, 0x2000, 0x2001, 0x2002, 0x2003, 0x2004, 0x2005, 0x2006, 0x2007, 0x2008, 0x2009, 0x200a,
    0x2028, 0x2029, 0x202f, 0x205f, 0x3000,
  ],
  soft: [0x00ad],
};

const CAT_BY_CODE = new Map<number, string>();
CAT_IDS.forEach((cat) => {
  (CAT_CODES[cat] ?? []).forEach((code) => {
    CAT_BY_CODE.set(code, cat);
  });
});

export interface Found {
  code: number;
  cat: string;
  count: number;
  line: number;
  col: number;
}

export interface ScanResult {
  total: number;
  visible: number;
  plain: number;
  hidden: number;
  found: Found[];
}

export interface CleanResult {
  text: string;
  removed: number;
  replaced: number;
}

export interface Settings {
  tab: string;
  code: number;
  repeat: number;
  lines: number;
  remove: { [key: string]: boolean };
}

export function hex4(code: number): string {
  return code.toString(16).toUpperCase().padStart(4, "0");
}

export function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

export function catOf(code: number): string {
  if (code === 9) return "";
  if (code === 10) return "";
  if (code === 13) return "";
  if (code < 32) return "control";
  if (code >= 127 && code <= 159) return "control";
  return CAT_BY_CODE.get(code) ?? "";
}

function isPlainWhite(code: number): boolean {
  if (code === 32) return true;
  if (code === 9) return true;
  if (code === 10) return true;
  if (code === 13) return true;
  return false;
}

export function makeBlank(code: number, repeat: number, lines: number): string {
  const unit = String.fromCodePoint(code).repeat(clampInt(repeat, 1, MAX_REPEAT, 1));
  const count = clampInt(lines, 1, MAX_LINES, 1);
  const rows: string[] = [];
  for (let i = 0; i < count; i += 1) {
    rows.push(unit);
  }
  return rows.join("\n");
}

export function scanText(text: string): ScanResult {
  const chars = Array.from(text);
  const map = new Map<number, Found>();
  let hidden = 0;
  let plain = 0;
  let line = 1;
  let col = 0;
  chars.forEach((ch) => {
    const code = ch.codePointAt(0) ?? 0;
    col += 1;
    const cat = catOf(code);
    if (cat !== "") {
      hidden += 1;
      const old = map.get(code);
      if (old) {
        old.count += 1;
      } else {
        map.set(code, { code, cat, count: 1, line, col });
      }
    } else if (isPlainWhite(code)) {
      plain += 1;
    }
    if (code === 10) {
      line += 1;
      col = 0;
    }
  });
  const found = Array.from(map.values()).sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    return a.code - b.code;
  });
  return { total: chars.length, visible: chars.length - hidden - plain, plain, hidden, found };
}

export function markText(text: string): string {
  return Array.from(text)
    .map((ch) => {
      const code = ch.codePointAt(0) ?? 0;
      return catOf(code) === "" ? ch : "[" + hex4(code) + "]";
    })
    .join("");
}

export function cleanText(text: string, remove: { [key: string]: boolean }): CleanResult {
  let out = "";
  let removed = 0;
  let replaced = 0;
  Array.from(text).forEach((ch) => {
    const code = ch.codePointAt(0) ?? 0;
    const cat = catOf(code);
    if (cat === "") {
      out += ch;
      return;
    }
    if (remove[cat] !== true) {
      out += ch;
      return;
    }
    if (cat === "space") {
      const lineLike = code === 0x2028 ? true : code === 0x2029;
      out += lineLike ? "\n" : " ";
      replaced += 1;
      return;
    }
    removed += 1;
  });
  return { text: out, removed, replaced };
}

export function defaultRemove(): { [key: string]: boolean } {
  return { zero: true, joiner: false, direction: false, filler: true, space: true, soft: true, control: true };
}

export function defaultSettings(): Settings {
  return { tab: "make", code: 0x3164, repeat: 1, lines: 1, remove: defaultRemove() };
}

export function pickSettings(raw: unknown): Settings {
  const base = defaultSettings();
  if (typeof raw !== "object") return base;
  if (raw === null) return base;
  const r = raw as { [key: string]: unknown };
  const tab = r["tab"];
  const code = r["code"];
  const rem = r["remove"];
  const remove = defaultRemove();
  if (typeof rem === "object" && rem !== null) {
    const rr = rem as { [key: string]: unknown };
    CAT_IDS.forEach((cat) => {
      const v = rr[cat];
      if (typeof v === "boolean") {
        remove[cat] = v;
      }
    });
  }
  return {
    tab: typeof tab === "string" && TAB_IDS.includes(tab) ? tab : base.tab,
    code: typeof code === "number" && PICK_CODES.includes(code) ? code : base.code,
    repeat: clampInt(r["repeat"], 1, MAX_REPEAT, base.repeat),
    lines: clampInt(r["lines"], 1, MAX_LINES, base.lines),
    remove,
  };
}

export function loadSettings(): Settings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (raw === null) return defaultSettings();
    return pickSettings(JSON.parse(raw));
  } catch {
    return defaultSettings();
  }
}

export function saveSettings(settings: Settings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    return;
  }
}
