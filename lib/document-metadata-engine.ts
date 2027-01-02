// File path: lib/document-metadata-engine.ts (verify exact path in your repo)
/* Document metadata engine. Pure functions, no DOM. Reads and rewrites the ZIP container of Office and OpenDocument files. */

export const MAX_FILES = 25;
export const MAX_FILE_BYTES = 50000000;
export const MAX_TOTAL_BYTES = 150000000;
const MAX_XML_BYTES = 8000000;
const MAX_ENTRIES = 5000;
const EPOCH_DATE = 33;

export const GROUP_IDS: string[] = ["names", "about", "dates", "software", "custom", "preview"];

export type Options = Record<string, boolean>;

export const DEFAULT_OPTIONS: Options = {
  names: true,
  about: true,
  dates: true,
  software: true,
  custom: true,
  preview: true,
};

export const NAMES_ONLY: Options = {
  names: true,
  about: false,
  dates: false,
  software: false,
  custom: false,
  preview: false,
};

export interface Prop {
  id: string;
  group: string;
  value: string;
}

export interface Extra {
  code: string;
  count: number;
}

export interface Inspect {
  ok: boolean;
  problem: string;
  kind: string;
  props: Prop[];
  extras: Extra[];
  signed: boolean;
}

export interface CleanResult {
  ok: boolean;
  problem: string;
  out: Uint8Array;
  before: Prop[];
  after: Prop[];
  removed: number;
  dropped: number;
}

interface ZipEntry {
  name: string;
  nameBytes: Uint8Array;
  flags: number;
  method: number;
  time: number;
  date: number;
  crc: number;
  compSize: number;
  size: number;
  offset: number;
  extAttr: number;
  madeBy: number;
}

interface Loaded {
  family: string;
  kind: string;
  entries: ZipEntry[];
}

interface OutItem {
  nameBytes: Uint8Array;
  flags: number;
  method: number;
  time: number;
  date: number;
  crc: number;
  compSize: number;
  size: number;
  data: Uint8Array;
  extAttr: number;
  madeBy: number;
}

interface FieldSpec {
  id: string;
  tag: string;
  part: string;
  group: string;
}

const CORE = "docProps/core.xml";
const APP = "docProps/app.xml";
const CUSTOM = "docProps/custom.xml";
const RELS = "_rels/.rels";
const CTYPES = "[Content_Types].xml";
const META = "meta.xml";
const MANIFEST = "META-INF/manifest.xml";

const OOXML_FIELDS: FieldSpec[] = [
  { id: "creator", tag: "dc:creator", part: CORE, group: "names" },
  { id: "lastModifiedBy", tag: "cp:lastModifiedBy", part: CORE, group: "names" },
  { id: "manager", tag: "Manager", part: APP, group: "names" },
  { id: "company", tag: "Company", part: APP, group: "names" },
  { id: "title", tag: "dc:title", part: CORE, group: "about" },
  { id: "subject", tag: "dc:subject", part: CORE, group: "about" },
  { id: "keywords", tag: "cp:keywords", part: CORE, group: "about" },
  { id: "description", tag: "dc:description", part: CORE, group: "about" },
  { id: "category", tag: "cp:category", part: CORE, group: "about" },
  { id: "contentStatus", tag: "cp:contentStatus", part: CORE, group: "about" },
  { id: "created", tag: "dcterms:created", part: CORE, group: "dates" },
  { id: "modified", tag: "dcterms:modified", part: CORE, group: "dates" },
  { id: "lastPrinted", tag: "cp:lastPrinted", part: CORE, group: "dates" },
  { id: "revision", tag: "cp:revision", part: CORE, group: "dates" },
  { id: "totalTime", tag: "TotalTime", part: APP, group: "dates" },
  { id: "application", tag: "Application", part: APP, group: "software" },
  { id: "appVersion", tag: "AppVersion", part: APP, group: "software" },
  { id: "template", tag: "Template", part: APP, group: "software" },
  { id: "hyperlinkBase", tag: "HyperlinkBase", part: APP, group: "software" },
];

