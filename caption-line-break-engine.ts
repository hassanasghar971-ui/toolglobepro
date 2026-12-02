export const MAX_CHARS = 200000;
export const SETTINGS_KEY = "tgp-caption-settings";
export const CAPTION_LIMIT = 2200;
export const BIO_LIMIT = 150;
export const HASHTAG_LIMIT = 30;
export const HOOK_CHARS = 125;

export interface SpacerOption {
  id: string;
  label: string;
  char: string;
  note: string;
}

export const SPACERS: SpacerOption[] = [
  {
    id: "braille",
    label: "Invisible: Braille blank",
    char: "\u2800",
    note: "Try this first. It looks empty but counts as a real character.",
  },
  {
    id: "hangul",
    label: "Invisible: Hangul filler",
    char: "\u3164",
    note: "Another invisible character. Use it if the Braille blank does not work for you.",
  },
  {
    id: "zwsp",
    label: "Invisible: zero-width space",
    char: "\u200b",
    note: "Has no width at all. Some apps ignore it, so blank lines may still collapse.",
  },
  {
    id: "dot",
    label: "Visible: a single dot",
    char: ".",
    note: "Always survives, but a dot will show on every spacer line.",
  },
  {
    id: "none",
    label: "None: plain empty lines",
    char: "",
    note: "Plain empty lines. They usually collapse when pasted into Instagram.",
  },
];

export interface CaptionSettings {
  target: string;
  spacer: string;
  gap: number;
  separateEvery: boolean;
  trimEnds: boolean;
  hashtagsEnd: boolean;
  hashtagGap: number;
}

export const DEFAULT_SETTINGS: CaptionSettings = {
  target: "caption",
  spacer: "braille",
  gap: 0,
  separateEvery: false,
  trimEnds: true,
  hashtagsEnd: false,
  hashtagGap: 3,
};

export const EXAMPLE_TEXT = [
  "New week, new goals.",
  "",
  "Here is what I am working on:",
  "Morning walks",
  "Less scrolling",
  "More reading",
  "",
  "What is one thing you are focusing on this week? Tell me below.",
  "",
  "#mondaymotivation #goals #selfgrowth",
].join("\n");

export interface CaptionResult {
  text: string;
  chars: number;
  limit: number;
  over: number;
  lineCount: number;
  spacerLines: number;
  hashtags: number;
  hook: string;
  hookCut: boolean;
  notes: string[];
}

const INVISIBLE = ["\u2800", "\u200b", "\u200c", "\u200d", "\u3164", "\u00a0", "\ufeff"];

function anyOf(list: boolean[]): boolean {
  return list.includes(true);
}

export function clampNum(n: number, min: number, max: number, fallback: number): number {
  if (typeof n !== "number") return fallback;
  if (!Number.isFinite(n)) return fallback;
  if (n < min) return min;
  if (n > max) return max;
  return n;
}

export function parseSettings(raw: string): CaptionSettings {
  try {
    const o = JSON.parse(raw) as Record<string, unknown>;
    const target = o.target === "bio" ? "bio" : "caption";
    const spacerId = typeof o.spacer === "string" ? o.spacer : DEFAULT_SETTINGS.spacer;
    const spacerOk = SPACERS.some((s) => s.id === spacerId);
    const gapRaw = typeof o.gap === "number" ? o.gap : 0;
    const hgRaw = typeof o.hashtagGap === "number" ? o.hashtagGap : DEFAULT_SETTINGS.hashtagGap;
    return {
      target: target,
      spacer: spacerOk ? spacerId : DEFAULT_SETTINGS.spacer,
      gap: Math.round(clampNum(gapRaw, 0, 3, 0)),
      separateEvery: o.separateEvery === true,
      trimEnds: o.trimEnds !== false,
      hashtagsEnd: o.hashtagsEnd === true,
      hashtagGap: Math.round(clampNum(hgRaw, 1, 6, DEFAULT_SETTINGS.hashtagGap)),
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function spacerOption(id: string): SpacerOption {
  const found = SPACERS.find((s) => s.id === id);
  if (found) return found;
  return { id: "braille", label: "Invisible: Braille blank", char: "\u2800", note: "" };
}

export function limitFor(target: string): number {
  return target === "bio" ? BIO_LIMIT : CAPTION_LIMIT;
}

export function countChars(s: string): number {
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const code = s.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff && i + 1 < s.length) {
      const next = s.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) i += 1;
    }
    n += 1;
  }
  return n;
}

export function sliceChars(s: string, max: number): string {
  let i = 0;
  let n = 0;
  while (i < s.length && n < max) {
    const code = s.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff && i + 1 < s.length) {
      const next = s.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) i += 1;
    }
    i += 1;
    n += 1;
  }
  return s.slice(0, i);
}

