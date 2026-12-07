/* CSV Cleaner engine. Pure functions, no DOM. */

export const MAX_FILE_BYTES = 26214400;
export const MAX_ROWS = 500000;
export const MAX_COLUMNS = 200;
export const MAX_PASTE_CHARS = 5000000;
export const MAX_COPY_BYTES = 5000000;
export const PREVIEW_ROWS = 50;

const YIELD_EVERY = 20000;
const KEY_SEPARATOR = "\u0001";

export class CsvError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = "CsvError";
    this.code = code;
  }
}

export function errorCode(e: unknown): string {
  if (e instanceof CsvError) return e.code;
  return "unknown";
}

export type Options = {
  hasHeader: boolean;
  trim: boolean;
  collapseSpaces: boolean;
  caseMode: string;
  removeEmptyRows: boolean;
  removeEmptyCols: boolean;
  dedupe: boolean;
  dedupeIgnoreCase: boolean;
  dedupeCols: number[];
  deleteCols: number[];
  filterCol: number;
  filterText: string;
  filterKeep: boolean;
  sortCol: number;
  sortDesc: boolean;
  outDelim: string;
  quoteAll: boolean;
  crlf: boolean;
  bom: boolean;
};

export type OptionPatch = {
  hasHeader?: boolean;
  trim?: boolean;
  collapseSpaces?: boolean;
  caseMode?: string;
  removeEmptyRows?: boolean;
  removeEmptyCols?: boolean;
  dedupe?: boolean;
  dedupeIgnoreCase?: boolean;
  dedupeCols?: number[];
  deleteCols?: number[];
  filterCol?: number;
  filterText?: string;
  filterKeep?: boolean;
  sortCol?: number;
  sortDesc?: boolean;
  outDelim?: string;
  quoteAll?: boolean;
  crlf?: boolean;
  bom?: boolean;
};

export function defaultOptions(): Options {
  return {
    hasHeader: true,
    trim: true,
    collapseSpaces: true,
    caseMode: "keep",
    removeEmptyRows: true,
    removeEmptyCols: true,
    dedupe: true,
    dedupeIgnoreCase: true,
    dedupeCols: [],
    deleteCols: [],
    filterCol: -1,
    filterText: "",
    filterKeep: true,
    sortCol: -1,
    sortDesc: false,
    outDelim: ",",
    quoteAll: false,
    crlf: false,
    bom: false,
  };
}

export type Stats = {
  rowsIn: number;
  rowsOut: number;
  emptyRemoved: number;
  dupesRemoved: number;
  filteredOut: number;
  colsIn: number;
  colsOut: number;
  cellsChanged: number;
};

export type CleanResult = {
  header: string[];
  body: string[][];
  stats: Stats;
};

export function emptyResult(): CleanResult {
  return {
    header: [],
    body: [],
    stats: {
      rowsIn: 0,
      rowsOut: 0,
      emptyRemoved: 0,
      dupesRemoved: 0,
      filteredOut: 0,
      colsIn: 0,
      colsOut: 0,
      cellsChanged: 0,
    },
  };
}

export function formatBytes(n: number): string {
  if (n < 1024) return n + " B";
  if (n < 1048576) return (n / 1024).toFixed(1) + " KB";
  if (n < 1073741824) return (n / 1048576).toFixed(1) + " MB";
  return (n / 1073741824).toFixed(2) + " GB";
}

export function pause(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(undefined), ms);
  });
}

function readWithReader(file: File): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const r = reader.result;
      if (r instanceof ArrayBuffer) {
        resolve(r);
      } else {
        reject(new Error("Unexpected read result"));
      }
    };
    reader.onerror = () => {
      reject(reader.error ?? new Error("Read failed"));
    };
    reader.readAsArrayBuffer(file);
  });
}

export async function readFileBuffer(file: File): Promise<ArrayBuffer> {
  try {
    return await file.arrayBuffer();
  } catch {
    /* try FileReader next */
  }
  try {
    return await readWithReader(file);
  } catch {
    /* retry once after a short wait */
  }
  await pause(150);
  try {
    return await readWithReader(file);
  } catch {
    throw new CsvError("read", "The file could not be read.");
  }
}

export type Decoded = { text: string; fallback: boolean };

