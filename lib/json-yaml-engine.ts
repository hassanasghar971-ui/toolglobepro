/* JSON and YAML engine: a reader for the common YAML subset and a YAML writer. */

export const MAX_CHARS = 300000;
export const MAX_DEPTH = 200;

export const JSON_INDENTS = ["2", "4", "tab", "min"];
export const YAML_INDENTS = ["2", "4"];

export interface Note {
  code: string;
  line: number;
  detail: string;
}

export interface Stats {
  maps: number;
  lists: number;
  values: number;
}

export interface ConvResult {
  ok: boolean;
  empty: boolean;
  out: string;
  error: Note;
  notes: Note[];
  stats: Stats;
}

const NO_NOTE: Note = { code: "", line: 0, detail: "" };
const NO_STATS: Stats = { maps: 0, lists: 0, values: 0 };

export const EMPTY_RESULT: ConvResult = {
  ok: true,
  empty: true,
  out: "",
  error: NO_NOTE,
  notes: [],
  stats: NO_STATS,
};

const PIPE = "\u007c";

/* ---------- Shared helpers ---------- */

interface Ln {
  no: number;
  indent: number;
  raw: string;
  text: string;
  blank: boolean;
  tab: boolean;
}

interface St {
  warnings: Note[];
  lines: Ln[];
  pos: number;
  depth: number;
}

const NO_LN: Ln = { no: 0, indent: 0, raw: "", text: "", blank: true, tab: false };

function fail(code: string, line: number, detail: string): never {
  throw { isYaml: true, code: code, line: line, detail: detail };
}

function isDigit(c: string): boolean {
  return c !== "" && c >= "0" && c <= "9";
}

function isNodeProp(c: string): boolean {
  return c !== "" && "&*!".includes(c);
}

function isQuoteChar(c: string): boolean {
  return c === "\"" ? true : c === "'";
}

function allIn(s: string, set: string): boolean {
  if (s === "") {
    return false;
  }
  for (let i = 0; i < s.length; i += 1) {
    if (!set.includes(s.charAt(i))) {
      return false;
    }
  }
  return true;
}

function stripComment(s: string): string {
  let inS = false;
  let inD = false;
  for (let i = 0; i < s.length; i += 1) {
    const c = s.charAt(i);
    const prev = i > 0 ? s.charAt(i - 1) : " ";
    if (inD) {
      if (c === "\\") {
        i += 1;
      } else if (c === "\"") {
        inD = false;
      }
    } else if (inS) {
      if (c === "'") {
        if (s.charAt(i + 1) === "'") {
          i += 1;
        } else {
          inS = false;
        }
      }
    } else if (c === "\"" && " \t[{,".includes(prev)) {
      inD = true;
    } else if (c === "'" && " \t[{,".includes(prev)) {
      inS = true;
    } else if (c === "#" && " \t".includes(prev)) {
      return s.slice(0, i);
    }
  }
  return s;
}

function makeLine(raw: string, no: number): Ln {
  let indent = 0;
  while (indent < raw.length && raw.charAt(indent) === " ") {
    indent += 1;
  }
  const rest = raw.slice(indent);
  const tab = rest.charAt(0) === "\t";
  const text = stripComment(rest).trim();
  return { no: no, indent: indent, raw: raw, text: text, blank: text === "", tab: tab };
}

/* ---------- Scalars ---------- */

const NULLS = ["~", "null", "Null", "NULL"];
const TRUES = ["true", "True", "TRUE"];
const FALSES = ["false", "False", "FALSE"];

