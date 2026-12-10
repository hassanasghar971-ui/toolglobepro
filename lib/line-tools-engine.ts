export const MAX_TEXT_CHARS = 5000000;
export const MAX_LINES = 500000;
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const TIMEOUT_MS = 15000;
export const PREVIEW_CHARS = 50000;
export const HISTORY_MAX = 8;
export const SETTINGS_KEY = "tgp-line-tools-settings";

export interface Choice {
  key: string;
  label: string;
}

export interface LineOptions {
  inSep: string;
  inCustom: string;
  outSep: string;
  outCustom: string;
  trim: boolean;
  collapse: boolean;
  dropEmpty: boolean;
  filterMode: string;
  filterType: string;
  filterText: string;
  filterCase: boolean;
  dedupe: string;
  dedupeIgnoreCase: boolean;
  sort: string;
  limit: string;
  prefix: string;
  suffix: string;
  numbering: boolean;
  numberStart: string;
}

export interface LineRequest {
  id: number;
  text: string;
  options: LineOptions;
}

export interface LineResult {
  id: number;
  ok: boolean;
  error: string;
  output: string;
  removedText: string;
  inLines: number;
  outLines: number;
  emptyRemoved: number;
  filteredOut: number;
  dupRemoved: number;
  limitedOut: number;
  inChars: number;
  outChars: number;
  ms: number;
}

export interface Recipe {
  key: string;
  label: string;
  patch: Partial<LineOptions>;
}

interface Item {
  t: string;
  n: number;
}

interface Matcher {
  error: string;
  test: (s: string) => boolean;
}

export const IN_SEPS: Choice[] = [
  { key: "line", label: "Line breaks" },
  { key: "comma", label: "Commas" },
  { key: "semicolon", label: "Semicolons" },
  { key: "tab", label: "Tabs" },
  { key: "space", label: "Spaces (any gap)" },
  { key: "custom", label: "Custom" },
];

export const OUT_SEPS: Choice[] = [
  { key: "line", label: "Line breaks" },
  { key: "comma", label: "Commas" },
  { key: "commaspace", label: "Comma and space" },
  { key: "semicolon", label: "Semicolons" },
  { key: "tab", label: "Tabs" },
  { key: "space", label: "Spaces" },
  { key: "custom", label: "Custom" },
];

export const FILTER_MODES: Choice[] = [
  { key: "off", label: "No filter" },
  { key: "keep", label: "Keep matching lines" },
  { key: "remove", label: "Remove matching lines" },
];

export const FILTER_TYPES: Choice[] = [
  { key: "contains", label: "Contains" },
  { key: "starts", label: "Starts with" },
  { key: "ends", label: "Ends with" },
  { key: "equals", label: "Is exactly" },
  { key: "regex", label: "Regex" },
];

export const DEDUPE_MODES: Choice[] = [
  { key: "off", label: "Keep all lines" },
  { key: "first", label: "Remove duplicates" },
  { key: "unique", label: "Only lines that appear once" },
  { key: "dupes", label: "Only repeated lines" },
  { key: "count", label: "Count each line" },
];

export const SORTS: Choice[] = [
  { key: "off", label: "Keep order" },
  { key: "az", label: "A to Z" },
  { key: "za", label: "Z to A" },
  { key: "natural", label: "Natural 1, 2, 10" },
  { key: "naturaldesc", label: "Natural 10, 2, 1" },
  { key: "short", label: "Shortest first" },
  { key: "long", label: "Longest first" },
  { key: "reverse", label: "Reverse order" },
  { key: "shuffle", label: "Shuffle" },
];

export const DEFAULT_OPTIONS: LineOptions = {
  inSep: "line",
  inCustom: "",
  outSep: "line",
  outCustom: "",
  trim: true,
  collapse: false,
  dropEmpty: true,
  filterMode: "off",
  filterType: "contains",
  filterText: "",
  filterCase: false,
  dedupe: "first",
  dedupeIgnoreCase: false,
  sort: "off",
  limit: "",
  prefix: "",
  suffix: "",
  numbering: false,
  numberStart: "1",
};

