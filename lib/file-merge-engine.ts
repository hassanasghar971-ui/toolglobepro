export const MAX_FILES = 300;
export const MAX_TOTAL_BYTES = 629145600;
export const PREVIEW_BYTES = 200000;
export const COPY_LIMIT_BYTES = 5242880;
export const SHARE_LIMIT_BYTES = 52428800;
export const HEAD_BYTES = 4096;
export const CSV_HEAD_BYTES = 1048576;

export const SEPARATORS = [
  { id: "auto", label: "New line if needed" },
  { id: "blank", label: "Blank line between" },
  { id: "none", label: "Glue together" },
  { id: "custom", label: "Custom line" },
] as const;

export const CUSTOM_PRESETS = [
  "=== {name} ===",
  "--- {name} ---",
  "# {name}",
  "[{n}] {name}",
] as const;

export const SORT_MODES = [
  { id: "name-asc", label: "A to Z" },
  { id: "name-desc", label: "Z to A" },
  { id: "size-asc", label: "Smallest first" },
  { id: "size-desc", label: "Largest first" },
  { id: "date-new", label: "Newest first" },
  { id: "date-old", label: "Oldest first" },
  { id: "reverse", label: "Reverse order" },
] as const;

export interface MergeItem {
  id: number;
  name: string;
  size: number;
  file: Blob;
  modified: number;
}

export interface MergeOptions {
  separator: string;
  custom: string;
  csvMode: boolean;
  keepBom: boolean;
  skipEmpty: boolean;
}

export interface MergeResult {
  blob: Blob;
  size: number;
  used: number;
  skipped: string[];
  warnings: string[];
  removedHeaders: number;
}

export const DEFAULT_OPTIONS: MergeOptions = {
  separator: "auto",
  custom: "=== {name} ===",
  csvMode: false,
  keepBom: true,
  skipEmpty: true,
};

export function formatBytes(n: number): string {
  if (n < 1024) return n + " B";
  const units = ["KB", "MB", "GB"];
  let value = n / 1024;
  let index = 0;
  while (value >= 1024 && index < units.length - 1) {
    value = value / 1024;
    index += 1;
  }
  return value.toFixed(value >= 100 ? 0 : 1) + " " + (units[index] ?? "GB");
}

export function totalSize(items: MergeItem[]): number {
  let sum = 0;
  for (const item of items) sum += item.size;
  return sum;
}

export function extensionOf(name: string): string {
  const m = name.match(/\.[A-Za-z0-9]{1,8}$/);
  return m ? (m[0] ?? "").toLowerCase() : "";
}

export function isCsvName(name: string): boolean {
  return [".csv", ".tsv"].includes(extensionOf(name));
}

export function autoExtension(items: MergeItem[]): string {
  const first = items[0];
  if (!first) return ".txt";
  const ext = extensionOf(first.name);
  if (ext === "") return ".txt";
  for (const item of items) {
    if (extensionOf(item.name) !== ext) return ".txt";
  }
  return ext;
}

