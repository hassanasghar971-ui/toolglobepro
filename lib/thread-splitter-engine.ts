export interface Settings {
  platformId: string;
  custom: number;
  numbering: string;
  numLine: boolean;
  oneParaPerPost: boolean;
  joinLines: boolean;
  spare: number;
  closing: string;
  divider: boolean;
}

export interface SplitOptions {
  limit: number;
  mode: string;
  numbering: string;
  numLine: boolean;
  oneParaPerPost: boolean;
  joinLines: boolean;
  spare: number;
  closing: string;
}

export interface PostOut {
  text: string;
  count: number;
  over: boolean;
}

export interface SplitResult {
  posts: PostOut[];
  truncated: boolean;
  error: string;
  words: number;
  chars: number;
}

interface Atom {
  t: string;
  sep: string;
  para: boolean;
}

interface SegLike {
  segment: (s: string) => Iterable<{ segment: string }>;
}

export const MAX_INPUT_CHARS = 100000;
export const MAX_FILE_BYTES = 2 * 1024 * 1024;
export const MAX_POSTS = 500;
export const MIN_LIMIT = 50;
export const MAX_LIMIT = 25000;
export const MAX_SPARE = 50;
export const MAX_CLOSING = 1000;

const MIN_BUDGET = 30;
const LINK_COST = 23;
const URL_RE = /https?:\/\/\S+/g;
const ASCII_RE = /^[\u0000-\u007f]*$/;
const ENDERS = ".!?\u2026\u06D4\u061F\u3002";
const CLOSERS = "\"')]\u201D\u2019";

export const PLATFORMS = [
  {
    id: "x",
    name: "X",
    limit: 280,
    mode: "x",
    app: "X",
    note: "280 characters for a free account. Links count as 23, and emoji and some scripts count double. A bare domain like example.com may also count as a link, so keep a little spare room.",
  },
  {
    id: "threads",
    name: "Threads",
    limit: 500,
    mode: "plain",
    app: "Threads",
    note: "500 characters per post. Counted by visible characters.",
  },
  {
    id: "bluesky",
    name: "Bluesky",
    limit: 300,
    mode: "plain",
    app: "Bluesky",
    note: "300 characters per post, counted by visible characters.",
  },
  {
    id: "mastodon",
    name: "Mastodon",
    limit: 500,
    mode: "urls23",
    app: "",
    note: "500 is the usual default and links count as 23. Many servers allow more, so use Custom limit if yours does.",
  },
  {
    id: "linkedin",
    name: "LinkedIn post",
    limit: 3000,
    mode: "plain",
    app: "",
    note: "About 3,000 characters for a regular post.",
  },
  {
    id: "instagram",
    name: "Instagram caption",
    limit: 2200,
    mode: "plain",
    app: "",
    note: "About 2,200 characters for a caption.",
  },
  {
    id: "custom",
    name: "Custom limit",
    limit: 1000,
    mode: "plain",
    app: "",
    note: "Type any limit from 50 to 25,000. Characters are counted as visible characters, with no special rule for links.",
  },
] as const;

export const NUMBERING = [
  { id: "none", name: "No numbers" },
  { id: "end-slash", name: "1/5 at the end" },
  { id: "end-paren", name: "(1/5) at the end" },
  { id: "start-slash", name: "1/5 at the start" },
  { id: "start-bracket", name: "[1/5] at the start" },
  { id: "start-thread", name: "1/ at the start" },
] as const;

export const DEFAULT_SETTINGS: Settings = {
  platformId: "x",
  custom: 1000,
  numbering: "end-slash",
  numLine: false,
  oneParaPerPost: false,
  joinLines: false,
  spare: 0,
  closing: "",
  divider: false,
};

export const EXAMPLE_TEXT = [
  "Most threads lose readers by the second post. Here is how to keep them reading.",
  "Start with the result, not the backstory. Say what the reader will get, in one clear line, before you explain how you got there.",
  "Keep one idea in each post. If a post needs two separate points, it is probably two posts. Short posts are easier to read on a phone, and easier to quote.",
  "Use numbers and small examples. Saying you cut editing from 3 hours to 40 minutes sticks better than saying you saved a lot of time. More on this at https://example.com/editing-tips if you want to dig in.",
  "End with one thing to do next. Ask a question, point to a link, or invite people to share the thread with a friend who needs it.",
].join("\n\n");

export function platformById(id: string) {
  return PLATFORMS.find((p) => p.id === id) ?? PLATFORMS[0];
}

