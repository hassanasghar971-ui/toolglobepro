export const CANCELLED = "cancelled";
export const READ_BLOCKED = "read-blocked";
export const MAX_FILES = 5000;
export const MAX_TOTAL_BYTES = 1073741824;
export const MAX_EXTRACT_MEMORY = 1073741824;
export const MAX_ZIP_BYTES = 4294967295;
export const CHUNK_BYTES = 2097152;

const CRC_INIT = 0xffffffff;
const RAW_FORMAT = "deflate-raw";

export interface InputEntry {
  file: File;
  path: string;
}

export interface BuildProgress {
  doneBytes: number;
  totalBytes: number;
  fileIndex: number;
  fileCount: number;
  name: string;
}

export interface BuildResult {
  blob: Blob;
  files: number;
  originalBytes: number;
  zipBytes: number;
  storedCount: number;
  deflatedCount: number;
  ms: number;
}

export interface ZipEntry {
  index: number;
  path: string;
  isDir: boolean;
  method: number;
  crc: number;
  compSize: number;
  size: number;
  offset: number;
  problem: string;
}

export interface ZipListing {
  entries: ZipEntry[];
  fileCount: number;
  totalSize: number;
  totalComp: number;
  comment: string;
}

export interface ExtractStats {
  crc: number;
  bytes: number;
}

interface PackedFile {
  blob: Blob;
  crc: number;
  compressedSize: number;
}

interface ByteRead {
  done: boolean;
  value?: Uint8Array;
}

interface ByteReader {
  read(): Promise<ByteRead>;
  cancel(reason?: unknown): Promise<void>;
}

interface ByteWriter {
  write(chunk: Uint8Array): Promise<void>;
  close(): Promise<void>;
  abort(reason?: unknown): Promise<void>;
}

const STORED_EXTENSIONS = [
  "zip", "rar", "7z", "gz", "tgz", "bz2", "xz", "zst", "jpg", "jpeg", "png", "gif", "webp",
  "avif", "heic", "heif", "mp3", "aac", "m4a", "ogg", "opus", "flac", "mp4", "m4v", "mov",
  "mkv", "webm", "avi", "docx", "xlsx", "pptx", "epub", "apk", "jar", "woff2",
] as const;

const TEXT_EXTENSIONS = [
  "txt", "md", "csv", "tsv", "json", "xml", "html", "htm", "css", "js", "ts", "tsx", "jsx",
  "log", "yml", "yaml", "ini", "cfg", "conf", "sql", "svg", "srt", "vtt", "py", "java", "c",
  "cpp", "h", "sh", "bat", "php", "rb", "go", "rs", "toml",
] as const;

const IMAGE_EXTENSIONS = ["png", "jpg", "jpeg", "gif", "webp", "bmp", "avif", "svg"] as const;

const CRC_TABLE = buildCrcTable();

function buildCrcTable(): Uint32Array {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
}

export function crc32Update(crc: number, data: Uint8Array): number {
  let c = crc;
  for (let i = 0; i < data.length; i += 1) {
    const index = (c ^ (data[i] ?? 0)) & 255;
    c = (CRC_TABLE[index] ?? 0) ^ (c >>> 8);
  }
  return c;
}

export function crc32Finish(crc: number): number {
  return (crc ^ 0xffffffff) >>> 0;
}

export function formatBytes(n: number): string {
  if (n < 1024) {
    return n + " B";
  }
  if (n < 1048576) {
    return (n / 1024).toFixed(1) + " KB";
  }
  if (n < 1073741824) {
    return (n / 1048576).toFixed(1) + " MB";
  }
  return (n / 1073741824).toFixed(2) + " GB";
}

export function supportsDeflate(): boolean {
  try {
    if (typeof CompressionStream !== "function") {
      return false;
    }
    if (typeof DecompressionStream !== "function") {
      return false;
    }
    const a = new CompressionStream(RAW_FORMAT);
    const b = new DecompressionStream(RAW_FORMAT);
    return a !== undefined && b !== undefined;
  } catch {
    return false;
  }
}

export function extensionOf(path: string): string {
  const slash = path.lastIndexOf("/");
  const dot = path.lastIndexOf(".");
  if (dot <= slash + 1) {
    return "";
  }
  return path.slice(dot + 1).toLowerCase();
}

