// File path: components/tools/DocumentMetadataRemoverTool.tsx (verify exact path in your repo)
"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { T } from "../../lib/document-metadata-text";
import {
  DEFAULT_OPTIONS,
  GROUP_IDS,
  MAX_FILES,
  MAX_FILE_BYTES,
  MAX_TOTAL_BYTES,
  NAMES_ONLY,
  cleanFile,
  cleanName,
  exampleFiles,
  fmtSize,
  inspectFile,
  zipFiles,
} from "../../lib/document-metadata-engine";
import type { Extra, Options, Prop } from "../../lib/document-metadata-engine";

const KEY = "tgp-doc-metadata-settings";
const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 shrink-0 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER: CSSProperties = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE: CSSProperties = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER: CSSProperties = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const RED: CSSProperties = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };
const RED_CODES: string[] = ["badzip", "inflate", "failed", "read"];

interface Item {
  id: number;
  name: string;
  size: number;
  status: string;
  problemCode: string;
  err: string;
  kind: string;
  props: Prop[];
  extras: Extra[];
  signed: boolean;
  after: Prop[];
  removed: number;
  dropped: number;
  outName: string;
  outSize: number;
}

interface Picked {
  name: string;
  size: number;
  bytes: Uint8Array;
  tooBig: boolean;
  failed: boolean;
}

interface RemovedEntry {
  item: Item;
  bytes: Uint8Array;
  out: Uint8Array;
  index: number;
}

function blankItem(id: number, name: string, size: number): Item {
  return {
    id,
    name,
    size,
    status: "ready",
    problemCode: "",
    err: "",
    kind: "",
    props: [],
    extras: [],
    signed: false,
    after: [],
    removed: 0,
    dropped: 0,
    outName: "",
    outSize: 0,
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    window.setTimeout(() => resolve(), ms);
  });
}

function timeNow(): string {
  const d = new Date();
  const p = (n: number) => (n < 10 ? "0" + n : String(n));
  return p(d.getHours()) + ":" + p(d.getMinutes());
}

function readWithReader(file: File): Promise<ArrayBuffer> {
  return new Promise<ArrayBuffer>((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => {
      const r = fr.result;
      if (r instanceof ArrayBuffer) resolve(r);
      else reject(new Error("read"));
    };
    fr.onerror = () => reject(new Error("read"));
    fr.readAsArrayBuffer(file);
  });
}

