export const MAGIC_TEXT = "TGPENC";
export const FORMAT_VERSION = 1;
export const FILE_EXTENSION = ".tgpenc";
export const TEXT_PREFIX = "TGPENC1:";
export const CHUNK_SIZE = 1048576;
export const MAX_FILES = 20;
export const MAX_FILE_BYTES = 600 * 1024 * 1024;
export const MAX_TOTAL_BYTES = 1024 * 1024 * 1024;
export const MAX_TEXT_CHARS = 200000;
export const MIN_PASSWORD = 8;
export const ITERATIONS_STANDARD = 600000;
export const ITERATIONS_STRONG = 1200000;

const MIN_ITERATIONS = 100000;
const MAX_ITERATIONS = 5000000;
const HEADER_LENGTH = 39;
const PROBE_BYTES = 7;
const TAG_BYTES = 16;
const MERGE_BYTES = 33554432;
const MAX_META_BYTES = 8192;

export class CryptoError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
    this.name = "CryptoError";
  }
}

export function errorCode(e: unknown): string {
  if (typeof e !== "object") return "";
  if (e === null) return "";
  const c = (e as { code?: string }).code;
  return typeof c === "string" ? c : "";
}

export type FileMeta = { name: string; size: number; type: string; modified: number };
export type DecryptResult = { blob: Blob; name: string; type: string; size: number };
export type Strength = { bits: number; score: number; label: string; tips: string[] };

export function formatBytes(n: number): string {
  if (n < 1024) return n + " B";
  if (n < 1048576) return (n / 1024).toFixed(1) + " KB";
  if (n < 1073741824) return (n / 1048576).toFixed(1) + " MB";
  return (n / 1073741824).toFixed(2) + " GB";
}

export function pause(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

export function isCryptoSupported(): boolean {
  return (
    typeof crypto !== "undefined" &&
    typeof crypto.subtle !== "undefined" &&
    typeof crypto.getRandomValues === "function"
  );
}

function randomBytes(n: number): Uint8Array<ArrayBuffer> {
  const b = new Uint8Array(new ArrayBuffer(n));
  crypto.getRandomValues(b);
  return b;
}

function readViaReader(part: Blob): Promise<ArrayBuffer> {
  return new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const r = reader.result;
      if (r instanceof ArrayBuffer) resolve(r);
      else reject(new Error("read"));
    };
    reader.onerror = () => reject(new Error("read"));
    reader.readAsArrayBuffer(part);
  });
}

export async function readSlice(source: Blob, start: number, end: number): Promise<Uint8Array<ArrayBuffer>> {
  try {
    const buf = await source.slice(start, end).arrayBuffer();
    return new Uint8Array(buf);
  } catch {
    /* try the next way */
  }
  try {
    const buf = await readViaReader(source.slice(start, end));
    return new Uint8Array(buf);
  } catch {
    /* try once more after a short wait */
  }
  await pause(150);
  try {
    const buf = await source.slice(start, end).arrayBuffer();
    return new Uint8Array(buf);
  } catch {
    throw new CryptoError("read", "The file could not be read.");
  }
}