export function cleanPath(raw: string): string {
  const unified = raw.split("\\").join("/");
  const out: string[] = [];
  for (const part of unified.split("/")) {
    if ([".", "..", ""].includes(part)) {
      continue;
    }
    out.push(part);
  }
  return out.join("/");
}

export function baseName(path: string): string {
  const i = path.lastIndexOf("/");
  const b = i >= 0 ? path.slice(i + 1) : path;
  return b === "" ? "file" : b;
}

export function zipFileName(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/\.zip$/i, "")
    .replace(/[\\\/:*?"<>\u007c\u0000-\u001f]/g, "_")
    .trim();
  return (cleaned === "" ? "archive" : cleaned.slice(0, 80)) + ".zip";
}

export function uniquePath(path: string, used: Set<string>): string {
  const first = path.toLowerCase();
  if (!used.has(first)) {
    used.add(first);
    return path;
  }
  const slash = path.lastIndexOf("/");
  const dot = path.lastIndexOf(".");
  const hasExt = dot > slash + 1;
  const stem = hasExt ? path.slice(0, dot) : path;
  const ext = hasExt ? path.slice(dot) : "";
  for (let n = 2; n < 100000; n += 1) {
    const candidate = stem + " (" + n + ")" + ext;
    const key = candidate.toLowerCase();
    if (!used.has(key)) {
      used.add(key);
      return candidate;
    }
  }
  return path;
}

export function previewKind(path: string): string {
  const ext = extensionOf(path);
  if ((IMAGE_EXTENSIONS as readonly string[]).includes(ext)) {
    return "image";
  }
  if ((TEXT_EXTENSIONS as readonly string[]).includes(ext)) {
    return "text";
  }
  return "";
}

export function imageMime(path: string): string {
  const ext = extensionOf(path);
  if (ext === "jpg" || ext === "jpeg") {
    return "image/jpeg";
  }
  if (ext === "svg") {
    return "image/svg+xml";
  }
  return "image/" + (ext === "" ? "png" : ext);
}

export function statsOk(entry: ZipEntry, stats: ExtractStats): boolean {
  return stats.crc === entry.crc && stats.bytes === entry.size;
}

async function readSlice(file: Blob, start: number, end: number) {
  try {
    const buf = await file.slice(start, end).arrayBuffer();
    return new Uint8Array(buf);
  } catch {
    throw new Error(READ_BLOCKED);
  }
}

async function pump(
  stream: { writable: unknown; readable: unknown },
  feed: (write: (chunk: Uint8Array) => Promise<void>) => Promise<void>,
  sink: (chunk: Uint8Array) => Promise<void>
): Promise<void> {
  const writer = (stream.writable as { getWriter(): unknown }).getWriter() as ByteWriter;
  const reader = (stream.readable as { getReader(): unknown }).getReader() as ByteReader;
  const draining = (async () => {
    for (;;) {
      const res = await reader.read();
      if (res.done) {
        return;
      }
      if (res.value !== undefined) {
        await sink(res.value);
      }
    }
  })();
  draining.catch(() => undefined);
  try {
    await feed((chunk) => writer.write(chunk));
    await writer.close();
    await draining;
  } catch (err) {
    try {
      await writer.abort(err);
    } catch {
      /* ignored */
    }
    try {
      await reader.cancel(err);
    } catch {
      /* ignored */
    }
    throw err;
  }
}

function dosStamp(ms: number): { time: number; date: number } {
  const d = new Date(ms);
  const year = Math.min(2107, Math.max(1980, d.getFullYear()));
  const time = (d.getHours() << 11) + (d.getMinutes() << 5) + Math.floor(d.getSeconds() / 2);
  const date = ((year - 1980) << 9) + ((d.getMonth() + 1) << 5) + d.getDate();
  return { time, date };
}

function localHeader(
  nameBytes: Uint8Array,
  method: number,
  crc: number,
  comp: number,
  size: number,
  stamp: { time: number; date: number }
): Uint8Array {
  const out = new Uint8Array(30 + nameBytes.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, 0x04034b50, true);
  dv.setUint16(4, 20, true);
  dv.setUint16(6, 0x0800, true);
  dv.setUint16(8, method, true);
  dv.setUint16(10, stamp.time, true);
  dv.setUint16(12, stamp.date, true);
  dv.setUint32(14, crc, true);
  dv.setUint32(18, comp, true);
  dv.setUint32(22, size, true);
  dv.setUint16(26, nameBytes.length, true);
  out.set(nameBytes, 30);
  return out;
}

function centralHeader(
  nameBytes: Uint8Array,
  method: number,
  crc: number,
  comp: number,
  size: number,
  stamp: { time: number; date: number },
  offset: number
): Uint8Array {
  const out = new Uint8Array(46 + nameBytes.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, 0x02014b50, true);
  dv.setUint16(4, 20, true);
  dv.setUint16(6, 20, true);
  dv.setUint16(8, 0x0800, true);
  dv.setUint16(10, method, true);
  dv.setUint16(12, stamp.time, true);
  dv.setUint16(14, stamp.date, true);
  dv.setUint32(16, crc, true);
  dv.setUint32(20, comp, true);
  dv.setUint32(24, size, true);
  dv.setUint16(28, nameBytes.length, true);
  dv.setUint32(42, offset, true);
  out.set(nameBytes, 46);
  return out;
}

function endRecord(count: number, cdSize: number, cdOffset: number): Uint8Array {
  const out = new Uint8Array(22);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, 0x06054b50, true);
  dv.setUint16(8, count, true);
  dv.setUint16(10, count, true);
  dv.setUint32(12, cdSize, true);
  dv.setUint32(16, cdOffset, true);
  return out;
}

