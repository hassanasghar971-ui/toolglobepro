"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import {
  BG_KEYS,
  DEFAULTS,
  EXAMPLE_DATA,
  KIND_KEYS,
  MAX_FILE_BYTES,
  MAX_TEXT_CHARS,
  PALETTE_KEYS,
  SIZE_KEYS,
  SORT_KEYS,
  buildChart,
  cleanSettings,
  fileStem,
  makeBackup,
  readBackup,
} from "../../lib/chart-maker-engine";
import type { BuildResult, Settings } from "../../lib/chart-maker-engine";
import { T } from "../../lib/chart-maker-text";

const KEY_S = "tgp-chart-maker-settings";
const KEY_D = "tgp-chart-maker-data";
const WORDS = { series: T.seriesWord, other: T.otherWord };
const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 shrink-0 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const RED = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };

interface Snap {
  text: string;
  settings: Settings;
}

interface Box {
  r: BuildResult;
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

function svgToPng(svg: string, w: number, h: number): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const ctx = c.getContext("2d");
        if (!ctx) {
          reject(new Error("ctx"));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        c.toBlob((b) => {
          if (b) resolve(b);
          else reject(new Error("blob"));
        }, "image/png");
      } catch (e) {
        reject(e instanceof Error ? e : new Error("draw"));
      }
    };
    img.onerror = () => {
      reject(new Error("img"));
    };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  });
}

function noteList(r: BuildResult): string[] {
  const out: string[] = [];
  if (r.skipped > 0) out.push(T.noteSkipped(r.skipped));
  if (r.badCells > 0) out.push(T.noteBad(r.badCells));
  if (r.ignored > 0) out.push(T.noteIgnored(r.ignored));
  if (r.grouped > 0) out.push(T.noteGrouped(r.grouped));
  if (r.rowsCut > 0) out.push(T.noteRowsCut(r.rowsCut));
  if (r.seriesCut > 0) out.push(T.noteSeriesCut(r.seriesCut));
  if (r.firstOnly) out.push(T.noteFirstOnly);
  if (r.crowded) out.push(T.noteCrowded);
  return out;
}