function numberKind(s: string): string {
  const n = s.length;
  let i = 0;
  if (i < n && "+-".includes(s.charAt(i))) {
    i += 1;
  }
  const intStart = i;
  while (i < n && isDigit(s.charAt(i))) {
    i += 1;
  }
  const intDigits = i - intStart;
  if (intDigits > 1 && s.charAt(intStart) === "0") {
    return "none";
  }
  let dot = false;
  let fracDigits = 0;
  if (i < n && s.charAt(i) === ".") {
    dot = true;
    i += 1;
    const fs = i;
    while (i < n && isDigit(s.charAt(i))) {
      i += 1;
    }
    fracDigits = i - fs;
  }
  if (intDigits === 0 && fracDigits === 0) {
    return "none";
  }
  let exp = false;
  if (i < n && "eE".includes(s.charAt(i))) {
    exp = true;
    i += 1;
    if (i < n && "+-".includes(s.charAt(i))) {
      i += 1;
    }
    const es = i;
    while (i < n && isDigit(s.charAt(i))) {
      i += 1;
    }
    if (i === es) {
      return "none";
    }
  }
  if (i !== n) {
    return "none";
  }
  if (!dot && !exp) {
    return "int";
  }
  return "float";
}

function isPrefixedInt(t: string): boolean {
  if (t.startsWith("0x")) {
    return allIn(t.slice(2), "0123456789abcdefABCDEF");
  }
  if (t.startsWith("0o")) {
    return allIn(t.slice(2), "01234567");
  }
  return false;
}

function resolvePlain(s: string, no: number, st: St): unknown {
  const t = s.trim();
  if (t === "") {
    return null;
  }
  if (NULLS.includes(t)) {
    return null;
  }
  if (TRUES.includes(t)) {
    return true;
  }
  if (FALSES.includes(t)) {
    return false;
  }
  const kind = numberKind(t);
  if (kind === "int") {
    const n = Number(t);
    if (Number.isSafeInteger(n)) {
      return n;
    }
    st.warnings.push({ code: "bigInt", line: no, detail: t.length > 24 ? t.slice(0, 24) + "..." : t });
    return t;
  }
  if (kind === "float") {
    const f = Number(t);
    return Number.isFinite(f) ? f : t;
  }
  if (isPrefixedInt(t)) {
    return Number(t);
  }
  return t;
}

const SIMPLE_ESC: Record<string, string> = {
  n: "\n",
  t: "\t",
  r: "\r",
  "0": "\u0000",
  a: "\u0007",
  b: "\b",
  e: "\u001b",
  f: "\f",
  v: "\v",
  "\"": "\"",
  "/": "/",
  "\\": "\\",
  " ": " ",
  N: "\u0085",
  _: "\u00a0",
  L: "\u2028",
  P: "\u2029",
};

function unescapeDouble(body: string, no: number): string {
  if (!body.includes("\\")) {
    return body;
  }
  let out = "";
  let i = 0;
  while (i < body.length) {
    const c = body.charAt(i);
    if (c !== "\\") {
      out += c;
      i += 1;
      continue;
    }
    const n = body.charAt(i + 1);
    const simple = SIMPLE_ESC[n];
    if (simple !== undefined) {
      out += simple;
      i += 2;
      continue;
    }
    const len = n === "x" ? 2 : n === "u" ? 4 : n === "U" ? 8 : 0;
    if (len === 0) {
      return fail("unknownEscape", no, "\\" + n);
    }
    const hex = body.slice(i + 2, i + 2 + len);
    const cp = parseInt(hex, 16);
    if (hex.length !== len || !allIn(hex, "0123456789abcdefABCDEF") || cp > 0x10ffff) {
      return fail("unknownEscape", no, "\\" + n + hex);
    }
    out += String.fromCodePoint(cp);
    i += 2 + len;
  }
  return out;
}

function scanQuoteEnd(s: string, start: number): number {
  const q = s.charAt(start);
  let i = start + 1;
  while (i < s.length) {
    const c = s.charAt(i);
    if (q === "\"" && c === "\\") {
      i += 2;
      continue;
    }
    if (c === q) {
      if (q === "'" && s.charAt(i + 1) === "'") {
        i += 2;
        continue;
      }
      return i;
    }
    i += 1;
  }
  return -1;
}

