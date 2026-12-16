"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import {
  DELIMS,
  EXAMPLE_CSV,
  EXAMPLE_SHEETS,
  LAYOUTS,
  MAX_CELLS,
  MAX_COLS,
  MAX_COPY_CHARS,
  MAX_FILES,
  MAX_FILE_BYTES,
  MAX_PASTE_CHARS,
  MAX_ROWS,
  MAX_XLSX_FILES,
  OUT_DELIMS,
  XLSX_MIME,
  buildWorkbook,
  buildZip,
  countKinds,
  csvBytes,
  decodeText,
  delimChar,
  detectDelimiter,
  fileBase,
  parseDelimited,
  readXlsx,
  safeFileName,
  toCsv,
  trimTrailingEmpty,
  uniqueName,
} from "../../lib/csv-excel-engine";
import type { BuildOptions, SheetData, ZipEntry } from "../../lib/csv-excel-engine";
import { T } from "../../lib/csv-excel-text";

const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 shrink-0 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const RED = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };
const SETTINGS_KEY = "tgp-csv-excel-settings";
const DATA_KEY = "tgp-csv-excel-data";
const MAX_PREVIEW_ROWS = 20;
const MAX_PREVIEW_COLS = 12;

interface Settings {
  delim: string;
  header: boolean;
  numbers: boolean;
  dates: boolean;
  layout: string;
  outDelim: string;
  bom: boolean;
  protect: boolean;
}

const DEFAULT_SETTINGS: Settings = {
  delim: "auto",
  header: true,
  numbers: true,
  dates: true,
  layout: "one",
  outDelim: "comma",
  bom: true,
  protect: false,
};

interface FileItem {
  id: number;
  name: string;
  bytes: Uint8Array<ArrayBufferLike>;
}

interface XItem {
  id: number;
  name: string;
  error: string;
  sheets: SheetData[];
  omitted: number;
}

interface Source {
  id: number;
  name: string;
  rows: string[][];
  delim: string;
  encoding: string;
  cells: number;
  cols: number;
  problem: string;
}

function clock(): string {
  const d = new Date();
  return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
}