export const EXAMPLE_TEXT =
  "apple\nBanana\napple\n  cherry  \n\nbanana\ncherry\ndate\nApple\nfig\ndate\n";

export const RECIPES: Recipe[] = [
  { key: "dedupe", label: "Remove duplicate lines", patch: { dedupe: "first" } },
  { key: "sortdedupe", label: "Sort and remove duplicates", patch: { dedupe: "first", sort: "az" } },
  { key: "az", label: "Sort A to Z", patch: { dedupe: "off", sort: "az" } },
  { key: "natural", label: "Natural sort (file2 before file10)", patch: { dedupe: "off", sort: "natural" } },
  { key: "dupes", label: "Only repeated lines", patch: { dedupe: "dupes" } },
  { key: "unique", label: "Only lines that appear once", patch: { dedupe: "unique" } },
  { key: "count", label: "Count each line", patch: { dedupe: "count" } },
  { key: "top10", label: "Top 10 most repeated", patch: { dedupe: "count", limit: "10" } },
  { key: "comma2lines", label: "Comma list to lines", patch: { inSep: "comma", outSep: "line", dedupe: "off" } },
  { key: "lines2comma", label: "Lines to comma list", patch: { outSep: "commaspace", dedupe: "off" } },
  { key: "quote", label: "Quote each line for code", patch: { prefix: "'", suffix: "'", outSep: "comma", dedupe: "off" } },
  { key: "number", label: "Number the lines", patch: { dedupe: "off", numbering: true } },
  { key: "shuffle", label: "Shuffle randomly", patch: { dedupe: "off", sort: "shuffle" } },
  { key: "reverse", label: "Reverse the order", patch: { dedupe: "off", sort: "reverse" } },
];

export function formatNumber(n: number): string {
  return n.toLocaleString("en-US");
}

export function emptyResult(id: number): LineResult {
  return {
    id: id,
    ok: false,
    error: "",
    output: "",
    removedText: "",
    inLines: 0,
    outLines: 0,
    emptyRemoved: 0,
    filteredOut: 0,
    dupRemoved: 0,
    limitedOut: 0,
    inChars: 0,
    outChars: 0,
    ms: 0,
  };
}

export function quickLineCount(text: string): number {
  if (text === "") return 0;
  let n = 1;
  for (let i = 0; i < text.length; i += 1) {
    if (text.charCodeAt(i) === 10) n += 1;
  }
  return text.endsWith("\n") ? n - 1 : n;
}

function readText(v: unknown, fallback: string): string {
  return typeof v === "string" ? v : fallback;
}

function readBool(v: unknown, fallback: boolean): boolean {
  return typeof v === "boolean" ? v : fallback;
}

function readChoice(v: unknown, choices: Choice[], fallback: string): string {
  if (typeof v !== "string") return fallback;
  return choices.some((c) => c.key === v) ? v : fallback;
}

export function mergeOptions(raw: unknown): LineOptions {
  const d = DEFAULT_OPTIONS;
  if (typeof raw !== "object") return { ...d };
  if (raw === null) return { ...d };
  const r = raw as { [key: string]: unknown };
  return {
    inSep: readChoice(r["inSep"], IN_SEPS, d.inSep),
    inCustom: readText(r["inCustom"], d.inCustom),
    outSep: readChoice(r["outSep"], OUT_SEPS, d.outSep),
    outCustom: readText(r["outCustom"], d.outCustom),
    trim: readBool(r["trim"], d.trim),
    collapse: readBool(r["collapse"], d.collapse),
    dropEmpty: readBool(r["dropEmpty"], d.dropEmpty),
    filterMode: readChoice(r["filterMode"], FILTER_MODES, d.filterMode),
    filterType: readChoice(r["filterType"], FILTER_TYPES, d.filterType),
    filterText: readText(r["filterText"], d.filterText),
    filterCase: readBool(r["filterCase"], d.filterCase),
    dedupe: readChoice(r["dedupe"], DEDUPE_MODES, d.dedupe),
    dedupeIgnoreCase: readBool(r["dedupeIgnoreCase"], d.dedupeIgnoreCase),
    sort: readChoice(r["sort"], SORTS, d.sort),
    limit: readText(r["limit"], d.limit),
    prefix: readText(r["prefix"], d.prefix),
    suffix: readText(r["suffix"], d.suffix),
    numbering: readBool(r["numbering"], d.numbering),
    numberStart: readText(r["numberStart"], d.numberStart),
  };
}