interface Quoted {
  value: string;
  end: number;
}

function readQuoted(s: string, start: number, no: number): Quoted {
  const q = s.charAt(start);
  const end = scanQuoteEnd(s, start);
  if (end < 0) {
    return fail("unclosedQuote", no, "");
  }
  const body = s.slice(start + 1, end);
  if (q === "'") {
    return { value: body.split("''").join("'"), end: end + 1 };
  }
  return { value: unescapeDouble(body, no), end: end + 1 };
}

/* ---------- Flow collections: [a, b] and {a: 1} ---------- */

interface FC {
  s: string;
  i: number;
  no: number;
  st: St;
}

function setKey(obj: Record<string, unknown>, key: string, val: unknown, no: number, st: St): void {
  if (key in obj) {
    st.warnings.push({ code: "dupKey", line: no, detail: key.length > 30 ? key.slice(0, 30) + "..." : key });
  }
  obj[key] = val;
}

function fskip(c: FC): void {
  while (c.i < c.s.length && " \t".includes(c.s.charAt(c.i))) {
    c.i += 1;
  }
}

function flowColonEnds(c: FC): boolean {
  const n = c.s.charAt(c.i + 1);
  return n === "" ? true : " \t,]}".includes(n);
}

function flowPlain(c: FC): string {
  const start = c.i;
  while (c.i < c.s.length) {
    const ch = c.s.charAt(c.i);
    if (",]}[{".includes(ch)) {
      break;
    }
    if (ch === ":" && flowColonEnds(c)) {
      break;
    }
    c.i += 1;
  }
  return c.s.slice(start, c.i).trim();
}

function flowSeq(c: FC, depth: number): unknown[] {
  c.i += 1;
  const out: unknown[] = [];
  for (;;) {
    fskip(c);
    const ch = c.s.charAt(c.i);
    if (ch === "") {
      return fail("flowUnclosed", c.no, "");
    }
    if (ch === "]") {
      c.i += 1;
      return out;
    }
    out.push(flowValue(c, depth + 1));
    fskip(c);
    const nx = c.s.charAt(c.i);
    if (nx === ",") {
      c.i += 1;
      continue;
    }
    if (nx === "]") {
      c.i += 1;
      return out;
    }
    return fail("flowExpected", c.no, nx);
  }
}

function flowMap(c: FC, depth: number): Record<string, unknown> {
  c.i += 1;
  const out = Object.create(null) as Record<string, unknown>;
  for (;;) {
    fskip(c);
    const ch = c.s.charAt(c.i);
    if (ch === "") {
      return fail("flowUnclosed", c.no, "");
    }
    if (ch === "}") {
      c.i += 1;
      return out;
    }
    let key = "";
    if (isQuoteChar(ch)) {
      const q = readQuoted(c.s, c.i, c.no);
      c.i = q.end;
      key = q.value;
    } else {
      key = flowPlain(c);
    }
    fskip(c);
    let val: unknown = null;
    if (c.s.charAt(c.i) === ":") {
      c.i += 1;
      fskip(c);
      const nx = c.s.charAt(c.i);
      if (nx !== "," && nx !== "}") {
        val = flowValue(c, depth + 1);
      }
    }
    setKey(out, key, val, c.no, c.st);
    fskip(c);
    const sep = c.s.charAt(c.i);
    if (sep === ",") {
      c.i += 1;
      continue;
    }
    if (sep === "}") {
      c.i += 1;
      return out;
    }
    return fail("flowExpected", c.no, sep);
  }
}

