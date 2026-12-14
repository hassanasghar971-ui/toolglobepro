/* HTML entity engine: pure functions for encoding and decoding character references. */

export interface EntityDef {
  name: string;
  cp: number;
  ch: string;
  group: string;
}

export const MAX_CHARS = 500000;

export const GROUP_IDS = ["core", "space", "typo", "money", "symbol", "math", "arrow", "latin"];
export const SCOPES = ["text", "basic", "nonascii", "all"];
export const STYLES = ["named", "decimal", "hex"];

const RAW: [string, number, string][] = [
  ["amp", 0x26, "core"],
  ["lt", 0x3c, "core"],
  ["gt", 0x3e, "core"],
  ["quot", 0x22, "core"],
  ["apos", 0x27, "core"],
  ["nbsp", 0xa0, "space"],
  ["ensp", 0x2002, "space"],
  ["emsp", 0x2003, "space"],
  ["thinsp", 0x2009, "space"],
  ["shy", 0xad, "space"],
  ["zwnj", 0x200c, "space"],
  ["zwj", 0x200d, "space"],
  ["ndash", 0x2013, "typo"],
  ["mdash", 0x2014, "typo"],
  ["lsquo", 0x2018, "typo"],
  ["rsquo", 0x2019, "typo"],
  ["ldquo", 0x201c, "typo"],
  ["rdquo", 0x201d, "typo"],
  ["hellip", 0x2026, "typo"],
  ["bull", 0x2022, "typo"],
  ["middot", 0xb7, "typo"],
  ["laquo", 0xab, "typo"],
  ["raquo", 0xbb, "typo"],
  ["sect", 0xa7, "typo"],
  ["para", 0xb6, "typo"],
  ["dagger", 0x2020, "typo"],
  ["cent", 0xa2, "money"],
  ["pound", 0xa3, "money"],
  ["euro", 0x20ac, "money"],
  ["yen", 0xa5, "money"],
  ["curren", 0xa4, "money"],
  ["copy", 0xa9, "symbol"],
  ["reg", 0xae, "symbol"],
  ["trade", 0x2122, "symbol"],
  ["deg", 0xb0, "symbol"],
  ["plusmn", 0xb1, "symbol"],
  ["micro", 0xb5, "symbol"],
  ["hearts", 0x2665, "symbol"],
  ["spades", 0x2660, "symbol"],
  ["clubs", 0x2663, "symbol"],
  ["diams", 0x2666, "symbol"],
  ["times", 0xd7, "math"],
  ["divide", 0xf7, "math"],
  ["minus", 0x2212, "math"],
  ["ne", 0x2260, "math"],
  ["le", 0x2264, "math"],
  ["ge", 0x2265, "math"],
  ["asymp", 0x2248, "math"],
  ["infin", 0x221e, "math"],
  ["sum", 0x2211, "math"],
  ["radic", 0x221a, "math"],
  ["frac12", 0xbd, "math"],
  ["frac14", 0xbc, "math"],
  ["frac34", 0xbe, "math"],
  ["sup2", 0xb2, "math"],
  ["sup3", 0xb3, "math"],
  ["larr", 0x2190, "arrow"],
  ["uarr", 0x2191, "arrow"],
  ["rarr", 0x2192, "arrow"],
  ["darr", 0x2193, "arrow"],
  ["harr", 0x2194, "arrow"],
  ["Agrave", 0xc0, "latin"],
  ["Aacute", 0xc1, "latin"],
  ["Auml", 0xc4, "latin"],
  ["Aring", 0xc5, "latin"],
  ["AElig", 0xc6, "latin"],
  ["Ccedil", 0xc7, "latin"],
  ["Eacute", 0xc9, "latin"],
  ["Ntilde", 0xd1, "latin"],
  ["Ouml", 0xd6, "latin"],
  ["Uuml", 0xdc, "latin"],
  ["agrave", 0xe0, "latin"],
  ["aacute", 0xe1, "latin"],
  ["acirc", 0xe2, "latin"],
  ["auml", 0xe4, "latin"],
  ["aring", 0xe5, "latin"],
  ["aelig", 0xe6, "latin"],
  ["ccedil", 0xe7, "latin"],
  ["egrave", 0xe8, "latin"],
  ["eacute", 0xe9, "latin"],
  ["ecirc", 0xea, "latin"],
  ["euml", 0xeb, "latin"],
  ["iacute", 0xed, "latin"],
  ["ntilde", 0xf1, "latin"],
  ["oacute", 0xf3, "latin"],
  ["ouml", 0xf6, "latin"],
  ["oslash", 0xf8, "latin"],
  ["uacute", 0xfa, "latin"],
  ["uuml", 0xfc, "latin"],
  ["szlig", 0xdf, "latin"],
];