function stripBom(text: string): string {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

export function decodeBytes(buf: ArrayBuffer): Decoded {
  const b = new Uint8Array(buf);
  const b0 = b[0] ?? 0;
  const b1 = b[1] ?? 0;
  if (b0 === 0xff && b1 === 0xfe) {
    return { text: new TextDecoder("utf-16le").decode(buf), fallback: false };
  }
  if (b0 === 0xfe && b1 === 0xff) {
    return { text: new TextDecoder("utf-16be").decode(buf), fallback: false };
  }
  try {
    const t = new TextDecoder("utf-8", { fatal: true }).decode(buf);
    return { text: stripBom(t), fallback: false };
  } catch {
    const t2 = new TextDecoder("windows-1252").decode(buf);
    return { text: t2, fallback: true };
  }
}

function lineCounts(sample: string, cand: string): number[] {
  const counts = [] as number[];
  let inQ = false;
  let c = 0;
  let started = false;
  for (let i = 0; i < sample.length && counts.length < 6; i++) {
    const ch = sample.charAt(i);
    if (ch === '"') {
      inQ = !inQ;
      started = true;
      continue;
    }
    if (!inQ && "\r\n".indexOf(ch) >= 0) {
      if (started) counts.push(c);
      c = 0;
      started = false;
      continue;
    }
    started = true;
    if (!inQ && ch === cand) c++;
  }
  if (started && counts.length < 6) counts.push(c);
  return counts;
}

export function detectDelimiter(text: string): string {
  const candidates = [",", ";", "\t", "\u007c"];
  const sample = text.slice(0, 20000);
  let best = ",";
  let bestScore = 0;
  for (const cand of candidates) {
    const counts = lineCounts(sample, cand);
    if (counts.length === 0) continue;
    let min = counts[0] ?? 0;
    for (const v of counts) {
      if (v < min) min = v;
    }
    const first = counts[0] ?? 0;
    const score = min * 1000 + first;
    if (score > bestScore) {
      bestScore = score;
      best = cand;
    }
  }
  return best;
}

export function delimiterName(d: string): string {
  if (d === ",") return "Comma";
  if (d === ";") return "Semicolon";
  if (d === "\t") return "Tab";
  if (d === "\u007c") return "Pipe";
  return "Custom";
}

export type ParseResult = {
  rows: string[][];
  maxCols: number;
  unclosed: boolean;
};

export async function parseCsv(
  text: string,
  delimiter: string,
  isCancelled: () => boolean
): Promise<ParseResult> {
  const rows = [] as string[][];
  const n = text.length;
  let row = [] as string[];
  let field = "";
  let inQuotes = false;
  let i = 0;
  let maxCols = 0;
  let sinceYield = 0;

  while (i < n) {
    if (inQuotes) {
      const q = text.indexOf('"', i);
      if (q < 0) {
        field += text.slice(i);
        i = n;
        break;
      }
      field += text.slice(i, q);
      if (text.charAt(q + 1) === '"') {
        field += '"';
        i = q + 2;
      } else {
        inQuotes = false;
        i = q + 1;
      }
      continue;
    }
    const c = text.charAt(i);
    if (c === delimiter) {
      row.push(field);
      field = "";
      i++;
      continue;
    }
    if ("\r\n".indexOf(c) >= 0) {
      row.push(field);
      field = "";
      if (c === "\r" && text.charAt(i + 1) === "\n") i++;
      i++;
      rows.push(row);
      if (row.length > maxCols) maxCols = row.length;
      row = [];
      if (rows.length > MAX_ROWS) {
        throw new CsvError("toomanyrows", "Too many rows.");
      }
      sinceYield++;
      if (sinceYield >= YIELD_EVERY) {
        sinceYield = 0;
        await pause(0);
        if (isCancelled()) throw new CsvError("cancelled", "Stopped.");
      }
      continue;
    }
    if (c === '"' && field === "") {
      inQuotes = true;
      i++;
      continue;
    }
    let j = i + 1;
    while (j < n) {
      const d = text.charAt(j);
      if (d === delimiter) break;
      if (d === "\n") break;
      if (d === "\r") break;
      j++;
    }
    field += text.slice(i, j);
    i = j;
  }

  if (field !== "" ? true : row.length > 0) {
    row.push(field);
    rows.push(row);
    if (row.length > maxCols) maxCols = row.length;
    if (rows.length > MAX_ROWS) {
      throw new CsvError("toomanyrows", "Too many rows.");
    }
  }
  return { rows: rows, maxCols: maxCols, unclosed: inQuotes };
}

function titleCase(s: string): string {
  const lower = s.toLowerCase();
  let out = "";
  let up = true;
  for (let i = 0; i < lower.length; i++) {
    const ch = lower.charAt(i);
    if (up && ch !== " ") {
      out += ch.toUpperCase();
      up = false;
    } else {
      out += ch;
    }
    if (ch === " ") up = true;
  }
  return out;
}

export async function cleanRows(
  rows: string[][],
  width: number,
  opts: Options,
  isCancelled: () => boolean
): Promise<CleanResult> {
  const hasHeader = opts.hasHeader && rows.length > 0;
  const firstRow = rows[0] ?? [];
  const header = [] as string[];
  for (let c = 0; c < width; c++) {
    let label = hasHeader ? (firstRow[c] ?? "") : "";
    if (opts.trim) label = label.trim();
    if (label.trim() === "") label = "Column " + (c + 1);
    header.push(label);
  }

  const start = hasHeader ? 1 : 0;
  const needle = opts.filterText.trim().toLowerCase();
  const filterIdx = opts.filterCol >= 0 && opts.filterCol < width ? opts.filterCol : -1;
  const keyCols = [] as number[];
  for (const c of opts.dedupeCols) {
    if (c >= 0 && c < width) keyCols.push(c);
  }
  const seen = new Set<string>();
  let kept = [] as string[][];
  let emptyRemoved = 0;
  let dupes = 0;
  let filtered = 0;
  let changed = 0;
  const tidy = opts.trim ? true : opts.collapseSpaces ? true : opts.caseMode !== "keep";

  for (let r = start; r < rows.length; r++) {
    const src = rows[r] ?? [];
    const out = [] as string[];
    let allEmpty = true;
    for (let c = 0; c < width; c++) {
      let v = src[c] ?? "";
      if (tidy) {
        const before = v;
        if (opts.trim) v = v.trim();
        if (opts.collapseSpaces) v = v.replace(/\s+/g, " ");
        if (opts.caseMode === "lower") {
          v = v.toLowerCase();
        } else if (opts.caseMode === "upper") {
          v = v.toUpperCase();
        } else if (opts.caseMode === "title") {
          v = titleCase(v);
        }
        if (v !== before) changed++;
      }
      if (allEmpty && v.trim() !== "") allEmpty = false;
      out.push(v);
    }

    if (allEmpty && opts.removeEmptyRows) {
      emptyRemoved++;
    } else {
      let skip = false;
      if (needle !== "") {
        const target = filterIdx >= 0 ? (out[filterIdx] ?? "") : out.join(KEY_SEPARATOR);
        const has = target.toLowerCase().indexOf(needle) >= 0;
        if (opts.filterKeep ? !has : has) {
          filtered++;
          skip = true;
        }
      }
      if (!skip && opts.dedupe) {
        let key = "";
        if (keyCols.length === 0) {
          key = out.join(KEY_SEPARATOR);
        } else {
          const parts = [] as string[];
          for (const c of keyCols) parts.push(out[c] ?? "");
          key = parts.join(KEY_SEPARATOR);
        }
        if (opts.dedupeIgnoreCase) key = key.toLowerCase();
        if (seen.has(key)) {
          dupes++;
          skip = true;
        } else {
          seen.add(key);
        }
      }
      if (!skip) kept.push(out);
    }

    if ((r - start) % YIELD_EVERY === YIELD_EVERY - 1) {
      await pause(0);
      if (isCancelled()) throw new CsvError("cancelled", "Stopped.");
    }
  }

  const drop = new Set<number>();
  for (const c of opts.deleteCols) {
    if (c >= 0 && c < width) drop.add(c);
  }
  if (opts.removeEmptyCols && kept.length > 0) {
    for (let c = 0; c < width; c++) {
      if (drop.has(c)) continue;
      let any = false;
      for (let r = 0; r < kept.length; r++) {
        const row = kept[r] ?? [];
        if ((row[c] ?? "").trim() !== "") {
          any = true;
          break;
        }
      }
      if (!any) drop.add(c);
    }
  }

  const keepIdx = [] as number[];
  for (let c = 0; c < width; c++) {
    if (!drop.has(c)) keepIdx.push(c);
  }
  if (keepIdx.length === 0) {
    throw new CsvError("nocolumns", "All columns were removed.");
  }

  let outHeader = header;
  if (drop.size > 0) {
    outHeader = [] as string[];
    for (const idx of keepIdx) outHeader.push(header[idx] ?? "");
    const projected = [] as string[][];
    for (let r = 0; r < kept.length; r++) {
      const row = kept[r] ?? [];
      const o = [] as string[];
      for (const idx of keepIdx) o.push(row[idx] ?? "");
      projected.push(o);
    }
    kept = projected;
  }

  const pos = opts.sortCol >= 0 ? keepIdx.indexOf(opts.sortCol) : -1;
  if (pos >= 0) {
    let numeric = true;
    let seenValue = false;
    for (let r = 0; r < kept.length; r++) {
      const v = (kept[r] ?? [])[pos] ?? "";
      if (v.trim() === "") continue;
      seenValue = true;
      if (!Number.isFinite(Number(v))) {
        numeric = false;
        break;
      }
    }
    if (!seenValue) numeric = false;
    const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });
    const dir = opts.sortDesc ? -1 : 1;
    kept.sort((a, b) => {
      const x = a[pos] ?? "";
      const y = b[pos] ?? "";
      if (x.trim() === "") return y.trim() === "" ? 0 : 1;
      if (y.trim() === "") return -1;
      if (numeric) return (Number(x) - Number(y)) * dir;
      return collator.compare(x, y) * dir;
    });
  }

  return {
    header: outHeader,
    body: kept,
    stats: {
      rowsIn: rows.length - start,
      rowsOut: kept.length,
      emptyRemoved: emptyRemoved,
      dupesRemoved: dupes,
      filteredOut: filtered,
      colsIn: width,
      colsOut: keepIdx.length,
      cellsChanged: changed,
    },
  };
}

