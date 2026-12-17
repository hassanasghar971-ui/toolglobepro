"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import {
  DEFAULTS,
  ENC_KEYS,
  EXAMPLE_SRT,
  EXAMPLE_VTT,
  MAX_FILES,
  MAX_FILE_BYTES,
  OUT_KEYS,
  STRETCH_KEYS,
  TAB_KEYS,
  buildZip,
  cleanSettings,
  convertText,
  decodeBytes,
  emptyResult,
  outFileName,
  parseShiftMs,
  uniqueName,
} from "../../lib/subtitle-converter-engine";
import type { ConvertResult, Settings, ZipEntry } from "../../lib/subtitle-converter-engine";
import { T } from "../../lib/subtitle-converter-text";

const KEY = "tgp-subtitle-converter-settings";
const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 shrink-0 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const RED = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };

interface FileRow {
  id: number;
  name: string;
  bytes: Uint8Array;
  err: string;
}

interface Snap {
  text: string;
  settings: Settings;
  files: FileRow[];
}

interface Box {
  r: ConvertResult;
  err: string;
}

interface RowOut {
  row: FileRow;
  r: ConvertResult;
  used: string;
  err: string;
}

const lab = (m: object, k: string): string => (m as Record<string, string>)[k] ?? k;

const nowHm = (): string => {
  const d = new Date();
  return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
};

function saveBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 4000);
}

function readViaReader(file: File): Promise<Uint8Array> {
  return new Promise<Uint8Array>((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => {
      resolve(new Uint8Array(fr.result as ArrayBuffer));
    };
    fr.onerror = () => {
      reject(new Error("read"));
    };
    fr.readAsArrayBuffer(file);
  });
}