function isBlankLine(line: string): boolean {
  for (let i = 0; i < line.length; i++) {
    const c = line.charAt(i);
    if (c.trim() === "") continue;
    if (INVISIBLE.includes(c)) continue;
    return false;
  }
  return true;
}

function isTagChar(c: string): boolean {
  if (c === "_") return true;
  const code = c.charCodeAt(0);
  if (code >= 48 && code <= 57) return true;
  if (code >= 65 && code <= 90) return true;
  if (code >= 97 && code <= 122) return true;
  if (code > 127) {
    return !anyOf([c.trim() === "", INVISIBLE.includes(c)]);
  }
  return false;
}

function isHashtagToken(tok: string): boolean {
  if (tok.length < 2) return false;
  if (tok.charAt(0) !== "#") return false;
  for (let i = 1; i < tok.length; i++) {
    if (!isTagChar(tok.charAt(i))) return false;
  }
  return true;
}

function splitTrailingTags(line: string): { rest: string; tags: string[] } {
  const tokens = line.split(" ").filter((t) => t !== "");
  let end = tokens.length;
  while (end > 0 && isHashtagToken(tokens[end - 1] ?? "")) {
    end -= 1;
  }
  if (end === tokens.length) return { rest: line, tags: [] };
  return { rest: tokens.slice(0, end).join(" "), tags: tokens.slice(end) };
}

export function countHashtags(text: string): number {
  let n = 0;
  text.split(/\s+/).forEach((t) => {
    if (isHashtagToken(t)) n += 1;
  });
  return n;
}

/* Builds the final caption.
   Blank lines are stored as "" while working and swapped for the spacer at the end. */
export function buildCaption(input: string, s: CaptionSettings): CaptionResult {
  const sp = spacerOption(s.spacer);
  const raw = input.replace(/\r\n?/g, "\n").replace(/\t/g, " ");
  const src = raw.split("\n");
  const tags: string[] = [];
  const lines: string[] = [];
  let pending = 0;
  let started = false;

  src.forEach((line0) => {
    if (isBlankLine(line0)) {
      pending += 1;
      return;
    }
    let line = s.trimEnds ? line0.replace(/\s+$/, "") : line0;
    if (s.hashtagsEnd) {
      const ex = splitTrailingTags(line);
      ex.tags.forEach((t) => {
        if (!tags.some((x) => x.toLowerCase() === t.toLowerCase())) tags.push(t);
      });
      line = ex.rest;
      if (line.trim() === "") return;
    }
    if (started) {
      let n = pending;
      if (s.gap > 0 && n > 0) n = s.gap;
      if (s.separateEvery && n === 0) n = Math.max(s.gap, 1);
      for (let k = 0; k < n; k++) lines.push("");
    }
    lines.push(line);
    started = true;
    pending = 0;
  });

  if (s.hashtagsEnd && tags.length > 0) {
    if (lines.length > 0) {
      for (let k = 0; k < s.hashtagGap; k++) lines.push("");
    }
    lines.push(tags.join(" "));
  }

  const outLines = lines.map((l) => (l === "" ? sp.char : l));
  const text = outLines.join("\n");
  const spacerLines = lines.filter((l) => l === "").length;
  const limit = limitFor(s.target);
  const chars = countChars(text);
  const over = chars > limit ? chars - limit : 0;
  const hashtags = countHashtags(text);
  const hook = sliceChars(text, HOOK_CHARS);
  const hookCut = hook.length < text.length;

  const notes: string[] = [];
  if (text !== "") {
    if (over > 0) {
      notes.push("Over the limit by " + over + " characters. Instagram will probably cut or refuse it.");
    }
    if (hashtags > HASHTAG_LIMIT) {
      notes.push("Instagram's usual limit is " + HASHTAG_LIMIT + " hashtags. You have " + hashtags + ".");
    }
    if (sp.id === "none" && spacerLines > 0) {
      notes.push("No spacer is used, so blank lines will probably collapse when you paste.");
    }
    if (sp.id === "dot" && spacerLines > 0) {
      notes.push("A visible dot will show on each of the " + spacerLines + " spacer lines.");
    }
    if (sp.id === "zwsp" && spacerLines > 0) {
      notes.push("If blank lines disappear after pasting, switch to the Braille blank or Hangul filler.");
    }
    if (spacerLines > 0 && sp.char !== "") {
      notes.push("Each spacer line costs " + (sp.char.length + 1) + " characters out of your limit.");
    }
  }

  return {
    text: text,
    chars: chars,
    limit: limit,
    over: over,
    lineCount: lines.length,
    spacerLines: spacerLines,
    hashtags: hashtags,
    hook: hook,
    hookCut: hookCut,
    notes: notes,
  };
}
