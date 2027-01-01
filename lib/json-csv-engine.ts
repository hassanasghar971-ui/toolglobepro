export const MAX_FILE_BYTES = 50 * 1024 * 1024;
export const MAX_PASTE_CHARS = 5000000;
export const PREVIEW_CHARS = 50000;
export const MAX_COLS = 5000;
export const MAX_DEPTH = 12;
export const SETTINGS_KEY = "tgp-json-csv-settings";

export interface DelimiterOption {
  id: string;
  label: string;
  char: string;
}

export const DELIMITERS: DelimiterOption[] = [
  { id: "comma", label: "Comma ( , )", char: "," },
  { id: "semicolon", label: "Semicolon ( ; )", char: ";" },
  { id: "tab", label: "Tab", char: "\t" },
];

export interface JsonCsvSettings {
  delimiter: string;
  header: boolean;
  flatten: boolean;
  arrays: string;
  quoteAll: boolean;
  safeFormulas: boolean;
  bom: boolean;
}

export const DEFAULT_SETTINGS: JsonCsvSettings = {
  delimiter: "comma",
  header: true,
  flatten: true,
  arrays: "join",
  quoteAll: false,
  safeFormulas: false,
  bom: true,
};

export interface ConvertResult {
  ok: boolean;
  csv: string;
  rows: number;
  cols: number;
  error: string;
  notes: string[];
}

export const EXAMPLE_JSON = JSON.stringify(
  [
    {
      id: 1,
      name: "Ayesha Khan",
      email: "ayesha@example.com",
      address: { city: "Lahore", country: "Pakistan" },
      tags: ["design", "pdf"],
    },
    {
      id: 2,
      name: "John Smith, Jr.",
      email: "john@example.com",
      address: { city: "Austin", country: "USA" },
      tags: ["dev"],
    },
    {
      id: 3,
      name: 'Marie "Mimi" Curie',
      email: "marie@example.com",
      address: { city: "Paris", country: "France" },
      tags: [],
    },
  ],
  null,
  2,
);

export function formatBytes(n: number): string {
  if (!(n >= 0)) return "0 B";
  if (n < 1024) return Math.round(n) + " B";
  if (n < 1048576) return (n / 1024).toFixed(1) + " KB";
  if (n < 1073741824) return (n / 1048576).toFixed(1) + " MB";
  return (n / 1073741824).toFixed(2) + " GB";
}

