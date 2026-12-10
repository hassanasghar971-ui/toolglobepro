"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  EXAMPLE_PATTERN,
  EXAMPLE_REPLACEMENT,
  EXAMPLE_TEXT,
  FLAG_DEFS,
  HIGHLIGHT_LIMIT,
  MAX_FILE_BYTES,
  MAX_MATCHES,
  MAX_PATTERN_CHARS,
  MAX_REPLACE_CHARS,
  MAX_TEXT_CHARS,
  PRESETS,
  QUICK_TOKENS,
  TIMEOUT_MS,
  buildSegments,
  cleanFlags,
  clipText,
  codeSnippet,
  emptyResult,
  explainPattern,
  formatNumber,
  matchesCsv,
  matchesJson,
  matchesText,
  prepareTemplate,
  splitLines,
  toggleFlag,
  validatePattern,
} from "../../lib/regex-tester-engine";
import type { Preset, RunResult } from "../../lib/regex-tester-engine";

const ICON_COPY = "M9 9h10v10H9z M5 15V5h10";
const ICON_DOWNLOAD = "M12 4v11 M7 11l5 5 5-5 M5 20h14";
const ICON_UPLOAD = "M12 16V5 M7 9l5-5 5 5 M5 20h14";
const ICON_TRASH = "M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13";
const ICON_PASTE = "M9 4h6v3H9z M7 6H5v14h14V6h-2";
const ICON_SHARE = "M12 16V4 M8 8l4-4 4 4 M5 12v8h14v-8";
const ICON_SPARK = "M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z";
const ICON_REFRESH = "M20 11a8 8 0 0 0-14-4 M4 4v4h4 M4 13a8 8 0 0 0 14 4 M20 20v-4h-4";
const ICON_SWAP = "M7 7h12 M15 3l4 4-4 4 M17 17H5 M9 13l-4 4 4 4";

const BTN = "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const amberStyle = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const redStyle = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };
const markA = { background: "rgba(34,197,94,0.35)", color: "inherit", borderRadius: "3px" };
const markB = { background: "rgba(59,130,246,0.35)", color: "inherit", borderRadius: "3px" };
const preWrap = { whiteSpace: "pre-wrap" as const, overflowWrap: "anywhere" as const };

function Svg(props: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={props.d} />
    </svg>
  );
}

function Chip(props: { label: string; active: boolean; onClick: () => void; title?: string }) {
  return (
    <button type="button" className="chip min-h-11" aria-pressed={props.active} title={props.title} style={props.active ? activeStyle : borderStyle} onClick={props.onClick}>
      {props.label}
    </button>
  );
}

function Btn(props: { label: string; icon: string; kind: string; disabled?: boolean; onClick: () => void }) {
  const cls = props.kind === "primary" ? "btn-primary" : props.kind === "ghost" ? "btn-ghost" : "btn-secondary";
  return (
    <button type="button" className={BTN + " " + cls} disabled={props.disabled === true} onClick={props.onClick}>
      <Svg d={props.icon} />
      <span>{props.label}</span>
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

function pause(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    window.setTimeout(() => {
      resolve();
    }, ms);
  });
}

function readWithReader(file: File): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve(typeof reader.result === "string" ? reader.result : "");
    };
    reader.onerror = () => {
      reject(new Error("read failed"));
    };
    reader.readAsText(file);
  });
}

async function readTextFile(file: File): Promise<string> {
  const waits = [0, 300, 900];
  for (let pass = 0; pass < waits.length; pass += 1) {
    await pause(waits[pass] ?? 0);
    try {
      const direct = await file.text();
      return direct;
    } catch {
      /* try the reader next */
    }
    try {
      const viaReader = await readWithReader(file);
      return viaReader;
    } catch {
      /* wait and retry */
    }
  }
  throw new Error("The file could not be read.");
}

async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    /* fall back below */
  }
  try {
    const box = document.createElement("textarea");
    box.value = value;
    box.setAttribute("readonly", "");
    box.style.position = "fixed";
    box.style.opacity = "0";
    document.body.appendChild(box);
    box.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(box);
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
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 2000);
}