function flowValue(c: FC, depth: number): unknown {
  if (depth > MAX_DEPTH) {
    return fail("tooDeep", c.no, "");
  }
  fskip(c);
  const ch = c.s.charAt(c.i);
  if (ch === "") {
    return fail("flowUnclosed", c.no, "");
  }
  if (isNodeProp(ch)) {
    return fail("unsupportedProp", c.no, c.s.slice(c.i, c.i + 20));
  }
  if (ch === "[") {
    return flowSeq(c, depth);
  }
  if (ch === "{") {
    return flowMap(c, depth);
  }
  if (isQuoteChar(ch)) {
    const q = readQuoted(c.s, c.i, c.no);
    c.i = q.end;
    return q.value;
  }
  return resolvePlain(flowPlain(c), c.no, c.st);
}

function parseFlowDoc(src: string, no: number, st: St): unknown {
  const c: FC = { s: src, i: 0, no: no, st: st };
  const v = flowValue(c, 0);
  fskip(c);
  if (c.i < c.s.length) {
    return fail("flowExtra", no, c.s.slice(c.i, c.i + 20));
  }
  return v;
}

function flowBalanced(s: string): boolean {
  let depth = 0;
  let inS = false;
  let inD = false;
  for (let i = 0; i < s.length; i += 1) {
    const c = s.charAt(i);
    const prev = i > 0 ? s.charAt(i - 1) : " ";
    if (inD) {
      if (c === "\\") {
        i += 1;
      } else if (c === "\"") {
        inD = false;
      }
    } else if (inS) {
      if (c === "'") {
        if (s.charAt(i + 1) === "'") {
          i += 1;
        } else {
          inS = false;
        }
      }
    } else if (c === "\"" && " \t[{,:".includes(prev)) {
      inD = true;
    } else if (c === "'" && " \t[{,:".includes(prev)) {
      inS = true;
    } else if (c === "[" ? true : c === "{") {
      depth += 1;
    } else if (c === "]" ? true : c === "}") {
      depth -= 1;
    }
  }
  return depth <= 0 && !inS && !inD;
}

/* ---------- Block structure ---------- */

function cur(st: St): Ln {
  return st.lines[st.pos] ?? NO_LN;
}

function skipBlank(st: St): void {
  while (st.pos < st.lines.length && cur(st).blank) {
    st.pos += 1;
  }
}

function isSeqItem(text: string): boolean {
  return text === "-" ? true : text.startsWith("- ");
}

function keyColonEnds(text: string, i: number): boolean {
  const n = text.charAt(i + 1);
  return n === "" ? true : " \t".includes(n);
}

function findKeyColon(text: string): number {
  const first = text.charAt(0);
  if (first === "[") {
    return -1;
  }
  if (first === "{") {
    return -1;
  }
  if (isQuoteChar(first)) {
    const end = scanQuoteEnd(text, 0);
    if (end < 0) {
      return -1;
    }
    let j = end + 1;
    while (j < text.length && text.charAt(j) === " ") {
      j += 1;
    }
    if (text.charAt(j) === ":" && keyColonEnds(text, j)) {
      return j;
    }
    return -1;
  }
  for (let i = 0; i < text.length; i += 1) {
    if (text.charAt(i) === ":" && keyColonEnds(text, i)) {
      return i;
    }
  }
  return -1;
}

function parseKey(raw: string, no: number): string {
  const first = raw.charAt(0);
  if (isQuoteChar(first)) {
    return readQuoted(raw, 0, no).value;
  }
  if (first === "?" && (raw.length === 1 ? true : raw.charAt(1) === " ")) {
    return fail("unsupportedKey", no, "");
  }
  if (isNodeProp(first)) {
    return fail("unsupportedProp", no, raw.slice(0, 20));
  }
  return raw;
}

function foldLines(lines: string[]): string {
  let out = "";
  for (let i = 0; i < lines.length; i += 1) {
    const now = lines[i] ?? "";
    if (i === 0) {
      out = now;
      continue;
    }
    const prev = lines[i - 1] ?? "";
    if (now === "") {
      out += "\n";
    } else if (prev === "") {
      out += now;
    } else if (" \t".includes(now.charAt(0)) || " \t".includes(prev.charAt(0))) {
      out += "\n" + now;
    } else {
      out += " " + now;
    }
  }
  return out;
}