function pause(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the older way */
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

function downloadBytes(name: string, bytes: Uint8Array<ArrayBufferLike>, mime: string): void {
  const blob = new Blob([bytes as BlobPart], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 4000);
}

async function readFileBytes(file: File): Promise<Uint8Array<ArrayBufferLike>> {
  const delays = [0, 300, 900];
  for (let i = 0; i < delays.length; i += 1) {
    const wait = delays[i] ?? 0;
    if (wait > 0) await pause(wait);
    try {
      if (typeof file.arrayBuffer === "function") {
        const buf = await file.arrayBuffer();
        return new Uint8Array(buf);
      }
    } catch {
      /* try the next way */
    }
    try {
      const buf2 = await new Promise<ArrayBuffer>((resolve, reject) => {
        const fr = new FileReader();
        fr.onload = () => {
          if (fr.result instanceof ArrayBuffer) {
            resolve(fr.result);
          } else {
            reject(new Error("read"));
          }
        };
        fr.onerror = () => {
          reject(new Error("read"));
        };
        fr.readAsArrayBuffer(file);
      });
      return new Uint8Array(buf2);
    } catch {
      /* retry after a short wait */
    }
  }
  throw new Error("read failed");
}

function cleanSettings(o: Record<string, unknown>): Settings {
  const pickChoice = (key: string, allowed: string[], fallback: string): string => {
    const v = o[key];
    return typeof v === "string" && allowed.indexOf(v) >= 0 ? v : fallback;
  };
  const pickFlag = (key: string, fallback: boolean): boolean => {
    const v = o[key];
    return typeof v === "boolean" ? v : fallback;
  };
  return {
    delim: pickChoice("delim", DELIMS, DEFAULT_SETTINGS.delim),
    header: pickFlag("header", DEFAULT_SETTINGS.header),
    numbers: pickFlag("numbers", DEFAULT_SETTINGS.numbers),
    dates: pickFlag("dates", DEFAULT_SETTINGS.dates),
    layout: pickChoice("layout", LAYOUTS, DEFAULT_SETTINGS.layout),
    outDelim: pickChoice("outDelim", OUT_DELIMS, DEFAULT_SETTINGS.outDelim),
    bom: pickFlag("bom", DEFAULT_SETTINGS.bom),
    protect: pickFlag("protect", DEFAULT_SETTINGS.protect),
  };
}

function makeSource(id: number, name: string, text: string, encoding: string, choice: string): Source {
  const d = choice === "auto" ? detectDelimiter(text) : delimChar(choice);
  const rows = trimTrailingEmpty(parseDelimited(text, d));
  let cols = 0;
  let cells = 0;
  for (const r of rows) {
    if (r.length > cols) cols = r.length;
    cells += r.length;
  }
  let problem = "";
  if (rows.length === 0) {
    problem = "empty";
  } else if (rows.length > MAX_ROWS) {
    problem = "tooManyRows";
  } else if (cols > MAX_COLS) {
    problem = "tooManyCols";
  }
  return { id, name, rows, delim: d, encoding, cells, cols, problem };
}

function delimWord(d: string): string {
  if (d === ";") return T.delimSemicolon.toLowerCase();
  if (d === "\t") return T.delimTab.toLowerCase();
  return T.delimComma.toLowerCase();
}

function outName(s: Source): string {
  return s.id === 0 ? "converted" : safeFileName(fileBase(s.name));
}

function csvFileName(x: XItem, sh: SheetData): string {
  const base = safeFileName(fileBase(x.name));
  return x.sheets.length > 1 ? base + "-" + safeFileName(sh.name) + ".csv" : base + ".csv";
}

function PreviewTable(props: { rows: string[][]; head: boolean }) {
  const shown = props.rows.slice(0, MAX_PREVIEW_ROWS);
  let width = 0;
  for (const r of shown) {
    if (r.length > width) width = r.length;
  }
  const count = Math.min(width, MAX_PREVIEW_COLS);
  const idx: number[] = [];
  for (let c = 0; c < count; c += 1) idx.push(c);
  return (
    <div className="overflow-x-auto rounded-lg border" style={BORDER}>
      <table className="min-w-full text-start text-xs" aria-label={T.previewLabel}>
        <tbody>
          {shown.map((row, r) => (
            <tr key={r}>
              {idx.map((c) => {
                const v = row[c] ?? "";
                const cut = v.length > 40 ? v.slice(0, 40) + "..." : v;
                return props.head && r === 0 ? (
                  <th
                    key={c}
                    scope="col"
                    className="whitespace-nowrap border-b px-2 py-1 text-start font-semibold"
                    style={BORDER}
                  >
                    {cut}
                  </th>
                ) : (
                  <td key={c} className="whitespace-nowrap border-b px-2 py-1" style={BORDER} dir="auto">
                    {cut}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Toggle(props: { id: string; label: string; help: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={props.id} className="flex min-h-11 items-center gap-2 text-sm font-medium">
        <input
          id={props.id}
          type="checkbox"
          checked={props.checked}
          onChange={(e) => {
            props.onChange(e.target.checked);
          }}
        />
        <span>{props.label}</span>
      </label>
      <p className="text-xs opacity-70">{props.help}</p>
    </div>
  );
}

function ChipRow(props: {
  label: string;
  items: { id: string; label: string }[];
  value: string;
  onPick: (id: string) => void;
}) {
  return (
    <div role="group" aria-label={props.label} className="flex flex-col gap-1">
      <p className="text-sm font-medium">{props.label}</p>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {props.items.map((it) => (
          <button
            key={it.id}
            type="button"
            aria-pressed={props.value === it.id}
            className={"chip " + BTN}
            style={props.value === it.id ? ACTIVE : BORDER}
            onClick={() => {
              props.onPick(it.id);
            }}
          >
            {it.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function CsvExcelConverterTool() {
  const [mode, setMode] = useState("toExcel");
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [remember, setRemember] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [savedAt, setSavedAt] = useState("");
  const [saveFailed, setSaveFailed] = useState(false);
  const [paste, setPaste] = useState("");
  const [csvFiles, setCsvFiles] = useState([] as FileItem[]);
  const [xItems, setXItems] = useState([] as XItem[]);
  const [previewId, setPreviewId] = useState(-1);
  const [sheetIdx, setSheetIdx] = useState(0);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [failure, setFailure] = useState("");
  const [readFailed, setReadFailed] = useState(false);
  const [armed, setArmed] = useState(false);
  const [fileKey, setFileKey] = useState(0);
  const nextId = useRef(1);
  const armTimer = useRef(0);
  const resultRef = useRef(null as unknown as HTMLDivElement);
  const csvInputRef = useRef(null as unknown as HTMLInputElement);
  const xInputRef = useRef(null as unknown as HTMLInputElement);
  const pasteDeferred = useDeferredValue(paste);

  function setOpt(patch: Partial<Settings>): void {
    setNotice("");
    setSettings((prev) => ({ ...prev, ...patch }));
  }

  const model = useMemo(() => {
    try {
      const list: Source[] = [];
      if (pasteDeferred.trim() !== "") {
        list.push(makeSource(0, T.pastedName, pasteDeferred, "", settings.delim));
      }
      for (const f of csvFiles) {
        const dec = decodeText(f.bytes);
        list.push(makeSource(f.id, f.name, dec.text, dec.encoding, settings.delim));
      }
      let total = 0;
      for (const s of list) total += s.cells;
      return { crashed: false, list, total };
    } catch {
      return { crashed: true, list: [] as Source[], total: 0 };
    }
  }, [pasteDeferred, csvFiles, settings.delim]);

  const okList = model.list.filter((s) => s.problem === "");
  const overLimit = model.total > MAX_CELLS;
  const previewSource = okList.find((s) => s.id === previewId) ?? okList[0];
  const kinds = useMemo(() => {
    if (!previewSource) return { numbers: 0, dates: 0, text: 0 };
    return countKinds(previewSource.rows, {
      header: settings.header,
      numbers: settings.numbers,
      dates: settings.dates,
    });
  }, [previewSource, settings.header, settings.numbers, settings.dates]);
  const buildOpt: BuildOptions = { header: settings.header, numbers: settings.numbers, dates: settings.dates };
  let rowsTotal = 0;
  for (const s of okList) rowsTotal += s.rows.length;

  const readyX = xItems.filter((x) => x.sheets.length > 0);
  const activeX = readyX.find((x) => x.id === previewId) ?? readyX[0];
  const activeSheet = activeX ? (activeX.sheets[sheetIdx] ?? activeX.sheets[0]) : undefined;
  let totalSheets = 0;
  for (const x of readyX) totalSheets += x.sheets.length;

  function showResult(): void {
    window.setTimeout(() => {
      const el = resultRef.current;
      if (!el) return;
      const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      el.focus({ preventScroll: true });
    }, 60);
  }

  function changeMode(id: string): void {
    setNotice("");
    setFailure("");
    setPreviewId(-1);
    setSheetIdx(0);
    setMode(id);
  }

  async function onExample(): Promise<void> {
    setFailure("");
    setReadFailed(false);
    if (mode === "toExcel") {
      setPaste(EXAMPLE_CSV);
      setPreviewId(-1);
      setNotice(T.notices.exampleLoaded);
      showResult();
      return;
    }
    try {
      const built = buildWorkbook(EXAMPLE_SHEETS, { header: true, numbers: true, dates: true });
      const wb = await readXlsx(built.data);
      const id = nextId.current;
      nextId.current += 1;
      setXItems([{ id, name: "example.xlsx", error: "", sheets: wb.sheets, omitted: wb.omitted }]);
      setPreviewId(id);
      setSheetIdx(0);
      setNotice(T.notices.exampleLoaded);
      showResult();
    } catch {
      setFailure(T.errors.exampleFailed);
    }
  }

  function onReset(): void {
    if (!armed) {
      setArmed(true);
      setNotice(T.notices.resetArmed);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => {
        setArmed(false);
      }, 5000);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    setPaste("");
    setCsvFiles([]);
    setXItems([]);
    setPreviewId(-1);
    setSheetIdx(0);
    setFailure("");
    setReadFailed(false);
    setNotice(T.notices.resetDone);
  }

  async function onPickCsv(e: ChangeEvent<HTMLInputElement>): Promise<void> {
    const list = e.target.files ? Array.from(e.target.files) : [];
    if (list.length === 0) return;
    setReadFailed(false);
    setFailure("");
    const added: FileItem[] = [];
    let skipped = 0;
    let room = MAX_FILES - csvFiles.length;
    for (const file of list) {
      if (room <= 0) {
        skipped += 1;
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        skipped += 1;
        continue;
      }
      try {
        const bytes = await readFileBytes(file);
        added.push({ id: nextId.current, name: file.name, bytes });
        nextId.current += 1;
        room -= 1;
      } catch {
        setReadFailed(true);
        break;
      }
    }
    setFileKey((k) => k + 1);
    if (added.length > 0) {
      setCsvFiles((prev) => prev.concat(added));
      showResult();
    }
    if (skipped > 0) {
      setNotice(T.notices.skippedFiles(skipped));
    } else if (added.length > 0) {
      setNotice(T.notices.filesAdded(added.length));
    }
  }

  async function onPickXlsx(e: ChangeEvent<HTMLInputElement>): Promise<void> {
    const list = e.target.files ? Array.from(e.target.files) : [];
    if (list.length === 0) return;
    setReadFailed(false);
    setFailure("");
    const added: XItem[] = [];
    let skipped = 0;
    let room = MAX_XLSX_FILES - xItems.length;
    for (const file of list) {
      if (room <= 0) {
        skipped += 1;
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        skipped += 1;
        continue;
      }
      let bytes: Uint8Array<ArrayBufferLike> = new Uint8Array(0);
      try {
        bytes = await readFileBytes(file);
      } catch {
        setReadFailed(true);
        break;
      }
      const id = nextId.current;
      nextId.current += 1;
      room -= 1;
      let item: XItem;
      try {
        const wb = await readXlsx(bytes);
        item = {
          id,
          name: file.name,
          error: wb.sheets.length === 0 ? "emptyBook" : "",
          sheets: wb.sheets,
          omitted: wb.omitted,
        };
      } catch (err) {
        const code = err instanceof Error ? err.message : "";
        item = { id, name: file.name, error: code === "" ? "unknown" : code, sheets: [], omitted: 0 };
      }
      added.push(item);
    }
    setFileKey((k) => k + 1);
    if (added.length > 0) {
      setXItems((prev) => prev.concat(added));
      const firstOk = added.find((x) => x.sheets.length > 0);
      if (firstOk) {
        setPreviewId(firstOk.id);
        setSheetIdx(0);
      }
      showResult();
    }
    if (skipped > 0) {
      setNotice(T.notices.skippedFiles(skipped));
    } else if (added.length > 0) {
      setNotice(T.notices.filesAdded(added.length));
    }
  }

  async function onPasteButton(): Promise<void> {
    try {
      const t = await navigator.clipboard.readText();
      setPaste(t.slice(0, MAX_PASTE_CHARS));
      setNotice("");
      showResult();
    } catch {
      setNotice(T.notices.pasteBlocked);
    }
  }

  async function onDownloadExcel(): Promise<void> {
    if (busy) return;
    if (okList.length === 0) return;
    setBusy(true);
    setFailure("");
    try {
      await pause(40);
      let clipped = 0;
      const many = okList.length > 1 && settings.layout === "many";
      if (many) {
        const entries: ZipEntry[] = [];
        const used: string[] = [];
        for (const s of okList) {
          const built = buildWorkbook([{ name: fileBase(s.name), rows: s.rows }], buildOpt);
          clipped += built.clipped;
          entries.push({ name: uniqueName(outName(s) + ".xlsx", used), data: built.data });
          await pause(0);
        }
        downloadBytes("csv-to-excel.zip", buildZip(entries), "application/zip");
        setNotice(clipped > 0 ? T.notices.clipped(clipped) : T.notices.zipSaved);
      } else {
        const built = buildWorkbook(
          okList.map((s) => ({ name: fileBase(s.name), rows: s.rows })),
          buildOpt,
        );
        clipped = built.clipped;
        const first = okList[0];
        const nm = okList.length === 1 && first ? outName(first) : "converted";
        downloadBytes(nm + ".xlsx", built.data, XLSX_MIME);
        setNotice(clipped > 0 ? T.notices.clipped(clipped) : T.notices.excelSaved);
      }
    } catch {
      setFailure(T.errors.buildFailed);
    } finally {
      setBusy(false);
    }
  }

  function onDownloadCsv(): void {
    if (!activeX) return;
    if (!activeSheet) return;
    try {
      const text = toCsv(activeSheet.rows, delimChar(settings.outDelim), settings.protect);
      downloadBytes(csvFileName(activeX, activeSheet), csvBytes(text, settings.bom), "text/csv");
      setNotice(T.notices.csvSaved);
    } catch {
      setFailure(T.errors.buildFailed);
    }
  }

  async function onCopyCsv(): Promise<void> {
    if (!activeSheet) return;
    try {
      const text = toCsv(activeSheet.rows, delimChar(settings.outDelim), settings.protect);
      if (text.length > MAX_COPY_CHARS) {
        setNotice(T.notices.copyTooLong);
        return;
      }
      const ok = await copyText(text);
      setNotice(ok ? T.notices.csvCopied : T.notices.copyFailed);
    } catch {
      setFailure(T.errors.buildFailed);
    }
  }

  async function onDownloadAll(): Promise<void> {
    if (busy) return;
    if (readyX.length === 0) return;
    setBusy(true);
    setFailure("");
    try {
      await pause(40);
      const entries: ZipEntry[] = [];
      const used: string[] = [];
      const delim = delimChar(settings.outDelim);
      for (const x of readyX) {
        for (const sh of x.sheets) {
          const text = toCsv(sh.rows, delim, settings.protect);
          entries.push({ name: uniqueName(csvFileName(x, sh), used), data: csvBytes(text, settings.bom) });
          await pause(0);
        }
      }
      downloadBytes("excel-to-csv.zip", buildZip(entries), "application/zip");
      setNotice(T.notices.zipSaved);
    } catch {
      setFailure(T.errors.buildFailed);
    } finally {
      setBusy(false);
    }
  }

  function removeSource(s: Source): void {
    setNotice("");
    if (s.id === 0) {
      setPaste("");
    } else {
      setCsvFiles((prev) => prev.filter((f) => f.id !== s.id));
    }
  }

  useEffect(() => {
    let wantRemember = true;
    try {
      const s = window.localStorage.getItem(SETTINGS_KEY);
      if (s) {
        const o = JSON.parse(s) as { remember?: boolean };
        if (o.remember === false) {
          wantRemember = false;
          setRemember(false);
        }
      }
      if (wantRemember) {
        const d = window.localStorage.getItem(DATA_KEY);
        if (d) {
          const o2 = JSON.parse(d) as Record<string, unknown>;
          setSettings(cleanSettings(o2));
          if (o2["mode"] === "toCsv") setMode("toCsv");
        }
      }
    } catch {
      /* storage not available */
    }
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    const id = window.setTimeout(() => {
      try {
        window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ remember }));
        if (remember) {
          window.localStorage.setItem(DATA_KEY, JSON.stringify({ mode, ...settings }));
          setSavedAt(clock());
        } else {
          window.localStorage.removeItem(DATA_KEY);
          setSavedAt("");
        }
        setSaveFailed(false);
      } catch {
        setSaveFailed(true);
      }
    }, 300);
    return () => {
      window.clearTimeout(id);
    };
  }, [loaded, remember, mode, settings]);

  useEffect(() => {
    return () => {
      window.clearTimeout(armTimer.current);
    };
  }, []);

  const tabs = [
    { id: "toExcel", label: T.tabToExcel },
    { id: "toCsv", label: T.tabToCsv },
  ];
  const inDelims = [
    { id: "auto", label: T.delimAuto },
    { id: "comma", label: T.delimComma },
    { id: "semicolon", label: T.delimSemicolon },
    { id: "tab", label: T.delimTab },
  ];
  const outDelims = [
    { id: "comma", label: T.delimComma },
    { id: "semicolon", label: T.delimSemicolon },
    { id: "tab", label: T.delimTab },
  ];
  const layouts = [
    { id: "one", label: T.layoutOne },
    { id: "many", label: T.layoutMany },
  ];

  let headline = mode === "toExcel" ? T.headIdleExcel : T.headIdleCsv;
  if (mode === "toExcel" && okList.length > 0) headline = T.headExcel(okList.length, rowsTotal);
  if (mode === "toCsv" && activeSheet) headline = T.headCsv(activeSheet.name, activeSheet.rows.length);
  const manyFiles = okList.length > 1 && settings.layout === "many";

  return (
    <div className="flex flex-col gap-4 pb-2">
      <div role="tablist" aria-label={T.tabsLabel} className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={mode === t.id}
            className={"chip " + BTN}
            style={mode === t.id ? ACTIVE : BORDER}
            onClick={() => {
              changeMode(t.id);
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {mode === "toExcel" ? (
        <div className="card flex flex-col gap-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold">{T.csvTitle}</h2>
            <button
              type="button"
              className={"btn-secondary " + BTN}
              onClick={() => {
                void onExample();
              }}
            >
              {T.loadExample}
            </button>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              className={"btn-primary " + BTN}
              disabled={csvFiles.length >= MAX_FILES}
              onClick={() => {
                if (csvInputRef.current) csvInputRef.current.click();
              }}
            >
              {T.csvChoose}
            </button>
          </div>
          <p className="text-xs opacity-70">{T.csvChooseHelp}</p>
          <input
            key={"c" + fileKey}
            ref={csvInputRef}
            type="file"
            multiple
            accept=".csv,.tsv,.txt,text/csv,text/plain,text/tab-separated-values"
            className="sr-only"
            tabIndex={-1}
            aria-label={T.csvChoose}
            onChange={(e) => {
              void onPickCsv(e);
            }}
          />
          <label htmlFor="ce-paste" className="text-sm font-medium">
            {T.pasteLabel}
          </label>
          <textarea
            id="ce-paste"
            className="input min-h-32"
            dir="auto"
            autoComplete="off"
            spellCheck={false}
            maxLength={MAX_PASTE_CHARS}
            value={paste}
            aria-describedby="ce-paste-help"
            onChange={(e) => {
              setNotice("");
              setPaste(e.target.value);
            }}
          />
          <p id="ce-paste-help" className="text-xs opacity-70">
            {T.pasteHelp}
          </p>
          <div className="flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              className={"btn-secondary " + BTN}
              onClick={() => {
                void onPasteButton();
              }}
            >
              {T.pasteButton}
            </button>
            <button
              type="button"
              className={"btn-ghost " + BTN}
              disabled={paste === ""}
              onClick={() => {
                setPaste("");
              }}
            >
              {T.clearPaste}
            </button>
          </div>
          {model.list.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {model.list.map((s) => (
                <li key={s.id} className="flex flex-col gap-1 rounded-lg border p-2" style={s.problem === "" ? BORDER : AMBER}>
                  <div className="flex items-center justify-between gap-2">
                    <p className="min-w-0 break-all text-sm font-medium">{s.name}</p>
                    <button
                      type="button"
                      className={"btn-ghost " + BTN}
                      aria-label={T.removeFile(s.name)}
                      onClick={() => {
                        removeSource(s);
                      }}
                    >
                      {T.remove}
                    </button>
                  </div>
                  <p className="text-xs opacity-80">
                    {s.problem === ""
                      ? T.sourceMeta(s.rows.length, s.cols, delimWord(s.delim), s.encoding)
                      : (T.sourceProblems[s.problem] ?? "")}
                  </p>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : (
        <div className="card flex flex-col gap-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold">{T.xTitle}</h2>
            <button
              type="button"
              className={"btn-secondary " + BTN}
              onClick={() => {
                void onExample();
              }}
            >
              {T.loadExample}
            </button>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              className={"btn-primary " + BTN}
              disabled={xItems.length >= MAX_XLSX_FILES}
              onClick={() => {
                if (xInputRef.current) xInputRef.current.click();
              }}
            >
              {T.xChoose}
            </button>
          </div>
          <p className="text-xs opacity-70">{T.xChooseHelp}</p>
          <input
            key={"x" + fileKey}
            ref={xInputRef}
            type="file"
            multiple
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            className="sr-only"
            tabIndex={-1}
            aria-label={T.xChoose}
            onChange={(e) => {
              void onPickXlsx(e);
            }}
          />
          {xItems.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {xItems.map((x) => (
                <li key={x.id} className="flex flex-col gap-1 rounded-lg border p-2" style={x.error === "" ? BORDER : RED}>
                  <div className="flex items-center justify-between gap-2">
                    <p className="min-w-0 break-all text-sm font-medium">{x.name}</p>
                    <button
                      type="button"
                      className={"btn-ghost " + BTN}
                      aria-label={T.removeFile(x.name)}
                      onClick={() => {
                        setNotice("");
                        setXItems((prev) => prev.filter((p) => p.id !== x.id));
                      }}
                    >
                      {T.remove}
                    </button>
                  </div>
                  <p className="text-xs opacity-80" role={x.error === "" ? undefined : "alert"}>
                    {x.error === ""
                      ? T.bookMeta(x.sheets.length)
                      : (T.errors.codes[x.error] ?? T.errors.codes["unknown"] ?? "")}
                  </p>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      )}

      <div className="card flex flex-col gap-3 p-4">
        <h2 className="text-base font-semibold">{T.optionsTitle}</h2>
        {mode === "toExcel" ? (
          <>
            <ChipRow
              label={T.delimLabel}
              items={inDelims}
              value={settings.delim}
              onPick={(id) => {
                setOpt({ delim: id });
              }}
            />
            <Toggle
              id="ce-header"
              label={T.headerLabel}
              help={T.headerHelp}
              checked={settings.header}
              onChange={(v) => {
                setOpt({ header: v });
              }}
            />
            <Toggle
              id="ce-numbers"
              label={T.numbersLabel}
              help={T.numbersHelp}
              checked={settings.numbers}
              onChange={(v) => {
                setOpt({ numbers: v });
              }}
            />
            <Toggle
              id="ce-dates"
              label={T.datesLabel}
              help={T.datesHelp}
              checked={settings.dates}
              onChange={(v) => {
                setOpt({ dates: v });
              }}
            />
            {okList.length > 1 ? (
              <ChipRow
                label={T.layoutLabel}
                items={layouts}
                value={settings.layout}
                onPick={(id) => {
                  setOpt({ layout: id });
                }}
              />
            ) : null}
          </>
        ) : (
          <>
            <ChipRow
              label={T.outDelimLabel}
              items={outDelims}
              value={settings.outDelim}
              onPick={(id) => {
                setOpt({ outDelim: id });
              }}
            />
            <Toggle
              id="ce-bom"
              label={T.bomLabel}
              help={T.bomHelp}
              checked={settings.bom}
              onChange={(v) => {
                setOpt({ bom: v });
              }}
            />
            <Toggle
              id="ce-protect"
              label={T.protectLabel}
              help={T.protectHelp}
              checked={settings.protect}
              onChange={(v) => {
                setOpt({ protect: v });
              }}
            />
          </>
        )}
      </div>

      <div
        ref={resultRef}
        tabIndex={-1}
        role="region"
        aria-label={T.resultTitle}
        className="card flex flex-col gap-3 p-4 outline-none"
      >
        <h2 className="text-base font-semibold">{T.resultTitle}</h2>
        {model.crashed ? (
          <div role="alert" className="rounded-lg border p-3 text-sm" style={RED}>
            {T.errors.crashed}
          </div>
        ) : null}
        {failure !== "" ? (
          <div role="alert" className="rounded-lg border p-3 text-sm" style={RED}>
            {failure}
          </div>
        ) : null}
        {readFailed ? (
          <div role="alert" className="flex flex-col gap-2 rounded-lg border p-3 text-sm" style={RED}>
            <span>{T.errors.readFailed}</span>
            <button
              type="button"
              className={"btn-secondary " + BTN}
              onClick={() => {
                window.location.reload();
              }}
            >
              {T.errors.refreshPage}
            </button>
          </div>
        ) : null}

        {mode === "toExcel" ? (
          <>
            {overLimit ? (
              <div className="rounded-lg border p-3 text-sm" style={AMBER}>
                {T.overLimit}
              </div>
            ) : null}
            {okList.length === 0 ? (
              <p className="text-sm opacity-80">{T.idleExcel}</p>
            ) : (
              <>
                <p className="text-lg font-semibold">{headline}</p>
                {previewSource ? <p className="text-sm">{T.countsLine(kinds.numbers, kinds.dates, kinds.text)}</p> : null}
                {okList.length > 1 ? (
                  <div role="group" aria-label={T.pickFile} className="flex gap-2 overflow-x-auto pb-1">
                    {okList.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        aria-pressed={previewSource ? previewSource.id === s.id : false}
                        className={"chip " + BTN}
                        style={previewSource && previewSource.id === s.id ? ACTIVE : BORDER}
                        onClick={() => {
                          setPreviewId(s.id);
                        }}
                      >
                        {s.name}
                      </button>
                    ))}
                  </div>
                ) : null}
                {previewSource ? (
                  <>
                    <h3 className="text-sm font-semibold">{T.previewTitle}</h3>
                    <PreviewTable rows={previewSource.rows} head={settings.header} />
                    <p className="text-xs opacity-70">{T.previewNote}</p>
                  </>
                ) : null}
                <div className="flex gap-2 overflow-x-auto pb-1">
                  <button
                    type="button"
                    className={"btn-primary " + BTN}
                    disabled={busy || overLimit}
                    onClick={() => {
                      void onDownloadExcel();
                    }}
                  >
                    {busy ? T.working : manyFiles ? T.downloadZip : T.downloadXlsx}
                  </button>
                </div>
              </>
            )}
          </>
        ) : (
          <>
            {readyX.length === 0 ? (
              <p className="text-sm opacity-80">{T.idleCsv}</p>
            ) : (
              <>
                {readyX.length > 1 ? (
                  <div role="group" aria-label={T.pickFile} className="flex gap-2 overflow-x-auto pb-1">
                    {readyX.map((x) => (
                      <button
                        key={x.id}
                        type="button"
                        aria-pressed={activeX ? activeX.id === x.id : false}
                        className={"chip " + BTN}
                        style={activeX && activeX.id === x.id ? ACTIVE : BORDER}
                        onClick={() => {
                          setPreviewId(x.id);
                          setSheetIdx(0);
                        }}
                      >
                        {x.name}
                      </button>
                    ))}
                  </div>
                ) : null}
                {activeX && activeX.sheets.length > 1 ? (
                  <div role="group" aria-label={T.pickSheet} className="flex gap-2 overflow-x-auto pb-1">
                    {activeX.sheets.map((sh, i) => (
                      <button
                        key={sh.name + i}
                        type="button"
                        aria-pressed={activeSheet ? activeSheet.name === sh.name : false}
                        className={"chip " + BTN}
                        style={activeSheet && activeSheet.name === sh.name ? ACTIVE : BORDER}
                        onClick={() => {
                          setSheetIdx(i);
                        }}
                      >
                        {sh.name}
                      </button>
                    ))}
                  </div>
                ) : null}
                {activeSheet ? (
                  <>
                    <p className="text-lg font-semibold">{headline}</p>
                    <p className="text-sm">
                      {T.sheetMeta(activeSheet.rows.length, activeSheet.rows.length > 0 ? (activeSheet.rows[0] ?? []).length : 0)}
                    </p>
                    {activeSheet.truncated ? (
                      <div className="rounded-lg border p-3 text-sm" style={AMBER}>
                        {T.truncatedNote}
                      </div>
                    ) : null}
                    {activeX && activeX.omitted > 0 ? (
                      <div className="rounded-lg border p-3 text-sm" style={AMBER}>
                        {T.omittedNote(activeX.omitted)}
                      </div>
                    ) : null}
                    <h3 className="text-sm font-semibold">{T.previewTitle}</h3>
                    <PreviewTable rows={activeSheet.rows} head={false} />
                    <p className="text-xs opacity-70">{T.previewNote}</p>
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      <button type="button" className={"btn-primary " + BTN} onClick={onDownloadCsv}>
                        {T.downloadCsv}
                      </button>
                      <button
                        type="button"
                        className={"btn-secondary " + BTN}
                        onClick={() => {
                          void onCopyCsv();
                        }}
                      >
                        {T.copyCsv}
                      </button>
                      {totalSheets > 1 ? (
                        <button
                          type="button"
                          className={"btn-secondary " + BTN}
                          disabled={busy}
                          onClick={() => {
                            void onDownloadAll();
                          }}
                        >
                          {busy ? T.working : T.downloadAll}
                        </button>
                      ) : null}
                    </div>
                  </>
                ) : null}
              </>
            )}
          </>
        )}
      </div>

      <div className="card flex flex-col gap-2 p-4">
        <h2 className="text-base font-semibold">{T.limits.title}</h2>
        <ul className="flex list-disc flex-col gap-1 ps-5 text-sm">
          {T.limits.items.map((item) => (
            <li key={item} className="text-start">
              {item}
            </li>
          ))}
        </ul>
        <p className="text-sm">{T.limits.privacy}</p>
      </div>

      <div className="card flex flex-col gap-3 p-4">
        <h2 className="text-base font-semibold">{T.dataTitle}</h2>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => {
              setRemember(e.target.checked);
            }}
          />
          <span>{T.remember}</span>
        </label>
        <p className="text-xs opacity-80" role="status">
          {remember ? (savedAt !== "" ? T.savedAt(savedAt) : T.savedNone) : T.notSaved}
        </p>
        <p className="text-xs opacity-70">{T.dataNote}</p>
        {saveFailed ? (
          <div role="alert" className="rounded-lg border p-3 text-sm" style={RED}>
            {T.errors.saveFailed}
          </div>
        ) : null}
      </div>

      <div
        className="sticky bottom-0 z-10 flex flex-col gap-1 rounded-xl border p-2"
        style={{
          background: "rgba(128,128,128,0.2)",
          backdropFilter: "blur(10px)",
          borderColor: "rgba(128,128,128,0.35)",
        }}
      >
        <p className="truncate text-sm font-semibold" dir="auto">
          {headline}
        </p>
        <p className="min-h-5 text-xs" role="status" aria-live="polite">
          {notice}
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {mode === "toExcel" ? (
            <button
              type="button"
              className={"btn-primary " + BTN}
              disabled={busy || okList.length === 0 || overLimit}
              onClick={() => {
                void onDownloadExcel();
              }}
            >
              {busy ? T.working : manyFiles ? T.downloadZip : T.downloadXlsx}
            </button>
          ) : (
            <button type="button" className={"btn-primary " + BTN} disabled={busy || !activeSheet} onClick={onDownloadCsv}>
              {T.downloadCsv}
            </button>
          )}
          <button type="button" className={"btn-secondary " + BTN} onClick={onReset}>
            {armed ? T.resetAgain : T.reset}
          </button>
          <button
            type="button"
            className={"btn-ghost " + BTN}
            onClick={() => {
              void onExample();
            }}
          >
            {T.loadExample}
          </button>
        </div>
      </div>
    </div>
  );
}