const ODF_FIELDS: FieldSpec[] = [
  { id: "initialCreator", tag: "meta:initial-creator", part: META, group: "names" },
  { id: "odfCreator", tag: "dc:creator", part: META, group: "names" },
  { id: "printedBy", tag: "meta:printed-by", part: META, group: "names" },
  { id: "title", tag: "dc:title", part: META, group: "about" },
  { id: "subject", tag: "dc:subject", part: META, group: "about" },
  { id: "description", tag: "dc:description", part: META, group: "about" },
  { id: "keywords", tag: "meta:keyword", part: META, group: "about" },
  { id: "created", tag: "meta:creation-date", part: META, group: "dates" },
  { id: "odfDate", tag: "dc:date", part: META, group: "dates" },
  { id: "lastPrinted", tag: "meta:print-date", part: META, group: "dates" },
  { id: "editingDuration", tag: "meta:editing-duration", part: META, group: "dates" },
  { id: "editingCycles", tag: "meta:editing-cycles", part: META, group: "dates" },
  { id: "generator", tag: "meta:generator", part: META, group: "software" },
];

const OOXML_EXTRA: [string, string[]][] = [
  ["comments", ["word/comments", "xl/comments", "xl/threadedComments/", "ppt/comments/", "ppt/commentAuthors"]],
  ["revisions", ["xl/revisions/"]],
  ["people", ["word/people.xml", "xl/persons/", "ppt/authors.xml"]],
  ["externalLinks", ["xl/externalLinks/"]],
  ["embedded", ["word/embeddings/", "xl/embeddings/", "ppt/embeddings/"]],
  ["printer", ["word/printerSettings/", "xl/printerSettings/", "ppt/printerSettings/"]],
  ["customXml", ["customXml/"]],
  ["media", ["word/media/", "xl/media/", "ppt/media/"]],
];

const KNOWN_PROBLEMS: string[] = ["empty", "legacy", "pdf", "notzip", "badzip", "zip64", "encrypted", "notoffice", "inflate"];

export function codeOf(e: unknown): string {
  const m = e instanceof Error ? e.message : "";
  return KNOWN_PROBLEMS.indexOf(m) >= 0 ? m : "failed";
}

function u8(b: Uint8Array, i: number): number {
  return b[i] ?? 0;
}

function view(b: Uint8Array): DataView {
  return new DataView(b.buffer, b.byteOffset, b.byteLength);
}

function escRe(s: string): string {
  return s.replace(/[.*+?^\u0024{}()[\]\\]/g, "\\$&");
}

function countOf(s: string, needle: string): number {
  return s.split(needle).length - 1;
}

function clip(s: string, n: number): string {
  return s.length > n ? s.slice(0, n) + "..." : s;
}

function looksXml(t: string): boolean {
  return t.trimStart().charAt(0) === "<" && t.indexOf(String.fromCharCode(0)) < 0;
}

export function fmtSize(n: number): string {
  if (n < 1024) return n + " B";
  if (n < 1048576) return (n / 1024).toFixed(1) + " KB";
  return (n / 1048576).toFixed(1) + " MB";
}

export function cleanName(name: string): string {
  const dot = name.lastIndexOf(".");
  if (dot <= 0) return name + "-clean";
  return name.slice(0, dot) + "-clean" + name.slice(dot);
}

/* ---------- CRC and XML helpers ---------- */

const CRC_TABLE: number[] = [];

function crc32(data: Uint8Array): number {
  if (CRC_TABLE.length === 0) {
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) {
        c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      }
      CRC_TABLE.push(c >>> 0);
    }
  }
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    crc = (CRC_TABLE[(crc ^ (data[i] ?? 0)) & 255] ?? 0) ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function safeChar(n: number): string {
  try {
    return String.fromCodePoint(n);
  } catch {
    return "";
  }
}

