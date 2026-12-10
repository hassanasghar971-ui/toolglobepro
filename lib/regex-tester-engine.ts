export const MAX_TEXT_CHARS = 500000;
export const MAX_PATTERN_CHARS = 2000;
export const MAX_REPLACE_CHARS = 2000;
export const MAX_MATCHES = 5000;
export const MAX_OUTPUT_CHARS = 2000000;
export const MAX_LINES = 20000;
export const MAX_FILE_BYTES = 2 * 1024 * 1024;
export const MAX_EXPLAIN_ROWS = 150;
export const TIMEOUT_MS = 3000;
export const HIGHLIGHT_LIMIT = 30000;
export const FLAG_ORDER = "gimsu";

export const FLAG_DEFS = [
  { id: "g", name: "Global", hint: "Find every match instead of just the first one" },
  { id: "i", name: "Ignore case", hint: "a also matches A" },
  { id: "m", name: "Multiline", hint: "^ and $ work on every line" },
  { id: "s", name: "Dot matches line breaks", hint: "The dot also matches a line break" },
  { id: "u", name: "Unicode", hint: "Handles emoji and property classes such as p{L}" },
] as const;

export const QUICK_TOKENS = [
  { label: "\\d digit", text: "\\d", back: 0 },
  { label: "\\w word character", text: "\\w", back: 0 },
  { label: "\\s space", text: "\\s", back: 0 },
  { label: ". any character", text: ".", back: 0 },
  { label: "\\b word edge", text: "\\b", back: 0 },
  { label: "^ start", text: "^", back: 0 },
  { label: "$ end", text: "$", back: 0 },
  { label: "[abc] set", text: "[]", back: 1 },
  { label: "[^abc] not in set", text: "[^]", back: 1 },
  { label: "(...) group", text: "()", back: 1 },
  { label: "(?:...) no capture", text: "(?:)", back: 1 },
  { label: "(?<name>...) named", text: "(?<name>)", back: 1 },
  { label: "* zero or more", text: "*", back: 0 },
  { label: "+ one or more", text: "+", back: 0 },
  { label: "? optional", text: "?", back: 0 },
  { label: "{n,m} range", text: "{1,3}", back: 0 },
  { label: "a or b", text: "\u007c", back: 0 },
  { label: "(?=...) followed by", text: "(?=)", back: 1 },
  { label: "(?!...) not followed by", text: "(?!)", back: 1 },
  { label: "(?<=...) preceded by", text: "(?<=)", back: 1 },
] as const;

export interface GroupValue {
  name: string;
  value: string;
  set: boolean;
}

export interface MatchItem {
  n: number;
  index: number;
  end: number;
  text: string;
  line: number;
  col: number;
  groups: GroupValue[];
  named: GroupValue[];
}

export interface RunRequest {
  id: number;
  mode: string;
  pattern: string;
  flags: string;
  text: string;
  replacement: string;
  escapes: boolean;
  wholeLine: boolean;
}

export interface RunResult {
  id: number;
  mode: string;
  error: string;
  matches: MatchItem[];
  total: number;
  truncated: boolean;
  emptyMatches: number;
  replaced: string;
  replacedCount: number;
  lineOk: boolean[];
  lineCount: number;
  lineTruncated: boolean;
  okCount: number;
  ms: number;
}

export interface Segment {
  text: string;
  hit: boolean;
  n: number;
}

export interface ExplainRow {
  token: string;
  meaning: string;
}

export interface Preset {
  id: string;
  name: string;
  pattern: string;
  flags: string;
  replacement: string;
  mode: string;
  sample: string;
  note: string;
}

interface DollarResult {
  out: string;
  used: number;
}

export const EXAMPLE_PATTERN = "(?<user>[\\w.+-]+)@(?<domain>[\\w-]+(?:\\.[\\w-]+)+)";
export const EXAMPLE_TEXT =
  "Contact us at hello@toolglobe.example or sales.team@shop.example.\nOld address: info@old-site.example (no longer used).\nNot an email: user@ or @handle.";
export const EXAMPLE_REPLACEMENT = "[hidden]";

