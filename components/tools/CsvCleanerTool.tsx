"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, ReactNode } from "react";
import {
  CsvError,
  MAX_COLUMNS,
  MAX_COPY_BYTES,
  MAX_FILE_BYTES,
  MAX_PASTE_CHARS,
  PREVIEW_ROWS,
  buildOutput,
  cleanRows,
  decodeBytes,
  defaultOptions,
  delimiterName,
  detectDelimiter,
  emptyResult,
  errorCode,
  formatBytes,
  parseCsv,
  readFileBuffer,
  sampleCsv,
} from "../../lib/csv-clean-engine";
import type { OptionPatch, Options } from "../../lib/csv-clean-engine";

const SETTINGS_KEY = "tgp-csv-clean-settings";
const MAX_SHOWN_COLS = 30;

const DELIMS = [
  { label: "Comma", value: "," },
  { label: "Semicolon", value: ";" },
  { label: "Tab", value: "\t" },
  { label: "Pipe", value: "\u007c" },
] as const;

const CASE_MODES = [
  { label: "Keep as is", value: "keep" },
  { label: "lowercase", value: "lower" },
  { label: "UPPERCASE", value: "upper" },
  { label: "Title Case", value: "title" },
] as const;

const MESSAGES = {
  read: "Your phone would not let this page read that file. Refresh the page, then pick the file again. If it still fails, copy the file to your Downloads folder first.",
  binary: "This looks like a binary file, not plain text. Save it as CSV and try again.",
  empty: "No rows were found in this data. Check that the file is not empty.",
  toomanyrows: "This data has more than 500,000 rows, which is above the limit. Split it into smaller files and add them one at a time.",
  toomanycols: "This data has more than 200 columns, which is above the limit. Check that the right delimiter is selected.",
  nocolumns: "Every column was removed, so there is nothing to save. Untick a column to keep it.",
  unknown: "Something went wrong while handling this data. Refresh the page and try again.",
} as { [key: string]: string };

const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const amberStyle = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const redStyle = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };

const btnBase = "inline-flex min-h-11 items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
const btn = "btn-secondary " + btnBase;
const primary = "btn-primary " + btnBase;
const ghost = "btn-ghost " + btnBase;

const ICON_UPLOAD = "M12 16V4m0 0l-4 4m4-4l4 4M4 20h16";
const ICON_DOWNLOAD = "M12 4v12m0 0l-4-4m4 4l4-4M4 20h16";
const ICON_COPY = "M9 9h10v10H9z M5 15V5h10";
const ICON_TRASH = "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3";
const ICON_REFRESH = "M20 11a8 8 0 10-2 6M20 4v7h-7";
const ICON_SHARE = "M12 3v12M8 7l4-4 4 4M5 13v7h14v-7";
const ICON_CLIP = "M9 4h6v3H9z M7 5H5v15h14V5h-2";
const ICON_SPARK = "M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z";
const ICON_X = "M6 6l12 12M18 6L6 18";

const emptyInfo = {
  loaded: false,
  rows: 0,
  cols: 0,
  delim: ",",
  firstRow: [] as string[],
  fallback: false,
  unclosed: false,
  bytes: 0,
};

