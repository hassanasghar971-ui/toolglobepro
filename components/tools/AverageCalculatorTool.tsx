// File path: components/tools/AverageCalculatorTool.tsx (verify exact path in your repo)
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { T } from "../../lib/average-calculator-text";
import {
  DEC_IDS,
  MAX_CHARS,
  MAX_NUMBERS,
  Q_IDS,
  TAB_IDS,
  cleanSettings,
  computeStats,
  computeWeighted,
  csvCell,
  decodeShare,
  defaultSettings,
  emptyForm,
  encodeShare,
  parseList,
  parsePairs,
  rowsForStats,
  rowsForWeighted,
  stepsForStats,
  stepsForWeighted,
} from "../../lib/average-calculator-engine";
import type {
  Form,
  Row,
  Settings,
  Step,
} from "../../lib/average-calculator-engine";

const KEY = "tgp-average-calculator-settings";
const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 shrink-0 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER: CSSProperties = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE: CSSProperties = {
  borderColor: "rgba(34,197,94,0.8)",
  background: "rgba(34,197,94,0.15)",
};
const AMBER: CSSProperties = {
  borderColor: "rgba(245,158,11,0.7)",
  background: "rgba(245,158,11,0.12)",
};
const RED: CSSProperties = {
  borderColor: "rgba(239,68,68,0.7)",
  background: "rgba(239,68,68,0.1)",
};
const BAR: CSSProperties = {
  background: "rgba(128,128,128,0.2)",
  backdropFilter: "blur(10px)",
  borderColor: "rgba(128,128,128,0.35)",
};

interface Snap {
  text: string;
  wtext: string;
}

interface Calc {
  kind: string;
  rows: Row[];
  head: Row[];
  steps: Step[];
  notes: string[];
  message: string;
  found: number;
}

function pad2(n: number): string {
  return n < 10 ? "0" + n : String(n);
}

function nowHHMM(): string {
  const d = new Date();
  return pad2(d.getHours()) + ":" + pad2(d.getMinutes());
}

function shown(r: Row): string {
  return r.code !== "" ? (T.notes[r.code] ?? "") : r.value;
}

function labelOf(id: string): string {
  return T.rowLabels[id] ?? id;
}

