export const MAX_TOKEN_CHARS = 200000;
export const MAX_FILE_BYTES = 1048576;
export const DEMO_SECRET = "tgp-demo-secret";

const STRICT_B64 = /^[A-Za-z0-9_-]*$/;
const LOOSE_B64 = /^[A-Za-z0-9_+\/-]*$/;

const NO_CRYPTO = "Web Crypto is not available in this browser or page. Use a current browser over https.";

export interface BytesResult {
  ok: boolean;
  bytes: number[];
}

export function b64UrlToBytes(input: string, loose: boolean): BytesResult {
  const clean = input.replace(/=+$/, "");
  const pattern = loose ? LOOSE_B64 : STRICT_B64;
  if (!pattern.test(clean)) return { ok: false, bytes: [] };
  if (clean.length % 4 === 1) return { ok: false, bytes: [] };
  try {
    const std = clean.replace(/-/g, "+").replace(/_/g, "/");
    const padded = std + "====".slice(0, (4 - (std.length % 4)) % 4);
    const bin = atob(padded);
    const out: number[] = [];
    for (let i = 0; i < bin.length; i += 1) out.push(bin.charCodeAt(i));
    return { ok: true, bytes: out };
  } catch (error) {
    void error;
    return { ok: false, bytes: [] };
  }
}

export interface TextResult {
  ok: boolean;
  text: string;
}

export function bytesToText(bytes: number[]): TextResult {
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(new Uint8Array(bytes));
    return { ok: true, text };
  } catch (error) {
    void error;
    return { ok: false, text: "" };
  }
}

export function bytesToB64Url(bytes: number[]): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i] ?? 0);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function textToB64Url(text: string): string {
  return bytesToB64Url(Array.from(new TextEncoder().encode(text)));
}

export interface ObjectResult {
  ok: boolean;
  value: Record<string, unknown>;
}

export function parseObject(text: string): ObjectResult {
  try {
    const v: unknown = JSON.parse(text);
    if (typeof v === "object" && v !== null && !Array.isArray(v)) {
      return { ok: true, value: v as Record<string, unknown> };
    }
  } catch (error) {
    void error;
  }
  return { ok: false, value: {} };
}

export interface PatchResult {
  ok: boolean;
  text: string;
}

export function patchPayload(text: string, patch: Record<string, number>): PatchResult {
  const p = parseObject(text);
  if (!p.ok) return { ok: false, text };
  const next: Record<string, unknown> = { ...p.value };
  for (const key of Object.keys(patch)) next[key] = patch[key];
  return { ok: true, text: JSON.stringify(next, null, 2) };
}