function shouldStore(path: string, size: number, mode: string, deflateOk: boolean): boolean {
  if (!deflateOk) {
    return true;
  }
  if (size === 0) {
    return true;
  }
  if (mode === "store") {
    return true;
  }
  if (mode === "always") {
    return false;
  }
  return (STORED_EXTENSIONS as readonly string[]).includes(extensionOf(path));
}

async function storeFile(
  file: File,
  onBytes: (n: number) => void,
  isCancelled: () => boolean
): Promise<PackedFile> {
  const chunks: BlobPart[] = [];
  let crc = CRC_INIT;
  let pos = 0;
  while (pos < file.size) {
    if (isCancelled()) {
      throw new Error(CANCELLED);
    }
    const end = Math.min(file.size, pos + CHUNK_BYTES);
    const bytes = await readSlice(file, pos, end);
    crc = crc32Update(crc, bytes);
    chunks.push(bytes as BlobPart);
    pos = end;
    onBytes(pos);
  }
  return { blob: new Blob(chunks), crc: crc32Finish(crc), compressedSize: file.size };
}

async function deflateFile(
  file: File,
  onBytes: (n: number) => void,
  isCancelled: () => boolean
): Promise<PackedFile> {
  const chunks: BlobPart[] = [];
  let comp = 0;
  let crc = CRC_INIT;
  await pump(
    new CompressionStream(RAW_FORMAT),
    async (write) => {
      let pos = 0;
      while (pos < file.size) {
        if (isCancelled()) {
          throw new Error(CANCELLED);
        }
        const end = Math.min(file.size, pos + CHUNK_BYTES);
        const bytes = await readSlice(file, pos, end);
        crc = crc32Update(crc, bytes);
        await write(bytes);
        pos = end;
        onBytes(pos);
      }
    },
    async (chunk) => {
      comp += chunk.length;
      chunks.push(chunk as BlobPart);
    }
  );
  return { blob: new Blob(chunks), crc: crc32Finish(crc), compressedSize: comp };
}

