export const MAX_TEXT_CHARS = 300000;
export const MAX_FILE_BYTES = 1048576;
export const READING_WPM = 225;
export const SPEAKING_WPM = 130;
export const MIN_READABILITY_WORDS = 30;
export const MAX_PHRASES = 10;
export const MIN_REPEATS = 2;
export const ALLOWED_EXTENSIONS: string[] = [".txt", ".md"];
export const SAVE_TEXT_KEY = "tgp-word-counter-text";
export const SAVE_FLAG_KEY = "tgp-word-counter-autosave";

/*
  Everything here is plain functions with no React. All words shown to
  the user live in lib/word-counter-text.ts, so this file only returns
  numbers and short codes.
*/

const TERMINATORS = ".!?\u06d4\u061f";
const CLOSERS = "\"')]\u201d\u2019\u00bb";
const WHITESPACE = /\s/;
const NON_WORD = new RegExp("[^\\p{L}\\p{N}\\p{M}'\\u2019]+", "u");
const LETTER_OR_DIGIT = new RegExp("[\\p{L}\\p{N}]", "u");
const LETTER_ANY = new RegExp("\\p{L}", "u");

const STOP_LIST: string[] =
  "a about above after again all also am an and any are as at be because been before being below between both but by can could did do does doing down during each few for from further had has have having he her here hers him his how i if in into is it its just me more most my no nor not of off on once only or other our out over own same she should so some such than that the their them then there these they this those through to too under until up very was we were what when where which while who whom why will with would you your it's i'm don't can't won't isn't that's there's he's she's we're they're you're i've i'll".split(
    " "
  );
const STOP_WORDS = new Set<string>(STOP_LIST);

interface SegmenterLike {
  segment(input: string): Iterable<unknown>;
}
interface SegmenterCtor {
  new (locales?: string, options?: { granularity: string }): SegmenterLike;
}
const segmenterState: { ready: boolean; list: SegmenterLike[] } = {
  ready: false,
  list: [],
};

function getSegmenter(): SegmenterLike[] {
  if (!segmenterState.ready) {
    segmenterState.ready = true;
    const ctor = (Intl as unknown as { Segmenter?: SegmenterCtor }).Segmenter;
    if (typeof ctor === "function") {
      try {
        segmenterState.list.push(new ctor(undefined, { granularity: "grapheme" }));
      } catch {
        /* the fallback below is used instead */
      }
    }
  }
  return segmenterState.list;
}

export interface CharCount {
  count: number;
  exact: boolean;
}

/*
  Counts what a reader sees as one character. An emoji, a family emoji
  joined with zero-width joiners, or a letter with its marks counts once.
  Without Intl.Segmenter the fallback counts code points, which is still
  better than UTF-16 but can count joined emoji as several.
*/
export function countCharacters(text: string): CharCount {
  if (text === "") return { count: 0, exact: true };
  const seg = getSegmenter()[0];
  if (seg === undefined) return { count: Array.from(text).length, exact: false };
  const it = seg.segment(text)[Symbol.iterator]();
  let count = 0;
  while (it.next().done !== true) count += 1;
  return { count: count, exact: true };
}

export function countWords(text: string): number {
  const t = text.trim();
  return t === "" ? 0 : t.split(/\s+/).length;
}

export function countParagraphs(text: string): number {
  if (text.trim() === "") return 0;
  return text.split(/\n+/).filter((line) => line.trim() !== "").length;
}

export function durationSeconds(words: number, wpm: number): number {
  if (words <= 0) return 0;
  return Math.max(1, Math.round((words / wpm) * 60));
}

export function formatDuration(seconds: number): string {
  if (seconds <= 0) return "0 sec";
  if (seconds < 60) return seconds + " sec";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s === 0 ? m + " min" : m + " min " + s + " sec";
}

export interface SentenceSpan {
  text: string;
  start: number;
  end: number;
  words: number;
}

export const EMPTY_SPAN: SentenceSpan = { text: "", start: 0, end: 0, words: 0 };

function pushSpan(out: SentenceSpan[], text: string, from: number, to: number): void {
  const raw = text.slice(from, to);
  const lead = raw.length - raw.replace(/^\s+/, "").length;
  const body = raw.trim();
  if (body === "") return;
  if (!LETTER_OR_DIGIT.test(body)) return;
  out.push({
    text: body,
    start: from + lead,
    end: from + lead + body.length,
    words: body.split(/\s+/).length,
  });
}

