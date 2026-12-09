export const MAX_INPUT_CHARS = 200000;
export const MAX_FILE_BYTES = 1024 * 1024;
export const MAX_SETS = 200;
export const MAX_TAGS_PER_SET = 500;
export const MAX_TAG_LENGTH = 100;
export const MAX_NAME_LENGTH = 60;

export interface LimitPreset {
  id: string;
  label: string;
  limit: number;
  note: string;
}

export const LIMIT_PRESETS: LimitPreset[] = [
  {
    id: "instagram",
    label: "Instagram 30",
    limit: 30,
    note: "30 has long been the cap on Instagram posts. Apps change this, so check the current rule in the app.",
  },
  {
    id: "youtube",
    label: "YouTube 15",
    limit: 15,
    note: "YouTube ignores the hashtags on a video if there are more than 15.",
  },
  {
    id: "linkedin",
    label: "LinkedIn 5",
    limit: 5,
    note: "No hard cap. Three to five is common advice.",
  },
  {
    id: "x",
    label: "X 3",
    limit: 3,
    note: "No hard cap. One to three is common advice.",
  },
  {
    id: "custom",
    label: "Custom",
    limit: 30,
    note: "Use the slider to pick your own number.",
  },
  {
    id: "none",
    label: "No limit",
    limit: 0,
    note: "Every tag is copied.",
  },
];

export interface Settings {
  splitMode: string;
  caseStyle: string;
  limitId: string;
  customLimit: number;
  enforce: boolean;
  format: string;
  spacer: number;
}

export const DEFAULT_SETTINGS: Settings = {
  splitMode: "loose",
  caseStyle: "keep",
  limitId: "instagram",
  customLimit: 30,
  enforce: true,
  format: "space",
  spacer: 0,
};

export interface TagSet {
  id: string;
  name: string;
  tags: string[];
  starred: boolean;
  updated: number;
}

export interface Skipped {
  text: string;
  reason: string;
}

export interface ParseResult {
  tags: string[];
  skipped: Skipped[];
  duplicates: number;
}

export interface BackupResult {
  ok: boolean;
  message: string;
  sets: TagSet[];
}

export const EXAMPLE_TEXT =
  "#TravelPhotography #travelphotography #Wanderlust\n#golden_hour #sunsetvibes #Wanderlust!!\n#2024 #\u0633\u0641\u0631 #beach-life";

let idCounter = 0;

export function makeId() {
  idCounter += 1;
  return (
    "s" +
    Date.now().toString(36) +
    idCounter.toString(36) +
    Math.floor(Math.random() * 46656).toString(36)
  );
}

