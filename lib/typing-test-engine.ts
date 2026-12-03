export const MAX_CUSTOM_CHARS = 20000;
export const MIN_CUSTOM_CHARS = 10;
export const MAX_FILE_BYTES = 1048576;
export const HISTORY_LIMIT = 100;
export const HISTORY_SHOWN = 10;

export const DURATIONS: number[] = [15, 30, 60, 120];
export const WORD_COUNTS: number[] = [10, 25, 50, 100];

export const MODES = [
  { id: "time", label: "Timed" },
  { id: "words", label: "Word count" },
];

export const SOURCES = [
  { id: "common", label: "Common words" },
  { id: "sentences", label: "Sentences" },
  { id: "custom", label: "Your own text" },
];

export interface TestConfig {
  mode: string;
  duration: number;
  wordCount: number;
  source: string;
  punctuation: boolean;
  numbers: boolean;
}

export const DEFAULT_CONFIG: TestConfig = {
  mode: "time",
  duration: 60,
  wordCount: 25,
  source: "common",
  punctuation: false,
  numbers: false,
};

export interface RunResult {
  wpm: number;
  raw: number;
  accuracy: number;
  correctChars: number;
  wrongChars: number;
  typedChars: number;
  keysCorrect: number;
  keysWrong: number;
  seconds: number;
  consistency: number;
  series: number[];
  missed: string[];
}

export interface HistoryEntry {
  at: string;
  key: string;
  label: string;
  wpm: number;
  raw: number;
  acc: number;
  sec: number;
}

const WORDS: string[] = [
  "the", "be", "to", "of", "and", "a", "in", "that", "have", "it", "for", "not", "on", "with", "he",
  "as", "you", "do", "at", "this", "but", "his", "by", "from", "they", "we", "say", "her", "she", "or",
  "an", "will", "my", "one", "all", "would", "there", "their", "what", "so", "up", "out", "if", "about",
  "who", "get", "which", "go", "me", "when", "make", "can", "like", "time", "no", "just", "him", "know",
  "take", "people", "into", "year", "your", "good", "some", "could", "them", "see", "other", "than",
  "then", "now", "look", "only", "come", "its", "over", "think", "also", "back", "after", "use", "two",
  "how", "our", "work", "first", "well", "way", "even", "new", "want", "because", "any", "these", "give",
  "day", "most", "us", "find", "here", "thing", "many", "great", "world", "still", "life", "hand",
  "might", "long", "right", "tell", "ask", "home", "small", "large", "read", "never", "place", "while",
  "write", "turn", "start", "city", "point", "house", "again", "those", "between", "change", "light",
  "night", "music", "story", "water", "plant", "begin", "paper", "group", "always", "young", "white",
  "keep", "walk", "learn", "early", "clear", "bring", "happy", "quick", "simple", "round", "clean",
  "field", "floor", "table", "green", "river", "mouse", "cloud", "dream", "stone", "smile", "train",
  "party", "ocean", "quiet", "build", "laugh",
];

const SENTENCES: string[] = [
  "The quick brown fox jumps over the lazy dog near the old river.",
  "Good habits are built one small step at a time.",
  "She opened the window and let the cool morning air fill the room.",
  "A clear plan makes a hard task feel much easier to start.",
  "We walked along the beach while the sun slowly went down.",
  "Practice every day and your fingers will learn the keys by themselves.",
  "The train arrived on time, so we had a few minutes for coffee.",
  "He kept his notes in a small blue book on the kitchen table.",
  "Please send the report before noon and call me if anything changes.",
  "Rain tapped on the roof while the kettle began to sing.",
  "Learning to type well saves hours of time over the course of a year.",
  "The market was full of fresh fruit, warm bread and bright flowers.",
  "Our team finished the project early and celebrated with pizza.",
  "Take a deep breath, look at the screen and type at a steady pace.",
  "The library was quiet except for the soft sound of turning pages.",
  "Accuracy first, speed second: that is how most people improve.",
  "A small garden can bring a lot of joy to a busy home.",
  "They planned a long trip across the mountains in late spring.",
  "Every great story starts with a single idea and a blank page.",
  "The new phone arrived in a box that was far too big for it.",
  "Check your posture, relax your shoulders and keep your wrists level.",
  "After lunch we sat by the lake and watched the boats drift by.",
  "Honest feedback helps everyone grow, even when it is hard to hear.",
  "The old clock in the hall still keeps perfect time every day.",
];

export function clampInt(value: number, min: number, max: number): number {
  const n = Math.round(Number.isFinite(value) ? value : min);
  return Math.min(max, Math.max(min, n));
}

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function fmt1(n: number): string {
  return String(round1(n));
}