export const PRESETS: Preset[] = [
  {
    id: "email",
    name: "Email addresses",
    pattern: "[\\w.+-]+@[\\w-]+(?:\\.[\\w-]+)+",
    flags: "g",
    replacement: "",
    mode: "matches",
    sample: "Write to hello@example.com or sales.team@shop.example.org.\nNot valid: user@ and @handle.",
    note: "A practical email finder. It is not a full validator for every address the standards allow.",
  },
  {
    id: "url",
    name: "Web links",
    pattern: "https?:\\/\\/[^\\s\"'<>]*[^\\s\"'<>.,;:!?)]",
    flags: "g",
    replacement: "",
    mode: "matches",
    sample: "Visit https://toolglobepro-ten.vercel.app/tools or http://example.com/a?b=1 today.",
    note: "Finds http and https links and leaves out punctuation at the end of a sentence.",
  },
  {
    id: "phone",
    name: "Phone numbers (loose)",
    pattern: "\\+?\\d[\\d\\s().-]{7,}\\d",
    flags: "g",
    replacement: "",
    mode: "matches",
    sample: "Call +92 345 1234567 or (021) 555-0199 after nine.",
    note: "A loose finder for numbers with spaces, dashes and brackets. It does not check country rules.",
  },
  {
    id: "pkmobile",
    name: "Pakistan mobile numbers",
    pattern: "(?:\\+92\u007c0092\u007c0)3\\d{2}[- ]?\\d{7}",
    flags: "g",
    replacement: "",
    mode: "matches",
    sample: "Call 0345 1234567, +923001234567 or 0301-7654321.",
    note: "Matches 03xx numbers written with 0, 0092 or +92 at the start.",
  },
  {
    id: "date",
    name: "Dates (YYYY-MM-DD)",
    pattern: "\\b\\d{4}-(?:0[1-9]\u007c1[0-2])-(?:0[1-9]\u007c[12]\\d\u007c3[01])\\b",
    flags: "g",
    replacement: "",
    mode: "matches",
    sample: "Due 2026-12-31, paid 2026-02-14, typo 2026-13-45.",
    note: "Checks the month and day range, but not whether the day exists in that month.",
  },
  {
    id: "hex",
    name: "Hex colours",
    pattern: "#(?:[0-9a-fA-F]{3}){1,2}\\b",
    flags: "g",
    replacement: "",
    mode: "matches",
    sample: "Colors: #1c1917 #fff #ZZZ00 #eab308.",
    note: "Finds 3 and 6 digit hex colours.",
  },
  {
    id: "ipv4",
    name: "IPv4 addresses",
    pattern: "\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b",
    flags: "g",
    replacement: "",
    mode: "matches",
    sample: "Servers: 192.168.1.10, 10.0.0.1 and 999.1.1.1",
    note: "Matches the shape only. 999.1.1.1 still matches because each part is just 1 to 3 digits.",
  },
  {
    id: "hashtag",
    name: "Hashtags",
    pattern: "#[\\p{L}\\p{N}_]+",
    flags: "gu",
    replacement: "",
    mode: "matches",
    sample: "Loving this #sunset in #Lahore #photo2026",
    note: "Uses the Unicode flag so letters from any language count.",
  },
  {
    id: "mention",
    name: "@mentions",
    pattern: "@[\\w.]{1,30}",
    flags: "g",
    replacement: "",
    mode: "matches",
    sample: "Thanks @ayesha.creates and @hassan_786!",
    note: "Finds @names. A dot at the end of a sentence may be included.",
  },
  {
    id: "pairs",
    name: "key=value pairs",
    pattern: "(?<key>\\w+)=(?<value>[^&\\s]+)",
    flags: "g",
    replacement: "",
    mode: "matches",
    sample: "?page=2&sort=price&q=red+shoes",
    note: "A good way to see named groups in the match list.",
  },
  {
    id: "dupes",
    name: "Repeated words (replace)",
    pattern: "\\b(\\w+)\\s+\\1\\b",
    flags: "gi",
    replacement: "$1",
    mode: "replace",
    sample: "This is is a test test of the the tool.",
    note: "Uses a back-reference: the second word must equal the first. The replacement keeps one copy.",
  },
  {
    id: "trim",
    name: "Trim line ends (replace)",
    pattern: "[ \\t]+$",
    flags: "gm",
    replacement: "",
    mode: "replace",
    sample: "line one   \nline two\t\nline three",
    note: "Removes spaces and tabs at the end of every line. Multiline must stay on.",
  },
  {
    id: "blank",
    name: "Collapse blank lines (replace)",
    pattern: "\\n{3,}",
    flags: "g",
    replacement: "\\n\\n",
    mode: "replace",
    sample: "A\n\n\n\nB\n\nC",
    note: "Turns three or more line breaks into one blank line. The replacement uses the line break escape.",
  },
  {
    id: "slow",
    name: "Slow pattern demo",
    pattern: "(a+)+$",
    flags: "g",
    replacement: "",
    mode: "matches",
    sample: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa!",
    note: "This pattern is slow on purpose. It shows the safety stop: after about 3 seconds the test is cancelled.",
  },
];

