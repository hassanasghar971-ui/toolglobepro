export interface Rule {
  find: string;
  say: string;
}

export interface Settings {
  voiceUri: string;
  langFilter: string;
  rate: number;
  pitch: number;
  volume: number;
  cleanBreaks: boolean;
  skipLinks: boolean;
  skipNotes: boolean;
  sleepMin: number;
  rules: Rule[];
}

export interface Prepared {
  text: string;
  chunks: string[];
  words: number;
}

export const SETTINGS_KEY = "tgp-speech-reader-settings";
export const MAX_CHARS = 200000;
export const MAX_FILE_BYTES = 1048576;
export const MAX_CHUNK = 200;
export const MAX_RULES = 50;
export const RATE_CHIPS = [0.75, 1, 1.25, 1.5, 1.75, 2];
export const SLEEP_CHOICES = [0, 5, 10, 15, 30, 60];

const ENDERS = ".!?\u06d4\u061f\u2026";
const CJK_ENDERS = "\u3002\uff01\uff1f";
const CLOSERS = "\"')]\u201d\u2019";

export const DEFAULT_SETTINGS: Settings = {
  voiceUri: "",
  langFilter: "",
  rate: 1,
  pitch: 1,
  volume: 1,
  cleanBreaks: false,
  skipLinks: true,
  skipNotes: false,
  sleepMin: 0,
  rules: [],
};

export const EXAMPLE_TEXT =
  "Welcome to ToolGlobe Pro. This page reads any text out loud, using a voice that is already on your phone or computer.\n\n" +
  "Paste an article, an email or your study notes, then press Play. Tap any sentence to jump to it. Slow the voice down to learn a new word, or speed it up to get through a long page.\n\n" +
  "If a name sounds wrong, add a pronunciation fix. Try it now: write ToolGlobe as Tool Globe, then press Play again.";

function clampNum(value: unknown, min: number, max: number, fallback: number) {
  const n = typeof value === "number" ? value : Number.NaN;
  if (!Number.isFinite(n)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, n));
}

function pickBool(value: unknown, fallback: boolean) {
  return typeof value === "boolean" ? value : fallback;
}

function pickStr(value: unknown, max: number) {
  return typeof value === "string" ? value.slice(0, max) : "";
}

export function cleanSettings(raw: unknown): Settings {
  if (typeof raw !== "object") {
    return DEFAULT_SETTINGS;
  }
  if (raw === null) {
    return DEFAULT_SETTINGS;
  }
  const r = raw as { [key: string]: unknown };
  const sleepRaw = clampNum(r["sleepMin"], 0, 60, 0);
  const rules: Rule[] = [];
  const rawRules = r["rules"];
  if (Array.isArray(rawRules)) {
    for (const item of rawRules) {
      if (rules.length >= MAX_RULES) {
        break;
      }
      if (typeof item !== "object") {
        continue;
      }
      if (item === null) {
        continue;
      }
      const row = item as { [key: string]: unknown };
      const find = pickStr(row["find"], 60).trim();
      if (find === "") {
        continue;
      }
      rules.push({ find: find, say: pickStr(row["say"], 100).trim() });
    }
  }
  return {
    voiceUri: pickStr(r["voiceUri"], 300),
    langFilter: pickStr(r["langFilter"], 40),
    rate: clampNum(r["rate"], 0.5, 2, 1),
    pitch: clampNum(r["pitch"], 0.5, 2, 1),
    volume: clampNum(r["volume"], 0, 1, 1),
    cleanBreaks: pickBool(r["cleanBreaks"], false),
    skipLinks: pickBool(r["skipLinks"], true),
    skipNotes: pickBool(r["skipNotes"], false),
    sleepMin: SLEEP_CHOICES.includes(sleepRaw) ? sleepRaw : 0,
    rules: rules,
  };
}

function pushChunk(out: string[], piece: string, maxLen: number) {
  let rest = piece.trim();
  while (rest.length > maxLen) {
    const windowText = rest.slice(0, maxLen);
    let cut = Math.max(
      windowText.lastIndexOf(", "),
      windowText.lastIndexOf("; "),
      windowText.lastIndexOf(": "),
      windowText.lastIndexOf("\u060c "),
    );
    if (cut < maxLen * 0.4) {
      cut = windowText.lastIndexOf(" ");
    } else {
      cut = cut + 1;
    }
    if (cut <= 0) {
      cut = maxLen;
    }
    const head = rest.slice(0, cut).trim();
    if (head !== "") {
      out.push(head);
    }
    rest = rest.slice(cut).trim();
  }
  if (rest !== "") {
    out.push(rest);
  }
}