export function sanitizeConfig(c: TestConfig): TestConfig {
  const modes: string[] = ["time", "words"];
  const sources: string[] = ["common", "sentences"];
  return {
    mode: modes.includes(c.mode) ? c.mode : DEFAULT_CONFIG.mode,
    duration: DURATIONS.includes(c.duration) ? c.duration : DEFAULT_CONFIG.duration,
    wordCount: WORD_COUNTS.includes(c.wordCount) ? c.wordCount : DEFAULT_CONFIG.wordCount,
    source: sources.includes(c.source) ? c.source : DEFAULT_CONFIG.source,
    punctuation: c.punctuation === true,
    numbers: c.numbers === true,
  };
}

export function testLabel(c: TestConfig): string {
  if (c.source === "custom") return "Your own text";
  const size = c.mode === "time" ? c.duration + " seconds" : c.wordCount + " words";
  const src = c.source === "sentences" ? "sentences" : "common words";
  const extras: string[] = [];
  if (c.source === "common" && c.punctuation) extras.push("punctuation");
  if (c.source === "common" && c.numbers) extras.push("numbers");
  return size + ", " + src + (extras.length > 0 ? " + " + extras.join(" + ") : "");
}

export function configKey(c: TestConfig): string {
  if (c.source === "custom") return "custom";
  const size = c.mode === "time" ? "t" + c.duration : "w" + c.wordCount;
  const flags =
    c.source === "common" ? (c.punctuation ? "-p" : "") + (c.numbers ? "-n" : "") : "";
  return size + "-" + c.source + flags;
}

export function initialWordCount(c: TestConfig): number {
  return c.mode === "words" ? c.wordCount : 50;
}

function pickWord(list: string[], last: string): string {
  let w = list[Math.floor(Math.random() * list.length)] ?? "the";
  if (w === last) {
    w = list[Math.floor(Math.random() * list.length)] ?? w;
  }
  return w;
}

function capitalize(w: string): string {
  return w.charAt(0).toUpperCase() + w.slice(1);
}

function makeCommonWords(count: number, punctuation: boolean, numbers: boolean): string {
  const out: string[] = [];
  let last = "";
  let sentenceLeft = 0;
  let startOfSentence = true;
  for (let i = 0; i < count; i++) {
    let w = pickWord(WORDS, last);
    last = w;
    if (numbers && Math.random() < 0.12) {
      const digits = 1 + Math.floor(Math.random() * 4);
      let n = "";
      for (let d = 0; d < digits; d++) {
        n += String(Math.floor(Math.random() * 10));
      }
      if (n.length > 1 && n.charAt(0) === "0") n = "1" + n.slice(1);
      w = n;
    }
    if (punctuation) {
      if (startOfSentence) {
        w = capitalize(w);
        startOfSentence = false;
        sentenceLeft = 5 + Math.floor(Math.random() * 8);
      }
      sentenceLeft -= 1;
      const isLast = i === count - 1;
      if (sentenceLeft <= 0 || isLast) {
        const r = Math.random();
        w += r < 0.8 ? "." : r < 0.9 ? "?" : "!";
        startOfSentence = true;
      } else if (Math.random() < 0.12) {
        w += ",";
      }
    }
    out.push(w);
  }
  return out.join(" ");
}

function makeSentences(count: number): string {
  const parts: string[] = [];
  let words = 0;
  let last = "";
  while (words < count) {
    const s = pickWord(SENTENCES, last);
    last = s;
    parts.push(s);
    words += s.split(" ").length;
  }
  return parts.join(" ");
}

export function makeText(c: TestConfig, count: number): string {
  if (c.source === "sentences") return makeSentences(count);
  return makeCommonWords(count, c.punctuation, c.numbers);
}

export function normalizeText(raw: string): string {
  return raw
    .replace(/[\u2018\u2019\u201B]/g, "'")
    .replace(/[\u201C\u201D\u201E]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\s+/g, " ")
    .trim();
}

export function cleanCustom(raw: string): string {
  const n = normalizeText(raw);
  return n.length > MAX_CUSTOM_CHARS ? n.slice(0, MAX_CUSTOM_CHARS).trim() : n;
}

export function countCorrect(target: string, typed: string): number {
  const n = Math.min(target.length, typed.length);
  let c = 0;
  for (let i = 0; i < n; i++) {
    if (typed.charAt(i) === target.charAt(i)) c += 1;
  }
  return c;
}