async function readFileBytes(file: File): Promise<Uint8Array> {
  const delays = [0, 300, 900];
  let lastErr: unknown = null;
  for (const d of delays) {
    if (d > 0) {
      await new Promise<void>((resolve) => {
        window.setTimeout(resolve, d);
      });
    }
    try {
      if (typeof file.arrayBuffer === "function") {
        const buf = await file.arrayBuffer();
        return new Uint8Array(buf);
      }
    } catch (e) {
      lastErr = e;
    }
    try {
      return await readViaReader(file);
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error("read");
}

function noteList(r: ConvertResult): string[] {
  const out: string[] = [];
  if (r.skipped > 0) out.push(T.noteSkipped(r.skipped));
  if (r.loose > 0) out.push(T.noteLoose(r.loose));
  if (r.dropped > 0) out.push(T.noteDropped(r.dropped));
  if (r.clamped > 0) out.push(T.noteClamped(r.clamped));
  return out;
}

function reasonText(r: ConvertResult): string {
  return (T.reasons as Record<string, string>)[r.reason] ?? T.crash;
}

function Chip(props: { label: string; on: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={props.on}
      className={"chip " + BTN}
      style={props.on ? ACTIVE : BORDER}
      onClick={props.onClick}
    >
      {props.label}
    </button>
  );
}

export default function SubtitleConverterTool() {
  const [settings, setSettings] = useState(DEFAULTS);
  const [loaded, setLoaded] = useState(false);
  const [savedAt, setSavedAt] = useState("");
  const [text, setText] = useState("");
  const [fromFile, setFromFile] = useState(false);
  const [fileName, setFileName] = useState("");
  const [oneBytes, setOneBytes] = useState([] as Uint8Array[]);
  const [files, setFiles] = useState([] as FileRow[]);
  const [fileKey, setFileKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [armed, setArmed] = useState(false);
  const [undoStack, setUndoStack] = useState([] as Snap[]);
  const nextId = useRef(1);
  const resultRef = useRef(null as unknown as HTMLDivElement);
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);

  const deferredText = useDeferredValue(text);
  const ds = useDeferredValue(settings);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) {
        setSettings(cleanSettings(JSON.parse(raw) as Partial<Settings>));
      }
    } catch {
      /* storage blocked: keep the defaults */
    }
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    const id = window.setTimeout(() => {
      try {
        window.localStorage.setItem(KEY, JSON.stringify({ ...settings, shift: "0" }));
        setSavedAt(nowHm());
      } catch {
        setSavedAt("");
      }
    }, 300);
    return () => {
      window.clearTimeout(id);
    };
  }, [settings, loaded]);

  useEffect(() => {
    return () => {
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
    };
  }, []);

  const oneBox = useMemo((): Box => {
    if (ds.tab !== "one") return { r: emptyResult(), err: "" };
    try {
      return { r: convertText(deferredText, ds), err: "" };
    } catch {
      return { r: emptyResult(), err: T.crash };
    }
  }, [deferredText, ds]);

  const rows = useMemo((): RowOut[] => {
    if (ds.tab !== "many") return [];
    return files.map((row): RowOut => {
      if (row.err !== "") return { row, r: emptyResult(), used: "", err: row.err };
      try {
        const d = decodeBytes(row.bytes, ds.enc);
        return { row, r: convertText(d.text, ds), used: d.used, err: "" };
      } catch {
        return { row, r: emptyResult(), used: "", err: T.crash };
      }
    });
  }, [files, ds]);

  const say = (msg: string) => {
    setNotice(msg);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => {
      setNotice("");
    }, 4000);
  };

  const patch = (p: Partial<Settings>) => {
    setSettings((prev) => ({ ...prev, ...p }));
  };

  const pushUndo = () => {
    setUndoStack((prev) => prev.slice(-9).concat([{ text, settings, files }]));
  };

  const showResult = () => {
    window.setTimeout(() => {
      const el = resultRef.current;
      if (!el) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      el.focus({ preventScroll: true });
    }, 60);
  };

  const onText = (e: ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);
    setFromFile(false);
  };

  const loadExample = () => {
    pushUndo();
    setError("");
    if (settings.tab === "many") {
      const enc = new TextEncoder();
      const a: FileRow = {
        id: nextId.current,
        name: "episode-1.srt",
        bytes: enc.encode(EXAMPLE_SRT),
        err: "",
      };
      const b: FileRow = {
        id: nextId.current + 1,
        name: "episode-2.vtt",
        bytes: enc.encode(EXAMPLE_VTT),
        err: "",
      };
      nextId.current += 2;
      setFiles([a, b]);
    } else {
      setText(EXAMPLE_SRT);
      setFromFile(false);
      setFileName("");
      setOneBytes([]);
    }
    say(T.exampleLoaded);
    showResult();
  };

  const pasteText = async () => {
    try {
      const t = await navigator.clipboard.readText();
      if (t.trim() === "") {
        say(T.pasteEmpty);
        return;
      }
      pushUndo();
      setText(t);
      setFromFile(false);
      setFileName("");
      setOneBytes([]);
      setError("");
      showResult();
    } catch {
      say(T.pasteFail);
    }
  };

  const readOne = async (f: File) => {
    setError("");
    if (f.size > MAX_FILE_BYTES) {
      setError(T.tooBig(f.name));
      return;
    }
    setBusy(true);
    try {
      const bytes = await readFileBytes(f);
      const d = decodeBytes(bytes, settings.enc);
      pushUndo();
      setOneBytes([bytes]);
      setText(d.text);
      setFromFile(true);
      setFileName(f.name);
      say(T.fileLoaded(f.name, d.used));
      showResult();
    } catch {
      setError(T.readFail(f.name));
    } finally {
      setBusy(false);
    }
  };

  const onPickOne = (e: ChangeEvent<HTMLInputElement>) => {
    const fl = e.target.files;
    const list: File[] = fl ? Array.from(fl) : [];
    setFileKey((k) => k + 1);
    const f = list[0];
    if (f) void readOne(f);
  };

  const addFiles = async (list: File[]) => {
    setError("");
    const room = Math.max(0, MAX_FILES - files.length);
    const take = list.slice(0, room);
    if (list.length > room) say(T.tooMany(MAX_FILES));
    if (take.length === 0) return;
    setBusy(true);
    const added: FileRow[] = [];
    for (const f of take) {
      const id = nextId.current;
      nextId.current = id + 1;
      if (f.size > MAX_FILE_BYTES) {
        added.push({ id, name: f.name, bytes: new Uint8Array(0), err: T.tooBig(f.name) });
        continue;
      }
      try {
        const bytes = await readFileBytes(f);
        added.push({ id, name: f.name, bytes, err: "" });
      } catch {
        added.push({ id, name: f.name, bytes: new Uint8Array(0), err: T.readFail(f.name) });
      }
    }
    pushUndo();
    setFiles((prev) => prev.concat(added));
    setBusy(false);
    say(T.addedFiles(added.length));
    showResult();
  };

  const onPickMany = (e: ChangeEvent<HTMLInputElement>) => {
    const fl = e.target.files;
    const list: File[] = fl ? Array.from(fl) : [];
    setFileKey((k) => k + 1);
    if (list.length > 0) void addFiles(list);
  };

  const changeEnc = (k: string) => {
    patch({ enc: k });
    if (fromFile && oneBytes.length > 0) {
      const b = oneBytes[0];
      if (b) setText(decodeBytes(b, k).text);
    }
  };

  const nudge = (secs: number) => {
    const cur = parseShiftMs(settings.shift);
    const base = Number.isNaN(cur) ? 0 : cur;
    patch({ shift: String((base + Math.round(secs * 1000)) / 1000) });
  };

  const clearOne = () => {
    pushUndo();
    setText("");
    setFromFile(false);
    setFileName("");
    setOneBytes([]);
    setError("");
  };

  const clearMany = () => {
    pushUndo();
    setFiles([]);
    setError("");
  };

  const removeFile = (id: number) => {
    pushUndo();
    setFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      say(T.copied);
    } catch {
      say(T.copyFail);
    }
  };

  const downloadOne = () => {
    if (!oneBox.r.ok) return;
    saveBlob(
      new Blob([oneBox.r.output], { type: "text/plain;charset=utf-8" }),
      outFileName(fileName, settings.out),
    );
  };

  const downloadRow = (ro: RowOut) => {
    if (!ro.r.ok) return;
    saveBlob(
      new Blob([ro.r.output], { type: "text/plain;charset=utf-8" }),
      outFileName(ro.row.name, settings.out),
    );
  };

  const downloadZip = () => {
    try {
      const enc = new TextEncoder();
      const used: string[] = [];
      const entries: ZipEntry[] = [];
      for (const ro of rows) {
        if (!ro.r.ok) continue;
        const nm = uniqueName(outFileName(ro.row.name, settings.out), used);
        used.push(nm);
        entries.push({ name: nm, data: enc.encode(ro.r.output) });
      }
      if (entries.length === 0) {
        say(T.zipNone);
        return;
      }
      const zip = buildZip(entries);
      saveBlob(new Blob([zip as BlobPart], { type: "application/zip" }), "subtitles.zip");
      say(T.zipDone(entries.length));
    } catch {
      setError(T.zipFail);
    }
  };

  const doUndo = () => {
    const last = undoStack[undoStack.length - 1];
    if (!last) return;
    setText(last.text);
    setSettings(last.settings);
    setFiles(last.files);
    setFromFile(false);
    setOneBytes([]);
    setUndoStack((prev) => prev.slice(0, -1));
    say(T.undone);
  };

  const doReset = () => {
    if (!armed) {
      setArmed(true);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => {
        setArmed(false);
      }, 5000);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    pushUndo();
    setSettings(DEFAULTS);
    setText("");
    setFromFile(false);
    setFileName("");
    setOneBytes([]);
    setFiles([]);
    setError("");
    say(T.resetDone);
  };

  const shiftBad = Number.isNaN(parseShiftMs(settings.shift));
  const outName = lab(T.outLabels, settings.out);
  const okRows = rows.filter((x) => x.r.ok).length;

  let headline: string = T.headIdle;
  if (settings.tab === "one") {
    if (oneBox.err !== "") headline = T.headError;
    else if (oneBox.r.ok) headline = T.headOne(oneBox.r.count, outName);
  } else if (rows.length > 0) {
    headline = T.headMany(okRows, rows.length, outName);
  }

  const oneNotes = noteList(oneBox.r);

  return (
    <div className="flex flex-col gap-4">
      <div role="tablist" aria-label={T.tabsLabel} className="flex gap-2 overflow-x-auto pb-1">
        {TAB_KEYS.map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={settings.tab === k}
            className={"chip " + BTN}
            style={settings.tab === k ? ACTIVE : BORDER}
            onClick={() => {
              patch({ tab: k });
              setError("");
            }}
          >
            {lab(T.tabs, k)}
          </button>
        ))}
      </div>

      {settings.tab === "one" ? (
        <div className="card flex flex-col gap-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="sc-input" className="text-sm font-semibold">
              {T.inputLabel}
            </label>
            <button type="button" className={"btn-ghost " + BTN} onClick={loadExample}>
              {T.loadExample}
            </button>
          </div>
          <textarea
            id="sc-input"
            dir="auto"
            rows={8}
            spellCheck={false}
            className="input font-mono text-sm"
            value={text}
            onChange={onText}
            placeholder={T.placeholder}
          />
          <div className="flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              className={"btn-secondary " + BTN}
              onClick={() => {
                void pasteText();
              }}
            >
              {T.paste}
            </button>
            <label className={"btn-secondary cursor-pointer focus-within:ring-2 " + BTN}>
              {T.pickOne}
              <input
                key={fileKey}
                type="file"
                className="sr-only"
                disabled={busy}
                onChange={onPickOne}
              />
            </label>
            <button type="button" className={"btn-secondary " + BTN} onClick={clearOne}>
              {T.clear}
            </button>
          </div>
          {busy ? <p className="text-sm">{T.reading}</p> : null}
          {fromFile && fileName !== "" ? (
            <p className="text-sm">{fileName}</p>
          ) : null}
          {oneBox.r.detected !== "" ? (
            <p className="text-sm opacity-80">{T.detected(oneBox.r.detected)}</p>
          ) : null}
        </div>
      ) : (
        <div className="card flex flex-col gap-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold">{T.manyLabel}</span>
            <button type="button" className={"btn-ghost " + BTN} onClick={loadExample}>
              {T.loadExample}
            </button>
          </div>
          <p className="text-sm opacity-80">{T.manyHint}</p>
          <div className="flex gap-2 overflow-x-auto pb-1">
            <label className={"btn-secondary cursor-pointer focus-within:ring-2 " + BTN}>
              {T.pickMany}
              <input
                key={fileKey}
                type="file"
                multiple
                className="sr-only"
                disabled={busy}
                onChange={onPickMany}
              />
            </label>
            <button
              type="button"
              className={"btn-secondary " + BTN}
              disabled={files.length === 0}
              onClick={clearMany}
            >
              {T.removeAll}
            </button>
          </div>
          {busy ? <p className="text-sm">{T.reading}</p> : null}
          <p className="text-sm opacity-80">{T.manyCount(files.length, MAX_FILES)}</p>
        </div>
      )}

      <div className="card flex flex-col gap-4 p-4">
        <h2 className="text-base font-semibold">{T.optionsTitle}</h2>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold">{T.saveAs}</span>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {OUT_KEYS.map((k) => (
              <Chip
                key={k}
                label={lab(T.outLabels, k)}
                on={settings.out === k}
                onClick={() => {
                  patch({ out: k });
                }}
              />
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="sc-shift" className="text-sm font-semibold">
            {T.shiftLabel}
          </label>
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {[-5, -1, -0.5].map((n) => (
              <button
                key={n}
                type="button"
                className={"btn-secondary " + BTN}
                onClick={() => {
                  nudge(n);
                }}
              >
                {T.nudgeLabel(n)}
              </button>
            ))}
            <input
              id="sc-shift"
              type="text"
              inputMode="text"
              dir="ltr"
              autoComplete="off"
              className="input w-24 shrink-0"
              value={settings.shift}
              aria-invalid={shiftBad}
              onChange={(e) => {
                patch({ shift: e.target.value });
              }}
            />
            {[0.5, 1, 5].map((n) => (
              <button
                key={n}
                type="button"
                className={"btn-secondary " + BTN}
                onClick={() => {
                  nudge(n);
                }}
              >
                {T.nudgeLabel(n)}
              </button>
            ))}
          </div>
          <p className="text-xs opacity-80">{T.shiftHelp}</p>
          {shiftBad ? (
            <p className="rounded-xl border p-2 text-sm" style={AMBER} role="status">
              {T.shiftBad}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold">{T.stretchTitle}</span>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {STRETCH_KEYS.map((k) => (
              <Chip
                key={k}
                label={lab(T.stretchLabels, k)}
                on={settings.stretch === k}
                onClick={() => {
                  patch({ stretch: k });
                }}
              />
            ))}
          </div>
          <p className="text-xs opacity-80">{T.stretchHelp}</p>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          <Chip
            label={T.stripLabel}
            on={settings.strip}
            onClick={() => {
              patch({ strip: !settings.strip });
            }}
          />
          <Chip
            label={T.crlfLabel}
            on={settings.crlf}
            onClick={() => {
              patch({ crlf: !settings.crlf });
            }}
          />
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold">{T.encTitle}</span>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {ENC_KEYS.map((k) => (
              <Chip
                key={k}
                label={lab(T.encLabels, k)}
                on={settings.enc === k}
                onClick={() => {
                  changeEnc(k);
                }}
              />
            ))}
          </div>
          <p className="text-xs opacity-80">{T.encHelp}</p>
        </div>

        {loaded ? (
          <p className="text-xs opacity-80" role="status">
            {savedAt !== "" ? T.saved(savedAt) : T.notSaved}
          </p>
        ) : null}
      </div>

      {error !== "" ? (
        <div role="alert" className="rounded-xl border p-3 text-sm" style={RED}>
          <p>{error}</p>
          <button
            type="button"
            className={"btn-secondary mt-2 " + BTN}
            onClick={() => {
              window.location.reload();
            }}
          >
            {T.refresh}
          </button>
        </div>
      ) : null}

      <div
        ref={resultRef}
        tabIndex={-1}
        aria-label={T.resultTitle}
        className="card flex flex-col gap-3 p-4 outline-none"
      >
        <h2 className="text-base font-semibold">{T.resultTitle}</h2>

        {settings.tab === "one" ? (
          <>
            {oneBox.err !== "" ? (
              <div role="alert" className="rounded-xl border p-3 text-sm" style={RED}>
                {oneBox.err}
              </div>
            ) : null}
            {oneBox.err === "" && oneBox.r.ok ? (
              <>
                <p className="text-sm">
                  {T.summary(oneBox.r.count, outName, oneBox.r.detected)}
                </p>
                {oneNotes.length > 0 ? (
                  <div className="rounded-xl border p-3 text-sm" style={AMBER} role="status">
                    <ul className="list-disc ps-5">
                      {oneNotes.map((n, i) => (
                        <li key={i} className="text-start">
                          {n}
                        </li>
                      ))}
                    </ul>
                    {oneBox.r.firstBad !== "" ? (
                      <p className="mt-1 font-mono text-xs" dir="ltr">
                        {oneBox.r.firstBad}
                      </p>
                    ) : null}
                  </div>
                ) : null}
                <textarea
                  readOnly
                  dir="auto"
                  rows={10}
                  className="input font-mono text-sm"
                  aria-label={T.outputLabel}
                  value={oneBox.r.output}
                />
                <div className="flex gap-2 overflow-x-auto pb-1">
                  <button
                    type="button"
                    className={"btn-primary " + BTN}
                    onClick={() => {
                      void copy(oneBox.r.output);
                    }}
                  >
                    {T.copy}
                  </button>
                  <button type="button" className={"btn-secondary " + BTN} onClick={downloadOne}>
                    {T.download}
                  </button>
                </div>
              </>
            ) : null}
            {oneBox.err === "" && !oneBox.r.ok && oneBox.r.reason === "empty" ? (
              <p className="text-sm opacity-80">{T.emptyOne}</p>
            ) : null}
            {oneBox.err === "" && !oneBox.r.ok && oneBox.r.reason !== "empty" ? (
              <div className="rounded-xl border p-3 text-sm" style={AMBER} role="status">
                <p>{reasonText(oneBox.r)}</p>
                {noteList(oneBox.r).length > 0 ? (
                  <ul className="mt-1 list-disc ps-5">
                    {noteList(oneBox.r).map((n, i) => (
                      <li key={i} className="text-start">
                        {n}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}
          </>
        ) : rows.length === 0 ? (
          <p className="text-sm opacity-80">{T.manyEmpty}</p>
        ) : (
          <>
            <ul className="flex flex-col gap-2">
              {rows.map((ro) => {
                const notes = noteList(ro.r);
                return (
                  <li
                    key={ro.row.id}
                    className="flex flex-col gap-2 rounded-xl border p-3 text-sm"
                    style={ro.err !== "" ? RED : BORDER}
                  >
                    <p className="break-all font-semibold" dir="auto">
                      {ro.row.name}
                    </p>
                    {ro.err !== "" ? (
                      <p role="alert">{ro.err}</p>
                    ) : ro.r.ok ? (
                      <>
                        <p>
                          {T.rowOk(ro.r.count, ro.used)}, {T.becomes}{" "}
                          <span className="break-all" dir="auto">
                            {outFileName(ro.row.name, settings.out)}
                          </span>
                        </p>
                        {notes.length > 0 ? (
                          <div className="rounded-lg border p-2" style={AMBER}>
                            <ul className="list-disc ps-5">
                              {notes.map((n, i) => (
                                <li key={i} className="text-start">
                                  {n}
                                </li>
                              ))}
                            </ul>
                          </div>
                        ) : null}
                      </>
                    ) : (
                      <p className="rounded-lg border p-2" style={AMBER} role="status">
                        {reasonText(ro.r)}
                      </p>
                    )}
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      <button
                        type="button"
                        className={"btn-secondary " + BTN}
                        disabled={!ro.r.ok}
                        onClick={() => {
                          downloadRow(ro);
                        }}
                      >
                        {T.download}
                      </button>
                      <button
                        type="button"
                        className={"btn-secondary " + BTN}
                        disabled={!ro.r.ok}
                        onClick={() => {
                          void copy(ro.r.output);
                        }}
                      >
                        {T.copy}
                      </button>
                      <button
                        type="button"
                        className={"btn-ghost " + BTN}
                        onClick={() => {
                          removeFile(ro.row.id);
                        }}
                      >
                        {T.remove}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="flex gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                className={"btn-primary " + BTN}
                disabled={okRows === 0}
                onClick={downloadZip}
              >
                {T.zip}
              </button>
            </div>
          </>
        )}
      </div>

      <div className="card p-4">
        <h2 className="text-base font-semibold">{T.limitsTitle}</h2>
        <ul className="mt-2 flex list-disc flex-col gap-1 ps-5 text-sm">
          {T.limits.map((l, i) => (
            <li key={i} className="text-start">
              {l}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs opacity-80">{T.privacy}</p>
      </div>

      <div
        className="sticky bottom-0 z-10 flex flex-col gap-1 rounded-xl border p-2"
        style={{
          background: "rgba(128,128,128,0.2)",
          backdropFilter: "blur(10px)",
          borderColor: "rgba(128,128,128,0.35)",
        }}
      >
        <p className="text-sm font-semibold">{headline}</p>
        <p className="min-h-5 text-xs" role="status" aria-live="polite">
          {notice}
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button type="button" className={"btn-secondary " + BTN} onClick={loadExample}>
            {T.loadExample}
          </button>
          {settings.tab === "one" ? (
            <>
              <button
                type="button"
                className={"btn-primary " + BTN}
                disabled={!oneBox.r.ok}
                onClick={() => {
                  void copy(oneBox.r.output);
                }}
              >
                {T.copy}
              </button>
              <button
                type="button"
                className={"btn-secondary " + BTN}
                disabled={!oneBox.r.ok}
                onClick={downloadOne}
              >
                {T.download}
              </button>
            </>
          ) : (
            <button
              type="button"
              className={"btn-primary " + BTN}
              disabled={okRows === 0}
              onClick={downloadZip}
            >
              {T.zip}
            </button>
          )}
          <button
            type="button"
            className={"btn-secondary " + BTN}
            disabled={undoStack.length === 0}
            onClick={doUndo}
          >
            {T.undo}
          </button>
          <button
            type="button"
            className={"btn-secondary " + BTN}
            style={armed ? AMBER : BORDER}
            onClick={doReset}
          >
            {armed ? T.tapAgain : T.reset}
          </button>
        </div>
      </div>
    </div>
  );
}