export function formatNumber(value: number): string {
  return value.toLocaleString("en-US");
}

export function clipText(value: string, max: number): string {
  return value.length > max ? value.slice(0, max) + "..." : value;
}

export function cleanFlags(raw: string): string {
  let out = "";
  FLAG_ORDER.split("").forEach((f) => {
    if (raw.includes(f)) out += f;
  });
  return out;
}

export function toggleFlag(flags: string, id: string): string {
  const has = flags.includes(id);
  let out = "";
  FLAG_ORDER.split("").forEach((f) => {
    const on = f === id ? !has : flags.includes(f);
    if (on) out += f;
  });
  return out;
}

export function validatePattern(pattern: string, flags: string): string {
  if (pattern === "") return "";
  if (pattern.length > MAX_PATTERN_CHARS) {
    return "The pattern is longer than " + formatNumber(MAX_PATTERN_CHARS) + " characters.";
  }
  try {
    new RegExp(pattern, flags);
    return "";
  } catch (err) {
    const message = err instanceof Error ? err.message : "This pattern is not valid.";
    return message.replace("Invalid regular expression: ", "");
  }
}

export function emptyResult(id: number): RunResult {
  return {
    id,
    mode: "",
    error: "",
    matches: [],
    total: 0,
    truncated: false,
    emptyMatches: 0,
    replaced: "",
    replacedCount: 0,
    lineOk: [],
    lineCount: 0,
    lineTruncated: false,
    okCount: 0,
    ms: 0,
  };
}

export function splitLines(text: string): string[] {
  return text.split("\n").map((line) => (line.endsWith("\r") ? line.slice(0, -1) : line));
}

export function prepareTemplate(replacement: string, escapes: boolean): string {
  if (!escapes) return replacement;
  let out = "";
  let i = 0;
  while (i < replacement.length) {
    const ch = replacement.charAt(i);
    if (ch === "\\" && i + 1 < replacement.length) {
      const next = replacement.charAt(i + 1);
      if (next === "n") {
        out += "\n";
        i += 2;
        continue;
      }
      if (next === "t") {
        out += "\t";
        i += 2;
        continue;
      }
      if (next === "r") {
        out += "\r";
        i += 2;
        continue;
      }
      if (next === "\\") {
        out += "\\";
        i += 2;
        continue;
      }
    }
    out += ch;
    i += 1;
  }
  return out;
}

function dollarToken(tpl: string, i: number, m: RegExpExecArray, text: string): DollarResult {
  const next = tpl.charAt(i + 1);
  const count = m.length - 1;
  const whole = m[0] ?? "";
  if (next === "$") return { out: "$", used: 2 };
  if (next === "&") return { out: whole, used: 2 };
  if (next === "`") return { out: text.slice(0, m.index), used: 2 };
  if (next === "'") return { out: text.slice(m.index + whole.length), used: 2 };
  if (next >= "0" && next <= "9") {
    const two = tpl.slice(i + 1, i + 3);
    if (/^\d\d$/.test(two)) {
      const num2 = Number(two);
      if (num2 >= 1 && num2 <= count) return { out: m[num2] ?? "", used: 3 };
    }
    const num1 = Number(next);
    if (num1 >= 1 && num1 <= count) return { out: m[num1] ?? "", used: 2 };
    return { out: "$", used: 1 };
  }
  if (next === "<") {
    const gr = m.groups;
    if (gr !== undefined) {
      const close = tpl.indexOf(">", i + 2);
      if (close !== -1) {
        const name = tpl.slice(i + 2, close);
        const v = gr[name];
        return { out: v === undefined ? "" : v, used: close + 1 - i };
      }
    }
  }
  return { out: "$", used: 1 };
}

