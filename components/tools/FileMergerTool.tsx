"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import {
  COPY_LIMIT_BYTES,
  CUSTOM_PRESETS,
  DEFAULT_OPTIONS,
  MAX_FILES,
  MAX_TOTAL_BYTES,
  PREVIEW_BYTES,
  SEPARATORS,
  SHARE_LIMIT_BYTES,
  SORT_MODES,
  buildMerge,
  buildReport,
  fileListCsv,
  formatBytes,
  isCsvName,
  mergedName,
  sortItems,
  totalSize,
} from "../../lib/file-merge-engine";
import type { MergeItem, MergeOptions } from "../../lib/file-merge-engine";

const KEY = "tgp-file-merger-settings";
const ACCEPT =
  ".txt,.csv,.tsv,.md,.json,.log,.xml,.html,.sql,.yml,.yaml,.ini,.srt,.vtt,text/*";
const PREVIEW_SHOW = 20000;

const ICON_COPY = "M8 8h11v11H8z M5 16V5h11";
const ICON_DOWNLOAD = "M12 3v12 M7 11l5 5 5-5 M5 21h14";
const ICON_ADD = "M12 5v14 M5 12h14";
const ICON_SHARE = "M4 12v7h16v-7 M12 16V4 M7 9l5-5 5 5";
const ICON_RESET = "M3 12a9 9 0 1 0 3-6.7 M3 4v5h5";
const ICON_PASTE = "M9 4h6v3H9z M7 5H5v16h14V5h-2";
const ICON_TRASH = "M4 7h16 M9 7V4h6v3 M6 7l1 14h10l1-14";
const ICON_UP = "M6 15l6-6 6 6";
const ICON_DOWN = "M6 9l6 6 6-6";
const ICON_X = "M6 6l12 12 M18 6L6 18";
const ICON_FILE = "M6 3h8l4 4v14H6z M14 3v4h4";
const ICON_LIST = "M8 6h13 M8 12h13 M8 18h13 M3 6h1 M3 12h1 M3 18h1";

const btn =
  "btn-secondary inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = {
  borderColor: "rgba(34,197,94,0.8)",
  background: "rgba(34,197,94,0.15)",
};

interface ResultView {
  blob: Blob;
  size: number;
  used: number;
  skipped: string[];
  warnings: string[];
  removedHeaders: number;
  preview: string;
  truncated: boolean;
}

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

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (e) {
    void e;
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
  } catch (e) {
    return false;
  }
}

function saveBlob(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 20000);
}

function stamp(): string {
  return new Date().toISOString().slice(0, 10);
}

function makeFile(name: string, text: string): File {
  return new File([text], name, { type: "text/plain", lastModified: Date.now() });
}

function exampleFiles(kind: string): File[] {
  if (kind === "csv") {
    return [
      makeFile(
        "sales-jan.csv",
        ["order_id,customer,amount", "1001,Ayesha,49.90", "1002,Omar,15.00", "1003,Lena,120.50"].join("\n") + "\n"
      ),
      makeFile(
        "sales-feb.csv",
        ["order_id,customer,amount", "2001,Noah,32.00", "2002,Sara,78.25"].join("\n")
      ),
      makeFile(
        "sales-mar.csv",
        ["order_id,customer,amount", "3001,Ivan,64.00", "3002,Mina,19.99"].join("\n") + "\n"
      ),
    ];
  }
  return [
    makeFile("monday.log", ["08:01 Server started", "08:15 User logged in", "08:42 Backup finished"].join("\n") + "\n"),
    makeFile("tuesday.log", ["07:58 Server started", "09:30 Update installed"].join("\n") + "\n"),
    makeFile("wednesday.log", ["08:03 Server started", "10:12 Disk check passed", "11:45 User logged out"].join("\n") + "\n"),
  ];
}

function Check(props: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  hint?: string;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-2 text-sm">
      <input
        type="checkbox"
        className="mt-1"
        checked={props.checked}
        onChange={(e: ChangeEvent<HTMLInputElement>) => props.onChange(e.target.checked)}
      />
      <span>
        {props.label}
        {props.hint ? <span className="block text-xs opacity-70">{props.hint}</span> : null}
      </span>
    </label>
  );
}

function Stat(props: { label: string; value: string }) {
  return (
    <div className="card" style={{ padding: "0.75rem 1rem" }}>
      <div className="text-xs opacity-70">{props.label}</div>
      <div className="text-xl font-semibold">{props.value}</div>
    </div>
  );
}

