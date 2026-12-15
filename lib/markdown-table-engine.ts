/* Markdown table engine: pure functions, no DOM access. */

export const ALIGNS = ["none", "left", "center", "right"] as const;
export type Align = (typeof ALIGNS)[number];

export const MODES = ["auto", "tab", "comma", "semicolon", "markdown"] as const;
export type Mode = (typeof MODES)[number];

export const FORMATS = ["markdown", "html"] as const;
export type Format = (typeof FORMATS)[number];

export const MAX_ROWS = 200;
export const MAX_COLS = 20;
export const MAX_IMPORT_CHARS = 200000;

const PIPE = "\u007c";
const BACKSLASH = "\\";
const NUMERIC = /^[-+]?[$\u20ac\u00a3]?[0-9][0-9.,]*%?$/;
const SEPARATOR_CELL = /^:?-+:?$/;

export interface TableData {
  rows: string[][];
  aligns: Align[];
}

export interface ImportResult {
  ok: boolean;
  data: TableData;
  kind: string;
  trimmed: boolean;
  code: string;
}

export function toAlign(v: unknown): Align {
  if (v === "left") return "left";
  if (v === "center") return "center";
  if (v === "right") return "right";
  return "none";
}

function emptyRow(width: number): string[] {
  const line: string[] = [];
  for (let c = 0; c < width; c++) {
    line.push("");
  }
  return line;
}

export function blankTable(rows: number, cols: number): TableData {
  const list: string[][] = [];
  for (let r = 0; r < rows; r++) {
    list.push(emptyRow(cols));
  }
  const aligns: Align[] = [];
  for (let c = 0; c < cols; c++) {
    aligns.push("none");
  }
  return { rows: list, aligns };
}

export function fitTable(rows: string[][], aligns: Align[]): { data: TableData; trimmed: boolean } {
  let trimmed = false;
  let width = 1;
  for (const row of rows) {
    if (row.length > width) {
      width = row.length;
    }
  }
  if (width > MAX_COLS) {
    width = MAX_COLS;
    trimmed = true;
  }
  let list = rows;
  if (list.length > MAX_ROWS) {
    list = list.slice(0, MAX_ROWS);
    trimmed = true;
  }
  const out: string[][] = [];
  for (const row of list) {
    const line: string[] = [];
    for (let c = 0; c < width; c++) {
      line.push(row[c] ?? "");
    }
    out.push(line);
  }
  while (out.length < 2) {
    out.push(emptyRow(width));
  }
  const al: Align[] = [];
  for (let c = 0; c < width; c++) {
    al.push(aligns[c] ?? "none");
  }
  return { data: { rows: out, aligns: al }, trimmed };
}

export function sanitizeData(raw: unknown): TableData {
  const fallback = blankTable(3, 3);
  if (raw === null) return fallback;
  if (typeof raw !== "object") return fallback;
  const obj = raw as { rows?: unknown; aligns?: unknown };
  if (!Array.isArray(obj.rows)) return fallback;
  const rows: string[][] = [];
  for (const r of obj.rows as unknown[]) {
    if (!Array.isArray(r)) continue;
    rows.push((r as unknown[]).map((c) => (typeof c === "string" ? c : "")));
  }
  if (rows.length === 0) return fallback;
  const aligns: Align[] = Array.isArray(obj.aligns) ? (obj.aligns as unknown[]).map((a) => toAlign(a)) : [];
  return fitTable(rows, aligns).data;
}

function splitMdRow(line: string): string[] {
  const s = line.trim();
  const cells: string[] = [];
  let cur = "";
  for (let i = 0; i < s.length; i++) {
    const ch = s.charAt(i);
    if (ch === BACKSLASH && s.charAt(i + 1) === PIPE) {
      cur += PIPE;
      i++;
      continue;
    }
    if (ch === PIPE) {
      cells.push(cur);
      cur = "";
      continue;
    }
    cur += ch;
  }
  cells.push(cur);
  if (s.startsWith(PIPE)) {
    cells.shift();
  }
  if (s.endsWith(PIPE) && !s.endsWith(BACKSLASH + PIPE)) {
    cells.pop();
  }
  return cells.map((c) => c.trim());
}

function isSeparatorLine(line: string): boolean {
  if (!line.includes(PIPE)) return false;
  const cells = splitMdRow(line);
  if (cells.length === 0) return false;
  for (const c of cells) {
    if (!SEPARATOR_CELL.test(c)) return false;
  }
  return true;
}

