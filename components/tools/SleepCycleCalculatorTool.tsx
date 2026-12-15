"use client";

import { useEffect, useRef, useState } from "react";
import {
  CYCLE_OPTIONS,
  DEFAULTS,
  EXAMPLE,
  LATENCY_OPTIONS,
  TABS,
  bedtimesFor,
  minutesNow,
  napRows,
  parseTime,
  sanitizeSettings,
  toTimeValue,
  wakeTimesFor,
} from "../../lib/sleep-cycle-engine";
import type { Settings } from "../../lib/sleep-cycle-engine";
import { T } from "../../lib/sleep-cycle-text";

const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 shrink-0 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const KEY = "tgp-sleep-cycle-settings";

interface Item {
  key: string;
  time: string;
  tag: string;
  detail: string;
  label: string;
  level: string;
}

function buildItems(s: Settings, mins: number): Item[] {
  const out: Item[] = [];
  if (mins < 0) return out;
  if (s.tab === "nap") {
    const names = T.nap.names as Record<string, string>;
    for (const r of napRows(mins, s.latency)) {
      out.push({
        key: "n" + String(r.length),
        time: T.fmt.clock(r.clock, s.hour12),
        tag: T.dayTag(r.dayShift),
        detail: T.nap.detail(r.length, names[String(r.length)] ?? ""),
        label: "",
        level: "",
      });
    }
    return out;
  }
  const rows = s.tab === "wake" ? bedtimesFor(mins, s.cycle, s.latency) : wakeTimesFor(mins, s.cycle, s.latency);
  for (const r of rows) {
    out.push({
      key: "c" + String(r.cycles),
      time: T.fmt.clock(r.clock, s.hour12),
      tag: T.dayTag(r.dayShift),
      detail: T.sleepDetail(r.sleepMinutes, r.cycles),
      label: T.quality[r.quality],
      level: r.quality,
    });
  }
  return out;
}

function styleFor(level: string) {
  if (level === "good") return ACTIVE;
  if (level === "short") return AMBER;
  if (level === "veryShort") return AMBER;
  return BORDER;
}