function expandTemplate(tpl: string, m: RegExpExecArray, text: string): string {
  let out = "";
  let i = 0;
  while (i < tpl.length) {
    const ch = tpl.charAt(i);
    if (ch === "$" && i + 1 < tpl.length) {
      const piece = dollarToken(tpl, i, m, text);
      out += piece.out;
      i += piece.used;
      continue;
    }
    out += ch;
    i += 1;
  }
  return out;
}

function stepSize(text: string, pos: number, unicode: boolean): number {
  if (!unicode) return 1;
  const code = text.charCodeAt(pos);
  return code >= 0xd800 && code <= 0xdbff ? 2 : 1;
}

function lineStartsOf(text: string): number[] {
  const starts = [0];
  for (let k = 0; k < text.length; k += 1) {
    if (text.charCodeAt(k) === 10) starts.push(k + 1);
  }
  return starts;
}

function locate(starts: number[], index: number): { line: number; col: number } {
  let lo = 0;
  let hi = starts.length - 1;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if ((starts[mid] ?? 0) <= index) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }
  return { line: lo + 1, col: index - (starts[lo] ?? 0) + 1 };
}

function makeItem(n: number, m: RegExpExecArray): MatchItem {
  const whole = m[0] ?? "";
  const groups: GroupValue[] = [];
  for (let g = 1; g < m.length; g += 1) {
    const v = m[g];
    groups.push({ name: String(g), value: v === undefined ? "" : v, set: v !== undefined });
  }
  const named: GroupValue[] = [];
  const gr = m.groups;
  if (gr !== undefined) {
    Object.keys(gr).forEach((name) => {
      const v = gr[name];
      named.push({ name, value: v === undefined ? "" : v, set: v !== undefined });
    });
  }
  return { n, index: m.index, end: m.index + whole.length, text: whole, line: 1, col: 1, groups, named };
}

function findMatches(req: RunRequest, result: RunResult): void {
  const wantAll = req.flags.includes("g");
  const unicode = req.flags.includes("u");
  const flags = wantAll ? req.flags : req.flags + "g";
  const re = new RegExp(req.pattern, flags);
  const text = req.text;
  const replaceMode = req.mode === "replace";
  const template = replaceMode ? prepareTemplate(req.replacement, req.escapes) : "";
  const parts: string[] = [];
  let size = 0;
  let last = 0;
  let m = re.exec(text);
  while (m !== null) {
    const matched = m[0] ?? "";
    result.total += 1;
    if (matched === "") result.emptyMatches += 1;
    if (result.matches.length < MAX_MATCHES) {
      result.matches.push(makeItem(result.total, m));
    } else {
      result.truncated = true;
    }
    if (replaceMode) {
      const before = text.slice(last, m.index);
      const piece = expandTemplate(template, m, text);
      parts.push(before);
      parts.push(piece);
      size += before.length + piece.length;
      if (size > MAX_OUTPUT_CHARS) {
        result.error = "The result would be longer than " + formatNumber(MAX_OUTPUT_CHARS) + " characters, so the replace was stopped.";
        return;
      }
      last = m.index + matched.length;
      result.replacedCount += 1;
    } else if (result.truncated) {
      break;
    }
    if (!wantAll) break;
    if (matched === "") {
      re.lastIndex = re.lastIndex + stepSize(text, re.lastIndex, unicode);
    }
    m = re.exec(text);
  }
  if (replaceMode) {
    parts.push(text.slice(last));
    result.replaced = parts.join("");
  }
  if (result.matches.length > 0) {
    const starts = lineStartsOf(text);
    result.matches.forEach((item) => {
      const pos = locate(starts, item.index);
      item.line = pos.line;
      item.col = pos.line > 0 ? pos.col : 1;
    });
  }
}

function checkLines(req: RunRequest, result: RunResult): void {
  const all = splitLines(req.text);
  const lines = all.length > MAX_LINES ? all.slice(0, MAX_LINES) : all;
  result.lineTruncated = all.length > MAX_LINES;
  result.lineCount = lines.length;
  const source = req.wholeLine ? "^(?:" + req.pattern + ")$" : req.pattern;
  const flags = req.flags.split("g").join("");
  let re = new RegExp("a");
  try {
    re = new RegExp(source, flags);
  } catch {
    result.error = "This pattern could not be used for the line check.";
    return;
  }
  lines.forEach((line) => {
    const ok = re.test(line);
    result.lineOk.push(ok);
    if (ok) result.okCount += 1;
  });
}