export async function buildZip(
  entries: InputEntry[],
  mode: string,
  onProgress: (p: BuildProgress) => void,
  isCancelled: () => boolean
): Promise<BuildResult> {
  const started = Date.now();
  if (entries.length === 0) {
    throw new Error("Add at least one file first.");
  }
  if (entries.length > MAX_FILES) {
    throw new Error("Too many files. The limit is " + MAX_FILES + " per ZIP.");
  }
  let total = 0;
  for (const e of entries) {
    total += e.file.size;
  }
  if (total > MAX_TOTAL_BYTES) {
    throw new Error("These files add up to more than " + formatBytes(MAX_TOTAL_BYTES) + ".");
  }
  const deflateOk = supportsDeflate();
  const encoder = new TextEncoder();
  const parts: BlobPart[] = [];
  const central: BlobPart[] = [];
  let offset = 0;
  let centralSize = 0;
  let done = 0;
  let storedCount = 0;
  let deflatedCount = 0;
  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i];
    if (entry === undefined) {
      continue;
    }
    if (isCancelled()) {
      throw new Error(CANCELLED);
    }
    const file = entry.file;
    const nameBytes = encoder.encode(entry.path);
    if (nameBytes.length > 65535) {
      throw new Error("The name of " + entry.file.name + " is too long for a ZIP.");
    }
    const stamp = dosStamp(file.lastModified > 0 ? file.lastModified : Date.now());
    const base = done;
    const report = (n: number) => {
      onProgress({
        doneBytes: base + n,
        totalBytes: total,
        fileIndex: i + 1,
        fileCount: entries.length,
        name: entry.path,
      });
    };
    let method = shouldStore(entry.path, file.size, mode, deflateOk) ? 0 : 8;
    let packed: PackedFile = { blob: new Blob([]), crc: 0, compressedSize: 0 };
    if (method === 8) {
      packed = await deflateFile(file, report, isCancelled);
      if (packed.compressedSize >= file.size && mode === "smart") {
        method = 0;
      }
    }
    if (method === 0) {
      packed = await storeFile(file, report, isCancelled);
      storedCount += 1;
    } else {
      deflatedCount += 1;
    }
    const header = localHeader(nameBytes, method, packed.crc, packed.compressedSize, file.size, stamp);
    parts.push(header as BlobPart);
    parts.push(packed.blob);
    const cen = centralHeader(
      nameBytes,
      method,
      packed.crc,
      packed.compressedSize,
      file.size,
      stamp,
      offset
    );
    central.push(cen as BlobPart);
    centralSize += cen.length;
    offset += header.length + packed.compressedSize;
    done += file.size;
    report(file.size);
  }
  const cdOffset = offset;
  for (const c of central) {
    parts.push(c);
  }
  parts.push(endRecord(entries.length, centralSize, cdOffset) as BlobPart);
  const blob = new Blob(parts, { type: "application/zip" });
  return {
    blob,
    files: entries.length,
    originalBytes: total,
    zipBytes: blob.size,
    storedCount,
    deflatedCount,
    ms: Date.now() - started,
  };
}