function unescapeSep(s: string): string {
  return s.split("\\n").join("\n").split("\\t").join("\t").split("\\r").join("\r");
}

function normalise(text: string): string {
  return text.split("\r\n").join("\n").split("\r").join("\n");
}

function splitLines(t: string): string[] {
  const parts = t.split("\n");
  if (parts.length > 1 && parts[parts.length - 1] === "") parts.pop();
  return parts;
}

function splitInput(text: string, o: LineOptions): string[] {
  if (text === "") return [];
  const t = normalise(text);
  switch (o.inSep) {
    case "comma":
      return t.split(",");
    case "semicolon":
      return t.split(";");
    case "tab":
      return t.split("\t");
    case "space":
      return t.split(/\s+/);
    case "custom": {
      const d = unescapeSep(o.inCustom);
      return d === "" ? splitLines(t) : t.split(d);
    }
    default:
      return splitLines(t);
  }
}

function joiner(o: LineOptions): string {
  switch (o.outSep) {
    case "comma":
      return ",";
    case "commaspace":
      return ", ";
    case "semicolon":
      return ";";
    case "tab":
      return "\t";
    case "space":
      return " ";
    case "custom": {
      const d = unescapeSep(o.outCustom);
      return d === "" ? "\n" : d;
    }
    default:
      return "\n";
  }
}

function toInt(v: string, fallback: number): number {
  const n = parseInt(v.trim(), 10);
  return Number.isFinite(n) ? n : fallback;
}

function alwaysFalse(): boolean {
  return false;
}

function makeMatcher(o: LineOptions): Matcher {
  const raw = o.filterText;
  if (o.filterType === "regex") {
    try {
      const re = new RegExp(raw, o.filterCase ? "" : "i");
      return { error: "", test: (s: string) => re.test(s) };
    } catch (err) {
      const message = err instanceof Error ? err.message : "unknown error";
      return { error: "The regex filter is not valid: " + message, test: alwaysFalse };
    }
  }
  const needle = o.filterCase ? raw : raw.toLowerCase();
  const fold = (s: string) => (o.filterCase ? s : s.toLowerCase());
  switch (o.filterType) {
    case "starts":
      return { error: "", test: (s: string) => fold(s).startsWith(needle) };
    case "ends":
      return { error: "", test: (s: string) => fold(s).endsWith(needle) };
    case "equals":
      return { error: "", test: (s: string) => fold(s) === needle };
    default:
      return { error: "", test: (s: string) => fold(s).includes(needle) };
  }
}

function shuffleItems(items: Item[]): void {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const a = items[i];
    const b = items[j];
    if (a !== undefined && b !== undefined) {
      items[i] = b;
      items[j] = a;
    }
  }
}

function sortItems(items: Item[], mode: string, hasCounts: boolean): void {
  const plain = new Intl.Collator(undefined);
  const natural = new Intl.Collator(undefined, { numeric: true });
  switch (mode) {
    case "az":
      items.sort((a, b) => plain.compare(a.t, b.t));
      break;
    case "za":
      items.sort((a, b) => plain.compare(b.t, a.t));
      break;
    case "natural":
      items.sort((a, b) => natural.compare(a.t, b.t));
      break;
    case "naturaldesc":
      items.sort((a, b) => natural.compare(b.t, a.t));
      break;
    case "short":
      items.sort((a, b) => a.t.length - b.t.length);
      break;
    case "long":
      items.sort((a, b) => b.t.length - a.t.length);
      break;
    case "reverse":
      items.reverse();
      break;
    case "shuffle":
      shuffleItems(items);
      break;
    default:
      if (hasCounts) items.sort((a, b) => b.n - a.n);
      break;
  }
}