/*
  A sentence ends at . ! ? or the Urdu and Arabic full stop and question
  mark, but only when whitespace or the end of the text follows, so 3.14
  stays whole. A line break also ends a sentence, which suits headings
  and lists. Abbreviations such as "Dr." still split. That is a known limit.
*/
export function splitSentences(text: string): SentenceSpan[] {
  const out: SentenceSpan[] = [];
  const n = text.length;
  let start = 0;
  let i = 0;
  while (i < n) {
    const ch = text.charAt(i);
    if (ch === "\n") {
      pushSpan(out, text, start, i);
      start = i + 1;
      i += 1;
    } else if (TERMINATORS.indexOf(ch) >= 0) {
      let end = i + 1;
      while (end < n && TERMINATORS.indexOf(text.charAt(end)) >= 0) end += 1;
      while (end < n && CLOSERS.indexOf(text.charAt(end)) >= 0) end += 1;
      const after = end < n ? text.charAt(end) : "";
      const closes = after === "" ? true : WHITESPACE.test(after);
      if (closes) {
        pushSpan(out, text, start, end);
        start = end;
      }
      i = end;
    } else {
      i += 1;
    }
  }
  pushSpan(out, text, start, n);
  return out;
}

export interface BaseStats {
  words: number;
  chars: number;
  charsNoSpaces: number;
  utf16: number;
  exact: boolean;
  sentences: number;
  paragraphs: number;
  readingSeconds: number;
  speakingSeconds: number;
  avgWordsPerSentence: number;
  longest: SentenceSpan;
}

export function analyseText(text: string): BaseStats {
  const words = countWords(text);
  const spans = splitSentences(text);
  const all = countCharacters(text);
  const noSpace = countCharacters(text.replace(/\s/g, ""));
  let longest: SentenceSpan = EMPTY_SPAN;
  for (let i = 0; i < spans.length; i += 1) {
    const s = spans[i];
    if (s !== undefined && s.words > longest.words) longest = s;
  }
  const avg = spans.length > 0 ? Math.round((words / spans.length) * 10) / 10 : 0;
  return {
    words: words,
    chars: all.count,
    charsNoSpaces: noSpace.count,
    utf16: text.length,
    exact: all.exact,
    sentences: spans.length,
    paragraphs: countParagraphs(text),
    readingSeconds: durationSeconds(words, READING_WPM),
    speakingSeconds: durationSeconds(words, SPEAKING_WPM),
    avgWordsPerSentence: avg,
    longest: longest,
  };
}

export function tokenize(text: string): string[] {
  const out: string[] = [];
  const parts = text.toLowerCase().split(NON_WORD);
  for (let i = 0; i < parts.length; i += 1) {
    const raw = parts[i] ?? "";
    const word = raw.replace(/^['\u2019]+/, "").replace(/['\u2019]+$/, "");
    if (word !== "") out.push(word);
  }
  return out;
}

export interface PhraseRow {
  phrase: string;
  count: number;
  percent: number;
}

/*
  percent is the phrase count as a share of all words in the text.
  The stop-word list is English only. With skipStop on, a phrase that
  starts or ends with a stop word is left out.
*/
export function keywordDensity(
  tokens: string[],
  size: number,
  skipStop: boolean,
  limit: number
): PhraseRow[] {
  const total = tokens.length;
  if (total < size) return [];
  const counts = new Map<string, number>();
  for (let i = 0; i + size <= total; i += 1) {
    if (skipStop) {
      const first = tokens[i] ?? "";
      const last = tokens[i + size - 1] ?? "";
      if (STOP_WORDS.has(first)) continue;
      if (STOP_WORDS.has(last)) continue;
    }
    const key = tokens.slice(i, i + size).join(" ");
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const rows: PhraseRow[] = [];
  counts.forEach((count, phrase) => {
    if (count >= MIN_REPEATS) {
      rows.push({
        phrase: phrase,
        count: count,
        percent: Math.round((count / total) * 10000) / 100,
      });
    }
  });
  rows.sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    if (a.phrase < b.phrase) return -1;
    return a.phrase > b.phrase ? 1 : 0;
  });
  return rows.slice(0, limit);
}

function isAsciiLetter(code: number): boolean {
  if (code >= 65 && code <= 90) return true;
  if (code >= 97 && code <= 122) return true;
  return false;
}

export function latinShare(text: string): number {
  let latin = 0;
  let other = 0;
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (isAsciiLetter(code)) {
      latin += 1;
    } else if (code >= 0x250) {
      if (LETTER_ANY.test(text.charAt(i))) other += 1;
    }
  }
  const sum = latin + other;
  return sum === 0 ? 0 : latin / sum;
}

export function countSyllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (w === "") return 0;
  if (w.length <= 3) return 1;
  let count = 0;
  let prev = false;
  for (let i = 0; i < w.length; i += 1) {
    const vowel = "aeiouy".indexOf(w.charAt(i)) >= 0;
    if (vowel && !prev) count += 1;
    prev = vowel;
  }
  if (count > 1) {
    if (w.endsWith("e") && !w.endsWith("le")) {
      count -= 1;
    } else if (w.endsWith("ed") && !w.endsWith("ted") && !w.endsWith("ded")) {
      count -= 1;
    }
  }
  return Math.max(1, count);
}

