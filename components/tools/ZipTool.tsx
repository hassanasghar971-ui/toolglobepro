"use client";

import { useEffect, useRef, useState } from "react";
import {
  CANCELLED,
  MAX_EXTRACT_MEMORY,
  MAX_FILES,
  MAX_TOTAL_BYTES,
  READ_BLOCKED,
  baseName,
  buildZip,
  cleanPath,
  extractEntry,
  formatBytes,
  imageMime,
  previewKind,
  readZipListing,
  statsOk,
  supportsDeflate,
  uniquePath,
  zipFileName,
} from "../../lib/zip-engine";
import type { BuildResult, ExtractStats, InputEntry, ZipEntry, ZipListing } from "../../lib/zip-engine";

const SETTINGS_KEY = "tgp-zip-settings";
const MEMORY_COPY_ZIP = 157286400;
const COPY_EACH_MAX = 52428800;
const COPY_TOTAL_MAX = 314572800;
const PREVIEW_MAX = 5242880;
const PACK_SELECTED_MAX = 419430400;
const LIST_LIMIT = 500;
const CREATE_LIST_LIMIT = 200;

const ICON_UPLOAD = "M12 16V4m0 0-4 4m4-4 4 4M4 20h16";
const ICON_DOWNLOAD = "M12 4v12m0 0-4-4m4 4 4-4M4 20h16";
const ICON_COPY = "M9 9h10v10H9zM5 15V5h10";
const ICON_TRASH = "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3";
const ICON_RESET = "M4 4v6h6M4.5 14a8 8 0 1 0 2-8L4 10";
const ICON_SHARE = "M4 12v7h16v-7M12 3v12m0-12L8 7m4-4 4 4";
const ICON_FOLDER = "M3 6h6l2 2h10v11H3z";
const ICON_UNDO = "M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3";
const ICON_CHECK = "M5 13l4 4L19 7";
const ICON_SORT = "M4 7h10M4 12h7M4 17h4M17 5v14m0 0-3-3m3 3 3-3";
const ICON_STOP = "M6 6h12v12H6z";
const ICON_EYE = "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z";

const btn = "btn-secondary inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
const primary = "btn-primary inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };

interface Item {
  id: number;
  file: File;
  rel: string;
  mem: boolean;
}

interface MadeZip {
  name: string;
  info: BuildResult;
}

interface PreviewInfo {
  path: string;
  kind: string;
  text: string;
  url: string;
}

interface Progress {
  done: number;
  total: number;
  name: string;
  index: number;
  count: number;
}

interface WritableLike {
  write(data: Blob): Promise<void>;
  close(): Promise<void>;
  abort(): Promise<void>;
}

interface FileHandleLike {
  createWritable(): Promise<WritableLike>;
}

interface DirHandle {
  getDirectoryHandle(name: string, opts: { create: boolean }): Promise<DirHandle>;
  getFileHandle(name: string, opts: { create: boolean }): Promise<FileHandleLike>;
}

const ZERO_PROGRESS: Progress = { done: 0, total: 0, name: "", index: 0, count: 0 };