function decodeXml(s: string): string {
  return s
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, h: string) => safeChar(parseInt(h, 16)))
    .replace(/&#([0-9]+);/g, (_m, d: string) => safeChar(parseInt(d, 10)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

function elementRe(tag: string, flags: string): RegExp {
  const t = escRe(tag);
  return new RegExp("<" + t + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + t + ">", flags);
}

function emptyRe(tag: string): RegExp {
  const t = escRe(tag);
  return new RegExp("<" + t + "(?:\\s[^>]*)?/>", "g");
}

function removeTag(xml: string, tag: string): string {
  return xml.replace(emptyRe(tag), "").replace(elementRe(tag, "g"), "");
}

function valuesOf(xml: string, tag: string): string[] {
  const src = xml.replace(emptyRe(tag), "");
  const re = elementRe(tag, "g");
  const out: string[] = [];
  let m = re.exec(src);
  while (m !== null) {
    const v = decodeXml((m[1] ?? "").replace(/<[^>]*>/g, "")).trim();
    if (v !== "") out.push(v);
    m = re.exec(src);
  }
  return out;
}

function attrValues(xml: string, tag: string, attr: string): string[] {
  const re = new RegExp("<" + escRe(tag) + "\\b[^>]*\\s" + escRe(attr) + '="([^"]*)"', "g");
  const out: string[] = [];
  let m = re.exec(xml);
  while (m !== null) {
    out.push(decodeXml(m[1] ?? ""));
    m = re.exec(xml);
  }
  return out;
}

function removeRel(rels: string, target: string): string {
  const re = new RegExp('<Relationship\\b[^>]*Target="/?' + escRe(target) + '"[^>]*/>', "g");
  return rels.replace(re, "");
}

function removeOverride(ct: string, part: string): string {
  const re = new RegExp('<Override\\b[^>]*PartName="/' + escRe(part) + '"[^>]*/>', "g");
  return ct.replace(re, "");
}

function removeThumbEntries(xml: string): string {
  return xml.replace(/<manifest:file-entry\b[^>]*manifest:full-path="Thumbnails\/[^"]*"[^>]*\/>/g, "");
}

/* ---------- ZIP reading ---------- */

function sniff(b: Uint8Array): string {
  if (b.length === 0) return "empty";
  if (u8(b, 0) === 0xd0 && u8(b, 1) === 0xcf && u8(b, 2) === 0x11 && u8(b, 3) === 0xe0) return "legacy";
  if (u8(b, 0) === 0x25 && u8(b, 1) === 0x50 && u8(b, 2) === 0x44 && u8(b, 3) === 0x46) return "pdf";
  if (u8(b, 0) === 0x50 && u8(b, 1) === 0x4b && u8(b, 2) === 3 && u8(b, 3) === 4) return "zip";
  if (u8(b, 0) === 0x50 && u8(b, 1) === 0x4b && u8(b, 2) === 5 && u8(b, 3) === 6) return "zip";
  return "other";
}

function parseZip(b: Uint8Array): ZipEntry[] {
  if (b.length < 22) throw new Error("badzip");
  const dv = view(b);
  let eocd = -1;
  const lowest = Math.max(0, b.length - 65557);
  for (let i = b.length - 22; i >= lowest; i--) {
    if (u8(b, i) === 0x50 && u8(b, i + 1) === 0x4b && u8(b, i + 2) === 5 && u8(b, i + 3) === 6) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("badzip");
  const total = dv.getUint16(eocd + 10, true);
  const cdSize = dv.getUint32(eocd + 12, true);
  const cdOffset = dv.getUint32(eocd + 16, true);
  if (total === 0xffff || cdOffset === 0xffffffff || cdSize === 0xffffffff) throw new Error("zip64");
  if (total > MAX_ENTRIES) throw new Error("badzip");
  if (cdOffset + cdSize > b.length) throw new Error("badzip");
  const dec = new TextDecoder("utf-8");
  const out: ZipEntry[] = [];
  let pos = cdOffset;
  for (let n = 0; n < total; n++) {
    if (pos + 46 > b.length || dv.getUint32(pos, true) !== 0x02014b50) throw new Error("badzip");
    const nameLen = dv.getUint16(pos + 28, true);
    const extraLen = dv.getUint16(pos + 30, true);
    const commentLen = dv.getUint16(pos + 32, true);
    if (pos + 46 + nameLen > b.length) throw new Error("badzip");
    const compSize = dv.getUint32(pos + 20, true);
    const size = dv.getUint32(pos + 24, true);
    const offset = dv.getUint32(pos + 42, true);
    if (compSize === 0xffffffff || size === 0xffffffff || offset === 0xffffffff) throw new Error("zip64");
    const nameBytes = b.slice(pos + 46, pos + 46 + nameLen);
    out.push({
      name: dec.decode(nameBytes as BufferSource),
      nameBytes,
      flags: dv.getUint16(pos + 8, true),
      method: dv.getUint16(pos + 10, true),
      time: dv.getUint16(pos + 12, true),
      date: dv.getUint16(pos + 14, true),
      crc: dv.getUint32(pos + 16, true),
      compSize,
      size,
      offset,
      extAttr: dv.getUint32(pos + 38, true),
      madeBy: dv.getUint16(pos + 4, true),
    });
    pos += 46 + nameLen + extraLen + commentLen;
  }
  return out;
}

function rawData(b: Uint8Array, e: ZipEntry): Uint8Array {
  const dv = view(b);
  if (e.offset + 30 > b.length || dv.getUint32(e.offset, true) !== 0x04034b50) throw new Error("badzip");
  const start = e.offset + 30 + dv.getUint16(e.offset + 26, true) + dv.getUint16(e.offset + 28, true);
  const end = start + e.compSize;
  if (end > b.length) throw new Error("badzip");
  return b.subarray(start, end);
}

interface Inflater {
  readable: ReadableStream;
  writable: WritableStream;
}

async function inflateRaw(data: Uint8Array): Promise<Uint8Array> {
  try {
    const Ctor = DecompressionStream as unknown as new (format: string) => Inflater;
    const ds = new Ctor("deflate-raw");
    const outP = new Response(ds.readable).arrayBuffer();
    const w = ds.writable.getWriter();
    w.write(data as BufferSource).catch(() => undefined);
    w.close().catch(() => undefined);
    const buf = await outP;
    return new Uint8Array(buf);
  } catch {
    throw new Error("inflate");
  }
}

async function readEntryBytes(b: Uint8Array, e: ZipEntry): Promise<Uint8Array> {
  if (e.size > MAX_XML_BYTES) throw new Error("failed");
  const raw = rawData(b, e);
  if (e.method === 0) return raw;
  if (e.method === 8) return inflateRaw(raw);
  throw new Error("failed");
}

async function readXml(b: Uint8Array, entries: ZipEntry[], name: string): Promise<string> {
  const e = entries.find((x) => x.name === name);
  if (e === undefined) return "";
  const bytes = await readEntryBytes(b, e);
  const text = new TextDecoder("utf-8").decode(bytes as BufferSource);
  return looksXml(text) ? text : "";
}

async function load(b: Uint8Array): Promise<Loaded> {
  const sig = sniff(b);
  if (sig !== "zip") throw new Error(sig === "other" ? "notzip" : sig);
  const entries = parseZip(b);
  for (const e of entries) {
    if ((e.flags & 1) !== 0) throw new Error("encrypted");
  }
  const has = (n: string) => entries.some((e) => e.name === n);
  if (has(CTYPES) && has(RELS)) {
    const kind = has("word/document.xml") ? "docx" : has("xl/workbook.xml") ? "xlsx" : has("ppt/presentation.xml") ? "pptx" : "office";
    return { family: "ooxml", kind, entries };
  }
  if (has("mimetype") && has("content.xml")) {
    const me = entries.find((e) => e.name === "mimetype");
    let mime = "";
    if (me !== undefined) {
      const bytes = await readEntryBytes(b, me);
      mime = new TextDecoder("utf-8").decode(bytes as BufferSource).trim();
    }
    const kind = mime.endsWith("text") ? "odt" : mime.endsWith("spreadsheet") ? "ods" : mime.endsWith("presentation") ? "odp" : "odf";
    return { family: "odf", kind, entries };
  }
  throw new Error("notoffice");
}

async function readParts(b: Uint8Array, doc: Loaded): Promise<Record<string, string>> {
  const names = doc.family === "ooxml" ? [CORE, APP, CUSTOM, RELS, CTYPES] : [META, MANIFEST];
  const out: Record<string, string> = {};
  for (const n of names) {
    out[n] = await readXml(b, doc.entries, n);
  }
  return out;
}

function collect(doc: Loaded, texts: Record<string, string>, entries: ZipEntry[]): Prop[] {
  const fields = doc.family === "ooxml" ? OOXML_FIELDS : ODF_FIELDS;
  const out: Prop[] = [];
  for (const f of fields) {
    const xml = texts[f.part] ?? "";
    if (xml === "") continue;
    const vals = valuesOf(xml, f.tag);
    if (vals.length > 0) out.push({ id: f.id, group: f.group, value: clip(vals.join(", "), 140) });
  }
  if (doc.family === "ooxml") {
    if (entries.some((e) => e.name === CUSTOM)) {
      const names = attrValues(texts[CUSTOM] ?? "", "property", "name");
      out.push({ id: "custom", group: "custom", value: clip(names.join(", "), 140) });
    }
    const thumbs = entries.filter((e) => e.name.indexOf("docProps/thumbnail") === 0).map((e) => e.name);
    if (thumbs.length > 0) out.push({ id: "preview", group: "preview", value: thumbs.join(", ") });
  } else {
    const meta = texts[META] ?? "";
    const tpl = attrValues(meta, "meta:template", "xlink:title").concat(attrValues(meta, "meta:template", "xlink:href"));
    if (tpl.length > 0) out.push({ id: "template", group: "software", value: clip(tpl.join(", "), 140) });
    const names = attrValues(meta, "meta:user-defined", "meta:name");
    if (names.length > 0) out.push({ id: "custom", group: "custom", value: clip(names.join(", "), 140) });
    const thumbs = entries.filter((e) => e.name.indexOf("Thumbnails/") === 0 && e.name.charAt(e.name.length - 1) !== "/").map((e) => e.name);
    if (thumbs.length > 0) out.push({ id: "preview", group: "preview", value: thumbs.join(", ") });
  }
  return out;
}

async function findExtras(b: Uint8Array, doc: Loaded): Promise<{ list: Extra[]; signed: boolean }> {
  const names = doc.entries.map((e) => e.name);
  const list: Extra[] = [];
  const countPrefix = (prefixes: string[]) => {
    let n = 0;
    for (const nm of names) {
      if (nm.charAt(nm.length - 1) === "/") continue;
      for (const p of prefixes) {
        if (nm.indexOf(p) === 0) {
          n++;
          break;
        }
      }
    }
    return n;
  };
  let signed = false;
  if (doc.family === "ooxml") {
    for (const rule of OOXML_EXTRA) {
      const n = countPrefix(rule[1]);
      if (n > 0) list.push({ code: rule[0], count: n });
    }
    const macros = names.filter((n) => n.endsWith("vbaProject.bin")).length;
    if (macros > 0) list.push({ code: "macros", count: macros });
    if (doc.kind === "docx") {
      const de = doc.entries.find((e) => e.name === "word/document.xml");
      if (de !== undefined && de.size <= MAX_XML_BYTES) {
        try {
          const bytes = await readEntryBytes(b, de);
          const xml = new TextDecoder("utf-8").decode(bytes as BufferSource);
          const tracked = countOf(xml, "<w:ins ") + countOf(xml, "<w:del ");
          const hidden = countOf(xml, "<w:vanish");
          if (tracked > 0) list.push({ code: "tracked", count: tracked });
          if (hidden > 0) list.push({ code: "hidden", count: hidden });
        } catch {
          /* skip: only an extra hint */
        }
      }
    }
    signed = countPrefix(["_xmlsignatures/"]) > 0;
  } else {
    const n = countPrefix(["Pictures/"]);
    if (n > 0) list.push({ code: "media", count: n });
    signed = names.indexOf("META-INF/documentsignatures.xml") >= 0;
    try {
      const xml = await readXml(b, doc.entries, "content.xml");
      const comments = (xml.match(/<office:annotation[\s>]/g) ?? []).length;
      const tracked = (xml.match(/<(?:text:changed-region|table:cell-content-change|table:insertion|table:deletion|table:movement)[\s>]/g) ?? []).length;
      if (comments > 0) list.push({ code: "comments", count: comments });
      if (tracked > 0) list.push({ code: "tracked", count: tracked });
    } catch {
      /* only an extra hint */
    }
  }
  return { list, signed };
}

export async function inspectFile(b: Uint8Array): Promise<Inspect> {
  try {
    const doc = await load(b);
    const texts = await readParts(b, doc);
    const props = collect(doc, texts, doc.entries);
    const ex = await findExtras(b, doc);
    return { ok: true, problem: "", kind: doc.kind, props, extras: ex.list, signed: ex.signed };
  } catch (e) {
    return { ok: false, problem: codeOf(e), kind: "", props: [], extras: [], signed: false };
  }
}

/* ---------- ZIP writing ---------- */

function writeZip(items: OutItem[]): Uint8Array {
  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let pos = 0;
  for (const it of items) {
    offsets.push(pos);
    const h = new Uint8Array(30);
    const dv = new DataView(h.buffer);
    dv.setUint32(0, 0x04034b50, true);
    dv.setUint16(4, 20, true);
    dv.setUint16(6, it.flags & 0x0800, true);
    dv.setUint16(8, it.method, true);
    dv.setUint16(10, it.time, true);
    dv.setUint16(12, it.date, true);
    dv.setUint32(14, it.crc, true);
    dv.setUint32(18, it.compSize, true);
    dv.setUint32(22, it.size, true);
    dv.setUint16(26, it.nameBytes.length, true);
    dv.setUint16(28, 0, true);
    parts.push(h, it.nameBytes, it.data);
    pos += 30 + it.nameBytes.length + it.data.length;
  }
  const cdStart = pos;
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (it === undefined) continue;
    const h = new Uint8Array(46);
    const dv = new DataView(h.buffer);
    dv.setUint32(0, 0x02014b50, true);
    dv.setUint16(4, it.madeBy, true);
    dv.setUint16(6, 20, true);
    dv.setUint16(8, it.flags & 0x0800, true);
    dv.setUint16(10, it.method, true);
    dv.setUint16(12, it.time, true);
    dv.setUint16(14, it.date, true);
    dv.setUint32(16, it.crc, true);
    dv.setUint32(20, it.compSize, true);
    dv.setUint32(24, it.size, true);
    dv.setUint16(28, it.nameBytes.length, true);
    dv.setUint16(30, 0, true);
    dv.setUint16(32, 0, true);
    dv.setUint16(34, 0, true);
    dv.setUint16(36, 0, true);
    dv.setUint32(38, it.extAttr, true);
    dv.setUint32(42, offsets[i] ?? 0, true);
    parts.push(h, it.nameBytes);
    pos += 46 + it.nameBytes.length;
  }
  const cdSize = pos - cdStart;
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, items.length, true);
  ev.setUint16(10, items.length, true);
  ev.setUint32(12, cdSize, true);
  ev.setUint32(16, cdStart, true);
  parts.push(end);
  const total = pos + 22;
  const out = new Uint8Array(total);
  let p = 0;
  for (const part of parts) {
    out.set(part, p);
    p += part.length;
  }
  return out;
}