export function cleanToken(raw: string): string {
  let t = raw.trim();
  t = t.replace(/^authorization:\s*/i, "");
  t = t.replace(/^bearer\s+/i, "");
  t = t.replace(/^["']+/, "").replace(/["']+$/, "");
  return t.replace(/\s+/g, "");
}

export function tokenParts(raw: string): string[] {
  const t = cleanToken(raw);
  return t === "" ? [] : t.split(".");
}

export interface ClaimRow {
  name: string;
  label: string;
  value: string;
  timeSec: number;
}

export interface DecodedToken {
  ok: boolean;
  error: string;
  headerText: string;
  payloadText: string;
  sigPart: string;
  signingInput: string;
  signatureBytes: number;
  alg: string;
  typ: string;
  kid: string;
  payloadIsJson: boolean;
  headerObj: Record<string, unknown>;
  payloadObj: Record<string, unknown>;
  claims: ClaimRow[];
  warnings: string[];
  expSec: number;
  nbfSec: number;
  iatSec: number;
}

export const EMPTY_TOKEN: DecodedToken = {
  ok: false,
  error: "",
  headerText: "",
  payloadText: "",
  sigPart: "",
  signingInput: "",
  signatureBytes: 0,
  alg: "",
  typ: "",
  kid: "",
  payloadIsJson: false,
  headerObj: {},
  payloadObj: {},
  claims: [],
  warnings: [],
  expSec: NaN,
  nbfSec: NaN,
  iatSec: NaN,
};

const CLAIM_LABELS: string[][] = [
  ["iss", "Issuer"],
  ["sub", "Subject"],
  ["aud", "Audience"],
  ["exp", "Expiration time"],
  ["nbf", "Not valid before"],
  ["iat", "Issued at"],
  ["jti", "JWT ID"],
];

const TIME_CLAIMS: string[] = ["exp", "nbf", "iat"];
const RISKY_KEYS: string[] = ["password", "passwd", "pwd", "secret", "private_key", "privatekey", "api_key", "apikey", "credit_card", "ssn"];
const EMBEDDED_KEY_HEADERS: string[] = ["jku", "jwk", "x5u", "x5c"];

function asText(v: unknown): string {
  if (typeof v === "string") return v;
  if (v === undefined) return "";
  return String(v);
}

function asSeconds(v: unknown): number {
  return typeof v === "number" && Number.isFinite(v) ? v : NaN;
}

function claimValue(v: unknown): string {
  if (typeof v === "string") return v;
  if (Array.isArray(v)) return v.map((x) => claimValue(x)).join(", ");
  if (typeof v === "object" && v !== null) return JSON.stringify(v);
  return String(v);
}

function failToken(message: string): DecodedToken {
  return { ...EMPTY_TOKEN, error: message };
}

export function decodeToken(raw: string): DecodedToken {
  const token = cleanToken(raw);
  if (token === "") return { ...EMPTY_TOKEN };
  if (token.length > MAX_TOKEN_CHARS) return failToken("That token is longer than 200,000 characters.");
  const parts = token.split(".");
  if (parts.length === 5) {
    return failToken("This has 5 parts, so it looks like an encrypted JWE token. It cannot be read without the decryption key.");
  }
  if (parts.length !== 3) {
    return failToken("A JWT has 3 parts separated by dots (header.payload.signature). This input has " + String(parts.length) + ".");
  }
  const p0 = parts[0] ?? "";
  const p1 = parts[1] ?? "";
  const p2 = parts[2] ?? "";

  const hb = b64UrlToBytes(p0, false);
  if (!hb.ok) return failToken("The header part is not valid Base64URL.");
  const ht = bytesToText(hb.bytes);
  if (!ht.ok) return failToken("The header part is not valid UTF-8 text.");
  const ho = parseObject(ht.text);
  if (!ho.ok) return failToken("The header is not a JSON object.");

  const pb = b64UrlToBytes(p1, false);
  if (!pb.ok) return failToken("The payload part is not valid Base64URL.");
  const pt = bytesToText(pb.bytes);
  if (!pt.ok) return failToken("The payload part is not valid UTF-8 text.");
  const po = parseObject(pt.text);

  const warnings: string[] = [];
  const claims: ClaimRow[] = [];
  const headerObj = ho.value;
  const payloadObj = po.ok ? po.value : {};
  const alg = asText(headerObj["alg"]);
  const typ = asText(headerObj["typ"]);
  const kid = asText(headerObj["kid"]);

  if (alg === "") warnings.push("The header has no alg value.");
  if (alg.toLowerCase() === "none") {
    warnings.push("alg is none: this token is unsigned. A server must reject it.");
  }
  const headerKeys = Object.keys(headerObj);
  for (const name of EMBEDDED_KEY_HEADERS) {
    if (headerKeys.includes(name)) {
      warnings.push("The header contains " + name + ", a key or key URL chosen by whoever made the token. A server should never trust it blindly.");
    }
  }

  const sig = b64UrlToBytes(p2, false);
  if (p2 === "" && alg.toLowerCase() !== "none") warnings.push("The signature part is empty.");
  if (p2 !== "" && !sig.ok) warnings.push("The signature part is not valid Base64URL.");

  if (!po.ok) {
    warnings.push("The payload is not a JSON object, so no claims are shown. This is allowed for some JWS tokens.");
  } else {
    const payloadKeys = Object.keys(payloadObj);
    for (const pair of CLAIM_LABELS) {
      const name = pair[0] ?? "";
      const label = pair[1] ?? "";
      if (!payloadKeys.includes(name)) continue;
      const v = payloadObj[name];
      const isTime = TIME_CLAIMS.includes(name);
      const time = isTime ? asSeconds(v) : NaN;
      if (isTime && Number.isNaN(time)) {
        warnings.push(name + " should be a number of seconds since 1970, but it is not.");
      }
      claims.push({ name, label, value: claimValue(v), timeSec: time });
    }
    for (const key of payloadKeys) {
      if (CLAIM_LABELS.some((pair) => pair[0] === key)) continue;
      claims.push({ name: key, label: "Custom claim", value: claimValue(payloadObj[key]), timeSec: NaN });
    }
    const risky = payloadKeys.filter((k) => RISKY_KEYS.includes(k.toLowerCase()));
    if (risky.length > 0) {
      warnings.push("The payload has a key named " + risky.join(", ") + ". Anyone can read a JWT payload, so secrets should not be stored in it.");
    }
  }

  const expSec = asSeconds(payloadObj["exp"]);
  const nbfSec = asSeconds(payloadObj["nbf"]);
  const iatSec = asSeconds(payloadObj["iat"]);
  if (po.ok && Number.isNaN(expSec) && !Object.keys(payloadObj).includes("exp")) {
    warnings.push("There is no exp claim, so this token never expires on its own.");
  }
  if (!Number.isNaN(expSec) && !Number.isNaN(iatSec)) {
    if (expSec < iatSec) warnings.push("exp is earlier than iat.");
    if (expSec - iatSec > 30 * 86400) warnings.push("The token lifetime is longer than 30 days.");
  }
  if (!Number.isNaN(expSec) && !Number.isNaN(nbfSec) && nbfSec > expSec) {
    warnings.push("nbf is later than exp, so this token can never be valid.");
  }

  return {
    ok: true,
    error: "",
    headerText: JSON.stringify(headerObj, null, 2),
    payloadText: po.ok ? JSON.stringify(payloadObj, null, 2) : pt.text,
    sigPart: p2,
    signingInput: p0 + "." + p1,
    signatureBytes: sig.ok ? sig.bytes.length : 0,
    alg,
    typ,
    kid,
    payloadIsJson: po.ok,
    headerObj,
    payloadObj,
    claims,
    warnings,
    expSec,
    nbfSec,
    iatSec,
  };
}

export function formatDuration(totalSeconds: number): string {
  const s = Math.floor(Math.abs(totalSeconds));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const units: string[] = [];
  if (d > 0) units.push(String(d) + (d === 1 ? " day" : " days"));
  if (h > 0) units.push(String(h) + (h === 1 ? " hour" : " hours"));
  if (m > 0) units.push(String(m) + (m === 1 ? " minute" : " minutes"));
  if (sec > 0) units.push(String(sec) + (sec === 1 ? " second" : " seconds"));
  if (units.length === 0) return "less than a second";
  return units.slice(0, 2).join(" ");
}

export function describeTime(sec: number, nowMs: number): string {
  if (Number.isNaN(sec)) return "";
  const ms = sec * 1000;
  if (Math.abs(ms) > 8640000000000000) return "Not a valid timestamp";
  const iso = new Date(ms).toISOString();
  let out = iso.replace("T", " ").replace(/\.\d+Z$/, " UTC");
  if (nowMs > 0) {
    const diff = sec - nowMs / 1000;
    out += diff >= 0 ? " (in " + formatDuration(diff) + ")" : " (" + formatDuration(diff) + " ago)";
  }
  if (sec > 100000000000) out += " - looks like milliseconds, but JWT times are in seconds";
  return out;
}

export interface TokenStatus {
  kind: string;
  label: string;
}

export function tokenStatus(t: DecodedToken, nowMs: number): TokenStatus {
  const now = nowMs / 1000;
  if (!Number.isNaN(t.nbfSec) && now < t.nbfSec) {
    return { kind: "warn", label: "Not valid yet. It starts in " + formatDuration(t.nbfSec - now) };
  }
  if (!Number.isNaN(t.expSec)) {
    if (now >= t.expSec) return { kind: "bad", label: "Expired " + formatDuration(now - t.expSec) + " ago" };
    return { kind: "ok", label: "Not expired. Valid for another " + formatDuration(t.expSec - now) };
  }
  return { kind: "none", label: "No expiry claim. Decoded successfully." };
}

function csvCell(value: string): string {
  let v = value;
  if (/^[=+@\t\r]/.test(v)) {
    v = "'" + v;
  } else if (/^-[^\d.]/.test(v)) {
    v = "'" + v;
  }
  if (/[",\r\n]/.test(v)) return '"' + v.replace(/"/g, '""') + '"';
  return v;
}

export function rowsToCsv(rows: string[][]): string {
  return rows.map((r) => r.map((c) => csvCell(c)).join(",")).join("\r\n");
}

export function rowsToText(rows: string[][]): string {
  return rows.map((r) => r.join(" - ")).join("\n");
}

export function claimsToCsv(t: DecodedToken, nowMs: number): string {
  const rows: string[][] = [["Claim", "Meaning", "Value", "Time (UTC)"]];
  for (const c of t.claims) {
    rows.push([c.name, c.label, c.value, Number.isNaN(c.timeSec) ? "" : describeTime(c.timeSec, nowMs)]);
  }
  return rowsToCsv(rows);
}

export function reportText(t: DecodedToken, nowMs: number): string {
  const lines: string[] = [];
  lines.push("JWT report (decoded in the browser by ToolGlobe Pro)");
  lines.push("Algorithm: " + (t.alg === "" ? "not set" : t.alg));
  if (t.typ !== "") lines.push("Type: " + t.typ);
  if (t.kid !== "") lines.push("Key ID: " + t.kid);
  if (nowMs > 0) lines.push("Status: " + tokenStatus(t, nowMs).label);
  lines.push("");
  lines.push("Header");
  lines.push(t.headerText);
  lines.push("");
  lines.push("Payload");
  lines.push(t.payloadText);
  if (t.claims.length > 0) {
    lines.push("");
    lines.push("Claims");
    for (const c of t.claims) {
      const time = Number.isNaN(c.timeSec) ? "" : " [" + describeTime(c.timeSec, nowMs) + "]";
      lines.push("- " + c.label + " (" + c.name + "): " + c.value + time);
    }
  }
  if (t.warnings.length > 0) {
    lines.push("");
    lines.push("Warnings");
    for (const w of t.warnings) lines.push("- " + w);
  }
  lines.push("");
  lines.push("Note: decoding does not prove a token is genuine. Verify the signature with the right key.");
  return lines.join("\n");
}

export interface AlgInfo {
  family: string;
  hash: string;
  curve: string;
  salt: number;
}

const ALGS: Record<string, AlgInfo> = {
  HS256: { family: "hs", hash: "SHA-256", curve: "", salt: 0 },
  HS384: { family: "hs", hash: "SHA-384", curve: "", salt: 0 },
  HS512: { family: "hs", hash: "SHA-512", curve: "", salt: 0 },
  RS256: { family: "rs", hash: "SHA-256", curve: "", salt: 0 },
  RS384: { family: "rs", hash: "SHA-384", curve: "", salt: 0 },
  RS512: { family: "rs", hash: "SHA-512", curve: "", salt: 0 },
  PS256: { family: "ps", hash: "SHA-256", curve: "", salt: 32 },
  PS384: { family: "ps", hash: "SHA-384", curve: "", salt: 48 },
  PS512: { family: "ps", hash: "SHA-512", curve: "", salt: 64 },
  ES256: { family: "es", hash: "SHA-256", curve: "P-256", salt: 0 },
  ES384: { family: "es", hash: "SHA-384", curve: "P-384", salt: 0 },
  ES512: { family: "es", hash: "SHA-512", curve: "P-521", salt: 0 },
};

export function isHmac(alg: string): boolean {
  const info = ALGS[alg];
  return info !== undefined && info.family === "hs";
}

function hasSubtle(): boolean {
  return typeof crypto !== "undefined" && typeof crypto.subtle !== "undefined";
}

export interface SignOutcome {
  signature: string;
  error: string;
}

export async function hmacSign(alg: string, signingInput: string, secret: string, secretIsBase64: boolean): Promise<SignOutcome> {
  const fail = (message: string): SignOutcome => ({ signature: "", error: message });
  const info = ALGS[alg];
  if (info === undefined || info.family !== "hs") return fail("Use HS256, HS384 or HS512 for a shared secret.");
  if (!hasSubtle()) return fail(NO_CRYPTO);
  if (secret === "") return fail("Enter the secret first.");
  let keyBytes: number[] = [];
  if (secretIsBase64) {
    const r = b64UrlToBytes(secret.trim(), true);
    if (!r.ok) return fail("The secret is not valid Base64 or Base64URL.");
    keyBytes = r.bytes;
  } else {
    keyBytes = Array.from(new TextEncoder().encode(secret));
  }
  if (keyBytes.length === 0) return fail("The secret is empty.");
  try {
    const key = await crypto.subtle.importKey("raw", new Uint8Array(keyBytes), { name: "HMAC", hash: info.hash }, false, ["sign"]);
    const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(signingInput));
    return { signature: bytesToB64Url(Array.from(new Uint8Array(sig))), error: "" };
  } catch (error) {
    void error;
    return fail("The browser could not use that secret.");
  }
}

export interface VerifyOutcome {
  state: string;
  message: string;
}

export const EMPTY_VERIFY: VerifyOutcome = { state: "", message: "" };

async function importPublic(info: AlgInfo, isJwk: boolean, jwk: JsonWebKey, keyData: number[]) {
  const usage: KeyUsage[] = ["verify"];
  if (info.family === "es") {
    const ecAlgo = { name: "ECDSA", namedCurve: info.curve };
    return isJwk
      ? crypto.subtle.importKey("jwk", jwk, ecAlgo, false, usage)
      : crypto.subtle.importKey("spki", new Uint8Array(keyData), ecAlgo, false, usage);
  }
  const rsaAlgo = { name: info.family === "ps" ? "RSA-PSS" : "RSASSA-PKCS1-v1_5", hash: info.hash };
  return isJwk
    ? crypto.subtle.importKey("jwk", jwk, rsaAlgo, false, usage)
    : crypto.subtle.importKey("spki", new Uint8Array(keyData), rsaAlgo, false, usage);
}

export async function verifyToken(t: DecodedToken, keyText: string, secretIsBase64: boolean): Promise<VerifyOutcome> {
  const bad = (message: string): VerifyOutcome => ({ state: "error", message });
  if (!t.ok) return bad("Paste a valid JWT first.");
  if (t.alg.toLowerCase() === "none") {
    return bad("alg is none, so there is no signature to verify. Treat this token as unsigned.");
  }
  const info = ALGS[t.alg];
  if (info === undefined) {
    return bad("The algorithm " + (t.alg === "" ? "(missing)" : t.alg) + " is not supported here. Supported: HS, RS, PS and ES with 256, 384 or 512.");
  }
  if (!hasSubtle()) return bad(NO_CRYPTO);
  if (keyText.trim() === "") {
    return bad(info.family === "hs" ? "Enter the secret first." : "Paste the public key (PEM or JWK) first.");
  }
  const sigClean = t.sigPart.replace(/=+$/, "");
  const sig = b64UrlToBytes(sigClean, false);
  if (!sig.ok || sig.bytes.length === 0) return bad("The signature part is empty or not valid Base64URL.");

  if (info.family === "hs") {
    const out = await hmacSign(t.alg, t.signingInput, keyText, secretIsBase64);
    if (out.error !== "") return bad(out.error);
    if (out.signature === sigClean) {
      return { state: "valid", message: "Signature is valid. This token was signed with exactly this secret and was not changed." };
    }
    return {
      state: "invalid",
      message: "Signature does not match. The secret is wrong, has extra spaces or a different encoding, or the token was changed.",
    };
  }

  const text = keyText.trim();
  if (/PRIVATE KEY/.test(text)) {
    return bad("That is a private key. Never paste a private key into a website. Use the public key instead.");
  }
  let isJwk = false;
  let keyData: number[] = [];
  const jwk: JsonWebKey = { ext: true };
  if (text.startsWith("{")) {
    const parsed = parseObject(text);
    if (!parsed.ok) return bad("The JWK is not valid JSON.");
    let rec = parsed.value;
    const keys = rec["keys"];
    if (Array.isArray(keys)) {
      let chosen: unknown = keys[0];
      for (const k of keys) {
        if (typeof k === "object" && k !== null && t.kid !== "" && (k as Record<string, unknown>)["kid"] === t.kid) {
          chosen = k;
        }
      }
      if (typeof chosen !== "object" || chosen === null) return bad("The JWKS does not contain any keys.");
      rec = chosen as Record<string, unknown>;
    }
    const pick = (name: string): string => {
      const v = rec[name];
      return typeof v === "string" ? v : "";
    };
    jwk.kty = pick("kty");
    if (pick("n") !== "") jwk.n = pick("n");
    if (pick("e") !== "") jwk.e = pick("e");
    if (pick("crv") !== "") jwk.crv = pick("crv");
    if (pick("x") !== "") jwk.x = pick("x");
    if (pick("y") !== "") jwk.y = pick("y");
    isJwk = true;
  } else {
    if (/BEGIN CERTIFICATE/.test(text)) {
      return bad("That is a certificate. Extract the public key first, for example with: openssl x509 -pubkey -noout -in cert.pem");
    }
    if (/BEGIN RSA PUBLIC KEY/.test(text)) {
      return bad("That is an old PKCS#1 key. Convert it to a PUBLIC KEY (SPKI) block, or paste it as a JWK.");
    }
    const body = text.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
    const r = b64UrlToBytes(body, true);
    if (!r.ok || r.bytes.length === 0) {
      return bad("The key could not be read. Paste a block that starts with -----BEGIN PUBLIC KEY----- or a JWK.");
    }
    keyData = r.bytes;
  }

  try {
    const key = await importPublic(info, isJwk, jwk, keyData);
    const sigBytes = new Uint8Array(sig.bytes);
    const data = new TextEncoder().encode(t.signingInput);
    let ok = false;
    if (info.family === "es") {
      ok = await crypto.subtle.verify({ name: "ECDSA", hash: info.hash }, key, sigBytes, data);
    } else if (info.family === "ps") {
      ok = await crypto.subtle.verify({ name: "RSA-PSS", saltLength: info.salt }, key, sigBytes, data);
    } else {
      ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, sigBytes, data);
    }
    if (ok) {
      return { state: "valid", message: "Signature is valid for this public key. The token was not changed." };
    }
    return { state: "invalid", message: "Signature does not match this public key. Wrong key, or the token was changed." };
  } catch (error) {
    void error;
    return bad("The key could not be used for " + t.alg + ". Check that the key type matches, for example an RSA key for RS256 or a P-256 key for ES256.");
  }
}

export interface BuildOptions {
  alg: string;
  header: string;
  payload: string;
  secret: string;
  secretIsBase64: boolean;
}

export interface BuildOutcome {
  token: string;
  error: string;
}

export async function buildToken(o: BuildOptions): Promise<BuildOutcome> {
  const fail = (message: string): BuildOutcome => ({ token: "", error: message });
  if (!isHmac(o.alg)) return fail("Only HS256, HS384 and HS512 can be built here.");
  const h = parseObject(o.header);
  if (!h.ok) return fail("The header must be a valid JSON object.");
  const p = parseObject(o.payload);
  if (!p.ok) return fail("The payload must be a valid JSON object.");
  const merged: Record<string, unknown> = { alg: o.alg, typ: "JWT" };
  for (const k of Object.keys(h.value)) {
    if (k !== "alg") merged[k] = h.value[k];
  }
  const signingInput = textToB64Url(JSON.stringify(merged)) + "." + textToB64Url(JSON.stringify(p.value));
  const out = await hmacSign(o.alg, signingInput, o.secret, o.secretIsBase64);
  if (out.error !== "") return fail(out.error);
  return { token: signingInput + "." + out.signature, error: "" };
}
