export interface Note {
  id: string;
  text: string;
  created: number;
  updated: number;
  pinned: boolean;
  trashed: number;
}

export interface NotepadSettings {
  fontSize: number;
  activeId: string;
}

export interface Task {
  line: number;
  done: boolean;
  label: string;
}

export const NOTES_KEY = "tgp-notepad-notes";
export const BROKEN_KEY = "tgp-notepad-notes-broken";
export const SETTINGS_KEY = "tgp-notepad-settings";
export const MAX_NOTES = 200;
export const MAX_NOTE_CHARS = 200000;
export const MAX_TOTAL_CHARS = 2000000;
export const MAX_FILE_BYTES = 1048576;
export const MAX_BACKUP_BYTES = 5242880;
export const TRASH_DAYS = 30;
export const FONT_SIZES: number[] = [14, 16, 18, 20, 24];
export const DEFAULT_SETTINGS: NotepadSettings = { fontSize: 16, activeId: "" };

const DAY_MS = 86400000;
const TASK_RE = /^(\s*[-*]?\s*)\[([ xX])\]\s?(.*)$/;

export function makeId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function newNote(text: string, now: number): Note {
  return { id: makeId(), text: text, created: now, updated: now, pinned: false, trashed: 0 };
}

function numberOr(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : fallback;
}

export function noteTitle(text: string): string {
  const head = text.slice(0, 600).split("\n");
  for (let i = 0; i < head.length; i += 1) {
    const line = (head[i] ?? "")
      .replace(/^[#\s>*-]+/, "")
      .replace(/^\[[ xX]\]\s*/, "")
      .trim();
    if (line !== "") {
      return line.length > 60 ? line.slice(0, 60) + "..." : line;
    }
  }
  return "";
}

export function notePreview(text: string): string {
  const head = text.slice(0, 400).split("\n");
  let seenTitle = false;
  const parts: string[] = [];
  for (let i = 0; i < head.length; i += 1) {
    const line = (head[i] ?? "").trim();
    if (line === "") continue;
    if (!seenTitle) {
      seenTitle = true;
      continue;
    }
    parts.push(line);
    if (parts.join(" ").length > 100) break;
  }
  const joined = parts.join(" ");
  return joined.length > 100 ? joined.slice(0, 100) + "..." : joined;
}

export function countWords(text: string): number {
  const t = text.trim();
  return t === "" ? 0 : t.split(/\s+/).length;
}

export function totalChars(list: Note[]): number {
  let sum = 0;
  for (let i = 0; i < list.length; i += 1) {
    sum += (list[i]?.text ?? "").length;
  }
  return sum;
}

export function countSavable(list: Note[]): number {
  return list.filter((n) => n.trashed === 0 && n.text.trim() !== "").length;
}

export function cleanNotes(raw: unknown, now: number): Note[] {
  if (!Array.isArray(raw)) return [];
  const out: Note[] = [];
  const seen: string[] = [];
  let chars = 0;
  for (let i = 0; i < raw.length; i += 1) {
    if (out.length >= MAX_NOTES) break;
    const item = raw[i];
    if (typeof item !== "object") continue;
    if (item === null) continue;
    const r = item as { [key: string]: unknown };
    const rawText = r["text"];
    if (typeof rawText !== "string") continue;
    const text = rawText.length > MAX_NOTE_CHARS ? rawText.slice(0, MAX_NOTE_CHARS) : rawText;
    const rawId = r["id"];
    let id = typeof rawId === "string" && rawId !== "" ? rawId : makeId();
    if (seen.includes(id)) id = makeId();
    seen.push(id);
    const created = numberOr(r["created"], now);
    const updated = numberOr(r["updated"], created);
    const trashed = numberOr(r["trashed"], 0);
    if (trashed > 0 && now - trashed > TRASH_DAYS * DAY_MS) continue;
    if (chars + text.length > MAX_TOTAL_CHARS) continue;
    chars += text.length;
    out.push({ id: id, text: text, created: created, updated: updated, pinned: r["pinned"] === true, trashed: trashed });
  }
  return out;
}

export function loadNotes(now: number): Note[] {
  let raw = "";
  try {
    raw = window.localStorage.getItem(NOTES_KEY) ?? "";
  } catch {
    return [];
  }
  if (raw === "") return [];
  try {
    return cleanNotes(JSON.parse(raw), now);
  } catch {
    try {
      window.localStorage.setItem(BROKEN_KEY, raw);
    } catch {
      return [];
    }
    return [];
  }
}

export function saveNotes(list: Note[]): boolean {
  try {
    window.localStorage.setItem(NOTES_KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

export function loadSettings(): NotepadSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { fontSize: DEFAULT_SETTINGS.fontSize, activeId: "" };
    const r = JSON.parse(raw) as { [key: string]: unknown };
    const size = r["fontSize"];
    const id = r["activeId"];
    return {
      fontSize: typeof size === "number" && FONT_SIZES.includes(size) ? size : DEFAULT_SETTINGS.fontSize,
      activeId: typeof id === "string" ? id : "",
    };
  } catch {
    return { fontSize: DEFAULT_SETTINGS.fontSize, activeId: "" };
  }
}

export function saveSettings(settings: NotepadSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    return;
  }
}

export function sortNotes(list: Note[]): Note[] {
  return list.slice().sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.updated - a.updated;
  });
}