export function runRegex(req: RunRequest): RunResult {
  const started = Date.now();
  const result = emptyResult(req.id);
  result.mode = req.mode;
  try {
    const problem = validatePattern(req.pattern, req.flags);
    if (problem !== "") {
      result.error = problem;
      return result;
    }
    if (req.pattern === "") return result;
    if (req.text.length > MAX_TEXT_CHARS) {
      result.error = "The text is longer than " + formatNumber(MAX_TEXT_CHARS) + " characters.";
      return result;
    }
    if (req.replacement.length > MAX_REPLACE_CHARS) {
      result.error = "The replacement is longer than " + formatNumber(MAX_REPLACE_CHARS) + " characters.";
      return result;
    }
    if (req.mode === "lines") {
      checkLines(req, result);
    } else {
      findMatches(req, result);
    }
  } catch (err) {
    result.error = err instanceof Error ? "The test could not finish: " + err.message : "The test could not finish.";
  }
  result.ms = Date.now() - started;
  return result;
}

export function buildSegments(text: string, matches: MatchItem[], limit: number): Segment[] {
  const shown = text.length > limit ? text.slice(0, limit) : text;
  const out: Segment[] = [];
  let pos = 0;
  for (const item of matches) {
    if (item.end <= item.index) continue;
    if (item.index >= shown.length) break;
    if (item.index < pos) continue;
    const stop = Math.min(item.end, shown.length);
    if (item.index > pos) out.push({ text: shown.slice(pos, item.index), hit: false, n: 0 });
    out.push({ text: shown.slice(item.index, stop), hit: true, n: item.n });
    pos = stop;
  }
  if (pos < shown.length) out.push({ text: shown.slice(pos), hit: false, n: 0 });
  return out;
}

export function matchesText(matches: MatchItem[]): string {
  return matches.map((m) => m.text).join("\n");
}