async function readBytes(file: File): Promise<Uint8Array> {
  let lastErr: unknown = null;
  const delays = [0, 300, 900];
  for (let i = 0; i < delays.length; i++) {
    if (i > 0) await sleep(delays[i] ?? 300);
    try {
      const buf = await file.arrayBuffer();
      return new Uint8Array(buf);
    } catch (e) {
      lastErr = e;
    }
    try {
      const buf2 = await readWithReader(file);
      return new Uint8Array(buf2);
    } catch (e2) {
      lastErr = e2;
    }
  }
  throw lastErr ?? new Error("read");
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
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
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

function saveBytes(bytes: Uint8Array, name: string) {
  const blob = new Blob([bytes as BlobPart], { type: "application/octet-stream" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 8000);
}

function numbered(name: string, n: number): string {
  const dot = name.lastIndexOf(".");
  if (dot <= 0) return name + "-" + (n + 1);
  return name.slice(0, dot) + "-" + (n + 1) + name.slice(dot);
}

function labelOf(id: string): string {
  return T.fields[id] ?? id;
}

function propLines(list: Prop[]): string[] {
  return list.map((p) => labelOf(p.id) + ": " + (p.value === "" ? T.present : p.value));
}

function FileCard(props: {
  item: Item;
  opts: Options;
  busy: boolean;
  onRemove: () => void;
  onDownload: () => void;
}) {
  const it = props.item;
  const failed = it.status === "failed";
  const done = it.status === "done";
  const failStyle = RED_CODES.indexOf(it.problemCode) >= 0 ? RED : AMBER;
  const cardStyle: CSSProperties = failed ? failStyle : done ? ACTIVE : BORDER;
  const statusText = failed ? T.statusFailed : done ? T.statusDone : T.statusReady;
  return (
    <li className="card flex flex-col gap-2 p-3" style={cardStyle}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="break-all text-sm font-semibold">{it.name}</p>
          <p className="text-xs opacity-80">
            {(it.kind !== "" ? (T.kinds[it.kind] ?? it.kind) + " - " : "") + fmtSize(it.size) + " - " + statusText}
          </p>
        </div>
        <button
          type="button"
          className={"btn-ghost " + BTN}
          aria-label={T.removeFile(it.name)}
          disabled={props.busy}
          onClick={props.onRemove}
        >
          {T.remove}
        </button>
      </div>
      {failed ? <p className="text-sm">{it.err}</p> : null}
      {!failed && it.err !== "" ? <p className="text-sm">{it.err}</p> : null}
      {!failed ? (
        <div className="flex flex-col gap-1">
          <p className="text-xs font-semibold">{T.foundTitle(it.props.length)}</p>
          {it.props.length === 0 ? <p className="text-sm opacity-80">{T.nothingFound}</p> : null}
          <ul className="flex flex-col gap-1 ps-0">
            {it.props.map((p) => (
              <li key={p.id} className="text-sm">
                <span className="font-medium">{labelOf(p.id)}: </span>
                <span dir="auto" className="break-words">
                  {p.value === "" ? T.present : p.value}
                </span>
                {!done ? (
                  <span className="text-xs opacity-70">{" (" + (props.opts[p.group] === true ? T.willGo : T.willStay) + ")"}</span>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {!failed && it.signed ? (
        <p className="rounded-lg border p-2 text-sm" style={AMBER}>
          {T.signedWarn}
        </p>
      ) : null}
      {!failed && it.extras.length > 0 ? (
        <div className="rounded-lg border p-2" style={AMBER}>
          <p className="text-xs font-semibold">{T.alsoInside}</p>
          <ul className="list-disc ps-5 text-sm">
            {it.extras.map((x) => (
              <li key={x.code} className="text-start">
                {T.extraText(x.code, x.count)}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {done ? (
        <div className="flex flex-col gap-2 rounded-lg border p-2" style={ACTIVE}>
          <p className="text-sm font-semibold">{T.doneTitle + ": " + T.removedLine(it.removed)}</p>
          <p className="text-xs font-semibold">{it.after.length > 0 ? T.leftTitle : T.leftNone}</p>
          {it.after.length > 0 ? (
            <ul className="list-disc ps-5 text-sm">
              {propLines(it.after).map((line, i) => (
                <li key={i} dir="auto" className="break-words text-start">
                  {line}
                </li>
              ))}
            </ul>
          ) : null}
          <div className="flex items-center justify-between gap-2">
            <span className="min-w-0 break-all text-xs opacity-80">{it.outName + " - " + fmtSize(it.outSize)}</span>
            <button type="button" className={"btn-primary " + BTN} onClick={props.onDownload}>
              {T.download}
            </button>
          </div>
        </div>
      ) : null}
    </li>
  );
}

export default function DocumentMetadataRemoverTool() {
  const [items, setItems] = useState([] as Item[]);
  const [opts, setOpts] = useState({ ...DEFAULT_OPTIONS } as Options);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [savedAt, setSavedAt] = useState("");
  const [fileKey, setFileKey] = useState(0);
  const [armed, setArmed] = useState(false);
  const [undoCount, setUndoCount] = useState(0);
  const [readFailed, setReadFailed] = useState(false);
  const originals = useRef(new Map<number, Uint8Array>());
  const outputs = useRef(new Map<number, Uint8Array>());
  const undoStack = useRef([] as RemovedEntry[]);
  const nextId = useRef(1);
  const itemsRef = useRef([] as Item[]);
  const resultRef = useRef(null as unknown as HTMLElement);
  const fileRef = useRef(null as unknown as HTMLInputElement);
  itemsRef.current = items;

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw !== null) {
        const data = JSON.parse(raw) as { opts?: Record<string, boolean> };
        const saved = data.opts;
        if (saved !== undefined && saved !== null) {
          const merged: Options = { ...DEFAULT_OPTIONS };
          for (const g of GROUP_IDS) {
            if (typeof saved[g] === "boolean") merged[g] = saved[g] === true;
          }
          setOpts(merged);
        }
      }
    } catch {
      /* ignore damaged saved settings */
    }
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    const t = window.setTimeout(() => {
      try {
        window.localStorage.setItem(KEY, JSON.stringify({ opts }));
        setSavedAt(timeNow());
      } catch {
        setSavedAt("");
      }
    }, 300);
    return () => window.clearTimeout(t);
  }, [opts, loaded]);

  useEffect(() => {
    if (!armed) return undefined;
    const t = window.setTimeout(() => setArmed(false), 5000);
    return () => window.clearTimeout(t);
  }, [armed]);

  const flash = (msg: string) => {
    setNotice(msg);
  };

  const focusResults = () => {
    window.setTimeout(() => {
      const el = resultRef.current;
      if (el) {
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
        el.focus();
      }
    }, 60);
  };

  const changeOpts = (next: Options) => {
    if (busy || GROUP_IDS.every((g) => next[g] === opts[g])) return;
    setOpts(next);
    const stale = (i: Item): Item =>
      i.status === "done" ? { ...i, status: "ready", after: [], removed: 0, dropped: 0, outName: "", outSize: 0 } : i;
    undoStack.current = undoStack.current.map((e) => ({ ...e, item: stale(e.item), out: new Uint8Array(0) }));
    if (itemsRef.current.some((i) => i.status === "done")) {
      outputs.current.clear();
      setItems((prev) => prev.map(stale));
      flash(T.optionsChanged);
    }
  };

  const toggle = (g: string) => {
    changeOpts({ ...opts, [g]: opts[g] !== true });
  };

  const addPicked = async (list: Picked[]) => {
    let count = itemsRef.current.length;
    let used = 0;
    originals.current.forEach((v) => {
      used += v.length;
    });
    let added = 0;
    let skipped = 0;
    for (const p of list) {
      if (count >= MAX_FILES) {
        skipped++;
        continue;
      }
      const id = nextId.current;
      nextId.current = id + 1;
      const base = blankItem(id, p.name, p.size);
      let item: Item = base;
      if (p.failed) {
        item = { ...base, status: "failed", problemCode: "read", err: T.problems.read ?? "" };
      } else if (p.tooBig) {
        item = { ...base, status: "failed", problemCode: "toobig", err: T.problems.toobig ?? "" };
      } else if (used + p.bytes.length > MAX_TOTAL_BYTES) {
        skipped++;
        continue;
      } else {
        const info = await inspectFile(p.bytes);
        if (info.ok) {
          originals.current.set(id, p.bytes);
          used += p.bytes.length;
          item = { ...base, status: "ready", kind: info.kind, props: info.props, extras: info.extras, signed: info.signed };
        } else {
          item = { ...base, status: "failed", problemCode: info.problem, err: T.problems[info.problem] ?? T.problems.failed ?? "" };
        }
      }
      count++;
      added++;
      const finalItem = item;
      setItems((prev) => [...prev, finalItem]);
      await sleep(0);
    }
    flash(T.added(added, skipped));
  };

  const onPick = async (fl: FileList | null) => {
    if (fl === null || fl.length === 0 || busy) return;
    setBusy(true);
    setReadFailed(false);
    try {
      const got: Picked[] = [];
      let anyFailed = false;
      for (let i = 0; i < fl.length; i++) {
        const f = fl.item(i);
        if (f === null) continue;
        if (f.size > MAX_FILE_BYTES) {
          got.push({ name: f.name, size: f.size, bytes: new Uint8Array(0), tooBig: true, failed: false });
          continue;
        }
        try {
          const bytes = await readBytes(f);
          got.push({ name: f.name, size: f.size, bytes, tooBig: false, failed: false });
        } catch {
          anyFailed = true;
          got.push({ name: f.name, size: f.size, bytes: new Uint8Array(0), tooBig: false, failed: true });
        }
      }
      setFileKey((k) => k + 1);
      if (anyFailed) setReadFailed(true);
      await addPicked(got);
    } catch {
      flash(T.problems.failed ?? "");
    } finally {
      setBusy(false);
    }
  };

  const loadExample = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const files = exampleFiles();
      await addPicked(files.map((f) => ({ name: f.name, size: f.bytes.length, bytes: f.bytes, tooBig: false, failed: false })));
      focusResults();
    } catch {
      flash(T.problems.failed ?? "");
    } finally {
      setBusy(false);
    }
  };

  const cleanAll = async () => {
    if (busy) return;
    const targets = itemsRef.current.filter((i) => i.status !== "failed");
    if (targets.length === 0) {
      flash(T.nothingToClean);
      return;
    }
    if (GROUP_IDS.every((g) => opts[g] !== true)) {
      flash(T.nothingTicked);
      return;
    }
    setBusy(true);
    let okCount = 0;
    let errCount = 0;
    let removedTotal = 0;
    try {
      for (const it of targets) {
        const bytes = originals.current.get(it.id);
        let patch: Partial<Item> = {};
        if (bytes === undefined) {
          patch = { err: T.lostBytes };
          errCount++;
        } else {
          try {
            const r = await cleanFile(bytes, opts);
            if (r.ok) {
              outputs.current.set(it.id, r.out);
              patch = {
                status: "done",
                err: "",
                after: r.after,
                removed: r.removed,
                dropped: r.dropped,
                outName: cleanName(it.name),
                outSize: r.out.length,
              };
              okCount++;
              removedTotal += r.removed;
            } else {
              patch = { err: T.problems[r.problem] ?? T.problems.failed ?? "" };
              errCount++;
            }
          } catch {
            patch = { err: T.cleanFailed };
            errCount++;
          }
        }
        setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, ...patch } : x)));
        await sleep(0);
      }
    } finally {
      setBusy(false);
    }
    flash(T.cleanedNotice(okCount, errCount, removedTotal));
    focusResults();
  };

  const downloadOne = (it: Item) => {
    const out = outputs.current.get(it.id);
    if (out === undefined) {
      flash(T.nothingDone);
      return;
    }
    try {
      saveBytes(out, it.outName);
    } catch {
      flash(T.saveFailed);
    }
  };

  const downloadZip = () => {
    const files: { name: string; data: Uint8Array }[] = [];
    const used: Record<string, number> = {};
    for (const it of itemsRef.current) {
      if (it.status !== "done") continue;
      const out = outputs.current.get(it.id);
      if (out === undefined) continue;
      const n = used[it.outName] ?? 0;
      used[it.outName] = n + 1;
      files.push({ name: n === 0 ? it.outName : numbered(it.outName, n), data: out });
    }
    if (files.length === 0) {
      flash(T.nothingDone);
      return;
    }
    try {
      saveBytes(zipFiles(files), "cleaned-documents.zip");
      flash(T.zipSaved(files.length));
    } catch {
      flash(T.saveFailed);
    }
  };

  const copyReport = async () => {
    const lines: string[] = [T.reportHead, ""];
    for (const it of itemsRef.current) {
      lines.push(it.name + " (" + (T.kinds[it.kind] ?? "") + ")");
      if (it.status === "failed") {
        lines.push("  " + T.reportCannot + ": " + it.err);
        continue;
      }
      lines.push("  " + T.reportFound + ":");
      const found = propLines(it.props);
      if (found.length === 0) lines.push("    " + T.reportNone);
      for (const l of found) lines.push("    " + l);
      if (it.status === "done") {
        lines.push("  " + T.removedLine(it.removed));
        lines.push("  " + T.reportLeft + ":");
        const left = propLines(it.after);
        if (left.length === 0) lines.push("    " + T.reportNone);
        for (const l of left) lines.push("    " + l);
      }
      lines.push("");
    }
    const ok = await copyText(lines.join("\n"));
    flash(ok ? T.copied : T.copyFailed);
  };

  const removeItem = (id: number) => {
    if (busy) return;
    const list = itemsRef.current;
    const index = list.findIndex((x) => x.id === id);
    const item = list[index];
    if (index < 0 || item === undefined) return;
    undoStack.current.push({
      item,
      bytes: originals.current.get(id) ?? new Uint8Array(0),
      out: outputs.current.get(id) ?? new Uint8Array(0),
      index,
    });
    originals.current.delete(id);
    outputs.current.delete(id);
    setItems((prev) => prev.filter((x) => x.id !== id));
    setUndoCount(undoStack.current.length);
    flash(T.removedNotice(item.name));
  };

  const undo = () => {
    if (busy) return;
    const e = undoStack.current.pop();
    if (e === undefined) return;
    if (e.bytes.length > 0) originals.current.set(e.item.id, e.bytes);
    if (e.out.length > 0) outputs.current.set(e.item.id, e.out);
    setItems((prev) => {
      const next = prev.slice();
      next.splice(Math.min(e.index, next.length), 0, e.item);
      return next;
    });
    setUndoCount(undoStack.current.length);
    flash(T.undone);
  };

  const reset = () => {
    if (busy) return;
    if (!armed) {
      setArmed(true);
      return;
    }
    setArmed(false);
    originals.current.clear();
    outputs.current.clear();
    undoStack.current = [];
    setUndoCount(0);
    setItems([]);
    setReadFailed(false);
    flash(T.resetDone);
  };

  const total = items.length;
  const nDone = items.filter((i) => i.status === "done").length;
  const nFailed = items.filter((i) => i.status === "failed").length;
  const nReady = total - nDone - nFailed;
  const removedAll = items.reduce((sum, i) => sum + i.removed, 0);
  const usable = total - nFailed;
  const headline = total === 0 ? T.headlineEmpty : T.headline(total, nReady + nDone, nDone, nFailed, removedAll);

  return (
    <div className="flex flex-col gap-4">
      <section className="card flex flex-col gap-3 p-4" style={BORDER}>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold">{T.inputTitle}</h2>
          <button type="button" className={"btn-secondary " + BTN} onClick={loadExample} disabled={busy}>
            {T.loadExample}
          </button>
        </div>
        <p className="text-sm opacity-80">{T.chooseHint}</p>
        <input
          key={fileKey}
          ref={fileRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => {
            const fl = e.target.files;
            void onPick(fl);
          }}
        />
        <button type="button" className={"btn-primary " + BTN} disabled={busy} onClick={() => fileRef.current.click()}>
          {T.choose}
        </button>
        {readFailed ? (
          <div className="flex flex-col gap-2 rounded-lg border p-2" style={RED}>
            <p className="text-sm">{T.readFailedHelp + " " + (T.problems.read ?? "")}</p>
            <button type="button" className={"btn-secondary " + BTN} onClick={() => window.location.reload()}>
              {T.refresh}
            </button>
          </div>
        ) : null}
      </section>

      <section className="card flex flex-col gap-3 p-4" style={BORDER}>
        <h2 className="text-base font-semibold">{T.optionsTitle}</h2>
        <p className="text-sm opacity-80">{T.optionsHint}</p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            className={"chip " + BTN}
            disabled={busy}
            onClick={() => changeOpts({ ...DEFAULT_OPTIONS })}
          >
            {T.tickAll}
          </button>
          <button
            type="button"
            className={"chip " + BTN}
            disabled={busy}
            onClick={() => changeOpts({ ...NAMES_ONLY })}
          >
            {T.namesOnly}
          </button>
        </div>
        <ul className="flex flex-col gap-2 ps-0">
          {GROUP_IDS.map((g) => (
            <li key={g}>
              <label className="flex min-h-11 items-start gap-3 rounded-lg border p-2" style={opts[g] === true ? ACTIVE : BORDER}>
                <input
                  type="checkbox"
                  className="mt-1 h-5 w-5 shrink-0"
                  disabled={busy}
                  checked={opts[g] === true}
                  onChange={() => toggle(g)}
                />
                <span className="flex flex-col">
                  <span className="text-sm font-medium">{(T.groups[g] ?? { title: g, hint: "" }).title}</span>
                  <span className="text-xs opacity-80">{(T.groups[g] ?? { title: g, hint: "" }).hint}</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      </section>

      <section ref={resultRef} tabIndex={-1} aria-label={T.resultsTitle} className="flex flex-col gap-3 outline-none">
        <h2 className="text-base font-semibold">{T.resultsTitle}</h2>
        {total === 0 ? <p className="text-sm opacity-80">{T.noFiles}</p> : null}
        <ul className="flex flex-col gap-3 ps-0">
          {items.map((it) => (
            <FileCard
              key={it.id}
              item={it}
              opts={opts}
              busy={busy}
              onRemove={() => removeItem(it.id)}
              onDownload={() => downloadOne(it)}
            />
          ))}
        </ul>
      </section>

      <section className="card flex flex-col gap-2 p-4" style={BORDER}>
        <h2 className="text-base font-semibold">{T.limitsTitle}</h2>
        <ul className="list-disc ps-5 text-sm">
          {T.can.map((t, i) => (
            <li key={i} className="text-start">
              {t}
            </li>
          ))}
        </ul>
        <ul className="list-disc ps-5 text-sm">
          {T.limits.map((t, i) => (
            <li key={i} className="text-start">
              {t}
            </li>
          ))}
        </ul>
      </section>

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
          {notice !== "" ? notice : savedAt !== "" ? T.savedAt(savedAt) : ""}
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button type="button" className={"btn-secondary " + BTN} onClick={loadExample} disabled={busy}>
            {T.loadExample}
          </button>
          <button type="button" className={"btn-primary " + BTN} onClick={cleanAll} disabled={busy || usable === 0}>
            {usable === 0 ? T.clean : T.cleanN(usable)}
          </button>
          <button type="button" className={"btn-secondary " + BTN} onClick={downloadZip} disabled={nDone === 0}>
            {T.downloadZip}
          </button>
          <button type="button" className={"btn-secondary " + BTN} onClick={copyReport} disabled={total === 0}>
            {T.copyReport}
          </button>
          <button type="button" className={"btn-ghost " + BTN} onClick={undo} disabled={busy || undoCount === 0}>
            {T.undo}
          </button>
          <button type="button" className={"btn-ghost " + BTN} onClick={reset} disabled={busy || total === 0}>
            {armed ? T.resetArmed : T.reset}
          </button>
        </div>
      </div>
    </div>
  );
}
