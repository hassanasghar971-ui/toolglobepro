export const MAX_CHARS = 300000;
export const MAX_FILE_BYTES = 2000000;
export const MAX_CUSTOM_WORDS = 200;
export const PREVIEW_CHARS = 20000;
export const SETTINGS_KEY = "tgp-redact-settings";

export const KINDS = [
  { id: "email", label: "Email addresses", token: "EMAIL" },
  { id: "phone", label: "Phone numbers", token: "PHONE" },
  { id: "card", label: "Card numbers", token: "CARD" },
  { id: "ssn", label: "US SSN", token: "SSN" },
  { id: "iban", label: "IBAN", token: "IBAN" },
  { id: "ip", label: "IPv4 addresses", token: "IP" },
  { id: "url", label: "URLs and links", token: "URL" },
  { id: "handle", label: "@handles", token: "HANDLE" },
] as const;

export const DEFAULT_KINDS: string[] = ["email", "phone", "card", "ssn", "iban", "ip", "url"];

export const STYLES = [
  { id: "label", name: "Label  [EMAIL]" },
  { id: "numbered", name: "Numbered  [EMAIL_1]" },
  { id: "block", name: "Black blocks" },
  { id: "star", name: "Stars  ****" },
  { id: "partial", name: "Partial  (keep last 4)" },
] as const;

export const EXAMPLE_TEXT = [
  "Hi team,",
  "",
  "Please contact Jane Miller at jane.miller@example.com or +1 (415) 555-0132 about invoice 4417.",
  "She paid with card 4111 1111 1111 1111 (test number).",
  "Her SSN on file is 123-45-6789 and her IBAN is GB82 WEST 1234 5698 7654 32.",
  "The server is 192.168.10.25 and the dashboard is https://intranet.example.com/reports?id=8841.",
  "Follow @janemiller for updates.",
].join("\n");

export const EXAMPLE_CUSTOM = "Jane Miller";

export type Finding = {
  kind: string;
  start: number;
  end: number;
  text: string;
  placeholder: string;
};

export type RedactOptions = {
  kinds: string[];
  style: string;
  customWords: string;
  ignoreCase: boolean;
  wholeWord: boolean;
  ignore: string[];
};

export type RedactResult = {
  output: string;
  findings: Finding[];
  counts: Record<string, number>;
  total: number;
};

export type Segment = {
  text: string;
  hit: boolean;
  kind: string;
};

type Raw = {
  kind: string;
  start: number;
  end: number;
  text: string;
};

const PRIORITY = ["custom", "card", "ssn", "iban", "email", "url", "ip", "phone", "handle"];
const LOCAL_CHAR = /[A-Za-z0-9._%+\-]/;
const DOMAIN_CHAR = /[A-Za-z0-9.\-]/;
const SEPARATORS = " .-@/:_()+,\u00a0";
const URL_TRAIL = ".,;:!?'\"]}>";

export function kindLabel(id: string) {
  const k = KINDS.find((x) => x.id === id);
  if (k) {
    return k.label;
  }
  return id === "custom" ? "Custom words" : id;
}

export function kindToken(id: string) {
  const k = KINDS.find((x) => x.id === id);
  if (k) {
    return k.token;
  }
  return "REDACTED";
}

function isWordChar(ch: string) {
  return ch.length > 0 && /[A-Za-z0-9_]/.test(ch);
}

function isDigit(ch: string) {
  return ch.length > 0 && ch >= "0" && ch <= "9";
}

function edgeOk(input: string, start: number, end: number) {
  if (isWordChar(input.charAt(start - 1))) {
    return false;
  }
  if (isWordChar(input.charAt(end))) {
    return false;
  }
  return true;
}

function countChar(text: string, ch: string) {
  let n = 0;
  for (let i = 0; i < text.length; i += 1) {
    if (text.charAt(i) === ch) {
      n += 1;
    }
  }
  return n;
}

export function luhnOk(digits: string) {
  let sum = 0;
  let dbl = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let n = digits.charCodeAt(i) - 48;
    if (dbl) {
      n *= 2;
      if (n > 9) {
        n -= 9;
      }
    }
    sum += n;
    dbl = !dbl;
  }
  return sum % 10 === 0;
}