export function runLineTools(req: LineRequest): LineResult {
  const started = Date.now();
  const o = req.options;
  const res = emptyResult(req.id);
  res.inChars = req.text.length;
  try {
    if (req.text.length > MAX_TEXT_CHARS) {
      res.error =
        "This text is " + formatNumber(req.text.length) + " characters long and the limit is " +
        formatNumber(MAX_TEXT_CHARS) + ". Split the file into parts first, or paste a smaller part.";
      return res;
    }
    const raw = splitInput(req.text, o);
    if (raw.length > MAX_LINES) {
      res.error =
        "This list has " + formatNumber(raw.length) + " items and the limit is " +
        formatNumber(MAX_LINES) + ". Split it into parts first.";
      return res;
    }
    res.inLines = raw.length;
    const removed: string[] = [];

    const cleaned: string[] = [];
    for (let i = 0; i < raw.length; i += 1) {
      let s = raw[i] ?? "";
      if (o.trim) s = s.trim();
      if (o.collapse) s = s.replace(/[ \t]+/g, " ");
      if (o.dropEmpty && s.trim() === "") {
        res.emptyRemoved += 1;
        continue;
      }
      cleaned.push(s);
    }

    let lines = cleaned;
    if (o.filterMode !== "off" && o.filterText !== "") {
      const matcher = makeMatcher(o);
      if (matcher.error !== "") {
        res.error = matcher.error;
        return res;
      }
      const keepMatching = o.filterMode === "keep";
      const kept: string[] = [];
      for (let i = 0; i < cleaned.length; i += 1) {
        const s = cleaned[i] ?? "";
        const hit = matcher.test(s);
        if (keepMatching ? hit : !hit) {
          kept.push(s);
        } else {
          removed.push(s);
          res.filteredOut += 1;
        }
      }
      lines = kept;
    }

    const hasCounts = o.dedupe === "count";
    const items: Item[] = [];
    if (o.dedupe === "off") {
      for (let i = 0; i < lines.length; i += 1) {
        items.push({ t: lines[i] ?? "", n: 1 });
      }
    } else {
      const keyOf = (s: string) => (o.dedupeIgnoreCase ? s.toLowerCase() : s);
      const counts = new Map<string, number>();
      for (let i = 0; i < lines.length; i += 1) {
        const k = keyOf(lines[i] ?? "");
        counts.set(k, (counts.get(k) ?? 0) + 1);
      }
      const seen = new Set<string>();
      for (let i = 0; i < lines.length; i += 1) {
        const s = lines[i] ?? "";
        const k = keyOf(s);
        const c = counts.get(k) ?? 1;
        const firstTime = !seen.has(k);
        seen.add(k);
        let keep = firstTime;
        if (o.dedupe === "unique") keep = c === 1;
        if (o.dedupe === "dupes") keep = firstTime && c > 1;
        if (keep) {
          items.push({ t: s, n: c });
        } else {
          removed.push(s);
        }
      }
    }
    res.dupRemoved = lines.length - items.length;

    sortItems(items, o.sort, hasCounts);

    const limit = toInt(o.limit, 0);
    if (limit > 0 && items.length > limit) {
      for (let i = limit; i < items.length; i += 1) {
        removed.push(items[i]?.t ?? "");
      }
      res.limitedOut = items.length - limit;
      items.length = limit;
    }

    const parts: string[] = [];
    let num = toInt(o.numberStart, 1);
    for (let i = 0; i < items.length; i += 1) {
      const it = items[i];
      if (it === undefined) continue;
      let line = o.prefix + it.t + o.suffix;
      if (hasCounts) line = String(it.n) + "\t" + line;
      if (o.numbering) {
        line = String(num) + ". " + line;
        num += 1;
      }
      parts.push(line);
    }

    res.output = parts.join(joiner(o));
    res.removedText = removed.join("\n");
    res.outLines = items.length;
    res.outChars = res.output.length;
    res.ok = true;
  } catch (err) {
    res.ok = false;
    res.error = "Something went wrong: " + (err instanceof Error ? err.message : "unknown error");
  }
  res.ms = Date.now() - started;
  return res;
}