function clampInt(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

export function countChars(text: string) {
  return Array.from(text).length;
}

export function mergeSettings(raw: unknown): Settings {
  const src = (raw ?? {}) as { [key: string]: unknown };
  const pick = (value: unknown, allowed: string[], fallback: string) =>
    typeof value === "string" && allowed.includes(value) ? value : fallback;
  const ids = LIMIT_PRESETS.map((p) => p.id as string);
  return {
    splitMode: pick(src.splitMode, ["loose", "commas"], DEFAULT_SETTINGS.splitMode),
    caseStyle: pick(src.caseStyle, ["keep", "lower", "camel"], DEFAULT_SETTINGS.caseStyle),
    limitId: pick(src.limitId, ids, DEFAULT_SETTINGS.limitId),
    customLimit:
      typeof src.customLimit === "number" && Number.isFinite(src.customLimit)
        ? clampInt(src.customLimit, 1, 500)
        : DEFAULT_SETTINGS.customLimit,
    enforce: typeof src.enforce === "boolean" ? src.enforce : DEFAULT_SETTINGS.enforce,
    format: pick(src.format, ["space", "lines", "commas"], DEFAULT_SETTINGS.format),
    spacer:
      typeof src.spacer === "number" && Number.isFinite(src.spacer)
        ? clampInt(src.spacer, 0, 5)
        : DEFAULT_SETTINGS.spacer,
  };
}

export function limitFor(settings: Settings) {
  const preset = LIMIT_PRESETS.find((p) => p.id === settings.limitId);
  if (!preset) return 0;
  if (preset.id === "custom") return clampInt(settings.customLimit, 1, 500);
  return preset.limit;
}

export function applyLimit(tags: string[], limit: number) {
  return limit > 0 ? tags.slice(0, limit) : tags;
}

function inRange(code: number, low: number, high: number) {
  return code >= low && code <= high;
}

export function isTagChar(ch: string) {
  const code = ch.codePointAt(0) ?? 0;
  if (code < 128) {
    if (inRange(code, 48, 57)) return true;
    if (inRange(code, 65, 90)) return true;
    if (inRange(code, 97, 122)) return true;
    return code === 95;
  }
  if (inRange(code, 0x80, 0xbf)) {
    return code === 0xaa ? true : code === 0xb5 ? true : code === 0xba;
  }
  if (code === 0xd7) return false;
  if (code === 0xf7) return false;
  if (code === 0x200c) return true;
  if (code === 0xfeff) return false;
  if (inRange(code, 0x2000, 0x206f)) return false;
  if (inRange(code, 0x2190, 0x2bff)) return false;
  if (inRange(code, 0x3000, 0x303f)) return false;
  if (inRange(code, 0xfe00, 0xfe0f)) return false;
  if (inRange(code, 0xff00, 0xff0f)) return false;
  if (inRange(code, 0xff1a, 0xff20)) return false;
  if (inRange(code, 0x1f000, 0x1faff)) return false;
  if (inRange(code, 0x066a, 0x066d)) return false;
  if (code === 0x060c) return false;
  if (code === 0x061b) return false;
  if (code === 0x061f) return false;
  if (code === 0x06d4) return false;
  return true;
}

function cleanWord(word: string) {
  return Array.from(word)
    .filter((ch) => isTagChar(ch))
    .join("");
}

function styleWord(word: string, style: string) {
  if (style === "lower") return word.toLowerCase();
  if (style === "camel") {
    return word.length > 0 ? word.charAt(0).toUpperCase() + word.slice(1) : word;
  }
  return word;
}

export function parseTags(raw: string, settings: Settings): ParseResult {
  const input = raw.length > MAX_INPUT_CHARS ? raw.slice(0, MAX_INPUT_CHARS) : raw;
  const splitter =
    settings.splitMode === "commas" ? /[,;\n\r\u060C\u061B]+/ : /[\s,;#\u060C\u061B]+/;
  const pieces = input.split(splitter);
  const tags: string[] = [];
  const skipped: Skipped[] = [];
  const seen = new Set<string>();
  let duplicates = 0;

  for (const piece of pieces) {
    const trimmed = piece.trim();
    if (trimmed === "") continue;
    const words = trimmed.split(/\s+/);
    let body = "";
    for (const word of words) {
      body += styleWord(cleanWord(word), settings.caseStyle);
    }
    const shownText = trimmed.slice(0, 40);
    if (body === "") {
      if (skipped.length < 200) skipped.push({ text: shownText, reason: "no letters or digits" });
      continue;
    }
    if (/^[0-9]+$/.test(body)) {
      if (skipped.length < 200) skipped.push({ text: shownText, reason: "numbers only" });
      continue;
    }
    if (Array.from(body).length > MAX_TAG_LENGTH) {
      if (skipped.length < 200)
        skipped.push({ text: shownText, reason: "longer than 100 characters" });
      continue;
    }
    const key = body.toLowerCase();
    if (seen.has(key)) {
      duplicates += 1;
      continue;
    }
    seen.add(key);
    tags.push("#" + body);
  }

  return { tags: tags, skipped: skipped, duplicates: duplicates };
}

export function formatTags(tags: string[], format: string, spacer: number) {
  if (tags.length === 0) return "";
  const body =
    format === "lines" ? tags.join("\n") : format === "commas" ? tags.join(", ") : tags.join(" ");
  const dots = clampInt(spacer, 0, 5);
  return dots > 0 ? ".\n".repeat(dots) + body : body;
}

export function shuffleTags(list: string[], seed: number) {
  const out = list.slice();
  let a = (seed >>> 0) + 12345;
  for (let i = out.length - 1; i > 0; i -= 1) {
    a = (Math.imul(a, 1664525) + 1013904223) >>> 0;
    const j = Math.floor((a / 4294967296) * (i + 1));
    const first = out[i];
    const second = out[j];
    if (first !== undefined && second !== undefined) {
      out[i] = second;
      out[j] = first;
    }
  }
  return out;
}

export function mixSets(chosen: TagSet[], count: number, random: boolean, seed: number) {
  const seen = new Set<string>();
  const pool: string[] = [];
  for (const item of chosen) {
    for (const tag of item.tags) {
      const key = tag.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        pool.push(tag);
      }
    }
  }
  const size = count > 0 ? Math.floor(count) : pool.length;
  if (!random) return pool.slice(0, size);
  return shuffleTags(pool, seed).slice(0, size);
}

export function uniqueName(name: string, list: TagSet[]) {
  const base = name.trim().slice(0, MAX_NAME_LENGTH);
  const taken = list.map((s) => s.name.toLowerCase());
  if (!taken.includes(base.toLowerCase())) return base;
  let n = 2;
  while (n < 1000) {
    const attempt = base + " (" + n + ")";
    if (!taken.includes(attempt.toLowerCase())) return attempt;
    n += 1;
  }
  return base + " " + makeId();
}

export function cleanSets(raw: unknown): TagSet[] {
  if (!Array.isArray(raw)) return [];
  const out: TagSet[] = [];
  for (const entry of raw) {
    if (out.length >= MAX_SETS) break;
    const item = (entry ?? {}) as { [key: string]: unknown };
    const tagsRaw = Array.isArray(item.tags) ? item.tags : [];
    const strings = tagsRaw.filter((t) => typeof t === "string") as string[];
    const parsed = parseTags(strings.join(" "), DEFAULT_SETTINGS);
    if (parsed.tags.length === 0) continue;
    const name = typeof item.name === "string" ? item.name.trim().slice(0, MAX_NAME_LENGTH) : "";
    out.push({
      id: makeId(),
      name: uniqueName(name === "" ? "Set " + (out.length + 1) : name, out),
      tags: parsed.tags.slice(0, MAX_TAGS_PER_SET),
      starred: item.starred === true,
      updated: typeof item.updated === "number" ? item.updated : Date.now(),
    });
  }
  return out;
}

export function mergeSetLists(current: TagSet[], incoming: TagSet[]) {
  const out = current.slice();
  for (const item of incoming) {
    if (out.length >= MAX_SETS) break;
    out.push({
      id: makeId(),
      name: uniqueName(item.name, out),
      tags: item.tags,
      starred: item.starred,
      updated: item.updated,
    });
  }
  return out;
}

export function parseBackup(text: string): BackupResult {
  const trimmed = text.trim();
  if (trimmed === "") {
    return { ok: false, message: "Paste your backup text or open a backup file first.", sets: [] };
  }
  try {
    const data = JSON.parse(trimmed) as unknown;
    const holder = data as { [key: string]: unknown };
    const list = Array.isArray(data) ? data : holder.sets;
    const sets = cleanSets(list);
    if (sets.length === 0) {
      return { ok: false, message: "No hashtag sets were found in that backup.", sets: [] };
    }
    return { ok: true, message: "Found " + sets.length + " sets.", sets: sets };
  } catch {
    return {
      ok: false,
      message: "That does not look like a valid backup. Use a file made by the Download backup button.",
      sets: [],
    };
  }
}

export function buildBackupJson(sets: TagSet[]) {
  return JSON.stringify(
    {
      app: "ToolGlobe Pro Hashtag Sets",
      version: 1,
      exported: new Date().toISOString(),
      sets: sets,
    },
    null,
    2
  );
}

export function buildSetsText(sets: TagSet[]) {
  return sets.map((s) => s.name + "\n" + s.tags.join(" ")).join("\n\n") + "\n";
}