export function ibanOk(raw: string) {
  const s = raw.replace(/ /g, "");
  if (s.length < 15) {
    return false;
  }
  if (s.length > 34) {
    return false;
  }
  const moved = s.slice(4) + s.slice(0, 4);
  let rem = 0;
  for (let i = 0; i < moved.length; i += 1) {
    const c = moved.charCodeAt(i);
    const val = c >= 65 ? c - 55 : c - 48;
    rem = val > 9 ? (rem * 100 + val) % 97 : (rem * 10 + val) % 97;
  }
  return rem === 1;
}

function scanRegex(
  out: Raw[],
  input: string,
  re: RegExp,
  kind: string,
  check: (text: string, start: number) => string,
) {
  re.lastIndex = 0;
  let m = re.exec(input);
  while (m !== null) {
    const raw = m[0] ?? "";
    const start = m.index;
    if (raw.length === 0) {
      re.lastIndex += 1;
    } else {
      const accepted = check(raw, start);
      if (accepted.length > 0) {
        out.push({ kind, start, end: start + accepted.length, text: accepted });
      }
    }
    m = re.exec(input);
  }
}

function findEmails(out: Raw[], input: string) {
  let at = input.indexOf("@");
  while (at !== -1) {
    let s = at;
    while (s > 0 && LOCAL_CHAR.test(input.charAt(s - 1))) {
      s -= 1;
    }
    if (at - s > 64) {
      s = at - 64;
    }
    while (s < at && input.charAt(s) === ".") {
      s += 1;
    }
    let e = at + 1;
    while (e < input.length && DOMAIN_CHAR.test(input.charAt(e))) {
      e += 1;
    }
    while (e > at + 1 && ".-".includes(input.charAt(e - 1))) {
      e -= 1;
    }
    const domain = input.slice(at + 1, e);
    const dot = domain.lastIndexOf(".");
    const tld = dot === -1 ? "" : domain.slice(dot + 1);
    let good = s < at && dot > 0 && /^[A-Za-z]{2,}$/.test(tld);
    if (good && domain.indexOf("..") !== -1) {
      good = false;
    }
    if (good && (domain.charAt(0) === "." || domain.charAt(0) === "-")) {
      good = false;
    }
    if (good) {
      out.push({ kind: "email", start: s, end: e, text: input.slice(s, e) });
    }
    at = input.indexOf("@", at + 1);
  }
}

function findCustom(out: Raw[], input: string, customWords: string, ignoreCase: boolean, wholeWord: boolean) {
  const words: string[] = [];
  const lines = customWords.split("\n");
  for (const line of lines) {
    const w = line.trim();
    if (w.length > 0 && !words.includes(w) && words.length < MAX_CUSTOM_WORDS) {
      words.push(w);
    }
  }
  if (words.length === 0) {
    return;
  }
  const lower = input.toLowerCase();
  const fold = ignoreCase && lower.length === input.length;
  const hay = fold ? lower : input;
  for (const w of words) {
    const needle = fold ? w.toLowerCase() : w;
    if (needle.length === 0) {
      continue;
    }
    let idx = hay.indexOf(needle);
    while (idx !== -1) {
      const end = idx + needle.length;
      const okLeft = wholeWord ? !isWordChar(input.charAt(idx - 1)) : true;
      const okRight = wholeWord ? !isWordChar(input.charAt(end)) : true;
      if (okLeft && okRight) {
        out.push({ kind: "custom", start: idx, end, text: input.slice(idx, end) });
      }
      idx = hay.indexOf(needle, end);
    }
  }
}

function trimUrl(text: string) {
  let t = text;
  let changed = true;
  while (changed && t.length > 0) {
    changed = false;
    const last = t.charAt(t.length - 1);
    if (URL_TRAIL.includes(last)) {
      t = t.slice(0, -1);
      changed = true;
    } else if (last === ")" && countChar(t, ")") > countChar(t, "(")) {
      t = t.slice(0, -1);
      changed = true;
    }
  }
  return t.length > 7 ? t : "";
}