function reasonText(r: BuildResult): string {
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

export default function ChartMakerTool() {
  const [settings, setSettings] = useState(DEFAULTS);
  const [loaded, setLoaded] = useState(false);
  const [savedAt, setSavedAt] = useState("");
  const [text, setText] = useState("");
  const [fileKey, setFileKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [armed, setArmed] = useState(false);
  const [undoStack, setUndoStack] = useState([] as Snap[]);
  const resultRef = useRef(null as unknown as HTMLDivElement);
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);

  const deferredText = useDeferredValue(text);
  const ds = useDeferredValue(settings);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY_S);
      if (raw) {
        setSettings(cleanSettings(JSON.parse(raw) as Partial<Settings>));
      }
      const d = window.localStorage.getItem(KEY_D);
      if (d) setText(d.slice(0, MAX_TEXT_CHARS));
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
        window.localStorage.setItem(KEY_S, JSON.stringify(settings));
        window.localStorage.setItem(KEY_D, text.slice(0, MAX_TEXT_CHARS));
        setSavedAt(nowHm());
      } catch {
        setSavedAt("");
      }
    }, 300);
    return () => {
      window.clearTimeout(id);
    };
  }, [settings, text, loaded]);

  useEffect(() => {
    return () => {
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
    };
  }, []);

  const built = useMemo((): Box => {
    try {
      return { r: buildChart(deferredText, ds, WORDS), err: "" };
    } catch {
      return { r: buildChart("", ds, WORDS), err: T.crash };
    }
  }, [deferredText, ds]);

  const imgSrc = useMemo((): string => {
    return built.r.ok ? "data:image/svg+xml;charset=utf-8," + encodeURIComponent(built.r.svg) : "";
  }, [built]);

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
    setUndoStack((prev) => prev.slice(-9).concat([{ text, settings }]));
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

  const loadExample = () => {
    pushUndo();
    setError("");
    setText(EXAMPLE_DATA);
    if (settings.title.trim() === "") patch({ title: T.exampleTitle });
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
      setError("");
      showResult();
    } catch {
      say(T.pasteFail);
    }
  };

  const loadDataFile = async (f: File) => {
    setError("");
    if (f.size > MAX_FILE_BYTES) {
      setError(T.tooBig(f.name));
      return;
    }
    setBusy(true);
    try {
      const bytes = await readFileBytes(f);
      const t = new TextDecoder("utf-8").decode(bytes as BufferSource);
      pushUndo();
      setText(t);
      say(T.fileLoaded(f.name));
      showResult();
    } catch {
      setError(T.readFail(f.name));
    } finally {
      setBusy(false);
    }
  };

  const restoreFrom = async (f: File) => {
    setError("");
    if (f.size > MAX_FILE_BYTES) {
      setError(T.tooBig(f.name));
      return;
    }
    setBusy(true);
    try {
      const bytes = await readFileBytes(f);
      const raw = new TextDecoder("utf-8").decode(bytes as BufferSource);
      const b = readBackup(raw);
      if (!b.ok) {
        setError(T.restoreBad);
        return;
      }
      pushUndo();
      setSettings(b.settings);
      setText(b.text);
      say(T.restoreOk);
      showResult();
    } catch {
      setError(T.readFail(f.name));
    } finally {
      setBusy(false);
    }
  };

  const onPickData = (e: ChangeEvent<HTMLInputElement>) => {
    const fl = e.target.files;
    const f = fl ? fl[0] : undefined;
    setFileKey((k) => k + 1);
    if (f) void loadDataFile(f);
  };

  const onPickBackup = (e: ChangeEvent<HTMLInputElement>) => {
    const fl = e.target.files;
    const f = fl ? fl[0] : undefined;
    setFileKey((k) => k + 1);
    if (f) void restoreFrom(f);
  };

  const clearText = () => {
    pushUndo();
    setText("");
    setError("");
  };

  const downloadPng = async () => {
    if (!built.r.ok) return;
    try {
      const blob = await svgToPng(built.r.svg, built.r.width, built.r.height);
      saveBlob(blob, fileStem(settings.title) + ".png");
      say(T.pngSaved);
    } catch {
      setError(T.pngFail);
    }
  };

  const downloadSvg = () => {
    if (!built.r.ok) return;
    saveBlob(new Blob([built.r.svg], { type: "image/svg+xml" }), fileStem(settings.title) + ".svg");
    say(T.svgSaved);
  };

  const copySvg = async () => {
    if (!built.r.ok) return;
    try {
      await navigator.clipboard.writeText(built.r.svg);
      say(T.copied);
    } catch {
      say(T.copyFail);
    }
  };

  const downloadBackup = () => {
    saveBlob(
      new Blob([makeBackup(settings, text)], { type: "application/json" }),
      "chart-maker-backup.json",
    );
    say(T.backupSaved);
  };

  const doUndo = () => {
    const last = undoStack[undoStack.length - 1];
    if (!last) return;
    setText(last.text);
    setSettings(last.settings);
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
    setError("");
    say(T.resetDone);
  };

  const kindName = lab(T.kinds, settings.kind);
  const notes = noteList(built.r);

  let headline: string = T.headIdle;
  if (built.err !== "") headline = T.headError;
  else if (built.r.ok) headline = T.head(lab(T.kinds, ds.kind), built.r.rows, built.r.seriesCount);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold">{T.kindTitle}</span>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {KIND_KEYS.map((k) => (
            <Chip
              key={k}
              label={lab(T.kinds, k)}
              on={settings.kind === k}
              onClick={() => {
                patch({ kind: k });
              }}
            />
          ))}
        </div>
      </div>

      <div className="card flex flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="cm-input" className="text-sm font-semibold">
            {T.inputLabel}
          </label>
          <button type="button" className={"btn-ghost " + BTN} onClick={loadExample}>
            {T.loadExample}
          </button>
        </div>
        <textarea
          id="cm-input"
          dir="auto"
          rows={8}
          spellCheck={false}
          className="input font-mono text-sm"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
          }}
          placeholder={T.placeholder}
        />
        <p className="text-xs opacity-80">{T.inputHelp}</p>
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
            {T.pickFile}
            <input key={"d" + String(fileKey)} type="file" className="sr-only" disabled={busy} onChange={onPickData} />
          </label>
          <button type="button" className={"btn-secondary " + BTN} onClick={clearText}>
            {T.clear}
          </button>
        </div>
        {busy ? <p className="text-sm">{T.reading}</p> : null}
      </div>

      <div className="card flex flex-col gap-4 p-4">
        <h2 className="text-base font-semibold">{T.optionsTitle}</h2>

        <div className="flex flex-col gap-2">
          <label htmlFor="cm-title" className="text-sm font-semibold">
            {T.titleLabel}
          </label>
          <input
            id="cm-title"
            type="text"
            dir="auto"
            maxLength={80}
            autoComplete="off"
            className="input"
            value={settings.title}
            onChange={(e) => {
              patch({ title: e.target.value });
            }}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-2">
            <label htmlFor="cm-prefix" className="text-sm font-semibold">
              {T.prefixLabel}
            </label>
            <input
              id="cm-prefix"
              type="text"
              dir="ltr"
              maxLength={6}
              autoComplete="off"
              className="input"
              value={settings.prefix}
              onChange={(e) => {
                patch({ prefix: e.target.value });
              }}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="cm-suffix" className="text-sm font-semibold">
              {T.suffixLabel}
            </label>
            <input
              id="cm-suffix"
              type="text"
              dir="ltr"
              maxLength={6}
              autoComplete="off"
              className="input"
              value={settings.suffix}
              onChange={(e) => {
                patch({ suffix: e.target.value });
              }}
            />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold">{T.paletteTitle}</span>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {PALETTE_KEYS.map((k) => (
              <Chip
                key={k}
                label={lab(T.palettes, k)}
                on={settings.palette === k}
                onClick={() => {
                  patch({ palette: k });
                }}
              />
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold">{T.sizeTitle}</span>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {SIZE_KEYS.map((k) => (
              <Chip
                key={k}
                label={lab(T.sizes, k)}
                on={settings.size === k}
                onClick={() => {
                  patch({ size: k });
                }}
              />
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold">{T.bgTitle}</span>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {BG_KEYS.map((k) => (
              <Chip
                key={k}
                label={lab(T.bgs, k)}
                on={settings.bg === k}
                onClick={() => {
                  patch({ bg: k });
                }}
              />
            ))}
          </div>
          {settings.bg === "clear" ? <p className="text-xs opacity-80">{T.bgClearNote}</p> : null}
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold">{T.sortTitle}</span>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {SORT_KEYS.map((k) => (
              <Chip
                key={k}
                label={lab(T.sorts, k)}
                on={settings.sort === k}
                onClick={() => {
                  patch({ sort: k });
                }}
              />
            ))}
          </div>
          <p className="text-xs opacity-80">{T.sortNote}</p>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          <Chip
            label={T.showValues}
            on={settings.showValues}
            onClick={() => {
              patch({ showValues: !settings.showValues });
            }}
          />
          <Chip
            label={T.grid}
            on={settings.grid}
            onClick={() => {
              patch({ grid: !settings.grid });
            }}
          />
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
        {built.err !== "" ? (
          <div role="alert" className="rounded-xl border p-3 text-sm" style={RED}>
            {built.err}
          </div>
        ) : null}
        {built.err === "" && built.r.ok ? (
          <>
            {notes.length > 0 ? (
              <div className="rounded-xl border p-3 text-sm" style={AMBER} role="status">
                <ul className="list-disc ps-5">
                  {notes.map((n, i) => (
                    <li key={i} className="text-start">
                      {n}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <div className="overflow-hidden rounded-xl border" style={{ ...BORDER, background: "rgba(128,128,128,0.15)" }}>
              <img
                src={imgSrc}
                alt={T.previewAlt(lab(T.kinds, ds.kind), built.r.rows, built.r.seriesCount, ds.title)}
                width={built.r.width}
                height={built.r.height}
                className="h-auto w-full"
              />
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                className={"btn-primary " + BTN}
                onClick={() => {
                  void downloadPng();
                }}
              >
                {T.downloadPng}
              </button>
              <button type="button" className={"btn-secondary " + BTN} onClick={downloadSvg}>
                {T.downloadSvg}
              </button>
              <button
                type="button"
                className={"btn-secondary " + BTN}
                onClick={() => {
                  void copySvg();
                }}
              >
                {T.copySvg}
              </button>
            </div>
          </>
        ) : null}
        {built.err === "" && !built.r.ok && built.r.reason === "empty" ? (
          <p className="text-sm opacity-80">{T.emptyHint}</p>
        ) : null}
        {built.err === "" && !built.r.ok && built.r.reason !== "empty" ? (
          <div className="rounded-xl border p-3 text-sm" style={AMBER} role="status">
            <p>{reasonText(built.r)}</p>
            {notes.length > 0 ? (
              <ul className="mt-1 list-disc ps-5">
                {notes.map((n, i) => (
                  <li key={i} className="text-start">
                    {n}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="card flex flex-col gap-3 p-4">
        <h2 className="text-base font-semibold">{T.backupTitle}</h2>
        <p className="text-sm opacity-80">{T.backupHelp}</p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button type="button" className={"btn-secondary " + BTN} onClick={downloadBackup}>
            {T.backup}
          </button>
          <label className={"btn-secondary cursor-pointer focus-within:ring-2 " + BTN}>
            {T.restore}
            <input key={"b" + String(fileKey)} type="file" className="sr-only" disabled={busy} onChange={onPickBackup} />
          </label>
        </div>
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
          <button
            type="button"
            className={"btn-primary " + BTN}
            disabled={!built.r.ok}
            onClick={() => {
              void downloadPng();
            }}
          >
            {T.downloadPng}
          </button>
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
        <p className="sr-only">{kindName}</p>
      </div>
    </div>
  );
}
