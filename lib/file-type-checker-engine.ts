// File path: lib/file-type-checker-engine.ts (verify exact path in your repo)
/* File Type Checker engine. Pure functions, no DOM. */
export const TAB_KEYS: string[] = ["files", "hex"];
export const HEAD_BYTES = 65536;
export const TAIL_BYTES = 65536;
export const MAX_FILES = 300;
export const MAX_HEX_CHARS = 200000;
export interface Kind {
  id: string;
  exts: string[];
  mime: string;
  group: string;
  risk: number;
}
export interface Analysis {
  kindId: string;
  mime: string;
  group: string;
  ext: string;
  status: string;
  level: number;
  notes: string[];
  firstHex: string;
  firstAscii: string;
}
export interface Summary {
  total: number;
  counts: number[];
}
export interface ExampleItem {
  name: string;
  size: number;
  result: Analysis;
}
interface Found {
  id: string;
  detail: string;
  junk: number;
}
function k(id: string, exts: string, mime: string, group: string, risk: number): Kind {
  return { id: id, exts: exts === "" ? [] : exts.split(" "), mime: mime, group: group, risk: risk };
}
const TEXT_EXTS =
  "txt text log md markdown rst ini cfg conf config env properties yml yaml toml js mjs cjs jsx ts tsx css scss sass less py java c h cpp hpp cs go rs rb pl lua swift kt kts dart r sql sh bash zsh tex bib nfo diff patch gitignore vue svelte";