export function findMissedWords(target: string, typed: string): string[] {
  const tw = target.split(" ");
  const yw = typed.split(" ");
  const out: string[] = [];
  for (let i = 0; i < yw.length; i++) {
    const want = tw[i] ?? "";
    const got = yw[i] ?? "";
    if (want === "") continue;
    const isLast = i === yw.length - 1;
    const bad = isLast ? !want.startsWith(got) : got !== want;
    if (bad) {
      const clean = want.replace(/[.,;:!?"()]/g, "");
      if (clean !== "" && !out.includes(clean)) out.push(clean);
    }
  }
  return out.slice(0, 20);
}

export function buildPractice(missed: string[]): string {
  const list = missed.slice(0, 12);
  if (list.length === 0) return "";
  const reps = Math.max(2, Math.ceil(24 / list.length));
  const pool: string[] = [];
  for (let r = 0; r < reps; r++) {
    for (const w of list) pool.push(w);
  }
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const a = pool[i] ?? "";
    const b = pool[j] ?? "";
    pool[i] = b;
    pool[j] = a;
  }
  return pool.join(" ");
}

export function emptyResult(): RunResult {
  return {
    wpm: 0,
    raw: 0,
    accuracy: 0,
    correctChars: 0,
    wrongChars: 0,
    typedChars: 0,
    keysCorrect: 0,
    keysWrong: 0,
    seconds: 0,
    consistency: -1,
    series: [],
    missed: [],
  };
}

export function computeResult(
  target: string,
  typed: string,
  keysCorrect: number,
  keysWrong: number,
  seconds: number,
  samples: number[]
): RunResult {
  const secs = Math.max(seconds, 0.5);
  const minutes = secs / 60;
  const correctChars = countCorrect(target, typed);
  const typedChars = typed.length;
  const totalKeys = keysCorrect + keysWrong;

  const series: number[] = [];
  let prev = 0;
  for (const cum of samples) {
    series.push(round1(Math.max(0, (cum - prev) * 12)));
    prev = cum;
  }

  let consistency = -1;
  if (series.length >= 5) {
    const mean = series.reduce((a, b) => a + b, 0) / series.length;
    if (mean <= 0) {
      consistency = 0;
    } else {
      const variance = series.reduce((a, b) => a + (b - mean) * (b - mean), 0) / series.length;
      const cv = Math.sqrt(variance) / mean;
      consistency = clampInt(100 - cv * 100, 0, 100);
    }
  }

  return {
    wpm: round1(correctChars / 5 / minutes),
    raw: round1(typedChars / 5 / minutes),
    accuracy: totalKeys > 0 ? round1((keysCorrect / totalKeys) * 100) : 0,
    correctChars,
    wrongChars: typedChars - correctChars,
    typedChars,
    keysCorrect,
    keysWrong,
    seconds: secs,
    consistency,
    series,
    missed: findMissedWords(target, typed),
  };
}

export function ratingFor(wpm: number): string {
  if (wpm < 20) return "Getting started";
  if (wpm < 40) return "Steady typist";
  if (wpm < 60) return "Good speed";
  if (wpm < 80) return "Fast typist";
  return "Very fast typist";
}

export function resultText(r: RunResult, label: string, link: string, atIso: string): string {
  const lines: string[] = [
    "Typing test result",
    "Speed: " + fmt1(r.wpm) + " WPM (raw " + fmt1(r.raw) + " WPM)",
    "Accuracy: " + fmt1(r.accuracy) + "%",
    "Test: " + label,
    "Characters: " + r.correctChars + " correct, " + r.wrongChars + " wrong",
    "Consistency: " + (r.consistency >= 0 ? r.consistency + "%" : "not enough data"),
    "Time: " + fmt1(r.seconds) + " seconds",
    "Date: " + atIso.slice(0, 16).replace("T", " "),
    "Try it: " + link,
  ];
  return lines.join("\n");
}

export function csvCell(value: string): string {
  let v = value;
  const first = v.charAt(0);
  const second = v.charAt(1);
  const risky = ["=", "+", "@", "\t", "\r"].includes(first)
    ? true
    : first === "-" && !/[0-9]/.test(second);
  if (risky) v = "'" + v;
  if (/[",\n\r]/.test(v)) {
    return '"' + v.replace(/"/g, '""') + '"';
  }
  return v;
}

export function historyCsv(entries: HistoryEntry[]): string {
  const head = ["date", "test", "wpm", "raw_wpm", "accuracy_percent", "seconds"].join(",");
  const lines = entries.map((e) =>
    [
      csvCell(e.at.slice(0, 16).replace("T", " ")),
      csvCell(e.label),
      String(e.wpm),
      String(e.raw),
      String(e.acc),
      String(e.sec),
    ].join(",")
  );
  return "\uFEFF" + [head].concat(lines).join("\r\n");
}

export function historyText(entries: HistoryEntry[]): string {
  return entries
    .map(
      (e) =>
        e.at.slice(0, 16).replace("T", " ") +
        "  " +
        e.label +
        "  " +
        fmt1(e.wpm) +
        " WPM  " +
        fmt1(e.acc) +
        "%"
    )
    .join("\n");
}

export function parseHistory(raw: string): HistoryEntry[] {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  const out: HistoryEntry[] = [];
  for (const item of data) {
    if (typeof item !== "object" || item === null) continue;
    const r = item as Record<string, unknown>;
    if (
      typeof r.at === "string" &&
      typeof r.key === "string" &&
      typeof r.label === "string" &&
      typeof r.wpm === "number" &&
      typeof r.raw === "number" &&
      typeof r.acc === "number" &&
      typeof r.sec === "number"
    ) {
      out.push({
        at: r.at,
        key: r.key,
        label: r.label,
        wpm: r.wpm,
        raw: r.raw,
        acc: r.acc,
        sec: r.sec,
      });
    }
  }
  return out.slice(0, HISTORY_LIMIT);
}
