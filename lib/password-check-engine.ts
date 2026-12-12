export const SETTINGS_KEY = "tgp-password-check-settings";
export const TAB_IDS = ["single", "list"];
export const MAX_LENGTH = 128;
export const MAX_BATCH = 200;
export const MAX_LIST_CHARS = 30000;

const MAX_WINDOW = 24;
const WORD_BITS = 14;

export const EXAMPLE_PASSWORDS = [
  "password123",
  "qwerty12345",
  "Summer2024!",
  "correct horse battery staple",
  "k7#Qm2$vXp9!Lw4z",
];

export const EXAMPLE_LIST = [
  "123456",
  "letmein",
  "Summer2024!",
  "Dragon2020",
  "correct horse battery staple",
  "k7#Qm2$vXp9!Lw4z",
].join("\n");

const COMMON_LIST = [
  "123456 password 12345678 qwerty 123456789 12345 1234 111111 1234567 dragon 123123 baseball abc123 football monkey",
  "letmein shadow master 696969 mustang michael 654321 superman 1qaz2wsx 7777777 121212 000000 qazwsx 123qwe killer",
  "trustno1 jordan jennifer zxcvbnm asdfgh hunter buster soccer harley batman andrew tigger sunshine iloveyou 2000",
  "charlie robert thomas hockey ranger daniel starwars 112233 george computer michelle jessica pepper 1111 zxcvbn",
  "555555 11111111 131313 freedom 777777 pass maggie 159753 aaaaaa ginger princess joshua cheese amanda summer love",
  "ashley nicole chelsea biteme matthew access yankees 987654321 dallas austin thunder taylor matrix welcome admin",
  "login passw0rd password1 password123 qwerty123 qwerty12 qwertyuiop 1q2w3e4r 1q2w3e iloveyou1 abc12345 letmein1",
  "admin123 root toor test guest changeme default secret welcome1 welcome123 786786 pakistan pakistan123 allah123",
  "bismillah lahore karachi 1234567890 0987654321 asdfghjkl zaq12wsx",
].join(" ");

const BASE_WORDS = [
  "able about above account action after again against agent alone always amazing angel animal answer apple april",
  "arctic army around autumn baby back bacon badger bank banana basket battery beach bear beautiful because bedroom",
  "beer before best better bird black blue board book boss bottle bread bridge bright brother brown business butter",
  "cake call camera candy captain carbon card care carpet castle chair chance change cherry chicken child chocolate",
  "circle city clean clock cloud coffee cold color cookie cool copper correct cowboy crazy cream crystal dance dark",
  "daughter death diamond dinner doctor dollar door dream drink eagle earth east easy electric engine family farm",
  "father fire fish flower forest friend game garden gold good grass green guitar hammer happy heart heaven honey",
  "horse hotel house island jungle king kitchen knight lady lemon light lion little lucky magic mother mountain",
  "music night ocean orange paper peace pink pizza planet player pretty purple queen rabbit rain river rock rose",
  "school silver sister smile snow spider spring star staple storm street sugar tiger tomato tree turtle water",
  "white wind winter wolf wonder yellow zebra ahmed hassan hussain muhammad mohammad ayesha fatima islamabad allah",
].join(" ");

const KEY_ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm", "1234567890", "qazwsxedcrfvtgb", "1qaz2wsx3edc"];
const KEY_PATTERNS = KEY_ROWS.concat(
  KEY_ROWS.map(function (row) {
    return row.split("").reverse().join("");
  })
);

const LETTERS = /^[a-z]+$/;
const ALNUM = /^[a-z0-9]$/;
const WORDY = /^[A-Za-z \-]$/;
const YEAR = /^\d{4}$/;

const LEET: { [key: string]: string } = {
  "@": "a",
  "4": "a",
  "3": "e",
  "0": "o",
  "$": "s",
  "5": "s",
  "7": "t",
  "!": "i",
};

const WORD_SET = new Set<string>();
const COMMON_RANK = new Map<string, number>();

function buildLists(): void {
  const common = COMMON_LIST.split(" ");
  for (let i = 0; i < common.length; i += 1) {
    const w = common[i] ?? "";
    if (w.length === 0) {
      continue;
    }
    if (!COMMON_RANK.has(w)) {
      COMMON_RANK.set(w, i);
    }
    if (w.length >= 4 && LETTERS.test(w)) {
      WORD_SET.add(w);
    }
  }
  const base = BASE_WORDS.split(" ");
  for (let i = 0; i < base.length; i += 1) {
    const w = base[i] ?? "";
    if (w.length >= 4) {
      WORD_SET.add(w);
    }
  }
}