function storedItem(nameBytes: Uint8Array, flags: number, data: Uint8Array, time: number, date: number, extAttr: number, madeBy: number): OutItem {
  return {
    nameBytes,
    flags: flags & 0x0800,
    method: 0,
    time,
    date,
    crc: crc32(data),
    compSize: data.length,
    size: data.length,
    data,
    extAttr,
    madeBy,
  };
}

function plainStored(name: string, data: Uint8Array): OutItem {
  return storedItem(new TextEncoder().encode(name), 0x0800, data, 0, EPOCH_DATE, 0, 20);
}

export function zipFiles(files: { name: string; data: Uint8Array }[]): Uint8Array {
  return writeZip(files.map((f) => plainStored(f.name, f.data)));
}

/* ---------- Cleaning ---------- */

export async function cleanFile(b: Uint8Array, opts: Options): Promise<CleanResult> {
  const fail = (code: string): CleanResult => ({ ok: false, problem: code, out: new Uint8Array(0), before: [], after: [], removed: 0, dropped: 0 });
  try {
    const doc = await load(b);
    const texts = await readParts(b, doc);
    const before = collect(doc, texts, doc.entries);
    const on = (g: string) => opts[g] === true;
    const changed: Record<string, string> = {};
    const drop: string[] = [];
    const fields = doc.family === "ooxml" ? OOXML_FIELDS : ODF_FIELDS;
    for (const f of fields) {
      if (!on(f.group)) continue;
      const cur = changed[f.part] ?? texts[f.part] ?? "";
      if (cur === "") continue;
      const next = removeTag(cur, f.tag);
      if (next !== cur) changed[f.part] = next;
    }
    if (doc.family === "ooxml") {
      const rels0 = texts[RELS] ?? "";
      const ct0 = texts[CTYPES] ?? "";
      let rels = rels0;
      let ct = ct0;
      if (on("custom") && doc.entries.some((e) => e.name === CUSTOM)) {
        drop.push(CUSTOM);
        rels = removeRel(rels, CUSTOM);
        ct = removeOverride(ct, CUSTOM);
      }
      if (on("preview")) {
        for (const e of doc.entries) {
          if (e.name.indexOf("docProps/thumbnail") === 0) {
            drop.push(e.name);
            rels = removeRel(rels, e.name);
            ct = removeOverride(ct, e.name);
          }
        }
      }
      if (rels !== rels0) changed[RELS] = rels;
      if (ct !== ct0) changed[CTYPES] = ct;
    } else {
      if (on("software")) {
        const cur = changed[META] ?? texts[META] ?? "";
        const next = removeTag(cur, "meta:template");
        if (next !== cur) changed[META] = next;
      }
      if (on("custom")) {
        const cur = changed[META] ?? texts[META] ?? "";
        if (cur !== "") {
          const next = removeTag(cur, "meta:user-defined");
          if (next !== cur) changed[META] = next;
        }
      }
      if (on("preview")) {
        for (const e of doc.entries) {
          if (e.name.indexOf("Thumbnails/") === 0) drop.push(e.name);
        }
        const man = texts[MANIFEST] ?? "";
        if (man !== "") {
          const next = removeThumbEntries(man);
          if (next !== man) changed[MANIFEST] = next;
        }
      }
    }
    const resetTimes = on("dates");
    const enc = new TextEncoder();
    const items: OutItem[] = [];
    for (const e of doc.entries) {
      if (drop.indexOf(e.name) >= 0) continue;
      const time = resetTimes ? 0 : e.time;
      const date = resetTimes ? EPOCH_DATE : e.date;
      const newText = changed[e.name];
      if (newText !== undefined) {
        items.push(storedItem(e.nameBytes, e.flags, enc.encode(newText), time, date, e.extAttr, e.madeBy));
      } else {
        items.push({
          nameBytes: e.nameBytes,
          flags: e.flags & 0x0800,
          method: e.method,
          time,
          date,
          crc: e.crc,
          compSize: e.compSize,
          size: e.size,
          data: rawData(b, e),
          extAttr: e.extAttr,
          madeBy: e.madeBy,
        });
      }
    }
    const out = writeZip(items);
    const check = parseZip(out);
    if (check.length !== items.length) throw new Error("failed");
    const merged: Record<string, string> = { ...texts, ...changed };
    const kept = doc.entries.filter((e) => drop.indexOf(e.name) < 0);
    const after = collect(doc, merged, kept);
    const removed = before.filter((p) => !after.some((a) => a.id === p.id)).length;
    return { ok: true, problem: "", out, before, after, removed, dropped: drop.length };
  } catch (e) {
    return fail(codeOf(e));
  }
}