function alignFromSeparator(cell: string): Align {
  const left = cell.startsWith(":");
  const right = cell.endsWith(":");
  if (left && right) return "center";
  if (left) return "left";
  if (right) return "right";
  return "none";
}

function nonEmptyLines(text: string): string[] {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l !== "");
}

function looksLikeMarkdown(text: string): boolean {
  const lines = nonEmptyLines(text);
  for (let i = 1; i < lines.length; i++) {
    const prev = lines[i - 1] ?? "";
    if (isSeparatorLine(lines[i] ?? "") && prev.includes(PIPE)) return true;
  }
  return false;
}

function parseMarkdown(text: string): { rows: string[][]; aligns: Align[] } {
  const lines = nonEmptyLines(text);
  let sep = -1;
  for (let i = 1; i < lines.length; i++) {
    if (isSeparatorLine(lines[i] ?? "")) {
      sep = i;
      break;
    }
  }
  if (sep < 1) return { rows: [], aligns: [] };
  const header = splitMdRow(lines[sep - 1] ?? "");
  const aligns = splitMdRow(lines[sep] ?? "").map((c) => alignFromSeparator(c));
  const rows: string[][] = [header];
  for (let i = sep + 1; i < lines.length; i++) {
    const line = lines[i] ?? "";
    if (!line.includes(PIPE)) break;
    rows.push(splitMdRow(line));
  }
  return { rows, aligns };
}

