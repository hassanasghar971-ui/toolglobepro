"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  DEDUPE_MODES,
  DEFAULT_OPTIONS,
  EXAMPLE_TEXT,
  FILTER_MODES,
  FILTER_TYPES,
  HISTORY_MAX,
  IN_SEPS,
  MAX_FILE_BYTES,
  MAX_TEXT_CHARS,
  OUT_SEPS,
  PREVIEW_CHARS,
  RECIPES,
  SETTINGS_KEY,
  SORTS,
  TIMEOUT_MS,
  emptyResult,
  formatNumber,
  mergeOptions,
  quickLineCount,
} from "../../lib/line-tools-engine";
import type { Choice, LineOptions, LineResult } from "../../lib/line-tools-engine";

const BTN =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const amberStyle = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const redStyle = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };

const ICON_COPY = "M9 9h11v11H9z M5 15H4V4h11v1";
const ICON_DOWNLOAD = "M12 3v12 M7 10l5 5 5-5 M5 21h14";
const ICON_UNDO = "M9 14L4 9l5-5 M4 9h10a6 6 0 010 12h-3";
const ICON_REDO = "M15 14l5-5-5-5 M20 9H10a6 6 0 000 12h3";
const ICON_PASTE = "M9 4h6v3H9z M7 5H5v16h14V5h-2";
const ICON_FILE = "M4 4h8l4 4v12H4z M12 4v4h4";
const ICON_TRASH = "M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13";
const ICON_REFRESH = "M20 11a8 8 0 10-2 6 M20 4v7h-7";
const ICON_SHARE = "M4 12v8h16v-8 M12 3v13 M7 8l5-5 5 5";
const ICON_SPARK = "M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z";
const ICON_CHECK = "M5 12l5 5 9-10";

const TABS: Choice[] = [
  { key: "clean", label: "Clean" },
  { key: "filter", label: "Filter" },
  { key: "dupes", label: "Duplicates and order" },
  { key: "format", label: "Add text" },
  { key: "split", label: "Split and join" },
];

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

function Btn(props: { label: string; icon: string; kind: string; disabled?: boolean; onClick: () => void }) {
  const cls = props.kind === "primary" ? "btn-primary" : props.kind === "secondary" ? "btn-secondary" : "btn-ghost";
  return (
    <button type="button" className={cls + " " + BTN} disabled={props.disabled} onClick={props.onClick}>
      <Svg d={props.icon} />
      {props.label}
    </button>
  );
}

function Stat(props: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-3" style={borderStyle}>
      <div className="text-xs opacity-70">{props.label}</div>
      <div className="text-lg font-semibold">{props.value}</div>
    </div>
  );
}

function ToggleChip(props: { label: string; on: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      className="chip min-h-11"
      aria-pressed={props.on}
      style={props.on ? activeStyle : borderStyle}
      onClick={props.onToggle}
    >
      {props.label}
    </button>
  );
}

function ChoiceRow(props: { label: string; choices: Choice[]; value: string; onPick: (key: string) => void }) {
  return (
    <div>
      <div className="mb-1 text-sm font-medium">{props.label}</div>
      <div className="flex flex-wrap gap-2">
        {props.choices.map((c) => (
          <button
            key={c.key}
            type="button"
            className="chip min-h-11"
            aria-pressed={props.value === c.key}
            style={props.value === c.key ? activeStyle : borderStyle}
            onClick={() => props.onPick(c.key)}
          >
            {c.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function Field(props: {
  label: string;
  value: string;
  placeholder?: string;
  numeric?: boolean;
  onChange: (v: string) => void;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium">{props.label}</span>
      <input
        className="input w-full"
        value={props.value}
        placeholder={props.placeholder}
        inputMode={props.numeric ? "numeric" : "text"}
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        onChange={(event) => props.onChange(event.target.value)}
      />
    </label>
  );
}

function Notice(props: { text: string; red?: boolean; onRefresh?: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-3 rounded-lg border p-3 text-sm"
      style={props.red ? redStyle : amberStyle}
    >
      <span className="min-w-0 flex-1">{props.text}</span>
      {props.onRefresh ? (
        <button type="button" className={"btn-secondary " + BTN} onClick={props.onRefresh}>
          Refresh page
        </button>
      ) : null}
    </div>
  );
}

async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    try {
      const area = document.createElement("textarea");
      area.value = value;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const done = document.execCommand("copy");
      area.remove();
      return done;
    } catch {
      return false;
    }
  }
}

function saveBlob(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 2000);
}

function pause(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    window.setTimeout(() => resolve(), ms);
  });
}

function readWithReader(file: File): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve(String(reader.result ?? ""));
    };
    reader.onerror = () => {
      reject(new Error("read failed"));
    };
    reader.readAsText(file);
  });
}

