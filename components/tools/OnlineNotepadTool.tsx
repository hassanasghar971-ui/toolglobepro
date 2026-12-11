"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import {
  DEFAULT_SETTINGS,
  FONT_SIZES,
  MAX_BACKUP_BYTES,
  MAX_FILE_BYTES,
  MAX_NOTES,
  MAX_NOTE_CHARS,
  MAX_TOTAL_CHARS,
  buildAllText,
  buildBackup,
  countSavable,
  countWords,
  fileNameFor,
  filterNotes,
  formatWhen,
  insertCheckbox,
  loadNotes,
  loadSettings,
  mergeImported,
  newNote,
  noteTitle,
  notePreview,
  nowStamp,
  parseBackup,
  parseTasks,
  saveNotes,
  saveSettings,
  sortNotes,
  toggleTaskLine,
  totalChars,
} from "../../lib/notepad-engine";
import type { Note } from "../../lib/notepad-engine";
import { NOTEPAD_TEXT as T } from "../../lib/notepad-text";

interface UndoStack {
  stack: string[];
  index: number;
}

const MAX_HISTORY = 60;
const BTN =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const amberStyle = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const redStyle = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };

const ICON_PLUS = "M12 5v14M5 12h14";
const ICON_MINUS = "M5 12h14";
const ICON_COPY = "M9 9h11v11H9zM5 15H4V4h11v1";
const ICON_DOWNLOAD = "M12 3v12m0 0l-4-4m4 4l4-4M4 21h16";
const ICON_UPLOAD = "M12 15V3m0 0l-4 4m4-4l4 4M4 21h16";
const ICON_UNDO = "M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3";
const ICON_REDO = "M15 14l5-5-5-5M20 9H10a6 6 0 000 12h3";
const ICON_TRASH = "M3 6h18M8 6V4h8v2m-9 0l1 14h8l1-14";
const ICON_PIN = "M12 17v5M9 3h6l-1 7 3 3H7l3-3z";
const ICON_SHARE = "M4 12v7h16v-7M12 3v12m0-12l-4 4m4-4l4 4";
const ICON_LIST = "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01";
const ICON_CLOCK = "M12 7v5l3 2M21 12a9 9 0 11-18 0 9 9 0 0118 0z";
const ICON_PASTE = "M9 4h6v3H9zM7 5H5v16h14V5h-2";
const ICON_BOX = "M4 4h16v16H4zM8 12l3 3 5-6";
const ICON_FILE = "M6 3h9l4 4v14H6zM14 3v5h5";
const ICON_X = "M6 6l12 12M18 6L6 18";

function Svg(props: { d: string }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={props.d} />
    </svg>
  );
}

function Btn(props: {
  label: string;
  d: string;
  kind: string;
  onClick: () => void;
  disabled?: boolean;
  title?: string;
}) {
  const cls = props.kind === "primary" ? "btn-primary" : props.kind === "ghost" ? "btn-ghost" : "btn-secondary";
  return (
    <button
      type="button"
      className={BTN + " " + cls}
      onClick={props.onClick}
      disabled={props.disabled === true}
      aria-label={props.title ?? props.label}
    >
      <Svg d={props.d} />
      <span>{props.label}</span>
    </button>
  );
}

function Chip(props: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      className="chip min-h-11"
      aria-pressed={props.active}
      onClick={props.onClick}
      style={props.active ? activeStyle : undefined}
    >
      {props.label}
    </button>
  );
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

function saveBlob(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function pause(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function readWithReader(file: File): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => reject(new Error("reader-failed"));
    reader.readAsText(file);
  });
}

async function readFileText(file: File): Promise<string> {
  const waits = [0, 300, 900];
  for (let i = 0; i < waits.length; i += 1) {
    await pause(waits[i] ?? 0);
    try {
      return await file.text();
    } catch {
      try {
        return await readWithReader(file);
      } catch {
        /* try again after the next short wait */
      }
    }
  }
  throw new Error("read-failed");
}