export function parseSettings(raw: string): JsonCsvSettings {
  try {
    const o = JSON.parse(raw) as Record<string, unknown>;
    const dId = typeof o.delimiter === "string" ? o.delimiter : "comma";
    const dOk = DELIMITERS.some((d) => d.id === dId);
    return {
      delimiter: dOk ? dId : "comma",
      header: o.header !== false,
      flatten: o.flatten !== false,
      arrays: o.arrays === "json" ? "json" : "join",
      quoteAll: o.quoteAll === true,
      safeFormulas: o.safeFormulas === true,
      bom: o.bom !== false,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function delimiterChar(id: string): string {
  const found = DELIMITERS.find((d) => d.id === id);
  return found ? found.char : ",";
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

interface Parsed {
  ok: boolean;
  value: unknown;
  error: string;
  note: string;
}

/* Keeps integers too large for JavaScript as exact text. */
function parseExact(json: string): unknown {
  const value: unknown = JSON.parse(json);
  if (!/\d{16}/.test(json)) return value;
  const safe = json.replace(
    /"[^"\\]*(?:\\.[^"\\]*)*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g,
    (m) =>
      m.startsWith('"') || /[.eE]/.test(m) || Number.isSafeInteger(Number(m)) ? m : '"' + m + '"',
  );
  return safe === json ? value : JSON.parse(safe);
}

function parseInput(text: string): Parsed {
  const clean = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const trimmed = clean.trim();
  if (trimmed === "") {
    return { ok: false, value: [], error: "There is no JSON to convert.", note: "" };
  }
  try {
    return { ok: true, value: parseExact(trimmed), error: "", note: "" };
  } catch (e) {
    const first = e instanceof Error ? e.message : "Invalid JSON.";
    const lines = trimmed.split("\n");
    const items: unknown[] = [];
    let badLine = 0;
    for (let i = 0; i < lines.length; i++) {
      const line = (lines[i] ?? "").trim();
      if (line === "") continue;
      try {
        items.push(parseExact(line));
      } catch {
        badLine = i + 1;
        break;
      }
    }
    if (badLine === 0 && items.length > 1) {
      return { ok: true, value: items, error: "", note: "Read as JSON Lines (one JSON value per line)." };
    }
    const error =
      badLine > 1 && items.length > 0
        ? "Line " + badLine + " is not valid JSON."
        : "This is not valid JSON: " + first;
    return { ok: false, value: [], error, note: "" };
  }
}

function addValue(
  name: string,
  value: unknown,
  out: Map<string, unknown>,
  depth: number,
  s: JsonCsvSettings,
): void {
  if (s.flatten && depth < MAX_DEPTH && isPlainObject(value)) {
    const keys = Object.keys(value);
    if (keys.length > 0) {
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i] ?? "";
        addValue(name + "." + k, value[k], out, depth + 1, s);
      }
      return;
    }
  }
  let key = name;
  for (let n = 2; out.has(key); n++) key = name + "_" + n;
  out.set(key, value);
}

function toRow(item: unknown, s: JsonCsvSettings): Map<string, unknown> {
  const out = new Map<string, unknown>();
  if (isPlainObject(item)) {
    const keys = Object.keys(item);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i] ?? "";
      addValue(k, item[k], out, 1, s);
    }
    return out;
  }
  if (Array.isArray(item)) {
    for (let i = 0; i < item.length; i++) {
      out.set("column_" + (i + 1), item[i]);
    }
    return out;
  }
  out.set("value", item);
  return out;
}

function primitiveText(v: unknown): string {
  if (v === undefined) return "";
  if (v === null) return "";
  if (typeof v === "string") return v;
  if (typeof v === "number") return String(v);
  if (typeof v === "boolean") return v ? "true" : "false";
  return JSON.stringify(v);
}

function cellText(v: unknown, s: JsonCsvSettings): string {
  if (Array.isArray(v)) {
    if (s.arrays === "join") {
      const plain = v.every((x) => (typeof x !== "object" ? true : x === null));
      if (plain) return v.map((x) => primitiveText(x)).join("; ");
    }
    return JSON.stringify(v);
  }
  return primitiveText(v);
}

function guardFormula(text: string): string {
  if (text === "") return text;
  const c = text.charAt(0);
  if (!"=+-@\t\r".includes(c)) return text;
  if (text.trim() !== "" && Number.isFinite(Number(text))) return text;
  return "'" + text;
}

function escapeField(text: string, delim: string, quoteAll: boolean): string {
  let need = quoteAll;
  if (!need) need = text.includes(delim);
  if (!need) need = text.includes('"');
  if (!need) need = text.includes("\n");
  if (!need) need = text.includes("\r");
  if (!need && text.length > 0) {
    need = text.charAt(0) === " ";
    if (!need) need = text.charAt(text.length - 1) === " ";
  }
  if (!need) return text;
  return '"' + text.replace(/"/g, '""') + '"';
}

function fail(message: string): ConvertResult {
  return { ok: false, csv: "", rows: 0, cols: 0, error: message, notes: [] };
}

export function convertJson(text: string, s: JsonCsvSettings): ConvertResult {
  const parsed = parseInput(text);
  if (!parsed.ok) return fail(parsed.error);

  const notes: string[] = [];
  if (parsed.note !== "") notes.push(parsed.note);

  let data = parsed.value;
  if (!Array.isArray(data) && !isPlainObject(data)) {
    return fail("The JSON must be an array or an object, not a single value.");
  }
  if (isPlainObject(data)) {
    const obj = data;
    const keys = Object.keys(obj);
    const firstKey = keys[0] ?? "";
    if (keys.length === 1 && Array.isArray(obj[firstKey])) {
      notes.push('Used the list found inside "' + firstKey + '".');
      data = obj[firstKey];
    } else {
      const listKey = keys.find((k) => {
        const v = obj[k];
        return Array.isArray(v) && v.length > 0 && v.every(isPlainObject);
      });
      if (listKey !== undefined) {
        notes.push(
          'Converted as one row. To get one row per item in "' + listKey + '", paste only that list.',
        );
      }
    }
  }

  const items: unknown[] = Array.isArray(data) ? data : [data];
  if (items.length === 0) {
    return fail("The JSON array is empty, so there is nothing to convert.");
  }

  const cols: string[] = [];
  const seen = new Set<string>();
  const rows: Map<string, unknown>[] = [];
  let tooMany = false;
  let ragged = 0;

  for (let i = 0; i < items.length; i++) {
    const row = toRow(items[i], s);
    const keys = Array.from(row.keys());
    for (let j = 0; j < keys.length; j++) {
      const k = keys[j] ?? "";
      if (!seen.has(k)) {
        if (cols.length >= MAX_COLS) {
          tooMany = true;
        } else {
          seen.add(k);
          cols.push(k);
        }
      }
    }
    rows.push(row);
    if (tooMany) break;
  }

  if (tooMany) {
    return fail(
      "The data has more than " + MAX_COLS + " different columns. Check that the JSON is a list of similar records.",
    );
  }

  const parents = new Set<string>();
  if (s.flatten) {
    for (const c of cols) {
      for (let i = c.indexOf("."); i >= 0; i = c.indexOf(".", i + 1)) parents.add(c.slice(0, i));
    }
  }
  const used = cols.filter((c) => !parents.has(c) || rows.some((row) => (row.get(c) ?? null) !== null));
  cols.length = 0;
  for (const c of used) cols.push(c);
  if (cols.length === 0) return fail("No fields were found to turn into columns.");

  for (const row of rows) {
    if (cols.some((c) => !row.has(c))) ragged += 1;
  }
  if (ragged > 0) {
    notes.push("Rows missing some columns: " + ragged + ". Those cells are left empty.");
  }

  const delim = delimiterChar(s.delimiter);
  const lines: string[] = [];

  if (s.header) {
    const head = cols.map((c) => escapeField(s.safeFormulas ? guardFormula(c) : c, delim, s.quoteAll));
    lines.push(head.join(delim));
  }

  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    if (row === undefined) continue;
    const cells: string[] = [];
    for (let c = 0; c < cols.length; c++) {
      const key = cols[c] ?? "";
      const v = row.get(key);
      let t = v === undefined ? "" : cellText(v, s);
      if (s.safeFormulas && (typeof v === "string" || Array.isArray(v))) t = guardFormula(t);
      cells.push(escapeField(t, delim, s.quoteAll));
    }
    lines.push(cells.join(delim) || '""');
  }

  return {
    ok: true,
    csv: lines.join("\n"),
    rows: rows.length,
    cols: cols.length,
    error: "",
    notes: notes,
  };
}