buildLists();

export interface Piece {
  kind: string;
  text: string;
  bits: number;
}

export interface Analysis {
  empty: boolean;
  length: number;
  pool: number;
  types: number;
  bits: number;
  score: number;
  pieces: Piece[];
  tooLong: boolean;
  looksLikeWords: boolean;
}

export interface Duration {
  unit: string;
  value: number;
}

export interface BreachResult {
  ok: boolean;
  count: number;
}

export interface BatchRow {
  line: number;
  length: number;
  bits: number;
  score: number;
}

export interface BatchResult {
  ran: boolean;
  rows: BatchRow[];
  counts: number[];
  tooLong: number;
  beyond: number;
}

export interface PwSettings {
  tab: string;
}

export const SCENARIOS = [
  { id: "throttled", rate: 100 / 3600 },
  { id: "online", rate: 1000 },
  { id: "slow", rate: 10000 },
  { id: "fast", rate: 10000000000 },
];

function codeOf(s: string): number {
  return s.charCodeAt(0);
}

function leetChar(c: string, oneAs: string): string {
  if (c === "1") {
    return oneAs;
  }
  const m = LEET[c];
  return m === undefined ? c : m;
}

function isRepeat(lc: string[], i: number, j: number): boolean {
  const first = lc[i] ?? "";
  for (let k = i + 1; k < j; k += 1) {
    if ((lc[k] ?? "") !== first) {
      return false;
    }
  }
  return true;
}

function isSequence(lc: string[], i: number, j: number): boolean {
  if (j - i < 3) {
    return false;
  }
  const step = codeOf(lc[i + 1] ?? "") - codeOf(lc[i] ?? "");
  if (step !== 1 && step !== -1) {
    return false;
  }
  for (let k = i; k < j; k += 1) {
    const c = lc[k] ?? "";
    if (!ALNUM.test(c)) {
      return false;
    }
    if (k > i && codeOf(c) - codeOf(lc[k - 1] ?? "") !== step) {
      return false;
    }
  }
  return true;
}

function isKeyboard(seg: string): boolean {
  for (let i = 0; i < KEY_PATTERNS.length; i += 1) {
    const row = KEY_PATTERNS[i] ?? "";
    if (row.indexOf(seg) >= 0) {
      return true;
    }
  }
  return false;
}

function isYear(seg: string): boolean {
  if (!YEAR.test(seg)) {
    return false;
  }
  const n = Number(seg);
  return n >= 1900 && n <= 2099;
}

function repeatedBlock(low: string): number {
  const len = low.length;
  for (let b = 2; b <= len / 2; b += 1) {
    if (len % b !== 0) {
      continue;
    }
    const block = low.slice(0, b);
    if (block.repeat(len / b) === low) {
      return b;
    }
  }
  return 0;
}

export function scoreOf(bits: number): number {
  if (bits < 28) {
    return 0;
  }
  if (bits < 40) {
    return 1;
  }
  if (bits < 60) {
    return 2;
  }
  if (bits < 80) {
    return 3;
  }
  return 4;
}