async function readFileText(file: File): Promise<string> {
  const waits = [0, 300, 900];
  for (let i = 0; i < waits.length; i += 1) {
    if (i > 0) await pause(waits[i] ?? 300);
    try {
      return await file.text();
    } catch {
      /* try the next way */
    }
    try {
      return await readWithReader(file);
    } catch {
      /* wait and retry */
    }
  }
  throw new Error("read failed");
}

export default function DuplicateLineRemoverTool() {
  const [text, setText] = useState("");
  const [options, setOptions] = useState(DEFAULT_OPTIONS);
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState("clean");
  const [result, setResult] = useState(emptyResult(0));
  const [busy, setBusy] = useState(false);
  const [slow, setSlow] = useState("");
  const [fatal, setFatal] = useState("");
  const [readError, setReadError] = useState("");
  const [notice, setNotice] = useState({ text: "", bad: false });
  const [fileKey, setFileKey] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [undoStack, setUndoStack] = useState([] as string[]);
  const [redoStack, setRedoStack] = useState([] as string[]);
  const [canShare, setCanShare] = useState(false);

  const workerRef = useRef(null as unknown as Worker);
  const runId = useRef(0);
  const textRef = useRef("");
  const noticeTimer = useRef(0);
  const resultRef = useRef(null as unknown as HTMLDivElement);
  const fileRef = useRef(null as unknown as HTMLInputElement);

  const lineCount = useMemo(() => quickLineCount(text), [text]);

  function killWorker() {
    const w = workerRef.current;
    if (w) {
      w.terminate();
    }
    workerRef.current = null as unknown as Worker;
  }

  function flash(message: string, bad?: boolean) {
    setNotice({ text: message, bad: bad === true });
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => {
      setNotice({ text: "", bad: false });
    }, 4200);
  }

  function setOpt(patch: Partial<LineOptions>) {
    setOptions((prev) => ({ ...prev, ...patch }));
  }

  function scrollToResult() {
    window.setTimeout(() => {
      const el = resultRef.current;
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 400);
  }

  function replaceText(next: string) {
    const current = textRef.current;
    if (next === current) return;
    setUndoStack((prev) => {
      const copy = prev.concat([current]);
      if (copy.length > HISTORY_MAX) copy.shift();
      return copy;
    });
    setRedoStack([]);
    setText(next);
  }

  useEffect(() => {
    textRef.current = text;
    return undefined;
  }, [text]);

  useEffect(() => {
    setCanShare(typeof navigator.share === "function");
    return () => {
      killWorker();
      window.clearTimeout(noticeTimer.current);
    };
  }, []);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(SETTINGS_KEY);
      if (saved) setOptions(mergeOptions(JSON.parse(saved)));
    } catch {
      /* storage not available */
    }
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(options));
    } catch {
      /* storage not available */
    }
    return undefined;
  }, [options, loaded]);

  useEffect(() => {
    if (!loaded) return undefined;
    runId.current += 1;
    const id = runId.current;
    killWorker();
    setSlow("");
    if (text === "") {
      setResult(emptyResult(id));
      setBusy(false);
      return undefined;
    }
    setBusy(true);
    let stopTimer = 0;
    const startTimer = window.setTimeout(() => {
      let worker = null as unknown as Worker;
      try {
        worker = new Worker(new URL("./line-tools.worker.ts", import.meta.url));
      } catch {
        setFatal("The background worker could not start in this browser. Refresh the page and try again.");
        setBusy(false);
        return;
      }
      workerRef.current = worker;
      stopTimer = window.setTimeout(() => {
        if (runId.current !== id) return;
        killWorker();
        setResult(emptyResult(id));
        setBusy(false);
        setSlow(
          "This took longer than " +
            String(TIMEOUT_MS / 1000) +
            " seconds, so it was stopped. Try a smaller list, or simplify the regex filter if you are using one."
        );
      }, TIMEOUT_MS);
      worker.onmessage = (event: MessageEvent) => {
        window.clearTimeout(stopTimer);
        if (runId.current !== id) return;
        setResult(event.data as LineResult);
        setBusy(false);
        setSlow("");
        setFatal("");
        killWorker();
      };
      worker.onerror = () => {
        window.clearTimeout(stopTimer);
        if (runId.current !== id) return;
        killWorker();
        setBusy(false);
        setFatal("The background worker stopped unexpectedly. Refresh the page and try again.");
      };
      worker.postMessage({ id: id, text: text, options: options });
    }, 250);
    return () => {
      window.clearTimeout(startTimer);
      window.clearTimeout(stopTimer);
      killWorker();
    };
  }, [text, options, loaded]);

  async function loadFile(file: File) {
    setReadError("");
    try {
      if (file.size > MAX_FILE_BYTES) {
        flash("That file is " + (file.size / 1048576).toFixed(1) + " MB. The limit is 10 MB for one file.", true);
        return;
      }
      const content = await readFileText(file);
      if (content.indexOf("\u0000") >= 0) {
        flash("That does not look like a plain text file.", true);
        return;
      }
      if (content.length > MAX_TEXT_CHARS) {
        flash("That file has more than " + formatNumber(MAX_TEXT_CHARS) + " characters. Split it into parts first.", true);
        return;
      }
      replaceText(content);
      flash("Loaded " + file.name + ".");
      scrollToResult();
    } catch {
      setReadError("This file could not be read. This sometimes happens with files from cloud storage. Refresh the page and pick the file again.");
    } finally {
      setFileKey((k) => k + 1);
    }
  }

  async function pasteText() {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip === "") {
        flash("The clipboard is empty.", true);
        return;
      }
      if (clip.length > MAX_TEXT_CHARS) {
        flash("That is more than " + formatNumber(MAX_TEXT_CHARS) + " characters. Paste a smaller part.", true);
        return;
      }
      replaceText(clip);
      flash("Pasted from the clipboard.");
      scrollToResult();
    } catch {
      flash("Your browser blocked pasting. Long-press in the box and choose Paste.", true);
    }
  }

  function loadExample() {
    replaceText(EXAMPLE_TEXT);
    flash("Example loaded.");
    scrollToResult();
  }

  function applyRecipe(key: string) {
    const recipe = RECIPES.find((r) => r.key === key);
    if (!recipe) return;
    setOptions({ ...DEFAULT_OPTIONS, ...recipe.patch });
    flash(recipe.label + " applied. Other options were reset first.");
    if (text !== "") scrollToResult();
  }

  async function copyResult() {
    const done = await copyText(result.output);
    flash(done ? "Result copied." : "Copy was blocked by the browser. Select the text and copy it by hand.", !done);
  }

  async function copyRemoved() {
    if (result.removedText === "") {
      flash("Nothing was removed in this run.", true);
      return;
    }
    const done = await copyText(result.removedText);
    flash(done ? "Removed lines copied." : "Copy was blocked by the browser.", !done);
  }

  function downloadResult() {
    saveBlob("list-result.txt", new Blob([result.output], { type: "text/plain;charset=utf-8" }));
    flash("Download started.");
  }

  async function shareResult() {
    if (typeof navigator.share !== "function") return;
    if (result.output.length > 100000) {
      flash("That is too long to share as text. Use Download instead.", true);
      return;
    }
    try {
      await navigator.share({ text: result.output });
    } catch {
      /* share was cancelled */
    }
  }

  function useResultAsList() {
    replaceText(result.output);
    flash("The result is now your list.");
  }

  function undo() {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1] ?? "";
    setUndoStack(undoStack.slice(0, undoStack.length - 1));
    setRedoStack(redoStack.concat([text]));
    setText(previous);
  }

  function redo() {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1] ?? "";
    setRedoStack(redoStack.slice(0, redoStack.length - 1));
    setUndoStack(undoStack.concat([text]));
    setText(next);
  }

  const canAct = result.ok && !busy && result.output !== "";
  const preview = result.output.length > PREVIEW_CHARS ? result.output.slice(0, PREVIEW_CHARS) : result.output;
  const tooLong = text.length > MAX_TEXT_CHARS;

  return (
    <div className="space-y-4 pb-4">
      <div
        className="card space-y-3 p-4"
        style={dragging ? activeStyle : undefined}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          const dropped = event.dataTransfer.files[0];
          if (dropped) void loadFile(dropped);
        }}
      >
        <h2 className="text-lg font-semibold">1. Your list</h2>
        <textarea
          className="input w-full font-mono text-sm"
          rows={9}
          style={{ minHeight: 200 }}
          value={text}
          placeholder="Paste your list here, one item per line. You can also drop a .txt file on this box."
          aria-label="Your list"
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          onChange={(event) => setText(event.target.value)}
        />
        <p className="text-sm opacity-80" aria-live="polite">
          {formatNumber(text.length)} characters, about {formatNumber(lineCount)} lines
        </p>
        {tooLong ? (
          <Notice
            text={"This is over the " + formatNumber(MAX_TEXT_CHARS) + " character limit, so nothing will run. Split it into parts first."}
          />
        ) : null}
        {readError !== "" ? <Notice red text={readError} onRefresh={() => window.location.reload()} /> : null}
        <div className="flex flex-wrap gap-2">
          <Btn label="Paste" icon={ICON_PASTE} kind="secondary" onClick={() => void pasteText()} />
          <Btn label="Open file" icon={ICON_FILE} kind="secondary" onClick={() => fileRef.current.click()} />
          <Btn label="Load example" icon={ICON_SPARK} kind="ghost" onClick={loadExample} />
          <Btn label="Clear" icon={ICON_TRASH} kind="ghost" disabled={text === ""} onClick={() => replaceText("")} />
        </div>
        <input
          key={fileKey}
          ref={fileRef}
          type="file"
          className="hidden"
          accept=".txt,.csv,.tsv,.log,.md,.json,.list,text/plain,text/csv"
          onChange={(event) => {
            const picked = event.target.files?.[0];
            if (picked) {
              void loadFile(picked);
            } else {
              setFileKey((k) => k + 1);
            }
          }}
        />
      </div>

      <div className="card space-y-3 p-4">
        <h2 className="text-lg font-semibold">2. Pick a recipe, or set your own options</h2>
        <p className="text-sm opacity-80">A recipe resets the other options first. The result below updates by itself.</p>
        <div className="flex flex-wrap gap-2">
          {RECIPES.map((r) => (
            <button
              key={r.key}
              type="button"
              className="chip min-h-11"
              style={borderStyle}
              onClick={() => applyRecipe(r.key)}
            >
              {r.label}
            </button>
          ))}
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Option groups">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              className="chip min-h-11 shrink-0 whitespace-nowrap"
              style={tab === t.key ? activeStyle : borderStyle}
              onClick={() => setTab(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "clean" ? (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <ToggleChip label="Trim spaces around each line" on={options.trim} onToggle={() => setOpt({ trim: !options.trim })} />
              <ToggleChip label="Squash repeated spaces" on={options.collapse} onToggle={() => setOpt({ collapse: !options.collapse })} />
              <ToggleChip label="Remove empty lines" on={options.dropEmpty} onToggle={() => setOpt({ dropEmpty: !options.dropEmpty })} />
            </div>
            <p className="text-sm opacity-80">A line with only spaces counts as empty.</p>
          </div>
        ) : null}

        {tab === "filter" ? (
          <div className="space-y-3">
            <ChoiceRow label="Filter" choices={FILTER_MODES} value={options.filterMode} onPick={(key) => setOpt({ filterMode: key })} />
            {options.filterMode !== "off" ? (
              <div className="space-y-3">
                <ChoiceRow label="Line" choices={FILTER_TYPES} value={options.filterType} onPick={(key) => setOpt({ filterType: key })} />
                <Field
                  label={options.filterType === "regex" ? "Regex pattern" : "Text to look for"}
                  value={options.filterText}
                  placeholder={options.filterType === "regex" ? "for example ^[a-c]" : "for example @gmail.com"}
                  onChange={(v) => setOpt({ filterText: v })}
                />
                <ToggleChip label="Match upper and lower case exactly" on={options.filterCase} onToggle={() => setOpt({ filterCase: !options.filterCase })} />
                {options.filterText === "" ? <p className="text-sm opacity-80">Type something to look for and the filter starts working.</p> : null}
              </div>
            ) : null}
          </div>
        ) : null}

        {tab === "dupes" ? (
          <div className="space-y-4">
            <ChoiceRow label="Duplicates" choices={DEDUPE_MODES} value={options.dedupe} onPick={(key) => setOpt({ dedupe: key })} />
            <ToggleChip
              label="Ignore upper and lower case when comparing"
              on={options.dedupeIgnoreCase}
              onToggle={() => setOpt({ dedupeIgnoreCase: !options.dedupeIgnoreCase })}
            />
            <ChoiceRow label="Order" choices={SORTS} value={options.sort} onPick={(key) => setOpt({ sort: key })} />
            <Field
              label="Keep only the first N lines (leave empty for all)"
              value={options.limit}
              numeric
              placeholder="for example 10"
              onChange={(v) => setOpt({ limit: v.replace(/[^0-9]/g, "") })}
            />
          </div>
        ) : null}

        {tab === "format" ? (
          <div className="space-y-3">
            <Field label="Add before each line" value={options.prefix} placeholder="for example - " onChange={(v) => setOpt({ prefix: v })} />
            <Field label="Add after each line" value={options.suffix} placeholder="for example ;" onChange={(v) => setOpt({ suffix: v })} />
            <div className="flex flex-wrap items-end gap-3">
              <ToggleChip label="Number the lines" on={options.numbering} onToggle={() => setOpt({ numbering: !options.numbering })} />
              {options.numbering ? (
                <div className="w-32">
                  <Field label="Start at" value={options.numberStart} numeric onChange={(v) => setOpt({ numberStart: v.replace(/[^0-9-]/g, "") })} />
                </div>
              ) : null}
            </div>
            <p className="text-sm opacity-80">Numbers go in front of everything else.</p>
          </div>
        ) : null}

        {tab === "split" ? (
          <div className="space-y-4">
            <ChoiceRow label="Your list is separated by" choices={IN_SEPS} value={options.inSep} onPick={(key) => setOpt({ inSep: key })} />
            {options.inSep === "custom" ? (
              <Field label="Custom separator (use \n for a line break, \t for a tab)" value={options.inCustom} onChange={(v) => setOpt({ inCustom: v })} />
            ) : null}
            <ChoiceRow label="Write the result separated by" choices={OUT_SEPS} value={options.outSep} onPick={(key) => setOpt({ outSep: key })} />
            {options.outSep === "custom" ? (
              <Field label="Custom separator (use \n for a line break, \t for a tab)" value={options.outCustom} onChange={(v) => setOpt({ outCustom: v })} />
            ) : null}
          </div>
        ) : null}
      </div>

      <div ref={resultRef} className="card space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">3. Result</h2>
          <span className="text-sm opacity-80" aria-live="polite">
            {busy ? "Updating..." : result.ok ? "Done in " + String(result.ms) + " ms" : ""}
          </span>
        </div>
        {result.error !== "" ? <Notice text={result.error} /> : null}
        {slow !== "" ? <Notice text={slow} /> : null}
        {fatal !== "" ? <Notice red text={fatal} onRefresh={() => window.location.reload()} /> : null}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Stat label="Lines in" value={formatNumber(result.inLines)} />
          <Stat label="Lines out" value={formatNumber(result.outLines)} />
          <Stat label="Empty lines removed" value={formatNumber(result.emptyRemoved)} />
          <Stat label="Filtered out" value={formatNumber(result.filteredOut)} />
          <Stat label="Removed by duplicate rule" value={formatNumber(result.dupRemoved)} />
          <Stat label="Cut by the line limit" value={formatNumber(result.limitedOut)} />
        </div>
        <textarea
          className="input w-full font-mono text-sm"
          rows={9}
          style={{ minHeight: 200 }}
          readOnly
          value={preview}
          aria-label="Result"
          placeholder="Your result appears here."
        />
        {result.output.length > PREVIEW_CHARS ? (
          <p className="text-sm opacity-80">
            Showing the first {formatNumber(PREVIEW_CHARS)} characters. Copy and Download give you the full result.
          </p>
        ) : null}
        {text !== "" && result.ok && result.output === "" ? (
          <p className="text-sm opacity-80">Every line was removed by your options. Try switching a filter or the duplicate rule off.</p>
        ) : null}
      </div>

      <div
        className="sticky bottom-0 z-10 rounded-xl border p-2"
        style={{ background: "rgba(128,128,128,0.2)", backdropFilter: "blur(10px)", borderColor: "rgba(128,128,128,0.35)" }}
      >
        <div role="status" aria-live="polite">
          {notice.text !== "" ? (
            <div className="mb-2 rounded-lg border px-3 py-2 text-sm" style={notice.bad ? amberStyle : activeStyle}>
              {notice.text}
            </div>
          ) : null}
        </div>
        <div className="flex gap-2 overflow-x-auto">
          <Btn label="Copy result" icon={ICON_COPY} kind="primary" disabled={!canAct} onClick={() => void copyResult()} />
          <Btn label="Download .txt" icon={ICON_DOWNLOAD} kind="secondary" disabled={!canAct} onClick={downloadResult} />
          <Btn label="Use as my list" icon={ICON_CHECK} kind="secondary" disabled={!canAct} onClick={useResultAsList} />
          <Btn label="Undo" icon={ICON_UNDO} kind="ghost" disabled={undoStack.length === 0} onClick={undo} />
          <Btn label="Redo" icon={ICON_REDO} kind="ghost" disabled={redoStack.length === 0} onClick={redo} />
          <Btn label="Copy removed lines" icon={ICON_COPY} kind="ghost" disabled={busy || result.removedText === ""} onClick={() => void copyRemoved()} />
          {canShare ? <Btn label="Share" icon={ICON_SHARE} kind="secondary" disabled={!canAct} onClick={() => void shareResult()} /> : null}
          <Btn
            label="Reset options"
            icon={ICON_REFRESH}
            kind="ghost"
            onClick={() => {
              setOptions({ ...DEFAULT_OPTIONS });
              flash("Options reset.");
            }}
          />
        </div>
      </div>

      <div className="card space-y-2 p-4">
        <h2 className="text-lg font-semibold">What this tool can do, and its limits</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>One run handles up to 5,000,000 characters and 500,000 lines. Text files up to 10 MB open, as UTF-8 plain text only.</li>
          <li>Options run in this order: split, clean, filter, duplicates, order, line limit, add text, numbers, join.</li>
          <li>Two lines are duplicates only if they match exactly. Apple and apple differ unless you ignore upper and lower case.</li>
          <li>Sorting follows your browser language rules. Natural sort puts file2 before file10.</li>
          <li>Count each line writes the count, a tab, then the line. Most repeated lines come first unless you pick another order.</li>
          <li>The regex filter uses JavaScript regex. A run that takes longer than 15 seconds is stopped.</li>
          <li>Your list is never uploaded or saved. Only your option choices are remembered in this browser.</li>
          <li>A phone reaches its memory limit sooner than a laptop, so very large lists may need to be done in parts.</li>
        </ul>
      </div>
    </div>
  );
}