export default function FileMergerTool() {
  const [items, setItems] = useState<MergeItem[]>([]);
  const [sepId, setSepId] = useState(DEFAULT_OPTIONS.separator);
  const [custom, setCustom] = useState(DEFAULT_OPTIONS.custom);
  const [csvMode, setCsvMode] = useState(DEFAULT_OPTIONS.csvMode);
  const [keepBom, setKeepBom] = useState(DEFAULT_OPTIONS.keepBom);
  const [skipEmpty, setSkipEmpty] = useState(DEFAULT_OPTIONS.skipEmpty);
  const [userName, setUserName] = useState("");
  const [results, setResults] = useState<ResultView[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState({ text: "", bad: false });
  const [dragging, setDragging] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [canShare, setCanShare] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const nextId = useRef(0);
  const pasteCount = useRef(0);
  const timer = useRef(0);

  const result = results[0];

  const flash = useCallback((text: string, bad?: boolean) => {
    setNote({ text, bad: bad === true });
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNote({ text: "", bad: false }), 3500);
  }, []);

  useEffect(() => {
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) {
        const s = JSON.parse(raw) as Record<string, unknown>;
        const a = s["sepId"];
        const b = s["custom"];
        const c = s["csvMode"];
        const d = s["keepBom"];
        const e = s["skipEmpty"];
        if (typeof a === "string" && ["auto", "blank", "none", "custom"].includes(a)) setSepId(a);
        if (typeof b === "string") setCustom(b.slice(0, 200));
        if (typeof c === "boolean") setCsvMode(c);
        if (typeof d === "boolean") setKeepBom(d);
        if (typeof e === "boolean") setSkipEmpty(e);
      }
    } catch (err) {
      void err;
    }
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    try {
      window.localStorage.setItem(
        KEY,
        JSON.stringify({ sepId, custom, csvMode, keepBom, skipEmpty })
      );
    } catch (err) {
      void err;
    }
    return undefined;
  }, [loaded, sepId, custom, csvMode, keepBom, skipEmpty]);

  useEffect(() => {
    try {
      if ("share" in navigator && "canShare" in navigator) {
        const probe = new File(["x"], "probe.txt", { type: "text/plain" });
        setCanShare(navigator.canShare({ files: [probe] }));
      }
    } catch (err) {
      void err;
    }
    return undefined;
  }, []);

  const currentOptions = (): MergeOptions => ({
    separator: sepId,
    custom,
    csvMode,
    keepBom,
    skipEmpty,
  });

  useEffect(() => {
    if (items.length === 0) {
      setResults([]);
      setError("");
      setBusy(false);
      return undefined;
    }
    if (totalSize(items) > MAX_TOTAL_BYTES) {
      setResults([]);
      setBusy(false);
      setError("The files add up to more than 600 MB. Remove some files.");
      return undefined;
    }
    let cancelled = false;
    setBusy(true);
    const handle = window.setTimeout(() => {
      buildMerge(items, { separator: sepId, custom, csvMode, keepBom, skipEmpty })
        .then(async (r) => {
          const cut = Math.min(r.size, PREVIEW_BYTES);
          const text = await r.blob.slice(0, cut).text();
          if (cancelled) return;
          setResults([
            {
              blob: r.blob,
              size: r.size,
              used: r.used,
              skipped: r.skipped,
              warnings: r.warnings,
              removedHeaders: r.removedHeaders,
              preview: text,
              truncated: r.size > cut,
            },
          ]);
          setError("");
          setBusy(false);
        })
        .catch(() => {
          if (cancelled) return;
          setResults([]);
          setBusy(false);
          setError(
            "A file could not be read. It may have been moved or changed. Remove it and add it again."
          );
        });
    }, 200);
    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [items, sepId, custom, csvMode, keepBom, skipEmpty]);

  const finalName = mergedName(items, userName);
  const total = totalSize(items);
  const looksCsv = items.length > 1 && items.every((x) => isCsvName(x.name));

  const toItem = (file: File): MergeItem => {
    nextId.current += 1;
    return {
      id: nextId.current,
      name: file.name,
      size: file.size,
      file,
      modified: file.lastModified,
    };
  };

  const addFiles = (list: File[]) => {
    if (list.length === 0) return;
    let room = MAX_FILES - items.length;
    let bytes = totalSize(items);
    const next: MergeItem[] = [];
    let refused = 0;
    for (const f of list) {
      if (room <= 0) {
        refused += 1;
        continue;
      }
      if (bytes + f.size > MAX_TOTAL_BYTES) {
        refused += 1;
        continue;
      }
      next.push(toItem(f));
      room -= 1;
      bytes += f.size;
    }
    setItems([...items, ...next]);
    if (refused > 0) {
      flash(
        refused + " file(s) were not added because of the 300 file or 600 MB limit.",
        true
      );
    } else {
      flash("Added " + next.length + " file(s).");
    }
  };

  const onPick = (e: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = "";
    addFiles(picked);
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    addFiles(Array.from(e.dataTransfer.files));
  };

  const move = (id: number, dir: number) => {
    const index = items.findIndex((x) => x.id === id);
    const target = index + dir;
    if (index < 0) return;
    if (target < 0) return;
    if (target >= items.length) return;
    const next = [...items];
    const a = next[index];
    const b = next[target];
    if (!a) return;
    if (!b) return;
    next[index] = b;
    next[target] = a;
    setItems(next);
  };

  const removeItem = (id: number) => {
    setItems(items.filter((x) => x.id !== id));
  };

  const clearAll = () => {
    setItems([]);
    flash("All files removed.");
  };

  const loadExample = (kind: string) => {
    const made = exampleFiles(kind).map(toItem);
    setItems(made);
    if (kind === "csv") {
      setCsvMode(true);
      setSepId("auto");
      flash("Example loaded. sales-feb.csv has no final line break, the tool adds one for you.");
    } else {
      setCsvMode(false);
      setSepId("custom");
      setCustom("=== {name} ===");
      flash("Example loaded. Each log gets a title line.");
    }
  };

  const pasteAsFile = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text.trim() === "") {
        flash("The clipboard is empty.", true);
        return;
      }
      pasteCount.current += 1;
      addFiles([makeFile("pasted-" + pasteCount.current + ".txt", text)]);
    } catch (err) {
      flash("Your browser did not allow reading the clipboard.", true);
    }
  };

  const sortBy = (mode: string) => {
    setItems(sortItems(items, mode));
  };

  const download = () => {
    if (!result) return;
    saveBlob(finalName, result.blob);
    flash("Download started: " + finalName);
  };

  const copyMerged = async () => {
    if (!result) return;
    if (result.size > COPY_LIMIT_BYTES) {
      flash("The result is over 5 MB. Use Download instead.", true);
      return;
    }
    const text = await result.blob.text();
    const ok = await copyText(text);
    flash(ok ? "Merged text copied." : "Copy failed.", !ok);
  };

  const shareFile = async () => {
    if (!result) return;
    try {
      const file = new File([result.blob], finalName, { type: "text/plain" });
      await navigator.share({ files: [file], title: finalName });
    } catch (err) {
      void err;
    }
  };

  const downloadReport = () => {
    if (!result) return;
    const text = buildReport(items, result, finalName, currentOptions());
    saveBlob("merge-report-" + stamp() + ".txt", new Blob([text], { type: "text/plain" }));
  };

  const downloadList = () => {
    saveBlob(
      "file-list-" + stamp() + ".csv",
      new Blob([fileListCsv(items)], { type: "text/csv" })
    );
  };

  const copyList = async () => {
    const text = items.map((x, i) => i + 1 + ". " + x.name + " (" + formatBytes(x.size) + ")").join("\n");
    const ok = await copyText(text);
    flash(ok ? "File list copied." : "Copy failed.", !ok);
  };

  const copyNames = async () => {
    const ok = await copyText(items.map((x) => x.name).join("\n"));
    flash(ok ? "File names copied." : "Copy failed.", !ok);
  };

  const resetAll = () => {
    setItems([]);
    setSepId(DEFAULT_OPTIONS.separator);
    setCustom(DEFAULT_OPTIONS.custom);
    setCsvMode(DEFAULT_OPTIONS.csvMode);
    setKeepBom(DEFAULT_OPTIONS.keepBom);
    setSkipEmpty(DEFAULT_OPTIONS.skipEmpty);
    setUserName("");
    flash("Everything was reset.");
  };

  const hasItems = items.length > 0;
  const previewText = result ? result.preview.slice(0, PREVIEW_SHOW) : "";
  const previewCut = result ? result.truncated || result.preview.length > PREVIEW_SHOW : false;

  return (
    <div className="space-y-4">
      <section className="card space-y-3">
        <h2 className="text-lg font-semibold">1. Add your files</h2>
        <div
          onDragOver={(e: DragEvent<HTMLDivElement>) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className="rounded-lg border-2 border-dashed p-5 text-center"
          style={dragging ? activeStyle : borderStyle}
        >
          <p className="text-sm">
            Drop text, CSV or log files here, or press <strong>Add files</strong>. You can also load an example.
          </p>
          <p className="mt-1 text-xs opacity-70">
            Up to {MAX_FILES} files and 600 MB in total. Nothing is uploaded.
          </p>
        </div>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPT}
          className="hidden"
          onChange={onPick}
        />
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-primary inline-flex items-center gap-2" onClick={() => inputRef.current?.click()}>
            <Svg d={ICON_ADD} /> Add files
          </button>
          <button type="button" className={btn} style={borderStyle} onClick={pasteAsFile}>
            <Svg d={ICON_PASTE} /> Paste as file
          </button>
          <button type="button" className={btn} style={borderStyle} onClick={() => loadExample("csv")}>
            <Svg d={ICON_FILE} /> Example: 3 CSV files
          </button>
          <button type="button" className={btn} style={borderStyle} onClick={() => loadExample("log")}>
            <Svg d={ICON_FILE} /> Example: 3 log files
          </button>
          <button type="button" className={btn} style={borderStyle} disabled={!hasItems} onClick={clearAll}>
            <Svg d={ICON_TRASH} /> Clear all
          </button>
        </div>

        {hasItems ? (
          <div className="space-y-3">
            <p className="text-sm">
              <strong>{items.length}</strong> file(s), {formatBytes(total)} in total. Files are merged from top to bottom.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs opacity-70">Sort:</span>
              {SORT_MODES.map((m) => (
                <button key={m.id} type="button" className="chip" style={borderStyle} onClick={() => sortBy(m.id)}>
                  {m.label}
                </button>
              ))}
            </div>
            <ul className="max-h-80 overflow-y-auto">
              {items.map((item, index) => (
                <li key={item.id} className="flex items-center gap-2 border-b py-2 text-sm" style={borderStyle}>
                  <span className="w-8 shrink-0 text-right opacity-60">{index + 1}</span>
                  <span className="min-w-0 flex-1 truncate" title={item.name}>
                    {item.name}
                  </span>
                  <span className="shrink-0 opacity-70">{formatBytes(item.size)}</span>
                  <button
                    type="button"
                    className="btn-ghost inline-flex items-center"
                    aria-label={"Move " + item.name + " up"}
                    disabled={index === 0}
                    onClick={() => move(item.id, -1)}
                  >
                    <Svg d={ICON_UP} />
                  </button>
                  <button
                    type="button"
                    className="btn-ghost inline-flex items-center"
                    aria-label={"Move " + item.name + " down"}
                    disabled={index === items.length - 1}
                    onClick={() => move(item.id, 1)}
                  >
                    <Svg d={ICON_DOWN} />
                  </button>
                  <button
                    type="button"
                    className="btn-ghost inline-flex items-center"
                    aria-label={"Remove " + item.name}
                    onClick={() => removeItem(item.id)}
                  >
                    <Svg d={ICON_X} />
                  </button>
                </li>
              ))}
            </ul>
            {looksCsv && !csvMode ? (
              <div className="flex flex-wrap items-center gap-2 rounded-lg border p-3 text-sm" style={borderStyle}>
                <span>These look like CSV files. Keep only one header row?</span>
                <button type="button" className="chip" style={activeStyle} onClick={() => setCsvMode(true)}>
                  Turn on CSV mode
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
      </section>

      <section className="card space-y-4">
        <h2 className="text-lg font-semibold">2. Options</h2>
        <Check
          checked={csvMode}
          onChange={setCsvMode}
          label="CSV mode: keep the header row of the first file only"
          hint="Removes the first line of every other file. Use it when all files have the same columns. The separator is fixed to New line if needed."
        />
        <div>
          <div className="mb-2 text-sm font-medium">Between files</div>
          <div className="flex flex-wrap gap-2">
            {SEPARATORS.map((s) => (
              <button
                key={s.id}
                type="button"
                className="chip"
                aria-pressed={sepId === s.id}
                disabled={csvMode}
                style={sepId === s.id && !csvMode ? activeStyle : borderStyle}
                onClick={() => setSepId(s.id)}
              >
                {s.label}
              </button>
            ))}
          </div>
          {sepId === "custom" && !csvMode ? (
            <div className="mt-3 space-y-2">
              <input
                className="input w-full"
                value={custom}
                maxLength={200}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setCustom(e.target.value)}
                aria-label="Custom line before each file"
              />
              <div className="flex flex-wrap items-center gap-2">
                {CUSTOM_PRESETS.map((p) => (
                  <button key={p} type="button" className="chip" style={borderStyle} onClick={() => setCustom(p)}>
                    {p}
                  </button>
                ))}
              </div>
              <p className="text-xs opacity-70">
                This line is written before each file. Use {"{name}"} for the file name and {"{n}"} for the number.
              </p>
            </div>
          ) : null}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Check
            checked={keepBom}
            onChange={setKeepBom}
            label="Keep the UTF-8 BOM of the first file"
            hint="Excel needs it for some CSV files. BOMs inside other files are always removed."
          />
          <Check
            checked={skipEmpty}
            onChange={setSkipEmpty}
            label="Skip empty files"
            hint="Empty files are listed under Skipped."
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="merge-out-name">
            Output file name
          </label>
          <input
            id="merge-out-name"
            className="input w-full"
            value={userName}
            maxLength={120}
            placeholder={finalName}
            onChange={(e: ChangeEvent<HTMLInputElement>) => setUserName(e.target.value)}
          />
        </div>
      </section>

      <section className="card space-y-4">
        <h2 className="text-lg font-semibold">3. Result</h2>
        <div role="status" aria-live="polite" className={"min-h-6 text-sm " + (note.bad ? "text-red-600" : "text-green-600")}>
          {note.text}
        </div>

        {!hasItems ? (
          <ul className="list-disc space-y-1 pl-5 text-sm opacity-80">
            <li>Add two or more files, or press an example button.</li>
            <li>Set the order with the arrows or the sort chips.</li>
            <li>For CSV files, turn on CSV mode to keep one header row.</li>
            <li>Download the merged file. It is built in your browser.</li>
          </ul>
        ) : null}

        {hasItems && error !== "" ? (
          <p className="text-sm text-red-600">{error}</p>
        ) : null}

        {hasItems && error === "" && !result ? <p className="text-sm opacity-70">Merging...</p> : null}

        {hasItems && result ? (
          <div className="space-y-4" style={{ opacity: busy ? 0.6 : 1 }}>
            <div className="grid gap-3 sm:grid-cols-3">
              <Stat label="Files merged" value={result.used + " of " + items.length} />
              <Stat label="Output size" value={formatBytes(result.size)} />
              <Stat
                label={csvMode ? "Header rows removed" : "Skipped files"}
                value={String(csvMode ? result.removedHeaders : result.skipped.length)}
              />
            </div>

            {result.warnings.length > 0 ? (
              <ul className="list-disc space-y-1 pl-5 text-sm text-amber-600">
                {result.warnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            ) : null}
            {result.skipped.length > 0 ? (
              <div className="text-sm">
                <div className="font-medium">Skipped</div>
                <ul className="list-disc pl-5 opacity-80">
                  {result.skipped.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn-primary inline-flex items-center gap-2" disabled={busy} onClick={download}>
                <Svg d={ICON_DOWNLOAD} /> Download {finalName}
              </button>
              <button type="button" className={btn} style={borderStyle} disabled={busy} onClick={copyMerged}>
                <Svg d={ICON_COPY} /> Copy merged text
              </button>
              {canShare && result.size <= SHARE_LIMIT_BYTES ? (
                <button type="button" className={btn} style={borderStyle} disabled={busy} onClick={shareFile}>
                  <Svg d={ICON_SHARE} /> Share file
                </button>
              ) : null}
              <button type="button" className={btn} style={borderStyle} disabled={busy} onClick={downloadReport}>
                <Svg d={ICON_DOWNLOAD} /> Report .txt
              </button>
              <button type="button" className={btn} style={borderStyle} onClick={downloadList}>
                <Svg d={ICON_LIST} /> File list .csv
              </button>
              <button type="button" className={btn} style={borderStyle} onClick={copyList}>
                <Svg d={ICON_COPY} /> Copy file list
              </button>
              <button type="button" className={btn} style={borderStyle} onClick={copyNames}>
                <Svg d={ICON_COPY} /> Copy file names
              </button>
              <button type="button" className={btn} style={borderStyle} onClick={resetAll}>
                <Svg d={ICON_RESET} /> Reset all
              </button>
            </div>

            <div>
              <div className="mb-1 text-sm font-medium">Preview</div>
              <pre
                className="input max-h-72 w-full overflow-auto text-xs"
                style={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}
              >
                {previewText === "" ? "(The merged file is empty.)" : previewText}
              </pre>
              {previewCut ? (
                <p className="mt-1 text-xs opacity-70">
                  Only the start is shown. The download contains the full merged file.
                </p>
              ) : null}
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
