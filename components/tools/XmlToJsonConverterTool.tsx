"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, DragEvent, ReactNode } from "react";
import {
  EXAMPLE_JSON,
  EXAMPLE_XML,
  INDENT_IDS,
  LIVE_LIMIT,
  MAX_CHARS,
  PREFIX_IDS,
  TAB_IDS,
  clearSettings,
  defaultForm,
  emptyResult,
  guessKind,
  loadSettings,
  pickSettings,
  runTool,
  saveSettings,
} from "../../lib/xml-tools-engine";
import type { Form } from "../../lib/xml-tools-engine";
import {
  ERROR_TEXT,
  INDENT_TEXT,
  PREFIX_TEXT,
  SEND_TEXT,
  TAB_HINT,
  TAB_TEXT,
  XML_TEXT as T,
} from "../../lib/xml-tools-text";

const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const RED = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };
const BTN =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const SHOW_LIMIT = 300000;
const SHARE_LIMIT = 50000;

function legacyCopy(text: string): boolean {
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const done = document.execCommand("copy");
    document.body.removeChild(area);
    return done;
  } catch {
    return false;
  }
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    return legacyCopy(text);
  }
  return legacyCopy(text);
}

function saveFile(name: string, text: string, mime: string): void {
  const blob = new Blob([text], { type: mime + ";charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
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
    reader.onerror = () => reject(new Error("read"));
    reader.readAsText(file);
  });
}

async function tryRead(file: File): Promise<string> {
  try {
    return await file.text();
  } catch {
    return await readWithReader(file);
  }
}

async function readTextFile(file: File): Promise<string> {
  const waits = [0, 300, 900];
  let last = new Error("read");
  for (const wait of waits) {
    if (wait > 0) {
      await pause(wait);
    }
    try {
      return await tryRead(file);
    } catch (error) {
      last = error instanceof Error ? error : last;
    }
  }
  throw last;
}

function Btn(props: { label: string; kind: string; onClick: () => void; disabled?: boolean }) {
  const cls = props.kind === "primary" ? "btn-primary" : props.kind === "ghost" ? "btn-ghost" : "btn-secondary";
  return (
    <button
      type="button"
      className={cls + " " + BTN}
      disabled={props.disabled === true}
      onClick={props.onClick}
    >
      {props.label}
    </button>
  );
}

function Chip(props: { label: string; on: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      className="chip min-h-11 shrink-0 whitespace-nowrap"
      style={props.on ? ACTIVE : BORDER}
      aria-pressed={props.on}
      onClick={props.onClick}
    >
      {props.label}
    </button>
  );
}

function Card(props: { title: string; children: ReactNode }) {
  return (
    <section className="card flex flex-col gap-3 p-4">
      <h2 className="text-base font-semibold">{props.title}</h2>
      {props.children}
    </section>
  );
}

function Stat(props: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-2 text-center" style={BORDER}>
      <div className="text-lg font-semibold">{props.value}</div>
      <div className="text-xs opacity-70">{props.label}</div>
    </div>
  );
}