function Svg(props: { d: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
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

function Chip(props: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      className="chip min-h-11"
      aria-pressed={props.on}
      style={props.on ? activeStyle : borderStyle}
      onClick={props.onClick}
    >
      {props.children}
    </button>
  );
}

function Stat(props: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-2" style={borderStyle}>
      <div className="text-xs opacity-70">{props.label}</div>
      <div className="text-base font-semibold">{props.value}</div>
    </div>
  );
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall back below */
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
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

function saveBlob(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}

function readBool(s: { [key: string]: unknown }, key: string, fallback: boolean): boolean {
  const v = s[key];
  return typeof v === "boolean" ? v : fallback;
}

function isSpreadsheetName(name: string): boolean {
  const lower = name.toLowerCase();
  return [".xlsx", ".xls", ".ods", ".numbers"].some((ext) => lower.endsWith(ext));
}

function toggleIn(list: number[], v: number): number[] {
  return list.indexOf(v) >= 0 ? list.filter((x) => x !== v) : list.concat([v]);
}

export default function CsvCleanerTool() {
  const [opts, setOpts] = useState(defaultOptions());
  const [inDelim, setInDelim] = useState("auto");
  const [fileKey, setFileKey] = useState(0);
  const [fileName, setFileName] = useState("");
  const [info, setInfo] = useState(emptyInfo);
  const [busy, setBusy] = useState("");
  const [result, setResult] = useState(emptyResult());
  const [hasResult, setHasResult] = useState(false);
  const [outBytes, setOutBytes] = useState(0);
  const [stale, setStale] = useState(false);
  const [problem, setProblem] = useState({ text: "", severe: false });
  const [notices, setNotices] = useState([] as string[]);
  const [message, setMessage] = useState({ text: "", bad: false });
  const [pasteText, setPasteText] = useState("");
  const [dragging, setDragging] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const rowsRef = useRef([] as string[][]);
  const textRef = useRef("");
  const widthRef = useRef(0);
  const blobRef = useRef(null as unknown as Blob);
  const outExtRef = useRef(".csv");
  const runRef = useRef(0);
  const cancelRef = useRef(false);
  const flashTimer = useRef(0);
  const optionsRef = useRef(null as unknown as HTMLDivElement);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const s = JSON.parse(raw) as { [key: string]: unknown };
        const cm = s.caseMode;
        const od = s.outDelim;
        setOpts((prev) => ({
          ...prev,
          hasHeader: readBool(s, "hasHeader", prev.hasHeader),
          trim: readBool(s, "trim", prev.trim),
          collapseSpaces: readBool(s, "collapseSpaces", prev.collapseSpaces),
          removeEmptyRows: readBool(s, "removeEmptyRows", prev.removeEmptyRows),
          removeEmptyCols: readBool(s, "removeEmptyCols", prev.removeEmptyCols),
          dedupe: readBool(s, "dedupe", prev.dedupe),
          dedupeIgnoreCase: readBool(s, "dedupeIgnoreCase", prev.dedupeIgnoreCase),
          quoteAll: readBool(s, "quoteAll", prev.quoteAll),
          crlf: readBool(s, "crlf", prev.crlf),
          bom: readBool(s, "bom", prev.bom),
          caseMode:
            typeof cm === "string" && ["keep", "lower", "upper", "title"].includes(cm)
              ? cm
              : prev.caseMode,
          outDelim:
            typeof od === "string" && [",", ";", "\t", "\u007c"].includes(od) ? od : prev.outDelim,
        }));
      }
    } catch {
      /* ignore broken saved settings */
    }
    setCanShare(typeof navigator.share === "function");
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    try {
      window.localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({
          hasHeader: opts.hasHeader,
          trim: opts.trim,
          collapseSpaces: opts.collapseSpaces,
          caseMode: opts.caseMode,
          removeEmptyRows: opts.removeEmptyRows,
          removeEmptyCols: opts.removeEmptyCols,
          dedupe: opts.dedupe,
          dedupeIgnoreCase: opts.dedupeIgnoreCase,
          outDelim: opts.outDelim,
          quoteAll: opts.quoteAll,
          crlf: opts.crlf,
          bom: opts.bom,
        })
      );
    } catch {
      /* storage may be blocked */
    }
    return undefined;
  }, [
    loaded,
    opts.hasHeader,
    opts.trim,
    opts.collapseSpaces,
    opts.caseMode,
    opts.removeEmptyRows,
    opts.removeEmptyCols,
    opts.dedupe,
    opts.dedupeIgnoreCase,
    opts.outDelim,
    opts.quoteAll,
    opts.crlf,
    opts.bom,
  ]);

  useEffect(() => {
    return () => {
      cancelRef.current = true;
      runRef.current += 1;
      window.clearTimeout(flashTimer.current);
    };
  }, []);

  function flash(text: string, bad?: boolean) {
    window.clearTimeout(flashTimer.current);
    setMessage({ text: text, bad: bad === true });
    flashTimer.current = window.setTimeout(() => setMessage({ text: "", bad: false }), 4000);
  }

  function beginRun(): number {
    cancelRef.current = false;
    runRef.current += 1;
    return runRef.current;
  }

  function cancelled(id: number) {
    return () => (cancelRef.current ? true : runRef.current !== id);
  }

  function reportError(e: unknown) {
    const code = errorCode(e);
    if (code === "cancelled") return;
    const text = MESSAGES[code] ?? MESSAGES.unknown ?? "";
    setProblem({ text: text, severe: code === "read" ? true : code === "unknown" });
  }

  function scrollToOptions() {
    window.setTimeout(() => {
      const el = optionsRef.current;
      if (el && typeof el.scrollIntoView === "function") {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 150);
  }

  function updateOpts(patch: OptionPatch) {
    setOpts((prev) => ({ ...prev, ...patch }));
    if (info.loaded) setStale(true);
  }

  async function runClean(id: number, o: Options) {
    setBusy("Cleaning...");
    const res = await cleanRows(rowsRef.current, widthRef.current, o, cancelled(id));
    if (runRef.current !== id) return;
    const blob = buildOutput(res.header, res.body, o);
    blobRef.current = blob;
    outExtRef.current = o.outDelim === "\t" ? ".tsv" : ".csv";
    setResult(res);
    setOutBytes(blob.size);
    setHasResult(true);
    setStale(false);
  }

  async function cleanNow() {
    if (rowsRef.current.length === 0) return;
    const id = beginRun();
    setProblem({ text: "", severe: false });
    try {
      await runClean(id, opts);
    } catch (e) {
      reportError(e);
    } finally {
      if (runRef.current === id) setBusy("");
    }
  }

  async function ingest(
    text: string,
    name: string,
    bytes: number,
    fallbackEnc: boolean,
    delimChoice: string
  ) {
    const id = beginRun();
    setBusy("Reading your data...");
    setProblem({ text: "", severe: false });
    setNotices([]);
    try {
      if (text.slice(0, 4000).indexOf("\u0000") >= 0) {
        throw new CsvError("binary", "binary");
      }
      const delimiter = delimChoice === "auto" ? detectDelimiter(text) : delimChoice;
      const parsed = await parseCsv(text, delimiter, cancelled(id));
      if (parsed.rows.length === 0) throw new CsvError("empty", "empty");
      if (parsed.maxCols > MAX_COLUMNS) throw new CsvError("toomanycols", "cols");
      textRef.current = text;
      rowsRef.current = parsed.rows;
      widthRef.current = parsed.maxCols;
      const list = [] as string[];
      if (fallbackEnc) {
        list.push(
          "This file was not UTF-8, so it was read as Windows-1252. If accents look wrong, save the file as UTF-8 CSV and add it again."
        );
      }
      if (parsed.unclosed) {
        list.push(
          "A quoted cell was never closed, so the end of the data may be merged into one cell. Check the last rows in the preview."
        );
      }
      setNotices(list);
      setInfo({
        loaded: true,
        rows: parsed.rows.length,
        cols: parsed.maxCols,
        delim: delimiter,
        firstRow: parsed.rows[0] ?? [],
        fallback: fallbackEnc,
        unclosed: parsed.unclosed,
        bytes: bytes,
      });
      setFileName(name);
      const base = {
        ...opts,
        dedupeCols: [] as number[],
        deleteCols: [] as number[],
        filterCol: -1,
        sortCol: -1,
        filterText: "",
      };
      setOpts(base);
      await runClean(id, base);
      scrollToOptions();
    } catch (e) {
      reportError(e);
    } finally {
      if (runRef.current === id) setBusy("");
    }
  }

  async function loadFile(file: File) {
    setProblem({ text: "", severe: false });
    if (isSpreadsheetName(file.name)) {
      setProblem({
        text: "This is a spreadsheet workbook, not a CSV. In Excel or Google Sheets choose File, Save as, CSV, then add that file here.",
        severe: false,
      });
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setProblem({
        text: file.name + " is " + formatBytes(file.size) + ", above the 25 MB per-file limit. Split it into smaller files and add them one at a time.",
        severe: false,
      });
      return;
    }
    setBusy("Reading file...");
    try {
      const buf = await readFileBuffer(file);
      const dec = decodeBytes(buf);
      await ingest(dec.text, file.name, file.size, dec.fallback, inDelim);
    } catch (e) {
      reportError(e);
      setBusy("");
    }
  }

  function onPick(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files ? e.target.files.item(0) : null;
    setFileKey((k) => k + 1);
    if (f) void loadFile(f);
  }

  function usePasted(text: string) {
    if (text.trim() === "") {
      flash("Paste some CSV text first.", true);
      return;
    }
    if (text.length > MAX_PASTE_CHARS) {
      setProblem({
        text: "That text is over 5,000,000 characters. Save it as a file and use Choose file instead.",
        severe: false,
      });
      return;
    }
    void ingest(text, "pasted-data.csv", text.length, false, inDelim);
  }

  async function pasteFromClipboard() {
    try {
      const t = await navigator.clipboard.readText();
      setPasteText(t.length > 20000 ? t.slice(0, 20000) : t);
      usePasted(t);
    } catch {
      flash("Your browser blocked clipboard access. Long-press in the box below and choose Paste.", true);
    }
  }

  function loadExample() {
    setPasteText("");
    void ingest(sampleCsv(), "example-contacts.csv", sampleCsv().length, false, inDelim);
  }

  function changeDelim(v: string) {
    setInDelim(v);
    if (textRef.current !== "") {
      void ingest(textRef.current, fileName, info.bytes, info.fallback, v);
    }
  }

  function cancelRun() {
    cancelRef.current = true;
    runRef.current += 1;
    setBusy("");
    flash("Stopped.");
  }

  function clearAll() {
    cancelRef.current = true;
    runRef.current += 1;
    rowsRef.current = [];
    textRef.current = "";
    widthRef.current = 0;
    blobRef.current = null as unknown as Blob;
    setInfo(emptyInfo);
    setResult(emptyResult());
    setHasResult(false);
    setOutBytes(0);
    setStale(false);
    setFileName("");
    setPasteText("");
    setProblem({ text: "", severe: false });
    setNotices([]);
    setBusy("");
    setFileKey((k) => k + 1);
    setOpts((prev) => ({
      ...prev,
      dedupeCols: [],
      deleteCols: [],
      filterCol: -1,
      sortCol: -1,
      filterText: "",
    }));
  }

  function resetOptions() {
    setOpts(defaultOptions());
    if (info.loaded) setStale(true);
    flash("Options reset. Press Clean data to apply them.");
  }

  function outputName(): string {
    const base = fileName.replace(/\.[^.]+$/, "");
    return (base === "" ? "cleaned-data" : base) + "-cleaned" + outExtRef.current;
  }

  function download() {
    if (!hasResult) return;
    saveBlob(outputName(), blobRef.current);
    flash("Saved " + outputName());
  }

  async function copyResult() {
    if (!hasResult) return;
    if (outBytes > MAX_COPY_BYTES) {
      flash("The result is too large to copy. Use Download instead.", true);
      return;
    }
    const t = await blobRef.current.text();
    const ok = await copyText(t);
    flash(ok ? "Copied the cleaned data." : "Copy was blocked. Use Download instead.", !ok);
  }

  async function shareResult() {
    if (!hasResult) return;
    const name = outputName();
    const file = new File([blobRef.current], name, { type: "text/csv" });
    try {
      if (typeof navigator.canShare === "function" && !navigator.canShare({ files: [file] })) {
        flash("This browser cannot share files. Use Download instead.", true);
        return;
      }
      await navigator.share({ files: [file], title: name });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      flash("Sharing did not work. Use Download instead.", true);
    }
  }

  const colIdx = [] as number[];
  for (let i = 0; i < info.cols; i++) colIdx.push(i);

  function labelFor(i: number): string {
    const raw = opts.hasHeader ? (info.firstRow[i] ?? "").trim() : "";
    const base = raw === "" ? "Column " + (i + 1) : raw;
    return base.length > 24 ? base.slice(0, 24) + "..." : base;
  }

  const working = busy !== "";
  const cleanReason = working ? "Working..." : info.loaded ? "" : "Add a file or paste data first.";
  const shownHeader = result.header.slice(0, MAX_SHOWN_COLS);
  const previewRows = result.body.slice(0, PREVIEW_ROWS);
  const st = result.stats;

  return (
    <div className="space-y-4">
      <section className="card space-y-3 p-4" aria-label="Add your data">
        <h2 className="text-base font-semibold">1. Add your data</h2>
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const f = e.dataTransfer.files.item(0);
            if (f) void loadFile(f);
          }}
          className="rounded-xl border-2 border-dashed p-4 text-center"
          style={dragging ? activeStyle : borderStyle}
        >
          <p className="text-sm">Drop a CSV, TSV or TXT file here, or use a button below.</p>
          <p className="mt-1 text-xs opacity-70">
            Up to 25 MB, 500,000 rows and 200 columns. Nothing is uploaded.
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <label className={primary + " cursor-pointer"}>
              <Svg d={ICON_UPLOAD} />
              Choose file
              <input
                key={fileKey}
                type="file"
                accept=".csv,.tsv,.txt,text/*,application/vnd.ms-excel"
                className="sr-only"
                onChange={onPick}
              />
            </label>
            <button type="button" className={btn} onClick={() => void pasteFromClipboard()}>
              <Svg d={ICON_CLIP} />
              Paste from clipboard
            </button>
            <button type="button" className={btn} onClick={loadExample}>
              <Svg d={ICON_SPARK} />
              Load example
            </button>
          </div>
        </div>
        <textarea
          className="input min-h-28 w-full font-mono text-xs"
          value={pasteText}
          onChange={(e) => setPasteText(e.target.value)}
          placeholder="Or paste CSV text here"
          aria-label="Paste CSV text"
        />
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btn} onClick={() => usePasted(pasteText)}>
            Clean pasted text
          </button>
          <button
            type="button"
            className={ghost}
            onClick={() => setPasteText("")}
            disabled={pasteText === ""}
          >
            <Svg d={ICON_X} />
            Clear box
          </button>
        </div>
        {working ? (
          <p role="status" aria-live="polite" className="text-sm font-medium">
            {busy}
          </p>
        ) : null}
        {problem.text !== "" ? (
          <div
            role="alert"
            className="rounded-lg border p-3 text-sm"
            style={problem.severe ? redStyle : amberStyle}
          >
            <p>{problem.text}</p>
            {problem.severe ? (
              <button
                type="button"
                className={btn + " mt-2"}
                onClick={() => window.location.reload()}
              >
                <Svg d={ICON_REFRESH} />
                Refresh page
              </button>
            ) : null}
          </div>
        ) : null}
        {notices.map((n, i) => (
          <div
            key={i}
            role="alert"
            className="rounded-lg border p-3 text-sm"
            style={amberStyle}
          >
            {n}
          </div>
        ))}
      </section>

      {info.loaded ? (
        <section className="card space-y-3 p-4" aria-label="What was found">
          <h2 className="text-base font-semibold">2. What we found</h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat label="File" value={fileName === "" ? "Pasted data" : fileName} />
            <Stat label="Rows" value={info.rows.toLocaleString()} />
            <Stat label="Columns" value={String(info.cols)} />
            <Stat label="Delimiter" value={delimiterName(info.delim)} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Chip on={opts.hasHeader} onClick={() => updateOpts({ hasHeader: !opts.hasHeader })}>
              First row is a header
            </Chip>
          </div>
          <div>
            <p className="mb-1 text-sm font-medium">Delimiter used to read the data</p>
            <div className="flex flex-wrap gap-2">
              <Chip on={inDelim === "auto"} onClick={() => changeDelim("auto")}>
                Auto
              </Chip>
              {DELIMS.map((d) => (
                <Chip key={d.label} on={inDelim === d.value} onClick={() => changeDelim(d.value)}>
                  {d.label}
                </Chip>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {info.loaded ? (
        <div ref={optionsRef} className="space-y-4">
          <section className="card space-y-4 p-4" aria-label="Clean-up options">
            <h2 className="text-base font-semibold">3. Choose the clean-up</h2>

            <div>
              <p className="mb-1 text-sm font-medium">Spaces and letters</p>
              <div className="flex flex-wrap gap-2">
                <Chip on={opts.trim} onClick={() => updateOpts({ trim: !opts.trim })}>
                  Trim spaces
                </Chip>
                <Chip
                  on={opts.collapseSpaces}
                  onClick={() => updateOpts({ collapseSpaces: !opts.collapseSpaces })}
                >
                  Collapse double spaces
                </Chip>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {CASE_MODES.map((m) => (
                  <Chip
                    key={m.value}
                    on={opts.caseMode === m.value}
                    onClick={() => updateOpts({ caseMode: m.value })}
                  >
                    {m.label}
                  </Chip>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-1 text-sm font-medium">Rows and columns</p>
              <div className="flex flex-wrap gap-2">
                <Chip
                  on={opts.removeEmptyRows}
                  onClick={() => updateOpts({ removeEmptyRows: !opts.removeEmptyRows })}
                >
                  Remove empty rows
                </Chip>
                <Chip
                  on={opts.removeEmptyCols}
                  onClick={() => updateOpts({ removeEmptyCols: !opts.removeEmptyCols })}
                >
                  Remove empty columns
                </Chip>
                <Chip on={opts.dedupe} onClick={() => updateOpts({ dedupe: !opts.dedupe })}>
                  Remove duplicate rows
                </Chip>
              </div>
              {opts.dedupe ? (
                <div className="mt-2 space-y-2">
                  <Chip
                    on={opts.dedupeIgnoreCase}
                    onClick={() => updateOpts({ dedupeIgnoreCase: !opts.dedupeIgnoreCase })}
                  >
                    Ignore upper and lower case
                  </Chip>
                  <p className="text-xs opacity-80">
                    Compare only these columns. If none are selected, whole rows are compared.
                  </p>
                  <div className="flex max-h-48 flex-wrap gap-2 overflow-y-auto">
                    {colIdx.map((i) => (
                      <Chip
                        key={i}
                        on={opts.dedupeCols.indexOf(i) >= 0}
                        onClick={() => updateOpts({ dedupeCols: toggleIn(opts.dedupeCols, i) })}
                      >
                        {labelFor(i)}
                      </Chip>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>

            <div>
              <p className="mb-1 text-sm font-medium">Delete columns (tap to remove)</p>
              <div className="flex max-h-48 flex-wrap gap-2 overflow-y-auto">
                {colIdx.map((i) => (
                  <Chip
                    key={i}
                    on={opts.deleteCols.indexOf(i) >= 0}
                    onClick={() => updateOpts({ deleteCols: toggleIn(opts.deleteCols, i) })}
                  >
                    {labelFor(i)}
                  </Chip>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">Filter rows by text</p>
              <div className="grid gap-2 sm:grid-cols-2">
                <select
                  className="input min-h-11"
                  aria-label="Column to filter"
                  value={opts.filterCol}
                  onChange={(e) => updateOpts({ filterCol: Number(e.target.value) })}
                >
                  <option value={-1}>Any column</option>
                  {colIdx.map((i) => (
                    <option key={i} value={i}>
                      {labelFor(i)}
                    </option>
                  ))}
                </select>
                <input
                  className="input min-h-11"
                  aria-label="Text to look for"
                  placeholder="Text to look for"
                  value={opts.filterText}
                  onChange={(e) => updateOpts({ filterText: e.target.value })}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Chip on={opts.filterKeep} onClick={() => updateOpts({ filterKeep: true })}>
                  Keep rows that contain it
                </Chip>
                <Chip on={!opts.filterKeep} onClick={() => updateOpts({ filterKeep: false })}>
                  Remove rows that contain it
                </Chip>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">Sort</p>
              <div className="flex flex-wrap gap-2">
                <select
                  className="input min-h-11"
                  aria-label="Column to sort by"
                  value={opts.sortCol}
                  onChange={(e) => updateOpts({ sortCol: Number(e.target.value) })}
                >
                  <option value={-1}>Do not sort</option>
                  {colIdx.map((i) => (
                    <option key={i} value={i}>
                      {labelFor(i)}
                    </option>
                  ))}
                </select>
                <Chip on={opts.sortDesc} onClick={() => updateOpts({ sortDesc: !opts.sortDesc })}>
                  Z to A / high to low
                </Chip>
              </div>
            </div>
          </section>

          <section className="card space-y-3 p-4" aria-label="Output settings">
            <h2 className="text-base font-semibold">4. How to save it</h2>
            <div className="flex flex-wrap gap-2">
              {DELIMS.map((d) => (
                <Chip
                  key={d.label}
                  on={opts.outDelim === d.value}
                  onClick={() => updateOpts({ outDelim: d.value })}
                >
                  {d.label}
                </Chip>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <Chip on={opts.quoteAll} onClick={() => updateOpts({ quoteAll: !opts.quoteAll })}>
                Quote every cell
              </Chip>
              <Chip on={opts.crlf} onClick={() => updateOpts({ crlf: !opts.crlf })}>
                Windows line endings
              </Chip>
              <Chip on={opts.bom} onClick={() => updateOpts({ bom: !opts.bom })}>
                Add BOM for Excel
              </Chip>
            </div>
          </section>
        </div>
      ) : null}

      {hasResult ? (
        <section className="card space-y-3 p-4" aria-label="Result">
          <h2 className="text-base font-semibold">5. Result</h2>
          {stale ? (
            <div role="status" className="rounded-lg border p-3 text-sm" style={amberStyle}>
              Options changed. Press Clean data to refresh this result.
            </div>
          ) : null}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat label="Rows in" value={st.rowsIn.toLocaleString()} />
            <Stat label="Rows out" value={st.rowsOut.toLocaleString()} />
            <Stat label="Duplicates removed" value={st.dupesRemoved.toLocaleString()} />
            <Stat label="Empty rows removed" value={st.emptyRemoved.toLocaleString()} />
            <Stat label="Filtered out" value={st.filteredOut.toLocaleString()} />
            <Stat label="Columns" value={st.colsIn + " to " + st.colsOut} />
            <Stat label="Cells tidied" value={st.cellsChanged.toLocaleString()} />
            <Stat label="File size" value={formatBytes(outBytes)} />
          </div>
          {st.rowsOut === 0 ? (
            <p className="text-sm opacity-80">
              No rows are left after these options. Loosen the filter or switch off a clean-up step.
            </p>
          ) : (
            <div>
              <p className="mb-1 text-xs opacity-70">
                Preview of the first {Math.min(PREVIEW_ROWS, st.rowsOut)} rows
                {result.header.length > MAX_SHOWN_COLS ? " and first 30 columns" : ""}. The download
                has everything.
              </p>
              <div className="overflow-x-auto rounded-lg border" style={borderStyle}>
                <table className="min-w-full text-left text-xs">
                  <thead>
                    <tr>
                      {shownHeader.map((h, i) => (
                        <th
                          key={i}
                          className="whitespace-nowrap px-2 py-1 font-semibold"
                          style={{ borderBottom: "1px solid rgba(128,128,128,0.35)" }}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {previewRows.map((r, ri) => (
                      <tr key={ri}>
                        {r.slice(0, MAX_SHOWN_COLS).map((cell, ci) => (
                          <td
                            key={ci}
                            className="px-2 py-1"
                            style={{
                              maxWidth: 220,
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      ) : null}

      <section className="card space-y-2 p-4" aria-label="Limits">
        <h2 className="text-base font-semibold">What this tool can do, and its limits</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>Files up to 25 MB, 500,000 rows and 200 columns, or 5,000,000 pasted characters. These are caps, not tested capacity, and phones with little free memory may struggle near them.</li>
          <li>Reads CSV, TSV and plain text with UTF-8, UTF-16 or Windows-1252 text. Excel workbooks (.xlsx) must be saved as CSV first.</li>
          <li>Every cell is treated as text. Numbers, dates and leading zeros are never changed unless you choose a clean-up that edits text.</li>
          <li>Sorting a very large file is one step that can freeze the page for a few seconds. Use Cancel if you change your mind.</li>
          <li>Saved files are always UTF-8. Your data is never stored. Only your option choices are remembered on this device.</li>
        </ul>
      </section>

      <div
        className="sticky bottom-0 z-10 space-y-2 rounded-xl border p-2"
        style={{
          background: "rgba(128,128,128,0.2)",
          backdropFilter: "blur(10px)",
          borderColor: "rgba(128,128,128,0.35)",
        }}
      >
        {message.text !== "" ? (
          <p
            role="status"
            aria-live="polite"
            className="px-1 text-sm"
            style={{ color: message.bad ? "#ef4444" : "#16a34a" }}
          >
            {message.text}
          </p>
        ) : null}
        {cleanReason !== "" && !working ? (
          <p className="px-1 text-xs opacity-80">{cleanReason}</p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={primary}
            onClick={() => void cleanNow()}
            disabled={!info.loaded || working}
          >
            <Svg d={ICON_SPARK} />
            Clean data
          </button>
          {working ? (
            <button type="button" className={btn} onClick={cancelRun}>
              <Svg d={ICON_X} />
              Cancel
            </button>
          ) : null}
          <button type="button" className={btn} onClick={download} disabled={!hasResult || working}>
            <Svg d={ICON_DOWNLOAD} />
            Download
          </button>
          <button
            type="button"
            className={btn}
            onClick={() => void copyResult()}
            disabled={!hasResult || working}
          >
            <Svg d={ICON_COPY} />
            Copy
          </button>
          {canShare ? (
            <button
              type="button"
              className={btn}
              onClick={() => void shareResult()}
              disabled={!hasResult || working}
            >
              <Svg d={ICON_SHARE} />
              Share
            </button>
          ) : null}
          <button type="button" className={ghost} onClick={resetOptions}>
            <Svg d={ICON_REFRESH} />
            Reset options
          </button>
          <button type="button" className={ghost} onClick={clearAll}>
            <Svg d={ICON_TRASH} />
            Clear all
          </button>
        </div>
      </div>
    </div>
  );
}