function parseBlockScalar(header: string, parentIndent: number, no: number, st: St): string {
  const literal = header.charAt(0) === PIPE;
  const flags = header.slice(1).trim();
  let chomp = "clip";
  for (let i = 0; i < flags.length; i += 1) {
    const f = flags.charAt(i);
    if (f === "-") {
      chomp = "strip";
    } else if (f === "+") {
      chomp = "keep";
    } else {
      return fail("blockIndicator", no, header.slice(0, 12));
    }
  }
  const body: string[] = [];
  let blockIndent = -1;
  while (st.pos < st.lines.length) {
    const ln = cur(st);
    if (ln.raw.trim() === "") {
      body.push("");
      st.pos += 1;
      continue;
    }
    if (blockIndent < 0) {
      if (ln.indent <= parentIndent) {
        break;
      }
      blockIndent = ln.indent;
    }
    if (ln.indent < blockIndent) {
      break;
    }
    body.push(ln.raw.slice(blockIndent));
    st.pos += 1;
  }
  let end = body.length;
  while (end > 0 && (body[end - 1] ?? "") === "") {
    end -= 1;
  }
  const trailing = body.length - end;
  const content = body.slice(0, end);
  if (content.length === 0) {
    return chomp === "keep" ? "\n".repeat(trailing) : "";
  }
  const text = literal ? content.join("\n") : foldLines(content);
  if (chomp === "strip") {
    return text;
  }
  if (chomp === "clip") {
    return text + "\n";
  }
  return text + "\n".repeat(1 + trailing);
}

function collectFlow(first: string, st: St, no: number): string {
  let src = first;
  for (;;) {
    if (flowBalanced(src)) {
      return src;
    }
    if (st.pos >= st.lines.length) {
      return fail("flowUnclosed", no, "");
    }
    const ln = cur(st);
    st.pos += 1;
    if (!ln.blank) {
      src += " " + ln.text;
    }
  }
}

function checkContinuation(parentIndent: number, st: St): void {
  let p = st.pos;
  while (p < st.lines.length && (st.lines[p] ?? NO_LN).blank) {
    p += 1;
  }
  if (p < st.lines.length) {
    const nx = st.lines[p] ?? NO_LN;
    if (nx.indent > parentIndent) {
      fail("multiline", nx.no, "");
    }
  }
}

function parseNodeText(rest: string, parentIndent: number, no: number, st: St): unknown {
  const first = rest.charAt(0);
  if (isNodeProp(first)) {
    return fail("unsupportedProp", no, rest.slice(0, 20));
  }
  if (first === PIPE ? true : first === ">") {
    return parseBlockScalar(rest, parentIndent, no, st);
  }
  if (first === "[" ? true : first === "{") {
    const src = collectFlow(rest, st, no);
    return parseFlowDoc(src, no, st);
  }
  let value: unknown = null;
  if (isQuoteChar(first)) {
    const q = readQuoted(rest, 0, no);
    const tail = rest.slice(q.end).trim();
    if (tail !== "") {
      return fail("afterQuote", no, tail.slice(0, 20));
    }
    value = q.value;
  } else {
    value = resolvePlain(rest, no, st);
  }
  checkContinuation(parentIndent, st);
  return value;
}

function parseMapValue(rest: string, indent: number, no: number, st: St): unknown {
  if (rest === "") {
    skipBlank(st);
    if (st.pos >= st.lines.length) {
      return null;
    }
    const nx = cur(st);
    if (nx.indent > indent) {
      return parseBlock(indent + 1, st);
    }
    if (nx.indent === indent && isSeqItem(nx.text)) {
      return parseSeq(indent, st);
    }
    return null;
  }
  return parseNodeText(rest, indent, no, st);
}

