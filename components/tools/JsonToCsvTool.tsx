"use client";

import { useEffect, useRef, useState } from "react";
import {
  DEFAULT_SETTINGS,
  DELIMITERS,
  EXAMPLE_JSON,
  MAX_FILE_BYTES,
  MAX_PASTE_CHARS,
  PREVIEW_CHARS,
  SETTINGS_KEY,
  formatBytes,
  parseSettings,
} from "../../lib/json-csv-engine";
import type { ConvertResult, JsonCsvSettings } from "../../lib/json-csv-engine";

interface WorkerReply {
  type: string;
  result?: ConvertResult;
  message?: string;
}

export default function JsonToCsvTool() {
  const [input, setInput] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [settings, setSettings] = useState<JsonCsvSettings>({ ...DEFAULT_SETTINGS });
  const [result, setResult] = useState<ConvertResult[]>([]);
  const [error, setError] = useState("");
  const [running, setRunning] = useState(false);
  const [msg, setMsg] = useState("");
  const [dragOver, setDragOver] = useState(false);

  const workersRef = useRef<Worker[]>([]);
  const tokenRef = useRef(0);
  const loadedRef = useRef(false);
  const timerRef = useRef(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) setSettings(parseSettings(raw));
    } catch {
      /* storage blocked */
    }
    loadedRef.current = true;
    return undefined;
  }, []);

  useEffect(() => {
    if (!loadedRef.current) return undefined;
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      /* storage blocked */
    }
    return undefined;
  }, [settings]);

  useEffect(() => {
    return () => {
      tokenRef.current += 1;
      workersRef.current.forEach((w) => w.terminate());
      window.clearTimeout(timerRef.current);
    };
  }, []);

  function flash(text: string) {
    setMsg(text);
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setMsg(""), 2500);
  }

  function onInput(v: string) {
    if (v.length > MAX_PASTE_CHARS) {
      setError("That text is very long. Please save it as a .json file and use the file box above.");
      return;
    }
    setInput(v);
    setError("");
  }

  function addFiles(list: File[]) {
    const f = list[0];
    if (f === undefined) return;
    if (f.size > MAX_FILE_BYTES) {
      setError(f.name + " is " + formatBytes(f.size) + ". The limit is 50 MB per file.");
      return;
    }
    if (f.size <= 0) {
      setError(f.name + " is empty.");
      return;
    }
    setFiles([f]);
    setInput("");
    setResult([]);
    setError("");
  }

  function run() {
    if (running) return;
    const f = files[0];
    if (f === undefined && input.trim() === "") {
      setError("Paste some JSON or choose a file first.");
      return;
    }
    const made: Worker[] = [];
    try {
      made.push(new Worker(new URL("./json-csv.worker.ts", import.meta.url)));
    } catch {
      setError("Could not start the background worker in this browser.");
      return;
    }
    const worker = made[0];
    if (worker === undefined) {
      setError("Could not start the background worker in this browser.");
      return;
    }

    tokenRef.current += 1;
    const token = tokenRef.current;
    workersRef.current = [worker];
    setRunning(true);
    setError("");
    setResult([]);
    setMsg("");

    const finish = () => {
      worker.terminate();
      if (tokenRef.current === token) {
        workersRef.current = [];
        setRunning(false);
      }
    };

    worker.onmessage = (ev: MessageEvent) => {
      if (tokenRef.current !== token) return;
      const d = ev.data as WorkerReply;
      if (d.type === "done" && d.result !== undefined) {
        if (d.result.ok) {
          setResult([d.result]);
        } else {
          setError(d.result.error);
        }
      } else {
        setError(d.message ?? "Conversion failed.");
      }
      finish();
    };

    worker.onerror = () => {
      if (tokenRef.current !== token) return;
      setError("The browser ran out of memory or the worker stopped. Try a smaller file.");
      finish();
    };

    if (f === undefined) {
      worker.postMessage({ type: "convert", text: input, settings: settings });
    } else {
      worker.postMessage({ type: "convert", text: "", file: f, settings: settings });
    }
  }

  function cancelRun() {
    tokenRef.current += 1;
    workersRef.current.forEach((w) => w.terminate());
    workersRef.current = [];
    setRunning(false);
  }

  const res = result[0];

  async function copyCsv() {
    if (res === undefined) return;
    let ok = false;
    try {
      await navigator.clipboard.writeText(res.csv);
      ok = true;
    } catch {
      ok = false;
    }
    if (!ok) {
      try {
        const ta = document.createElement("textarea");
        ta.value = res.csv;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand("copy");
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }
    flash(ok ? "Copied" : "Copy failed. Use Download instead.");
  }

  function downloadCsv() {
    if (res === undefined) return;
    const f = files[0];
    const base = f === undefined ? "data" : f.name.replace(/\.[^.]*$/, "");
    const name = (base === "" ? "data" : base) + ".csv";
    const parts: BlobPart[] = settings.bom ? ["\ufeff", res.csv] : [res.csv];
    const blob = new Blob(parts, { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  const file = files[0];
  const preview = res === undefined ? "" : res.csv.length > PREVIEW_CHARS ? res.csv.slice(0, PREVIEW_CHARS) : res.csv;
  const previewCut = res !== undefined && res.csv.length > PREVIEW_CHARS;

  return (
    <div className="space-y-4">
      <div
        className={
          "card cursor-pointer border-2 border-dashed text-center transition " +
          (dragOver ? "border-blue-500 bg-blue-500/5" : "border-black/20 dark:border-white/20")
        }
        role="button"
        tabIndex={0}
        onClick={() => fileInputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          addFiles(Array.from(e.dataTransfer.files));
        }}
      >
        <p className="text-base font-semibold">Drop a .json file here, or tap to choose</p>
        <p className="mt-1 text-sm opacity-70">Up to 50 MB. Nothing is uploaded. Or paste JSON below.</p>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,.jsonl,.ndjson,.txt,application/json,text/plain"
          className="sr-only"
          onChange={(e) => {
            const fl = e.target.files;
            if (fl) addFiles(Array.from(fl));
            e.target.value = "";
          }}
        />
      </div>

      {file !== undefined ? (
        <div className="card flex items-center justify-between gap-3 text-sm">
          <span className="min-w-0 truncate">
            <strong>{file.name}</strong> ({formatBytes(file.size)})
          </span>
          <button
            type="button"
            className="btn-ghost"
            disabled={running}
            onClick={() => {
              setFiles([]);
              setResult([]);
            }}
          >
            Remove file
          </button>
        </div>
      ) : (
        <div className="card space-y-3">
          <label className="block text-sm font-semibold" htmlFor="j2c-in">
            Paste your JSON
          </label>
          <textarea
            id="j2c-in"
            className="input w-full font-mono text-xs"
            rows={10}
            value={input}
            spellCheck={false}
            placeholder={'[{"id": 1, "name": "Ayesha"}, {"id": 2, "name": "John"}]'}
            onChange={(e) => onInput(e.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setInput(EXAMPLE_JSON);
                setResult([]);
                setError("");
              }}
            >
              Load example
            </button>
            <button
              type="button"
              className="btn-ghost"
              disabled={input === ""}
              onClick={() => {
                setInput("");
                setResult([]);
                setError("");
              }}
            >
              Clear
            </button>
          </div>
        </div>
      )}

      <div className="card space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-semibold" htmlFor="j2c-d">
              Delimiter
            </label>
            <select
              id="j2c-d"
              className="input"
              value={settings.delimiter}
              onChange={(e) => setSettings((p) => ({ ...p, delimiter: e.target.value }))}
            >
              {DELIMITERS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs opacity-70">Use semicolon if your Excel expects it (common in Europe).</p>
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold" htmlFor="j2c-a">
              Lists inside a record
            </label>
            <select
              id="j2c-a"
              className="input"
              value={settings.arrays}
              onChange={(e) => setSettings((p) => ({ ...p, arrays: e.target.value }))}
            >
              <option value="join">Join simple lists with semicolons</option>
              <option value="json">Always keep as JSON text</option>
            </select>
          </div>
        </div>

        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            className="mt-1"
            checked={settings.header}
            onChange={(e) => setSettings((p) => ({ ...p, header: e.target.checked }))}
          />
          <span>Add a header row with column names</span>
        </label>
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            className="mt-1"
            checked={settings.flatten}
            onChange={(e) => setSettings((p) => ({ ...p, flatten: e.target.checked }))}
          />
          <span>Flatten nested objects into columns like address.city</span>
        </label>
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            className="mt-1"
            checked={settings.quoteAll}
            onChange={(e) => setSettings((p) => ({ ...p, quoteAll: e.target.checked }))}
          />
          <span>Put quotes around every value</span>
        </label>
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            className="mt-1"
            checked={settings.safeFormulas}
            onChange={(e) => setSettings((p) => ({ ...p, safeFormulas: e.target.checked }))}
          />
          <span>Protect against spreadsheet formulas (adds a leading apostrophe to text starting with = + - or @)</span>
        </label>
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            className="mt-1"
            checked={settings.bom}
            onChange={(e) => setSettings((p) => ({ ...p, bom: e.target.checked }))}
          />
          <span>Add a UTF-8 marker to the downloaded file (helps Excel show accents and Urdu correctly)</span>
        </label>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn-primary"
          disabled={running || (file === undefined && input.trim() === "")}
          onClick={run}
        >
          {running ? "Converting..." : "Convert to CSV"}
        </button>
        {running ? (
          <button type="button" className="btn-secondary" onClick={cancelRun}>
            Cancel
          </button>
        ) : null}
      </div>

      {error !== "" ? (
        <div className="card text-sm text-red-600" role="alert">
          {error}
        </div>
      ) : null}

      {res !== undefined ? (
        <div className="card space-y-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <span className="font-semibold">{res.rows.toLocaleString("en-US")} rows</span>
            <span className="opacity-70">{res.cols.toLocaleString("en-US")} columns</span>
            <span className="opacity-70">{formatBytes(res.csv.length)}</span>
          </div>
          <textarea
            className="input w-full font-mono text-xs"
            rows={12}
            readOnly
            spellCheck={false}
            value={preview}
            onFocus={(e) => e.currentTarget.select()}
          />
          {previewCut ? (
            <p className="text-xs text-amber-700" role="status">
              Showing the first {PREVIEW_CHARS.toLocaleString("en-US")} characters only. Copy and Download give the
              full CSV.
            </p>
          ) : null}
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="btn-primary" onClick={downloadCsv}>
              Download .csv
            </button>
            <button type="button" className="btn-secondary" onClick={copyCsv}>
              Copy CSV
            </button>
            <span className="text-sm" role="status">
              {msg}
            </span>
          </div>
          {res.notes.length > 0 ? (
            <ul className="list-disc space-y-1 pl-5 text-xs text-amber-700">
              {res.notes.map((m, idx) => (
                <li key={idx}>{m}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      <p className="text-xs opacity-70">
        Your data is converted inside your browser and never leaves this device.
      </p>
    </div>
  );
}