export async function readZipListing(file: File): Promise<ZipListing> {
  if (file.size < 22) {
    throw new Error("This file is too small to be a ZIP archive.");
  }
  const tailStart = Math.max(0, file.size - 65557);
  const tail = await readSlice(file, tailStart, file.size);
  const tdv = new DataView(tail.buffer, tail.byteOffset, tail.byteLength);
  let eocd = -1;
  for (let i = tail.length - 22; i >= 0; i -= 1) {
    if (tdv.getUint32(i, true) === 0x06054b50) {
      const commentLen = tdv.getUint16(i + 20, true);
      if (i + 22 + commentLen <= tail.length) {
        eocd = i;
        break;
      }
    }
  }
  if (eocd < 0) {
    throw new Error("This does not look like a ZIP file (no ZIP directory was found).");
  }
  const count = tdv.getUint16(eocd + 10, true);
  const cdSize = tdv.getUint32(eocd + 12, true);
  const cdOffset = tdv.getUint32(eocd + 16, true);
  const commentLen = tdv.getUint16(eocd + 20, true);
  const decoder = new TextDecoder("utf-8");
  const comment = decoder.decode(tail.subarray(eocd + 22, eocd + 22 + commentLen));
  const isZip64 = count === 65535 ? true : cdSize === 4294967295 ? true : cdOffset === 4294967295;
  if (isZip64) {
    throw new Error("This is a ZIP64 archive (very large). This tool supports standard ZIP files up to 4 GB.");
  }
  if (cdOffset + cdSize > file.size) {
    throw new Error("The ZIP directory is damaged or the file is cut off.");
  }
  if (cdSize > 134217728) {
    throw new Error("The ZIP directory is unusually large, so the file was not opened.");
  }
  const dirBytes = await readSlice(file, cdOffset, cdOffset + cdSize);
  const dv = new DataView(dirBytes.buffer, dirBytes.byteOffset, dirBytes.byteLength);
  const entries: ZipEntry[] = [];
  let p = 0;
  let totalSize = 0;
  let totalComp = 0;
  let fileCount = 0;
  for (let i = 0; i < count; i += 1) {
    if (p + 46 > dirBytes.length) {
      break;
    }
    if (dv.getUint32(p, true) !== 0x02014b50) {
      break;
    }
    const flags = dv.getUint16(p + 8, true);
    const method = dv.getUint16(p + 10, true);
    const crc = dv.getUint32(p + 16, true);
    const compSize = dv.getUint32(p + 20, true);
    const size = dv.getUint32(p + 24, true);
    const nameLen = dv.getUint16(p + 28, true);
    const extraLen = dv.getUint16(p + 30, true);
    const cmtLen = dv.getUint16(p + 32, true);
    const offset = dv.getUint32(p + 42, true);
    const rawName = decoder.decode(dirBytes.subarray(p + 46, p + 46 + nameLen));
    p += 46 + nameLen + extraLen + cmtLen;
    const isDir = rawName.endsWith("/");
    const cleaned = cleanPath(rawName).replace(/[\u0000-\u001f<>:"\u007c?*]/g, "_");
    let problem = "";
    if ((flags & 1) !== 0) {
      problem = "Password-protected files are not supported.";
    } else if (method !== 0 && method !== 8) {
      problem = "Compression method " + method + " is not supported.";
    } else if (offset + 30 > file.size) {
      problem = "This entry points outside the file (damaged ZIP).";
    }
    if (!isDir) {
      fileCount += 1;
      totalSize += size;
      totalComp += compSize;
    }
    entries.push({
      index: entries.length,
      path: cleaned === "" ? "file-" + (i + 1) : cleaned,
      isDir,
      method,
      crc,
      compSize,
      size,
      offset,
      problem,
    });
  }
  return { entries, fileCount, totalSize, totalComp, comment };
}

export async function extractEntry(
  file: File,
  entry: ZipEntry,
  sink: (chunk: Uint8Array) => Promise<void>,
  isCancelled: () => boolean
): Promise<ExtractStats> {
  if (entry.problem !== "") {
    throw new Error(entry.problem);
  }
  if (entry.size === 0) {
    return { crc: 0, bytes: 0 };
  }
  const head = await readSlice(file, entry.offset, entry.offset + 30);
  if (head.length < 30) {
    throw new Error("The ZIP is damaged: the header of " + entry.path + " is cut off.");
  }
  const dv = new DataView(head.buffer, head.byteOffset, head.byteLength);
  if (dv.getUint32(0, true) !== 0x04034b50) {
    throw new Error("The ZIP is damaged: a file header is missing for " + entry.path + ".");
  }
  const dataStart = entry.offset + 30 + dv.getUint16(26, true) + dv.getUint16(28, true);
  const dataEnd = dataStart + entry.compSize;
  if (dataEnd > file.size) {
    throw new Error("The ZIP looks cut off, so " + entry.path + " cannot be read completely.");
  }
  let crc = CRC_INIT;
  let total = 0;
  let tooBig = false;
  let sinkFail: unknown = undefined;
  const check = async (chunk: Uint8Array) => {
    total += chunk.length;
    if (total > entry.size) {
      tooBig = true;
      throw new Error("too-big");
    }
    crc = crc32Update(crc, chunk);
    try {
      await sink(chunk);
    } catch (err) {
      sinkFail = err;
      throw err;
    }
  };
  if (entry.method === 0) {
    let pos = dataStart;
    while (pos < dataEnd) {
      if (isCancelled()) {
        throw new Error(CANCELLED);
      }
      const end = Math.min(dataEnd, pos + CHUNK_BYTES);
      const bytes = await readSlice(file, pos, end);
      await check(bytes);
      pos = end;
    }
  } else {
    if (!supportsDeflate()) {
      throw new Error("This browser cannot unpack compressed ZIP files. Try a recent Chrome, Edge, Firefox or Safari.");
    }
    try {
      await pump(
        new DecompressionStream(RAW_FORMAT),
        async (write) => {
          let pos = dataStart;
          while (pos < dataEnd) {
            if (isCancelled()) {
              throw new Error(CANCELLED);
            }
            const end = Math.min(dataEnd, pos + CHUNK_BYTES);
            const bytes = await readSlice(file, pos, end);
            await write(bytes);
            pos = end;
          }
        },
        check
      );
    } catch (err) {
      if (sinkFail !== undefined) {
        throw sinkFail;
      }
      if (tooBig) {
        throw new Error(entry.path + " is bigger than the ZIP says it should be, so it was stopped.");
      }
      const msg = err instanceof Error ? err.message : "";
      if ([CANCELLED, READ_BLOCKED].includes(msg)) {
        throw err;
      }
      throw new Error("The compressed data of " + entry.path + " is damaged or uses an unsupported format.");
    }
  }
  return { crc: crc32Finish(crc), bytes: total };
}
