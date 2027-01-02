// File path: components/tools/FileTypeCheckerTool.tsx (verify exact path in your repo)
"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, CSSProperties } from "react";
import { T } from "../../lib/file-type-checker-text";
import {
  TAB_KEYS,
  HEAD_BYTES,
  TAIL_BYTES,
  MAX_FILES,
  MAX_HEX_CHARS,
  analyze,
  failedAnalysis,
  hexToBytes,
  fmtSize,
  summarize,
  csvCell,
  exampleItems,
  knownKindIds,
  HEX_EXAMPLE,
  HEX_EXAMPLE_NAME,
} from "../../lib/file-type-checker-engine";
import type { Analysis } from "../../lib/file-type-checker-engine";
const KEY = "tgp-file-type-settings";
const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 shrink-0 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER: CSSProperties = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE: CSSProperties = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER: CSSProperties = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const RED: CSSProperties = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };
const LEVEL_STYLES: CSSProperties[] = [ACTIVE, BORDER, AMBER, RED];
interface Item {
  id: number;
  name: string;
  size: number;
  result: Analysis;
  example?: boolean;
}
interface Entry {
  name: string;
  size: number;
  a: Analysis;
}
function two(n: number): string {
  return (n < 10 ? "0" : "") + n;
}
async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the old way */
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
function readViaReader(blob: Blob): Promise<ArrayBuffer> {
  return new Promise<ArrayBuffer>((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => {
      const r = fr.result;
      if (r instanceof ArrayBuffer) resolve(r);
      else reject(new Error("read"));
    };
    fr.onerror = () => reject(new Error("read"));
    fr.readAsArrayBuffer(blob);
  });
}
async function readPart(blob: Blob): Promise<Uint8Array> {
  const waits = [0, 300, 900];
  let lastErr: unknown = null;
  for (let i = 0; i < waits.length; i += 1) {
    const w = waits[i] ?? 0;
    if (w > 0) await new Promise<void>((r) => window.setTimeout(r, w));
    try {
      if (typeof blob.arrayBuffer === "function") {
        const buf = await blob.arrayBuffer();
        return new Uint8Array(buf);
      }
      const buf2 = await readViaReader(blob);
      return new Uint8Array(buf2);
    } catch (e) {
      lastErr = e;
      try {
        const buf3 = await readViaReader(blob);
        return new Uint8Array(buf3);
      } catch (e2) {
        lastErr = e2;
      }
    }
  }
  throw lastErr ?? new Error("read");
}
async function readParts(f: File): Promise<{ head: Uint8Array; tail: Uint8Array }> {
  const head = await readPart(f.slice(0, HEAD_BYTES));
  let tail: Uint8Array = new Uint8Array(0);
  if (f.size > HEAD_BYTES) {
    const from = Math.max(HEAD_BYTES, f.size - TAIL_BYTES);
    tail = await readPart(f.slice(from, f.size));
  }
  return { head: head, tail: tail };
}
function labelOf(a: Analysis): string {
  return T.kinds[a.kindId] ?? a.kindId;
}
function describe(e: Entry): string {
  const a = e.a;
  const label = labelOf(a);
  const lines: string[] = [];
  lines.push(e.name === "" ? T.noName : e.name);
  lines.push("  " + T.looksLike + " " + label + " (" + a.mime + ")");
  lines.push("  " + (T.levels[a.level] ?? "") + ". " + T.statusText(a.status, label, a.ext));
  if (a.notes.length > 0) {
    lines.push("  " + T.reportNotes);
    for (const c of a.notes) lines.push("   - " + T.noteText(c));
  }
  return lines.join("\n");
}
function reportFor(list: Entry[]): string {
  const parts: string[] = [T.reportTitle, ""];
  for (const e of list) {
    parts.push(describe(e));
    parts.push("");
  }
  return parts.join("\n");
}
function csvFor(list: Entry[]): string {
  const rows: string[] = [T.csvHead.map((h) => csvCell(h)).join(",")];
  for (const e of list) {
    const a = e.a;
    const label = labelOf(a);
    const notes = a.notes.map((c) => T.noteText(c)).join("; ");
    const cells = [
      e.name,
      String(e.size),
      label,
      a.mime,
      T.levels[a.level] ?? "",
      a.ext,
      T.statusText(a.status, label, a.ext),
      notes,
    ];
    rows.push(cells.map((c) => csvCell(c)).join(","));
  }
  return rows.join("\r\n");
}
function downloadCsv(filename: string, text: string): void {
  const bom = String.fromCharCode(0xfeff);
  const blob = new Blob([bom + text], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
function FileCard(props: { entry: Entry; onCopy: () => void }) {
  const a = props.entry.a;
  const label = labelOf(a);
  const name = props.entry.name === "" ? T.noName : props.entry.name;
  return (
    <li className="card flex flex-col gap-2 p-3" style={LEVEL_STYLES[a.level] ?? BORDER}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="chip" style={LEVEL_STYLES[a.level] ?? BORDER}>
          {T.levels[a.level] ?? ""}
        </span>
        <span className="min-w-0 break-all font-semibold">{name}</span>
      </div>
      <p className="text-start">
        <span className="opacity-80">{T.looksLike} </span>
        <strong>{label}</strong>
        <span className="break-all opacity-70" dir="ltr">
          {" "}
          ({a.mime})
        </span>
      </p>
      <p className="text-start text-sm">{T.statusText(a.status, label, a.ext)}</p>
      {a.notes.length > 0 ? (
        <ul className="ps-5 text-sm list-disc">
          {a.notes.map((c) => (
            <li key={c} className="text-start">
              {T.noteText(c)}
            </li>
          ))}
        </ul>
      ) : null}
      <p className="text-start text-xs opacity-80">
        {T.sizeLabel} {fmtSize(props.entry.size)}. {T.nameEnds} {a.ext === "" ? T.noEnding : "." + a.ext}
      </p>
      {a.firstHex !== "" ? (
        <p className="break-all text-start text-xs opacity-80" dir="ltr">
          {T.firstBytes} {a.firstHex}
        </p>
      ) : null}
      <div>
        <button type="button" className={"btn-secondary " + BTN} onClick={props.onCopy}>
          {T.copy}
        </button>
      </div>
    </li>
  );
}
export default function FileTypeCheckerTool() {
  const [tab, setTab] = useState("files");
  const [onlyIssues, setOnlyIssues] = useState(false);
  const [items, setItems] = useState([] as Item[]);
  const [prev, setPrev] = useState(null as null | { items: Item[]; hex: null | { text: string; name: string } });
  const [hexText, setHexText] = useState("");
  const [hexName, setHexName] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [notice, setNotice] = useState("");
  const [saved, setSaved] = useState("");
  const [readError, setReadError] = useState("");
  const [armed, setArmed] = useState(false);
  const [fileKey, setFileKey] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const nextId = useRef(1);
  const resultRef = useRef(null as unknown as HTMLElement);
  const armTimer = useRef(0);
  const noticeTimer = useRef(0);
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw !== null) {
        const d = JSON.parse(raw) as Partial<{ tab: string; onlyIssues: boolean }>;
        if (typeof d.tab === "string" && TAB_KEYS.indexOf(d.tab) >= 0) setTab(d.tab);
        if (typeof d.onlyIssues === "boolean") setOnlyIssues(d.onlyIssues);
      }
    } catch {
      /* ignore broken saved settings */
    }
    setLoaded(true);
    return undefined;
  }, []);
  useEffect(() => {
    if (!loaded) return undefined;
    const id = window.setTimeout(() => {
      try {
        window.localStorage.setItem(KEY, JSON.stringify({ tab: tab, onlyIssues: onlyIssues }));
        const d = new Date();
        setSaved(T.savedAt(two(d.getHours()) + ":" + two(d.getMinutes())));
      } catch {
        setSaved(T.saveFailed);
      }
    }, 300);
    return () => window.clearTimeout(id);
  }, [loaded, tab, onlyIssues]);
  useEffect(() => {
    return () => {
      window.clearTimeout(armTimer.current);
      window.clearTimeout(noticeTimer.current);
    };
  }, []);
  const hexResult = useMemo(() => {
    const parsed = hexToBytes(hexText);
    const has = parsed.bytes.length > 0;
    let a: Analysis = failedAnalysis(hexName);
    try {
      a = analyze(parsed.bytes, new Uint8Array(0), parsed.bytes.length, hexName, true);
    } catch {
      a = failedAnalysis(hexName);
    }
    return { has: has, a: a, size: parsed.bytes.length, odd: parsed.odd, cut: parsed.cut };
  }, [hexText, hexName]);
  function say(msg: string) {
    setNotice(msg);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 6000);
  }
  function takeId(): number {
    const v = nextId.current;
    nextId.current = v + 1;
    return v;
  }
  function focusResult() {
    window.setTimeout(() => {
      const el = resultRef.current;
      if (!el) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      el.focus({ preventScroll: true });
    }, 60);
  }
  function entries(): Entry[] {
    if (tab === "files") {
      return items.map((it) => ({ name: it.name, size: it.size, a: it.result }));
    }
    if (!hexResult.has) return [];
    return [{ name: hexName, size: hexResult.size, a: hexResult.a }];
  }
  async function processFiles(files: File[]) {
    if (busy || files.length === 0) return;
    const base = items.filter((it) => !it.example);
    const room = Math.max(0, MAX_FILES - base.length);
    const use = files.slice(0, room);
    setBusy(true);
    setReadError("");
    const made: Item[] = [];
    let failed = 0;
    for (let i = 0; i < use.length; i += 1) {
      const f = use[i];
      if (f === undefined) continue;
      setProgress(T.checking(i + 1, use.length));
      try {
        const parts = await readParts(f);
        made.push({
          id: takeId(),
          name: f.name,
          size: f.size,
          result: analyze(parts.head, parts.tail, f.size, f.name),
        });
      } catch {
        failed += 1;
        made.push({ id: takeId(), name: f.name, size: f.size, result: failedAnalysis(f.name) });
      }
    }
    setPrev({ items: items, hex: null });
    setItems(base.concat(made));
    setBusy(false);
    setProgress("");
    setFileKey((v) => v + 1);
    let msg = T.checkedMsg(made.length);
    if (files.length > use.length) msg = msg + " " + T.skippedMsg(files.length - use.length);
    say(msg);
    if (failed > 0) setReadError(T.failedMsg(failed));
    focusResult();
  }
  function onPick(e: ChangeEvent<HTMLInputElement>) {
    const list = e.target.files;
    if (list === null) return;
    const files: File[] = [];
    for (let i = 0; i < list.length; i += 1) {
      const f = list.item(i);
      if (f !== null) files.push(f);
    }
    void processFiles(files);
  }
  function loadExample() {
    if (busy) return;
    if (tab === "hex") {
      setPrev({ items: items, hex: { text: hexText, name: hexName } });
      setHexText(HEX_EXAMPLE);
      setHexName(HEX_EXAMPLE_NAME);
      say(T.exampleLoaded);
      focusResult();
      return;
    }
    const made: Item[] = [];
    for (const ex of exampleItems()) {
      made.push({ id: takeId(), name: ex.name, size: ex.size, result: ex.result, example: true });
    }
    setPrev({ items: items, hex: null });
    setItems(made);
    setReadError("");
    say(T.exampleLoaded);
    focusResult();
  }
  function onUndo() {
    if (busy || prev === null) return;
    setItems(prev.items);
    if (prev.hex !== null) {
      setHexText(prev.hex.text);
      setHexName(prev.hex.name);
    }
    setPrev(null);
    say(T.undone);
  }
  function onReset() {
    if (busy) return;
    if (!armed) {
      setArmed(true);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => setArmed(false), 5000);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    const had = items.length > 0 || hexText !== "" || hexName !== "";
    setPrev(had ? { items: items, hex: { text: hexText, name: hexName } } : null);
    setItems([]);
    setHexText("");
    setHexName("");
    setReadError("");
    say(T.resetDone);
  }
  async function onPasteHex() {
    try {
      const t = await navigator.clipboard.readText();
      setHexText(t.slice(0, MAX_HEX_CHARS));
      if (t.length > MAX_HEX_CHARS) say(T.hexTrimmed);
    } catch {
      say(T.pasteFailed);
    }
  }
  function onHexChange(value: string) {
    if (value.length > MAX_HEX_CHARS) {
      setHexText(value.slice(0, MAX_HEX_CHARS));
      say(T.hexTrimmed);
    } else {
      setHexText(value);
    }
  }
  async function doCopy(text: string, msg: string) {
    if (text === "") {
      say(T.nothingToCopy);
      return;
    }
    const ok = await copyText(text);
    say(ok ? msg : T.copyFailed);
  }
  function onCopyReport() {
    const list = entries();
    void doCopy(list.length === 0 ? "" : reportFor(list), T.reportCopied);
  }
  function onDownload() {
    const list = entries();
    if (list.length === 0) {
      say(T.nothingToCopy);
      return;
    }
    try {
      downloadCsv("file-type-report.csv", csvFor(list));
      say(T.downloaded);
    } catch {
      say(T.copyFailed);
    }
  }
  const summary = summarize(items.map((it) => it.result));
  const c0 = summary.counts[0] ?? 0;
  const c1 = summary.counts[1] ?? 0;
  const c2 = summary.counts[2] ?? 0;
  const c3 = summary.counts[3] ?? 0;
  const needLook = c2 + c3;
  const shown = onlyIssues ? items.filter((it) => it.result.level >= 2) : items;
  let headline = T.barEmpty;
  if (tab === "files") {
    if (items.length > 0) headline = T.barSummary(summary.total, c0, c1, c2, c3);
  } else if (hexResult.has) {
    headline = T.barOne(labelOf(hexResult.a), T.levels[hexResult.a.level] ?? "");
  } else {
    headline = T.barEmptyHex;
  }
  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={T.tabsLabel}>
        {TAB_KEYS.map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={tab === key}
            className={"chip " + BTN}
            style={tab === key ? ACTIVE : BORDER}
            onClick={() => setTab(key)}
          >
            {key === "files" ? T.tabFiles : T.tabHex}
          </button>
        ))}
      </div>
      {tab === "files" ? (
        <section
          className="card flex flex-col gap-3 p-4"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            void processFiles(Array.from(e.dataTransfer.files));
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">{T.filesTitle}</h2>
            <button type="button" className={"btn-ghost " + BTN} onClick={loadExample} disabled={busy}>
              {T.loadExample}
            </button>
          </div>
          <p className="text-start text-sm">{T.pickHint}</p>
          <div className="flex flex-wrap gap-2">
            <label className={"btn-primary cursor-pointer focus-within:ring-2 " + BTN}>
              {T.pickFiles}
              <input key={fileKey} type="file" multiple className="sr-only" onChange={onPick} disabled={busy} />
            </label>
          </div>
          {busy ? (
            <p className="text-sm" role="status">
              {progress}
            </p>
          ) : null}
          {readError !== "" ? (
            <div className="flex flex-col gap-2 rounded-xl border p-3" style={RED} role="alert">
              <p className="text-start text-sm">{readError}</p>
              <div>
                <button type="button" className={"btn-secondary " + BTN} onClick={() => window.location.reload()}>
                  {T.refresh}
                </button>
              </div>
            </div>
          ) : null}
        </section>
      ) : (
        <section className="card flex flex-col gap-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">{T.hexTitle}</h2>
            <button type="button" className={"btn-ghost " + BTN} onClick={loadExample} disabled={busy}>
              {T.loadExample}
            </button>
          </div>
          <p className="text-start text-sm">{T.hexHint}</p>
          <label className="flex flex-col gap-1 text-sm font-medium">
            {T.hexLabel}
            <textarea
              className="input font-mono text-base sm:text-sm"
              dir="ltr"
              rows={5}
              value={hexText}
              placeholder={T.hexPlaceholder}
              onChange={(e) => onHexChange(e.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium">
            {T.nameLabel}
            <input
              className="input text-base sm:text-sm"
              dir="ltr"
              type="text"
              value={hexName}
              placeholder={T.namePlaceholder}
              onChange={(e) => setHexName(e.target.value.slice(0, 200))}
            />
            <span className="text-xs font-normal opacity-70">{T.nameHint}</span>
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={"btn-secondary " + BTN} onClick={() => void onPasteHex()}>
              {T.paste}
            </button>
            <button
              type="button"
              className={"btn-ghost " + BTN}
              onClick={() => {
                setHexText("");
                setHexName("");
              }}
            >
              {T.clear}
            </button>
          </div>
          {hexResult.has ? (
            <p className="text-start text-xs opacity-80">
              {T.hexBytes(hexResult.size)} {hexResult.cut ? T.hexCut : ""} {hexResult.odd ? T.hexOdd : ""}
            </p>
          ) : null}
        </section>
      )}
      <section ref={resultRef} tabIndex={-1} className="flex flex-col gap-3 outline-none" aria-label={T.resultsTitle}>
        <h2 className="text-lg font-semibold">{T.resultsTitle}</h2>
        {tab === "files" ? (
          <>
            {items.length === 0 ? (
              <p className="card p-4 text-start text-sm">{T.noFiles}</p>
            ) : (
              <>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  <button
                    type="button"
                    aria-pressed={onlyIssues}
                    className={"chip " + BTN}
                    style={onlyIssues ? ACTIVE : BORDER}
                    onClick={() => setOnlyIssues(!onlyIssues)}
                  >
                    {T.filterChip(needLook)}
                  </button>
                </div>
                {shown.length === 0 ? (
                  <p className="card p-4 text-start text-sm">{T.noneMatch}</p>
                ) : (
                  <ul className="flex flex-col gap-3">
                    {shown.map((it) => (
                      <FileCard
                        key={it.id}
                        entry={{ name: it.name, size: it.size, a: it.result }}
                        onCopy={() =>
                          void doCopy(describe({ name: it.name, size: it.size, a: it.result }), T.copied)
                        }
                      />
                    ))}
                  </ul>
                )}
              </>
            )}
          </>
        ) : hexResult.has ? (
          <ul className="flex flex-col gap-3">
            <FileCard
              entry={{ name: hexName, size: hexResult.size, a: hexResult.a }}
              onCopy={() =>
                void doCopy(describe({ name: hexName, size: hexResult.size, a: hexResult.a }), T.copied)
              }
            />
          </ul>
        ) : (
          <p className="card p-4 text-start text-sm">{T.noHex}</p>
        )}
      </section>
      <section className="card flex flex-col gap-2 p-4">
        <h2 className="text-lg font-semibold">{T.limitsTitle}</h2>
        <ul className="ps-5 text-sm list-disc">
          {T.limits.map((line) => (
            <li key={line} className="text-start">
              {line}
            </li>
          ))}
        </ul>
        <details>
          <summary className="min-h-11 cursor-pointer py-2 text-sm font-medium">
            {T.knownTitle} ({knownKindIds().length})
          </summary>
          <ul className="ps-5 text-sm list-disc">
            {knownKindIds().map((id) => (
              <li key={id} className="text-start">
                {T.kinds[id] ?? id}
              </li>
            ))}
          </ul>
        </details>
      </section>
      <div
        className="sticky bottom-0 z-10 flex flex-col gap-1 rounded-xl border p-2"
        style={{
          background: "rgba(128,128,128,0.2)",
          backdropFilter: "blur(10px)",
          borderColor: "rgba(128,128,128,0.35)",
        }}
      >
        <div className="break-words text-sm font-semibold">{headline}</div>
        <div className="min-h-5 text-xs" role="status" aria-live="polite">
          {notice !== "" ? notice : saved}
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button type="button" className={"btn-secondary " + BTN} onClick={loadExample} disabled={busy}>
            {T.loadExample}
          </button>
          <button type="button" className={"btn-primary " + BTN} onClick={onCopyReport}>
            {T.copyReport}
          </button>
          <button type="button" className={"btn-secondary " + BTN} onClick={onDownload}>
            {T.downloadCsv}
          </button>
          <button type="button" className={"btn-ghost " + BTN} onClick={onUndo} disabled={busy || prev === null}>
            {T.undo}
          </button>
          <button
            type="button"
            className={"btn-ghost " + BTN}
            onClick={onReset}
            disabled={busy}
            style={armed ? RED : BORDER}
          >
            {armed ? T.tapAgain : T.reset}
          </button>
        </div>
      </div>
    </div>
  );
}