export function parseDelimited(text: string, delim: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;
  let i = 0;
  const n = text.length;
  while (i < n) {
    const ch = text.charAt(i);
    if (inQuotes) {
      if (ch === "\"") {
        if (text.charAt(i + 1) === "\"") {
          cell += "\"";
          i += 2;
          continue;
        }
        inQuotes = false;
        i++;
        continue;
      }
      cell += ch;
      i++;
      continue;
    }
    if (ch === "\"" && cell === "") {
      inQuotes = true;
      i++;
      continue;
    }
    if (ch === delim) {
      row.push(cell);
      cell = "";
      i++;
      continue;
    }
    if ("\r\n".includes(ch)) {
      if (ch === "\r" && text.charAt(i + 1) === "\n") {
        i++;
      }
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
      i++;
      continue;
    }
    cell += ch;
    i++;
  }
  const hasTail = cell.length > 0 ? true : row.length > 0;
  if (hasTail) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

function firstLine(text: string): string {
  const lines = text.split("\n");
  for (const l of lines) {
    if (l.trim() !== "") return l;
  }
  return "";
}

export function detectKind(text: string): string {
  if (looksLikeMarkdown(text)) return "markdown";
  const first = firstLine(text);
  if (first.includes("\t")) return "tab";
  const commas = first.split(",").length - 1;
  const semis = first.split(";").length - 1;
  if (commas === 0 && semis === 0) return "single";
  return semis > commas ? "semicolon" : "comma";
}

function cleanCell(raw: string): string {
  return raw.trim().split("\r\n").join("\n").split("\r").join("\n").split("\n").join("<br>");
}

function guessAligns(rows: string[][]): Align[] {
  const width = rows[0]?.length ?? 0;
  const out: Align[] = [];
  for (let c = 0; c < width; c++) {
    let filled = 0;
    let numeric = 0;
    for (let r = 1; r < rows.length; r++) {
      const cell = rows[r]?.[c] ?? "";
      if (cell === "") continue;
      filled++;
      if (NUMERIC.test(cell)) {
        numeric++;
      }
    }
    out.push(filled > 0 && filled === numeric ? "right" : "none");
  }
  return out;
}

export function importTable(text: string, mode: Mode): ImportResult {
  const fail = (code: string): ImportResult => ({
    ok: false,
    data: blankTable(3, 3),
    kind: "",
    trimmed: false,
    code,
  });
  if (text.length > MAX_IMPORT_CHARS) return fail("tooLong");
  if (text.trim() === "") return fail("empty");
  const kind = mode === "auto" ? detectKind(text) : mode;
  let rows: string[][] = [];
  let aligns: Align[] = [];
  if (kind === "markdown") {
    const md = parseMarkdown(text);
    if (md.rows.length === 0) return fail("noMarkdown");
    rows = md.rows;
    aligns = md.aligns;
  } else {
    const delim = kind === "tab" ? "\t" : kind === "comma" ? "," : kind === "semicolon" ? ";" : "\u0000";
    rows = parseDelimited(text, delim);
  }
  rows = rows.map((r) => r.map((c) => cleanCell(c))).filter((r) => r.some((c) => c !== ""));
  if (rows.length === 0) return fail("empty");
  const fitted = fitTable(rows, aligns);
  const finalAligns = kind === "markdown" ? fitted.data.aligns : guessAligns(fitted.data.rows);
  return {
    ok: true,
    data: { rows: fitted.data.rows, aligns: finalAligns },
    kind,
    trimmed: fitted.trimmed,
    code: "",
  };
}

export function transposeTable(data: TableData): TableData {
  const cols = data.aligns.length;
  const out: string[][] = [];
  for (let c = 0; c < cols; c++) {
    const line: string[] = [];
    for (let r = 0; r < data.rows.length; r++) {
      line.push(data.rows[r]?.[c] ?? "");
    }
    out.push(line);
  }
  return fitTable(out, []).data;
}

function esc(raw: string): string {
  const cell = raw.trim().split("\n").join("<br>");
  let out = "";
  for (let i = 0; i < cell.length; i++) {
    const ch = cell.charAt(i);
    if (ch === PIPE && cell.charAt(i - 1) !== BACKSLASH) {
      out += BACKSLASH;
    }
    out += ch;
  }
  return out;
}

function pad(s: string, w: number, a: Align): string {
  const len = Array.from(s).length;
  const gap = Math.max(0, w - len);
  if (a === "right") return " ".repeat(gap) + s;
  if (a === "center") {
    const left = Math.floor(gap / 2);
    return " ".repeat(left) + s + " ".repeat(gap - left);
  }
  return s + " ".repeat(gap);
}

function separatorCell(w: number, a: Align, pretty: boolean): string {
  const width = pretty ? Math.max(3, w) : 3;
  if (a === "left") return ":" + "-".repeat(width - 1);
  if (a === "right") return "-".repeat(width - 1) + ":";
  if (a === "center") return ":" + "-".repeat(width - 2) + ":";
  return "-".repeat(width);
}

export function toMarkdown(data: TableData, pretty: boolean): string {
  const cols = data.aligns.length;
  const cells = data.rows.map((r) => r.map((c) => esc(c)));
  const widths: number[] = [];
  for (let c = 0; c < cols; c++) {
    let w = 3;
    if (pretty) {
      for (const row of cells) {
        const len = Array.from(row[c] ?? "").length;
        if (len > w) {
          w = len;
        }
      }
    }
    widths.push(w);
  }
  const line = (parts: string[]): string => PIPE + " " + parts.join(" " + PIPE + " ") + " " + PIPE;
  const out: string[] = [];
  cells.forEach((row, r) => {
    const parts = row.map((cell, c) => (pretty ? pad(cell, widths[c] ?? 3, data.aligns[c] ?? "none") : cell));
    out.push(line(parts));
    if (r === 0) {
      out.push(line(data.aligns.map((a, c) => separatorCell(widths[c] ?? 3, a, pretty))));
    }
  });
  return out.join("\n");
}

function cellHtml(cell: string): string {
  const safe = cell
    .trim()
    .split("&")
    .join("&amp;")
    .split("<")
    .join("&lt;")
    .split(">")
    .join("&gt;")
    .split("\"")
    .join("&quot;");
  return safe.split("&lt;br&gt;").join("<br>");
}

export function toHtml(data: TableData): string {
  const attr = (a: Align): string => (a === "none" ? "" : " style=\"text-align:" + a + "\"");
  const out: string[] = ["<table>"];
  data.rows.forEach((row, r) => {
    if (r === 0) out.push("  <thead>");
    if (r === 1) out.push("  <tbody>");
    out.push("    <tr>");
    const tag = r === 0 ? "th" : "td";
    row.forEach((cell, c) => {
      out.push("      <" + tag + attr(data.aligns[c] ?? "none") + ">" + cellHtml(cell) + "</" + tag + ">");
    });
    out.push("    </tr>");
    if (r === 0) out.push("  </thead>");
  });
  out.push("  </tbody>");
  out.push("</table>");
  return out.join("\n");
}