export function analyse(input: string): Analysis {
  const all = Array.from(input);
  const tooLong = all.length > MAX_LENGTH;
  const chars = tooLong ? all.slice(0, MAX_LENGTH) : all;
  const n = chars.length;
  if (n === 0) {
    return { empty: true, length: 0, pool: 0, types: 0, bits: 0, score: 0, pieces: [], tooLong: false, looksLikeWords: false };
  }
  const lc = chars.map(function (c) {
    return c.toLowerCase();
  });
  const leetA = lc.map(function (c) {
    return leetChar(c, "l");
  });
  const leetB = lc.map(function (c) {
    return leetChar(c, "i");
  });

  let hasLower = false;
  let hasUpper = false;
  let hasDigit = false;
  let hasSymbol = false;
  let hasOther = false;
  for (let k = 0; k < n; k += 1) {
    const code = (chars[k] ?? "").codePointAt(0) ?? 0;
    if (code >= 97 && code <= 122) {
      hasLower = true;
    } else if (code >= 65 && code <= 90) {
      hasUpper = true;
    } else if (code >= 48 && code <= 57) {
      hasDigit = true;
    } else if (code < 128) {
      hasSymbol = true;
    } else {
      hasOther = true;
    }
  }
  const pool = (hasLower ? 26 : 0) + (hasUpper ? 26 : 0) + (hasDigit ? 10 : 0) + (hasSymbol ? 33 : 0) + (hasOther ? 64 : 0);
  const poolBits = pool > 1 ? Math.log2(pool) : 1;
  const types = (hasLower ? 1 : 0) + (hasUpper ? 1 : 0) + (hasDigit ? 1 : 0) + ((hasSymbol ? true : hasOther) ? 1 : 0);

  let wordy = n >= 12 && !hasDigit && !hasOther;
  if (wordy) {
    for (let k = 0; k < n; k += 1) {
      if (!WORDY.test(chars[k] ?? "")) {
        wordy = false;
        break;
      }
    }
  }

  const best = [] as number[];
  const from = [] as number[];
  const kinds = [] as string[];
  const costs = [] as number[];
  for (let k = 0; k <= n; k += 1) {
    best.push(k === 0 ? 0 : Infinity);
    from.push(-1);
    kinds.push("");
    costs.push(0);
  }

  function relax(i: number, j: number, kind: string, cost: number) {
    const total = (best[i] ?? Infinity) + cost;
    if (total < (best[j] ?? Infinity)) {
      best[j] = total;
      from[j] = i;
      kinds[j] = kind;
      costs[j] = cost;
    }
  }

  const rank = COMMON_RANK.get(lc.join("")) ?? COMMON_RANK.get(leetA.join("")) ?? COMMON_RANK.get(leetB.join(""));
  if (rank !== undefined) {
    relax(0, n, "common", Math.max(1, Math.log2(rank + 2)));
  }

  for (let i = 0; i < n; i += 1) {
    if ((best[i] ?? Infinity) === Infinity) {
      continue;
    }
    relax(i, i + 1, "random", poolBits);
    const maxJ = Math.min(n, i + MAX_WINDOW);
    for (let j = i + 3; j <= maxJ; j += 1) {
      const len = j - i;
      const rawSeg = chars.slice(i, j).join("");
      const lowSeg = lc.slice(i, j).join("");
      if (isRepeat(lc, i, j)) {
        relax(i, j, "repeat", poolBits + Math.log2(len));
      }
      if (isSequence(lc, i, j)) {
        relax(i, j, "sequence", 6 + Math.log2(len));
      }
      if (len >= 4 && isKeyboard(lowSeg)) {
        relax(i, j, "keyboard", 7 + Math.log2(len));
      }
      if (len === 4 && isYear(rawSeg)) {
        relax(i, j, "year", 8);
      }
      if (len >= 4 && lowSeg.length === len) {
        const b = repeatedBlock(lowSeg);
        if (b > 0) {
          relax(i, j, "repeat", b * poolBits + Math.log2(len / b) + 1);
        }
      }
      if (len >= 4) {
        const keyA = leetA.slice(i, j).join("");
        const keyB = leetB.slice(i, j).join("");
        const hitA = WORD_SET.has(keyA);
        const hit = hitA ? true : WORD_SET.has(keyB);
        if (hit) {
          const matched = hitA ? keyA : keyB;
          const capsBits = rawSeg !== lowSeg ? 1 : 0;
          const leetBits = lowSeg !== matched ? 2 : 0;
          relax(i, j, "word", WORD_BITS + capsBits + leetBits);
        }
      }
    }
  }

  const rev = [] as Piece[];
  let end = n;
  while (end > 0) {
    const start = Math.max(0, from[end] ?? 0);
    if (start >= end) {
      break;
    }
    rev.push({ kind: kinds[end] ?? "random", text: chars.slice(start, end).join(""), bits: costs[end] ?? 0 });
    end = start;
  }
  const ordered = rev.reverse();
  const pieces = [] as Piece[];
  for (const p of ordered) {
    const last = pieces[pieces.length - 1];
    if (last !== undefined && last.kind === "random" && p.kind === "random") {
      last.text += p.text;
      last.bits += p.bits;
    } else {
      pieces.push({ kind: p.kind, text: p.text, bits: p.bits });
    }
  }

  const bits = best[n] ?? 0;
  return {
    empty: false,
    length: n,
    pool,
    types,
    bits,
    score: scoreOf(bits),
    pieces,
    tooLong,
    looksLikeWords: wordy,
  };
}

