// File path: components/tools/DueDateCalculatorTool.tsx (verify exact path in your repo)
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import {
  IVF_DAYS,
  MAX_YEAR,
  METHOD_IDS,
  MIN_YEAR,
  buildIcs,
  calculate,
  cleanSettings,
  dayNumOfDate,
  fmtDate,
  icsStamp,
  milestones,
  parseIso,
  progress,
  toIso,
  weekRows,
} from "../../lib/due-date-engine";
import type { CalEvent, Settings } from "../../lib/due-date-engine";
import { T } from "../../lib/due-date-text";

const KEY = "tgp-due-date-settings";
const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 shrink-0 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER: CSSProperties = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE: CSSProperties = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER: CSSProperties = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const RED: CSSProperties = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };
const BAR: CSSProperties = {
  background: "rgba(128,128,128,0.2)",
  backdropFilter: "blur(10px)",
  borderColor: "rgba(128,128,128,0.35)",
};

interface Snap {
  tab: string;
  dates: Record<string, string>;
  cycle: string;
  ivfDay: string;
  scanW: string;
  scanD: string;
}

function pad2(n: number): string {
  return n < 10 ? "0" + String(n) : String(n);
}

function digits(s: string): string {
  return s.replace(/[^0-9]/g, "").slice(0, 3);
}

function InfoRow(props: { label: string; value: string; onCopy: (text: string) => void }) {
  return (
    <div className="flex items-center justify-between gap-2 border-b py-2" style={BORDER}>
      <div className="min-w-0 text-start">
        <p className="text-xs opacity-80">{props.label}</p>
        <p className="break-words font-semibold">{props.value}</p>
      </div>
      <button
        type="button"
        className={BTN + " btn-secondary px-3"}
        aria-label={T.copyBtn + ": " + props.label}
        onClick={() => props.onCopy(props.label + ": " + props.value)}
      >
        {T.copyBtn}
      </button>
    </div>
  );
}