export const ENTITIES: EntityDef[] = [];
const NAME_TO_CHAR = new Map<string, string>();
const CHAR_TO_NAME = new Map<string, string>();

RAW.forEach(function (r) {
  const ch = String.fromCodePoint(r[1]);
  ENTITIES.push({ name: r[0], cp: r[1], ch: ch, group: r[2] });
  NAME_TO_CHAR.set(r[0], ch);
  if (r[0] !== "apos") {
    CHAR_TO_NAME.set(ch, r[0]);
  }
});

const INVISIBLE_CPS = [0xa0, 0xad, 0x2002, 0x2003, 0x2009, 0x200c, 0x200d];

export function isInvisible(cp: number): boolean {
  return INVISIBLE_CPS.includes(cp);
}

export function entityNamed(e: EntityDef): string {
  return "&" + e.name + ";";
}

export function entityDec(e: EntityDef): string {
  return "&#" + e.cp + ";";
}

export function entityHex(e: EntityDef): string {
  return "&#x" + e.cp.toString(16).toUpperCase() + ";";
}

/* ---------- Encode ---------- */

export interface EncodeOptions {
  scope: string;
  style: string;
  upperHex: boolean;
}

export interface EncodeRow {
  ch: string;
  ent: string;
  count: number;
}

export interface EncodeResult {
  out: string;
  changed: number;
  total: number;
  rows: EncodeRow[];
}

const TEXT_CPS = [38, 60, 62];
const QUOTE_CPS = [34, 39];
const KEEP_CPS = [9, 10, 13, 32];

function shouldEncode(cp: number, scope: string): boolean {
  if (TEXT_CPS.includes(cp)) {
    return true;
  }
  if (scope === "text") {
    return false;
  }
  if (QUOTE_CPS.includes(cp)) {
    return true;
  }
  if (scope === "basic") {
    return false;
  }
  if (scope === "nonascii") {
    return cp > 127;
  }
  if (scope === "all") {
    return !KEEP_CPS.includes(cp);
  }
  return false;
}

function entityFor(cp: number, style: string, upperHex: boolean): string {
  if (style === "named") {
    const n = CHAR_TO_NAME.get(String.fromCodePoint(cp));
    if (n !== undefined) {
      return "&" + n + ";";
    }
    return "&#" + cp + ";";
  }
  if (style === "hex") {
    const h = cp.toString(16);
    return "&#x" + (upperHex ? h.toUpperCase() : h) + ";";
  }
  return "&#" + cp + ";";
}

export function encodeText(text: string, opt: EncodeOptions): EncodeResult {
  const parts: string[] = [];
  const seen = new Map<string, EncodeRow>();
  let changed = 0;
  let total = 0;
  let i = 0;
  while (i < text.length) {
    const cp = text.codePointAt(i) ?? 0;
    const ch = String.fromCodePoint(cp);
    i += ch.length;
    total += 1;
    if (shouldEncode(cp, opt.scope)) {
      const ent = entityFor(cp, opt.style, opt.upperHex);
      parts.push(ent);
      changed += 1;
      const row = seen.get(ch);
      if (row === undefined) {
        seen.set(ch, { ch: ch, ent: ent, count: 1 });
      } else {
        row.count += 1;
      }
    } else {
      parts.push(ch);
    }
  }
  return { out: parts.join(""), changed: changed, total: total, rows: Array.from(seen.values()) };
}

/* ---------- Decode ---------- */

export interface DecodeRow {
  src: string;
  ch: string;
  count: number;
}

export interface DecodeResult {
  out: string;
  decoded: number;
  passes: number;
  rows: DecodeRow[];
  unknown: string[];
  invalid: string[];
  remaining: number;
}