function findAll(input: string, kinds: string[], customWords: string, ignoreCase: boolean, wholeWord: boolean) {
  const all: Raw[] = [];
  const on = (id: string) => kinds.includes(id);

  findCustom(all, input, customWords, ignoreCase, wholeWord);

  if (on("card")) {
    scanRegex(all, input, /\d(?:[ -]?\d){12,18}/g, "card", (text, start) => {
      if (!edgeOk(input, start, start + text.length)) {
        return "";
      }
      const digits = text.replace(/\D/g, "");
      if (digits.length < 13) {
        return "";
      }
      if (digits.length > 19) {
        return "";
      }
      if (/^(\d)\1+$/.test(digits)) {
        return "";
      }
      return luhnOk(digits) ? text : "";
    });
  }

  if (on("ssn")) {
    scanRegex(all, input, /\d{3}-\d{2}-\d{4}/g, "ssn", (text, start) => {
      if (!edgeOk(input, start, start + text.length)) {
        return "";
      }
      if (input.charAt(start - 1) === "-") {
        return "";
      }
      const area = text.slice(0, 3);
      const grp = text.slice(4, 6);
      const ser = text.slice(7);
      if (area === "000" || area === "666" || area.charAt(0) === "9") {
        return "";
      }
      if (grp === "00" || ser === "0000") {
        return "";
      }
      return text;
    });
  }

  if (on("iban")) {
    scanRegex(all, input, /[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){2,7}(?: ?[A-Z0-9]{1,3})?/g, "iban", (text, start) => {
      let cand = text;
      let tries = 0;
      while (cand.length >= 15 && tries < 4) {
        if (edgeOk(input, start, start + cand.length) && ibanOk(cand)) {
          return cand;
        }
        const sp = cand.lastIndexOf(" ");
        if (sp === -1) {
          return "";
        }
        cand = cand.slice(0, sp);
        tries += 1;
      }
      return "";
    });
  }

  if (on("email")) {
    findEmails(all, input);
  }

  if (on("url")) {
    scanRegex(all, input, /https?:\/\/[^\s<>"]+/gi, "url", (text) => trimUrl(text));
    scanRegex(all, input, /www\.[^\s<>"]+/gi, "url", (text, start) => {
      if (isWordChar(input.charAt(start - 1))) {
        return "";
      }
      return trimUrl(text);
    });
  }

  if (on("ip")) {
    scanRegex(all, input, /\d{1,3}(?:\.\d{1,3}){3}/g, "ip", (text, start) => {
      if (!edgeOk(input, start, start + text.length)) {
        return "";
      }
      const after = input.charAt(start + text.length);
      if (after === "." && isDigit(input.charAt(start + text.length + 1))) {
        return "";
      }
      const before = input.charAt(start - 1);
      if (before === "." && isDigit(input.charAt(start - 2))) {
        return "";
      }
      const parts = text.split(".");
      for (let i = 0; i < parts.length; i += 1) {
        const n = Number(parts[i]);
        if (!(n <= 255)) {
          return "";
        }
      }
      return text;
    });
  }

  if (on("phone")) {
    scanRegex(all, input, /\+?\(?\d[\d ().\-]{7,20}\d/g, "phone", (text, start) => {
      if (isWordChar(input.charAt(start - 1))) {
        return "";
      }
      if (isDigit(input.charAt(start + text.length))) {
        return "";
      }
      const digits = text.replace(/\D/g, "");
      const plus = text.charAt(0) === "+";
      if (digits.length > 15) {
        return "";
      }
      if (digits.length < (plus ? 8 : 10)) {
        return "";
      }
      if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(text)) {
        return "";
      }
      if (/^\(?\d{4}[-.]\d{1,2}[-.]\d{1,2}/.test(text)) {
        return "";
      }
      return text;
    });
  }

  if (on("handle")) {
    scanRegex(all, input, /@[A-Za-z0-9_.]{2,30}/g, "handle", (text, start) => {
      const before = input.charAt(start - 1);
      if (isWordChar(before)) {
        return "";
      }
      if (before === ".") {
        return "";
      }
      let t = text;
      while (t.length > 0 && t.charAt(t.length - 1) === ".") {
        t = t.slice(0, -1);
      }
      return t.length >= 3 ? t : "";
    });
  }

  all.sort((a, b) => {
    if (a.start !== b.start) {
      return a.start - b.start;
    }
    const la = a.end - a.start;
    const lb = b.end - b.start;
    if (la !== lb) {
      return lb - la;
    }
    return PRIORITY.indexOf(a.kind) - PRIORITY.indexOf(b.kind);
  });

  const kept: Raw[] = [];
  let lastEnd = 0;
  for (const r of all) {
    if (r.start >= lastEnd) {
      kept.push(r);
      lastEnd = r.end;
    }
  }
  return kept;
}

function maskPartial(kind: string, text: string) {
  if (kind === "email") {
    const at = text.indexOf("@");
    if (at > 0) {
      const local = text.slice(0, at);
      return local.charAt(0) + "*".repeat(Math.max(local.length - 1, 2)) + text.slice(at);
    }
  }
  let total = 0;
  for (let i = 0; i < text.length; i += 1) {
    if (!SEPARATORS.includes(text.charAt(i))) {
      total += 1;
    }
  }
  const keep = total >= 8 ? 4 : 0;
  const parts: string[] = [];
  let seen = 0;
  for (let i = text.length - 1; i >= 0; i -= 1) {
    const ch = text.charAt(i);
    if (SEPARATORS.includes(ch)) {
      parts.push(ch);
    } else {
      seen += 1;
      parts.push(seen <= keep ? ch : "*");
    }
  }
  return parts.reverse().join("");
}

function makePlaceholder(
  kind: string,
  text: string,
  style: string,
  numbers: Record<string, number>,
  counters: Record<string, number>,
) {
  const token = kindToken(kind);
  if (style === "numbered") {
    const key = kind + ":" + text.toLowerCase();
    const existing = numbers[key];
    if (existing !== undefined) {
      return "[" + token + "_" + String(existing) + "]";
    }
    const next = (counters[kind] ?? 0) + 1;
    counters[kind] = next;
    numbers[key] = next;
    return "[" + token + "_" + String(next) + "]";
  }
  if (style === "block") {
    return text.replace(/\S/g, "\u2588");
  }
  if (style === "star") {
    return text.replace(/\S/g, "*");
  }
  if (style === "partial") {
    return maskPartial(kind, text);
  }
  return "[" + token + "]";
}

export function redactText(input: string, opts: RedactOptions): RedactResult {
  const raws = findAll(input, opts.kinds, opts.customWords, opts.ignoreCase, opts.wholeWord);
  const findings: Finding[] = [];
  const numbers: Record<string, number> = {};
  const counters: Record<string, number> = {};
  const counts: Record<string, number> = {};
  const parts: string[] = [];
  let pos = 0;
  for (const r of raws) {
    if (opts.ignore.includes(r.text)) {
      continue;
    }
    const placeholder = makePlaceholder(r.kind, r.text, opts.style, numbers, counters);
    parts.push(input.slice(pos, r.start));
    parts.push(placeholder);
    pos = r.end;
    findings.push({ kind: r.kind, start: r.start, end: r.end, text: r.text, placeholder });
    counts[r.kind] = (counts[r.kind] ?? 0) + 1;
  }
  parts.push(input.slice(pos));
  return { output: parts.join(""), findings, counts, total: findings.length };
}

export function buildSegments(input: string, findings: Finding[], limit: number) {
  const segs: Segment[] = [];
  const cap = Math.min(limit, input.length);
  let pos = 0;
  for (const f of findings) {
    if (f.start >= cap) {
      break;
    }
    if (f.start > pos) {
      segs.push({ text: input.slice(pos, f.start), hit: false, kind: "" });
    }
    const end = Math.min(f.end, cap);
    segs.push({ text: input.slice(f.start, end), hit: true, kind: f.kind });
    pos = end;
  }
  if (pos < cap) {
    segs.push({ text: input.slice(pos, cap), hit: false, kind: "" });
  }
  return segs;
}

function csvCell(value: string) {
  let v = value;
  if (v.length > 0 && "=+-@".includes(v.charAt(0))) {
    v = "'" + v;
  }
  if (/[",\r\n]/.test(v)) {
    return "\"" + v.replace(/"/g, "\"\"") + "\"";
  }
  return v;
}

export function buildCsv(findings: Finding[]) {
  const rows: string[] = ["kind,start,length,placeholder"];
  for (const f of findings) {
    rows.push([f.kind, String(f.start), String(f.end - f.start), csvCell(f.placeholder)].join(","));
  }
  return rows.join("\r\n") + "\r\n";
}

export function buildReportJson(result: RedactResult, style: string) {
  const items = result.findings.map((f) => ({
    kind: f.kind,
    start: f.start,
    length: f.end - f.start,
    placeholder: f.placeholder,
  }));
  return JSON.stringify(
    {
      tool: "ToolGlobe Pro Text Redactor",
      generatedAt: new Date().toISOString(),
      style,
      total: result.total,
      counts: result.counts,
      note: "Original values are not included in this report.",
      items,
    },
    null,
    2,
  );
}