export function filterNotes(list: Note[], query: string): Note[] {
  const q = query.trim().toLowerCase();
  if (q === "") return list;
  return list.filter((n) => n.text.toLowerCase().includes(q));
}

export function parseTasks(text: string): Task[] {
  const lines = text.split("\n");
  const out: Task[] = [];
  for (let i = 0; i < lines.length; i += 1) {
    const m = TASK_RE.exec(lines[i] ?? "");
    if (m) {
      out.push({ line: i, done: (m[2] ?? " ") !== " ", label: (m[3] ?? "").trim() });
    }
  }
  return out;
}

export function toggleTaskLine(text: string, lineIndex: number): string {
  const lines = text.split("\n");
  const current = lines[lineIndex];
  if (current === undefined) return text;
  const m = TASK_RE.exec(current);
  if (!m) return text;
  const mark = (m[2] ?? " ") === " " ? "x" : " ";
  lines[lineIndex] = (m[1] ?? "") + "[" + mark + "] " + (m[3] ?? "");
  return lines.join("\n");
}

export function insertCheckbox(text: string, start: number): { text: string; cursor: number } {
  const at = Math.min(Math.max(start, 0), text.length);
  const lineStart = at === 0 ? 0 : text.lastIndexOf("\n", at - 1) + 1;
  const found = text.indexOf("\n", lineStart);
  const lineEnd = found < 0 ? text.length : found;
  const line = text.slice(lineStart, lineEnd);
  if (TASK_RE.test(line)) return { text: text, cursor: at };
  const mark = "- [ ] ";
  return { text: text.slice(0, lineStart) + mark + text.slice(lineStart), cursor: at + mark.length };
}

export function buildBackup(list: Note[], now: number): string {
  const keep = list.filter((n) => n.trashed === 0 && n.text.trim() !== "");
  return JSON.stringify(
    { app: "toolglobe-notepad", version: 1, exported: new Date(now).toISOString(), notes: keep },
    null,
    2
  );
}

export function parseBackup(raw: string, now: number): Note[] {
  try {
    const data = JSON.parse(raw) as unknown;
    if (Array.isArray(data)) return cleanNotes(data, now);
    if (typeof data === "object" && data !== null) {
      return cleanNotes((data as { [key: string]: unknown })["notes"], now);
    }
    return [];
  } catch {
    return [];
  }
}

export function mergeImported(
  existing: Note[],
  incoming: Note[]
): { notes: Note[]; added: number; skipped: number } {
  const out = existing.slice();
  let added = 0;
  let skipped = 0;
  let chars = totalChars(existing);
  for (let i = 0; i < incoming.length; i += 1) {
    const item = incoming[i];
    if (!item) continue;
    const same = out.some((n) => n.id === item.id && n.text === item.text);
    if (same) {
      skipped += 1;
      continue;
    }
    if (out.length >= MAX_NOTES) {
      skipped += 1;
      continue;
    }
    if (chars + item.text.length > MAX_TOTAL_CHARS) {
      skipped += 1;
      continue;
    }
    const clash = out.some((n) => n.id === item.id);
    out.unshift(clash ? { ...item, id: makeId() } : item);
    chars += item.text.length;
    added += 1;
  }
  return { notes: out, added: added, skipped: skipped };
}

export function buildAllText(list: Note[], fallback: string): string {
  const keep = sortNotes(list.filter((n) => n.trashed === 0 && n.text.trim() !== ""));
  const parts: string[] = [];
  for (let i = 0; i < keep.length; i += 1) {
    const n = keep[i];
    if (!n) continue;
    const t = noteTitle(n.text);
    parts.push("=== " + (t === "" ? fallback : t) + " ===\n\n" + n.text);
  }
  return parts.join("\n\n\n");
}

export function fileNameFor(title: string, fallback: string): string {
  const bad = "\\/:*?\"<>\u007c";
  let out = "";
  for (let i = 0; i < title.length; i += 1) {
    const ch = title.charAt(i);
    if (bad.includes(ch)) continue;
    if (ch.charCodeAt(0) < 32) continue;
    out += ch;
  }
  out = out.trim().replace(/\s+/g, "-");
  if (out.length > 50) out = out.slice(0, 50);
  return out === "" ? fallback : out;
}

export function formatWhen(ms: number, now: number): string {
  const d = new Date(ms);
  const n = new Date(now);
  const same =
    d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate();
  return same
    ? d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

export function nowStamp(now: number): string {
  return new Date(now).toLocaleString();
}
