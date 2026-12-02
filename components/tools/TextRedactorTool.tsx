"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import {
  DEFAULT_KINDS,
  EXAMPLE_CUSTOM,
  EXAMPLE_TEXT,
  KINDS,
  MAX_CHARS,
  MAX_CUSTOM_WORDS,
  MAX_FILE_BYTES,
  PREVIEW_CHARS,
  SETTINGS_KEY,
  STYLES,
  buildCsv,
  buildReportJson,
  buildSegments,
  kindLabel,
  redactText,
} from "../../lib/text-redact-engine";

const ICON_COPY = "M8 8h12v12H8z M4 16V4h12";
const ICON_DOWNLOAD = "M12 3v12 M7 10l5 5 5-5 M4 21h16";
const ICON_SHARE = "M4 12v7h16v-7 M12 16V3 M7 8l5-5 5 5";
const ICON_RESET = "M3 12a9 9 0 1 0 3-6.7 M3 4v5h5";
const ICON_PASTE = "M9 4h6v3H9z M7 5H5v16h14V5h-2";
const ICON_UPLOAD = "M12 16V4 M7 9l5-5 5 5 M4 21h16";
const ICON_TRASH = "M4 7h16 M9 7V4h6v3 M6 7l1 14h10l1-14";
const ICON_SHIELD = "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z";

const btn = "btn-secondary inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };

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

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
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
}

function saveBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export default function TextRedactorTool() {
  const [input, setInput] = useState("");
  const [kinds, setKinds] = useState<string[]>(DEFAULT_KINDS);
  const [style, setStyle] = useState("label");
  const [customWords, setCustomWords] = useState("");
  const [ignoreCase, setIgnoreCase] = useState(true);
  const [wholeWord, setWholeWord] = useState(true);
  const [ignore, setIgnore] = useState<string[]>([]);
  const [showValues, setShowValues] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeBad, setNoticeBad] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [dragging, setDragging] = useState(false);
  const timer = useRef(0);
  const fileRef = useRef<HTMLInputElement>(null);

  const deferred = useDeferredValue(input);

  const result = useMemo(
    () => redactText(deferred, { kinds, style, customWords, ignoreCase, wholeWord, ignore }),
    [deferred, kinds, style, customWords, ignoreCase, wholeWord, ignore],
  );

  const segments = useMemo(
    () => buildSegments(deferred, result.findings, PREVIEW_CHARS),
    [deferred, result],
  );

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const data = JSON.parse(raw) as {
          kinds?: string[];
          style?: string;
          ignoreCase?: boolean;
          wholeWord?: boolean;
        };
        if (Array.isArray(data.kinds)) {
          setKinds(data.kinds.filter((k) => typeof k === "string"));
        }
        const st = data.style;
        if (typeof st === "string" && STYLES.some((s) => s.id === st)) {
          setStyle(st);
        }
        if (typeof data.ignoreCase === "boolean") {
          setIgnoreCase(data.ignoreCase);
        }
        if (typeof data.wholeWord === "boolean") {
          setWholeWord(data.wholeWord);
        }
      }
    } catch {
      setKinds(DEFAULT_KINDS);
    }
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) {
      return undefined;
    }
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ kinds, style, ignoreCase, wholeWord }));
    } catch {
      return undefined;
    }
    return undefined;
  }, [loaded, kinds, style, ignoreCase, wholeWord]);

  useEffect(() => {
    setCanShare("share" in navigator);
    return undefined;
  }, []);

  useEffect(() => {
    return () => window.clearTimeout(timer.current);
  }, []);

  function flash(message: string, bad?: boolean) {
    setNotice(message);
    setNoticeBad(bad ?? false);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNotice(""), 3500);
  }

  function applyInput(text: string) {
    if (text.length > MAX_CHARS) {
      setInput(text.slice(0, MAX_CHARS));
      flash("Text was cut at " + MAX_CHARS.toLocaleString("en-US") + " characters.", true);
    } else {
      setInput(text);
    }
    setIgnore([]);
  }

  function onType(e: ChangeEvent<HTMLTextAreaElement>) {
    const v = e.target.value;
    setInput(v.length > MAX_CHARS ? v.slice(0, MAX_CHARS) : v);
  }

  function toggleKind(id: string) {
    setKinds(kinds.includes(id) ? kinds.filter((k) => k !== id) : [...kinds, id]);
  }

  async function pasteClipboard() {
    try {
      const text = await navigator.clipboard.readText();
      applyInput(text);
      flash("Pasted from clipboard.");
    } catch {
      flash("Your browser blocked paste. Click the box and press Ctrl+V (or long-press and Paste).", true);
    }
  }

  async function loadFile(file: File) {
    if (file.size > MAX_FILE_BYTES) {
      flash("That file is larger than 2 MB. Please use a smaller text file.", true);
      return;
    }
    try {
      const text = await file.text();
      if (text.indexOf("\u0000") !== -1) {
        flash("That looks like a binary file, not plain text.", true);
        return;
      }
      applyInput(text);
      flash("Loaded " + file.name);
    } catch {
      flash("Could not read that file.", true);
    }
  }

  function onFilePicked(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) {
      void loadFile(f);
    }
    e.target.value = "";
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) {
      void loadFile(f);
    }
  }

  function loadExample() {
    setInput(EXAMPLE_TEXT);
    setCustomWords(EXAMPLE_CUSTOM);
    setIgnore([]);
  }

  function clearInput() {
    setInput("");
    setIgnore([]);
  }

  function resetAll() {
    setInput("");
    setKinds(DEFAULT_KINDS);
    setStyle("label");
    setCustomWords("");
    setIgnoreCase(true);
    setWholeWord(true);
    setIgnore([]);
    setShowValues(false);
    try {
      window.localStorage.removeItem(SETTINGS_KEY);
    } catch {
      setNotice("");
    }
    flash("Everything was reset.");
  }

  function keepValue(text: string) {
    if (!ignore.includes(text)) {
      setIgnore([...ignore, text]);
    }
    flash("That value will stay visible.");
  }

  async function copyOutput() {
    if (result.output.length === 0) {
      return;
    }
    const ok = await copyText(result.output);
    flash(ok ? "Redacted text copied." : "Copy failed. Select the text and copy manually.", !ok);
  }

  function downloadTxt() {
    if (result.output.length === 0) {
      return;
    }
    saveBlob("redacted-text.txt", new Blob([result.output], { type: "text/plain;charset=utf-8" }));
    flash("Downloaded redacted-text.txt");
  }

  function downloadCsv() {
    saveBlob(
      "redaction-report.csv",
      new Blob(["\uFEFF" + buildCsv(result.findings)], { type: "text/csv;charset=utf-8" }),
    );
    flash("Downloaded redaction-report.csv");
  }

  function downloadJson() {
    saveBlob(
      "redaction-report.json",
      new Blob([buildReportJson(result, style)], { type: "application/json" }),
    );
    flash("Downloaded redaction-report.json");
  }

  async function shareOutput() {
    try {
      await navigator.share({ title: "Redacted text", text: result.output });
    } catch {
      flash("Sharing was cancelled.");
    }
  }

  const hasInput = input.length > 0;
  const customCount = customWords.split("\n").filter((l) => l.trim().length > 0).length;

  return (
    <div className="space-y-6">
      <input
        ref={fileRef}
        type="file"
        accept=".txt,.text,.log,.csv,.json,.md,text/plain"
        className="hidden"
        onChange={onFilePicked}
      />

      <div
        className="card space-y-3"
        style={dragging ? { outline: "2px dashed rgba(34,197,94,0.8)" } : undefined}
        onDragOver={(e: DragEvent<HTMLDivElement>) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="redact-input" className="font-semibold">
            Your text
          </label>
          <span className="text-sm opacity-70">
            {input.length.toLocaleString("en-US")} / {MAX_CHARS.toLocaleString("en-US")} characters
          </span>
        </div>
        <textarea
          id="redact-input"
          className="input w-full font-mono text-sm"
          rows={10}
          maxLength={MAX_CHARS}
          value={input}
          onChange={onType}
          spellCheck={false}
          placeholder="Paste text here, or drop a .txt file on this box..."
        />
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btn} style={borderStyle} onClick={pasteClipboard}>
            <Svg d={ICON_PASTE} />
            Paste
          </button>
          <button
            type="button"
            className={btn}
            style={borderStyle}
            onClick={() => fileRef.current?.click()}
          >
            <Svg d={ICON_UPLOAD} />
            Open file
          </button>
          <button type="button" className={btn} style={borderStyle} onClick={loadExample}>
            <Svg d={ICON_SHIELD} />
            Load example
          </button>
          <button type="button" className={btn} style={borderStyle} onClick={clearInput} disabled={!hasInput}>
            <Svg d={ICON_TRASH} />
            Clear
          </button>
        </div>
      </div>

      <div className="card space-y-4">
        <div>
          <p className="mb-2 font-semibold">What to hide</p>
          <div className="flex flex-wrap gap-2">
            {KINDS.map((k) => {
              const active = kinds.includes(k.id);
              return (
                <button
                  key={k.id}
                  type="button"
                  className="chip"
                  aria-pressed={active}
                  style={active ? activeStyle : borderStyle}
                  onClick={() => toggleKind(k.id)}
                >
                  {active ? "\u2713 " : ""}
                  {k.label}
                </button>
              );
            })}
          </div>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              className="btn-ghost text-sm"
              onClick={() => setKinds(KINDS.map((k) => k.id))}
            >
              Select all
            </button>
            <button type="button" className="btn-ghost text-sm" onClick={() => setKinds([])}>
              Select none
            </button>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="redact-style" className="mb-1 block font-semibold">
              Replace with
            </label>
            <select
              id="redact-style"
              className="input w-full"
              value={style}
              onChange={(e: ChangeEvent<HTMLSelectElement>) => setStyle(e.target.value)}
            >
              {STYLES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="redact-custom" className="mb-1 block font-semibold">
              Custom words (one per line)
            </label>
            <textarea
              id="redact-custom"
              className="input w-full text-sm"
              rows={3}
              value={customWords}
              onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setCustomWords(e.target.value)}
              placeholder="A name, a project code, a company..."
              spellCheck={false}
            />
            <p className="mt-1 text-xs opacity-70">
              {customCount} word(s). Up to {MAX_CUSTOM_WORDS} are used. Custom words are not saved.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-4 text-sm">
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={ignoreCase}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setIgnoreCase(e.target.checked)}
            />
            Ignore case (custom words)
          </label>
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={wholeWord}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setWholeWord(e.target.checked)}
            />
            Whole words only (custom words)
          </label>
        </div>
      </div>

      <div className="card space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-semibold">
            Redacted text{hasInput ? " - " + String(result.total) + " item(s) hidden" : ""}
          </p>
          {ignore.length > 0 ? (
            <button type="button" className="btn-ghost text-sm" onClick={() => setIgnore([])}>
              Clear kept values ({ignore.length})
            </button>
          ) : null}
        </div>
        {result.total > 0 ? (
          <div className="flex flex-wrap gap-2">
            {Object.keys(result.counts).map((k) => (
              <span key={k} className="chip">
                {kindLabel(k)}: {result.counts[k] ?? 0}
              </span>
            ))}
          </div>
        ) : null}
        <textarea
          readOnly
          className="input w-full font-mono text-sm"
          rows={10}
          value={result.output}
          aria-label="Redacted text"
          placeholder="The redacted text appears here."
        />
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-primary inline-flex items-center gap-2" onClick={copyOutput} disabled={!hasInput}>
            <Svg d={ICON_COPY} />
            Copy output
          </button>
          <button type="button" className={btn} style={borderStyle} onClick={downloadTxt} disabled={!hasInput}>
            <Svg d={ICON_DOWNLOAD} />
            .txt
          </button>
          <button type="button" className={btn} style={borderStyle} onClick={downloadCsv} disabled={result.total === 0}>
            <Svg d={ICON_DOWNLOAD} />
            Report CSV
          </button>
          <button type="button" className={btn} style={borderStyle} onClick={downloadJson} disabled={result.total === 0}>
            <Svg d={ICON_DOWNLOAD} />
            Report JSON
          </button>
          {canShare ? (
            <button type="button" className={btn} style={borderStyle} onClick={shareOutput} disabled={!hasInput}>
              <Svg d={ICON_SHARE} />
              Share
            </button>
          ) : null}
          <button type="button" className={btn} style={borderStyle} onClick={resetAll}>
            <Svg d={ICON_RESET} />
            Reset all
          </button>
        </div>
        <p role="status" aria-live="polite" className={"min-h-5 text-sm " + (noticeBad ? "text-red-600" : "text-green-600")}>
          {notice}
        </p>
      </div>

      {result.total > 0 ? (
        <div className="card space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold">Findings</p>
            <label className="inline-flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={showValues}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setShowValues(e.target.checked)}
              />
              Show original values
            </label>
          </div>
          <ul className="space-y-2">
            {result.findings.slice(0, 200).map((f, i) => (
              <li
                key={String(f.start) + "-" + String(i)}
                className="flex flex-wrap items-center gap-2 rounded-lg border p-2 text-sm"
                style={borderStyle}
              >
                <span className="chip">{kindLabel(f.kind)}</span>
                <code className="min-w-0 flex-1 break-all">{showValues ? f.text : f.placeholder}</code>
                <button type="button" className="btn-ghost text-sm" onClick={() => keepValue(f.text)}>
                  Keep visible
                </button>
              </li>
            ))}
          </ul>
          {result.total > 200 ? (
            <p className="text-xs opacity-70">Showing the first 200 of {result.total} findings. The output contains all of them.</p>
          ) : null}
        </div>
      ) : null}

      {hasInput ? (
        <div className="card space-y-2">
          <p className="font-semibold">Highlighted preview of your original text</p>
          <div
            className="max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-lg border p-3 font-mono text-sm"
            style={borderStyle}
          >
            {segments.map((s, i) =>
              s.hit ? (
                <mark
                  key={i}
                  className="rounded px-0.5"
                  style={{ background: "rgba(250,204,21,0.45)", color: "inherit" }}
                  title={kindLabel(s.kind)}
                >
                  {s.text}
                </mark>
              ) : (
                <span key={i}>{s.text}</span>
              ),
            )}
          </div>
          {deferred.length > PREVIEW_CHARS ? (
            <p className="text-xs opacity-70">Preview shows the first {PREVIEW_CHARS.toLocaleString("en-US")} characters. The output covers all text.</p>
          ) : null}
        </div>
      ) : null}

      <p className="text-sm opacity-70">
        Everything runs in your browser. Nothing is uploaded. Detection is pattern based: names and street addresses
        are only hidden if you add them as custom words. Always read the final text before you share it.
      </p>
    </div>
  );
}