function dayStamp(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function OnlineNotepadTool() {
  const [notes, setNotes] = useState([] as Note[]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [activeId, setActiveId] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [query, setQuery] = useState("");
  const [trashView, setTrashView] = useState(false);
  const [view, setView] = useState("edit");
  const [notice, setNotice] = useState("");
  const [noticeBad, setNoticeBad] = useState(false);
  const [saveState, setSaveState] = useState("saved");
  const [armed, setArmed] = useState("");
  const [readFailed, setReadFailed] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [fileKey, setFileKey] = useState(0);
  const [backupKey, setBackupKey] = useState(0);
  const [, setTick] = useState(0);

  const notesRef = useRef([] as Note[]);
  const loadedRef = useRef(false);
  const taRef = useRef(null as unknown as HTMLTextAreaElement);
  const topRef = useRef(null as unknown as HTMLDivElement);
  const fileRef = useRef(null as unknown as HTMLInputElement);
  const backupRef = useRef(null as unknown as HTMLInputElement);
  const historyRef = useRef(new Map<string, UndoStack>());
  const pendingRef = useRef({ id: "", text: "" });
  const snapTimer = useRef(0);
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);

  notesRef.current = notes;
  loadedRef.current = loaded;

  useEffect(() => {
    const now = Date.now();
    const stored = loadNotes(now);
    const s = loadSettings();
    let list = stored;
    let id = s.activeId;
    const alive = sortNotes(stored.filter((n) => n.trashed === 0));
    if (alive.length === 0) {
      const fresh = newNote("", now);
      list = [fresh].concat(stored);
      id = fresh.id;
    } else if (!alive.some((n) => n.id === id)) {
      id = alive[0] ? alive[0].id : "";
    }
    setNotes(list);
    setSettings(s);
    setActiveId(id);
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    setCanShare(typeof navigator.share === "function");
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    setSaveState("saving");
    const timer = window.setTimeout(() => {
      setSaveState(saveNotes(notes) ? "saved" : "error");
    }, 500);
    return () => window.clearTimeout(timer);
  }, [notes, loaded]);

  useEffect(() => {
    if (!loaded) return undefined;
    saveSettings({ fontSize: settings.fontSize, activeId: activeId });
    return undefined;
  }, [loaded, settings.fontSize, activeId]);

  useEffect(() => {
    const flushNow = () => {
      if (loadedRef.current) saveNotes(notesRef.current);
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flushNow();
    };
    window.addEventListener("pagehide", flushNow);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pagehide", flushNow);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  useEffect(() => {
    return () => {
      window.clearTimeout(snapTimer.current);
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
      if (loadedRef.current) saveNotes(notesRef.current);
    };
  }, []);

  const aliveNotes = useMemo(() => notes.filter((n) => n.trashed === 0), [notes]);
  const trashNotes = useMemo(() => notes.filter((n) => n.trashed > 0), [notes]);
  const visible = useMemo(
    () => sortNotes(filterNotes(trashView ? trashNotes : aliveNotes, query)),
    [trashView, trashNotes, aliveNotes, query]
  );
  const activeNote = aliveNotes.find((n) => n.id === activeId);
  const activeText = activeNote ? activeNote.text : "";
  const tasks = useMemo(() => parseTasks(activeText), [activeText]);
  const words = useMemo(() => countWords(activeText), [activeText]);
  const used = useMemo(() => totalChars(notes), [notes]);
  const tasksDone = tasks.filter((t) => t.done).length;
  const nowMs = Date.now();

  const stackNow = historyRef.current.get(activeId);
  let canUndo = false;
  let canRedo = false;
  if (stackNow) {
    canUndo = stackNow.index > 0 ? true : pendingRef.current.id === activeId;
    canRedo = stackNow.index < stackNow.stack.length - 1 ? pendingRef.current.id !== activeId : false;
  }

  const flash = (message: string, bad?: boolean) => {
    setNotice(message);
    setNoticeBad(bad === true);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 4200);
  };

  const confirmTap = (key: string, action: () => void) => {
    if (armed === key) {
      window.clearTimeout(armTimer.current);
      setArmed("");
      action();
      return;
    }
    setArmed(key);
    window.clearTimeout(armTimer.current);
    armTimer.current = window.setTimeout(() => setArmed(""), 5000);
    flash(T.tapAgain);
  };

  const titleOf = (n: Note) => {
    const t = noteTitle(n.text);
    return t === "" ? T.untitled : t;
  };

  const ensureStack = (id: string, text: string) => {
    const found = historyRef.current.get(id);
    if (found) return found;
    const fresh: UndoStack = { stack: [text], index: 0 };
    historyRef.current.set(id, fresh);
    return fresh;
  };

  const pushSnapshot = (id: string, text: string) => {
    const h = ensureStack(id, text);
    if (h.stack[h.index] === text) return;
    h.stack = h.stack.slice(0, h.index + 1);
    h.stack.push(text);
    if (h.stack.length > MAX_HISTORY) h.stack.shift();
    h.index = h.stack.length - 1;
    setTick((t) => t + 1);
  };

  const flushSnapshot = () => {
    window.clearTimeout(snapTimer.current);
    const p = pendingRef.current;
    if (p.id !== "") {
      pendingRef.current = { id: "", text: "" };
      pushSnapshot(p.id, p.text);
    }
  };

  const scheduleSnapshot = (id: string, text: string) => {
    pendingRef.current = { id: id, text: text };
    window.clearTimeout(snapTimer.current);
    snapTimer.current = window.setTimeout(flushSnapshot, 700);
  };

  const changeText = (value: string, immediate: boolean) => {
    const current = notesRef.current.find((n) => n.id === activeId);
    if (!current) return;
    const next = value.length > MAX_NOTE_CHARS ? value.slice(0, MAX_NOTE_CHARS) : value;
    if (next === current.text) return;
    const others = totalChars(notesRef.current) - current.text.length;
    if (next.length > current.text.length && others + next.length > MAX_TOTAL_CHARS) {
      flash(T.storageFull, true);
      return;
    }
    ensureStack(current.id, current.text);
    const id = current.id;
    const now = Date.now();
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, text: next, updated: now } : n)));
    if (immediate) {
      flushSnapshot();
      pushSnapshot(id, next);
    } else {
      scheduleSnapshot(id, next);
    }
  };

  const writeText = (value: string) => {
    const id = activeId;
    const now = Date.now();
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, text: value, updated: now } : n)));
  };

  const undo = () => {
    flushSnapshot();
    const h = historyRef.current.get(activeId);
    if (!h) return;
    if (h.index <= 0) return;
    h.index -= 1;
    writeText(h.stack[h.index] ?? "");
    setTick((t) => t + 1);
  };

  const redo = () => {
    flushSnapshot();
    const h = historyRef.current.get(activeId);
    if (!h) return;
    if (h.index >= h.stack.length - 1) return;
    h.index += 1;
    writeText(h.stack[h.index] ?? "");
    setTick((t) => t + 1);
  };

  const focusAt = (pos: number) => {
    window.setTimeout(() => {
      const ta = taRef.current;
      if (!ta) return;
      ta.focus();
      ta.setSelectionRange(pos, pos);
    }, 40);
  };

  const scrollToEditor = () => {
    window.setTimeout(() => {
      if (window.innerWidth >= 768) return;
      const el = topRef.current;
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  };

  const insertPiece = (piece: string) => {
    if (!activeNote) return;
    const ta = taRef.current;
    const text = activeNote.text;
    const start = ta ? Math.min(ta.selectionStart, text.length) : text.length;
    const end = ta ? Math.min(ta.selectionEnd, text.length) : text.length;
    changeText(text.slice(0, start) + piece + text.slice(end), true);
    focusAt(start + piece.length);
  };

  const addCheckbox = () => {
    if (!activeNote) return;
    const ta = taRef.current;
    const start = ta ? ta.selectionStart : activeNote.text.length;
    const r = insertCheckbox(activeNote.text, start);
    if (r.text === activeNote.text) {
      flash(T.alreadyTask);
      return;
    }
    changeText(r.text, true);
    focusAt(r.cursor);
  };

  const toggleTask = (line: number) => {
    if (!activeNote) return;
    changeText(toggleTaskLine(activeNote.text, line), true);
  };

  const selectNote = (id: string) => {
    flushSnapshot();
    setActiveId(id);
    setView("edit");
    scrollToEditor();
  };

  const addNote = (text: string) => {
    if (notesRef.current.length >= MAX_NOTES) {
      flash(T.tooManyNotes, true);
      return "";
    }
    flushSnapshot();
    const fresh = newNote(text, Date.now());
    setNotes((prev) => [fresh].concat(prev));
    setActiveId(fresh.id);
    return fresh.id;
  };

  const startNote = () => {
    setTrashView(false);
    setQuery("");
    setView("edit");
    scrollToEditor();
    if (activeNote && activeNote.text === "") {
      focusAt(0);
      return;
    }
    const id = addNote("");
    if (id !== "") focusAt(0);
  };

  const duplicate = () => {
    if (!activeNote) return;
    if (totalChars(notesRef.current) + activeNote.text.length > MAX_TOTAL_CHARS) {
      flash(T.storageFull, true);
      return;
    }
    const id = addNote(activeNote.text);
    if (id !== "") flash(T.duplicated);
  };

  const togglePin = () => {
    if (!activeNote) return;
    const id = activeNote.id;
    const next = !activeNote.pinned;
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, pinned: next } : n)));
    flash(next ? T.pinnedMsg : T.unpinnedMsg);
  };

  const moveToTrash = () => {
    if (!activeNote) return;
    flushSnapshot();
    const id = activeNote.id;
    const now = Date.now();
    const next =
      activeNote.text === ""
        ? notes.filter((n) => n.id !== id)
        : notes.map((n) => (n.id === id ? { ...n, trashed: now, pinned: false } : n));
    const alive = sortNotes(next.filter((n) => n.trashed === 0));
    if (alive.length === 0) {
      const fresh = newNote("", now);
      setNotes([fresh].concat(next));
      setActiveId(fresh.id);
    } else {
      setNotes(next);
      setActiveId(alive[0] ? alive[0].id : "");
    }
    flash(T.movedToTrash);
  };

  const restoreNote = (id: string) => {
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, trashed: 0, updated: Date.now() } : n)));
    flash(T.restored);
  };

  const deleteForever = (id: string) => {
    confirmTap("del:" + id, () => {
      setNotes((prev) => prev.filter((n) => n.id !== id));
      flash(T.deletedForever);
    });
  };

  const emptyTrash = () => {
    confirmTap("empty-trash", () => {
      setNotes((prev) => prev.filter((n) => n.trashed === 0));
      flash(T.trashEmptied);
    });
  };

  const clearText = () => {
    if (!activeNote) return;
    if (activeNote.text === "") return;
    confirmTap("clear-text", () => {
      changeText("", true);
      flash(T.cleared);
    });
  };

  const copyNote = async () => {
    if (!activeNote) return;
    if (activeNote.text === "") {
      flash(T.nothingToCopy, true);
      return;
    }
    const ok = await copyText(activeNote.text);
    flash(ok ? T.copied : T.copyFailed, !ok);
  };

  const downloadNote = () => {
    if (!activeNote) return;
    if (activeNote.text === "") {
      flash(T.nothingToSave, true);
      return;
    }
    const name = fileNameFor(noteTitle(activeNote.text), "note") + ".txt";
    saveBlob(name, new Blob(["\uFEFF" + activeNote.text], { type: "text/plain;charset=utf-8" }));
    flash(T.downloaded);
  };

  const downloadAll = () => {
    const text = buildAllText(notesRef.current, T.untitled);
    if (text === "") {
      flash(T.nothingToSave, true);
      return;
    }
    saveBlob(
      "toolglobe-notes-" + dayStamp() + ".txt",
      new Blob(["\uFEFF" + text], { type: "text/plain;charset=utf-8" })
    );
    flash(T.downloaded);
  };

  const exportBackup = () => {
    if (countSavable(notesRef.current) === 0) {
      flash(T.nothingToSave, true);
      return;
    }
    saveBlob(
      "toolglobe-notes-backup-" + dayStamp() + ".json",
      new Blob([buildBackup(notesRef.current, Date.now())], { type: "application/json" })
    );
    flash(T.backupSaved);
  };

  const shareNote = async () => {
    if (!activeNote) return;
    if (activeNote.text === "") {
      flash(T.nothingToCopy, true);
      return;
    }
    try {
      await navigator.share({ title: titleOf(activeNote), text: activeNote.text });
    } catch (err) {
      const name = err instanceof Error ? err.name : "";
      if (name !== "AbortError") flash(T.shareFailed, true);
    }
  };

  const pasteIn = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip === "") {
        flash(T.clipboardEmpty, true);
        return;
      }
      insertPiece(clip);
      flash(T.pasted);
    } catch {
      flash(T.pasteBlocked, true);
    }
  };

  const stepFont = (dir: number) => {
    const i = FONT_SIZES.indexOf(settings.fontSize);
    const start = i < 0 ? 1 : i;
    const next = Math.min(FONT_SIZES.length - 1, Math.max(0, start + dir));
    const size = FONT_SIZES[next] ?? 16;
    setSettings((prev) => ({ ...prev, fontSize: size }));
  };

  const onFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []);
    setFileKey((k) => k + 1);
    if (picked.length === 0) return;
    setReadFailed(false);
    const made: Note[] = [];
    let skipped = 0;
    let failed = false;
    let chars = totalChars(notesRef.current);
    const now = Date.now();
    for (let i = 0; i < picked.length; i += 1) {
      const file = picked[i];
      if (!file) continue;
      if (file.size > MAX_FILE_BYTES) {
        skipped += 1;
        continue;
      }
      if (notesRef.current.length + made.length >= MAX_NOTES) {
        skipped += 1;
        continue;
      }
      try {
        const raw = await readFileText(file);
        const text = raw.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").slice(0, MAX_NOTE_CHARS);
        if (text.trim() === "") {
          skipped += 1;
          continue;
        }
        if (chars + text.length > MAX_TOTAL_CHARS) {
          skipped += 1;
          continue;
        }
        chars += text.length;
        made.push(newNote(text, now));
      } catch {
        failed = true;
      }
    }
    if (made.length > 0) {
      flushSnapshot();
      setNotes((prev) => made.concat(prev));
      setActiveId(made[0] ? made[0].id : activeId);
      setTrashView(false);
      setView("edit");
      scrollToEditor();
    }
    if (failed) setReadFailed(true);
    flash(T.filesResult(made.length, skipped), failed);
  };

  const onBackup = async (e: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []);
    const file = picked[0];
    setBackupKey((k) => k + 1);
    if (!file) return;
    if (file.size > MAX_BACKUP_BYTES) {
      flash(T.backupTooBig, true);
      return;
    }
    try {
      const raw = await readFileText(file);
      const incoming = parseBackup(raw, Date.now());
      if (incoming.length === 0) {
        flash(T.backupInvalid, true);
        return;
      }
      const result = mergeImported(notesRef.current, incoming);
      setNotes(result.notes);
      flash(T.backupResult(result.added, result.skipped));
    } catch {
      setReadFailed(true);
      flash(T.readFailedShort, true);
    }
  };

  if (!loaded) {
    return (
      <div className="card p-4 text-sm" role="status">
        {T.loading}
      </div>
    );
  }

  const saveLabel = saveState === "saving" ? T.saving : saveState === "error" ? T.notSaved : T.saved;
  const emptyMessage =
    query.trim() !== "" ? T.noMatches : trashView ? T.trashEmpty : T.noNotes;

  return (
    <div className="space-y-3" ref={topRef}>
      <div role="status" aria-live="polite" className="min-h-6 text-sm">
        {notice !== "" ? (
          <div className="rounded-lg border p-2" style={noticeBad ? amberStyle : activeStyle}>
            {notice}
          </div>
        ) : null}
      </div>

      {readFailed ? (
        <div role="alert" className="rounded-lg border p-3 text-sm" style={amberStyle}>
          <p>{T.readFailed}</p>
          <button
            type="button"
            className={BTN + " btn-secondary mt-2"}
            onClick={() => window.location.reload()}
          >
            {T.refreshPage}
          </button>
        </div>
      ) : null}

      {saveState === "error" ? (
        <div role="alert" className="rounded-lg border p-3 text-sm" style={redStyle}>
          {T.saveError}
        </div>
      ) : null}

      <div className="grid gap-3 md:grid-cols-[260px_minmax(0,1fr)] md:items-start">
        <section className={(view === "list" ? "block" : "hidden") + " md:block"} aria-label={T.listLabel}>
          <div className="card space-y-3 p-3">
            <div className="flex gap-2">
              <Chip
                label={T.notesTab + " (" + aliveNotes.length + ")"}
                active={!trashView}
                onClick={() => setTrashView(false)}
              />
              <Chip
                label={T.trashTab + " (" + trashNotes.length + ")"}
                active={trashView}
                onClick={() => setTrashView(true)}
              />
            </div>

            <input
              type="search"
              className="input w-full"
              dir="auto"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={T.searchPlaceholder}
              aria-label={T.searchLabel}
            />

            {trashView ? (
              <Btn
                label={armed === "empty-trash" ? T.tapToConfirm : T.emptyTrash}
                d={ICON_TRASH}
                kind="secondary"
                disabled={trashNotes.length === 0}
                onClick={emptyTrash}
              />
            ) : (
              <div className="flex flex-wrap gap-2">
                <Btn label={T.newNote} d={ICON_PLUS} kind="primary" onClick={startNote} />
                <Btn label={T.openFile} d={ICON_FILE} kind="secondary" onClick={() => fileRef.current.click()} />
                <Btn
                  label={T.importBackup}
                  d={ICON_UPLOAD}
                  kind="secondary"
                  onClick={() => backupRef.current.click()}
                />
                <Btn label={T.exportBackup} d={ICON_DOWNLOAD} kind="secondary" onClick={exportBackup} />
                <Btn label={T.downloadAll} d={ICON_DOWNLOAD} kind="secondary" onClick={downloadAll} />
              </div>
            )}

            <input
              key={"files" + fileKey}
              ref={fileRef}
              type="file"
              accept=".txt,.md,.text,.csv,.log,text/plain"
              multiple
              className="hidden"
              onChange={onFiles}
            />
            <input
              key={"backup" + backupKey}
              ref={backupRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={onBackup}
            />

            {visible.length === 0 ? (
              <p className="text-sm opacity-80">{emptyMessage}</p>
            ) : (
              <ul className="space-y-2">
                {visible.map((n) => {
                  const isActive = n.id === activeId && !trashView;
                  return (
                    <li key={n.id}>
                      {trashView ? (
                        <div className="rounded-xl border p-3" style={borderStyle}>
                          <p dir="auto" className="truncate font-medium">
                            {titleOf(n)}
                          </p>
                          <p className="text-xs opacity-70">{T.trashedOn(formatWhen(n.trashed, nowMs))}</p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            <Btn label={T.restore} d={ICON_UNDO} kind="secondary" onClick={() => restoreNote(n.id)} />
                            <Btn
                              label={armed === "del:" + n.id ? T.tapToConfirm : T.deleteForever}
                              d={ICON_X}
                              kind="ghost"
                              onClick={() => deleteForever(n.id)}
                            />
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => selectNote(n.id)}
                          className="min-h-11 w-full rounded-xl border p-3 text-start"
                          style={isActive ? activeStyle : borderStyle}
                          aria-pressed={isActive}
                        >
                          <span className="flex items-center justify-between gap-2">
                            <span dir="auto" className="block truncate font-medium">
                              {titleOf(n)}
                            </span>
                            {n.pinned ? <span className="chip shrink-0 text-xs">{T.pinnedTag}</span> : null}
                          </span>
                          <span dir="auto" className="mt-1 line-clamp-2 block text-xs opacity-70">
                            {notePreview(n.text)}
                          </span>
                          <span className="mt-1 block text-xs opacity-60">{formatWhen(n.updated, nowMs)}</span>
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        <section className={(view === "edit" ? "block" : "hidden") + " md:block"} aria-label={T.editorLabel}>
          <div className="card space-y-3 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="md:hidden">
                <Btn label={T.allNotes} d={ICON_LIST} kind="ghost" onClick={() => setView("list")} />
              </div>
              <p className="text-xs opacity-80" role="status">
                {T.statsLine(words, activeText.length) + " - " + saveLabel}
              </p>
            </div>

            {activeNote ? (
              <>
                <textarea
                  ref={taRef}
                  value={activeNote.text}
                  onChange={(e) => changeText(e.target.value, false)}
                  dir="auto"
                  spellCheck
                  maxLength={MAX_NOTE_CHARS}
                  placeholder={T.placeholder}
                  aria-label={T.editorLabel}
                  className="input w-full resize-y"
                  style={{ fontSize: settings.fontSize, lineHeight: 1.6, minHeight: "55vh" }}
                />

                <div className="flex flex-wrap gap-2">
                  <Btn label={T.checkbox} d={ICON_BOX} kind="secondary" onClick={addCheckbox} />
                  <Btn
                    label={T.dateTime}
                    d={ICON_CLOCK}
                    kind="secondary"
                    onClick={() => insertPiece(nowStamp(Date.now()))}
                  />
                  <Btn label={T.paste} d={ICON_PASTE} kind="secondary" onClick={pasteIn} />
                  <Btn
                    label={T.smaller}
                    title={T.smallerTitle}
                    d={ICON_MINUS}
                    kind="ghost"
                    disabled={settings.fontSize <= (FONT_SIZES[0] ?? 14)}
                    onClick={() => stepFont(-1)}
                  />
                  <Btn
                    label={T.larger}
                    title={T.largerTitle}
                    d={ICON_PLUS}
                    kind="ghost"
                    disabled={settings.fontSize >= (FONT_SIZES[FONT_SIZES.length - 1] ?? 24)}
                    onClick={() => stepFont(1)}
                  />
                  <Btn
                    label={activeNote.pinned ? T.unpin : T.pin}
                    d={ICON_PIN}
                    kind="secondary"
                    onClick={togglePin}
                  />
                  <Btn label={T.duplicate} d={ICON_COPY} kind="secondary" onClick={duplicate} />
                  {canShare ? <Btn label={T.share} d={ICON_SHARE} kind="secondary" onClick={shareNote} /> : null}
                  <Btn
                    label={armed === "clear-text" ? T.tapToConfirm : T.clearText}
                    d={ICON_X}
                    kind="ghost"
                    disabled={activeNote.text === ""}
                    onClick={clearText}
                  />
                  <Btn label={T.toTrash} d={ICON_TRASH} kind="ghost" onClick={moveToTrash} />
                </div>

                {tasks.length > 0 ? (
                  <div className="rounded-xl border p-3" style={borderStyle}>
                    <p className="text-sm font-semibold">{T.tasksHeading(tasksDone, tasks.length)}</p>
                    <ul className="mt-2 space-y-1">
                      {tasks.slice(0, 50).map((t) => (
                        <li key={t.line}>
                          <button
                            type="button"
                            className="flex min-h-11 w-full items-center gap-3 text-start"
                            aria-pressed={t.done}
                            onClick={() => toggleTask(t.line)}
                          >
                            <span aria-hidden="true">{t.done ? "\u2611" : "\u2610"}</span>
                            <span dir="auto" className={t.done ? "line-through opacity-60" : ""}>
                              {t.label === "" ? T.emptyTask : t.label}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                    {tasks.length > 50 ? (
                      <p className="mt-1 text-xs opacity-70">{T.moreTasks(tasks.length - 50)}</p>
                    ) : null}
                  </div>
                ) : null}
              </>
            ) : (
              <p className="text-sm opacity-80">{T.noActive}</p>
            )}

            <p className="text-xs opacity-70">{T.storageNote}</p>
            <p className="text-xs opacity-70">{T.storageUsed(used, MAX_TOTAL_CHARS)}</p>
          </div>
        </section>
      </div>

      <div
        className="sticky bottom-0 z-10 rounded-xl border p-2"
        style={{ ...borderStyle, background: "rgba(128,128,128,0.2)", backdropFilter: "blur(10px)" }}
      >
        <div className="flex gap-2 overflow-x-auto">
          <span className="shrink-0 md:hidden">
            <Btn label={T.allNotes} d={ICON_LIST} kind="secondary" onClick={() => setView("list")} />
          </span>
          <Btn label={T.newNote} d={ICON_PLUS} kind="primary" onClick={startNote} />
          <Btn label={T.undo} d={ICON_UNDO} kind="secondary" disabled={!canUndo} onClick={undo} />
          <Btn label={T.redo} d={ICON_REDO} kind="secondary" disabled={!canRedo} onClick={redo} />
          <Btn label={T.copy} d={ICON_COPY} kind="secondary" onClick={copyNote} />
          <Btn label={T.download} d={ICON_DOWNLOAD} kind="secondary" onClick={downloadNote} />
        </div>
      </div>

      <div className="card p-4">
        <h2 className="text-base font-semibold">{T.limitsHeading}</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm opacity-90">
          {T.limits.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