const EMPTY_KIND = k("empty", "", "application/x-empty", "other", 0);
const UNKNOWN_KIND = k("unknown", "", "application/octet-stream", "other", 0);
const KINDS: Kind[] = [
  EMPTY_KIND,
  UNKNOWN_KIND,
  k("txt", TEXT_EXTS, "text/plain", "text", 0),
  k("json", "json geojson webmanifest", "application/json", "text", 0),
  k("xml", "xml xsd xsl xslt plist rss atom kml gpx", "application/xml", "text", 0),
  k("html", "html htm xhtml", "text/html", "text", 0),
  k("csv", "csv", "text/csv", "text", 0),
  k("tsv", "tsv tab", "text/tab-separated-values", "text", 0),
  k("pem", "pem crt cer key pub asc", "application/x-pem-file", "text", 0),
  k("vcf", "vcf", "text/vcard", "text", 0),
  k("ics", "ics ical", "text/calendar", "text", 0),
  k("srt", "srt", "application/x-subrip", "text", 0),
  k("vtt", "vtt", "text/vtt", "text", 0),
  k("shell", "sh bash zsh py pl rb js mjs cjs command run", "text/x-script", "script", 1),
  k("bat", "bat cmd", "application/x-bat", "script", 1),
  k("php", "php php3 php5 phtml", "application/x-php", "script", 1),
  k("png", "png apng", "image/png", "image", 0),
  k("jpg", "jpg jpeg jpe jfif", "image/jpeg", "image", 0),
  k("gif", "gif", "image/gif", "image", 0),
  k("webp", "webp", "image/webp", "image", 0),
  k("bmp", "bmp dib", "image/bmp", "image", 0),
  k("ico", "ico cur", "image/vnd.microsoft.icon", "image", 0),
  k("tiff", "tif tiff", "image/tiff", "image", 0),
  k("psd", "psd", "image/vnd.adobe.photoshop", "image", 0),
  k("heic", "heic heif hif", "image/heic", "image", 0),
  k("avif", "avif", "image/avif", "image", 0),
  k("jxl", "jxl", "image/jxl", "image", 0),
  k("svg", "svg", "image/svg+xml", "image", 0),
  k("mp3", "mp3", "audio/mpeg", "audio", 0),
  k("aac", "aac adts", "audio/aac", "audio", 0),
  k("wav", "wav wave", "audio/wav", "audio", 0),
  k("flac", "flac", "audio/flac", "audio", 0),
  k("ogg", "ogg oga ogv opus", "audio/ogg", "audio", 0),
  k("m4a", "m4a m4b m4r", "audio/mp4", "audio", 0),
  k("midi", "mid midi kar", "audio/midi", "audio", 0),
  k("mp4", "mp4 m4v f4v", "video/mp4", "video", 0),
  k("mov", "mov qt", "video/quicktime", "video", 0),
  k("gp3", "3gp 3g2", "video/3gpp", "video", 0),
  k("webm", "webm", "video/webm", "video", 0),
  k("mkv", "mkv mka mk3d", "video/x-matroska", "video", 0),
  k("avi", "avi", "video/x-msvideo", "video", 0),
  k("pdf", "pdf", "application/pdf", "document", 0),
  k("docx", "docx docm dotx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "document", 0),
  k("xlsx", "xlsx xlsm xltx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "document", 0),
  k("pptx", "pptx pptm potx ppsx", "application/vnd.openxmlformats-officedocument.presentationml.presentation", "document", 0),
  k("odf", "odt ods odp odg odf", "application/vnd.oasis.opendocument", "document", 0),
  k("epub", "epub", "application/epub+zip", "document", 0),
  k("rtf", "rtf", "application/rtf", "document", 0),
  k("ole", "doc xls ppt msi msg pub vsd dot xlt", "application/x-ole-storage", "document", 0),
  k("zip", "zip", "application/zip", "archive", 0),
  k("rar", "rar", "application/vnd.rar", "archive", 0),
  k("sevenz", "7z", "application/x-7z-compressed", "archive", 0),
  k("gzip", "gz tgz", "application/gzip", "archive", 0),
  k("bzip2", "bz2 tbz2", "application/x-bzip2", "archive", 0),
  k("xz", "xz txz", "application/x-xz", "archive", 0),
  k("zstd", "zst", "application/zstd", "archive", 0),
  k("tar", "tar", "application/x-tar", "archive", 0),
  k("cab", "cab", "application/vnd.ms-cab-compressed", "archive", 0),
  k("iso", "iso", "application/x-iso9660-image", "archive", 0),
  k("jar", "jar war ear", "application/java-archive", "program", 1),
  k("apk", "apk xapk", "application/vnd.android.package-archive", "program", 1),
  k("exe", "exe scr com sys drv cpl efi", "application/vnd.microsoft.portable-executable", "program", 2),
  k("dll", "dll ocx", "application/vnd.microsoft.portable-executable", "program", 2),
  k("elf", "elf so", "application/x-elf", "program", 2),
  k("macho", "macho dylib", "application/x-mach-binary", "program", 2),
  k("class", "class", "application/java-vm", "program", 1),
  k("dex", "dex", "application/vnd.android.dex", "program", 1),
  k("lnk", "lnk", "application/x-ms-shortcut", "program", 1),
  k("sqlite", "sqlite sqlite3 db db3", "application/vnd.sqlite3", "data", 0),
  k("wasm", "wasm", "application/wasm", "data", 0),
  k("woff", "woff", "font/woff", "font", 0),
  k("woff2", "woff2", "font/woff2", "font", 0),
  k("ttf", "ttf", "font/ttf", "font", 0),
  k("otf", "otf", "font/otf", "font", 0),
  k("ttc", "ttc", "font/collection", "font", 0),
];
const KIND_BY_ID = new Map<string, Kind>();
const KIND_BY_EXT = new Map<string, Kind>();
for (const kd of KINDS) {
  KIND_BY_ID.set(kd.id, kd);
  for (const e of kd.exts) {
    if (!KIND_BY_EXT.has(e)) KIND_BY_EXT.set(e, kd);
  }
}
function kindOf(id: string): Kind {
  return KIND_BY_ID.get(id) ?? UNKNOWN_KIND;
}
export function knownKindIds(): string[] {
  return KINDS.filter((kd) => kd.id !== "empty" && kd.id !== "unknown").map((kd) => kd.id);
}
const DECOY = "pdf doc docx xls xlsx ppt pptx jpg jpeg png gif txt mp3 mp4 zip rtf csv".split(" ");
const DANGER = "exe scr com pif msi bat cmd ps1 vbs vbe wsf jar lnk hta apk reg cpl msc jse dll".split(" ");
const PLAIN_OK = "csv tsv tab bat cmd php php3 php5 phtml".split(" ");
const ZIP_BASED = "docx xlsx pptx odf epub jar apk".split(" ");
const SCRIPT_EXTS = "ps1 vbs vbe wsf hta jse reg".split(" ");
function at(b: Uint8Array, i: number): number {
  return b[i] ?? 0;
}
function has(b: Uint8Array, sig: number[], off: number): boolean {
  if (off < 0) return false;
  if (off + sig.length > b.length) return false;
  for (let i = 0; i < sig.length; i += 1) {
    if (at(b, off + i) !== (sig[i] ?? -1)) return false;
  }
  return true;
}
function txt(b: Uint8Array, off: number, len: number): string {
  let s = "";
  const end = Math.min(b.length, off + len);
  for (let i = off; i < end; i += 1) s += String.fromCharCode(at(b, i));
  return s;
}
function u32le(b: Uint8Array, off: number): number {
  return at(b, off) + at(b, off + 1) * 256 + at(b, off + 2) * 65536 + at(b, off + 3) * 16777216;
}
function found(id: string): Found {
  return { id: id, detail: "", junk: 0 };
}
function decodeText(sample: Uint8Array, label: string): string {
  try {
    return new TextDecoder(label).decode(sample as BufferSource);
  } catch {
    return txt(sample, 0, sample.length);
  }
}
function peKind(b: Uint8Array): string {
  const pe = u32le(b, 0x3c);
  if (pe < 64) return "";
  if (pe + 24 > b.length) return "";
  if (!has(b, [0x50, 0x45, 0, 0], pe)) return "";
  const chars = at(b, pe + 22) + at(b, pe + 23) * 256;
  return (chars & 0x2000) !== 0 ? "dll" : "exe";
}
function starts(s: string, p: string): boolean {
  return s.indexOf(p) === 0;
}
function zipKind(head: Uint8Array, tail: Uint8Array): Found {
  const hay = txt(head, 0, head.length) + " " + txt(tail, 0, tail.length);
  const inHay = (s: string) => hay.indexOf(s) >= 0;
  const mt = txt(head, 30, 8) === "mimetype" ? txt(head, 38, 80) : "";
  if (inHay("AndroidManifest.xml") && (inHay("classes.dex") || inHay("resources.arsc") || inHay("META-INF/com/android"))) {
    return found("apk");
  }
  if (starts(mt, "application/epub+zip")) return found("epub");
  if (starts(mt, "application/vnd.oasis.opendocument")) return found("odf");
  if (inHay("[Content_Types].xml")) {
    let id = "";
    if (inHay("word/document")) id = "docx";
    else if (inHay("xl/workbook")) id = "xlsx";
    else if (inHay("ppt/presentation")) id = "pptx";
    else if (inHay("word/")) id = "docx";
    else if (inHay("xl/")) id = "xlsx";
    else if (inHay("ppt/")) id = "pptx";
    if (id !== "") {
      const f = found(id);
      if (inHay("vbaProject.bin")) f.detail = "macro";
      return f;
    }
  }
  if (inHay("META-INF/MANIFEST.MF")) return found("jar");
  return found("zip");
}
function detectText(b: Uint8Array, size: number): Found {
  const sample = b.subarray(0, Math.min(b.length, 8192));
  if (sample.length === 0) return found("unknown");
  let text = "";
  let utf16 = false;
  if (has(sample, [0xff, 0xfe], 0)) {
    text = decodeText(sample, "utf-16le");
    utf16 = true;
  } else if (has(sample, [0xfe, 0xff], 0)) {
    text = decodeText(sample, "utf-16be");
    utf16 = true;
  } else {
    let bad = 0;
    for (let i = 0; i < sample.length; i += 1) {
      const c = at(sample, i);
      if (c === 0) return found("unknown");
      if (c < 9) bad += 1;
      else if (c > 13 && c < 32 && c !== 27) bad += 1;
      else if (c === 127) bad += 1;
    }
    if (bad > sample.length * 0.02) return found("unknown");
    text = decodeText(sample, "utf-8");
  }
  if (utf16) {
    let ctl = 0;
    for (let i = 0; i < text.length; i += 1) {
      if (text.charCodeAt(i) < 9) ctl += 1;
    }
    if (ctl > text.length * 0.02) return found("unknown");
  }
  const lead = text.replace(/^\s+/, "");
  const low = lead.replace(/^(<!--[\s\S]*?-->\s*)+/, "").slice(0, 400).toLowerCase();
  let id = "txt";
  let detail = "";
  const first = lead.charAt(0);
  const isJsonStart = first !== "" && "{[".indexOf(first) >= 0;
  if (starts(low, "<svg")) {
    id = "svg";
  } else if (starts(low, "<?xml") && low.indexOf("<svg") > 0) {
    id = "svg";
  } else if (
    starts(low, "<!doctype html") ||
    starts(low, "<html") ||
    starts(low, "<head") ||
    starts(low, "<body")
  ) {
    id = "html";
  } else if (starts(low, "<?xml")) {
    id = "xml";
  } else if (starts(low, "<?php")) {
    id = "php";
  } else if (starts(low, "#!")) {
    id = "shell";
  } else if (/^@echo\s+off/.test(low)) {
    id = "bat";
  } else if (starts(low, "-----begin ")) {
    id = "pem";
    if (text.indexOf("PRIVATE KEY") >= 0) detail = "privkey";
  } else if (starts(low, "begin:vcard")) {
    id = "vcf";
  } else if (starts(low, "begin:vcalendar")) {
    id = "ics";
  } else if (starts(low, "webvtt")) {
    id = "vtt";
  } else if (/^\d+\s*\r?\n\d\d:\d\d:\d\d[,.]\d\d\d\s*-->/.test(lead.slice(0, 200))) {
    id = "srt";
  } else if (isJsonStart) {
    if (size <= sample.length) {
      try {
        JSON.parse(text);
        id = "json";
      } catch {
        id = "txt";
      }
    } else if (/^[\[{]\s*["\[{\]}]/.test(lead)) {
      id = "json";
    }
  }
  if (id === "txt") {
    const lines = lead.split(/\r?\n/).filter((l) => l.length > 0).slice(0, 20);
    if (size > sample.length && lines.length > 2) lines.pop();
    if (lines.length >= 2) {
      const delims = [",", ";", "\t"];
      for (const d of delims) {
        const counts: number[] = [];
        for (const l of lines) counts.push(l.split(d).length - 1);
        const c0 = counts[0] ?? 0;
        let same = c0 >= 1;
        for (const c of counts) {
          if (c !== c0) same = false;
        }
        if (same) {
          id = d === "\t" ? "tsv" : "csv";
          break;
        }
      }
    }
  }
  if (detail === "" && utf16) detail = "utf16";
  return { id: id, detail: detail, junk: 0 };
}
function detect(head: Uint8Array, tail: Uint8Array, size: number): Found {
  const b = head;
  if (size === 0) return found("empty");
  if (b.length === 0) return found("unknown");
  if (has(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0)) return found("png");
  if (has(b, [0xff, 0xd8, 0xff], 0)) return found("jpg");
  const a4 = txt(b, 0, 4);
  if (a4 === "GIF8") return found("gif");
  if (a4 === "RIFF") {
    const t = txt(b, 8, 4);
    if (t === "WEBP") return found("webp");
    if (t === "WAVE") return found("wav");
    if (t === "AVI ") return found("avi");
  }
  if (a4.indexOf("BM") === 0 && [12, 40, 52, 56, 64, 108, 124].indexOf(at(b, 14)) >= 0 && at(b, 15) === 0) {
    return found("bmp");
  }
  if (has(b, [0, 0, 1, 0], 0) && at(b, 4) > 0 && at(b, 5) === 0) return found("ico");
  if (has(b, [0, 0, 2, 0], 0) && at(b, 4) > 0 && at(b, 5) === 0) return found("ico");
  if (has(b, [0x49, 0x49, 0x2a, 0x00], 0)) return found("tiff");
  if (has(b, [0x4d, 0x4d, 0x00, 0x2a], 0)) return found("tiff");
  if (a4 === "8BPS") return found("psd");
  if (has(b, [0, 0, 0, 0x0c, 0x4a, 0x58, 0x4c, 0x20, 0x0d, 0x0a, 0x87, 0x0a], 0)) return found("jxl");
  if (b.length >= 12 && txt(b, 4, 4) === "ftyp") {
    const brand = txt(b, 8, 4);
    if ((brand === "mif1" || brand === "msf1") && txt(b, 16, 24).indexOf("avif") >= 0) return found("avif");
    if (["heic", "heix", "hevc", "hevx", "heim", "heis", "mif1", "msf1"].indexOf(brand) >= 0) return found("heic");
    if (["avif", "avis"].indexOf(brand) >= 0) return found("avif");
    if (brand === "qt  ") return found("mov");
    if (["M4A ", "M4B "].indexOf(brand) >= 0) return found("m4a");
    if (brand.indexOf("3g") === 0) return found("gp3");
    if (brand !== "crx ") return found("mp4");
  }
  if (has(b, [0x1a, 0x45, 0xdf, 0xa3], 0)) {
    return txt(b, 0, 200).toLowerCase().indexOf("webm") >= 0 ? found("webm") : found("mkv");
  }
  if (a4 === "OggS") return found("ogg");
  if (a4 === "fLaC") return found("flac");
  if (a4 === "MThd") return found("midi");
  if (txt(b, 0, 5) === "%PDF-") return found("pdf");
  if (has(b, [0x50, 0x4b, 3, 4], 0)) return zipKind(head, tail);
  if (has(b, [0x50, 0x4b, 5, 6], 0)) return found("zip");
  if (a4 === "Rar!" && at(b, 4) === 0x1a) return found("rar");
  if (has(b, [0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c], 0)) return found("sevenz");
  if (has(b, [0x1f, 0x8b, 0x08], 0)) return found("gzip");
  if (txt(b, 0, 3) === "BZh" && at(b, 3) >= 0x31 && at(b, 3) <= 0x39) return found("bzip2");
  if (has(b, [0xfd, 0x37, 0x7a, 0x58, 0x5a, 0x00], 0)) return found("xz");
  if (has(b, [0x28, 0xb5, 0x2f, 0xfd], 0)) return found("zstd");
  if (a4 === "MSCF") return found("cab");
  if (txt(b, 257, 5) === "ustar") return found("tar");
  if (txt(b, 32769, 5) === "CD001") return found("iso");
  if (a4.indexOf("MZ") === 0) {
    const p = peKind(b);
    if (p !== "") return found(p);
  }
  if (has(b, [0x7f, 0x45, 0x4c, 0x46], 0)) return found("elf");
  if (has(b, [0xfe, 0xed, 0xfa, 0xce], 0)) return found("macho");
  if (has(b, [0xfe, 0xed, 0xfa, 0xcf], 0)) return found("macho");
  if (has(b, [0xce, 0xfa, 0xed, 0xfe], 0)) return found("macho");
  if (has(b, [0xcf, 0xfa, 0xed, 0xfe], 0)) return found("macho");
  if (has(b, [0xca, 0xfe, 0xba, 0xbe], 0)) {
    const major = at(b, 6) * 256 + at(b, 7);
    if (major >= 45 && major <= 90) return found("class");
    const n = at(b, 4) * 16777216 + at(b, 5) * 65536 + at(b, 6) * 256 + at(b, 7);
    if (n >= 1 && n < 20) return found("macho");
  }
  if (a4 === "dex\n") return found("dex");
  if (txt(b, 0, 15) === "SQLite format 3") return found("sqlite");
  if (has(b, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1], 0)) return found("ole");
  if (txt(b, 0, 5) === "{\\rtf") return found("rtf");
  if (a4 === "wOFF") return found("woff");
  if (a4 === "wOF2") return found("woff2");
  if (a4 === "OTTO") return found("otf");
  if (a4 === "ttcf") return found("ttc");
  if (a4 === "true") return found("ttf");
  if (has(b, [0, 1, 0, 0], 0) && at(b, 4) === 0 && at(b, 5) >= 4 && at(b, 5) <= 64) return found("ttf");
  if (has(b, [0x4c, 0, 0, 0, 0x01, 0x14, 0x02, 0, 0, 0, 0, 0, 0xc0, 0, 0, 0, 0, 0, 0, 0x46], 0)) {
    return found("lnk");
  }
  if (has(b, [0, 0x61, 0x73, 0x6d], 0)) return found("wasm");
  if (at(b, 0) === 0xff && at(b, 1) === 0xf1) return found("aac");
  if (at(b, 0) === 0xff && at(b, 1) === 0xf9) return found("aac");
  if (a4.indexOf("ID3") === 0) return found("mp3");
  if (at(b, 0) === 0xff && at(b, 1) !== 0xfe && (at(b, 1) & 0xe0) === 0xe0) {
    const layer = (at(b, 1) >> 1) & 3;
    const ver = (at(b, 1) >> 3) & 3;
    const br = at(b, 2) >> 4;
    const sr = (at(b, 2) >> 2) & 3;
    if (layer !== 0 && ver !== 1 && br !== 15 && sr !== 3) return found("mp3");
  }
  const pdfAt = txt(b, 0, 1024).indexOf("%PDF-");
  const end = tail.length > 0 ? tail : head;
  if (pdfAt > 0 && txt(end, 0, end.length).indexOf("%%EOF") >= 0) {
    const f = found("pdf");
    f.junk = pdfAt;
    return f;
  }
  return detectText(b, size);
}
function judge(kind: Kind, ext: string, partial: boolean): { status: string; level: number } {
  if (kind.id === "empty") return { status: "empty", level: 2 };
  if (kind.id === "unknown") return { status: "unknown", level: 1 };
  if (ext === "") return { status: "noext", level: 1 };
  if (kind.exts.indexOf(ext) >= 0) return { status: "match", level: 0 };
  if (kind.id === "txt" && PLAIN_OK.indexOf(ext) >= 0) return { status: "match", level: 0 };
  const ek = KIND_BY_EXT.get(ext);
  if (ek === undefined) return { status: "otherext", level: 1 };
  if (ek.id === "txt" && kind.group === "text") return { status: "match", level: 0 };
  if (partial && kind.id === "zip" && ZIP_BASED.indexOf(ek.id) >= 0) return { status: "partialzip", level: 1 };
  if (ek.group === kind.group) return { status: "samegroup", level: 1 };
  if (kind.risk === 2 || kind.id === "lnk") return { status: "disguised", level: 3 };
  return { status: "different", level: 2 };
}
function noteLevel(code: string): number {
  if (code === "double") return 3;
  if (code === "bidi") return 3;
  if (code === "macro") return 2;
  if (code === "privkey") return 2;
  if (code === "junk") return 1;
  if (code === "program") return 1;
  return 0;
}
export function extOf(name: string): string {
  const i = name.lastIndexOf(".");
  if (i < 0) return "";
  const e = name.slice(i + 1).trim().toLowerCase();
  if (e.length > 12) return "";
  if (e.indexOf(" ") >= 0) return "";
  return e;
}
function isDouble(name: string): boolean {
  const parts = name.toLowerCase().split(".").map((p) => p.trim());
  if (parts.length < 3) return false;
  const last = parts[parts.length - 1] ?? "";
  const prev = parts[parts.length - 2] ?? "";
  return DANGER.indexOf(last) >= 0 && DECOY.indexOf(prev) >= 0;
}
function hasBidi(name: string): boolean {
  for (let i = 0; i < name.length; i += 1) {
    const c = name.charCodeAt(i);
    if (c >= 0x202a && c <= 0x202e) return true;
    if (c >= 0x2066 && c <= 0x2069) return true;
  }
  return false;
}
export function analyze(head: Uint8Array, tail: Uint8Array, size: number, name: string, partial = false): Analysis {
  const ext = extOf(name);
  const f = detect(head, tail, size);
  const kind = kindOf(f.id === "mp4" && ["m4a", "m4b", "m4r"].indexOf(ext) >= 0 ? "m4a" : f.id);
  const j = judge(kind, ext, partial);
  let mime = kind.mime;
  if (kind.id === "odf") {
    const m = txt(head, 38, 80).match(/^application\/vnd\.oasis\.opendocument\.[a-z-]+/);
    if (m) mime = m[0];
  }
  const notes: string[] = [];
  if (f.detail !== "") notes.push(f.detail);
  if (f.junk > 0) notes.push("junk");
  if (
    (kind.risk === 2 && j.status !== "disguised") ||
    SCRIPT_EXTS.indexOf(ext) >= 0 ||
    (kind.id === "ole" && ext === "msi")
  ) {
    notes.push("program");
  }
  if (isDouble(name)) notes.push("double");
  if (hasBidi(name)) notes.push("bidi");
  let level = j.level;
  for (const c of notes) {
    const nl = noteLevel(c);
    if (nl > level) level = nl;
  }
  const n = Math.min(head.length, 16);
  const hexParts: string[] = [];
  let asc = "";
  for (let i = 0; i < n; i += 1) {
    const v = at(head, i);
    hexParts.push((v < 16 ? "0" : "") + v.toString(16).toUpperCase());
    asc += v >= 32 && v <= 126 ? String.fromCharCode(v) : ".";
  }
  return {
    kindId: kind.id,
    mime: mime,
    group: kind.group,
    ext: ext,
    status: j.status,
    level: level,
    notes: notes,
    firstHex: hexParts.join(" "),
    firstAscii: asc,
  };
}
export function failedAnalysis(name: string): Analysis {
  return {
    kindId: "unknown",
    mime: "application/octet-stream",
    group: "other",
    ext: extOf(name),
    status: "unreadable",
    level: 2,
    notes: [],
    firstHex: "",
    firstAscii: "",
  };
}
export function summarize(list: Analysis[]): Summary {
  const counts = [0, 0, 0, 0];
  for (const a of list) {
    const i = Math.max(0, Math.min(3, a.level));
    counts[i] = (counts[i] ?? 0) + 1;
  }
  return { total: list.length, counts: counts };
}
export function hexToBytes(text: string): { bytes: Uint8Array; odd: boolean; cut: boolean } {
  const clean = text.replace(/0x/gi, "").replace(/[^0-9a-fA-F]/g, "");
  const odd = clean.length % 2 === 1;
  let n = Math.floor(clean.length / 2);
  const cut = n > HEAD_BYTES;
  if (cut) n = HEAD_BYTES;
  const out = new Uint8Array(n);
  for (let i = 0; i < n; i += 1) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return { bytes: out, odd: odd, cut: cut };
}
export function fmtSize(n: number): string {
  if (n < 1024) return String(n) + " B";
  const units = ["KB", "MB", "GB", "TB"];
  let v = n / 1024;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v = v / 1024;
    i += 1;
  }
  return (v >= 100 ? v.toFixed(0) : v.toFixed(1)) + " " + (units[i] ?? "KB");
}
export function csvCell(v: string): string {
  let s = v;
  const c = s.charAt(0);
  if (c !== "" && "=+-@\t\r".indexOf(c) >= 0) s = "'" + s;
  if (s.indexOf(",") >= 0 || s.indexOf('"') >= 0 || s.indexOf("\n") >= 0 || s.indexOf("\r") >= 0) {
    s = '"' + s.split('"').join('""') + '"';
  }
  return s;
}
function codes(s: string): number[] {
  const out: number[] = [];
  for (let i = 0; i < s.length; i += 1) out.push(s.charCodeAt(i) % 256);
  return out;
}
function fakeExe(): number[] {
  const out: number[] = [];
  for (let i = 0; i < 96; i += 1) out.push(0);
  out[0] = 0x4d;
  out[1] = 0x5a;
  out[0x3c] = 0x40;
  out[0x40] = 0x50;
  out[0x41] = 0x45;
  out[0x40 + 22] = 0x02;
  out[0x40 + 23] = 0x01;
  return out;
}
const PNG_BYTES = [
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 0, 1, 0, 0, 0, 1,
];
export const HEX_EXAMPLE = "89 50 4E 47 0D 0A 1A 0A 00 00 00 0D 49 48 44 52";
export const HEX_EXAMPLE_NAME = "holiday.jpg";
const EXAMPLE_FILES: { name: string; bytes: number[] }[] = [
  { name: "holiday.jpg", bytes: PNG_BYTES },
  { name: "invoice.pdf.exe", bytes: fakeExe() },
  { name: "photo.png", bytes: PNG_BYTES },
  {
    name: "report.docx",
    bytes: [0x50, 0x4b, 3, 4].concat(codes("[Content_Types].xml word/document.xml _rels/.rels")),
  },
  {
    name: "budget.xlsx",
    bytes: [0x50, 0x4b, 3, 4].concat(codes("[Content_Types].xml xl/workbook.xml xl/vbaProject.bin")),
  },
  { name: "notes.txt", bytes: codes("Meeting notes\n- call Sam\n- send file\n") },
  { name: "song.mp3", bytes: codes("%PDF-1.7\n%test\n") },
  { name: "data.csv", bytes: codes("name,age\nAnna,30\nBen,41\n") },
];
export function exampleItems(): ExampleItem[] {
  return EXAMPLE_FILES.map((ex) => ({
    name: ex.name,
    size: ex.bytes.length,
    result: analyze(new Uint8Array(ex.bytes), new Uint8Array(0), ex.bytes.length, ex.name),
  }));
}
