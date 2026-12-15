/* Pure text scanning for the extractor. No DOM, no network. */

export const MAX_CHARS = 1000000;
export const MAX_SHOW = 500;
export const MAX_ITEMS = 50000;

export interface Found {
  value: string;
  key: string;
  count: number;
}

export interface ExtractOptions {
  dedupe: boolean;
  sort: string;
  lower: boolean;
  linkMode: string;
  bare: boolean;
  minDigits: number;
  phoneFormat: string;
}

export interface ExtractResult {
  items: Found[];
  total: number;
  unique: number;
  capped: boolean;
}

export const EMPTY_RESULT: ExtractResult = { items: [], total: 0, unique: 0, capped: false };

export interface Raw {
  index: number;
  value: string;
  key: string;
}

const ALNUM = /^[A-Za-z0-9]$/;
const LOCAL_CH = /^[A-Za-z0-9._%+\-]$/;
const DOMAIN_CH = /^[A-Za-z0-9.\-]$/;
const FILE_EXT = ["png", "jpg", "jpeg", "gif", "webp", "svg", "css", "js", "ico", "bmp"];

const SCHEME_RE = /https?:\/\/[^\s<>"'\u0060]+/gi;
const WWW_RE = /www\.[A-Za-z0-9\-]+(?:\.[A-Za-z0-9\-]+)+[^\s<>"'\u0060]*/gi;
const SCHEME_OK = /^https?:\/\/[A-Za-z0-9]/i;
const PHONE_RE = /\+?\(?[0-9][0-9 ().\-]{5,24}[0-9]/g;
const DATE1 = /^[0-9]{4}[-.][0-9]{1,2}[-.][0-9]{1,2}$/;
const DATE2 = /^[0-9]{1,2}[-.][0-9]{1,2}[-.][0-9]{2,4}$/;
const IPV4 = /^[0-9]{1,3}(?:\.[0-9]{1,3}){3}$/;
const DECIMAL = /^[0-9]+\.[0-9]{1,2}$/;

function isAlnum(ch: string): boolean {
  return ALNUM.test(ch);
}

function trimChars(s: string, chars: string, left: boolean, right: boolean): string {
  let a = 0;
  let b = s.length;
  while (left && a < b && chars.includes(s.charAt(a))) a++;
  while (right && b > a && chars.includes(s.charAt(b - 1))) b--;
  return s.slice(a, b);
}

/* ---------- Emails ---------- */

function validEmail(local: string, domain: string): boolean {
  if (local === "") return false;
  if (local.length > 64) return false;
  if (local.includes("..")) return false;
  const labels = domain.split(".");
  if (labels.length < 2) return false;
  for (const lab of labels) {
    if (lab === "") return false;
    if (lab.length > 63) return false;
    if (lab.startsWith("-")) return false;
    if (lab.endsWith("-")) return false;
  }
  const tld = labels[labels.length - 1] ?? "";
  if (!/^[A-Za-z]{2,24}$/.test(tld)) return false;
  if (FILE_EXT.includes(tld.toLowerCase())) return false;
  return true;
}

/* Scans around every @ sign, so the work grows in a straight line with the text size. */
export function findEmails(text: string, lower: boolean): Raw[] {
  const out: Raw[] = [];
  let at = text.indexOf("@");
  while (at !== -1) {
    let start = at;
    while (start > 0 && at - start < 64 && LOCAL_CH.test(text.charAt(start - 1))) start--;
    const tooLong = start > 0 && LOCAL_CH.test(text.charAt(start - 1));
    let end = at + 1;
    while (end < text.length && end - at < 256 && DOMAIN_CH.test(text.charAt(end))) end++;
    if (!tooLong) {
      const local = trimChars(text.slice(start, at), ".", true, true);
      const domain = trimChars(text.slice(at + 1, end), ".-", false, true);
      if (validEmail(local, domain)) {
        const v = local + "@" + domain;
        out.push({ index: start, value: lower ? v.toLowerCase() : v, key: v.toLowerCase() });
      }
    }
    at = text.indexOf("@", at + 1);
  }
  return out;
}

/* ---------- Links ---------- */

function trimUrl(u: string): string {
  let t = u;
  for (;;) {
    const last = t.charAt(t.length - 1);
    if (last === "") break;
    if (".,;:!?*".includes(last)) {
      t = t.slice(0, -1);
      continue;
    }
    const opener = last === ")" ? "(" : last === "]" ? "[" : last === "}" ? "{" : "";
    if (opener !== "") {
      const opens = t.split(opener).length - 1;
      const closes = t.split(last).length - 1;
      if (closes > opens) {
        t = t.slice(0, -1);
        continue;
      }
    }
    break;
  }
  return t;
}

function linkKey(v: string): string {
  const m = /^(https?:\/\/)?([^\/?#]*)(.*)$/i.exec(v);
  if (!m) return v;
  const rest = m[3] ?? "";
  return (m[1] ?? "").toLowerCase() + (m[2] ?? "").toLowerCase() + rest.replace(/\/+$/, "");
}

export function hostOf(v: string): string {
  const m = /^(?:https?:\/\/)?([^\/?#]*)/i.exec(v);
  let h = m ? (m[1] ?? "") : "";
  const at = h.lastIndexOf("@");
  if (at !== -1) h = h.slice(at + 1);
  h = h.replace(/:[0-9]*$/, "").toLowerCase();
  if (h.startsWith("www.")) h = h.slice(4);
  return h;
}

export function findLinks(text: string, bare: boolean, mode: string): Raw[] {
  const found: Raw[] = [];
  SCHEME_RE.lastIndex = 0;
  let m = SCHEME_RE.exec(text);
  while (m !== null) {
    const v = trimUrl(m[0] ?? "");
    if (SCHEME_OK.test(v)) found.push({ index: m.index, value: v, key: linkKey(v) });
    m = SCHEME_RE.exec(text);
  }
  if (bare) {
    WWW_RE.lastIndex = 0;
    let w = WWW_RE.exec(text);
    while (w !== null) {
      const prev = w.index > 0 ? text.charAt(w.index - 1) : "";
      const prevBad = prev === "" ? false : isAlnum(prev) ? true : "/.@-:_=".includes(prev);
      if (!prevBad) {
        const v = trimUrl(w[0] ?? "");
        found.push({ index: w.index, value: v, key: linkKey(v) });
      }
      w = WWW_RE.exec(text);
    }
  }
  if (mode !== "domain") return found;
  const hosts: Raw[] = [];
  for (const f of found) {
    const h = hostOf(f.value);
    if (h !== "") hosts.push({ index: f.index, value: h, key: h });
  }
  return hosts;
}

/* ---------- Phone numbers ---------- */

/* Returns the normalised number, or an empty string when the candidate is rejected. */
function phoneKey(raw: string, minDigits: number): string {
  if (raw.includes("  ")) return "";
  const digits = raw.replace(/[^0-9]/g, "");
  const plus = raw.startsWith("+");
  if (digits.length < minDigits) return "";
  if (digits.length > 15) return "";
  const hasSep = /[ ().\-]/.test(raw);
  if (!plus && !hasSep && digits.length < 10) return "";
  if (DATE1.test(raw)) return "";
  if (DATE2.test(raw)) return "";
  if (IPV4.test(raw)) return "";
  if (!plus && DECIMAL.test(raw)) return "";
  return (plus ? "+" : "") + digits;
}

export function findPhones(text: string, minDigits: number, format: string): Raw[] {
  const out: Raw[] = [];
  PHONE_RE.lastIndex = 0;
  let m = PHONE_RE.exec(text);
  while (m !== null) {
    const raw = m[0] ?? "";
    const prev = m.index > 0 ? text.charAt(m.index - 1) : "";
    const next = text.charAt(m.index + raw.length);
    const edgeBad = [prev, next].some((c) => (isAlnum(c) ? true : c === "_"));
    if (!edgeBad) {
      const key = phoneKey(raw, minDigits);
      if (key !== "") out.push({ index: m.index, value: format === "digits" ? key : raw, key });
    }
    m = PHONE_RE.exec(text);
  }
  return out;
}

/* ---------- Shared finishing ---------- */

function compareKeys(a: Found, b: Found): number {
  return a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
}

function finish(raw: Raw[], o: ExtractOptions): ExtractResult {
  raw.sort((a, b) => a.index - b.index);
  const capped = raw.length > MAX_ITEMS;
  const list = capped ? raw.slice(0, MAX_ITEMS) : raw;
  const distinct = new Set<string>();
  let items: Found[] = [];
  if (o.dedupe) {
    const seen = new Map<string, Found>();
    for (const r of list) {
      distinct.add(r.key);
      const f = seen.get(r.key);
      if (f) {
        f.count += 1;
      } else {
        const nf: Found = { value: r.value, key: r.key, count: 1 };
        seen.set(r.key, nf);
        items.push(nf);
      }
    }
  } else {
    for (const r of list) distinct.add(r.key);
    items = list.map((r) => ({ value: r.value, key: r.key, count: 1 }));
  }
  if (o.sort === "az") items.sort(compareKeys);
  else if (o.sort === "count") items.sort((a, b) => b.count - a.count);
  return { items, total: list.length, unique: distinct.size, capped };
}

export function extract(kind: string, text: string, o: ExtractOptions): ExtractResult {
  if (text.trim() === "") return EMPTY_RESULT;
  if (kind === "links") return finish(findLinks(text, o.bare, o.linkMode), o);
  if (kind === "phones") return finish(findPhones(text, o.minDigits, o.phoneFormat), o);
  return finish(findEmails(text, o.lower), o);
}

export function joinItems(items: Found[], sep: string): string {
  const glue = sep === "comma" ? ", " : sep === "semicolon" ? "; " : "\n";
  return items.map((i) => i.value).join(glue);
}