export function mergeSettings(raw: unknown): Settings {
  const d = DEFAULT_SETTINGS;
  const o = (typeof raw === "object" && raw !== null ? raw : {}) as { [key: string]: unknown };
  const str = (k: string, fallback: string): string => (typeof o[k] === "string" ? (o[k] as string) : fallback);
  const flag = (k: string, fallback: boolean): boolean => (typeof o[k] === "boolean" ? (o[k] as boolean) : fallback);
  const num = (k: string, fallback: number, lo: number, hi: number): number => {
    const v = o[k];
    return typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : fallback;
  };
  const pick = (k: string, list: string[], fallback: string): string => {
    const v = str(k, fallback);
    return list.includes(v) ? v : fallback;
  };

  return {
    platformId: pick("platformId", PLATFORMS.map((p) => p.id), d.platformId),
    custom: num("custom", d.custom, MIN_LIMIT, MAX_LIMIT),
    numbering: pick("numbering", NUMBERING.map((n) => n.id), d.numbering),
    numLine: flag("numLine", d.numLine),
    oneParaPerPost: flag("oneParaPerPost", d.oneParaPerPost),
    joinLines: flag("joinLines", d.joinLines),
    spare: num("spare", d.spare, 0, MAX_SPARE),
    closing: str("closing", d.closing).slice(0, MAX_CLOSING),
    divider: flag("divider", d.divider),
  };
}

let segObj = null as unknown as SegLike;
let segTried = false;

function graphemes(s: string): string[] {
  if (!segTried) {
    segTried = true;
    const Seg = (Intl as unknown as { Segmenter?: new (l?: string, o?: object) => SegLike }).Segmenter;
    if (typeof Seg === "function") segObj = new Seg(undefined, { granularity: "grapheme" });
  }
  if (!segObj) return Array.from(s);
  const out: string[] = [];
  for (const part of segObj.segment(s)) out.push(part.segment);
  return out;
}

function countPlain(s: string): number {
  if (s === "") return 0;
  if (ASCII_RE.test(s)) return s.length;
  return graphemes(s).length;
}

function xWeight(cp: number): number {
  if (cp <= 4351) return 1;
  if (cp >= 8192 && cp <= 8205) return 1;
  if (cp >= 8208 && cp <= 8223) return 1;
  if (cp >= 8242 && cp <= 8247) return 1;
  return 2;
}

function countX(s: string): number {
  let n = 0;
  for (const ch of s) n += xWeight(ch.codePointAt(0) ?? 0);
  return n;
}

export function countChars(text: string, mode: string): number {
  if (text === "") return 0;
  if (mode === "plain") return countPlain(text);
  const found = text.match(URL_RE);
  const links = found ? found.length : 0;
  const rest = links > 0 ? text.replace(URL_RE, "") : text;
  const body = mode === "x" ? countX(rest) : countPlain(rest);
  return links * LINK_COST + body;
}

export function wordCount(text: string): number {
  const t = text.trim();
  if (t === "") return 0;
  return t.split(/\s+/).length;
}

export function normaliseText(raw: string, joinLines: boolean): string {
  let t = raw.replace(/\r\n?/g, "\n").replace(/\u00a0/g, " ").replace(/\t/g, " ");
  t = t
    .split("\n")
    .map((l) => l.trim().replace(/ {2,}/g, " "))
    .join("\n");
  t = t.replace(/\n{3,}/g, "\n\n");
  if (joinLines) {
    t = t
      .split(/\n{2,}/)
      .map((p) => p.replace(/\s*\n\s*/g, " "))
      .join("\n\n");
  }
  return t.trim();
}

export function labelFor(id: string, i: number, n: number): string {
  if (id === "end-slash") return i + "/" + n;
  if (id === "start-slash") return i + "/" + n;
  if (id === "end-paren") return "(" + i + "/" + n + ")";
  if (id === "start-bracket") return "[" + i + "/" + n + "]";
  if (id === "start-thread") return i + "/";
  return "";
}

function atStart(id: string): boolean {
  return id.indexOf("start") === 0;
}

function withLabel(body: string, id: string, i: number, n: number, numLine: boolean): string {
  const label = labelFor(id, i, n);
  if (label === "") return body;
  const sep = numLine ? "\n" : " ";
  return atStart(id) ? label + sep + body : body + sep + label;
}

function splitSentences(s: string): string[] {
  const chars = Array.from(s);
  const out: string[] = [];
  let cur = "";
  let i = 0;
  while (i < chars.length) {
    const ch = chars[i] ?? " ";
    cur += ch;
    i += 1;
    if (ENDERS.includes(ch)) {
      while (i < chars.length && ENDERS.includes(chars[i] ?? " ")) {
        cur += chars[i] ?? "";
        i += 1;
      }
      while (i < chars.length && CLOSERS.includes(chars[i] ?? " ")) {
        cur += chars[i] ?? "";
        i += 1;
      }
      const next = chars[i];
      const atEnd = next === undefined ? true : /\s/.test(next);
      if (atEnd) {
        const done = cur.trim();
        if (done !== "") out.push(done);
        cur = "";
        while (i < chars.length && /\s/.test(chars[i] ?? "x")) i += 1;
      }
    }
  }
  const tail = cur.trim();
  if (tail !== "") out.push(tail);
  return out;
}

