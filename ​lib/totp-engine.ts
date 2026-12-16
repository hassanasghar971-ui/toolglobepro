/* Time-based one-time code engine (RFC 4226 and RFC 6238). No DOM. Web Crypto only. */

export const MAX_ACCOUNTS = 50;
export const MAX_LINE_CHARS = 600;
export const MAX_TEXT_CHARS = 30000;
export const DIGIT_CHOICES: number[] = [6, 7, 8];
export const PERIOD_CHOICES: number[] = [30, 60];
export const ALGO_CHOICES: string[] = ["SHA-1", "SHA-256", "SHA-512"];

const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const SCHEME = "otpauth:" + "//";

export interface B32Result {
  ok: boolean;
  code: string;
  bad: string;
  bytes: Uint8Array;
}

export interface Account {
  id: number;
  line: number;
  label: string;
  ok: boolean;
  code: string;
  bad: string;
  bytes: Uint8Array;
  digits: number;
  period: number;
  algo: string;
  short: boolean;
  fromUri: boolean;
}

export interface CodeRow {
  id: number;
  code: string;
  left: number;
}

export interface ParseResult {
  accounts: Account[];
  skipped: number;
}

export interface MatchResult {
  found: boolean;
  offset: number;
  tested: number;
}

export function base32Decode(raw: string): B32Result {
  const clean = raw.toUpperCase().replace(/[\s=-]/g, "");
  if (clean.length === 0) {
    return { ok: false, code: "empty", bad: "", bytes: new Uint8Array(0) };
  }
  const out: number[] = [];
  let bits = 0;
  let value = 0;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean.charAt(i);
    const idx = B32.indexOf(ch);
    if (idx < 0) {
      return { ok: false, code: "badChar", bad: ch, bytes: new Uint8Array(0) };
    }
    value = ((value << 5) ^ idx) & 0xffffff;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  if (out.length === 0) {
    return { ok: false, code: "tiny", bad: "", bytes: new Uint8Array(0) };
  }
  return { ok: true, code: "", bad: "", bytes: new Uint8Array(out) };
}

export function base32Encode(bytes: Uint8Array): string {
  let out = "";
  let bits = 0;
  let value = 0;
  for (let i = 0; i < bytes.length; i++) {
    value = ((value << 8) ^ (bytes[i] ?? 0)) & 0xffff;
    bits += 8;
    while (bits >= 5) {
      out += B32.charAt((value >>> (bits - 5)) & 31);
      bits -= 5;
    }
  }
  if (bits > 0) {
    out += B32.charAt((value << (5 - bits)) & 31);
  }
  return out;
}

export async function hotp(
  secret: Uint8Array,
  counter: number,
  digits: number,
  algo: string
): Promise<string> {
  const msg = new Uint8Array(8);
  const view = new DataView(msg.buffer);
  view.setUint32(0, Math.floor(counter / 4294967296));
  view.setUint32(4, counter % 4294967296);
  const key = await crypto.subtle.importKey(
    "raw",
    secret as BufferSource,
    { name: "HMAC", hash: algo },
    false,
    ["sign"]
  );
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, msg as BufferSource));
  const off = (sig[sig.length - 1] ?? 0) & 15;
  const bin =
    ((sig[off] ?? 0) & 127) * 16777216 +
    ((sig[off + 1] ?? 0) << 16) +
    ((sig[off + 2] ?? 0) << 8) +
    (sig[off + 3] ?? 0);
  return String(bin % Math.pow(10, digits)).padStart(digits, "0");
}

export async function codeAt(acc: Account, timeSec: number, offset: number): Promise<string> {
  const step = Math.floor(timeSec / acc.period) + offset;
  if (step < 0) return "";
  return hotp(acc.bytes, step, acc.digits, acc.algo);
}

export function secondsLeft(acc: Account, timeSec: number): number {
  return acc.period - (timeSec % acc.period);
}

export async function matchCode(
  acc: Account,
  entered: string,
  timeSec: number,
  win: number
): Promise<MatchResult> {
  const order: number[] = [0];
  for (let k = 1; k <= win; k++) {
    order.push(-k);
    order.push(k);
  }
  let tested = 0;
  for (const off of order) {
    const step = Math.floor(timeSec / acc.period) + off;
    if (step < 0) continue;
    tested++;
    const c = await hotp(acc.bytes, step, acc.digits, acc.algo);
    if (c === entered) return { found: true, offset: off, tested: tested };
  }
  return { found: false, offset: 0, tested: tested };
}

function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

function algoFromName(s: string): string {
  const k = s.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (k === "SHA1") return "SHA-1";
  if (k === "SHA256") return "SHA-256";
  if (k === "SHA512") return "SHA-512";
  return "";
}

function blank(id: number, line: number, d: number, p: number, a: string): Account {
  return {
    id: id,
    line: line,
    label: "",
    ok: false,
    code: "",
    bad: "",
    bytes: new Uint8Array(0),
    digits: d,
    period: p,
    algo: a,
    short: false,
    fromUri: false,
  };
}