async function deriveKey(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<CryptoKey> {
  const encoded = new TextEncoder().encode(password.normalize("NFKC"));
  const raw = new Uint8Array(new ArrayBuffer(encoded.length));
  raw.set(encoded);
  const base = await crypto.subtle.importKey("raw", raw as BufferSource, "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: salt as BufferSource, iterations: iterations, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

function makeIv(prefix: Uint8Array<ArrayBuffer>, counter: number): Uint8Array<ArrayBuffer> {
  const iv = new Uint8Array(new ArrayBuffer(12));
  iv.set(prefix, 0);
  new DataView(iv.buffer).setUint32(8, counter, false);
  return iv;
}

function makeAad(header: Uint8Array<ArrayBuffer>, counter: number, kind: number): Uint8Array<ArrayBuffer> {
  const aad = new Uint8Array(new ArrayBuffer(header.length + 5));
  aad.set(header, 0);
  new DataView(aad.buffer).setUint32(header.length, counter, false);
  aad[header.length + 4] = kind;
  return aad;
}

async function runBlock(
  mode: string,
  key: CryptoKey,
  prefix: Uint8Array<ArrayBuffer>,
  header: Uint8Array<ArrayBuffer>,
  counter: number,
  kind: number,
  data: Uint8Array<ArrayBuffer>
): Promise<Uint8Array<ArrayBuffer>> {
  const params = {
    name: "AES-GCM",
    iv: makeIv(prefix, counter) as BufferSource,
    additionalData: makeAad(header, counter, kind) as BufferSource,
    tagLength: 128,
  };
  const out =
    mode === "enc"
      ? await crypto.subtle.encrypt(params, key, data as BufferSource)
      : await crypto.subtle.decrypt(params, key, data as BufferSource);
  return new Uint8Array(out);
}

function buildHeader(iterations: number, salt: Uint8Array<ArrayBuffer>, prefix: Uint8Array<ArrayBuffer>): Uint8Array<ArrayBuffer> {
  const h = new Uint8Array(new ArrayBuffer(HEADER_LENGTH));
  for (let i = 0; i < MAGIC_TEXT.length; i++) {
    h[i] = MAGIC_TEXT.charCodeAt(i);
  }
  h[6] = FORMAT_VERSION;
  const dv = new DataView(h.buffer);
  dv.setUint32(7, iterations, false);
  dv.setUint32(11, CHUNK_SIZE, false);
  h.set(salt, 15);
  h.set(prefix, 31);
  return h;
}

function copySliceToBuffer(src: Uint8Array, start: number, end: number): Uint8Array<ArrayBuffer> {
  const len = Math.max(0, end - start);
  const out = new Uint8Array(new ArrayBuffer(len));
  for (let i = 0; i < len; i++) {
    out[i] = src[start + i] ?? 0;
  }
  return out;
}

function safeName(name: string): string {
  const cleaned = name.replace(/[\\\/:*?"<>]/g, "_").trim().slice(0, 150);
  return cleaned === "" ? "unlocked-file" : cleaned;
}

export async function probeEncrypted(source: Blob): Promise<boolean> {
  const head = await readSlice(source, 0, PROBE_BYTES);
  if (head.length < PROBE_BYTES) return false;
  for (let i = 0; i < MAGIC_TEXT.length; i++) {
    if (head[i] !== MAGIC_TEXT.charCodeAt(i)) return false;
  }
  return true;
}

export async function encryptBlob(
  source: Blob,
  meta: FileMeta,
  password: string,
  iterations: number,
  onProgress: (done: number, total: number) => void,
  isCancelled: () => boolean
): Promise<Blob> {
  if (!isCryptoSupported()) {
    throw new CryptoError("nocrypto", "Secure encryption is not available in this browser.");
  }
  const rounds = Math.min(MAX_ITERATIONS, Math.max(MIN_ITERATIONS, Math.floor(iterations)));
  const salt = randomBytes(16);
  const prefix = randomBytes(8);
  const header = buildHeader(rounds, salt, prefix);
  const key = await deriveKey(password, salt, rounds);
  if (isCancelled()) throw new CryptoError("cancelled", "Cancelled.");

  const metaJson = JSON.stringify({
    n: meta.name.slice(0, 200),
    s: source.size,
    t: meta.type.slice(0, 100),
    m: meta.modified,
  });
  const encodedMeta = new TextEncoder().encode(metaJson);
  const metaPlain = new Uint8Array(new ArrayBuffer(encodedMeta.length));
  metaPlain.set(encodedMeta);
  const metaCipher = await runBlock("enc", key, prefix, header, 0, 0, metaPlain);
  const lenBuf = new Uint8Array(new ArrayBuffer(4));
  new DataView(lenBuf.buffer).setUint32(0, metaCipher.length, false);

  const total = source.size;
  const count = Math.max(1, Math.ceil(total / CHUNK_SIZE));
  let parts: BlobPart[] = [header as BlobPart, lenBuf as BlobPart, metaCipher as BlobPart];
  const merged = [] as Blob[];
  let pending = 0;
  onProgress(0, total);

  for (let i = 0; i < count; i++) {
    if (isCancelled()) throw new CryptoError("cancelled", "Cancelled.");
    const start = i * CHUNK_SIZE;
    const end = Math.min(total, start + CHUNK_SIZE);
    const plain = await readSlice(source, start, end);
    const last = i === count - 1;
    const cipher = await runBlock("enc", key, prefix, header, i + 1, last ? 2 : 1, plain);
    parts.push(cipher as BlobPart);
    pending += cipher.length;
    if (pending >= MERGE_BYTES) {
      merged.push(new Blob(parts));
      parts = [];
      pending = 0;
    }
    onProgress(end, total);
    if (i % 4 === 3) await pause(0);
  }
  if (parts.length > 0) merged.push(new Blob(parts));
  return new Blob(merged, { type: "application/octet-stream" });
}

export async function decryptBlob(
  source: Blob,
  password: string,
  onProgress: (done: number, total: number) => void,
  isCancelled: () => boolean
): Promise<DecryptResult> {
  if (!isCryptoSupported()) {
    throw new CryptoError("nocrypto", "Secure encryption is not available in this browser.");
  }
  const head = await readSlice(source, 0, HEADER_LENGTH);
  if (head.length < HEADER_LENGTH) {
    throw new CryptoError("notours", "This is not a locked file from this tool.");
  }
  for (let i = 0; i < MAGIC_TEXT.length; i++) {
    if (head[i] !== MAGIC_TEXT.charCodeAt(i)) {
      throw new CryptoError("notours", "This is not a locked file from this tool.");
    }
  }
  if ((head[6] ?? 0) !== FORMAT_VERSION) {
    throw new CryptoError("toonew", "This file was made by a different version.");
  }
  const dv = new DataView(head.buffer);
  const rounds = dv.getUint32(7, false);
  const chunkSize = dv.getUint32(11, false);
  if (rounds < MIN_ITERATIONS) {
    throw new CryptoError("unsupported", "Unsupported settings in this file.");
  }
  if (rounds > MAX_ITERATIONS) {
    throw new CryptoError("unsupported", "Unsupported settings in this file.");
  }
  if (chunkSize !== CHUNK_SIZE) {
    throw new CryptoError("unsupported", "Unsupported settings in this file.");
  }
  const salt = copySliceToBuffer(head, 15, 31);
  const prefix = copySliceToBuffer(head, 31, 39);

  const lenBytes = await readSlice(source, HEADER_LENGTH, HEADER_LENGTH + 4);
  if (lenBytes.length < 4) throw new CryptoError("damaged", "The file is cut short.");
  const metaLen = new DataView(lenBytes.buffer).getUint32(0, false);
  if (metaLen < TAG_BYTES) throw new CryptoError("damaged", "The file is damaged.");
  if (metaLen > MAX_META_BYTES) throw new CryptoError("damaged", "The file is damaged.");
  const metaStart = HEADER_LENGTH + 4;
  const metaCipher = await readSlice(source, metaStart, metaStart + metaLen);
  if (metaCipher.length !== metaLen) throw new CryptoError("damaged", "The file is cut short.");

  const key = await deriveKey(password, salt, rounds);
  if (isCancelled()) throw new CryptoError("cancelled", "Cancelled.");

  let metaPlain: Uint8Array<ArrayBuffer> = new Uint8Array(new ArrayBuffer(0));
  try {
    metaPlain = await runBlock("dec", key, prefix, head, 0, 0, metaCipher);
  } catch {
    throw new CryptoError("wrongpassword", "Wrong password, or the file was changed.");
  }

  let name = "unlocked-file";
  let type = "";
  let expected = -1;
  try {
    const parsed = JSON.parse(new TextDecoder().decode(metaPlain)) as { n?: string; s?: number; t?: string };
    if (typeof parsed.n === "string") name = parsed.n;
    if (typeof parsed.s === "number") expected = parsed.s;
    if (typeof parsed.t === "string") type = parsed.t.slice(0, 100);
  } catch {
    /* keep the defaults */
  }

  const dataStart = metaStart + metaLen;
  const remaining = source.size - dataStart;
  if (remaining < TAG_BYTES) throw new CryptoError("damaged", "The file is cut short.");
  const recLen = CHUNK_SIZE + TAG_BYTES;
  const count = Math.ceil(remaining / recLen);
  const lastLen = remaining - (count - 1) * recLen;
  if (lastLen < TAG_BYTES) throw new CryptoError("damaged", "The file is damaged.");

  let parts: BlobPart[] = [];
  const merged = [] as Blob[];
  let pending = 0;
  let produced = 0;
  onProgress(0, remaining);

  for (let i = 0; i < count; i++) {
    if (isCancelled()) throw new CryptoError("cancelled", "Cancelled.");
    const start = dataStart + i * recLen;
    const end = Math.min(source.size, start + recLen);
    const cipher = await readSlice(source, start, end);
    const last = i === count - 1;
    let plain: Uint8Array<ArrayBuffer> = new Uint8Array(new ArrayBuffer(0));
    try {
      plain = await runBlock("dec", key, prefix, head, i + 1, last ? 2 : 1, cipher);
    } catch {
      throw new CryptoError("damaged", "The file is damaged or cut short.");
    }
    parts.push(plain as BlobPart);
    pending += plain.length;
    produced += plain.length;
    if (pending >= MERGE_BYTES) {
      merged.push(new Blob(parts));
      parts = [];
      pending = 0;
    }
    onProgress(end - dataStart, remaining);
    if (i % 4 === 3) await pause(0);
  }
  if (parts.length > 0) merged.push(new Blob(parts));
  if (expected >= 0 && produced !== expected) {
    throw new CryptoError("damaged", "The size does not match, the file is damaged.");
  }
  const blob = new Blob(merged, { type: type });
  return { blob: blob, name: safeName(name), type: type, size: produced };
}

export function bytesToBase64(bytes: Uint8Array): string {
  let bin = "";
  const step = 8192;
  for (let i = 0; i < bytes.length; i += step) {
    const sub = bytes.subarray(i, Math.min(bytes.length, i + step));
    bin += String.fromCharCode(...Array.from(sub));
  }
  return btoa(bin);
}

export function parseTextPackage(text: string): Uint8Array<ArrayBuffer> {
  let t = text.trim();
  if (t.startsWith(TEXT_PREFIX)) t = t.slice(TEXT_PREFIX.length);
  t = t.replace(/\s+/g, "");
  if (t === "") throw new CryptoError("badtext", "Paste the locked text first.");
  try {
    const bin = atob(t);
    const out = new Uint8Array(new ArrayBuffer(bin.length));
    for (let i = 0; i < bin.length; i++) {
      out[i] = bin.charCodeAt(i);
    }
    return out;
  } catch {
    throw new CryptoError("badtext", "That does not look like locked text.");
  }
}

const COMMON_PASSWORDS = ["password", "12345678", "123456789", "qwertyui", "iloveyou", "11111111", "letmein", "welcome", "admin123", "abc12345"];
const SEQUENCES = ["abcd", "1234", "qwer", "asdf", "zxcv", "0000", "1111", "aaaa"];

export function estimateStrength(password: string): Strength {
  const len = password.length;
  if (len === 0) return { bits: 0, score: 0, label: "Empty", tips: [] };
  let pool = 0;
  if (/[a-z]/.test(password)) pool += 26;
  if (/[A-Z]/.test(password)) pool += 26;
  if (/[0-9]/.test(password)) pool += 10;
  if (/[^A-Za-z0-9]/.test(password)) pool += 33;
  if (pool === 0) pool = 10;
  const unique = new Set(password.split("")).size;
  const effective = Math.min(len, unique * 2);
  let bits = effective * Math.log2(pool);
  const lower = password.toLowerCase();
  const tips: string[] = [];
  for (let i = 0; i < COMMON_PASSWORDS.length; i++) {
    const word = COMMON_PASSWORDS[i] ?? "";
    if (word !== "" && lower.includes(word)) {
      bits = Math.min(bits, 18);
      tips.push("Avoid common words like " + word + ".");
      break;
    }
  }
  for (let i = 0; i < SEQUENCES.length; i++) {
    const seq = SEQUENCES[i] ?? "";
    if (seq !== "" && lower.includes(seq)) {
      bits = Math.max(0, bits - 12);
      tips.push("Avoid runs like " + seq + ".");
      break;
    }
  }
  if (len < 12) tips.push("Longer is stronger: aim for 14 characters or more.");
  if (unique * 2 < len) tips.push("Repeated characters add little strength.");
  let score = 0;
  let label = "Very weak";
  if (bits >= 80) {
    score = 4;
    label = "Strong";
  } else if (bits >= 60) {
    score = 3;
    label = "Good";
  } else if (bits >= 40) {
    score = 2;
    label = "Fair";
  } else if (bits >= 28) {
    score = 1;
    label = "Weak";
  }
  return { bits: Math.round(bits), score: score, label: label, tips: tips };
}

export function generatePassword(length: number, symbols: boolean): string {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const extra = "!@#$%^&*-_=+?";
  const alphabet = symbols ? letters + extra : letters;
  const limit = Math.floor(256 / alphabet.length) * alphabet.length;
  const out: string[] = [];
  while (out.length < length) {
    const buf = new Uint8Array(new ArrayBuffer(length * 2));
    crypto.getRandomValues(buf);
    for (let i = 0; i < buf.length && out.length < length; i++) {
      const v = buf[i] ?? 0;
      if (v < limit) out.push(alphabet.charAt(v % alphabet.length));
    }
  }
  return out.join("");
}

export async function selfTest(): Promise<{ ok: boolean; message: string }> {
  if (!isCryptoSupported()) {
    return { ok: false, message: "Secure encryption is not available in this browser." };
  }
  const started = Date.now();
  try {
    const size = CHUNK_SIZE + 4321;
    const data = new Uint8Array(new ArrayBuffer(size));
    for (let i = 0; i < size; i++) {
      data[i] = (i * 31 + 7) % 256;
    }
    const src = new Blob([data as BlobPart]);
    const meta = { name: "self-test.bin", size: size, type: "application/octet-stream", modified: 0 };
    const locked = await encryptBlob(src, meta, "test-password-123", MIN_ITERATIONS, () => undefined, () => false);
    const opened = await decryptBlob(locked, "test-password-123", () => undefined, () => false);
    const back = new Uint8Array(await opened.blob.arrayBuffer());
    let same = back.length === size;
    for (let i = 0; same && i < size; i++) {
      if (back[i] !== data[i]) same = false;
    }
    if (!same) return { ok: false, message: "Self-test failed: the unlocked data did not match." };
    let wrongRefused = false;
    try {
      await decryptBlob(locked, "wrong-password-123", () => undefined, () => false);
    } catch (e) {
      wrongRefused = errorCode(e) === "wrongpassword";
    }
    if (!wrongRefused) return { ok: false, message: "Self-test failed: a wrong password was not refused." };
    let cutRefused = false;
    try {
      await decryptBlob(locked.slice(0, locked.size - 5), "test-password-123", () => undefined, () => false);
    } catch (e) {
      cutRefused = errorCode(e) === "damaged";
    }
    if (!cutRefused) return { ok: false, message: "Self-test failed: a cut-off file was not refused." };
    const ms = Date.now() - started;
    return {
      ok: true,
      message:
        "Self-test passed in " + ms + " ms: locked and unlocked about 1 MB, refused a wrong password, and refused a cut-off file.",
    };
  } catch {
    return { ok: false, message: "Self-test could not finish. Refresh the page and try again." };
  }
}