export default function RegexTesterTool() {
  const [pattern, setPattern] = useState("");
  const [flags, setFlags] = useState("g");
  const [text, setText] = useState("");
  const [replacement, setReplacement] = useState("");
  const [mode, setMode] = useState("matches");
  const [escapes, setEscapes] = useState(true);
  const [wholeLine, setWholeLine] = useState(false);
  const [result, setResult] = useState(emptyResult(0));
  const [running, setRunning] = useState(false);
  const [slow, setSlow] = useState(false);
  const [fatal, setFatal] = useState("");
  const [panel, setPanel] = useState("");
  const [codeKind, setCodeKind] = useState("javascript");
  const [presetNote, setPresetNote] = useState("");
  const [matchShow, setMatchShow] = useState(50);
  const [lineShow, setLineShow] = useState(100);
  const [lineFilter, setLineFilter] = useState("all");
  const [notice, setNotice] = useState({ text: "", bad: false });
  const [readError, setReadError] = useState(false);
  const [fileKey, setFileKey] = useState(0);
  const [armed, setArmed] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const workerRef = useRef(null as unknown as Worker);
  const patRef = useRef(null as unknown as HTMLTextAreaElement);
  const fileRef = useRef(null as unknown as HTMLInputElement);
  const timerRef = useRef(0);
  const timeoutRef = useRef(0);
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);
  const seqRef = useRef(0);
  const runningRef = useRef(false);

  const patternError = validatePattern(pattern, flags);
  const ready = pattern !== "" && patternError === "" && text !== "";
  const fresh = result.mode === mode;

  function flash(message: string, bad?: boolean) {
    setNotice({ text: message, bad: bad === true });
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => {
      setNotice({ text: "", bad: false });
    }, 4200);
  }

  function killWorker() {
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null as unknown as Worker;
    }
  }

  function getWorker(): Worker {
    if (!workerRef.current) {
      const w = new Worker(new URL("./regex-test.worker.ts", import.meta.url));
      w.onmessage = (event: MessageEvent) => {
        const res = event.data as RunResult;
        if (res.id !== seqRef.current) return;
        window.clearTimeout(timeoutRef.current);
        runningRef.current = false;
        setRunning(false);
        setResult(res);
      };
      w.onerror = () => {
        window.clearTimeout(timeoutRef.current);
        runningRef.current = false;
        setRunning(false);
        setFatal("The background checker stopped unexpectedly. Edit the pattern to try again.");
        killWorker();
      };
      workerRef.current = w;
    }
    return workerRef.current;
  }

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("tgp-regex-settings");
      if (raw) {
        const data = JSON.parse(raw) as { [key: string]: unknown };
        if (typeof data.pattern === "string") setPattern(data.pattern.slice(0, MAX_PATTERN_CHARS));
        if (typeof data.flags === "string") setFlags(cleanFlags(data.flags));
        if (typeof data.replacement === "string") setReplacement(data.replacement.slice(0, MAX_REPLACE_CHARS));
        if (typeof data.mode === "string" && ["matches", "replace", "lines"].includes(data.mode)) setMode(data.mode);
        if (typeof data.escapes === "boolean") setEscapes(data.escapes);
        if (typeof data.wholeLine === "boolean") setWholeLine(data.wholeLine);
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
      window.localStorage.setItem("tgp-regex-settings", JSON.stringify({ pattern, flags, replacement, mode, escapes, wholeLine }));
    } catch {
      /* storage may be blocked */
    }
    return undefined;
  }, [loaded, pattern, flags, replacement, mode, escapes, wholeLine]);

  useEffect(() => {
    window.clearTimeout(timerRef.current);
    setMatchShow(50);
    setLineShow(100);
    const idle = pattern === "" ? true : patternError !== "" ? true : text === "";
    if (idle) {
      window.clearTimeout(timeoutRef.current);
      if (runningRef.current) {
        killWorker();
        runningRef.current = false;
      }
      seqRef.current += 1;
      setRunning(false);
      setSlow(false);
      setFatal("");
      setResult(emptyResult(seqRef.current));
      return undefined;
    }
    timerRef.current = window.setTimeout(() => {
      seqRef.current += 1;
      const id = seqRef.current;
      if (runningRef.current) killWorker();
      runningRef.current = true;
      setRunning(true);
      setSlow(false);
      setFatal("");
      const request = { id, mode, pattern, flags, text, replacement, escapes, wholeLine };
      try {
        getWorker().postMessage(request);
      } catch {
        runningRef.current = false;
        setRunning(false);
        setFatal("Your browser could not start the background checker. Try an up-to-date Chrome, Firefox, Edge or Safari.");
        return;
      }
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = window.setTimeout(() => {
        if (seqRef.current !== id) return;
        killWorker();
        runningRef.current = false;
        setRunning(false);
        setSlow(true);
        setResult(emptyResult(id));
      }, TIMEOUT_MS);
    }, 250);
    return () => {
      window.clearTimeout(timerRef.current);
    };
  }, [pattern, flags, text, replacement, mode, escapes, wholeLine, patternError]);

  useEffect(() => {
    return () => {
      window.clearTimeout(timerRef.current);
      window.clearTimeout(timeoutRef.current);
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
      if (workerRef.current) {
        workerRef.current.terminate();
      }
    };
  }, []);

  const lineTotal = useMemo(() => (text === "" ? 0 : text.split("\n").length), [text]);
  const lines = useMemo(() => (mode === "lines" ? splitLines(text) : []), [mode, text]);
  const segments = useMemo(
    () => (mode === "matches" && fresh ? buildSegments(text, result.matches, HIGHLIGHT_LIMIT) : []),
    [mode, fresh, text, result],
  );
  const explainRows = useMemo(() => (panel === "explain" ? explainPattern(pattern) : []), [panel, pattern]);

  const matches = result.matches;
  const countLabel = result.truncated ? formatNumber(MAX_MATCHES) + "+" : formatNumber(result.total);
  const okLines = [] as string[];
  const badLines = [] as string[];
  const lineRows = [] as { n: number; text: string; ok: boolean }[];
  let filteredCount = 0;
  if (mode === "lines" && fresh && result.error === "") {
    for (let k = 0; k < result.lineCount; k += 1) {
      const line = lines[k] ?? "";
      const ok = result.lineOk[k] === true;
      if (ok) {
        okLines.push(line);
      } else {
        badLines.push(line);
      }
      const want = lineFilter === "all" ? true : lineFilter === "ok" ? ok : !ok;
      if (want) {
        filteredCount += 1;
        if (lineRows.length < lineShow) lineRows.push({ n: k + 1, text: line, ok });
      }
    }
  }

  const hasMatches = fresh && result.error === "" && mode === "matches" && matches.length > 0;
  const hasReplaceOut = fresh && result.error === "" && mode === "replace";
  const hasLines = fresh && result.error === "" && mode === "lines";

  function togglePanel(name: string) {
    setPanel(panel === name ? "" : name);
  }

  function insertToken(token: string, back: number) {
    const el = patRef.current;
    const start = el ? el.selectionStart : pattern.length;
    const end = el ? el.selectionEnd : pattern.length;
    const next = pattern.slice(0, start) + token + pattern.slice(end);
    if (next.length > MAX_PATTERN_CHARS) {
      flash("The pattern would be too long.", true);
      return;
    }
    setPattern(next);
    const caret = start + token.length - back;
    window.setTimeout(() => {
      const box = patRef.current;
      if (box) {
        box.focus();
        box.setSelectionRange(caret, caret);
      }
    }, 0);
  }

  function applyPreset(p: Preset) {
    setPattern(p.pattern);
    setFlags(p.flags);
    setReplacement(p.replacement);
    setEscapes(true);
    setMode(p.mode);
    if (text.trim() === "") setText(p.sample);
    setPresetNote(p.note);
    flash(p.name + " loaded.");
  }

  function loadExample() {
    setPattern(EXAMPLE_PATTERN);
    setFlags("g");
    setReplacement(EXAMPLE_REPLACEMENT);
    setEscapes(true);
    setText(EXAMPLE_TEXT);
    setMode("matches");
    setPanel("");
    flash("Example loaded: 3 email addresses should light up.");
  }

  async function doCopy(value: string, label: string) {
    if (value === "") {
      flash("Nothing to copy yet.", true);
      return;
    }
    const ok = await copyText(value);
    flash(ok ? label + " copied." : "Copy was blocked by the browser. Select the text and copy it by hand.", !ok);
  }

  async function shareValue(value: string) {
    if (value === "") {
      flash("Nothing to share yet.", true);
      return;
    }
    try {
      await navigator.share({ title: "Regex tester result", text: value.slice(0, 20000) });
    } catch {
      /* cancelled */
    }
  }

  function downloadText(name: string, content: string) {
    if (content === "") {
      flash("Nothing to download yet.", true);
      return;
    }
    saveBlob(name, new Blob([content], { type: "text/plain;charset=utf-8" }));
    flash("Saved " + name + ".");
  }

  function downloadCsv() {
    if (!hasMatches) {
      flash("There are no matches to download yet.", true);
      return;
    }
    saveBlob("regex-matches.csv", new Blob([matchesCsv(matches)], { type: "text/csv;charset=utf-8" }));
    flash("Saved regex-matches.csv.");
  }

  function useResultAsText() {
    if (!hasReplaceOut) {
      flash("Run a replace first.", true);
      return;
    }
    if (result.replaced.length > MAX_TEXT_CHARS) {
      flash("The result is longer than the text limit.", true);
      return;
    }
    setText(result.replaced);
    flash("The result is now your text. You can run another replace on it.");
  }

  async function pasteText() {
    try {
      const value = await navigator.clipboard.readText();
      if (value === "") {
        flash("The clipboard is empty.", true);
        return;
      }
      if (value.length > MAX_TEXT_CHARS) {
        flash("That text has " + formatNumber(value.length) + " characters. The limit is " + formatNumber(MAX_TEXT_CHARS) + ".", true);
        return;
      }
      setText(value);
      flash("Pasted " + formatNumber(value.length) + " characters.");
    } catch {
      flash("Your browser did not allow reading the clipboard. Long-press in the text box and choose Paste.", true);
    }
  }

  async function loadFile(file: File) {
    setReadError(false);
    if (file.size > MAX_FILE_BYTES) {
      flash("That file is " + (file.size / 1048576).toFixed(1) + " MB. Text files up to 2 MB can be opened.", true);
      return;
    }
    try {
      const value = await readTextFile(file);
      if (value.length > MAX_TEXT_CHARS) {
        flash("That file has " + formatNumber(value.length) + " characters. The limit is " + formatNumber(MAX_TEXT_CHARS) + ".", true);
        return;
      }
      if (value.indexOf("\u0000") !== -1) {
        flash("That looks like a binary file, not text.", true);
        return;
      }
      setText(value);
      flash("Opened " + file.name + " (" + formatNumber(value.length) + " characters).");
    } catch {
      setReadError(true);
    }
  }

  function resetAll() {
    if (!armed) {
      setArmed(true);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => {
        setArmed(false);
      }, 5000);
      flash("Tap Reset everything again within 5 seconds to confirm.");
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    setPattern("");
    setFlags("g");
    setText("");
    setReplacement("");
    setMode("matches");
    setEscapes(true);
    setWholeLine(false);
    setPanel("");
    setPresetNote("");
    flash("Everything was cleared.");
  }

  const prepared = prepareTemplate(replacement, escapes);
  const snippet = panel === "code" ? codeSnippet(codeKind, pattern, flags, prepared, mode) : "";
  const replaceHasOut = hasReplaceOut ? result.replaced : "";

  return (
    <div className="space-y-4">
      <section className="card space-y-3 p-4">
        <h2 className="text-base font-semibold">1. Your pattern</h2>
        <p className="text-sm opacity-80">Type the pattern only, without the slashes. Matches update as you type. Not sure where to start? Open Presets.</p>
        <textarea
          ref={patRef}
          className="input w-full font-mono text-sm"
          rows={2}
          value={pattern}
          maxLength={MAX_PATTERN_CHARS}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          placeholder={"Example: \\d+ or [\\w.]+@example\\.com"}
          aria-label="Regular expression pattern"
          onChange={(event) => setPattern(event.target.value)}
        />
        <div className="flex flex-wrap gap-2">
          {FLAG_DEFS.map((def) => (
            <Chip key={def.id} label={def.id + " " + def.name} title={def.hint} active={flags.includes(def.id)} onClick={() => setFlags(toggleFlag(flags, def.id))} />
          ))}
        </div>
        {patternError !== "" ? (
          <div role="alert" className="rounded-lg border p-3 text-sm" style={amberStyle}>
            {"This pattern has a problem: " + patternError}
          </div>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Chip label="Presets" active={panel === "presets"} onClick={() => togglePanel("presets")} />
          <Chip label="Insert token" active={panel === "tokens"} onClick={() => togglePanel("tokens")} />
          <Chip label="Explain" active={panel === "explain"} onClick={() => togglePanel("explain")} />
          <Chip label="Get code" active={panel === "code"} onClick={() => togglePanel("code")} />
        </div>
        <div className="flex flex-wrap gap-2">
          <Btn label="Copy pattern" icon={ICON_COPY} kind="secondary" disabled={pattern === ""} onClick={() => void doCopy(pattern, "Pattern")} />
          <Btn label="Clear pattern" icon={ICON_TRASH} kind="ghost" disabled={pattern === ""} onClick={() => setPattern("")} />
        </div>

        {panel === "presets" ? (
          <div className="space-y-2 rounded-lg border p-3" style={borderStyle}>
            <div className="text-sm font-semibold">Start from a preset</div>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p) => (
                <Chip key={p.id} label={p.name} active={false} onClick={() => applyPreset(p)} />
              ))}
            </div>
            {presetNote !== "" ? <p className="text-sm opacity-80">{presetNote}</p> : null}
          </div>
        ) : null}

        {panel === "tokens" ? (
          <div className="space-y-2 rounded-lg border p-3" style={borderStyle}>
            <div className="text-sm font-semibold">Tap to insert at the cursor</div>
            <div className="flex flex-wrap gap-2">
              {QUICK_TOKENS.map((tok) => (
                <Chip key={tok.label} label={tok.label} active={false} onClick={() => insertToken(tok.text, tok.back)} />
              ))}
            </div>
          </div>
        ) : null}

        {panel === "explain" ? (
          <div className="space-y-2 rounded-lg border p-3" style={borderStyle}>
            <div className="text-sm font-semibold">Your pattern in plain English</div>
            {pattern === "" ? (
              <p className="text-sm opacity-80">Type a pattern above and it will be explained here, piece by piece.</p>
            ) : (
              <ul className="space-y-1 text-sm">
                {explainRows.map((row, k) => (
                  <li key={k} className="flex flex-wrap gap-x-3">
                    <code className="font-mono font-semibold" style={preWrap}>{row.token}</code>
                    <span className="opacity-90">{row.meaning}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="text-xs opacity-70">This is a basic explainer. It covers the common parts of JavaScript patterns.</p>
          </div>
        ) : null}

        {panel === "code" ? (
          <div className="space-y-2 rounded-lg border p-3" style={borderStyle}>
            <div className="flex flex-wrap gap-2">
              <Chip label="JavaScript" active={codeKind === "javascript"} onClick={() => setCodeKind("javascript")} />
              <Chip label="Python" active={codeKind === "python"} onClick={() => setCodeKind("python")} />
            </div>
            {pattern === "" ? (
              <p className="text-sm opacity-80">Type a pattern first and the code will appear here.</p>
            ) : (
              <pre className="max-h-60 overflow-auto rounded-lg border p-3 font-mono text-xs" style={{ ...borderStyle, ...preWrap }}>{snippet}</pre>
            )}
            <Btn label="Copy code" icon={ICON_COPY} kind="secondary" disabled={pattern === ""} onClick={() => void doCopy(snippet, "Code")} />
            <p className="text-xs opacity-70">Pattern syntax differs a little between languages. Test the code in your own project.</p>
          </div>
        ) : null}
      </section>

      <section
        className="card space-y-3 p-4"
        onDragOver={(event) => {
          event.preventDefault();
        }}
        onDrop={(event) => {
          event.preventDefault();
          const f = event.dataTransfer.files[0];
          if (f) {
            void loadFile(f);
          }
        }}
      >
        <h2 className="text-base font-semibold">2. Your text</h2>
        <p className="text-sm opacity-80">Paste text, open a text file, or drop a file here. Your text stays on this device.</p>
        <textarea
          className="input w-full font-mono text-sm"
          rows={8}
          value={text}
          maxLength={MAX_TEXT_CHARS}
          spellCheck={false}
          placeholder="Paste the text you want to test here"
          aria-label="Text to test"
          onChange={(event) => setText(event.target.value)}
        />
        <div className="text-xs opacity-70">{formatNumber(text.length) + " characters, " + formatNumber(lineTotal) + " lines"}</div>
        <div className="flex flex-wrap gap-2">
          <Btn label="Paste" icon={ICON_PASTE} kind="secondary" onClick={() => void pasteText()} />
          <Btn label="Open file" icon={ICON_UPLOAD} kind="secondary" onClick={() => fileRef.current.click()} />
          <Btn label="Load example" icon={ICON_SPARK} kind="primary" onClick={loadExample} />
          <Btn label="Clear text" icon={ICON_TRASH} kind="ghost" disabled={text === ""} onClick={() => setText("")} />
        </div>
        <input
          key={fileKey}
          ref={fileRef}
          type="file"
          className="sr-only"
          accept=".txt,.csv,.tsv,.log,.json,.md,.html,.xml,.js,.css,text/plain"
          aria-label="Open a text file"
          onChange={(event) => {
            const f = event.target.files ? event.target.files[0] : undefined;
            if (f) {
              void loadFile(f);
            }
            setFileKey((k) => k + 1);
          }}
        />
        {readError ? (
          <div role="alert" className="space-y-2 rounded-lg border p-3 text-sm" style={redStyle}>
            <div>That file could not be read. This sometimes happens with files from cloud apps on Android. Refresh the page and pick the file again.</div>
            <Btn label="Refresh page" icon={ICON_REFRESH} kind="secondary" onClick={() => window.location.reload()} />
          </div>
        ) : null}
      </section>

      <section className="card space-y-3 p-4">
        <h2 className="text-base font-semibold">3. Results</h2>
        <div className="flex flex-wrap gap-2">
          <Chip label="Matches" active={mode === "matches"} onClick={() => setMode("matches")} />
          <Chip label="Replace" active={mode === "replace"} onClick={() => setMode("replace")} />
          <Chip label="Check lines" active={mode === "lines"} onClick={() => setMode("lines")} />
        </div>

        {mode === "replace" ? (
          <div className="space-y-2">
            <label className="text-sm font-semibold" htmlFor="regex-replacement">Replace with</label>
            <textarea
              id="regex-replacement"
              className="input w-full font-mono text-sm"
              rows={2}
              value={replacement}
              maxLength={MAX_REPLACE_CHARS}
              spellCheck={false}
              placeholder="Leave empty to delete every match"
              onChange={(event) => setReplacement(event.target.value)}
            />
            <p className="text-xs opacity-70">{"Use $1, $2 or $<name> for groups and $& for the whole match."}</p>
            <Chip label={"Read \\n and \\t as line break and tab"} active={escapes} onClick={() => setEscapes(!escapes)} />
          </div>
        ) : null}

        {mode === "lines" ? (
          <div className="space-y-2">
            <p className="text-sm opacity-80">Each line of your text is tested on its own, which is handy for checking a list of emails, codes or numbers.</p>
            <Chip label="The whole line must match" active={wholeLine} onClick={() => setWholeLine(!wholeLine)} />
          </div>
        ) : null}

        {!ready ? (
          <div className="rounded-lg border p-3 text-sm" style={borderStyle}>
            {pattern === ""
              ? "Type a pattern or pick a preset to begin."
              : patternError !== ""
                ? "Fix the pattern problem above and the results will appear here."
                : "Add some text to test, or tap Load example."}
          </div>
        ) : slow ? (
          <div role="alert" className="rounded-lg border p-3 text-sm" style={amberStyle}>
            {"This pattern is taking too long, so the test was stopped after " + TIMEOUT_MS / 1000 + " seconds. That usually means catastrophic backtracking: nested repeats such as (a+)+ try a huge number of ways to match. Simplify the pattern, make the repeats more specific, or test on shorter text. Your page was never frozen."}
          </div>
        ) : fatal !== "" ? (
          <div role="alert" className="rounded-lg border p-3 text-sm" style={redStyle}>{fatal}</div>
        ) : fresh && result.error !== "" ? (
          <div role="alert" className="rounded-lg border p-3 text-sm" style={amberStyle}>{result.error}</div>
        ) : !fresh ? (
          <div className="rounded-lg border p-3 text-sm" style={borderStyle}>{running ? "Checking..." : "Getting results ready..."}</div>
        ) : mode === "matches" ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Stat label="Matches" value={countLabel} />
              <Stat label="Time" value={result.ms + " ms"} />
              <Stat label="Empty matches" value={formatNumber(result.emptyMatches)} />
              <Stat label="Showing" value={formatNumber(Math.min(matchShow, matches.length))} />
            </div>
            {!flags.includes("g") ? <p className="text-xs opacity-70">Global is off, so only the first match is shown, just like in code.</p> : null}
            {result.truncated ? <p className="text-xs opacity-70">{"Only the first " + formatNumber(MAX_MATCHES) + " matches are kept. Make the pattern more specific to see the rest."}</p> : null}
            <div>
              <div className="mb-1 text-sm font-semibold">Highlighted text</div>
              <div className="max-h-72 overflow-auto rounded-lg border p-3 font-mono text-sm" style={{ ...borderStyle, ...preWrap }}>
                {segments.map((seg, k) =>
                  seg.hit ? (
                    <mark key={k} style={seg.n % 2 === 0 ? markA : markB}>{seg.text}</mark>
                  ) : (
                    <span key={k}>{seg.text}</span>
                  ),
                )}
              </div>
              {text.length > HIGHLIGHT_LIMIT ? <p className="mt-1 text-xs opacity-70">{"Only the first " + formatNumber(HIGHLIGHT_LIMIT) + " characters are highlighted here. All matches are still counted and listed."}</p> : null}
            </div>
            {matches.length === 0 ? (
              <div className="rounded-lg border p-3 text-sm" style={borderStyle}>No matches. Check the flags, or open Explain to see how the pattern reads.</div>
            ) : (
              <ul className="space-y-2">
                {matches.slice(0, matchShow).map((item) => (
                  <li key={item.n} className="rounded-lg border p-3 text-sm" style={borderStyle}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs opacity-70">{"Match " + item.n + " - line " + item.line + ", column " + item.col}</div>
                        <code className="block font-mono" style={preWrap}>{item.text === "" ? "(empty match)" : clipText(item.text, 300)}</code>
                      </div>
                      <button type="button" className="btn-ghost inline-flex min-h-11 shrink-0 items-center" onClick={() => void doCopy(item.text, "Match")}>Copy</button>
                    </div>
                    {item.groups.length > 0 ? (
                      <div className="mt-2 space-y-1 text-xs">
                        {item.groups.map((g) => (
                          <div key={g.name}>
                            <span className="opacity-70">{"Group " + g.name + ": "}</span>
                            <code style={preWrap}>{g.set ? clipText(g.value, 300) : "(did not take part)"}</code>
                          </div>
                        ))}
                      </div>
                    ) : null}
                    {item.named.length > 0 ? (
                      <div className="mt-2 space-y-1 text-xs">
                        {item.named.map((g) => (
                          <div key={g.name}>
                            <span className="opacity-70">{"Named " + g.name + ": "}</span>
                            <code style={preWrap}>{g.set ? clipText(g.value, 300) : "(did not take part)"}</code>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
            {matches.length > matchShow ? (
              <button type="button" className={BTN + " btn-secondary"} onClick={() => setMatchShow(matchShow + 50)}>Show 50 more</button>
            ) : null}
          </div>
        ) : mode === "replace" ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Stat label="Replaced" value={formatNumber(result.replacedCount)} />
              <Stat label="Time" value={result.ms + " ms"} />
              <Stat label="Result length" value={formatNumber(result.replaced.length)} />
              <Stat label="Original length" value={formatNumber(text.length)} />
            </div>
            {!flags.includes("g") ? <p className="text-xs opacity-70">Global is off, so only the first match is replaced.</p> : null}
            <div>
              <div className="mb-1 text-sm font-semibold">Result</div>
              <div className="max-h-72 overflow-auto rounded-lg border p-3 font-mono text-sm" style={{ ...borderStyle, ...preWrap }}>
                {result.replaced === "" ? "(the result is empty)" : result.replaced.length > HIGHLIGHT_LIMIT ? result.replaced.slice(0, HIGHLIGHT_LIMIT) : result.replaced}
              </div>
              {result.replaced.length > HIGHLIGHT_LIMIT ? <p className="mt-1 text-xs opacity-70">The preview shows the start only. Copy or Download gives you the whole result.</p> : null}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Stat label="Lines checked" value={formatNumber(result.lineCount)} />
              <Stat label="Matching" value={formatNumber(result.okCount)} />
              <Stat label="Not matching" value={formatNumber(result.lineCount - result.okCount)} />
              <Stat label="Time" value={result.ms + " ms"} />
            </div>
            {result.lineTruncated ? <p className="text-xs opacity-70">{"Only the first " + formatNumber(20000) + " lines are checked."}</p> : null}
            <div className="flex flex-wrap gap-2">
              <Chip label="All lines" active={lineFilter === "all"} onClick={() => setLineFilter("all")} />
              <Chip label="Matching" active={lineFilter === "ok"} onClick={() => setLineFilter("ok")} />
              <Chip label="Not matching" active={lineFilter === "bad"} onClick={() => setLineFilter("bad")} />
            </div>
            <ul className="space-y-1">
              {lineRows.map((row) => (
                <li key={row.n} className="flex items-start gap-2 rounded-lg border p-2 text-sm" style={row.ok ? activeStyle : borderStyle}>
                  <span className="w-12 shrink-0 text-xs opacity-70">{row.n}</span>
                  <span className="shrink-0 font-semibold">{row.ok ? "Yes" : "No"}</span>
                  <code className="min-w-0 font-mono" style={preWrap}>{row.text === "" ? "(empty line)" : clipText(row.text, 300)}</code>
                </li>
              ))}
            </ul>
            {filteredCount > lineShow ? (
              <button type="button" className={BTN + " btn-secondary"} onClick={() => setLineShow(lineShow + 100)}>Show 100 more</button>
            ) : null}
          </div>
        )}
      </section>

      <section className="card space-y-2 p-4">
        <h2 className="text-base font-semibold">What this tool can do, and its limits</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>It uses the JavaScript regex engine of your browser. Other languages differ in small ways.</li>
          <li>{"Up to " + formatNumber(MAX_TEXT_CHARS) + " characters of text, a pattern of " + formatNumber(MAX_PATTERN_CHARS) + " characters, and text files up to 2 MB."}</li>
          <li>{"Up to " + formatNumber(MAX_MATCHES) + " matches are listed. Replace works on all matches."}</li>
          <li>{"Every test runs in a background worker and is stopped after " + TIMEOUT_MS / 1000 + " seconds, so a slow pattern cannot freeze the page."}</li>
          <li>Your text is never uploaded or saved. Only your pattern, flags and replacement are remembered in this browser.</li>
          <li>The explainer and the Python code are helpers, not a full translation. Always test in your own project.</li>
          <li>CSV cells that start with an equals, plus, minus or at sign get a leading apostrophe so spreadsheets do not run them as formulas.</li>
        </ul>
        <Btn label={armed ? "Tap again to confirm" : "Reset everything"} icon={ICON_TRASH} kind="ghost" onClick={resetAll} />
      </section>

      <div className="sticky bottom-0 z-10 space-y-2 rounded-xl border p-2" style={{ ...borderStyle, background: "rgba(128,128,128,0.2)", backdropFilter: "blur(10px)" }}>
        {notice.text !== "" ? (
          <div role="status" aria-live="polite" className="rounded-lg border p-2 text-sm" style={notice.bad ? amberStyle : activeStyle}>{notice.text}</div>
        ) : null}
        <div className="flex gap-2 overflow-x-auto">
          {mode === "matches" ? (
            <>
              <Btn label="Copy matches" icon={ICON_COPY} kind="primary" disabled={!hasMatches} onClick={() => void doCopy(matchesText(matches), "Matches")} />
              <Btn label="Download CSV" icon={ICON_DOWNLOAD} kind="secondary" disabled={!hasMatches} onClick={downloadCsv} />
              <Btn label="Copy JSON" icon={ICON_COPY} kind="secondary" disabled={!hasMatches} onClick={() => void doCopy(matchesJson(matches), "JSON")} />
              {canShare ? <Btn label="Share" icon={ICON_SHARE} kind="secondary" disabled={!hasMatches} onClick={() => void shareValue(matchesText(matches))} /> : null}
            </>
          ) : null}
          {mode === "replace" ? (
            <>
              <Btn label="Copy result" icon={ICON_COPY} kind="primary" disabled={!hasReplaceOut} onClick={() => void doCopy(replaceHasOut, "Result")} />
              <Btn label="Download .txt" icon={ICON_DOWNLOAD} kind="secondary" disabled={!hasReplaceOut} onClick={() => downloadText("regex-result.txt", replaceHasOut)} />
              <Btn label="Use as my text" icon={ICON_SWAP} kind="secondary" disabled={!hasReplaceOut} onClick={useResultAsText} />
              {canShare ? <Btn label="Share" icon={ICON_SHARE} kind="secondary" disabled={!hasReplaceOut} onClick={() => void shareValue(replaceHasOut)} /> : null}
            </>
          ) : null}
          {mode === "lines" ? (
            <>
              <Btn label="Copy matching lines" icon={ICON_COPY} kind="primary" disabled={!hasLines || okLines.length === 0} onClick={() => void doCopy(okLines.join("\n"), "Matching lines")} />
              <Btn label="Copy other lines" icon={ICON_COPY} kind="secondary" disabled={!hasLines || badLines.length === 0} onClick={() => void doCopy(badLines.join("\n"), "Other lines")} />
              <Btn label="Download matching" icon={ICON_DOWNLOAD} kind="secondary" disabled={!hasLines || okLines.length === 0} onClick={() => downloadText("matching-lines.txt", okLines.join("\n"))} />
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