function finishKey(acc: Account, secretRaw: string): Account {
  const r = base32Decode(secretRaw);
  if (!r.ok) {
    acc.code = r.code;
    acc.bad = r.bad;
    return acc;
  }
  acc.bytes = r.bytes;
  acc.ok = true;
  acc.short = r.bytes.length < 10;
  return acc;
}

function parseUriLine(text: string, id: number, lineNo: number): Account {
  const acc = blank(id, lineNo, 6, 30, "SHA-1");
  acc.fromUri = true;
  const rest = text.slice(SCHEME.length);
  const q = rest.indexOf("?");
  const head = q >= 0 ? rest.slice(0, q) : rest;
  const query = q >= 0 ? rest.slice(q + 1) : "";
  const slash = head.indexOf("/");
  const type = (slash >= 0 ? head.slice(0, slash) : head).toLowerCase();
  const rawLabel = slash >= 0 ? safeDecode(head.slice(slash + 1)) : "";
  const params = new Map<string, string>();
  const parts = query.split("&");
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i] ?? "";
    const eq = part.indexOf("=");
    if (eq <= 0) continue;
    params.set(part.slice(0, eq).toLowerCase(), safeDecode(part.slice(eq + 1).replace(/\+/g, " ")));
  }
  let issuer = (params.get("issuer") ?? "").trim();
  let name = rawLabel.trim();
  const colon = rawLabel.indexOf(":");
  if (colon >= 0) {
    if (issuer === "") issuer = rawLabel.slice(0, colon).trim();
    name = rawLabel.slice(colon + 1).trim();
  }
  acc.label = issuer !== "" && name !== "" ? issuer + " (" + name + ")" : issuer + name;
  if (type === "hotp") {
    acc.code = "hotp";
    return acc;
  }
  if (type !== "totp") {
    acc.code = "notTotp";
    return acc;
  }
  const dg = params.get("digits");
  if (dg !== undefined) {
    const n = Number(dg);
    if (!Number.isInteger(n) || n < 6 || n > 8) {
      acc.code = "badDigits";
      return acc;
    }
    acc.digits = n;
  }
  const pr = params.get("period");
  if (pr !== undefined) {
    const n = Number(pr);
    if (!Number.isInteger(n) || n < 1 || n > 300) {
      acc.code = "badPeriod";
      return acc;
    }
    acc.period = n;
  }
  const al = params.get("algorithm");
  if (al !== undefined) {
    const named = algoFromName(al);
    if (named === "") {
      acc.code = "badAlgo";
      return acc;
    }
    acc.algo = named;
  }
  return finishKey(acc, params.get("secret") ?? "");
}

export function parseAccounts(text: string, d: number, p: number, a: string): ParseResult {
  const lines = text.split(/\r?\n/);
  const accounts: Account[] = [];
  let skipped = 0;
  for (let i = 0; i < lines.length; i++) {
    const line = (lines[i] ?? "").trim();
    if (line === "") continue;
    if (line.charAt(0) === "#") continue;
    if (accounts.length >= MAX_ACCOUNTS) {
      skipped++;
      continue;
    }
    const id = i + 1;
    if (line.length > MAX_LINE_CHARS) {
      const long = blank(id, id, d, p, a);
      long.code = "tooLong";
      accounts.push(long);
      continue;
    }
    if (line.toLowerCase().indexOf(SCHEME) === 0) {
      accounts.push(parseUriLine(line, id, id));
      continue;
    }
    const c = line.lastIndexOf(":");
    const acc = blank(id, id, d, p, a);
    acc.label = c >= 0 ? line.slice(0, c).trim() : "";
    accounts.push(finishKey(acc, c >= 0 ? line.slice(c + 1) : line));
  }
  return { accounts: accounts, skipped: skipped };
}

export function randomSecret(byteCount: number): string {
  const b = new Uint8Array(byteCount);
  crypto.getRandomValues(b);
  return base32Encode(b);
}

export function buildUri(
  issuer: string,
  name: string,
  secret: string,
  digits: number,
  period: number,
  algo: string
): string {
  const i = issuer.trim();
  const n = name.trim() === "" ? "account" : name.trim();
  const label = i !== "" ? encodeURIComponent(i) + ":" + encodeURIComponent(n) : encodeURIComponent(n);
  let q = "secret=" + secret;
  if (i !== "") q += "&issuer=" + encodeURIComponent(i);
  q += "&algorithm=" + algo.replace("-", "") + "&digits=" + digits + "&period=" + period;
  return SCHEME + "totp/" + label + "?" + q;
}

export function groupCode(code: string): string {
  if (code.length < 4) return code;
  const h = Math.ceil(code.length / 2);
  return code.slice(0, h) + " " + code.slice(h);
}

export function formatSecretGroups(secret: string): string {
  return secret.replace(/(.{4})/g, "$1 ").trim();
}