export function splitIntoChunks(text: string, maxLen: number) {
  const out: string[] = [];
  const lines = text.split("\n");
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line === "") {
      continue;
    }
    let buf = "";
    for (let i = 0; i < line.length; i++) {
      const ch = line.charAt(i);
      buf += ch;
      const next = i + 1 < line.length ? line.charAt(i + 1) : " ";
      const prev = i > 0 ? line.charAt(i - 1) : "";
      let cutHere = false;
      if (CJK_ENDERS.includes(ch)) {
        cutHere = true;
      }
      if (ENDERS.includes(ch) && /\s/.test(next)) {
        cutHere = true;
      }
      if (prev !== "" && CLOSERS.includes(ch) && ENDERS.includes(prev) && /\s/.test(next)) {
        cutHere = true;
      }
      if (cutHere && /^\d+[.)]$/.test(buf.trim())) {
        cutHere = false;
      }
      if (cutHere) {
        pushChunk(out, buf, maxLen);
        buf = "";
      }
    }
    if (buf.trim() !== "") {
      pushChunk(out, buf, maxLen);
    }
  }
  return out;
}

export function prepareText(
  raw: string,
  cleanBreaks: boolean,
  skipLinks: boolean,
  skipNotes: boolean,
): Prepared {
  let t = raw.replace(/\r\n?/g, "\n");
  t = t.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
  t = t.replace(/\t/g, " ");
  if (skipLinks) {
    t = t.replace(/https?:\/\/\S+/gi, " ");
    t = t.replace(/www\.\S+/gi, " ");
  }
  if (skipNotes) {
    t = t.replace(/\[[^\]\n]{0,40}\]/g, "");
  }
  if (cleanBreaks) {
    const paragraphs = t.split(/\n\s*\n/);
    const joined: string[] = [];
    for (const p of paragraphs) {
      joined.push(p.replace(/\s*\n\s*/g, " "));
    }
    t = joined.join("\n");
  }
  t = t.replace(/[ \u00a0]{2,}/g, " ");
  const lines = t.split("\n").map((line) => line.trim());
  t = lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  const words = t === "" ? 0 : t.split(/\s+/).length;
  return { text: t, chunks: splitIntoChunks(t, MAX_CHUNK), words: words };
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()[\]\\]/g, "\\$&");
}

export function applyRules(text: string, rules: Rule[]) {
  let out = text;
  for (const rule of rules) {
    if (rule.find === "") {
      continue;
    }
    const plain = /^[A-Za-z0-9 ]+$/.test(rule.find);
    const body = escapeRegex(rule.find);
    const pattern = new RegExp(plain ? "\\b" + body + "\\b" : body, "gi");
    out = out.replace(pattern, () => rule.say);
  }
  return out;
}

export function estimateMinutes(words: number, rate: number) {
  return rate > 0 ? words / (160 * rate) : 0;
}

export function formatMinutes(minutes: number) {
  if (minutes < 1) {
    return "under a minute";
  }
  if (minutes < 60) {
    return Math.round(minutes) + " min";
  }
  return Math.floor(minutes / 60) + " h " + Math.round(minutes % 60) + " min";
}

export function detectScript(text: string) {
  const sample = text.slice(0, 3000);
  let arabic = 0;
  let deva = 0;
  let cjk = 0;
  let cyr = 0;
  let latin = 0;
  for (let i = 0; i < sample.length; i++) {
    const c = sample.charCodeAt(i);
    if (c >= 0x0600 && c <= 0x06ff) {
      arabic++;
    } else if (c >= 0x0750 && c <= 0x077f) {
      arabic++;
    } else if (c >= 0x0900 && c <= 0x097f) {
      deva++;
    } else if (c >= 0x3040 && c <= 0x30ff) {
      cjk++;
    } else if (c >= 0x4e00 && c <= 0x9fff) {
      cjk++;
    } else if (c >= 0xac00 && c <= 0xd7af) {
      cjk++;
    } else if (c >= 0x0400 && c <= 0x04ff) {
      cyr++;
    } else if (c >= 65 && c <= 90) {
      latin++;
    } else if (c >= 97 && c <= 122) {
      latin++;
    }
  }
  const best = Math.max(arabic, deva, cjk, cyr, latin);
  if (best === 0) {
    return "latin";
  }
  if (latin === best) {
    return "latin";
  }
  if (arabic === best) {
    return "arabic";
  }
  if (deva === best) {
    return "devanagari";
  }
  if (cjk === best) {
    return "cjk";
  }
  return "cyrillic";
}

export function scriptLabel(script: string) {
  if (script === "arabic") {
    return "Arabic script (Urdu, Arabic or Persian)";
  }
  if (script === "devanagari") {
    return "Devanagari script";
  }
  if (script === "cjk") {
    return "Chinese, Japanese or Korean script";
  }
  if (script === "cyrillic") {
    return "Cyrillic script";
  }
  return "Latin script";
}

export function preferredPrefixes(script: string) {
  if (script === "arabic") {
    return ["ur", "ar", "fa"];
  }
  if (script === "devanagari") {
    return ["hi", "mr", "ne"];
  }
  if (script === "cjk") {
    return ["zh", "ja", "ko"];
  }
  if (script === "cyrillic") {
    return ["ru", "uk", "bg"];
  }
  return ["en"];
}

export function voiceMatchesScript(script: string, lang: string) {
  if (script === "latin") {
    return true;
  }
  const code = lang.toLowerCase();
  for (const p of preferredPrefixes(script)) {
    if (code.startsWith(p)) {
      return true;
    }
  }
  return false;
}