function parseMap(indent: number, st: St): unknown {
  const out = Object.create(null) as Record<string, unknown>;
  for (;;) {
    skipBlank(st);
    if (st.pos >= st.lines.length) {
      break;
    }
    const ln = cur(st);
    if (ln.indent < indent) {
      break;
    }
    if (ln.tab) {
      return fail("tab", ln.no, "");
    }
    if (ln.indent > indent) {
      return fail("indent", ln.no, "");
    }
    const col = findKeyColon(ln.text);
    if (col < 0) {
      return fail("expectedKey", ln.no, ln.text.slice(0, 30));
    }
    const key = parseKey(ln.text.slice(0, col).trim(), ln.no);
    const rest = ln.text.slice(col + 1).trim();
    st.pos += 1;
    const val = parseMapValue(rest, indent, ln.no, st);
    setKey(out, key, val, ln.no, st);
  }
  return out;
}

function parseSeq(indent: number, st: St): unknown {
  const out: unknown[] = [];
  for (;;) {
    skipBlank(st);
    if (st.pos >= st.lines.length) {
      break;
    }
    const ln = cur(st);
    if (ln.indent < indent) {
      break;
    }
    if (ln.tab) {
      return fail("tab", ln.no, "");
    }
    if (ln.indent > indent) {
      return fail("indent", ln.no, "");
    }
    if (!isSeqItem(ln.text)) {
      break;
    }
    const after = ln.text.slice(1);
    let sp = 0;
    while (after.charAt(sp) === " " ? true : after.charAt(sp) === "\t") {
      sp += 1;
    }
    const rest = after.slice(sp);
    if (rest === "") {
      st.pos += 1;
      skipBlank(st);
      if (st.pos < st.lines.length && cur(st).indent > indent) {
        out.push(parseBlock(indent + 1, st));
      } else {
        out.push(null);
      }
      continue;
    }
    st.lines[st.pos] = {
      no: ln.no,
      indent: ln.indent + 1 + sp,
      raw: ln.raw,
      text: rest,
      blank: false,
      tab: false,
    };
    out.push(parseBlock(indent + 1, st));
  }
  return out;
}

function parseBlock(minIndent: number, st: St): unknown {
  skipBlank(st);
  if (st.pos >= st.lines.length) {
    return null;
  }
  const ln = cur(st);
  if (ln.indent < minIndent) {
    return null;
  }
  if (ln.tab) {
    return fail("tab", ln.no, "");
  }
  st.depth += 1;
  if (st.depth > MAX_DEPTH) {
    return fail("tooDeep", ln.no, "");
  }
  let result: unknown = null;
  if (isSeqItem(ln.text)) {
    result = parseSeq(ln.indent, st);
  } else if (findKeyColon(ln.text) >= 0) {
    result = parseMap(ln.indent, st);
  } else {
    st.pos += 1;
    result = parseNodeText(ln.text, minIndent - 1, ln.no, st);
  }
  st.depth -= 1;
  return result;
}

function prepare(text: string, st: St): void {
  const src = text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const raw = src.split("\n");
  let started = false;
  for (let i = 0; i < raw.length; i += 1) {
    const ln = makeLine(raw[i] ?? "", i + 1);
    if (ln.indent === 0 && !ln.blank) {
      if (!started && ln.text.charAt(0) === "%") {
        continue;
      }
      if (ln.text === "---") {
        if (!started) {
          started = true;
          continue;
        }
        let more = false;
        for (let j = i + 1; j < raw.length; j += 1) {
          if (stripComment(raw[j] ?? "").trim() !== "") {
            more = true;
            break;
          }
        }
        if (more) {
          st.warnings.push({ code: "secondDoc", line: ln.no, detail: "" });
        }
        break;
      }
      if (ln.text === "...") {
        break;
      }
    }
    if (!ln.blank) {
      started = true;
    }
    st.lines.push(ln);
  }
}