export default function XmlToJsonConverterTool() {
  const [f, setF] = useState(() => defaultForm());
  const [loaded, setLoaded] = useState(false);
  const [result, setResult] = useState(() => emptyResult("empty"));
  const [pending, setPending] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [armed, setArmed] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [pickKey, setPickKey] = useState(0);
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);
  const inputRef = useRef(null as unknown as HTMLTextAreaElement);

  function flash(message: string) {
    setNotice(message);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 4200);
  }

  function set(patch: Partial<Form>) {
    setF((prev) => ({ ...prev, ...patch }));
  }

  useEffect(() => {
    const saved = loadSettings();
    setF((prev) => ({ ...prev, ...saved }));
    setCanShare(typeof navigator.share === "function");
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    return () => {
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!loaded) {
      return undefined;
    }
    const id = window.setTimeout(() => saveSettings(pickSettings(f)), 300);
    return () => window.clearTimeout(id);
  }, [f, loaded]);

  useEffect(() => {
    if (f.input.length > LIVE_LIMIT) {
      setPending(true);
      setResult(emptyResult("empty"));
      return undefined;
    }
    setPending(false);
    const id = window.setTimeout(() => setResult(runTool(f)), 180);
    return () => window.clearTimeout(id);
  }, [f]);

  function run() {
    setBusy(true);
    window.setTimeout(() => {
      setResult(runTool(f));
      setPending(false);
      setBusy(false);
    }, 40);
  }

  async function openFile(file: File) {
    if (file.size > MAX_FILE_BYTES) {
      flash(T.fileTooBig);
      return;
    }
    setBusy(true);
    try {
      const raw = await readTextFile(file);
      const text = raw.replace(/\r\n?/g, "\n");
      if (text.length > MAX_CHARS) {
        flash(T.fileTooBig);
      } else {
        set({ input: text });
        flash(T.fileLoaded(file.name));
      }
    } catch {
      flash(T.fileFailed);
    }
    setBusy(false);
  }

  function onPick(e: ChangeEvent<HTMLInputElement>) {
    const file = Array.from(e.target.files ?? [])[0];
    setPickKey((k) => k + 1);
    if (file) {
      void openFile(file);
    }
  }

  function onDrop(e: DragEvent<HTMLTextAreaElement>) {
    e.preventDefault();
    const file = Array.from(e.dataTransfer.files)[0];
    if (file) {
      void openFile(file);
    }
  }

  async function pasteClipboard() {
    try {
      const text = await navigator.clipboard.readText();
      if (text.trim() === "") {
        flash(T.pasteEmpty);
        return;
      }
      set({ input: text.replace(/\r\n?/g, "\n") });
      flash(T.pasted);
    } catch {
      flash(T.pasteBlocked);
    }
  }

  function loadExample() {
    set({ input: f.tab === "toXml" ? EXAMPLE_JSON : EXAMPLE_XML });
    flash(T.exampleLoaded);
  }

  function clearInput() {
    set({ input: "" });
    flash(T.cleared);
  }

  async function copyResult() {
    if (result.output === "") {
      flash(T.nothingToCopy);
      return;
    }
    const ok = await copyText(result.output);
    flash(ok ? T.copied : T.copyFailed);
  }

  function download() {
    if (result.output === "") {
      flash(T.nothingToCopy);
      return;
    }
    const name = f.tab === "toJson" ? "converted.json" : f.tab === "toXml" ? "converted.xml" : "formatted.xml";
    const mime = f.tab === "toJson" ? "application/json" : "application/xml";
    saveFile(name, result.output, mime);
    flash(T.saved(name));
  }

  async function share() {
    if (result.output === "") {
      flash(T.nothingToCopy);
      return;
    }
    if (result.output.length > SHARE_LIMIT) {
      flash(T.shareLong);
      return;
    }
    try {
      await navigator.share({ title: T.shareTitle, text: result.output });
    } catch {
      return;
    }
  }

  function sendBack() {
    if (result.output === "") {
      flash(T.nothingToCopy);
      return;
    }
    if (f.tab === "toJson") {
      set({ input: result.output, tab: "toXml" });
    } else if (f.tab === "toXml") {
      set({ input: result.output, tab: "toJson" });
    } else {
      set({ input: result.output });
    }
    flash(T.sentBack);
  }

  function switchTab() {
    set({ tab: f.tab === "toXml" ? "toJson" : "toXml" });
  }

  function resetAll() {
    if (!armed) {
      setArmed(true);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => setArmed(false), 5000);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    clearSettings();
    setF(defaultForm());
    flash(T.resetDone);
  }

  function jumpToLine() {
    const area = inputRef.current;
    if (!area) {
      return;
    }
    if (result.line < 1) {
      return;
    }
    const rows = f.input.split("\n");
    let offset = 0;
    for (let i = 0; i < result.line - 1 && i < rows.length; i += 1) {
      offset += (rows[i] ?? "").length + 1;
    }
    const rowText = rows[result.line - 1] ?? "";
    const col = Math.min(Math.max(result.column - 1, 0), rowText.length);
    area.focus();
    area.setSelectionRange(offset + col, offset + col);
    area.scrollTop = Math.max(0, (result.line - 3) * 20);
  }

  const kind = guessKind(f.input);
  const wrongTab = f.tab === "toXml" ? kind === "xml" : kind === "json";
  const ok = result.problem === "" && result.output !== "";
  const idle = result.problem === "empty";
  const shown = result.output.length > SHOW_LIMIT ? result.output.slice(0, SHOW_LIMIT) : result.output;
  const headline = pending ? T.headlineIdle : ok ? T.headlineOk(f.tab, result.elements) : idle ? T.headlineIdle : T.headlineBad;
  const isJsonInput = f.tab === "toXml";

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm opacity-80">{T.privacyLine}</p>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {TAB_IDS.map((id) => (
          <Chip key={id} label={TAB_TEXT[id] ?? id} on={f.tab === id} onClick={() => set({ tab: id })} />
        ))}
      </div>
      <p className="text-sm opacity-80">{TAB_HINT[f.tab] ?? ""}</p>

      <Card title={isJsonInput ? T.inputJson : T.inputXml}>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <Btn label={T.paste} kind="secondary" onClick={() => { void pasteClipboard(); }} />
          <label className={"btn-secondary cursor-pointer " + BTN}>
            {T.openFile}
            <input
              key={pickKey}
              type="file"
              accept=".xml,.json,.txt,.svg,.rss,.atom,.xhtml,.xsd,text/xml,application/xml,application/json,text/plain"
              className="sr-only"
              onChange={onPick}
            />
          </label>
          <Btn label={T.example} kind="primary" onClick={loadExample} />
          <Btn label={T.clear} kind="ghost" onClick={clearInput} />
        </div>
        <textarea
          ref={inputRef}
          className="input w-full overflow-auto whitespace-pre font-mono text-sm leading-5"
          rows={12}
          wrap="off"
          dir="ltr"
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          value={f.input}
          placeholder={isJsonInput ? T.placeholderJson : T.placeholderXml}
          aria-label={T.inputAria}
          onChange={(e: ChangeEvent<HTMLTextAreaElement>) => set({ input: e.target.value })}
          onDrop={onDrop}
          onDragOver={(e: DragEvent<HTMLTextAreaElement>) => e.preventDefault()}
        />
        <div className="text-xs opacity-70">
          {f.input.length.toLocaleString("en-US")} {T.characters}
        </div>
        {wrongTab && (
          <div role="alert" className="rounded-lg border p-3 text-sm" style={AMBER}>
            <p>{isJsonInput ? T.wrongXml : T.wrongJson}</p>
            <div className="mt-2">
              <Btn label={T.switchTab} kind="secondary" onClick={switchTab} />
            </div>
          </div>
        )}
      </Card>

      <Card title={T.optionsTitle}>
        <div>
          <div className="mb-1 text-sm font-medium">{T.indentLabel}</div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {INDENT_IDS.map((id) => (
              <Chip key={id} label={INDENT_TEXT[id] ?? id} on={f.indent === id} onClick={() => set({ indent: id })} />
            ))}
          </div>
        </div>
        {f.tab === "format" && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            <Chip
              label={T.removeComments + ": " + (f.removeComments ? T.on : T.off)}
              on={f.removeComments}
              onClick={() => set({ removeComments: !f.removeComments })}
            />
            <Chip
              label={T.selfClose + ": " + (f.selfClose ? T.on : T.off)}
              on={f.selfClose}
              onClick={() => set({ selfClose: !f.selfClose })}
            />
          </div>
        )}
        {f.tab !== "format" && (
          <div>
            <div className="mb-1 text-sm font-medium">{T.prefixLabel}</div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {PREFIX_IDS.map((id) => (
                <Chip key={id} label={PREFIX_TEXT[id] ?? id} on={f.prefix === id} onClick={() => set({ prefix: id })} />
              ))}
            </div>
          </div>
        )}
        {f.tab === "toJson" && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            <Chip
              label={T.parseValues + ": " + (f.parseValues ? T.on : T.off)}
              on={f.parseValues}
              onClick={() => set({ parseValues: !f.parseValues })}
            />
            <Chip
              label={T.keepAttrs + ": " + (f.keepAttrs ? T.on : T.off)}
              on={f.keepAttrs}
              onClick={() => set({ keepAttrs: !f.keepAttrs })}
            />
          </div>
        )}
        {f.tab === "toXml" && (
          <div className="flex flex-col gap-2">
            <label className="block text-sm">
              <span className="mb-1 block font-medium">{T.rootLabel}</span>
              <input
                className="input min-h-11 w-full"
                dir="ltr"
                maxLength={60}
                value={f.rootName}
                placeholder={T.rootPlaceholder}
                onChange={(e: ChangeEvent<HTMLInputElement>) => set({ rootName: e.target.value })}
              />
            </label>
            <div className="flex gap-2 overflow-x-auto pb-1">
              <Chip
                label={T.declaration + ": " + (f.declaration ? T.on : T.off)}
                on={f.declaration}
                onClick={() => set({ declaration: !f.declaration })}
              />
            </div>
          </div>
        )}
      </Card>

      {pending && (
        <div role="alert" className="rounded-lg border p-3 text-sm" style={AMBER}>
          <p>{T.largeNote}</p>
          <div className="mt-2">
            <Btn label={busy ? T.working : T.run} kind="primary" disabled={busy} onClick={run} />
          </div>
        </div>
      )}

      {!pending && idle && (
        <p className="rounded-lg border p-3 text-sm opacity-80" style={BORDER}>
          {T.emptyHint}
        </p>
      )}

      {!pending && result.problem !== "" && !idle && (
        <div role="alert" className="rounded-lg border p-3 text-sm" style={result.problem === "failed" ? RED : AMBER}>
          <p className="font-medium">{ERROR_TEXT[result.problem] ?? ""}</p>
          {result.line > 0 && <p className="mt-1">{T.where(result.line, result.column)}</p>}
          {result.detail !== "" && (
            <p className="mt-1 break-words font-mono text-xs" dir="ltr">
              {result.detail}
            </p>
          )}
          {result.problem === "xml" && result.line > 0 && (
            <div className="mt-2">
              <Btn label={T.goToLine(result.line)} kind="secondary" onClick={jumpToLine} />
            </div>
          )}
        </div>
      )}

      {!pending && ok && (
        <Card title={T.resultTitle}>
          <div className="rounded-lg border p-3 text-sm" style={ACTIVE}>
            {f.tab === "format" ? T.wellFormed : T.convertedOk}
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Stat label={T.statElements} value={result.elements.toLocaleString("en-US")} />
            <Stat label={T.statAttributes} value={result.attributes.toLocaleString("en-US")} />
            <Stat label={T.statDepth} value={String(result.depth)} />
            {f.tab === "format" && <Stat label={T.statComments} value={result.comments.toLocaleString("en-US")} />}
            <Stat label={T.statChars} value={result.outChars.toLocaleString("en-US")} />
            <Stat label={T.statLines} value={result.outLines.toLocaleString("en-US")} />
          </div>
          <textarea
            readOnly
            className="input w-full overflow-auto whitespace-pre font-mono text-sm leading-5"
            rows={14}
            wrap="off"
            dir="ltr"
            value={shown}
            aria-label={T.outputAria}
          />
          {result.output.length > SHOW_LIMIT && <p className="text-xs opacity-70">{T.shownNote}</p>}
        </Card>
      )}

      <Card title={T.limitsTitle}>
        <ul className="list-disc ps-5 text-sm">
          {T.limits.map((line, i) => (
            <li key={i} className="mb-1 text-start">
              {line}
            </li>
          ))}
        </ul>
      </Card>

      <div
        className="sticky bottom-0 z-10 flex flex-col gap-1 rounded-xl border p-2"
        style={{ ...BORDER, background: "rgba(128,128,128,0.2)", backdropFilter: "blur(10px)" }}
      >
        <div className="px-1 text-sm font-medium">{headline}</div>
        <div className="min-h-5 px-1 text-xs" role="status" aria-live="polite">
          {notice}
        </div>
        <div className="flex gap-2 overflow-x-auto">
          <Btn label={T.copy} kind="primary" disabled={!ok} onClick={() => { void copyResult(); }} />
          <Btn label={T.download} kind="secondary" disabled={!ok} onClick={download} />
          <Btn label={SEND_TEXT[f.tab] ?? T.copy} kind="secondary" disabled={!ok} onClick={sendBack} />
          {canShare && <Btn label={T.share} kind="ghost" disabled={!ok} onClick={() => { void share(); }} />}
          <Btn label={armed ? T.resetArmed : T.reset} kind="ghost" onClick={resetAll} />
        </div>
      </div>
    </div>
  );
}