async function copyText(s: string): Promise<boolean> {
  try {
    if (
      typeof navigator !== "undefined" &&
      typeof navigator.clipboard !== "undefined"
    ) {
      await navigator.clipboard.writeText(s);
      return true;
    }
  } catch {
    /* try the older way below */
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = s;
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

function downloadText(name: string, text: string): void {
  const bom = String.fromCharCode(0xfeff);
  const blob = new Blob([bom + text], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function safeCsvCell(s: string): string {
  const isNumber = /^-?\d+(\.\d+)?(e[+-]?\d+)?$/i.test(s);
  const risky = !isNumber && /^[=+\-@\t\r]/.test(s);
  return csvCell(risky ? "'" + s : s);
}

function buildCsv(rows: Row[]): string {
  const lines = [safeCsvCell(T.csvMeasure) + "," + safeCsvCell(T.csvValue)];
  for (const r of rows) {
    lines.push(safeCsvCell(labelOf(r.id)) + "," + safeCsvCell(shown(r)));
  }
  return lines.join("\r\n") + "\r\n";
}

function runCalc(set: Settings, form: Form): Calc {
  const out: Calc = {
    kind: "empty",
    rows: [],
    head: [],
    steps: [],
    notes: [],
    message: "",
    found: 0,
  };
  try {
    if (set.tab === "weighted") {
      const p = parsePairs(form.wtext);
      out.found = p.pairs.length;
      if (p.badLines.length > 0) out.notes.push(T.badLinesNote(p.badLines));
      if (p.tooMany) out.notes.push(T.tooManyNote(MAX_NUMBERS));
      if (p.pairs.length === 0) {
        if (form.wtext.trim().length > 0) {
          out.kind = "cannot";
          out.message = T.errors["noPairs"] ?? "";
        }
        return out;
      }
      const w = computeWeighted(p.pairs);
      if (w.err !== "") {
        out.kind = "cannot";
        out.message = T.errors[w.err] ?? T.errors["fail"] ?? "";
        return out;
      }
      out.rows = rowsForWeighted(w, set.dec);
      out.head = out.rows.filter((r: Row) => r.id === "wmean");
      out.steps = stepsForWeighted(p.pairs, w, set.dec);
      out.kind = "ok";
      return out;
    }
    const p = parseList(form.text);
    out.found = p.values.length;
    if (p.badCount > 0) out.notes.push(T.badNote(p.badCount, p.bad));
    if (p.tooMany) out.notes.push(T.tooManyNote(MAX_NUMBERS));
    if (p.values.length === 0) {
      if (form.text.trim().length > 0) {
        out.kind = "cannot";
        out.message = T.errors["noNumbers"] ?? "";
      }
      return out;
    }
    const st = computeStats(p.values, set.q);
    out.rows = rowsForStats(st, set.dec);
    const headIds = ["mean", "median", "mode"];
    out.head = out.rows.filter((r: Row) => headIds.includes(r.id));
    out.steps = stepsForStats(st, set.dec);
    out.kind = "ok";
    return out;
  } catch {
    out.kind = "fail";
    out.message = T.errors["fail"] ?? "";
    out.rows = [];
    out.head = [];
    out.steps = [];
    return out;
  }
}

export default function AverageCalculatorTool() {
  const [set, setSet] = useState(defaultSettings());
  const [form, setForm] = useState(emptyForm());
  const [loaded, setLoaded] = useState(false);
  const [notice, setNotice] = useState("");
  const [savedAt, setSavedAt] = useState("");
  const [armed, setArmed] = useState(false);
  const [canPaste, setCanPaste] = useState(false);
  const [undoCount, setUndoCount] = useState(0);
  const snaps = useRef(new Array<Snap>());
  const lastPush = useRef(0);
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);
  const focusTimer = useRef(0);
  const resultRef = useRef<HTMLDivElement | null>(null);

  const say = useCallback((msg: string) => {
    setNotice(msg);
    if (noticeTimer.current > 0) window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 4500);
  }, []);

  const focusResult = useCallback(() => {
    if (focusTimer.current > 0) window.clearTimeout(focusTimer.current);
    focusTimer.current = window.setTimeout(() => {
      const el = resultRef.current;
      if (!el) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      el.focus({ preventScroll: true });
    }, 120);
  }, []);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) setSet(cleanSettings(JSON.parse(raw)));
    } catch {
      /* ignore broken saved data */
    }
    try {
      const h = window.location.hash;
      if (h.startsWith("#s=")) {
        const d = decodeShare(h.slice(3));
        if (d.ok) {
          setSet(d.settings);
          setForm(d.form);
          say(T.sharedLoaded);
        } else {
          say(T.sharedBad);
        }
      }
    } catch {
      /* ignore */
    }
    setCanPaste(
      typeof navigator !== "undefined" &&
        typeof navigator.clipboard !== "undefined" &&
        typeof navigator.clipboard.readText === "function",
    );
    setLoaded(true);
    return undefined;
  }, [say]);

  useEffect(() => {
    if (!loaded) return undefined;
    const id = window.setTimeout(() => {
      try {
        window.localStorage.setItem(KEY, JSON.stringify(set));
        setSavedAt(nowHHMM());
      } catch {
        setSavedAt("");
      }
    }, 300);
    return () => window.clearTimeout(id);
  }, [set, loaded]);

  useEffect(() => {
    return () => {
      if (noticeTimer.current > 0) window.clearTimeout(noticeTimer.current);
      if (armTimer.current > 0) window.clearTimeout(armTimer.current);
      if (focusTimer.current > 0) window.clearTimeout(focusTimer.current);
    };
  }, []);

  const calc = useMemo(() => runCalc(set, form), [set, form]);
  const isW = set.tab === "weighted";
  const value = isW ? form.wtext : form.text;
  const okNow = calc.kind === "ok";

  function pushSnap(force: boolean): void {
    const now = Date.now();
    if (!force && now - lastPush.current < 1200) return;
    lastPush.current = now;
    snaps.current.push({ text: form.text, wtext: form.wtext });
    if (snaps.current.length > 10) snaps.current.shift();
    setUndoCount(snaps.current.length);
  }

  function onText(v: string): void {
    pushSnap(false);
    const cut = v.length > MAX_CHARS ? v.slice(0, MAX_CHARS) : v;
    if (v.length > MAX_CHARS) say(T.truncated(MAX_CHARS));
    if (isW) setForm({ text: form.text, wtext: cut });
    else setForm({ text: cut, wtext: form.wtext });
  }

  function onExample(): void {
    pushSnap(true);
    if (isW) setForm({ text: form.text, wtext: T.exampleWeighted });
    else setForm({ text: T.exampleStats, wtext: form.wtext });
    say(T.exampleLoaded);
    focusResult();
  }

  async function onPaste(): Promise<void> {
    try {
      const t = await navigator.clipboard.readText();
      pushSnap(true);
      const cut = t.slice(0, MAX_CHARS);
      if (t.length > MAX_CHARS) say(T.truncated(MAX_CHARS));
      else say(T.pasted);
      if (isW) setForm({ text: form.text, wtext: cut });
      else setForm({ text: cut, wtext: form.wtext });
      focusResult();
    } catch {
      say(T.pasteFail);
    }
  }

  async function onCopyRow(r: Row): Promise<void> {
    const ok = await copyText(shown(r));
    say(ok ? T.copied(labelOf(r.id)) : T.copyFail);
  }

  async function onCopyAll(): Promise<void> {
    if (!okNow) {
      say(T.nothingYet);
      return;
    }
    const lines = calc.rows.map((r: Row) => labelOf(r.id) + ": " + shown(r));
    const ok = await copyText(lines.join("\n"));
    say(ok ? T.copiedAll : T.copyFail);
  }

  async function onCopyLink(): Promise<void> {
    if (!okNow) {
      say(T.nothingYet);
      return;
    }
    const code = encodeShare(form, set);
    if (code === "") {
      say(T.linkTooLong);
      return;
    }
    const url = window.location.origin + window.location.pathname + "#s=" + code;
    const ok = await copyText(url);
    say(ok ? T.linkCopied : T.copyFail);
  }

  function onDownload(): void {
    if (!okNow) {
      say(T.nothingYet);
      return;
    }
    try {
      downloadText(T.csvFile, buildCsv(calc.rows));
      say(T.downloaded);
    } catch {
      say(T.copyFail);
    }
  }

  function onUndo(): void {
    const s = snaps.current.pop();
    setUndoCount(snaps.current.length);
    lastPush.current = 0;
    if (!s) return;
    setForm({ text: s.text, wtext: s.wtext });
    say(T.undone);
  }

  function onReset(): void {
    if (!armed) {
      setArmed(true);
      say(T.armedNote);
      if (armTimer.current > 0) window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => setArmed(false), 5000);
      return;
    }
    if (armTimer.current > 0) window.clearTimeout(armTimer.current);
    setArmed(false);
    pushSnap(true);
    setForm(emptyForm());
    say(T.cleared);
  }

  const headline =
    okNow && calc.head.length > 0
      ? calc.head
          .map((r: Row) => (T.rowShort[r.id] ?? "") + " " + shown(r))
          .join(" \u00b7 ")
      : T.headEmpty;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 pb-4">
      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={T.tabAria}>
        {TAB_IDS.map((id: string) => {
          const on = set.tab === id;
          return (
            <button
              key={id}
              type="button"
              className={"chip " + BTN}
              style={on ? ACTIVE : BORDER}
              aria-pressed={on}
              onClick={() => setSet({ ...set, tab: id })}
            >
              {T.tabs[id] ?? id}
            </button>
          );
        })}
      </div>

      <div className="card space-y-2 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="avg-input" className="text-sm font-semibold">
            {isW ? T.pairsTitle : T.numbersTitle}
          </label>
          <div className="flex gap-2">
            <button type="button" className={"btn-secondary " + BTN} onClick={onExample}>
              {T.loadExample}
            </button>
            {canPaste ? (
              <button type="button" className={"btn-secondary " + BTN} onClick={onPaste}>
                {T.paste}
              </button>
            ) : null}
          </div>
        </div>
        <p id="avg-hint" className="text-xs opacity-80">
          {isW ? T.pairsHint : T.numbersHint}
        </p>
        <textarea
          id="avg-input"
          className="input min-h-40 w-full resize-y font-mono text-base sm:text-sm"
          dir="ltr"
          value={value}
          onChange={(e) => onText(e.target.value)}
          placeholder={isW ? T.pairsPlaceholder : T.numbersPlaceholder}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          aria-describedby="avg-hint"
        />
        <p className="text-xs opacity-80">
          {isW ? T.foundPairs(calc.found) : T.foundNumbers(calc.found)}
        </p>
      </div>

      <div className="card space-y-3 p-3">
        <div>
          <p className="mb-1 text-sm font-semibold">{T.decTitle}</p>
          <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={T.decTitle}>
            {DEC_IDS.map((id: string) => {
              const on = set.dec === id;
              return (
                <button
                  key={id}
                  type="button"
                  className={"chip " + BTN}
                  style={on ? ACTIVE : BORDER}
                  aria-pressed={on}
                  onClick={() => setSet({ ...set, dec: id })}
                >
                  {T.decNames[id] ?? id}
                </button>
              );
            })}
          </div>
        </div>
        {isW ? null : (
          <div>
            <p className="mb-1 text-sm font-semibold">{T.qTitle}</p>
            <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={T.qTitle}>
              {Q_IDS.map((id: string) => {
                const on = set.q === id;
                return (
                  <button
                    key={id}
                    type="button"
                    className={"chip " + BTN}
                    style={on ? ACTIVE : BORDER}
                    aria-pressed={on}
                    onClick={() => setSet({ ...set, q: id })}
                  >
                    {T.qNames[id] ?? id}
                  </button>
                );
              })}
            </div>
            <p className="mt-1 text-xs opacity-80">{T.qHelp}</p>
          </div>
        )}
      </div>

      {calc.notes.map((n: string, i: number) => (
        <div key={i} className="card p-3 text-sm" style={AMBER} role="note">
          {n}
        </div>
      ))}

      <section
        ref={resultRef}
        tabIndex={-1}
        aria-label={T.resultTitle}
        className="space-y-3 outline-none"
      >
        {calc.kind === "empty" ? (
          <div className="card p-3 text-sm" style={BORDER}>
            <p className="font-semibold">{T.emptyTitle}</p>
            <p className="mt-1 opacity-80">{T.emptyText}</p>
          </div>
        ) : null}

        {calc.kind === "cannot" ? (
          <div className="card p-3 text-sm" style={AMBER} role="status">
            {calc.message}
          </div>
        ) : null}

        {calc.kind === "fail" ? (
          <div className="card p-3 text-sm" style={RED} role="alert">
            {calc.message}
          </div>
        ) : null}

        {okNow ? (
          <div className="space-y-3">
            <h2 className="text-lg font-semibold">{T.resultTitle}</h2>
            <div className="flex flex-wrap gap-2">
              {calc.head.map((r: Row) => (
                <div
                  key={r.id}
                  className="card min-w-[6.5rem] flex-1 p-3 text-center"
                  style={BORDER}
                >
                  <div className="text-xs opacity-80">{labelOf(r.id)}</div>
                  <div className="break-words text-xl font-bold">{shown(r)}</div>
                </div>
              ))}
            </div>
            <ul className="card px-3" style={BORDER}>
              {calc.rows.map((r: Row) => (
                <li
                  key={r.id}
                  className="flex items-center justify-between gap-2 border-b py-2 last:border-b-0"
                  style={BORDER}
                >
                  <div className="min-w-0 text-start">
                    <div className="text-xs opacity-80">{labelOf(r.id)}</div>
                    <div className="break-words font-semibold">{shown(r)}</div>
                  </div>
                  <button
                    type="button"
                    className={"btn-ghost " + BTN}
                    onClick={() => onCopyRow(r)}
                    aria-label={T.copy + ": " + labelOf(r.id)}
                  >
                    {T.copy}
                  </button>
                </li>
              ))}
            </ul>

            <div className="card p-3" style={BORDER}>
              <h2 className="mb-2 text-base font-semibold">{T.workingTitle}</h2>
              <ol className="list-decimal space-y-1 ps-5 text-sm">
                {calc.steps.map((s: Step, i: number) => (
                  <li key={i} className="break-words text-start">
                    {T.stepText(s.id, s.v)}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        ) : null}
      </section>

      <div className="card p-3" style={BORDER}>
        <h2 className="mb-2 text-base font-semibold">{T.limitsTitle}</h2>
        <ul className="list-disc space-y-1 ps-5 text-sm">
          {T.limits.map((l: string, i: number) => (
            <li key={i} className="text-start">
              {l}
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-1 text-xs opacity-80">
        <p>{savedAt !== "" ? T.savedAt(savedAt) : T.savedHint}</p>
        <p>{T.privacy}</p>
        <p>{T.shareWarn}</p>
      </div>

      <div
        className="sticky bottom-0 z-10 flex flex-col gap-1 rounded-xl border p-2"
        style={BAR}
      >
        <p className="line-clamp-2 break-words text-sm font-semibold">{headline}</p>
        <p className="min-h-5 text-xs" role="status" aria-live="polite">
          {notice}
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button type="button" className={"btn-secondary " + BTN} onClick={onExample}>
            {T.loadExample}
          </button>
          <button
            type="button"
            className={"btn-primary " + BTN}
            onClick={onCopyAll}
            disabled={!okNow}
          >
            {T.copyAll}
          </button>
          <button
            type="button"
            className={"btn-secondary " + BTN}
            onClick={onCopyLink}
            disabled={!okNow}
          >
            {T.copyLink}
          </button>
          <button
            type="button"
            className={"btn-secondary " + BTN}
            onClick={onDownload}
            disabled={!okNow}
          >
            {T.download}
          </button>
          <button
            type="button"
            className={"btn-secondary " + BTN}
            onClick={onUndo}
            disabled={undoCount === 0}
          >
            {T.undo}
          </button>
          <button
            type="button"
            className={"btn-secondary " + BTN}
            style={armed ? RED : undefined}
            onClick={onReset}
          >
            {armed ? T.resetArmed : T.reset}
          </button>
        </div>
      </div>
    </div>
  );
}