function buildAtoms(paras: string[], budget: number, cnt: (s: string) => number): Atom[] {
  const atoms: Atom[] = [];
  for (const p of paras) {
    let first = true;
    const push = (t: string, sep: string) => {
      atoms.push({ t, sep: first ? "\n\n" : sep, para: first });
      first = false;
    };
    if (cnt(p) <= budget) {
      push(p, "\n\n");
      continue;
    }
    for (const rawLine of p.split("\n")) {
      const line = rawLine.trim();
      if (line === "") continue;
      if (cnt(line) <= budget) {
        push(line, "\n");
        continue;
      }
      const sentences = splitSentences(line);
      for (let si = 0; si < sentences.length; si++) {
        const sentence = sentences[si] ?? "";
        const sSep = si === 0 ? "\n" : " ";
        if (cnt(sentence) <= budget) {
          push(sentence, sSep);
          continue;
        }
        const words = sentence.split(/\s+/).filter((w) => w !== "");
        for (let wi = 0; wi < words.length; wi++) {
          const word = words[wi] ?? "";
          const wSep = wi === 0 ? sSep : " ";
          if (cnt(word) <= budget) {
            push(word, wSep);
            continue;
          }
          let chunk = "";
          let chunkN = 0;
          let firstChunk = true;
          for (const g of graphemes(word)) {
            const n = cnt(g);
            if (chunk !== "" && chunkN + n > budget) {
              push(chunk, firstChunk ? wSep : "");
              firstChunk = false;
              chunk = "";
              chunkN = 0;
            }
            chunk += g;
            chunkN += n;
          }
          if (chunk !== "") push(chunk, firstChunk ? wSep : "");
        }
      }
    }
  }
  return atoms;
}

function packAtoms(atoms: Atom[], budget: number, oneParaPerPost: boolean, cnt: (s: string) => number): string[] {
  const out: string[] = [];
  let cur = "";
  let curN = 0;
  for (const a of atoms) {
    const n = cnt(a.t);
    if (cur === "") {
      cur = a.t;
      curN = n;
      continue;
    }
    const sepN = cnt(a.sep);
    const force = oneParaPerPost && a.para;
    if (!force && curN + sepN + n <= budget) {
      cur += a.sep + a.t;
      curN += sepN + n;
      continue;
    }
    out.push(cur);
    cur = a.t;
    curN = n;
  }
  if (cur !== "") out.push(cur);
  return out;
}

export function splitThread(raw: string, o: SplitOptions): SplitResult {
  const truncated = raw.length > MAX_INPUT_CHARS;
  const text = normaliseText(truncated ? raw.slice(0, MAX_INPUT_CHARS) : raw, o.joinLines);
  if (text === "") return { posts: [], truncated, error: "", words: 0, chars: 0 };

  const cnt = (s: string): number => countChars(s, o.mode);
  const words = wordCount(text);
  const chars = cnt(text);
  const fail = (message: string): SplitResult => ({ posts: [], truncated, error: message, words, chars });

  const paras = text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter((p) => p !== "");
  const closing = o.closing.trim();
  const extra = closing === "" ? 0 : 1;
  const hasNum = o.numbering !== "none";

  let bodies: string[] = [];
  let ok = false;
  for (let d = 1; d <= 3 && !ok; d++) {
    const nMax = Math.pow(10, d) - 1;
    const reserve = hasNum ? cnt(labelFor(o.numbering, nMax, nMax)) + 1 : 0;
    const budget = o.limit - o.spare - reserve;
    if (budget < MIN_BUDGET) {
      return fail("That limit is too small once the numbers and spare room are taken out. Raise the limit or lower the spare room.");
    }
    bodies = packAtoms(buildAtoms(paras, budget, cnt), budget, o.oneParaPerPost, cnt);
    if (bodies.length + extra > MAX_POSTS) {
      return fail("This would make more than " + MAX_POSTS + " posts. Split the text into parts, or raise the limit.");
    }
    if (!hasNum) ok = true;
    if (bodies.length + extra <= nMax) ok = true;
  }

  const all = extra === 1 ? bodies.concat([closing]) : bodies;
  const n = all.length;
  const posts: PostOut[] = all.map((b, i) => {
    const t = n === 1 ? b : withLabel(b, o.numbering, i + 1, n, o.numLine);
    const c = cnt(t);
    return { text: t, count: c, over: c > o.limit };
  });

  return { posts, truncated, error: "", words, chars };
}

export function joinPosts(posts: PostOut[], divider: boolean): string {
  return posts.map((p) => p.text).join(divider ? "\n\n---\n\n" : "\n\n");
}

export function intentUrl(platformId: string, text: string): string {
  const q = encodeURIComponent(text);
  if (platformId === "x") return "https://twitter.com/intent/tweet?text=" + q;
  if (platformId === "threads") return "https://www.threads.net/intent/post?text=" + q;
  if (platformId === "bluesky") return "https://bsky.app/intent/compose?text=" + q;
  return "";
}

export function formatBytes(n: number): string {
  if (n < 1024 * 1024) return Math.max(1, Math.round(n / 1024)) + " KB";
  return (n / 1048576).toFixed(1) + " MB";
}