/* ---------- Example files (made in the browser) ---------- */

const XML_HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const NS_REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/";
const NS_PKG = "http://schemas.openxmlformats.org/package/2006/";
const NS_W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const CT_PREFIX = "application/vnd.openxmlformats-officedocument.";

export function exampleFiles(): { name: string; bytes: Uint8Array }[] {
  const enc = new TextEncoder();
  const text = (name: string, body: string) => plainStored(name, enc.encode(XML_HEAD + body));
  const items: OutItem[] = [
    text(
      CTYPES,
      '<Types xmlns="' + NS_PKG + 'content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        '<Default Extension="jpeg" ContentType="image/jpeg"/>' +
        '<Override PartName="/word/document.xml" ContentType="' + CT_PREFIX + 'wordprocessingml.document.main+xml"/>' +
        '<Override PartName="/word/comments.xml" ContentType="' + CT_PREFIX + 'wordprocessingml.comments+xml"/>' +
        '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>' +
        '<Override PartName="/docProps/app.xml" ContentType="' + CT_PREFIX + 'extended-properties+xml"/>' +
        '<Override PartName="/docProps/custom.xml" ContentType="' + CT_PREFIX + 'custom-properties+xml"/>' +
        "</Types>"
    ),
    text(
      RELS,
      '<Relationships xmlns="' + NS_PKG + 'relationships">' +
        '<Relationship Id="rId1" Type="' + NS_REL + 'officeDocument" Target="word/document.xml"/>' +
        '<Relationship Id="rId2" Type="' + NS_PKG + 'relationships/metadata/core-properties" Target="docProps/core.xml"/>' +
        '<Relationship Id="rId3" Type="' + NS_REL + 'extended-properties" Target="docProps/app.xml"/>' +
        '<Relationship Id="rId4" Type="' + NS_PKG + 'relationships/custom-properties" Target="docProps/custom.xml"/>' +
        '<Relationship Id="rId5" Type="' + NS_PKG + 'relationships/metadata/thumbnail" Target="docProps/thumbnail.jpeg"/>' +
        "</Relationships>"
    ),
    text(
      "word/document.xml",
      '<w:document xmlns:w="' + NS_W + '"><w:body><w:p><w:r><w:t>Meeting notes (sample)</w:t></w:r>' +
        '<w:ins w:id="1" w:author="Sam Rivera" w:date="2026-03-09T17:40:00Z"><w:r><w:t> added line</w:t></w:r></w:ins>' +
        '<w:del w:id="2" w:author="Sam Rivera" w:date="2026-03-09T17:41:00Z"><w:r><w:delText>old line</w:delText></w:r></w:del>' +
        "</w:p></w:body></w:document>"
    ),
    text(
      "word/_rels/document.xml.rels",
      '<Relationships xmlns="' + NS_PKG + 'relationships"><Relationship Id="rId1" Type="' + NS_REL + 'comments" Target="comments.xml"/></Relationships>'
    ),
    text("word/comments.xml", '<w:comments xmlns:w="' + NS_W + '"/>'),
    text(
      CORE,
      '<cp:coreProperties xmlns:cp="' + NS_PKG + 'metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">' +
        "<dc:title>Salary review - draft</dc:title><dc:creator>Alex Morgan</dc:creator><cp:lastModifiedBy>Sam Rivera</cp:lastModifiedBy><cp:revision>7</cp:revision>" +
        '<dcterms:created xsi:type="dcterms:W3CDTF">2026-03-02T09:15:00Z</dcterms:created>' +
        '<dcterms:modified xsi:type="dcterms:W3CDTF">2026-03-09T17:40:00Z</dcterms:modified></cp:coreProperties>'
    ),
    text(
      APP,
      '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties">' +
        "<Template>Normal.dotm</Template><TotalTime>312</TotalTime><Application>Microsoft Office Word</Application><Company>Northwind Traders</Company><Manager>Priya Shah</Manager><AppVersion>16.0000</AppVersion></Properties>"
    ),
    text(
      CUSTOM,
      '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/custom-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes">' +
        '<property fmtid="{D5CDD505-2E9C-101B-9397-08002B2CF9AE}" pid="2" name="Department"><vt:lpwstr>HR</vt:lpwstr></property>' +
        '<property fmtid="{D5CDD505-2E9C-101B-9397-08002B2CF9AE}" pid="3" name="ProjectCode"><vt:lpwstr>ORCHID-17</vt:lpwstr></property></Properties>'
    ),
    plainStored("docProps/thumbnail.jpeg", Uint8Array.of(0xff, 0xd8, 0xff, 0xd9)),
  ];
  const legacy = new Uint8Array(64);
  legacy.set([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1], 0);
  return [
    { name: "meeting-notes.docx", bytes: writeZip(items) },
    { name: "old-report.doc", bytes: legacy },
  ];
}