function needsQuote(v: string, delim: string): boolean {
  if (v.indexOf(delim) >= 0) return true;
  if (v.indexOf('"') >= 0) return true;
  if (v.indexOf("\n") >= 0) return true;
  if (v.indexOf("\r") >= 0) return true;
  return false;
}

function lineOf(cells: string[], delim: string, all: boolean): string {
  const out = [] as string[];
  for (const v of cells) {
    if (all ? true : needsQuote(v, delim)) {
      out.push('"' + v.split('"').join('""') + '"');
    } else {
      out.push(v);
    }
  }
  if (out.length === 1 && out[0] === "") return '""';
  return out.join(delim);
}

export function buildOutput(header: string[], body: string[][], opts: Options): Blob {
  const eol = opts.crlf ? "\r\n" : "\n";
  const parts = [] as BlobPart[];
  if (opts.bom) parts.push("\ufeff");
  let pending = [] as string[];
  if (opts.hasHeader) pending.push(lineOf(header, opts.outDelim, opts.quoteAll));
  for (let r = 0; r < body.length; r++) {
    pending.push(lineOf(body[r] ?? [], opts.outDelim, opts.quoteAll));
    if (pending.length >= 5000) {
      parts.push(pending.join(eol) + eol);
      pending = [];
    }
  }
  if (pending.length > 0) parts.push(pending.join(eol) + eol);
  return new Blob(parts, { type: "text/csv;charset=utf-8" });
}

export function sampleCsv(): string {
  return [
    "Name,Email,City,Notes,Amount",
    " Ayesha Khan ,AYESHA@EXAMPLE.COM,Lahore,,1200",
    "Bilal Ahmed,bilal@example.com,  Karachi,,950",
    "ayesha khan,ayesha@example.com,Lahore,,1200",
    ",,,,",
    '"Malik, Sara",sara@example.com,Islamabad,,2100',
    "Bilal Ahmed,bilal@example.com,Karachi,,950",
    "Usman Ali,usman@example.com,Multan,,310",
  ].join("\n");
}