function Svg(props: { d: string }) {
  return (
    <svg
      width="16"
      height="16"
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

function Stat(props: { label: string; value: string }) {
  return (
    <div className="rounded-lg border px-3 py-2" style={borderStyle}>
      <div className="text-xs opacity-70">{props.label}</div>
      <div className="font-semibold">{props.value}</div>
    </div>
  );
}

function Chip(props: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      className="chip"
      aria-pressed={props.active}
      onClick={props.onClick}
      style={props.active ? activeStyle : borderStyle}
    >
      {props.label}
    </button>
  );
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard !== undefined) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through */
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

function saveBlob(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}

function errorText(err: unknown): string {
  const msg = err instanceof Error ? err.message : "";
  if (msg === READ_BLOCKED) {
    return "Your phone stopped this page from reading a file. Add or open the file again. If it keeps happening, tap Refresh page and choose the file again.";
  }
  if (msg === "") {
    return "Something went wrong. Please try again.";
  }
  return msg;
}

async function pickDirectory(): Promise<DirHandle[]> {
  const win = window as unknown as {
    showDirectoryPicker?: (opts: { mode: string }) => Promise<DirHandle>;
  };
  if (typeof win.showDirectoryPicker !== "function") {
    return [];
  }
  try {
    const handle = await win.showDirectoryPicker({ mode: "readwrite" });
    return [handle];
  } catch {
    return [];
  }
}

function pause(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

export default function ZipTool() {
  const [tab, setTab] = useState("create");
  const [items, setItems] = useState<Item[]>([]);
  const [canUndo, setCanUndo] = useState(false);
  const [zipName, setZipName] = useState("archive");
  const [compression, setCompression] = useState("smart");
  const [keepFolders, setKeepFolders] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<Progress>(ZERO_PROGRESS);
  const [made, setMade] = useState<MadeZip[]>([]);
  const [zipFiles, setZipFiles] = useState<File[]>([]);
  const [listing, setListing] = useState<ZipListing[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [filter, setFilter] = useState("");
  const [previews, setPreviews] = useState<PreviewInfo[]>([]);
  const [report, setReport] = useState("");
  const [error, setError] = useState("");
  const [note, setNote] = useState({ text: "", bad: false });
  const [deflateOk, setDeflateOk] = useState(true);
  const [canFolder, setCanFolder] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [inputGen, setInputGen] = useState(0);

  const itemsRef = useRef<Item[]>([]);
  const undoRef = useRef<Item[]>([]);
  const nextId = useRef(0);
  const cancelRef = useRef(false);
  const busyRef = useRef(false);
  const tickRef = useRef(0);
  const noteTimer = useRef(0);
  const previewUrl = useRef("");
  const folderInput = useRef<HTMLInputElement>(null);

  const flash = (text: string, bad?: boolean) => {
    setNote({ text, bad: bad === true });
    window.clearTimeout(noteTimer.current);
    noteTimer.current = window.setTimeout(() => setNote({ text: "", bad: false }), 3500);
  };

  const softProgress = (p: Progress) => {
    const now = Date.now();
    if (now - tickRef.current < 80) {
      return;
    }
    tickRef.current = now;
    setProgress(p);
  };

  const clearPreview = () => {
    if (previewUrl.current !== "") {
      URL.revokeObjectURL(previewUrl.current);
      previewUrl.current = "";
    }
    setPreviews([]);
  };

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SETTINGS_KEY);
      if (raw !== null) {
        const data = JSON.parse(raw) as { compression?: string; keepFolders?: boolean };
        if (data.compression !== undefined && ["smart", "always", "store"].includes(data.compression)) {
          setCompression(data.compression);
        }
        if (typeof data.keepFolders === "boolean") {
          setKeepFolders(data.keepFolders);
        }
      }
    } catch {
      /* ignored */
    }
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) {
      return undefined;
    }
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ compression, keepFolders }));
    } catch {
      /* ignored */
    }
    return undefined;
  }, [loaded, compression, keepFolders]);

  useEffect(() => {
    setDeflateOk(supportsDeflate());
    const win = window as unknown as { showDirectoryPicker?: unknown };
    setCanFolder(typeof win.showDirectoryPicker === "function");
    const nav = navigator as unknown as { canShare?: unknown; share?: unknown };
    setCanShare(typeof nav.canShare === "function" ? typeof nav.share === "function" : false);
    return () => {
      cancelRef.current = true;
      if (previewUrl.current !== "") {
        URL.revokeObjectURL(previewUrl.current);
      }
    };
  }, []);

  useEffect(() => {
    if (folderInput.current !== null) {
      folderInput.current.setAttribute("webkitdirectory", "");
    }
    return undefined;
  }, [inputGen, tab]);

  const commit = (next: Item[], remember: boolean) => {
    if (remember) {
      undoRef.current = itemsRef.current;
      setCanUndo(true);
    }
    itemsRef.current = next;
    setItems(next);
    setMade([]);
    setError("");
  };

  const addFiles = async (incoming: File[]) => {
    if (incoming.length === 0) {
      return;
    }
    if (adding) {
      return;
    }
    setAdding(true);
    try {
      const list = itemsRef.current.slice();
      let total = 0;
      let memTotal = 0;
      for (const it of list) {
        total += it.file.size;
        if (it.mem) {
          memTotal += it.file.size;
        }
      }
      let skipped = 0;
      let added = 0;
      for (const f of incoming) {
        if (list.length >= MAX_FILES) {
          skipped += 1;
          continue;
        }
        if (total + f.size > MAX_TOTAL_BYTES) {
          skipped += 1;
          continue;
        }
        let file = f;
        let mem = false;
        if (f.size <= COPY_EACH_MAX && memTotal + f.size <= COPY_TOTAL_MAX) {
          try {
            const buf = await f.arrayBuffer();
            file = new File([buf], f.name, { lastModified: f.lastModified });
            mem = true;
            memTotal += f.size;
          } catch {
            file = f;
          }
        }
        nextId.current += 1;
        list.push({ id: nextId.current, file, rel: f.webkitRelativePath, mem });
        total += f.size;
        added += 1;
      }
      if (added > 0) {
        commit(list, true);
      }
      if (skipped > 0) {
        flash(
          added + " added, " + skipped + " skipped (limit " + MAX_FILES + " files or " + formatBytes(MAX_TOTAL_BYTES) + ").",
          true
        );
      } else if (added > 0) {
        flash(added + " file(s) added.");
      }
    } finally {
      setAdding(false);
    }
  };

  const runTask = async (fn: () => Promise<void>) => {
    if (busyRef.current) {
      return;
    }
    busyRef.current = true;
    cancelRef.current = false;
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (err) {
      if (err instanceof Error && err.message === CANCELLED) {
        flash("Cancelled.");
      } else {
        setError(errorText(err));
      }
    } finally {
      busyRef.current = false;
      setBusy(false);
      setProgress(ZERO_PROGRESS);
    }
  };

  const makeEntries = (): InputEntry[] => {
    const used = new Set<string>();
    const out: InputEntry[] = [];
    for (const it of items) {
      const raw = keepFolders && it.rel !== "" ? it.rel : it.file.name;
      const cleaned = cleanPath(raw);
      const path = uniquePath(cleaned === "" ? "file" : cleaned, used);
      out.push({ file: it.file, path });
    }
    return out;
  };

  const doCreate = () =>
    runTask(async () => {
      const entries = makeEntries();
      const res = await buildZip(
        entries,
        compression,
        (p) => softProgress({ done: p.doneBytes, total: p.totalBytes, name: p.name, index: p.fileIndex, count: p.fileCount }),
        () => cancelRef.current
      );
      setMade([{ name: zipFileName(zipName), info: res }]);
      flash("Your ZIP is ready. Tap Download ZIP.");
    });

  const openZip = (f: File) =>
    runTask(async () => {
      clearPreview();
      setSelected(new Set());
      setReport("");
      setFilter("");
      setListing([]);
      setZipFiles([]);
      let use = f;
      if (f.size <= MEMORY_COPY_ZIP) {
        let buf: ArrayBuffer;
        try {
          buf = await f.arrayBuffer();
        } catch {
          throw new Error(READ_BLOCKED);
        }
        use = new File([buf], f.name, { lastModified: f.lastModified });
      }
      const l = await readZipListing(use);
      setZipFiles([use]);
      setListing([l]);
      flash("Opened " + f.name + ": " + l.fileCount + " file(s).");
    });

  const entryBlob = async (f: File, e: ZipEntry, base: number, total: number, index: number, count: number) => {
    const chunks: BlobPart[] = [];
    let got = 0;
    const stats = await extractEntry(
      f,
      e,
      async (c) => {
        got += c.length;
        chunks.push(c as BlobPart);
        softProgress({ done: base + got, total, name: e.path, index, count });
      },
      () => cancelRef.current
    );
    if (!statsOk(e, stats)) {
      throw new Error("The checksum of " + e.path + " does not match, so the file is damaged.");
    }
    return new Blob(chunks);
  };

  const doDownload = (e: ZipEntry) =>
    runTask(async () => {
      const f = zipFiles[0];
      if (f === undefined) {
        return;
      }
      if (e.size > MAX_EXTRACT_MEMORY) {
        throw new Error(
          e.path + " is larger than " + formatBytes(MAX_EXTRACT_MEMORY) + ". Use Save to folder on a computer."
        );
      }
      const blob = await entryBlob(f, e, 0, e.size, 1, 1);
      saveBlob(baseName(e.path), blob);
      flash("Saved " + baseName(e.path));
    });

  const doDownloadMany = (list: ZipEntry[]) =>
    runTask(async () => {
      const f = zipFiles[0];
      if (f === undefined) {
        return;
      }
      const files = list.filter((x) => !x.isDir);
      let total = 0;
      for (const x of files) {
        total += x.size;
      }
      let base = 0;
      for (let i = 0; i < files.length; i += 1) {
        const e = files[i];
        if (e === undefined) {
          continue;
        }
        if (cancelRef.current) {
          throw new Error(CANCELLED);
        }
        if (e.size > MAX_EXTRACT_MEMORY) {
          throw new Error(e.path + " is too large for this method. Use Save to folder on a computer.");
        }
        const blob = await entryBlob(f, e, base, total, i + 1, files.length);
        saveBlob(baseName(e.path), blob);
        base += e.size;
        await pause(400);
      }
      flash(files.length + " file(s) saved. Your browser may ask to allow multiple downloads.");
    });

  const doPack = (list: ZipEntry[]) =>
    runTask(async () => {
      const f = zipFiles[0];
      if (f === undefined) {
        return;
      }
      const files = list.filter((x) => !x.isDir);
      let total = 0;
      for (const x of files) {
        total += x.size;
      }
      if (total > PACK_SELECTED_MAX) {
        throw new Error("The selection is larger than " + formatBytes(PACK_SELECTED_MAX) + ". Select fewer files.");
      }
      const entries: InputEntry[] = [];
      let base = 0;
      for (let i = 0; i < files.length; i += 1) {
        const e = files[i];
        if (e === undefined) {
          continue;
        }
        const blob = await entryBlob(f, e, base, total, i + 1, files.length);
        entries.push({ file: new File([blob], baseName(e.path), { lastModified: Date.now() }), path: e.path });
        base += e.size;
      }
      const res = await buildZip(
        entries,
        "smart",
        (p) => softProgress({ done: p.doneBytes, total: p.totalBytes, name: p.name, index: p.fileIndex, count: p.fileCount }),
        () => cancelRef.current
      );
      const stem = f.name.replace(/\.[^.]*$/, "");
      saveBlob(zipFileName(stem + "-selected"), res.blob);
      flash("Saved a new ZIP with " + res.files + " file(s).");
    });

  const doTest = () =>
    runTask(async () => {
      const f = zipFiles[0];
      const l = listing[0];
      if (f === undefined) {
        return;
      }
      if (l === undefined) {
        return;
      }
      const files = l.entries.filter((x) => !x.isDir);
      let total = 0;
      for (const x of files) {
        total += x.size;
      }
      let ok = 0;
      let base = 0;
      const bad: string[] = [];
      for (let i = 0; i < files.length; i += 1) {
        const e = files[i];
        if (e === undefined) {
          continue;
        }
        if (cancelRef.current) {
          throw new Error(CANCELLED);
        }
        if (e.problem !== "") {
          bad.push(e.path + ": " + e.problem);
          base += e.size;
          continue;
        }
        try {
          let got = 0;
          const stats = await extractEntry(
            f,
            e,
            async (c) => {
              got += c.length;
              softProgress({ done: base + got, total, name: e.path, index: i + 1, count: files.length });
            },
            () => cancelRef.current
          );
          if (statsOk(e, stats)) {
            ok += 1;
          } else {
            bad.push(e.path + ": checksum mismatch");
          }
        } catch (err) {
          if (err instanceof Error && [CANCELLED, READ_BLOCKED].includes(err.message)) {
            throw err;
          }
          bad.push(e.path + ": " + errorText(err));
        }
        base += e.size;
      }
      const head = "Checked " + files.length + " file(s): " + ok + " OK";
      setReport(
        bad.length === 0
          ? head + ". No problems found."
          : head + ", " + bad.length + " problem(s):\n" + bad.slice(0, 50).join("\n")
      );
      flash(bad.length === 0 ? "Archive is healthy." : "Problems found. See the report.", bad.length > 0);
    });

  const doFolder = async (list: ZipEntry[]) => {
    const f = zipFiles[0];
    if (f === undefined) {
      return;
    }
    const picked = await pickDirectory();
    const root = picked[0];
    if (root === undefined) {
      return;
    }
    await runTask(async () => {
      const files = list.filter((x) => !x.isDir);
      let total = 0;
      for (const x of files) {
        total += x.size;
      }
      let base = 0;
      let okCount = 0;
      const bad: string[] = [];
      for (let i = 0; i < files.length; i += 1) {
        const e = files[i];
        if (e === undefined) {
          continue;
        }
        if (cancelRef.current) {
          throw new Error(CANCELLED);
        }
        try {
          const parts = e.path.split("/");
          const last = parts.pop() ?? "file";
          let dir = root;
          for (const seg of parts) {
            dir = await dir.getDirectoryHandle(seg, { create: true });
          }
          const handle = await dir.getFileHandle(last === "" ? "file" : last, { create: true });
          const writable = await handle.createWritable();
          let got = 0;
          let stats: ExtractStats = { crc: 0, bytes: 0 };
          try {
            stats = await extractEntry(
              f,
              e,
              async (c) => {
                got += c.length;
                await writable.write(new Blob([c as BlobPart]));
                softProgress({ done: base + got, total, name: e.path, index: i + 1, count: files.length });
              },
              () => cancelRef.current
            );
          } catch (inner) {
            try {
              await writable.abort();
            } catch {
              /* ignored */
            }
            throw inner;
          }
          await writable.close();
          if (statsOk(e, stats)) {
            okCount += 1;
          } else {
            bad.push(e.path + ": checksum mismatch");
          }
        } catch (err) {
          if (err instanceof Error && [CANCELLED, READ_BLOCKED].includes(err.message)) {
            throw err;
          }
          bad.push(e.path + ": " + errorText(err));
        }
        base += e.size;
      }
      const head = "Saved " + okCount + " of " + files.length + " file(s) to your folder";
      setReport(bad.length === 0 ? head + "." : head + ". Problems:\n" + bad.slice(0, 50).join("\n"));
      flash(head + ".", bad.length > 0);
    });
  };

  const doPreview = (e: ZipEntry) =>
    runTask(async () => {
      const f = zipFiles[0];
      if (f === undefined) {
        return;
      }
      const kind = previewKind(e.path);
      if (kind === "") {
        throw new Error("No preview for this file type. Use Download instead.");
      }
      if (e.size > PREVIEW_MAX) {
        throw new Error("This file is larger than " + formatBytes(PREVIEW_MAX) + " for a preview. Use Download instead.");
      }
      const blob = await entryBlob(f, e, 0, e.size, 1, 1);
      clearPreview();
      if (kind === "image") {
        const typed = new Blob([blob], { type: imageMime(e.path) });
        const url = URL.createObjectURL(typed);
        previewUrl.current = url;
        setPreviews([{ path: e.path, kind, text: "", url }]);
      } else {
        const text = await blob.text();
        setPreviews([{ path: e.path, kind, text: text.slice(0, 20000), url: "" }]);
      }
    });

  const doShare = async (m: MadeZip) => {
    try {
      const file = new File([m.info.blob], m.name, { type: "application/zip" });
      const nav = navigator as unknown as {
        canShare?: (d: object) => boolean;
        share?: (d: object) => Promise<void>;
      };
      if (nav.canShare !== undefined && nav.share !== undefined && nav.canShare({ files: [file] })) {
        await nav.share({ files: [file], title: m.name });
      } else {
        flash("Sharing files is not supported here. Use Download ZIP.", true);
      }
    } catch {
      flash("Share was cancelled.", true);
    }
  };

  const sortItems = () => {
    const sorted = itemsRef.current.slice();
    sorted.sort((a, b) => {
      const pa = keepFolders && a.rel !== "" ? a.rel : a.file.name;
      const pb = keepFolders && b.rel !== "" ? b.rel : b.file.name;
      return pa.localeCompare(pb);
    });
    commit(sorted, true);
  };

  const undo = () => {
    itemsRef.current = undoRef.current;
    setItems(undoRef.current);
    setCanUndo(false);
    setMade([]);
  };

  const toggle = (index: number) => {
    const next = new Set(selected);
    if (next.has(index)) {
      next.delete(index);
    } else {
      next.add(index);
    }
    setSelected(next);
  };

  const closeZip = () => {
    clearPreview();
    setListing([]);
    setZipFiles([]);
    setSelected(new Set());
    setReport("");
    setFilter("");
  };

  const l = listing[0];
  const zf = zipFiles[0];
  const m = made[0];
  const pv = previews[0];
  const needle = filter.trim().toLowerCase();
  const rows =
    l === undefined
      ? []
      : l.entries.filter((e) => !e.isDir && (needle === "" ? true : e.path.toLowerCase().includes(needle)));
  const selectedEntries = l === undefined ? [] : l.entries.filter((e) => !e.isDir && selected.has(e.index));
  let selectedBytes = 0;
  for (const e of selectedEntries) {
    selectedBytes += e.size;
  }
  let itemsBytes = 0;
  for (const it of items) {
    itemsBytes += it.file.size;
  }
  const pct = progress.total > 0 ? Math.min(100, Math.round((progress.done / progress.total) * 100)) : 0;
  const folderTargets = selectedEntries.length > 0 ? selectedEntries : l === undefined ? [] : l.entries;

  const dropProps = (onFiles: (files: File[]) => void) => ({
    onDragOver: (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(true);
    },
    onDragLeave: () => setDragging(false),
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      onFiles(Array.from(e.dataTransfer.files));
    },
  });

  return (
    <div className="space-y-4">
      <div className="card space-y-3">
        <div className="flex flex-wrap gap-2">
          <Chip label="Create a ZIP" active={tab === "create"} onClick={() => setTab("create")} />
          <Chip label="Open a ZIP" active={tab === "open"} onClick={() => setTab("open")} />
        </div>
        <p className="text-sm opacity-80">
          Free, no sign-up, and your files never leave this device. Create a ZIP from your files, or open a ZIP and save only what you need.
        </p>
        {!deflateOk && (
          <p className="text-sm text-red-600">
            This browser cannot compress or unpack ZIP data. New ZIPs will be store-only, and compressed ZIPs cannot be opened. Try a recent Chrome, Edge, Firefox or Safari.
          </p>
        )}
      </div>

      {tab === "create" && (
        <>
          <div className="card space-y-3">
            <h2 className="text-lg font-semibold">1. Add your files</h2>
            <div
              {...dropProps((files) => {
                void addFiles(files);
              })}
              className="rounded-xl border-2 border-dashed p-6 text-center"
              style={dragging ? activeStyle : borderStyle}
            >
              <p className="mb-3 text-sm opacity-80">Drop files here, or use the buttons.</p>
              <div className="flex flex-wrap justify-center gap-2">
                <label className={primary + " cursor-pointer"}>
                  <Svg d={ICON_UPLOAD} /> Add files
                  <input
                    key={"f" + inputGen}
                    type="file"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      const list: File[] = e.target.files !== null ? Array.from(e.target.files) : [];
                      setInputGen((g) => g + 1);
                      void addFiles(list);
                    }}
                  />
                </label>
                <label className={btn + " cursor-pointer"}>
                  <Svg d={ICON_FOLDER} /> Add folder
                  <input
                    key={"d" + inputGen}
                    ref={folderInput}
                    type="file"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      const list: File[] = e.target.files !== null ? Array.from(e.target.files) : [];
                      setInputGen((g) => g + 1);
                      void addFiles(list);
                    }}
                  />
                </label>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={btn} disabled={!canUndo} onClick={undo}>
                <Svg d={ICON_UNDO} /> Undo
              </button>
              <button type="button" className={btn} disabled={items.length < 2} onClick={sortItems}>
                <Svg d={ICON_SORT} /> Sort A to Z
              </button>
              <button type="button" className={btn} disabled={items.length === 0} onClick={() => commit([], true)}>
                <Svg d={ICON_TRASH} /> Clear all
              </button>
            </div>
            {adding && <p className="text-sm opacity-80">Reading your files...</p>}
            {items.length > 0 && (
              <>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  <Stat label="Files" value={String(items.length)} />
                  <Stat label="Total size" value={formatBytes(itemsBytes)} />
                  <Stat label="Space left" value={formatBytes(Math.max(0, MAX_TOTAL_BYTES - itemsBytes))} />
                </div>
                <div className="max-h-64 space-y-1 overflow-auto">
                  {items.slice(0, CREATE_LIST_LIMIT).map((it) => (
                    <div
                      key={it.id}
                      className="flex items-center gap-2 rounded-lg border px-2 py-1.5 text-sm"
                      style={borderStyle}
                    >
                      <span className="min-w-0 flex-1 break-all">{keepFolders && it.rel !== "" ? it.rel : it.file.name}</span>
                      <span className="opacity-70">{formatBytes(it.file.size)}</span>
                      <button
                        type="button"
                        className="btn-ghost"
                        aria-label={"Remove " + it.file.name}
                        onClick={() => commit(itemsRef.current.filter((x) => x.id !== it.id), true)}
                      >
                        <Svg d={ICON_TRASH} />
                      </button>
                    </div>
                  ))}
                  {items.length > CREATE_LIST_LIMIT && (
                    <p className="text-sm opacity-70">
                      and {items.length - CREATE_LIST_LIMIT} more file(s) (all will be included).
                    </p>
                  )}
                </div>
              </>
            )}
          </div>

          <div className="card space-y-3">
            <h2 className="text-lg font-semibold">2. Choose options</h2>
            <label className="block text-sm">
              Archive name
              <input
                className="input mt-1 w-full"
                value={zipName}
                maxLength={80}
                onChange={(e) => setZipName(e.target.value)}
                placeholder="archive"
              />
            </label>
            <div>
              <div className="mb-1 text-sm">Compression</div>
              <div className="flex flex-wrap gap-2">
                <Chip label="Smart (recommended)" active={compression === "smart"} onClick={() => setCompression("smart")} />
                <Chip label="Always compress" active={compression === "always"} onClick={() => setCompression("always")} />
                <Chip label="Store only (fastest)" active={compression === "store"} onClick={() => setCompression("store")} />
              </div>
              <p className="mt-2 text-xs opacity-70">
                Smart skips files that are already compressed (photos, videos, ZIPs) so they are not slowed down for nothing.
              </p>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={keepFolders} onChange={(e) => setKeepFolders(e.target.checked)} />
              Keep folder structure when a folder was added
            </label>
          </div>

          <div className="card space-y-3">
            <h2 className="text-lg font-semibold">3. Make your ZIP</h2>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={primary} disabled={busy ? true : items.length === 0} onClick={() => void doCreate()}>
                <Svg d={ICON_CHECK} /> Make ZIP
              </button>
              {busy && (
                <button type="button" className={btn} onClick={() => (cancelRef.current = true)}>
                  <Svg d={ICON_STOP} /> Cancel
                </button>
              )}
            </div>
            {busy && (
              <div className="space-y-1">
                <div className="h-2 w-full overflow-hidden rounded-full" style={{ background: "rgba(128,128,128,0.25)" }}>
                  <div className="h-2 rounded-full" style={{ width: pct + "%", background: "rgba(34,197,94,0.9)" }} />
                </div>
                <p className="break-all text-xs opacity-80">
                  {pct}% - file {progress.index} of {progress.count}: {progress.name}
                </p>
              </div>
            )}
            {m !== undefined && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <Stat label="Files" value={String(m.info.files)} />
                  <Stat label="Original" value={formatBytes(m.info.originalBytes)} />
                  <Stat label="ZIP size" value={formatBytes(m.info.zipBytes)} />
                  <Stat
                    label="Saved"
                    value={
                      m.info.originalBytes > 0
                        ? Math.max(0, Math.round((1 - m.info.zipBytes / m.info.originalBytes) * 100)) + "%"
                        : "0%"
                    }
                  />
                </div>
                <p className="text-xs opacity-70">
                  {m.info.deflatedCount} compressed, {m.info.storedCount} stored as-is. Made in {(m.info.ms / 1000).toFixed(1)} s.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={primary} onClick={() => saveBlob(m.name, m.info.blob)}>
                    <Svg d={ICON_DOWNLOAD} /> Download ZIP
                  </button>
                  {canShare && (
                    <button type="button" className={btn} onClick={() => void doShare(m)}>
                      <Svg d={ICON_SHARE} /> Share
                    </button>
                  )}
                  <button
                    type="button"
                    className={btn}
                    onClick={() => {
                      setTab("open");
                      void openZip(new File([m.info.blob], m.name, { type: "application/zip" }));
                    }}
                  >
                    <Svg d={ICON_EYE} /> Check in viewer
                  </button>
                  <button
                    type="button"
                    className={btn}
                    onClick={async () => {
                      const ok = await copyText(
                        m.name + ": " + m.info.files + " file(s), " + formatBytes(m.info.originalBytes) + " to " + formatBytes(m.info.zipBytes)
                      );
                      flash(ok ? "Summary copied." : "Could not copy.", !ok);
                    }}
                  >
                    <Svg d={ICON_COPY} /> Copy summary
                  </button>
                  <button type="button" className={btn} onClick={() => setMade([])}>
                    <Svg d={ICON_TRASH} /> Remove result
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {tab === "open" && (
        <>
          <div className="card space-y-3">
            <h2 className="text-lg font-semibold">1. Choose a ZIP</h2>
            <div
              {...dropProps((files) => {
                const first = files[0];
                if (first !== undefined) {
                  void openZip(first);
                }
              })}
              className="rounded-xl border-2 border-dashed p-6 text-center"
              style={dragging ? activeStyle : borderStyle}
            >
              <p className="mb-3 text-sm opacity-80">
                Drop a ZIP here, or tap Open ZIP. Files such as .docx, .xlsx, .apk and .epub are ZIPs inside, so they open here too.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                <label className={primary + " cursor-pointer"}>
                  <Svg d={ICON_UPLOAD} /> Open ZIP
                  <input
                    key={"z" + inputGen}
                    type="file"
                    className="hidden"
                    onChange={(e) => {
                      const first = e.target.files !== null ? e.target.files[0] : undefined;
                      setInputGen((g) => g + 1);
                      if (first !== undefined) {
                        void openZip(first);
                      }
                    }}
                  />
                </label>
                <button type="button" className={btn} disabled={l === undefined} onClick={closeZip}>
                  <Svg d={ICON_RESET} /> Close ZIP
                </button>
              </div>
            </div>
            {l !== undefined && zf !== undefined && (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <Stat label="Archive" value={formatBytes(zf.size)} />
                  <Stat label="Files" value={String(l.fileCount)} />
                  <Stat label="Unpacked size" value={formatBytes(l.totalSize)} />
                  <Stat label="Selected" value={selectedEntries.length + " (" + formatBytes(selectedBytes) + ")"} />
                </div>
                <p className="break-all text-xs opacity-70">{zf.name}</p>
                {l.comment !== "" && <p className="text-xs opacity-70">Comment: {l.comment}</p>}
              </div>
            )}
            {busy && (
              <div className="space-y-1">
                <div className="h-2 w-full overflow-hidden rounded-full" style={{ background: "rgba(128,128,128,0.25)" }}>
                  <div className="h-2 rounded-full" style={{ width: pct + "%", background: "rgba(34,197,94,0.9)" }} />
                </div>
                <p className="break-all text-xs opacity-80">
                  {pct}% - file {progress.index} of {progress.count}: {progress.name}
                </p>
                <button type="button" className={btn} onClick={() => (cancelRef.current = true)}>
                  <Svg d={ICON_STOP} /> Cancel
                </button>
              </div>
            )}
          </div>

          {l !== undefined && (
            <div className="card space-y-3">
              <h2 className="text-lg font-semibold">2. Pick the files you want</h2>
              <input
                className="input w-full"
                placeholder="Search file names"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className={btn}
                  onClick={() => setSelected(new Set(rows.filter((x) => x.problem === "").map((x) => x.index)))}
                >
                  <Svg d={ICON_CHECK} /> Select all shown
                </button>
                <button type="button" className={btn} onClick={() => setSelected(new Set())}>
                  Select none
                </button>
                <button
                  type="button"
                  className={primary}
                  disabled={busy ? true : selectedEntries.length === 0}
                  onClick={() => void doDownloadMany(selectedEntries)}
                >
                  <Svg d={ICON_DOWNLOAD} /> Download selected
                </button>
                <button
                  type="button"
                  className={btn}
                  disabled={busy ? true : selectedEntries.length === 0}
                  onClick={() => void doPack(selectedEntries)}
                >
                  <Svg d={ICON_DOWNLOAD} /> Selected as one ZIP
                </button>
                {canFolder && (
                  <button
                    type="button"
                    className={btn}
                    disabled={busy ? true : folderTargets.length === 0}
                    onClick={() => void doFolder(folderTargets)}
                  >
                    <Svg d={ICON_FOLDER} /> Save to folder
                  </button>
                )}
                <button type="button" className={btn} disabled={busy} onClick={() => void doTest()}>
                  <Svg d={ICON_CHECK} /> Test archive
                </button>
                <button
                  type="button"
                  className={btn}
                  onClick={async () => {
                    const text = l.entries.map((e) => e.path + "\t" + e.size).join("\n");
                    const ok = await copyText(text);
                    flash(ok ? "File list copied." : "Could not copy.", !ok);
                  }}
                >
                  <Svg d={ICON_COPY} /> Copy file list
                </button>
                <button
                  type="button"
                  className={btn}
                  onClick={() => {
                    const text = l.entries.map((e) => e.path + " (" + formatBytes(e.size) + ")").join("\n");
                    saveBlob("zip-file-list.txt", new Blob([text], { type: "text/plain" }));
                  }}
                >
                  <Svg d={ICON_DOWNLOAD} /> File list .txt
                </button>
              </div>
              {l.entries.length === 0 && <p className="text-sm opacity-80">This ZIP is empty.</p>}
              <div className="max-h-96 space-y-1 overflow-auto">
                {rows.slice(0, LIST_LIMIT).map((e) => (
                  <div
                    key={e.index}
                    className="flex flex-wrap items-center gap-2 rounded-lg border px-2 py-1.5 text-sm"
                    style={borderStyle}
                  >
                    <input
                      type="checkbox"
                      checked={selected.has(e.index)}
                      onChange={() => toggle(e.index)}
                      aria-label={"Select " + e.path}
                    />
                    <span className="min-w-0 flex-1 break-all">{e.path}</span>
                    <span className="opacity-70">{formatBytes(e.size)}</span>
                    {e.problem !== "" && <span className="text-xs text-red-600">{e.problem}</span>}
                    {e.problem === "" && previewKind(e.path) !== "" && (
                      <button type="button" className="btn-ghost" disabled={busy} onClick={() => void doPreview(e)}>
                        Preview
                      </button>
                    )}
                    <button type="button" className="btn-ghost" disabled={busy} onClick={() => void doDownload(e)}>
                      Download
                    </button>
                  </div>
                ))}
                {rows.length > LIST_LIMIT && (
                  <p className="text-sm opacity-70">
                    Showing the first {LIST_LIMIT} of {rows.length} matches. Use the search box to narrow it down.
                  </p>
                )}
              </div>
              {pv !== undefined && (
                <div className="space-y-2 rounded-lg border p-3" style={borderStyle}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="break-all text-sm font-semibold">{pv.path}</span>
                    <button type="button" className="btn-ghost" onClick={clearPreview}>
                      Close preview
                    </button>
                  </div>
                  {pv.kind === "image" ? (
                    <img src={pv.url} alt={pv.path} className="max-h-80 max-w-full object-contain" />
                  ) : (
                    <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-words text-xs">{pv.text}</pre>
                  )}
                </div>
              )}
              {report !== "" && (
                <div className="space-y-2 rounded-lg border p-3" style={borderStyle}>
                  <pre className="whitespace-pre-wrap break-words text-xs">{report}</pre>
                  <button
                    type="button"
                    className={btn}
                    onClick={async () => {
                      const ok = await copyText(report);
                      flash(ok ? "Report copied." : "Could not copy.", !ok);
                    }}
                  >
                    <Svg d={ICON_COPY} /> Copy report
                  </button>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {error !== "" && (
        <div className="card space-y-2">
          <p className="whitespace-pre-wrap text-sm text-red-600">{error}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btn} onClick={() => setError("")}>
              Dismiss
            </button>
            {error.includes("stopped this page") && (
              <button type="button" className={btn} onClick={() => window.location.reload()}>
                <Svg d={ICON_RESET} /> Refresh page
              </button>
            )}
          </div>
        </div>
      )}

      {note.text !== "" && (
        <p role="status" aria-live="polite" className={note.bad ? "text-sm text-red-600" : "text-sm text-green-600"}>
          {note.text}
        </p>
      )}

      <div className="card space-y-2 text-sm">
        <h2 className="text-base font-semibold">What this tool can do, and its limits</h2>
        <ul className="list-disc space-y-1 pl-5 opacity-90">
          <li>Create standard ZIP files with real compression, up to {MAX_FILES} files and {formatBytes(MAX_TOTAL_BYTES)} in total. Phones with little memory may manage less.</li>
          <li>Open ZIP files up to 4 GB. Only the parts you ask for are read, so big archives stay quick.</li>
          <li>Saving one file to your device works up to {formatBytes(MAX_EXTRACT_MEMORY)} per file. Save to folder (desktop Chrome or Edge) streams straight to disk.</li>
          <li>Not supported: password-protected ZIPs, RAR, 7z and ZIP64 (over 4 GB).</li>
          <li>Add folder works on computers. Phones usually only let you pick files.</li>
          <li>If a phone says it cannot read a file, add or open it again, or tap Refresh page and choose it again.</li>
          <li>Nothing is uploaded. Everything runs in this tab.</li>
        </ul>
      </div>
    </div>
  );
}