function csvCell(value: string): string {
  let v = value;
  const first = v.charAt(0);
  if (first !== "" && "=+-@".includes(first)) v = "'" + v;
  if (/[",\r\n]/.test(v)) v = '"' + v.split('"').join('""') + '"';
  return v;
}

export function matchesCsv(matches: MatchItem[]): string {
  let width = 0;
  matches.forEach((m) => {
    if (m.groups.length > width) width = m.groups.length;
  });
  const head = ["#", "start", "line", "column", "match"];
  for (let g = 1; g <= width; g += 1) head.push("group " + g);
  const rows = [head.map((h) => csvCell(h)).join(",")];
  matches.forEach((m) => {
    const cells = [String(m.n), String(m.index), String(m.line), String(m.col), m.text];
    for (let g = 0; g < width; g += 1) {
      const gv = m.groups[g];
      cells.push(gv ? gv.value : "");
    }
    rows.push(cells.map((c) => csvCell(c)).join(","));
  });
  return "\uFEFF" + rows.join("\r\n") + "\r\n";
}

export function matchesJson(matches: MatchItem[]): string {
  const data = matches.map((m) => {
    const named: { [key: string]: string } = {};
    m.named.forEach((nv) => {
      named[nv.name] = nv.value;
    });
    return {
      match: m.text,
      start: m.index,
      end: m.end,
      line: m.line,
      column: m.col,
      groups: m.groups.map((g) => g.value),
      named,
    };
  });
  return JSON.stringify(data, null, 2);
}

export function codeSnippet(kind: string, pattern: string, flags: string, replacement: string, mode: string): string {
  const all = flags.includes("g");
  if (kind === "python") {
    const names: string[] = [];
    if (flags.includes("i")) names.push("re.IGNORECASE");
    if (flags.includes("m")) names.push("re.MULTILINE");
    if (flags.includes("s")) names.push("re.DOTALL");
    const flagPart = names.length > 0 ? ", " + names.join(" + ") : "";
    const pyPattern = pattern.replace(/\(\?<(?![=!])/g, "(?P<");
    const lines = ["import re", "", "pattern = re.compile(" + JSON.stringify(pyPattern) + flagPart + ")"];
    if (mode === "replace") {
      const pyRep = replacement.replace(/\$(\d{1,2})/g, "\\g<$1>").replace(/\$<(\w+)>/g, "\\g<$1>");
      lines.push("result = pattern.sub(" + JSON.stringify(pyRep) + ", text" + (all ? "" : ", count=1") + ")");
      lines.push("print(result)");
    } else if (all) {
      lines.push("for m in pattern.finditer(text):");
      lines.push("    print(m.start(), m.group(0))");
    } else {
      lines.push("m = pattern.search(text)");
      lines.push("print(m.group(0) if m else None)");
    }
    return lines.join("\n");
  }
  const lines = ["const re = new RegExp(" + JSON.stringify(pattern) + ", " + JSON.stringify(flags) + ");"];
  if (mode === "replace") {
    lines.push("const result = text.replace(re, " + JSON.stringify(replacement) + ");");
  } else if (all) {
    lines.push("const matches = Array.from(text.matchAll(re));");
  } else {
    lines.push("const match = re.exec(text);");
  }
  return lines.join("\n");
}

const ESCAPE_MEANINGS: { [key: string]: string } = {
  d: "Any digit, 0 to 9",
  D: "Any character that is not a digit",
  w: "A letter, digit or underscore",
  W: "Any character that is not a letter, digit or underscore",
  s: "A space, tab or line break",
  S: "Any character that is not whitespace",
  b: "A word boundary (the edge of a word)",
  B: "A spot that is not a word boundary",
  n: "A line break",
  r: "A carriage return",
  t: "A tab",
  f: "A form feed",
  v: "A vertical tab",
  "0": "The null character",
};

const SPECIAL = "\\[](){}*+?^$.\u007c";

export function explainPattern(pattern: string): ExplainRow[] {
  const rows: ExplainRow[] = [];
  const n = pattern.length;
  let i = 0;
  let groupNo = 0;
  while (i < n && rows.length < MAX_EXPLAIN_ROWS) {
    const ch = pattern.charAt(i);
    if (ch === "\\") {
      const next = pattern.charAt(i + 1);
      if (next === "") {
        rows.push({ token: "\\", meaning: "A backslash at the very end (not valid on its own)" });
        i += 1;
        continue;
      }
      if ("pP".includes(next) && pattern.charAt(i + 2) === "{") {
        const close = pattern.indexOf("}", i + 3);
        if (close !== -1) {
          const name = pattern.slice(i + 3, close);
          const lead = next === "p" ? "A character with the Unicode property " : "A character without the Unicode property ";
          rows.push({ token: pattern.slice(i, close + 1), meaning: lead + name + " (needs the Unicode flag)" });
          i = close + 1;
          continue;
        }
      }
      if (next === "k" && pattern.charAt(i + 2) === "<") {
        const close = pattern.indexOf(">", i + 3);
        if (close !== -1) {
          rows.push({
            token: pattern.slice(i, close + 1),
            meaning: "The same text the group named " + pattern.slice(i + 3, close) + " matched",
          });
          i = close + 1;
          continue;
        }
      }
      if (next >= "1" && next <= "9") {
        let end = i + 1;
        while (end < n && pattern.charAt(end) >= "0" && pattern.charAt(end) <= "9") end += 1;
        rows.push({ token: pattern.slice(i, end), meaning: "The same text capture group " + pattern.slice(i + 1, end) + " matched" });
        i = end;
        continue;
      }
      if (next === "x") {
        rows.push({ token: pattern.slice(i, i + 4), meaning: "The character with hex code " + pattern.slice(i + 2, i + 4) });
        i += 4;
        continue;
      }
      if (next === "u") {
        if (pattern.charAt(i + 2) === "{") {
          const close = pattern.indexOf("}", i + 3);
          if (close !== -1) {
            rows.push({ token: pattern.slice(i, close + 1), meaning: "The character with code " + pattern.slice(i + 3, close) });
            i = close + 1;
            continue;
          }
        }
        rows.push({ token: pattern.slice(i, i + 6), meaning: "The character with code " + pattern.slice(i + 2, i + 6) });
        i += 6;
        continue;
      }
      const known = ESCAPE_MEANINGS[next] ?? "";
      if (known !== "") {
        rows.push({ token: "\\" + next, meaning: known });
      } else {
        rows.push({ token: "\\" + next, meaning: "The literal character " + next });
      }
      i += 2;
      continue;
    }
    if (ch === "[") {
      let end = i + 1;
      if (pattern.charAt(end) === "^") end += 1;
      while (end < n && pattern.charAt(end) !== "]") {
        end += pattern.charAt(end) === "\\" ? 2 : 1;
      }
      if (end >= n) {
        rows.push({ token: pattern.slice(i), meaning: "A character set that is never closed (the pattern is not valid)" });
        break;
      }
      const body = pattern.slice(i + 1, end);
      const negated = body.charAt(0) === "^";
      const lead = negated ? "Any one character except: " : "Any one character from: ";
      rows.push({ token: pattern.slice(i, end + 1), meaning: lead + (negated ? body.slice(1) : body) });
      i = end + 1;
      continue;
    }
    if (ch === "(") {
      const rest = pattern.slice(i, i + 4);
      if (rest.startsWith("(?:")) {
        rows.push({ token: "(?:", meaning: "Start of a group that does not capture" });
        i += 3;
        continue;
      }
      if (rest.startsWith("(?=")) {
        rows.push({ token: "(?=", meaning: "Look ahead: what follows must match (it is not part of the match)" });
        i += 3;
        continue;
      }
      if (rest.startsWith("(?!")) {
        rows.push({ token: "(?!", meaning: "Look ahead: what follows must NOT match" });
        i += 3;
        continue;
      }
      if (rest.startsWith("(?<=")) {
        rows.push({ token: "(?<=", meaning: "Look behind: what comes before must match" });
        i += 4;
        continue;
      }
      if (rest.startsWith("(?<!")) {
        rows.push({ token: "(?<!", meaning: "Look behind: what comes before must NOT match" });
        i += 4;
        continue;
      }
      if (rest.startsWith("(?<")) {
        const close = pattern.indexOf(">", i + 3);
        if (close !== -1) {
          groupNo += 1;
          rows.push({
            token: pattern.slice(i, close + 1),
            meaning: "Start of capture group " + groupNo + ", named " + pattern.slice(i + 3, close),
          });
          i = close + 1;
          continue;
        }
      }
      groupNo += 1;
      rows.push({ token: "(", meaning: "Start of capture group " + groupNo });
      i += 1;
      continue;
    }
    if (ch === ")") {
      rows.push({ token: ")", meaning: "End of the group" });
      i += 1;
      continue;
    }
    if ("*+?".includes(ch)) {
      const base = ch === "*" ? "Zero or more of the previous item" : ch === "+" ? "One or more of the previous item" : "The previous item is optional";
      let token = ch;
      let lazy = false;
      if (pattern.charAt(i + 1) === "?") {
        token += "?";
        lazy = true;
      }
      rows.push({ token, meaning: base + (lazy ? ", as few as possible" : ", as many as possible") });
      i += token.length;
      continue;
    }
    if (ch === "{") {
      const found = /^\{(\d+)(,(\d*))?\}/.exec(pattern.slice(i));
      if (found !== null) {
        const whole = found[0] ?? "";
        const low = found[1] ?? "";
        const hasComma = found[2] !== undefined;
        const high = found[3] ?? "";
        let meaning = "Exactly " + low + " of the previous item";
        if (hasComma) {
          meaning = high === "" ? low + " or more of the previous item" : "Between " + low + " and " + high + " of the previous item";
        }
        let token = whole;
        if (pattern.charAt(i + whole.length) === "?") {
          token += "?";
          meaning += ", as few as possible";
        }
        rows.push({ token, meaning });
        i += token.length;
        continue;
      }
    }
    if (ch === "^") {
      rows.push({ token: "^", meaning: "The start of the text (or of each line when Multiline is on)" });
      i += 1;
      continue;
    }
    if (ch === "$") {
      rows.push({ token: "$", meaning: "The end of the text (or of each line when Multiline is on)" });
      i += 1;
      continue;
    }
    if (ch === ".") {
      rows.push({ token: ".", meaning: "Any one character except a line break (unless Dot matches line breaks is on)" });
      i += 1;
      continue;
    }
    if (ch === "\u007c") {
      rows.push({ token: "\u007c", meaning: "OR: either what is before this or what is after it" });
      i += 1;
      continue;
    }
    let end = i + 1;
    while (end < n && !SPECIAL.includes(pattern.charAt(end))) end += 1;
    if (end - i > 1 && end < n && "*+?{".includes(pattern.charAt(end))) end -= 1;
    const run = pattern.slice(i, end);
    rows.push({ token: run, meaning: run === " " ? "A space" : "The exact text: " + run });
    i = end;
  }
  return rows;
}