export function mergedName(items: MergeItem[], userName: string): string {
  const cleaned = userName
    .replace(/[\\/:*?"<>\u007c]/g, "")
    .trim()
    .slice(0, 120);
  if (cleaned === "") return "merged" + autoExtension(items);
  if (extensionOf(cleaned) === "") return cleaned + autoExtension(items);
  return cleaned;
}

function naturalCompare(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
}

export function sortItems(items: MergeItem[], mode: string): MergeItem[] {
  const list = [...items];
  if (mode === "reverse") return list.reverse();
  if (mode === "name-asc") return list.sort((a, b) => naturalCompare(a.name, b.name));
  if (mode === "name-desc") return list.sort((a, b) => naturalCompare(b.name, a.name));
  if (mode === "size-asc") return list.sort((a, b) => a.size - b.size);
  if (mode === "size-desc") return list.sort((a, b) => b.size - a.size);
  if (mode === "date-new") return list.sort((a, b) => b.modified - a.modified);
  if (mode === "date-old") return list.sort((a, b) => a.modified - b.modified);
  return list;
}

export function applyTemplate(template: string, name: string, n: number): string {
  return template
    .replace(/[\r\n]+/g, " ")
    .split("{name}")
    .join(name)
    .split("{n}")
    .join(String(n));
}

async function readBytes(blob: Blob, start: number, end: number): Promise<Uint8Array> {
  const buffer = await blob.slice(start, end).arrayBuffer();
  return new Uint8Array(buffer);
}

function hasBom(bytes: Uint8Array): boolean {
  if (bytes.length < 3) return false;
  return bytes[0] === 239 && bytes[1] === 187 && bytes[2] === 191;
}

function looksBinary(bytes: Uint8Array): boolean {
  for (let i = 0; i < bytes.length; i += 1) {
    if (bytes[i] === 0) return true;
  }
  return false;
}

function findLineEnd(bytes: Uint8Array, from: number): number {
  for (let i = from; i < bytes.length; i += 1) {
    if (bytes[i] === 10) return i;
  }
  return -1;
}

function headerText(bytes: Uint8Array, from: number, end: number): string {
  let out = "";
  for (let i = from; i < end; i += 1) {
    out += String.fromCharCode(bytes[i] ?? 0);
  }
  return out.replace(/\r$/, "");
}

async function endsWithNewline(blob: Blob, size: number): Promise<boolean> {
  if (size <= 0) return true;
  const last = await readBytes(blob, size - 1, size);
  return last[0] === 10 ? true : last[0] === 13;
}

function listNames(names: string[]): string {
  const shown = names.slice(0, 5).join(", ");
  return names.length > 5 ? shown + " and " + (names.length - 5) + " more" : shown;
}

export async function buildMerge(
  items: MergeItem[],
  options: MergeOptions
): Promise<MergeResult> {
  const parts: BlobPart[] = [];
  const skipped: string[] = [];
  const warnings: string[] = [];
  const mismatched: string[] = [];
  const longHeader: string[] = [];
  const sep = options.csvMode ? "auto" : options.separator;
  let used = 0;
  let removedHeaders = 0;
  let prevEndsNewline = true;
  let firstHeader = "";

  for (const item of items) {
    if (item.size === 0 && options.skipEmpty) {
      skipped.push(item.name + " (empty file)");
      continue;
    }
    const headLen = Math.min(
      item.size,
      options.csvMode ? CSV_HEAD_BYTES : HEAD_BYTES
    );
    const head = await readBytes(item.file, 0, headLen);
    if (looksBinary(head)) {
      skipped.push(item.name + " (looks binary or UTF-16)");
      continue;
    }
    const isFirst = used === 0;
    const bomLen = hasBom(head) ? 3 : 0;
    let start = 0;
    if (bomLen > 0 && !(isFirst && options.keepBom)) start = bomLen;

    if (options.csvMode && item.size > 0) {
      const lineEnd = findLineEnd(head, bomLen);
      if (isFirst) {
        firstHeader = headerText(head, bomLen, lineEnd === -1 ? head.length : lineEnd);
      } else if (lineEnd === -1) {
        if (item.size <= CSV_HEAD_BYTES) {
          start = item.size;
          removedHeaders += 1;
        } else {
          longHeader.push(item.name);
        }
      } else {
        if (headerText(head, bomLen, lineEnd) !== firstHeader) {
          mismatched.push(item.name);
        }
        start = lineEnd + 1;
        removedHeaders += 1;
      }
    }

    if (sep === "custom") {
      if (!isFirst && !prevEndsNewline) parts.push("\n");
      parts.push(applyTemplate(options.custom, item.name, used + 1) + "\n");
      prevEndsNewline = true;
    } else if (!isFirst) {
      if (sep === "blank") {
        if (!prevEndsNewline) parts.push("\n");
        parts.push("\n");
      } else if (sep === "auto") {
        if (!prevEndsNewline) parts.push("\n");
      }
    }

    if (start < item.size) {
      parts.push(start === 0 ? item.file : item.file.slice(start));
      prevEndsNewline = await endsWithNewline(item.file, item.size);
    }
    used += 1;
  }

  if (mismatched.length > 0) {
    warnings.push(
      "The header row differs from the first file in: " +
        listNames(mismatched) +
        ". Their first line was still removed. Check that the columns match."
    );
  }
  if (longHeader.length > 0) {
    warnings.push(
      "No line break found in the first 1 MB of: " +
        listNames(longHeader) +
        ". These files were added without removing a header."
    );
  }
  if (used === 0) {
    warnings.push("No file could be merged.");
  }

  const blob = new Blob(parts, { type: "text/plain;charset=utf-8" });
  return { blob, size: blob.size, used, skipped, warnings, removedHeaders };
}

function csvCell(value: string): string {
  let s = value;
  const c = s.charAt(0);
  if (c === "=" || c === "+" || c === "@" || c === "\t" || c === "\r") {
    s = "'" + s;
  } else if (c === "-" && s.length > 1 && !/\d/.test(s.charAt(1))) {
    s = "'" + s;
  }
  if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

export function fileListCsv(items: MergeItem[]): string {
  const rows: string[] = ["order,file_name,size_bytes,last_modified_utc"];
  items.forEach((item, index) => {
    const when = item.modified > 0 ? new Date(item.modified).toISOString() : "";
    rows.push(
      [String(index + 1), csvCell(item.name), String(item.size), when].join(",")
    );
  });
  return "\uFEFF" + rows.join("\r\n") + "\r\n";
}

export function buildReport(
  items: MergeItem[],
  result: MergeResult,
  outName: string,
  options: MergeOptions
): string {
  const lines: string[] = [];
  lines.push("Text & CSV File Merger report");
  lines.push("Created: " + new Date().toISOString());
  lines.push("Output file: " + outName + " (" + formatBytes(result.size) + ")");
  lines.push("Files merged: " + result.used + " of " + items.length);
  lines.push(
    options.csvMode
      ? "Mode: CSV, header row kept from the first file only (" +
          result.removedHeaders +
          " header rows removed)"
      : "Mode: plain text, separator: " + options.separator
  );
  lines.push("");
  lines.push("Input order:");
  items.forEach((item, index) => {
    lines.push(index + 1 + ". " + item.name + " (" + formatBytes(item.size) + ")");
  });
  if (result.skipped.length > 0) {
    lines.push("");
    lines.push("Skipped:");
    for (const s of result.skipped) lines.push("- " + s);
  }
  if (result.warnings.length > 0) {
    lines.push("");
    lines.push("Warnings:");
    for (const w of result.warnings) lines.push("- " + w);
  }
  lines.push("");
  lines.push("Merged in the browser. No file was uploaded.");
  return lines.join("\n") + "\n";
}
