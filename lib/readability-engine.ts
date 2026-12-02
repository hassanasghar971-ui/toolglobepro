export const MAX_CHARS = 300000;
export const MAX_FILE_BYTES = 2097152;

const READ_WPM = 238;
const SPEAK_WPM = 150;
const MAX_HARD_WORDS = 60;
const MAX_PLAIN_WORDS = 40;
const VOWELS = "aeiouy";
const WORD_RE = /[A-Za-z0-9\u00C0-\u024F]+(?:['\u2019-][A-Za-z0-9\u00C0-\u024F]+)*/g;

export type SentenceInfo = {
  index: number;
  text: string;
  words: number;
  syllables: number;
  complex: number;
  level: string;
};

export type WordStat = {
  word: string;
  syllables: number;
  count: number;
  plain: string;
};

export type PhraseStat = {
  phrase: string;
  plain: string;
  count: number;
};

export type ScoreRow = {
  id: string;
  name: string;
  value: number;
  display: string;
  meaning: string;
};

export type LengthBucket = {
  label: string;
  count: number;
};

export type ReadabilityResult = {
  hasText: boolean;
  truncated: boolean;
  longLimit: number;
  characters: number;
  words: number;
  sentences: number;
  paragraphs: number;
  syllables: number;
  wordsPerSentence: number;
  syllablesPerWord: number;
  complexWords: number;
  complexPercent: number;
  longSentences: number;
  veryLongSentences: number;
  fre: number;
  freLabel: string;
  freNote: string;
  freTone: string;
  fk: number;
  fog: number;
  smog: number;
  cli: number;
  ari: number;
  avgGrade: number;
  audience: string;
  readingSeconds: number;
  speakingSeconds: number;
  adverbs: number;
  passiveSentences: number;
  scores: ScoreRow[];
  sentenceList: SentenceInfo[];
  hardWords: WordStat[];
  hardUnique: number;
  plainWords: WordStat[];
  wordyPhrases: PhraseStat[];
  lengthBuckets: LengthBucket[];
};

const PLAIN_PAIRS: string[] = [
  "utilize=use",
  "utilizes=uses",
  "utilized=used",
  "utilization=use",
  "commence=start",
  "commences=starts",
  "commenced=started",
  "commencement=start",
  "terminate=end",
  "approximately=about",
  "demonstrate=show",
  "demonstrates=shows",
  "demonstrated=showed",
  "facilitate=help",
  "implement=carry out",
  "implementation=rollout",
  "numerous=many",
  "purchase=buy",
  "assistance=help",
  "additional=more",
  "subsequently=later",
  "endeavor=try",
  "endeavour=try",
  "sufficient=enough",
  "obtain=get",
  "require=need",
  "requires=needs",
  "required=needed",
  "regarding=about",
  "initiate=start",
  "ascertain=find out",
  "comprehensive=full",
  "clarification=explanation",
  "terminology=terms",
  "modification=change",
  "consequently=so",
  "nevertheless=still",
  "individuals=people",
  "majority=most",
  "attempt=try",
  "indicate=show",
  "residence=home",
  "assist=help",
  "component=part",
  "optimal=best",
  "prioritize=focus on",
  "leverage=use",
  "methodology=method",
  "remainder=rest",
  "accomplish=do",
  "inquire=ask",
  "notify=tell",
  "previously=before",
  "possess=have",
  "necessitate=need",
  "elucidate=explain",
  "expedite=speed up",
  "aforementioned=this",
  "currently=now",
  "designated=chosen",
  "submission=sending",
  "documentation=documents",
  "familiarity=knowledge",
];

const WORDY_PAIRS: string[] = [
  "in order to=to",
  "due to the fact that=because",
  "at this point in time=now",
  "a large number of=many",
  "in the event that=if",
  "with regard to=about",
  "for the purpose of=for",
  "prior to=before",
  "subsequent to=after",
  "in spite of the fact that=although",
  "has the ability to=can",
  "is able to=can",
  "in close proximity to=near",
  "on a daily basis=daily",
  "at the present time=now",
  "it is important to note that=(cut it)",
  "each and every=each",
  "first and foremost=first",
  "in the near future=soon",
  "for the reason that=because",
  "with the exception of=except",
  "in the process of=while",
  "take into consideration=consider",
  "a number of=some",
  "make a decision=decide",
  "give consideration to=consider",
  "is in a position to=can",
  "a lack of=no",
];

const NOT_ADVERBS: string[] = [
  "only", "family", "early", "likely", "reply", "apply", "supply", "july", "italy", "daily",
  "friendly", "lovely", "lonely", "ugly", "holy", "silly", "belly", "jelly", "bully", "rally",
  "assembly", "anomaly", "monopoly", "unlikely", "elderly", "deadly", "costly", "lively",
];

const BE_FORMS: string[] = [
  "is", "are", "was", "were", "be", "been", "being", "am",
  "isn't", "aren't", "wasn't", "weren't",
];

const IRREGULAR_PARTICIPLES: string[] = [
  "done", "made", "given", "taken", "seen", "written", "known", "shown", "built", "found",
  "held", "kept", "left", "sent", "told", "thought", "brought", "bought", "caught", "taught",
  "begun", "chosen", "driven", "eaten", "fallen", "forgotten", "hidden", "spoken", "stolen",
  "worn", "won", "run", "put", "set", "read", "paid", "sold", "lost", "met", "led",
];

const TITLE_ABBR: string[] = [
  "mr", "mrs", "ms", "dr", "prof", "sr", "jr", "st", "vs", "fig", "mt", "approx", "dept", "e.g", "i.e",
];

const PLAIN_MAP = new Map<string, string>();
for (const pair of PLAIN_PAIRS) {
  const parts = pair.split("=");
  PLAIN_MAP.set(parts[0] ?? "", parts[1] ?? "");
}

const SUFFIXES: string[] = ["s", "es", "d", "ed"];

function plainFor(lower: string): string {
  const direct = PLAIN_MAP.get(lower);
  if (direct !== undefined) return direct;
  for (const suf of SUFFIXES) {
    if (lower.endsWith(suf) && lower.length > suf.length + 3) {
      const base = PLAIN_MAP.get(lower.slice(0, lower.length - suf.length));
      if (base !== undefined) return base;
    }
  }
  return "";
}

function isVowel(c: string): boolean {
  return c.length === 1 && VOWELS.includes(c);
}

function syllablesOfPart(part: string): number {
  const w = part
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
  if (w.length === 0) return 0;
  if (w.length <= 3) return 1;
  let s = w;
  if (s.endsWith("ed")) {
    const c = s.charAt(s.length - 3);
    if (c !== "t" && c !== "d" && !isVowel(c)) s = s.slice(0, -2);
  } else if (s.endsWith("es")) {
    const c = s.charAt(s.length - 3);
    if (c === "l") {
      if (isVowel(s.charAt(s.length - 4))) s = s.slice(0, -2);
    } else if (!"sxzchg".includes(c) && !isVowel(c)) {
      s = s.slice(0, -2);
    }
  } else if (s.endsWith("e")) {
    const c = s.charAt(s.length - 2);
    if (c === "l") {
      if (isVowel(s.charAt(s.length - 3))) s = s.slice(0, -1);
    } else if (!isVowel(c)) {
      s = s.slice(0, -1);
    }
  }
  let count = 0;
  let prev = false;
  for (let i = 0; i < s.length; i++) {
    const v = isVowel(s.charAt(i));
    if (v && !prev) count++;
    prev = v;
  }
  if (s.endsWith("ism")) count++;
  return count > 0 ? count : 1;
}

export function countSyllables(token: string): number {
  const parts = token.split(/[-\u2013\u2014]/);
  let total = 0;
  for (const part of parts) {
    total += syllablesOfPart(part);
  }
  return total > 0 ? total : 1;
}

function isBoundary(block: string, i: number, j: number): boolean {
  if (block.charAt(i) !== ".") return true;
  let a = i;
  while (a > 0 && !/\s/.test(block.charAt(a - 1))) a--;
  const token = block.slice(a, i).replace(/^[("'\u201c\[]+/, "");
  const lower = token.toLowerCase();
  if (TITLE_ABBR.includes(lower)) return false;
  if (token.length === 1 && /[A-Z]/.test(token)) return false;
  let k = j;
  while (k < block.length && /\s/.test(block.charAt(k))) k++;
  if (k < block.length && /[a-z]/.test(block.charAt(k))) return false;
  return true;
}

function splitBlock(block: string, out: string[]): void {
  const n = block.length;
  let start = 0;
  let i = 0;
  while (i < n) {
    const ch = block.charAt(i);
    if (ch === "." || ch === "!" || ch === "?" || ch === "\u2026") {
      let j = i + 1;
      while (j < n && ".!?\u2026".includes(block.charAt(j))) j++;
      while (j < n && "\"')]}\u201d\u2019".includes(block.charAt(j))) j++;
      const atEnd = j >= n;
      const nextIsSpace = !atEnd && /\s/.test(block.charAt(j));
      if (atEnd || nextIsSpace) {
        if (isBoundary(block, i, j)) {
          const piece = block.slice(start, j).trim();
          if (piece.length > 0) out.push(piece);
          start = j;
        }
      }
      i = j;
    } else {
      i++;
    }
  }
  const rest = block.slice(start).trim();
  if (rest.length > 0) out.push(rest);
}

export function splitSentences(text: string, lineMode: boolean): string[] {
  const out: string[] = [];
  const paragraphs = text.replace(/\r\n?/g, "\n").split(/\n\s*\n/);
  for (const para of paragraphs) {
    if (lineMode) {
      const lines = para.split("\n");
      for (const line of lines) {
        splitBlock(line, out);
      }
    } else {
      splitBlock(para.replace(/\s*\n\s*/g, " "), out);
    }
  }
  return out;
}

function countParagraphs(text: string): number {
  const parts = text.replace(/\r\n?/g, "\n").split(/\n\s*\n/);
  let n = 0;
  for (const p of parts) {
    if (p.trim().length > 0) n++;
  }
  return n;
}

function fmt(n: number): string {
  return n.toLocaleString("en-US");
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}

function freBand(score: number) {
  if (score >= 90) return { label: "Very easy", note: "Easy for most 11-year-olds.", tone: "good" };
  if (score >= 80) return { label: "Easy", note: "Conversational English.", tone: "good" };
  if (score >= 70) return { label: "Fairly easy", note: "Easy for most adults.", tone: "good" };
  if (score >= 60) return { label: "Plain English", note: "Clear to most 13 to 15 year olds.", tone: "good" };
  if (score >= 50) return { label: "Fairly difficult", note: "Best for high school readers and above.", tone: "ok" };
  if (score >= 30) return { label: "Difficult", note: "College level reading.", tone: "bad" };
  return { label: "Very difficult", note: "Best understood by college graduates.", tone: "bad" };
}

function gradeMeaning(g: number): string {
  if (g < 6) return "Elementary school level";
  if (g < 9) return "Middle school level";
  if (g < 13) return "High school level";
  if (g < 17) return "College level";
  return "Graduate level";
}

function isParticiple(w: string): boolean {
  if (IRREGULAR_PARTICIPLES.includes(w)) return true;
  return w.length > 4 && w.endsWith("ed");
}

export function formatDuration(seconds: number): string {
  const total = Math.round(seconds);
  if (total < 60) return Math.max(1, total) + " sec";
  const totalMin = Math.floor(total / 60);
  const sec = total % 60;
  if (totalMin < 60) return totalMin + " min " + sec + " sec";
  const h = Math.floor(totalMin / 60);
  return h + " h " + (totalMin - h * 60) + " min";
}

function emptyResult(truncated: boolean, characters: number, longLimit: number): ReadabilityResult {
  return {
    hasText: false,
    truncated,
    longLimit,
    characters,
    words: 0,
    sentences: 0,
    paragraphs: 0,
    syllables: 0,
    wordsPerSentence: 0,
    syllablesPerWord: 0,
    complexWords: 0,
    complexPercent: 0,
    longSentences: 0,
    veryLongSentences: 0,
    fre: 0,
    freLabel: "",
    freNote: "",
    freTone: "ok",
    fk: 0,
    fog: 0,
    smog: 0,
    cli: 0,
    ari: 0,
    avgGrade: 0,
    audience: "",
    readingSeconds: 0,
    speakingSeconds: 0,
    adverbs: 0,
    passiveSentences: 0,
    scores: [],
    sentenceList: [],
    hardWords: [],
    hardUnique: 0,
    plainWords: [],
    wordyPhrases: [],
    lengthBuckets: [],
  };
}

export function analyzeReadability(input: string, lineMode: boolean, longLimit: number): ReadabilityResult {
  const truncated = input.length > MAX_CHARS;
  const text = truncated ? input.slice(0, MAX_CHARS) : input;
  const pieces = splitSentences(text, lineMode);
  const sentenceList: SentenceInfo[] = [];
  const hardMap = new Map<string, WordStat>();
  const plainMap = new Map<string, WordStat>();
  const buckets: number[] = [0, 0, 0, 0];
  let words = 0;
  let syllables = 0;
  let letters = 0;
  let complex = 0;
  let adverbs = 0;
  let passiveSentences = 0;
  let longSentences = 0;
  let veryLong = 0;

  for (const piece of pieces) {
    const tokens = piece.match(WORD_RE);
    if (tokens === null) continue;
    let sSyl = 0;
    let sComplex = 0;
    const lowers: string[] = [];
    for (let idx = 0; idx < tokens.length; idx++) {
      const tok = tokens[idx] ?? "";
      const sy = countSyllables(tok);
      sSyl += sy;
      letters += tok.replace(/[^A-Za-z0-9\u00C0-\u024F]/g, "").length;
      const lower = tok.toLowerCase().replace(/\u2019/g, "'");
      lowers.push(lower);
      const hyphenated = tok.includes("-") || tok.includes("\u2013");
      const properNoun = idx > 0 && /^[A-Z]/.test(tok);
      const pl = plainFor(lower);
      if (sy >= 3 && !hyphenated && !properNoun) {
        sComplex++;
        const prev = hardMap.get(lower);
        if (prev !== undefined) {
          prev.count += 1;
        } else {
          hardMap.set(lower, { word: lower, syllables: sy, count: 1, plain: pl });
        }
      }
      if (pl.length > 0) {
        const prevPlain = plainMap.get(lower);
        if (prevPlain !== undefined) {
          prevPlain.count += 1;
        } else {
          plainMap.set(lower, { word: lower, syllables: sy, count: 1, plain: pl });
        }
      }
      if (lower.length > 3 && lower.endsWith("ly") && !NOT_ADVERBS.includes(lower)) adverbs++;
    }
    for (let q = 0; q < lowers.length - 1; q++) {
      if (BE_FORMS.includes(lowers[q] ?? "")) {
        let nxt = lowers[q + 1] ?? "";
        if (nxt.length > 3 && nxt.endsWith("ly")) nxt = lowers[q + 2] ?? "";
        if (isParticiple(nxt)) {
          passiveSentences++;
          break;
        }
      }
    }
    const n = tokens.length;
    let level = "ok";
    if (n > longLimit + 10) {
      level = "very-long";
      veryLong++;
      longSentences++;
    } else if (n > longLimit) {
      level = "long";
      longSentences++;
    }
    const bucketIndex = n <= 10 ? 0 : n <= 20 ? 1 : n <= 30 ? 2 : 3;
    buckets[bucketIndex] = (buckets[bucketIndex] ?? 0) + 1;
    words += n;
    syllables += sSyl;
    complex += sComplex;
    sentenceList.push({
      index: sentenceList.length + 1,
      text: piece,
      words: n,
      syllables: sSyl,
      complex: sComplex,
      level,
    });
  }

  const sentences = sentenceList.length;
  if (words === 0) return emptyResult(truncated, text.length, longLimit);

  const wps = words / sentences;
  const spw = syllables / words;
  const lpw = letters / words;
  const complexPct = (complex / words) * 100;
  const freRaw = 206.835 - 1.015 * wps - 84.6 * spw;
  const fre = clamp(freRaw, 0, 100);
  const fk = Math.max(0, 0.39 * wps + 11.8 * spw - 15.59);
  const fog = Math.max(0, 0.4 * (wps + complexPct));
  const smog = Math.max(0, 1.043 * Math.sqrt(complex * (30 / sentences)) + 3.1291);
  const cli = Math.max(0, 0.0588 * (lpw * 100) - 0.296 * ((sentences / words) * 100) - 15.8);
  const ari = Math.max(0, 4.71 * lpw + 0.5 * wps - 21.43);
  const avg = (fk + fog + smog + cli + ari) / 5;
  const band = freBand(fre);
  const smogNote = sentences < 30 ? " (fewer than 30 sentences, so approximate)" : "";

  const scores: ScoreRow[] = [
    { id: "fre", name: "Flesch Reading Ease", value: fre, display: fre.toFixed(1) + " / 100", meaning: band.label + ". " + band.note },
    { id: "fk", name: "Flesch-Kincaid Grade", value: fk, display: "Grade " + fk.toFixed(1), meaning: gradeMeaning(fk) },
    { id: "fog", name: "Gunning Fog Index", value: fog, display: "Grade " + fog.toFixed(1), meaning: gradeMeaning(fog) },
    { id: "smog", name: "SMOG Index", value: smog, display: "Grade " + smog.toFixed(1), meaning: gradeMeaning(smog) + smogNote },
    { id: "cli", name: "Coleman-Liau Index", value: cli, display: "Grade " + cli.toFixed(1), meaning: gradeMeaning(cli) },
    { id: "ari", name: "Automated Readability Index", value: ari, display: "Grade " + ari.toFixed(1), meaning: gradeMeaning(ari) },
    { id: "avg", name: "Average grade (5 formulas)", value: avg, display: "Grade " + avg.toFixed(1), meaning: gradeMeaning(avg) },
  ];

  const hardAll = Array.from(hardMap.values()).sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    if (b.syllables !== a.syllables) return b.syllables - a.syllables;
    return a.word.localeCompare(b.word);
  });
  const plainAll = Array.from(plainMap.values()).sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    return a.word.localeCompare(b.word);
  });

  const norm = " " + text.toLowerCase().replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ") + " ";
  const wordyPhrases: PhraseStat[] = [];
  for (const pair of WORDY_PAIRS) {
    const parts = pair.split("=");
    const phrase = parts[0] ?? "";
    const count = norm.split(" " + phrase + " ").length - 1;
    if (count > 0) wordyPhrases.push({ phrase, plain: parts[1] ?? "", count });
  }
  wordyPhrases.sort((a, b) => b.count - a.count);

  const lengthBuckets: LengthBucket[] = [
    { label: "Short (1 to 10 words)", count: buckets[0] ?? 0 },
    { label: "Medium (11 to 20)", count: buckets[1] ?? 0 },
    { label: "Long (21 to 30)", count: buckets[2] ?? 0 },
    { label: "Very long (31+)", count: buckets[3] ?? 0 },
  ];

  return {
    hasText: true,
    truncated,
    longLimit,
    characters: text.length,
    words,
    sentences,
    paragraphs: countParagraphs(text),
    syllables,
    wordsPerSentence: wps,
    syllablesPerWord: spw,
    complexWords: complex,
    complexPercent: complexPct,
    longSentences,
    veryLongSentences: veryLong,
    fre,
    freLabel: band.label,
    freNote: band.note,
    freTone: band.tone,
    fk,
    fog,
    smog,
    cli,
    ari,
    avgGrade: avg,
    audience: "Readers aged about " + (Math.round(avg) + 5) + " and up",
    readingSeconds: (words / READ_WPM) * 60,
    speakingSeconds: (words / SPEAK_WPM) * 60,
    adverbs,
    passiveSentences,
    scores,
    sentenceList,
    hardWords: hardAll.slice(0, MAX_HARD_WORDS),
    hardUnique: hardAll.length,
    plainWords: plainAll.slice(0, MAX_PLAIN_WORDS),
    wordyPhrases,
    lengthBuckets,
  };
}

export function isTargetMet(r: ReadabilityResult, target: number): boolean {
  return r.hasText && r.avgGrade <= target + 0.5;
}

export function buildSummary(r: ReadabilityResult, target: number): string {
  if (!r.hasText) return "No text analysed yet.";
  return (
    "Average grade " + r.avgGrade.toFixed(1) +
    ", Flesch Reading Ease " + r.fre.toFixed(1) + " (" + r.freLabel + "). " +
    fmt(r.words) + " words, " + fmt(r.sentences) + " sentences. Target grade " + target + ": " +
    (isTargetMet(r, target) ? "met" : "not met") + "."
  );
}

export function buildTips(r: ReadabilityResult, target: number): string[] {
  const tips: string[] = [];
  if (!r.hasText) return tips;
  if (r.words < 100) {
    tips.push("This text has fewer than 100 words, so the scores are only a rough guide. The formulas work best on 100 words or more.");
  }
  if (r.avgGrade > target + 0.5) {
    tips.push("Your average grade is " + r.avgGrade.toFixed(1) + " and your target is " + target + ". Shorter sentences and shorter words are the quickest way to close that gap.");
  }
  if (r.longSentences > 0) {
    tips.push(r.longSentences + (r.longSentences === 1 ? " sentence is" : " sentences are") + " longer than " + r.longLimit + " words. Look for an \"and\", \"but\" or \"which\" where you can split it in two.");
  }
  if (r.complexPercent > 10) {
    tips.push(r.complexPercent.toFixed(0) + "% of your words have three or more syllables. Swap a few for shorter words (see the plainer word ideas).");
  }
  const passiveShare = r.sentences > 0 ? r.passiveSentences / r.sentences : 0;
  if (passiveShare > 0.2) {
    tips.push("About " + Math.round(passiveShare * 100) + "% of your sentences may use passive voice. Try naming who does the action, for example \"We fixed the bug\" instead of \"The bug was fixed\".");
  }
  if (r.words > 0 && r.adverbs / r.words > 0.04) {
    tips.push("You use many -ly adverbs (" + r.adverbs + "). A stronger verb often works better than a verb plus an adverb.");
  }
  let wordyTotal = 0;
  for (const p of r.wordyPhrases) {
    wordyTotal += p.count;
  }
  if (wordyTotal > 0) {
    tips.push("Found " + wordyTotal + " wordy phrase" + (wordyTotal === 1 ? "" : "s") + ". The Words and tips tab shows shorter replacements.");
  }
  if (tips.length === 0) {
    tips.push("No major problems found. Your text is at or below your target level.");
  }
  return tips;
}

function csvCell(v: string): string {
  let s = v;
  const first = s.charAt(0);
  if (["=", "+", "@", "\t", "\r"].includes(first)) {
    s = "'" + s;
  } else if (first === "-" && s.length > 1 && !/[0-9]/.test(s.charAt(1))) {
    s = "'" + s;
  }
  if (/[",\n\r]/.test(s)) {
    s = "\"" + s.replace(/"/g, "\"\"") + "\"";
  }
  return s;
}

function csvRow(cells: string[]): string {
  return cells.map(csvCell).join(",");
}

export function scoresCsv(r: ReadabilityResult, target: number): string {
  const rows: string[] = [csvRow(["Metric", "Score", "Meaning"])];
  for (const s of r.scores) {
    rows.push(csvRow([s.name, s.display, s.meaning]));
  }
  rows.push(csvRow(["Words", String(r.words), ""]));
  rows.push(csvRow(["Sentences", String(r.sentences), ""]));
  rows.push(csvRow(["Paragraphs", String(r.paragraphs), ""]));
  rows.push(csvRow(["Words per sentence", r.wordsPerSentence.toFixed(1), ""]));
  rows.push(csvRow(["Syllables per word", r.syllablesPerWord.toFixed(2), ""]));
  rows.push(csvRow(["Words with 3+ syllables", r.complexPercent.toFixed(1) + "%", ""]));
  rows.push(csvRow(["Long sentences (over " + r.longLimit + " words)", String(r.longSentences), ""]));
  rows.push(csvRow(["Target grade", String(target), isTargetMet(r, target) ? "met" : "not met"]));
  return rows.join("\r\n");
}

export function sentencesCsv(r: ReadabilityResult): string {
  const rows: string[] = [csvRow(["Number", "Words", "Syllables", "Hard words", "Level", "Sentence"])];
  for (const s of r.sentenceList) {
    rows.push(csvRow([String(s.index), String(s.words), String(s.syllables), String(s.complex), s.level, s.text]));
  }
  return rows.join("\r\n");
}

export function wordsCsv(r: ReadabilityResult): string {
  const rows: string[] = [csvRow(["Word", "Syllables", "Times used", "Plainer option"])];
  for (const w of r.hardWords) {
    rows.push(csvRow([w.word, String(w.syllables), String(w.count), w.plain]));
  }
  return rows.join("\r\n");
}

export function buildReport(r: ReadabilityResult, target: number): string {
  const lines: string[] = [];
  lines.push("Readability report");
  lines.push("Created " + new Date().toISOString().slice(0, 10) + " with the ToolGlobe Pro Readability Score Checker");
  lines.push("");
  if (!r.hasText) {
    lines.push("No text analysed.");
    return lines.join("\n");
  }
  lines.push("SUMMARY");
  lines.push(buildSummary(r, target));
  lines.push(r.audience);
  lines.push("");
  lines.push("SCORES");
  for (const s of r.scores) {
    lines.push("- " + s.name + ": " + s.display + " (" + s.meaning + ")");
  }
  lines.push("");
  lines.push("STATISTICS");
  lines.push("- Words: " + fmt(r.words));
  lines.push("- Sentences: " + fmt(r.sentences));
  lines.push("- Paragraphs: " + fmt(r.paragraphs));
  lines.push("- Words per sentence: " + r.wordsPerSentence.toFixed(1));
  lines.push("- Syllables per word: " + r.syllablesPerWord.toFixed(2));
  lines.push("- Words with 3 or more syllables: " + r.complexPercent.toFixed(1) + "%");
  lines.push("- Sentences over " + r.longLimit + " words: " + r.longSentences);
  lines.push("- Reading time: " + formatDuration(r.readingSeconds));
  lines.push("- Speaking time: " + formatDuration(r.speakingSeconds));
  lines.push("- Adverbs ending in -ly: " + r.adverbs);
  lines.push("- Sentences with possible passive voice: " + r.passiveSentences);
  lines.push("");
  lines.push("WHAT TO FIX FIRST");
  const tips = buildTips(r, target);
  for (const t of tips) {
    lines.push("- " + t);
  }
  const longest = r.sentenceList.slice().sort((a, b) => b.words - a.words).slice(0, 5);
  if (longest.length > 0) {
    lines.push("");
    lines.push("LONGEST SENTENCES");
    for (let i = 0; i < longest.length; i++) {
      const s = longest[i];
      if (s !== undefined) lines.push((i + 1) + ". (" + s.words + " words) " + s.text);
    }
  }
  if (r.hardWords.length > 0) {
    lines.push("");
    lines.push("HARD WORDS (top 15)");
    for (const w of r.hardWords.slice(0, 15)) {
      lines.push("- " + w.word + " x" + w.count + (w.plain.length > 0 ? " (try: " + w.plain + ")" : ""));
    }
  }
  if (r.wordyPhrases.length > 0) {
    lines.push("");
    lines.push("WORDY PHRASES");
    for (const p of r.wordyPhrases) {
      lines.push("- " + p.phrase + " x" + p.count + " (try: " + p.plain + ")");
    }
  }
  lines.push("");
  lines.push("Note: scores are estimates for English text. Syllables are counted with a rule-based method.");
  return lines.join("\n");
}

export function buildJson(r: ReadabilityResult, target: number): string {
  const data = {
    tool: "ToolGlobe Pro Readability Score Checker",
    createdAt: new Date().toISOString(),
    targetGrade: target,
    targetMet: isTargetMet(r, target),
    stats: {
      words: r.words,
      sentences: r.sentences,
      paragraphs: r.paragraphs,
      syllables: r.syllables,
      wordsPerSentence: Math.round(r.wordsPerSentence * 10) / 10,
      syllablesPerWord: Math.round(r.syllablesPerWord * 100) / 100,
      hardWordPercent: Math.round(r.complexPercent * 10) / 10,
      longSentenceLimit: r.longLimit,
      longSentences: r.longSentences,
      adverbs: r.adverbs,
      passiveSentences: r.passiveSentences,
    },
    scores: r.scores.map((s) => ({
      name: s.name,
      value: Math.round(s.value * 10) / 10,
      meaning: s.meaning,
    })),
    hardWords: r.hardWords,
    plainerWordIdeas: r.plainWords,
    wordyPhrases: r.wordyPhrases,
    sentences: r.sentenceList,
  };
  return JSON.stringify(data, null, 2);
}