export default function DueDateCalculatorTool() {
  const [tab, setTab] = useState("lmp");
  const [dates, setDates] = useState({ lmp: "", conception: "", ivf: "", scan: "" } as Record<string, string>);
  const [cycle, setCycle] = useState("28");
  const [ivfDay, setIvfDay] = useState("5");
  const [scanW, setScanW] = useState("");
  const [scanD, setScanD] = useState("0");
  const [withKey, setWithKey] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [savedAt, setSavedAt] = useState("");
  const [notice, setNotice] = useState("");
  const [armed, setArmed] = useState(false);
  const [today, setToday] = useState(0);
  const [canUndo, setCanUndo] = useState(false);
  const undoRef = useRef(new Array<Snap>());
  const armTimer = useRef(0);
  const resultRef = useRef(null as unknown as HTMLElement);

  const dateStr = dates[tab] ?? "";

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) {
        const s = cleanSettings(JSON.parse(raw) as Partial<Settings>);
        setTab(s.tab);
        setIvfDay(s.ivfDay);
        setWithKey(s.withKey);
      }
    } catch (err) {
      /* saved settings could not be read, defaults stay */
    }
    setToday(dayNumOfDate(new Date()));
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    const id = window.setTimeout(() => {
      try {
        window.localStorage.setItem(KEY, JSON.stringify({ tab, ivfDay, withKey }));
        const d = new Date();
        setSavedAt(pad2(d.getHours()) + ":" + pad2(d.getMinutes()));
      } catch (err) {
        setSavedAt("");
      }
    }, 300);
    return () => window.clearTimeout(id);
  }, [loaded, tab, ivfDay, withKey]);

  useEffect(() => {
    const onVis = (): void => {
      if (document.visibilityState === "visible") setToday(dayNumOfDate(new Date()));
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  useEffect(() => {
    if (notice === "") return undefined;
    const id = window.setTimeout(() => setNotice(""), 6000);
    return () => window.clearTimeout(id);
  }, [notice]);

  useEffect(() => {
    return () => {
      window.clearTimeout(armTimer.current);
    };
  }, []);

  const view = useMemo(() => {
    try {
      const calc = calculate({ method: tab, date: dateStr, cycle, ivfDay, scanWeeks: scanW, scanDays: scanD });
      const prog = progress(calc, today === 0 ? calc.start : today);
      return { failed: false, calc, prog, live: today !== 0 && calc.problem === "" };
    } catch (err) {
      const calc = calculate({ method: "x", date: "", cycle: "", ivfDay: "", scanWeeks: "", scanDays: "" });
      return { failed: true, calc, prog: progress(calc, 0), live: false };
    }
  }, [tab, dateStr, cycle, ivfDay, scanW, scanD, today]);

  const ok = !view.failed && view.calc.problem === "";
  const problemText = view.calc.problem === "" ? "" : (T.problems[view.calc.problem] ?? "");
  const enteredAhead = ok && view.live && (tab === "lmp" || tab === "scan") && parseIso(dateStr) > today;
  const warnKey = enteredAhead ? "ahead" : view.prog.warn;
  const warnText = ok && view.live && warnKey !== "" ? (T.warns[warnKey] ?? "") : "";
  const dueText = ok ? fmtDate(view.calc.due, true) : "";

  const rows: { label: string; value: string }[] = [];
  if (ok) {
    rows.push({ label: T.rowDue, value: dueText });
    if (view.live) {
      if (view.prog.total < 0) {
        rows.push({ label: T.rowNow, value: T.notStarted });
      } else if (view.prog.warn !== "longago") {
        rows.push({
          label: T.rowNow,
          value: T.gest(view.prog.weeks, view.prog.days) + " (" + T.weekIn(view.prog.inWeek) + ")",
        });
        rows.push({ label: T.rowTri, value: T.triNames[String(view.prog.trimester)] ?? "" });
      }
      rows.push({ label: T.rowLeft, value: T.daysLeftText(view.prog.daysLeft) });
    }
    rows.push({ label: T.rowStart, value: fmtDate(view.calc.start, true) });
    rows.push({ label: T.rowConc, value: fmtDate(view.calc.conception, true) });
  }

  const summary = ok
    ? T.summaryTitle + "\n" + rows.map((r) => r.label + ": " + r.value).join("\n") + "\n" + T.summaryFoot
    : "";

  const keyRows = ok ? milestones(view.calc.start) : [];
  const weekList = ok ? weekRows(view.calc.start) : [];
  const weeksText = weekList
    .map(
      (r) =>
        T.weekWord + " " + String(r.week) + ": " + fmtDate(r.from, false) + " " + T.toWord + " " + fmtDate(r.to, false),
    )
    .join("\n");

  const headline = ok
    ? T.barDue +
      dueText +
      (view.live && view.prog.total >= 0 && view.prog.warn !== "longago"
        ? " \u00b7 " + T.gest(view.prog.weeks, view.prog.days)
        : "")
    : T.barPrompt;

  const copyText = async (text: string): Promise<void> => {
    try {
      await navigator.clipboard.writeText(text);
      setNotice(T.copied);
    } catch (err) {
      setNotice(T.copyFail);
    }
  };

  const setDate = (v: string): void => {
    setDates((prev) => ({ ...prev, [tab]: v }));
  };

  const goToResult = (): void => {
    window.setTimeout(() => {
      const el = resultRef.current;
      if (!el) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      el.focus({ preventScroll: true });
    }, 50);
  };

  const pushUndo = (): void => {
    undoRef.current.push({ tab, dates: { ...dates }, cycle, ivfDay, scanW, scanD });
    if (undoRef.current.length > 10) undoRef.current.shift();
    setCanUndo(true);
  };

  const onUndo = (): void => {
    const s = undoRef.current.pop();
    if (s) {
      setTab(s.tab);
      setDates(s.dates);
      setCycle(s.cycle);
      setIvfDay(s.ivfDay);
      setScanW(s.scanW);
      setScanD(s.scanD);
      setNotice(T.undone);
    }
    setCanUndo(undoRef.current.length > 0);
  };

  const onExample = (): void => {
    pushUndo();
    const t = today === 0 ? dayNumOfDate(new Date()) : today;
    setTab("lmp");
    setDates((prev) => ({ ...prev, lmp: toIso(t - 87) }));
    setCycle("28");
    setNotice(T.exampleDone);
    goToResult();
  };

  const onReset = (): void => {
    if (!armed) {
      setArmed(true);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => setArmed(false), 5000);
      setNotice(T.resetAsk);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    pushUndo();
    setDates({ lmp: "", conception: "", ivf: "", scan: "" });
    setCycle("28");
    setScanW("");
    setScanD("0");
    setNotice(T.resetDone);
  };

  const downloadIcs = (): void => {
    try {
      if (!ok) return;
      const events: CalEvent[] = [{ date: view.calc.due, title: T.calTitleDue }];
      if (withKey) {
        milestones(view.calc.start).forEach((m) => {
          events.push({ date: m.date, title: T.milestones[String(m.week)] ?? "" });
        });
      }
      const text = buildIcs(events, icsStamp(new Date()), "ToolGlobe Pro");
      const blob = new Blob([text], { type: "text/calendar" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "due-date.ics";
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
      setNotice(T.calDone);
    } catch (err) {
      setNotice(T.calFail);
    }
  };

  const minDate = String(MIN_YEAR) + "-01-01";
  const maxDate = String(MAX_YEAR) + "-12-31";

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4 pb-4">
      <div role="group" aria-label={T.tabsLabel} className="flex gap-2 overflow-x-auto pb-1">
        {METHOD_IDS.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={tab === id}
            className={BTN + " chip border px-3"}
            style={tab === id ? ACTIVE : BORDER}
            onClick={() => {
              setTab(id);
              setNotice("");
            }}
          >
            {T.tabs[id] ?? id}
          </button>
        ))}
      </div>

      <div className="card space-y-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold">{T.inputTitle}</h2>
          <button type="button" className={BTN + " btn-secondary px-3"} onClick={onExample}>
            {T.exampleBtn}
          </button>
        </div>

        <div>
          <label htmlFor="dd-date" className="mb-1 block text-sm font-medium">
            {T.dateLabels[tab] ?? ""}
          </label>
          <div className="flex gap-2">
            <input
              id="dd-date"
              type="date"
              dir="ltr"
              className="input min-h-11 w-full text-base"
              min={minDate}
              max={maxDate}
              value={dateStr}
              onChange={(e) => setDate(e.target.value)}
            />
            <button
              type="button"
              className={BTN + " btn-ghost px-3"}
              onClick={() => setDate(toIso(today === 0 ? dayNumOfDate(new Date()) : today))}
            >
              {T.todayBtn}
            </button>
          </div>
          <p className="mt-1 text-xs opacity-80">{T.dateHints[tab] ?? ""}</p>
        </div>

        {tab === "lmp" && (
          <div>
            <label htmlFor="dd-cycle" className="mb-1 block text-sm font-medium">
              {T.cycleLabel}
            </label>
            <input
              id="dd-cycle"
              type="text"
              inputMode="numeric"
              dir="ltr"
              className="input min-h-11 w-full text-base"
              value={cycle}
              onChange={(e) => setCycle(digits(e.target.value))}
            />
            <p className="mt-1 text-xs opacity-80">{T.cycleHint}</p>
          </div>
        )}

        {tab === "ivf" && (
          <div>
            <p className="mb-1 text-sm font-medium">{T.ivfAgeLabel}</p>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {IVF_DAYS.map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={ivfDay === String(k)}
                  className={BTN + " chip border px-3"}
                  style={ivfDay === String(k) ? ACTIVE : BORDER}
                  onClick={() => setIvfDay(String(k))}
                >
                  {T.ivfChips[String(k)] ?? String(k)}
                </button>
              ))}
            </div>
          </div>
        )}

        {tab === "scan" && (
          <div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="dd-sw" className="mb-1 block text-sm font-medium">
                  {T.scanWeeksLabel}
                </label>
                <input
                  id="dd-sw"
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  placeholder="8"
                  className="input min-h-11 w-full text-base"
                  value={scanW}
                  onChange={(e) => setScanW(digits(e.target.value))}
                />
              </div>
              <div>
                <label htmlFor="dd-sd" className="mb-1 block text-sm font-medium">
                  {T.scanDaysLabel}
                </label>
                <input
                  id="dd-sd"
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  className="input min-h-11 w-full text-base"
                  value={scanD}
                  onChange={(e) => setScanD(digits(e.target.value))}
                />
              </div>
            </div>
            <p className="mt-1 text-xs opacity-80">{T.scanHint}</p>
          </div>
        )}
      </div>

      <section ref={resultRef} tabIndex={-1} aria-label={T.resultTitle} className="card space-y-3 p-4 outline-none">
        <h2 className="text-base font-semibold">{T.resultTitle}</h2>

        {view.failed && (
          <div className="rounded-xl border p-3 text-sm" style={RED}>
            <p>
              <strong>{T.checkWord}</strong> {T.renderFail}
            </p>
            <button type="button" className={BTN + " btn-secondary mt-2 px-3"} onClick={() => window.location.reload()}>
              {T.refreshBtn}
            </button>
          </div>
        )}

        {!view.failed && !ok && (
          <div className="rounded-xl border p-3 text-sm" style={view.calc.problem === "nodate" ? BORDER : AMBER}>
            {view.calc.problem === "nodate" ? null : <strong>{T.checkWord} </strong>}
            {problemText}
          </div>
        )}

        {ok && (
          <div className="space-y-3">
            <div className="rounded-xl border p-3" style={ACTIVE}>
              <p className="text-sm">{T.dueLabel}</p>
              <p className="text-xl font-bold">{dueText}</p>
            </div>
            <p className="text-xs opacity-80">{T.estimateNote}</p>
            {warnText !== "" && (
              <div className="rounded-xl border p-3 text-sm" style={AMBER}>
                <strong>{T.checkWord}</strong> {warnText}
              </div>
            )}
            <div>
              {rows.map((r) => (
                <InfoRow key={r.label} label={r.label} value={r.value} onCopy={copyText} />
              ))}
            </div>
          </div>
        )}
      </section>

      {ok && (
        <div className="card space-y-1 p-4">
          <h2 className="text-base font-semibold">{T.keyTitle}</h2>
          <p className="text-xs opacity-80">{T.keyNote}</p>
          <div>
            {keyRows.map((m) => (
              <InfoRow
                key={m.week}
                label={T.milestones[String(m.week)] ?? ""}
                value={fmtDate(m.date, true)}
                onCopy={copyText}
              />
            ))}
          </div>
        </div>
      )}

      <div className="card space-y-2 p-4">
        <h2 className="text-base font-semibold">{T.calTitle}</h2>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" checked={withKey} onChange={(e) => setWithKey(e.target.checked)} />
          <span>{T.calKeyLabel}</span>
        </label>
        <button type="button" className={BTN + " btn-primary px-4"} disabled={!ok} onClick={downloadIcs}>
          {T.calBtn}
        </button>
        <p className="text-xs opacity-80">{T.calNote}</p>
      </div>

      {ok && (
        <details className="card p-4">
          <summary className="flex min-h-11 cursor-pointer items-center font-semibold">{T.weeksSummary}</summary>
          <p className="mt-1 text-xs opacity-80">{T.weekNote}</p>
          <ul className="mt-2 space-y-1 ps-5 text-start text-sm">
            {weekList.map((r) => {
              const here = view.live && view.prog.total >= 0 && r.week === view.prog.inWeek;
              return (
                <li key={r.week} className={here ? "rounded border px-2 py-1 font-semibold" : "px-2 py-1"} style={here ? ACTIVE : undefined}>
                  {T.weekWord} {r.week}: {fmtDate(r.from, false)} {T.toWord} {fmtDate(r.to, false)}
                  {here ? " (" + T.hereTag + ")" : ""}
                </li>
              );
            })}
          </ul>
          <button type="button" className={BTN + " btn-secondary mt-2 px-3"} onClick={() => copyText(weeksText)}>
            {T.copyWeeks}
          </button>
        </details>
      )}

      <div className="card space-y-2 p-4">
        <h2 className="text-base font-semibold">{T.limitsTitle}</h2>
        <ul className="list-disc space-y-1 ps-5 text-start text-sm">
          {T.limits.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
        <p className="text-sm">{T.privacyNote}</p>
      </div>

      <p className="text-xs opacity-80">
        {(savedAt === "" ? T.savedNone : T.savedAt + savedAt + ".") + " " + T.savedNote}
      </p>

      <div className="sticky bottom-0 z-10 flex flex-col gap-1 rounded-xl border p-2" style={BAR}>
        <p className="break-words text-sm font-semibold">{headline}</p>
        <p className="min-h-5 text-xs" role="status" aria-live="polite">
          {notice}
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button type="button" className={BTN + " btn-secondary px-3"} onClick={onExample}>
            {T.exampleBtn}
          </button>
          <button type="button" className={BTN + " btn-primary px-3"} disabled={!ok} onClick={() => copyText(summary)}>
            {T.copySummary}
          </button>
          <button type="button" className={BTN + " btn-secondary px-3"} disabled={!ok} onClick={downloadIcs}>
            {T.calBtn}
          </button>
          <button type="button" className={BTN + " btn-ghost px-3"} disabled={!canUndo} onClick={onUndo}>
            {T.undoBtn}
          </button>
          <button
            type="button"
            className={BTN + " btn-ghost px-3"}
            style={armed ? RED : undefined}
            onClick={onReset}
          >
            {armed ? T.resetArmed : T.resetBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
