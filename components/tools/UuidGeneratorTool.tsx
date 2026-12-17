"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import {
  DEFAULT_NANO,
  DEFAULT_SETTINGS,
  EXAMPLE_CHECK,
  KIND_KEYS,
  LAYOUT_KEYS,
  MAX_CHECK_CHARS,
  MAX_COUNT,
  MAX_NANO,
  MIN_NANO,
  TAB_KEYS,
  checkText,
  defaultRng,
  emptyCheck,
  formatId,
  joinOutput,
  makeRawBatch,
  mergeSettings,
  parseWhole,
  toCsv,
} from "../../lib/uuid-generator-engine";
import type { CheckResult, CheckRow, Settings } from "../../lib/uuid-generator-engine";
import { T } from "../../lib/uuid-generator-text";

const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 shrink-0 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const RED = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };
const KEY = "tgp-uuid-generator-settings";
const ROW_LIMIT = 30;
const CHECK_ROWS_SHOWN = 100;
const MAX_INPUT = 300000;

interface Snap {
  settings: Settings;
  text: string;
}

function pad2(n: number): string {
  return n < 10 ? "0" + n : String(n);
}

function nowHm(): string {
  const d = new Date();
  return pad2(d.getHours()) + ":" + pad2(d.getMinutes());
}

export default function UuidGeneratorTool() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS as Settings);
  const [loaded, setLoaded] = useState(false);
  const [raw, setRaw] = useState([] as string[]);
  const [rawKind, setRawKind] = useState("v4");
  const [checkIn, setCheckIn] = useState("");
  const [notice, setNotice] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [savedAt, setSavedAt] = useState("");
  const [saveFail, setSaveFail] = useState(false);
  const [armed, setArmed] = useState(false);
  const [hist, setHist] = useState([] as Snap[]);
  const resultRef = useRef(null as unknown as HTMLDivElement);
  const timer = useRef(0);

  const flash = (msg: string): void => {
    setNotice(msg);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNotice(""), 4000);
  };

  useEffect(() => {
    return () => {
      window.clearTimeout(timer.current);
    };
  }, []);

  useEffect(() => {
    try {
      const s = window.localStorage.getItem(KEY);
      if (s) setSettings(mergeSettings(JSON.parse(s)));
    } catch {
      /* ignore broken saved data */
    }
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    const id = window.setTimeout(() => {
      try {
        window.localStorage.setItem(KEY, JSON.stringify(settings));
        setSavedAt(nowHm());
        setSaveFail(false);
      } catch {
        setSaveFail(true);
      }
    }, 300);
    return () => window.clearTimeout(id);
  }, [settings, loaded]);

  useEffect(() => {
    if (!armed) return undefined;
    const id = window.setTimeout(() => setArmed(false), 5000);
    return () => window.clearTimeout(id);
  }, [armed]);

  const countCheck = parseWhole(settings.count, 1, MAX_COUNT);
  const nanoCheck = parseWhole(settings.nanoLen, MIN_NANO, MAX_NANO);

  const generateWith = (s: Settings): boolean => {
    setErrorMsg("");
    const c = parseWhole(s.count, 1, MAX_COUNT);
    if (!c.ok) return false;
    const nl = parseWhole(s.nanoLen, MIN_NANO, MAX_NANO);
    if (s.kind === "nano" && !nl.ok) return false;
    try {
      const list = makeRawBatch(s.kind, c.n, nl.ok ? nl.n : DEFAULT_NANO, defaultRng, Date.now());
      setRaw(list);
      setRawKind(s.kind);
      return true;
    } catch {
      setErrorMsg(T.makeFailed);
      return false;
    }
  };

  useEffect(() => {
    if (!loaded) return undefined;
    generateWith(settings);
    return undefined;
  }, [loaded, settings.kind, settings.count, settings.nanoLen]);

  const shown = useMemo(
    () => raw.map((r) => formatId(r, rawKind, settings.upper, settings.hyphens, settings.braces)),
    [raw, rawKind, settings.upper, settings.hyphens, settings.braces],
  );
  const output = useMemo(() => joinOutput(shown, settings.layout), [shown, settings.layout]);

  const deferred = useDeferredValue(checkIn);
  const checked = useMemo((): CheckResult => {
    try {
      return checkText(deferred);
    } catch {
      return emptyCheck(true);
    }
  }, [deferred]);

  const pushHist = useCallback((): void => {
    setHist((h) => h.concat([{ settings: settings, text: checkIn }]).slice(-20));
  }, [settings, checkIn]);

  const change = (patch: Partial<Settings>, track: boolean): void => {
    if (track) pushHist();
    setSettings((s) => ({ ...s, ...patch }));
  };

  const focusResult = (): void => {
    window.setTimeout(() => {
      const el = resultRef.current;
      if (!el) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      el.focus({ preventScroll: true });
    }, 50);
  };

  const copyText = async (text: string, okMsg: string): Promise<void> => {
    if (text.length === 0) {
      flash(T.nothingToCopy);
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      flash(okMsg);
      return;
    } catch {
      /* try the older way below */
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
      flash(ok ? okMsg : T.copyFailed);
    } catch {
      flash(T.copyFailed);
    }
  };

  const saveFile = (name: string, text: string, mime: string, bom: boolean): void => {
    try {
      const blob = new Blob([bom ? "\uFEFF" + text : text], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch {
      setErrorMsg(T.downloadFailed);
    }
  };

  const makeNew = (): void => {
    const ok = generateWith(settings);
    if (ok) {
      flash(T.newMade(parseWhole(settings.count, 1, MAX_COUNT).n));
      focusResult();
    }
  };

  const loadExample = (): void => {
    pushHist();
    if (settings.tab === "check") {
      setCheckIn(EXAMPLE_CHECK);
      flash(T.exampleCheck);
      focusResult();
      return;
    }
    const next: Settings = {
      ...settings,
      kind: "v4",
      count: "5",
      upper: false,
      hyphens: true,
      braces: false,
      layout: "lines",
    };
    setSettings(next);
    generateWith(next);
    flash(T.exampleMake);
    focusResult();
  };

  const undo = (): void => {
    const last = hist[hist.length - 1];
    if (last === undefined) {
      flash(T.undoNone);
      return;
    }
    setHist(hist.slice(0, -1));
    setSettings(last.settings);
    setCheckIn(last.text);
    flash(T.undone);
  };

  const reset = (): void => {
    if (!armed) {
      setArmed(true);
      flash(T.tapAgain);
      return;
    }
    pushHist();
    setArmed(false);
    setSettings({ ...DEFAULT_SETTINGS, tab: settings.tab });
    setCheckIn("");
    flash(T.resetDone);
  };

  const pasteIn = async (): Promise<void> => {
    try {
      const t = await navigator.clipboard.readText();
      pushHist();
      setCheckIn(t.slice(0, MAX_INPUT));
      flash(T.pasted);
    } catch {
      flash(T.pasteFailed);
    }
  };

  const clearCheck = (): void => {
    pushHist();
    setCheckIn("");
    flash(T.cleared);
  };

  const typeLabel = (r: CheckRow): string => {
    if (r.kind === "uuid") return T.okUuid;
    if (r.kind === "ulid") return T.okUlid;
    return T.notValid;
  };

  const detail = (r: CheckRow): string[] => {
    const out: string[] = [];
    if (r.kind === "bad") {
      out.push(T.reasons[r.reason] ?? "");
      return out;
    }
    if (r.kind === "ulid") {
      out.push(T.ulidLine);
    } else if (r.special === "nil") {
      out.push(T.nilNote);
    } else if (r.special === "max") {
      out.push(T.maxNote);
    } else {
      out.push(T.versionNames[String(r.version)] ?? T.versionOther(r.version));
      out.push(T.variants[r.variant] ?? r.variant);
    }
    if (r.hasTime) {
      out.push(r.time === "" ? T.timeFar : T.timeLine(r.time));
    } else if (r.kind === "uuid" && r.special === "") {
      out.push(T.noTime);
    }
    if (r.dup) out.push(T.dupNote);
    return out;
  };

  const validList = (): string[] => {
    const out: string[] = [];
    for (let i = 0; i < checked.rows.length; i++) {
      const r = checked.rows[i];
      if (r === undefined) continue;
      if (r.kind !== "bad") out.push(r.canonical);
    }
    return out;
  };

  const csvText = (): string => {
    const rows: string[][] = [T.csvHead];
    for (let i = 0; i < checked.rows.length; i++) {
      const r = checked.rows[i];
      if (r === undefined) continue;
      const plain = r.kind === "uuid" && r.special === "";
      rows.push([
        r.raw,
        typeLabel(r),
        plain ? String(r.version) : "",
        plain ? (T.variants[r.variant] ?? r.variant) : "",
        r.hasTime ? r.time : "",
        r.kind === "bad" ? (T.reasons[r.reason] ?? "") : T.csvOk,
      ]);
    }
    return toCsv(rows);
  };

  const isMake = settings.tab !== "check";
  const isUuidKind = settings.kind === "v4" || settings.kind === "v7";
  const head = isMake
    ? shown.length > 0
      ? T.headMake(shown.length, T.kinds[rawKind] ?? rawKind)
      : T.headNone
    : checked.rows.length > 0
      ? T.headCheck(checked.valid, checked.bad, checked.dups)
      : T.headCheckNone;

  const toggle = (label: string, on: boolean, patch: Partial<Settings>): JSX.Element => (
    <button
      type="button"
      aria-pressed={on}
      className={"chip " + BTN}
      style={on ? ACTIVE : BORDER}
      onClick={() => change(patch, true)}
    >
      {label}
    </button>
  );

  return (
    <div className="flex flex-col gap-4">
      <div role="tablist" aria-label={T.tabsAria} className="flex gap-2 overflow-x-auto pb-1">
        {TAB_KEYS.map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={settings.tab === k}
            className={"chip " + BTN}
            style={settings.tab === k ? ACTIVE : BORDER}
            onClick={() => change({ tab: k }, false)}
          >
            {T.tabs[k] ?? k}
          </button>
        ))}
      </div>

      {isMake ? (
        <section className="card flex flex-col gap-3" style={BORDER}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold">{T.makeTitle}</h2>
            <button type="button" className={"btn-ghost " + BTN} onClick={loadExample}>
              {T.loadExample}
            </button>
          </div>

          <div className="flex flex-col gap-1">
            <span id="uuid-kind-label" className="text-sm font-medium">
              {T.kindLabel}
            </span>
            <div role="group" aria-labelledby="uuid-kind-label" className="flex gap-2 overflow-x-auto pb-1">
              {KIND_KEYS.map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={settings.kind === k}
                  className={"chip " + BTN}
                  style={settings.kind === k ? ACTIVE : BORDER}
                  onClick={() => change({ kind: k }, true)}
                >
                  {T.kinds[k] ?? k}
                </button>
              ))}
            </div>
            <p className="text-sm opacity-80">{T.kindHints[settings.kind] ?? ""}</p>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="uuid-count" className="text-sm font-medium">
              {T.countLabel}
            </label>
            <input
              id="uuid-count"
              className="input"
              inputMode="numeric"
              dir="ltr"
              maxLength={5}
              value={settings.count}
              onChange={(e) => change({ count: e.target.value }, false)}
              aria-invalid={!countCheck.ok}
            />
            {!countCheck.ok ? (
              <p className="rounded-lg border p-2 text-sm" style={AMBER}>
                {T.countMsg[countCheck.reason] ?? ""}
              </p>
            ) : null}
          </div>

          {settings.kind === "nano" ? (
            <div className="flex flex-col gap-1">
              <label htmlFor="uuid-nano" className="text-sm font-medium">
                {T.nanoLabel}
              </label>
              <input
                id="uuid-nano"
                className="input"
                inputMode="numeric"
                dir="ltr"
                maxLength={5}
                value={settings.nanoLen}
                onChange={(e) => change({ nanoLen: e.target.value }, false)}
                aria-invalid={!nanoCheck.ok}
              />
              {!nanoCheck.ok ? (
                <p className="rounded-lg border p-2 text-sm" style={AMBER}>
                  {T.nanoMsg[nanoCheck.reason] ?? ""}
                </p>
              ) : null}
              <p className="text-sm opacity-80">{T.nanoNote}</p>
            </div>
          ) : null}

          {isUuidKind ? (
            <div className="flex flex-col gap-1">
              <span id="uuid-style-label" className="text-sm font-medium">
                {T.styleLabel}
              </span>
              <div role="group" aria-labelledby="uuid-style-label" className="flex gap-2 overflow-x-auto pb-1">
                {toggle(T.upper, settings.upper, { upper: !settings.upper })}
                {toggle(T.hyphens, settings.hyphens, { hyphens: !settings.hyphens })}
                {toggle(T.braces, settings.braces, { braces: !settings.braces })}
              </div>
            </div>
          ) : null}
          {settings.kind === "ulid" ? <p className="text-sm opacity-80">{T.ulidNote}</p> : null}

          <div className="flex flex-col gap-1">
            <span id="uuid-layout-label" className="text-sm font-medium">
              {T.layoutLabel}
            </span>
            <div role="group" aria-labelledby="uuid-layout-label" className="flex gap-2 overflow-x-auto pb-1">
              {LAYOUT_KEYS.map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={settings.layout === k}
                  className={"chip " + BTN}
                  style={settings.layout === k ? ACTIVE : BORDER}
                  onClick={() => change({ layout: k }, true)}
                >
                  {T.layouts[k] ?? k}
                </button>
              ))}
            </div>
          </div>
        </section>
      ) : (
        <section className="card flex flex-col gap-3" style={BORDER}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold">{T.checkTitle}</h2>
            <button type="button" className={"btn-ghost " + BTN} onClick={loadExample}>
              {T.loadExample}
            </button>
          </div>
          <label htmlFor="uuid-check-in" className="text-sm font-medium">
            {T.checkLabel}
          </label>
          <textarea
            id="uuid-check-in"
            className="input font-mono text-sm"
            dir="ltr"
            rows={6}
            value={checkIn}
            placeholder={T.checkPlaceholder}
            onChange={(e) => setCheckIn(e.target.value.slice(0, MAX_INPUT))}
          />
        </section>
      )}

      <div ref={resultRef} tabIndex={-1} className="card flex flex-col gap-3" style={BORDER}>
        {errorMsg !== "" ? (
          <p role="alert" className="rounded-lg border p-2 text-sm" style={RED}>
            {errorMsg}
          </p>
        ) : null}

        {isMake ? (
          <>
            <h2 className="text-base font-semibold">{T.resultTitle(shown.length)}</h2>
            {shown.length === 0 ? <p className="text-sm opacity-80">{T.noIds}</p> : null}
            <ul className="flex flex-col gap-2">
              {shown.slice(0, ROW_LIMIT).map((id, i) => (
                <li
                  key={i}
                  className="flex items-center justify-between gap-2 rounded-lg border p-2"
                  style={BORDER}
                >
                  <code dir="ltr" className="min-w-0 break-all text-sm">
                    {id}
                  </code>
                  <button
                    type="button"
                    className={"btn-secondary " + BTN}
                    onClick={() => copyText(id, T.copyOk)}
                  >
                    {T.copyOne}
                  </button>
                </li>
              ))}
            </ul>
            {shown.length > ROW_LIMIT ? (
              <p className="text-sm opacity-80">{T.shownRows(ROW_LIMIT, shown.length)}</p>
            ) : null}
            <label htmlFor="uuid-out" className="text-sm font-medium">
              {T.listLabel}
            </label>
            <textarea
              id="uuid-out"
              readOnly
              dir="ltr"
              rows={6}
              className="input font-mono text-sm"
              value={output}
            />
          </>
        ) : (
          <>
            {checked.failed ? (
              <p role="alert" className="rounded-lg border p-2 text-sm" style={RED}>
                {T.checkFailed}
              </p>
            ) : null}
            {checked.rows.length > 0 ? (
              <p className="text-sm font-medium">
                {T.summary(checked.rows.length, checked.valid, checked.bad, checked.dups)}
              </p>
            ) : (
              <p className="text-sm opacity-80">{T.headCheckNone}</p>
            )}
            {checked.cut ? (
              <p className="rounded-lg border p-2 text-sm" style={AMBER}>
                {T.cutNote}
              </p>
            ) : null}
            {checked.skipped > 0 ? (
              <p className="rounded-lg border p-2 text-sm" style={AMBER}>
                {T.skippedNote(checked.skipped)}
              </p>
            ) : null}
            <ul className="flex flex-col gap-2">
              {checked.rows.slice(0, CHECK_ROWS_SHOWN).map((r, i) => (
                <li
                  key={i}
                  className="flex flex-col gap-1 rounded-lg border p-2"
                  style={r.kind === "bad" ? AMBER : BORDER}
                >
                  <p className="text-sm font-semibold">{typeLabel(r)}</p>
                  <code dir="ltr" className="break-all text-sm opacity-80">
                    {r.raw}
                  </code>
                  {r.kind !== "bad" ? (
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs opacity-70">{T.standardForm}</p>
                        <code dir="ltr" className="break-all text-sm">
                          {r.canonical}
                        </code>
                      </div>
                      <button
                        type="button"
                        className={"btn-secondary " + BTN}
                        onClick={() => copyText(r.canonical, T.copyOk)}
                      >
                        {T.copyOne}
                      </button>
                    </div>
                  ) : null}
                  <ul className="ps-5 text-start text-sm list-disc">
                    {detail(r).map((line, j) => (
                      <li key={j}>{line}</li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
            {checked.rows.length > CHECK_ROWS_SHOWN ? (
              <p className="text-sm opacity-80">{T.rowsShown(CHECK_ROWS_SHOWN, checked.rows.length)}</p>
            ) : null}
          </>
        )}
      </div>

      <section className="card flex flex-col gap-2" style={BORDER}>
        <h2 className="text-base font-semibold">{T.limitsTitle}</h2>
        <ul className="ps-5 text-start text-sm list-disc">
          {T.limits.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ul>
        <p className="text-sm opacity-80">{T.privacy}</p>
        {savedAt !== "" && !saveFail ? <p className="text-sm opacity-80">{T.saved(savedAt)}</p> : null}
        {saveFail ? (
          <p className="rounded-lg border p-2 text-sm" style={AMBER}>
            {T.saveFailed}
          </p>
        ) : null}
      </section>

      <div
        className="sticky bottom-0 z-10 flex flex-col gap-1 rounded-xl border p-2"
        style={{
          background: "rgba(128,128,128,0.2)",
          backdropFilter: "blur(10px)",
          borderColor: "rgba(128,128,128,0.35)",
        }}
      >
        <p className="text-sm font-medium">{head}</p>
        <p className="min-h-5 text-sm" role="status" aria-live="polite">
          {notice}
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {isMake ? (
            <>
              <button type="button" className={"btn-primary " + BTN} onClick={makeNew}>
                {T.generate}
              </button>
              <button
                type="button"
                className={"btn-secondary " + BTN}
                disabled={shown.length === 0}
                onClick={() => copyText(output, T.copiedAll(shown.length))}
              >
                {T.copyAll}
              </button>
              <button
                type="button"
                className={"btn-secondary " + BTN}
                disabled={shown.length === 0}
                onClick={() =>
                  saveFile(
                    settings.layout === "json" ? "uuid-list.json" : "uuid-list.txt",
                    output,
                    settings.layout === "json" ? "application/json" : "text/plain",
                    false,
                  )
                }
              >
                {T.download}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className={"btn-primary " + BTN}
                disabled={checked.valid === 0}
                onClick={() => copyText(validList().join("\n"), T.copiedValid(checked.valid))}
              >
                {T.copyValid}
              </button>
              <button
                type="button"
                className={"btn-secondary " + BTN}
                disabled={checked.rows.length === 0}
                onClick={() => saveFile("uuid-check.csv", csvText(), "text/csv", true)}
              >
                {T.downloadCsv}
              </button>
              <button type="button" className={"btn-secondary " + BTN} onClick={pasteIn}>
                {T.paste}
              </button>
              <button
                type="button"
                className={"btn-secondary " + BTN}
                disabled={checkIn.length === 0}
                onClick={clearCheck}
              >
                {T.clear}
              </button>
            </>
          )}
          <button type="button" className={"btn-ghost " + BTN} onClick={loadExample}>
            {T.loadExample}
          </button>
          <button type="button" className={"btn-ghost " + BTN} onClick={undo}>
            {T.undo}
          </button>
          <button
            type="button"
            className={"btn-ghost " + BTN}
            style={armed ? AMBER : undefined}
            onClick={reset}
          >
            {armed ? T.resetArmed : T.reset}
          </button>
        </div>
      </div>
    </div>
  );
}