export default function SleepCycleCalculatorTool() {
  const [s, setS] = useState(DEFAULTS);
  const [history, setHistory] = useState([] as Settings[]);
  const [notice, setNotice] = useState("");
  const [armed, setArmed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);
  const resRef = useRef(null as unknown as HTMLDivElement);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) {
        setS(sanitizeSettings(JSON.parse(raw)));
      }
    } catch {
      /* ignore broken saved data */
    }
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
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
    if (!loaded) return undefined;
    const id = window.setTimeout(() => {
      try {
        window.localStorage.setItem(KEY, JSON.stringify(s));
      } catch {
        /* storage full or blocked */
      }
    }, 300);
    return () => window.clearTimeout(id);
  }, [s, loaded]);

  const timeValue = s.tab === "wake" ? s.wake : s.tab === "bed" ? s.bed : s.nap;
  const mins = parseTime(timeValue);
  const items = buildItems(s, mins);
  const timeText = mins < 0 ? "" : T.fmt.clock(mins, s.hour12);

  function patch(p: Partial<Settings>) {
    setS((prev) => ({ ...prev, ...p }));
  }

  function flash(msg: string) {
    setNotice(msg);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 6000);
  }

  function scrollToResult() {
    window.setTimeout(() => {
      if (resRef.current) {
        resRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 120);
  }

  function pushHistory() {
    setHistory((h) => [...h.slice(-9), s]);
  }

  function undo() {
    const last = history[history.length - 1];
    if (!last) return;
    setS(last);
    setHistory((h) => h.slice(0, -1));
    flash(T.n.undone);
  }

  function onTimeChange(v: string) {
    patch(s.tab === "wake" ? { wake: v } : s.tab === "bed" ? { bed: v } : { nap: v });
  }

  function setToNow() {
    const v = toTimeValue(minutesNow(new Date()));
    patch(s.tab === "bed" ? { bed: v } : { nap: v });
    flash(T.n.nowSet);
  }

  function loadExample() {
    pushHistory();
    setS({ ...EXAMPLE, hour12: s.hour12 });
    flash(T.n.exampleLoaded);
    scrollToResult();
  }

  function reset() {
    if (!armed) {
      setArmed(true);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => setArmed(false), 5000);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    pushHistory();
    setS({ ...DEFAULTS });
    flash(T.n.resetDone);
  }

  function allText(): string {
    if (items.length === 0) return "";
    const head =
      s.tab === "wake" ? T.copyHead.wake(timeText) : s.tab === "bed" ? T.copyHead.bed(timeText) : T.copyHead.nap(timeText);
    const lines = items.map((it) => T.copyLine(it.time, it.tag, it.detail));
    return [head, ...lines].join("\n");
  }

  async function copyText(text: string): Promise<void> {
    if (text === "") return;
    try {
      await navigator.clipboard.writeText(text);
      flash(T.n.copied);
    } catch {
      flash(T.n.copyFail);
    }
  }

  async function share(): Promise<void> {
    const text = allText();
    if (text === "") return;
    try {
      await navigator.share({ text });
    } catch {
      /* share was cancelled */
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm opacity-80">{T.lead}</p>

      <div role="tablist" aria-label={T.tabsLabel} className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={s.tab === id}
            className={"chip " + BTN}
            style={s.tab === id ? ACTIVE : BORDER}
            onClick={() => patch({ tab: id })}
          >
            {T.tabs[id]}
          </button>
        ))}
      </div>

      <div className="card space-y-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="sc-time" className="text-base font-semibold">
            {T.inputTitle[s.tab]}
          </label>
          <button type="button" className={"btn-secondary " + BTN} style={BORDER} onClick={loadExample}>
            {T.loadExample}
          </button>
        </div>
        <p className="text-sm opacity-80">{T.inputHint[s.tab]}</p>
        <div className="flex flex-wrap items-center gap-2">
          <input
            id="sc-time"
            type="time"
            className="input min-h-11"
            style={{ maxWidth: 180 }}
            dir="ltr"
            value={timeValue}
            onChange={(e) => onTimeChange(e.target.value)}
          />
          {s.tab !== "wake" ? (
            <button type="button" className={"btn-secondary " + BTN} style={BORDER} onClick={setToNow}>
              {T.useNow}
            </button>
          ) : null}
        </div>
        {mins < 0 ? (
          <div className="rounded-xl border p-3 text-sm" style={AMBER} role="alert">
            {T.err.noTime}
          </div>
        ) : null}
      </div>

      <div ref={resRef} className="card space-y-3 p-4">
        <h2 className="text-base font-semibold">{T.resultTitle[s.tab]}</h2>
        {items.length === 0 ? (
          <p className="text-sm opacity-80">{T.empty}</p>
        ) : (
          <ul className="space-y-2">
            {items.map((it) => (
              <li
                key={it.key}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-start"
                style={styleFor(it.level)}
              >
                <div className="space-y-1">
                  <p className="text-2xl font-semibold">
                    <span dir="ltr">{it.time}</span>
                    {it.tag !== "" ? <span className="ms-2 text-sm font-normal opacity-80">{it.tag}</span> : null}
                  </p>
                  <p className="text-sm">{it.detail}</p>
                  {it.label !== "" ? <p className="text-sm font-medium">{it.label}</p> : null}
                </div>
                <button type="button" className={"btn-secondary " + BTN} style={BORDER} onClick={() => void copyText(it.time)}>
                  {T.copy}
                </button>
              </li>
            ))}
          </ul>
        )}
        {items.length > 0 ? <p className="text-sm opacity-80">{T.assume(s.cycle, s.latency)}</p> : null}
      </div>

      <div className="card space-y-3 p-4">
        <h2 className="text-base font-semibold">{T.settingsTitle}</h2>
        <p className="text-sm opacity-80">{T.settingsHint}</p>
        <div role="group" aria-label={T.formatLabel} className="space-y-2">
          <p className="text-sm font-medium">{T.formatLabel}</p>
          <div className="flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              aria-pressed={s.hour12}
              className={"chip " + BTN}
              style={s.hour12 ? ACTIVE : BORDER}
              onClick={() => patch({ hour12: true })}
            >
              {T.formats.h12}
            </button>
            <button
              type="button"
              aria-pressed={!s.hour12}
              className={"chip " + BTN}
              style={!s.hour12 ? ACTIVE : BORDER}
              onClick={() => patch({ hour12: false })}
            >
              {T.formats.h24}
            </button>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <label htmlFor="sc-cycle" className="text-sm font-medium">
              {T.cycleLabel}
            </label>
            <select
              id="sc-cycle"
              className="input min-h-11 w-full"
              value={s.cycle}
              onChange={(e) => patch({ cycle: Number(e.target.value) })}
            >
              {CYCLE_OPTIONS.map((n) => (
                <option key={n} value={n}>
                  {T.cycleOption(n)}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor="sc-latency" className="text-sm font-medium">
              {T.latencyLabel}
            </label>
            <select
              id="sc-latency"
              className="input min-h-11 w-full"
              value={s.latency}
              onChange={(e) => patch({ latency: Number(e.target.value) })}
            >
              {LATENCY_OPTIONS.map((n) => (
                <option key={n} value={n}>
                  {T.latencyOption(n)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <section className="card p-4">
        <h2 className="mb-2 text-base font-semibold">{T.limitsTitle}</h2>
        <ul className="list-disc space-y-1 ps-5 text-sm">
          {T.limits.map((t, i) => (
            <li key={i} className="text-start">
              {t}
            </li>
          ))}
        </ul>
      </section>

      <div
        className="sticky bottom-0 z-10 rounded-xl border p-2"
        style={{
          background: "rgba(128,128,128,0.2)",
          backdropFilter: "blur(10px)",
          borderColor: "rgba(128,128,128,0.35)",
        }}
      >
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium">{mins < 0 ? T.barNone : T.barHeadline(T.tabs[s.tab], timeText)}</p>
          <p className="min-h-5 text-xs opacity-80" role="status" aria-live="polite">
            {notice}
          </p>
          <div className="flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              className={"btn-primary " + BTN}
              disabled={items.length === 0}
              onClick={() => void copyText(allText())}
            >
              {T.copyAll}
            </button>
            {canShare ? (
              <button
                type="button"
                className={"btn-secondary " + BTN}
                style={BORDER}
                disabled={items.length === 0}
                onClick={() => void share()}
              >
                {T.share}
              </button>
            ) : null}
            <button type="button" className={"btn-secondary " + BTN} style={BORDER} onClick={loadExample}>
              {T.loadExample}
            </button>
            <button
              type="button"
              className={"btn-secondary " + BTN}
              style={BORDER}
              disabled={history.length === 0}
              onClick={undo}
            >
              {T.undo}
            </button>
            <button type="button" className={"btn-secondary " + BTN} style={armed ? AMBER : BORDER} onClick={reset}>
              {armed ? T.resetArmed : T.reset}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
