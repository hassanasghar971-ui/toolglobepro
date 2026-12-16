"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import {
  MAX_CHARS,
  MAX_LINKS,
  MODE_KEYS,
  VIEW_KEYS,
  defaultSettings,
  emptyProcessed,
  exampleSettings,
  mergeSettings,
  parseNames,
  processText,
  toCsv,
} from "../../lib/tracking-link-engine";
import type { Options, Settings } from "../../lib/tracking-link-engine";
import { T } from "../../lib/tracking-link-text";

const KEY = "tgp-tracking-link-settings";
const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 shrink-0 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const RED = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };
const PAGE = 30;

function nowHHMM(): string {
  const d = new Date();
  return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
}

async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    /* fall back below */
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = value;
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

function download(name: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border p-2" style={BORDER}>
      <p className="text-xs opacity-80">{label}</p>
      <p className="text-lg font-semibold">{value}</p>
    </div>
  );
}

export default function TrackingLinkCleanerTool() {
  const [text, setText] = useState("");
  const [s, setS] = useState(defaultSettings());
  const [loaded, setLoaded] = useState(false);
  const [notice, setNotice] = useState("");
  const [savedAt, setSavedAt] = useState("");
  const [shown, setShown] = useState(PAGE);
  const [armed, setArmed] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [copiedRow, setCopiedRow] = useState(-1);
  const undoRef = useRef({ text: "", s: defaultSettings() });
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);
  const rowTimer = useRef(0);
  const resultRef = useRef(null as unknown as HTMLDivElement);

  const deferred = useDeferredValue(text);

  const computed = useMemo(() => {
    try {
      const o: Options = {
        mode: s.mode,
        unwrap: s.unwrap,
        extras: s.extras,
        removeHash: s.removeHash,
        custom: parseNames(s.custom),
        keep: parseNames(s.keep),
      };
      return { data: processText(deferred, o), failed: false };
    } catch {
      return { data: emptyProcessed(), failed: true };
    }
  }, [deferred, s]);
  const data = computed.data;

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw !== null) setS(mergeSettings(JSON.parse(raw)));
    } catch {
      /* ignore broken saved data */
    }
    setCanShare(typeof navigator.share === "function");
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    const id = window.setTimeout(() => {
      try {
        window.localStorage.setItem(KEY, JSON.stringify(s));
        setSavedAt(nowHHMM());
      } catch {
        setSavedAt("");
      }
    }, 300);
    return () => window.clearTimeout(id);
  }, [s, loaded]);

  useEffect(() => {
    return () => {
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
      window.clearTimeout(rowTimer.current);
    };
  }, []);

  function patch(p: Partial<Settings>): void {
    setS((prev) => ({ ...prev, ...p }));
  }

  function flash(msg: string): void {
    setNotice(msg);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 4000);
  }

  function goResult(): void {
    window.setTimeout(() => {
      const el = resultRef.current;
      if (!el) return;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      el.focus({ preventScroll: true });
    }, 80);
  }

  function snapshot(): void {
    undoRef.current = { text, s };
    setCanUndo(true);
  }

  function loadExample(): void {
    snapshot();
    setText(T.exampleText);
    setS(exampleSettings());
    setShown(PAGE);
    flash(T.noticeLoaded);
    goResult();
  }

  async function pasteNow(): Promise<void> {
    try {
      const t = await navigator.clipboard.readText();
      if (t === "") {
        flash(T.noticePasteEmpty);
        return;
      }
      snapshot();
      setText(t.slice(0, MAX_CHARS));
      setShown(PAGE);
      flash(T.noticePasted);
      goResult();
    } catch {
      flash(T.noticePasteFail);
    }
  }

  function clearText(): void {
    if (text === "") return;
    snapshot();
    setText("");
    setShown(PAGE);
    flash(T.noticeCleared);
  }

  function resetTap(): void {
    if (!armed) {
      setArmed(true);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => setArmed(false), 5000);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    snapshot();
    setText("");
    setS(defaultSettings());
    setShown(PAGE);
    flash(T.noticeReset);
  }

  function undoTap(): void {
    if (!canUndo) {
      flash(T.noticeNoUndo);
      return;
    }
    const u = undoRef.current;
    setText(u.text);
    setS(u.s);
    setCanUndo(false);
    setShown(PAGE);
    flash(T.noticeUndo);
  }

  async function copyAll(kind: string): Promise<void> {
    const value = kind === "links" ? data.links.join("\n") : data.text;
    if (value === "") {
      flash(T.noticeNothing);
      return;
    }
    const ok = await copyText(value);
    flash(ok ? (kind === "links" ? T.noticeCopiedLinks : T.noticeCopiedText) : T.copyFail);
  }

  async function copyRow(i: number, value: string): Promise<void> {
    const ok = await copyText(value);
    if (ok) {
      setCopiedRow(i);
      window.clearTimeout(rowTimer.current);
      rowTimer.current = window.setTimeout(() => setCopiedRow(-1), 1500);
      flash(T.noticeCopiedRow);
    } else {
      flash(T.copyFail);
    }
  }

  async function shareNow(): Promise<void> {
    if (data.text === "") {
      flash(T.noticeNothing);
      return;
    }
    try {
      await navigator.share({ text: data.text });
    } catch {
      /* cancelled by the user */
    }
  }

  function dlText(): void {
    const value = s.view === "links" ? data.links.join("\n") : data.text;
    if (value === "") {
      flash(T.noticeNothing);
      return;
    }
    try {
      download("cleaned-links.txt", value, "text/plain;charset=utf-8");
      flash(T.noticeDownloaded);
    } catch {
      flash(T.downloadFail);
    }
  }

  function dlCsv(): void {
    if (data.results.length === 0) {
      flash(T.noticeNothing);
      return;
    }
    try {
      const bom = String.fromCharCode(0xfeff);
      download(
        "cleaned-links.csv",
        bom + toCsv(data.results, T.csvHead, T.csvYes, T.csvNo),
        "text/csv;charset=utf-8"
      );
      flash(T.noticeDownloaded);
    } catch {
      flash(T.downloadFail);
    }
  }

  const sm = data.summary;
  const output = s.view === "links" ? data.links.join("\n") : data.text;
  const keepEmpty = s.mode === "keep" && parseNames(s.keep).length === 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={T.modeLabel}>
        {MODE_KEYS.map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={s.mode === k}
            onClick={() => patch({ mode: k })}
            className="chip min-h-11 shrink-0 whitespace-nowrap"
            style={s.mode === k ? ACTIVE : BORDER}
          >
            {T.modes[k] ?? k}
          </button>
        ))}
      </div>

      <div className="card flex flex-col gap-2 p-4">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="tlc-input" className="text-sm font-semibold">
            {T.inputTitle}
          </label>
          <button type="button" onClick={loadExample} className={"btn-secondary " + BTN}>
            {T.loadExample}
          </button>
        </div>
        <p className="text-xs opacity-80">{T.inputHelp}</p>
        <textarea
          id="tlc-input"
          dir="auto"
          rows={7}
          maxLength={MAX_CHARS}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setShown(PAGE);
          }}
          placeholder={T.placeholder}
          spellCheck={false}
          className="input w-full font-mono text-sm"
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs opacity-80">{T.charCount(text.length, MAX_CHARS)}</p>
          <div className="flex gap-2">
            <button type="button" onClick={pasteNow} className={"btn-secondary " + BTN}>
              {T.paste}
            </button>
            <button type="button" onClick={clearText} className={"btn-ghost " + BTN}>
              {T.clear}
            </button>
          </div>
        </div>
        {text.length >= MAX_CHARS ? (
          <p className="rounded-xl border p-2 text-xs" style={AMBER}>
            {T.charLimit}
          </p>
        ) : null}
      </div>

      <div className="card flex flex-col gap-1 p-4">
        <h2 className="text-base font-semibold">{T.optionsTitle}</h2>

        <label className="flex min-h-11 items-start gap-3 py-1">
          <input
            type="checkbox"
            className="mt-1 h-5 w-5 shrink-0"
            checked={s.unwrap}
            onChange={(e) => patch({ unwrap: e.target.checked })}
          />
          <span className="text-sm">
            <span className="font-medium">{T.unwrapLabel}</span>
            <span className="block text-xs opacity-80">{T.unwrapHelp}</span>
          </span>
        </label>

        {s.mode === "trackers" ? (
          <label className="flex min-h-11 items-start gap-3 py-1">
            <input
              type="checkbox"
              className="mt-1 h-5 w-5 shrink-0"
              checked={s.extras}
              onChange={(e) => patch({ extras: e.target.checked })}
            />
            <span className="text-sm">
              <span className="font-medium">{T.extrasLabel}</span>
              <span className="block text-xs opacity-80">{T.extrasHelp}</span>
            </span>
          </label>
        ) : null}

        <label className="flex min-h-11 items-start gap-3 py-1">
          <input
            type="checkbox"
            className="mt-1 h-5 w-5 shrink-0"
            checked={s.removeHash}
            onChange={(e) => patch({ removeHash: e.target.checked })}
          />
          <span className="text-sm">
            <span className="font-medium">{T.hashLabel}</span>
            <span className="block text-xs opacity-80">{T.hashHelp}</span>
          </span>
        </label>

        {s.mode === "trackers" ? (
          <div className="flex flex-col gap-1 pt-1">
            <label htmlFor="tlc-custom" className="text-sm font-medium">
              {T.customLabel}
            </label>
            <input
              id="tlc-custom"
              type="text"
              dir="ltr"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={s.custom}
              onChange={(e) => patch({ custom: e.target.value.slice(0, 500) })}
              placeholder={T.customPlaceholder}
              className="input w-full min-h-11"
            />
            <p className="text-xs opacity-80">{T.customHelp}</p>
          </div>
        ) : null}

        {s.mode === "keep" ? (
          <div className="flex flex-col gap-1 pt-1">
            <label htmlFor="tlc-keep" className="text-sm font-medium">
              {T.keepLabel}
            </label>
            <input
              id="tlc-keep"
              type="text"
              dir="ltr"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={s.keep}
              onChange={(e) => patch({ keep: e.target.value.slice(0, 500) })}
              placeholder={T.keepPlaceholder}
              className="input w-full min-h-11"
            />
            <p className="text-xs opacity-80">{T.keepHelp}</p>
            {keepEmpty ? (
              <p className="rounded-xl border p-2 text-xs" style={AMBER}>
                {T.keepEmpty}
              </p>
            ) : null}
          </div>
        ) : null}

        {s.mode === "all" ? (
          <p className="rounded-xl border p-2 text-xs" style={AMBER}>
            {T.allNote}
          </p>
        ) : null}

        <p className="pt-1 text-xs opacity-80">
          {(savedAt !== "" ? T.savedAt(savedAt) + ". " : "") + T.savedNote}
        </p>
      </div>

      <div ref={resultRef} tabIndex={-1} className="card flex flex-col gap-3 p-4 outline-none">
        <h2 className="text-base font-semibold">{T.resultTitle}</h2>

        {computed.failed ? (
          <p className="rounded-xl border p-3 text-sm" style={RED} role="alert">
            {T.failMsg}
          </p>
        ) : null}

        {!computed.failed && text === "" ? <p className="text-sm opacity-80">{T.empty}</p> : null}

        {!computed.failed && text !== "" && sm.found === 0 ? (
          <p className="rounded-xl border p-3 text-sm" style={AMBER}>
            {T.noLinks}
          </p>
        ) : null}

        {sm.found > 0 ? (
          <>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <Stat label={T.statFound} value={sm.found} />
              <Stat label={T.statChanged} value={sm.changed} />
              <Stat label={T.statClean} value={sm.unchanged} />
              <Stat label={T.statRemoved} value={sm.removedTotal} />
              <Stat label={T.statUnwrapped} value={sm.unwrappedCount} />
              {sm.invalid > 0 ? <Stat label={T.statInvalid} value={sm.invalid} /> : null}
            </div>

            {data.capped ? (
              <p className="rounded-xl border p-2 text-xs" style={AMBER}>
                {T.capped(MAX_LINKS)}
              </p>
            ) : null}

            <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={T.viewLabel}>
              {VIEW_KEYS.map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={s.view === k}
                  onClick={() => patch({ view: k })}
                  className="chip min-h-11 shrink-0 whitespace-nowrap"
                  style={s.view === k ? ACTIVE : BORDER}
                >
                  {T.views[k] ?? k}
                </button>
              ))}
            </div>

            <textarea
              readOnly
              dir="auto"
              rows={6}
              value={output}
              aria-label={T.outputLabel}
              className="input w-full font-mono text-sm"
            />

            <ul className="flex list-none flex-col gap-2 p-0">
              {data.results.slice(0, shown).map((r, i) => (
                <li
                  key={i}
                  className="rounded-xl border p-3"
                  style={r.ok ? (r.changed ? ACTIVE : BORDER) : AMBER}
                >
                  <p className="text-xs font-semibold">
                    {i + 1 + ". " + (r.ok ? (r.changed ? T.statusCleaned : T.statusClean) : r.reason === "long" ? T.statusLong : T.statusBad)}
                  </p>
                  <p className="mt-1 break-all text-sm">{r.ok ? r.cleaned : r.original.slice(0, 200)}</p>
                  {r.removed.length > 0 ? (
                    <p className="mt-1 break-all text-xs opacity-80">{T.removedLine(r.removed.join(", "))}</p>
                  ) : null}
                  {r.unwrapped ? <p className="mt-1 text-xs opacity-80">{T.unwrappedLine}</p> : null}
                  {r.hashRemoved ? <p className="mt-1 text-xs opacity-80">{T.hashLine}</p> : null}
                  {r.ok && r.changed ? (
                    <details className="mt-1">
                      <summary className="min-h-11 cursor-pointer py-2 text-sm">{T.originalLabel}</summary>
                      <p className="break-all text-xs opacity-80">{r.original}</p>
                    </details>
                  ) : null}
                  {r.ok ? (
                    <div className="mt-2 flex gap-2">
                      <button
                        type="button"
                        onClick={() => copyRow(i, r.cleaned)}
                        className={"btn-secondary " + BTN}
                      >
                        {copiedRow === i ? T.copied : T.copy}
                      </button>
                      <a
                        href={r.cleaned}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className={"btn-ghost " + BTN}
                      >
                        {T.open}
                      </a>
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>

            {data.results.length > shown ? (
              <button
                type="button"
                onClick={() => setShown((n) => n + PAGE)}
                className={"btn-secondary " + BTN}
              >
                {T.showMore(Math.min(PAGE, data.results.length - shown))}
              </button>
            ) : null}
          </>
        ) : null}
      </div>

      <div className="card p-4">
        <h2 className="text-base font-semibold">{T.limitsTitle}</h2>
        <ul className="mt-2 list-disc space-y-1 ps-5 text-sm">
          {T.limits.map((line, i) => (
            <li key={i} className="text-start">
              {line}
            </li>
          ))}
        </ul>
      </div>

      <p className="text-xs opacity-80">{T.privacy}</p>

      <div
        className="sticky bottom-0 z-10 flex flex-col gap-1 rounded-xl border p-2"
        style={{
          background: "rgba(128,128,128,0.2)",
          backdropFilter: "blur(10px)",
          borderColor: "rgba(128,128,128,0.35)",
        }}
      >
        <p className="text-sm font-semibold">
          {sm.found === 0 ? T.headNone : T.headFound(sm.found, sm.changed)}
        </p>
        <p className="min-h-5 text-xs" role="status" aria-live="polite">
          {notice}
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button type="button" onClick={() => copyAll("text")} className={"btn-primary " + BTN}>
            {T.copyText}
          </button>
          <button type="button" onClick={() => copyAll("links")} className={"btn-secondary " + BTN}>
            {T.copyLinks}
          </button>
          {canShare ? (
            <button type="button" onClick={shareNow} className={"btn-secondary " + BTN}>
              {T.share}
            </button>
          ) : null}
          <button type="button" onClick={loadExample} className={"btn-secondary " + BTN}>
            {T.loadExample}
          </button>
          <button type="button" onClick={undoTap} disabled={!canUndo} className={"btn-ghost " + BTN}>
            {T.undo}
          </button>
          <button type="button" onClick={resetTap} className={"btn-ghost " + BTN}>
            {armed ? T.resetArmed : T.reset}
          </button>
          <button type="button" onClick={dlText} className={"btn-secondary " + BTN}>
            {T.downloadTxt}
          </button>
          <button type="button" onClick={dlCsv} className={"btn-secondary " + BTN}>
            {T.downloadCsv}
          </button>
        </div>
      </div>
    </div>
  );
}