export interface Readability {
  applies: boolean;
  ease: number;
  grade: number;
  band: string;
}

function easeBand(ease: number): string {
  if (ease >= 90) return "very-easy";
  if (ease >= 80) return "easy";
  if (ease >= 70) return "fairly-easy";
  if (ease >= 60) return "plain";
  if (ease >= 50) return "fairly-difficult";
  if (ease >= 30) return "difficult";
  return "very-difficult";
}

/*
  Flesch Reading Ease and Flesch-Kincaid grade. Both are tuned for English,
  so applies is false for other scripts and for texts under 30 words.
  Syllables are estimated by a simple rule, so treat the figures as a guide.
*/
export function readability(text: string, tokens: string[], sentences: number): Readability {
  const none: Readability = { applies: false, ease: 0, grade: 0, band: "" };
  if (sentences < 1) return none;
  if (tokens.length < MIN_READABILITY_WORDS) return none;
  if (latinShare(text) < 0.8) return none;
  let words = 0;
  let syllables = 0;
  for (let i = 0; i < tokens.length; i += 1) {
    const s = countSyllables(tokens[i] ?? "");
    if (s > 0) {
      words += 1;
      syllables += s;
    }
  }
  if (words < 1) return none;
  const perSentence = words / sentences;
  const perWord = syllables / words;
  const ease = Math.round((206.835 - 1.015 * perSentence - 84.6 * perWord) * 10) / 10;
  const grade = Math.max(
    0,
    Math.round((0.39 * perSentence + 11.8 * perWord - 15.59) * 10) / 10
  );
  return { applies: true, ease: ease, grade: grade, band: easeBand(ease) };
}

export interface LimitDef {
  key: string;
  limit: number;
}

/* Common guideline values. Platforms change them, and X counts some characters differently. */
export const LIMITS: LimitDef[] = [
  { key: "title", limit: 60 },
  { key: "description", limit: 160 },
  { key: "x", limit: 280 },
  { key: "linkedin", limit: 3000 },
  { key: "instagram", limit: 2200 },
];

export interface MeterState {
  used: number;
  limit: number;
  percent: number;
  over: number;
  status: string;
}

export function meterState(used: number, limit: number): MeterState {
  const percent = limit > 0 ? Math.round((used / limit) * 100) : 0;
  let status = "ok";
  if (used > limit) {
    status = "over";
  } else if (percent >= 90) {
    status = "near";
  }
  return { used: used, limit: limit, percent: percent, over: Math.max(0, used - limit), status: status };
}

export function progressPercent(done: number, target: number): number {
  if (target <= 0) return 0;
  return Math.min(100, Math.round((done / target) * 100));
}

export interface LimitedText {
  text: string;
  cut: boolean;
}

export function limitText(text: string): LimitedText {
  if (text.length <= MAX_TEXT_CHARS) return { text: text, cut: false };
  let end = MAX_TEXT_CHARS;
  const code = text.charCodeAt(end - 1);
  if (code >= 0xd800 && code <= 0xdbff) end -= 1;
  return { text: text.slice(0, end), cut: true };
}

/* Returns "" when the file is acceptable, otherwise "type" or "size". */
export function checkFile(name: string, size: number): string {
  const lower = name.toLowerCase();
  const typeOk = ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
  if (!typeOk) return "type";
  if (size > MAX_FILE_BYTES) return "size";
  return "";
}

export function readSavedText(): string {
  try {
    if (typeof window === "undefined") return "";
    return window.localStorage.getItem(SAVE_TEXT_KEY) ?? "";
  } catch {
    return "";
  }
}

export function writeSavedText(text: string): boolean {
  try {
    if (typeof window === "undefined") return false;
    window.localStorage.setItem(SAVE_TEXT_KEY, text);
    return true;
  } catch {
    return false;
  }
}

export function clearSavedText(): void {
  try {
    if (typeof window === "undefined") return;
    window.localStorage.removeItem(SAVE_TEXT_KEY);
  } catch {
    /* nothing to remove */
  }
}

export function readAutosaveFlag(): boolean {
  try {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem(SAVE_FLAG_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeAutosaveFlag(on: boolean): void {
  try {
    if (typeof window === "undefined") return;
    if (on) {
      window.localStorage.setItem(SAVE_FLAG_KEY, "1");
    } else {
      window.localStorage.removeItem(SAVE_FLAG_KEY);
    }
  } catch {
    /* the choice is simply not remembered */
  }
}