interface YamlResult {
  ok: boolean;
  value: unknown;
  notes: Note[];
  error: Note;
}

function parseYaml(text: string): YamlResult {
  const st: St = { warnings: [], lines: [], pos: 0, depth: 0 };
  try {
    prepare(text, st);
    skipBlank(st);
    if (st.pos >= st.lines.length) {
      return { ok: true, value: null, notes: st.warnings, error: NO_NOTE };
    }
    const value = parseBlock(0, st);
    skipBlank(st);
    if (st.pos < st.lines.length) {
      const ln = cur(st);
      return fail("unexpected", ln.no, ln.text.slice(0, 30));
    }
    return { ok: true, value: value, notes: st.warnings, error: NO_NOTE };
  } catch (e) {
    const err = e as Partial<Note> & { isYaml?: boolean };
    if (err.isYaml === true) {
      return {
        ok: false,
        value: null,
        notes: st.warnings,
        error: { code: err.code ?? "unknown", line: err.line ?? 0, detail: err.detail ?? "" },
      };
    }
    return {
      ok: false,
      value: null,
      notes: st.warnings,
      error: { code: "unknown", line: 0, detail: e instanceof Error ? e.message : "" },
    };
  }
}

/* ---------- Helpers for results ---------- */

function walk(v: unknown, s: Stats): void {
  if (Array.isArray(v)) {
    s.lists += 1;
    v.forEach(function (item: unknown) {
      walk(item, s);
    });
  } else if (v !== null && typeof v === "object") {
    s.maps += 1;
    const o = v as Record<string, unknown>;
    Object.keys(o).forEach(function (k) {
      walk(o[k], s);
    });
  } else {
    s.values += 1;
  }
}

export function countNodes(v: unknown): Stats {
  const s: Stats = { maps: 0, lists: 0, values: 0 };
  walk(v, s);
  return s;
}

export function sortDeep(v: unknown): unknown {
  if (Array.isArray(v)) {
    return v.map(function (item: unknown) {
      return sortDeep(item);
    });
  }
  if (v !== null && typeof v === "object") {
    const src = v as Record<string, unknown>;
    const out = Object.create(null) as Record<string, unknown>;
    Object.keys(src)
      .sort()
      .forEach(function (k) {
        out[k] = sortDeep(src[k]);
      });
    return out;
  }
  return v;
}

function failResult(error: Note, notes: Note[]): ConvResult {
  return { ok: false, empty: false, out: "", error: error, notes: notes, stats: NO_STATS };
}

/* ---------- YAML to JSON ---------- */

export function yamlToJson(text: string, indentId: string, sort: boolean): ConvResult {
  if (text.trim() === "") {
    return EMPTY_RESULT;
  }
  const r = parseYaml(text);
  if (!r.ok) {
    return failResult(r.error, r.notes);
  }
  try {
    const v = sort ? sortDeep(r.value) : r.value;
    const space = indentId === "min" ? undefined : indentId === "tab" ? "\t" : indentId === "4" ? 4 : 2;
    const out = JSON.stringify(v, null, space) ?? "null";
    return { ok: true, empty: false, out: out, error: NO_NOTE, notes: r.notes, stats: countNodes(v) };
  } catch (e) {
    return failResult({ code: "unknown", line: 0, detail: e instanceof Error ? e.message : "" }, r.notes);
  }
}

/* ---------- JSON to YAML ---------- */

const RESERVED = ["null", "~", "true", "false", "yes", "no", "on", "off", "y", "n"];
const INDICATORS = "-?:,[]{}#&*!" + PIPE + ">'\"%@\u0060";