export function tipsFor(a: Analysis): string[] {
  const tips = [] as string[];
  if (a.empty) {
    return tips;
  }
  const kinds = a.pieces.map(function (p) {
    return p.kind;
  });
  const patternKinds = ["sequence", "keyboard", "repeat", "year"];
  if (kinds.includes("common")) {
    tips.push("changeCommon");
  }
  if (kinds.includes("word")) {
    tips.push("avoidWords");
  }
  const hasPattern = kinds.some(function (k) {
    return patternKinds.includes(k);
  });
  if (hasPattern) {
    tips.push("avoidPatterns");
  }
  if (a.length < 12) {
    tips.push("longer");
  }
  if (a.types < 3 && a.length < 16) {
    tips.push("mix");
  }
  if (a.score < 3) {
    tips.push("passphrase");
  }
  if (a.looksLikeWords) {
    tips.push("wordsNote");
  }
  tips.push("unique");
  return tips;
}

export function log2Seconds(bits: number, rate: number): number {
  return Math.max(bits - 1, 0) - Math.log2(rate);
}

export function durationOf(l2: number): Duration {
  if (l2 < 0) {
    return { unit: "instant", value: 0 };
  }
  if (l2 >= 61) {
    return { unit: "beyond", value: 0 };
  }
  const sec = Math.pow(2, l2);
  if (sec < 60) {
    return { unit: "seconds", value: Math.max(1, Math.round(sec)) };
  }
  if (sec < 3600) {
    return { unit: "minutes", value: Math.max(1, Math.round(sec / 60)) };
  }
  if (sec < 86400) {
    return { unit: "hours", value: Math.max(1, Math.round(sec / 3600)) };
  }
  if (sec < 2592000) {
    return { unit: "days", value: Math.max(1, Math.round(sec / 86400)) };
  }
  if (sec < 31557600) {
    return { unit: "months", value: Math.max(1, Math.round(sec / 2629800)) };
  }
  const years = sec / 31557600;
  if (years < 1000000) {
    return { unit: "years", value: Math.max(1, Math.round(years)) };
  }
  if (years < 1000000000) {
    return { unit: "millionYears", value: Math.max(1, Math.round(years / 1000000)) };
  }
  return { unit: "billionYears", value: Math.max(1, Math.round(years / 1000000000)) };
}

export function analyseList(text: string): BatchResult {
  const rows = [] as BatchRow[];
  const counts = [0, 0, 0, 0, 0];
  let tooLong = 0;
  let beyond = 0;
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const raw = lines[i] ?? "";
    if (raw.trim().length === 0) {
      continue;
    }
    if (rows.length >= MAX_BATCH) {
      beyond += 1;
      continue;
    }
    if (Array.from(raw).length > MAX_LENGTH) {
      tooLong += 1;
      continue;
    }
    const a = analyse(raw);
    rows.push({ line: i + 1, length: a.length, bits: a.bits, score: a.score });
    counts[a.score] = (counts[a.score] ?? 0) + 1;
  }
  return { ran: rows.length + tooLong + beyond > 0, rows, counts, tooLong, beyond };
}

async function sha1Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-1", data as BufferSource);
  const bytes = new Uint8Array(digest);
  let out = "";
  for (let i = 0; i < bytes.length; i += 1) {
    out += (bytes[i] ?? 0).toString(16).padStart(2, "0");
  }
  return out;
}

export async function checkBreaches(password: string): Promise<BreachResult> {
  let hex = "";
  try {
    hex = await sha1Hex(password);
  } catch {
    return { ok: false, count: 0 };
  }
  const prefix = hex.slice(0, 5);
  const suffix = hex.slice(5).toUpperCase();
  const controller = new AbortController();
  const timer = window.setTimeout(function () {
    controller.abort();
  }, 10000);
  try {
    const res = await fetch("https://api.pwnedpasswords.com/range/" + prefix, { signal: controller.signal });
    if (!res.ok) {
      return { ok: false, count: 0 };
    }
    const body = await res.text();
    const lines = body.split("\n");
    for (let i = 0; i < lines.length; i += 1) {
      const line = (lines[i] ?? "").trim();
      const colon = line.indexOf(":");
      if (colon < 0) {
        continue;
      }
      if (line.slice(0, colon).toUpperCase() === suffix) {
        const count = Number(line.slice(colon + 1));
        return { ok: true, count: Number.isFinite(count) ? count : 0 };
      }
    }
    return { ok: true, count: 0 };
  } catch {
    return { ok: false, count: 0 };
  } finally {
    window.clearTimeout(timer);
  }
}

export function loadSettings(): PwSettings {
  const base = { tab: "single" };
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (raw === null) {
      return base;
    }
    const parsed = JSON.parse(raw) as { [key: string]: unknown };
    const t = parsed.tab;
    return { tab: typeof t === "string" && TAB_IDS.includes(t) ? t : "single" };
  } catch {
    return base;
  }
}

export function saveSettings(settings: PwSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    return;
  }
}