const ENTITY_RE = /&(#?[A-Za-z0-9]{1,32});/g;

const WIN1252 = [
  0x20ac, 0x81, 0x201a, 0x192, 0x201e, 0x2026, 0x2020, 0x2021, 0x2c6, 0x2030, 0x160, 0x2039, 0x152, 0x8d, 0x17d, 0x8f,
  0x90, 0x2018, 0x2019, 0x201c, 0x201d, 0x2022, 0x2013, 0x2014, 0x2dc, 0x2122, 0x161, 0x203a, 0x153, 0x9d, 0x17e, 0x178,
];

const DOM_CACHE = new Map<string, string>();

/* Ask the browser about a standard name that is not in the built-in list. */
function domLookup(name: string): string {
  const hit = DOM_CACHE.get(name);
  if (hit !== undefined) {
    return hit;
  }
  let result = "";
  try {
    if (typeof document !== "undefined") {
      const ta = document.createElement("textarea");
      const src = "&" + name + ";";
      ta.innerHTML = src;
      const v = ta.value;
      if (v !== src && (v === ";" || !v.endsWith(";"))) {
        result = v;
      }
    }
  } catch {
    result = "";
  }
  DOM_CACHE.set(name, result);
  return result;
}

function resolveName(name: string): string {
  const known = NAME_TO_CHAR.get(name);
  if (known !== undefined) {
    return known;
  }
  return domLookup(name);
}

interface NumResult {
  kind: string;
  ch: string;
}

function parseNumeric(body: string): NumResult {
  const rest = body.slice(1);
  let digits = rest;
  let radix = 10;
  if (/^[xX]/.test(rest)) {
    digits = rest.slice(1);
    radix = 16;
  }
  const okSyntax = radix === 16 ? /^[0-9a-fA-F]+$/.test(digits) : /^[0-9]+$/.test(digits);
  if (!okSyntax) {
    return { kind: "bad", ch: "" };
  }
  const cp = parseInt(digits, radix);
  if (cp === 0 || cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff)) {
    return { kind: "invalid", ch: "\uFFFD" };
  }
  if (cp >= 0x80 && cp <= 0x9f) {
    const mapped = WIN1252[cp - 0x80] ?? cp;
    return { kind: "ok", ch: String.fromCodePoint(mapped) };
  }
  return { kind: "ok", ch: String.fromCodePoint(cp) };
}

interface PassResult {
  out: string;
  count: number;
}

function decodeOnce(text: string, rows: Map<string, DecodeRow>, unknown: Set<string>, invalid: Set<string>): PassResult {
  let count = 0;
  const out = text.replace(ENTITY_RE, function (m: string, body: string): string {
    let ch = "";
    if (body.charAt(0) === "#") {
      const r = parseNumeric(body);
      if (r.kind === "bad") {
        unknown.add(m);
        return m;
      }
      if (r.kind === "invalid") {
        invalid.add(m);
      }
      ch = r.ch;
    } else {
      ch = resolveName(body);
      if (ch === "") {
        unknown.add(m);
        return m;
      }
    }
    count += 1;
    const row = rows.get(m);
    if (row === undefined) {
      rows.set(m, { src: m, ch: ch, count: 1 });
    } else {
      row.count += 1;
    }
    return ch;
  });
  return { out: out, count: count };
}

function countResolvable(text: string): number {
  let n = 0;
  text.replace(ENTITY_RE, function (m: string, body: string): string {
    if (body.charAt(0) === "#") {
      if (parseNumeric(body).kind !== "bad") {
        n += 1;
      }
    } else if (resolveName(body) !== "") {
      n += 1;
    }
    return m;
  });
  return n;
}

export function decodeText(text: string, repeat: boolean): DecodeResult {
  const rows = new Map<string, DecodeRow>();
  const unknown = new Set<string>();
  const invalid = new Set<string>();
  const maxPasses = repeat ? 6 : 1;
  let current = text;
  let decoded = 0;
  let passes = 0;
  while (passes < maxPasses) {
    const pass = decodeOnce(current, rows, unknown, invalid);
    if (pass.count === 0) {
      break;
    }
    current = pass.out;
    decoded += pass.count;
    passes += 1;
  }
  return {
    out: current,
    decoded: decoded,
    passes: passes,
    rows: Array.from(rows.values()),
    unknown: Array.from(unknown),
    invalid: Array.from(invalid),
    remaining: countResolvable(current),
  };
}