function needsQuote(s: string): boolean {
  if (s === "") {
    return true;
  }
  if (s !== s.trim()) {
    return true;
  }
  if (RESERVED.includes(s.toLowerCase())) {
    return true;
  }
  const first = s.charAt(0);
  if (INDICATORS.includes(first)) {
    return true;
  }
  if (isDigit(first)) {
    return true;
  }
  if (first === "+") {
    return true;
  }
  if (first === ".") {
    return true;
  }
  if (s.includes(": ")) {
    return true;
  }
  if (s.includes(" #")) {
    return true;
  }
  if (s.endsWith(":")) {
    return true;
  }
  for (let i = 0; i < s.length; i += 1) {
    const code = s.charCodeAt(i);
    if (code < 32) {
      return true;
    }
    if (code === 127 ? true : code === 0x85 ? true : code === 0x2028 ? true : code === 0x2029 ? true : code === 0xfeff) {
      return true;
    }
  }
  return false;
}

function quoteText(s: string): string {
  if (!needsQuote(s)) {
    return s;
  }
  return JSON.stringify(s)
    .split("\u2028")
    .join("\\u2028")
    .split("\u2029")
    .join("\\u2029")
    .split("\u0085")
    .join("\\u0085");
}

function isContainer(v: unknown): boolean {
  return v !== null && typeof v === "object";
}

function isEmptyContainer(v: unknown): boolean {
  if (Array.isArray(v)) {
    return v.length === 0;
  }
  if (isContainer(v)) {
    return Object.keys(v as Record<string, unknown>).length === 0;
  }
  return false;
}

function inlineText(v: unknown): string {
  if (v === null) {
    return "null";
  }
  if (Array.isArray(v)) {
    return "[]";
  }
  if (typeof v === "object") {
    return "{}";
  }
  if (typeof v === "string") {
    return quoteText(v);
  }
  if (typeof v === "number") {
    return Number.isFinite(v) ? String(v) : "null";
  }
  if (typeof v === "boolean") {
    return v ? "true" : "false";
  }
  return "null";
}

function emitBlock(v: unknown, pad: string, unit: number, sort: boolean): string[] {
  const lines: string[] = [];
  const unitStr = " ".repeat(unit);
  const seqPrefix = "-" + " ".repeat(unit - 1);
  if (Array.isArray(v)) {
    v.forEach(function (item: unknown) {
      if (isContainer(item) && !isEmptyContainer(item)) {
        const sub = emitBlock(item, pad + unitStr, unit, sort);
        sub.forEach(function (l: string, i: number) {
          lines.push(i === 0 ? pad + seqPrefix + l.slice(pad.length + unit) : l);
        });
      } else {
        lines.push(pad + "- " + inlineText(item));
      }
    });
    return lines;
  }
  const obj = v as Record<string, unknown>;
  const keys = sort ? Object.keys(obj).sort() : Object.keys(obj);
  keys.forEach(function (k) {
    const val = obj[k];
    const kt = quoteText(k);
    if (isContainer(val) && !isEmptyContainer(val)) {
      lines.push(pad + kt + ":");
      emitBlock(val, pad + unitStr, unit, sort).forEach(function (l: string) {
        lines.push(l);
      });
    } else {
      lines.push(pad + kt + ": " + inlineText(val));
    }
  });
  return lines;
}

export function jsonToYaml(text: string, indentId: string, sort: boolean): ConvResult {
  if (text.trim() === "") {
    return EMPTY_RESULT;
  }
  let value: unknown = null;
  try {
    value = JSON.parse(text.replace(/^\uFEFF/, ""));
  } catch (e) {
    return failResult({ code: "jsonError", line: 0, detail: e instanceof Error ? e.message : "" }, []);
  }
  try {
    const unit = indentId === "4" ? 4 : 2;
    const out =
      isContainer(value) && !isEmptyContainer(value)
        ? emitBlock(value, "", unit, sort).join("\n")
        : inlineText(value);
    return { ok: true, empty: false, out: out, error: NO_NOTE, notes: [], stats: countNodes(value) };
  } catch (e) {
    return failResult({ code: "unknown", line: 0, detail: e instanceof Error ? e.message : "" }, []);
  }
}
