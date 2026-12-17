"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { T } from "../../lib/hijri-date-converter-text";
import {
  ADJ_KEYS,
  DEFAULT_OPTIONS,
  MAX_GREG_YEAR,
  MAX_HIJRI_YEAR,
  METHOD_KEYS,
  MIN_GREG_YEAR,
  MIN_HIJRI_YEAR,
  TAB_KEYS,
  adjNumber,
  cleanOptions,
  convertGreg,
  convertHijri,
  effectiveMethod,
  hawlDates,
  hijriFromJdn,
  jdnToGreg,
  keyDates,
  readGreg,
  readHijri,
  readInt,
  todayJdn,
  umAvailable,
  weekdayOf,
} from "../../lib/hijri-date-converter-engine";
import type { HijriOptions } from "../../lib/hijri-date-converter-engine";

interface Fields {
  gD: string;
  gM: string;
  gY: string;
  hD: string;
  hM: string;
  hY: string;
  kY: string;
  wD: string;
  wM: string;
  wY: string;
}

interface Snapshot {
  options: HijriOptions;
  fields: Fields;
}

interface Row {
  label: string;
  value: string;
  note: string;
}

interface View {
  rows: Row[];
  headline: string;
  status: string;
  level: number;
  issue: string;
  copyAll: string;
}

const KEY_OPTS = "tgp-hijri-converter-settings";

const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 shrink-0 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const RED = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };

function nowStamp(): string {
  const d = new Date();
  return (
    String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0")
  );
}

function downloadText(name: string, text: string, mime: string): void {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function blankFields(): Fields {
  return { gD: "", gM: "", gY: "", hD: "", hM: "", hY: "", kY: "", wD: "", wM: "", wY: "" };
}

function todayFields(o: HijriOptions): Fields {
  const t = todayJdn();
  const g = jdnToGreg(t);
  const h = hijriFromJdn(o.method, t + adjNumber(o.adj));
  return {
    gD: String(g.day),
    gM: String(g.month),
    gY: String(g.year),
    hD: String(h.day),
    hM: String(h.month),
    hY: String(h.year),
    kY: String(g.year),
    wD: String(g.day),
    wM: String(g.month),
    wY: String(g.year),
  };
}

function emptyView(): View {
  return {
    rows: [],
    headline: T.headEmpty,
    status: T.statusEmpty,
    level: 0,
    issue: "",
    copyAll: "",
  };
}

function fixView(msg: string): View {
  return {
    rows: [],
    headline: T.headFix,
    status: T.statusFix,
    level: 2,
    issue: msg,
    copyAll: "",
  };
}

function okView(headline: string, rows: Row[], extra: string): View {
  const lines = rows.map((r) => r.label + ": " + r.value);
  const tail = extra === "" ? [""] : ["", extra];
  return {
    rows,
    headline,
    status: T.statusOk,
    level: 1,
    issue: "",
    copyAll: [T.summaryTitle]
      .concat(lines)
      .concat(tail)
      .concat([T.summaryNote])
      .join("\n"),
  };
}

function buildView(o: HijriOptions, f: Fields, today: number): View {
  const adj = adjNumber(o.adj);
  const eff = effectiveMethod(o.method);
  const otherKey = eff === "civil" ? "umalqura" : "civil";
  const mName = T.methodNames[eff] ?? eff;
  const oName = T.methodNames[otherKey] ?? otherKey;

  if (o.tab === "g2h") {
    const rd = readGreg(f.gD, f.gM, f.gY);
    if (rd.blank) return emptyView();
    if (!rd.ok) return fixView(T.issueText(rd.code, false, rd.max));
    const c = convertGreg(o.method, adj, rd.jdn);
    const hText = T.hijriText(c.hijri.day, c.hijri.month, c.hijri.year);
    const rows: Row[] = [
      { label: T.rowHijri(mName), value: hText, note: "" },
      { label: T.rowWeekday, value: T.weekdays[c.weekday] ?? "", note: "" },
    ];
    if (c.hasOther) {
      rows.push({
        label: T.rowOther(oName),
        value: T.hijriText(c.other.day, c.other.month, c.other.year),
        note: c.differs ? T.differs : T.same,
      });
    }
    return okView(T.headConv(T.gregShort(rd.day, rd.month, rd.year), hText), rows, "");
  }

  if (o.tab === "h2g") {
    const rd = readHijri(o.method, adj, f.hD, f.hM, f.hY);
    if (rd.blank) return emptyView();
    if (!rd.ok) return fixView(T.issueText(rd.code, true, rd.max));
    const c = convertHijri(o.method, adj, rd.year, rd.month, rd.day, rd.jdn);
    const gText = T.gregText(c.weekday, c.greg.day, c.greg.month, c.greg.year);
    const rows: Row[] = [{ label: T.rowGreg(mName), value: gText, note: "" }];
    if (c.hasOther) {
      rows.push({
        label: T.rowOther(oName),
        value: T.gregText(
          c.otherWeekday,
          c.otherGreg.day,
          c.otherGreg.month,
          c.otherGreg.year,
        ),
        note: c.differs ? T.differs : T.same,
      });
    }
    return okView(
      T.headConv(T.hijriText(rd.day, rd.month, rd.year), T.gregShort(c.greg.day, c.greg.month, c.greg.year)),
      rows,
      "",
    );
  }

  if (o.tab === "keys") {
    const y = readInt(f.kY);
    if (y.blank) return emptyView();
    if (y.bad) return fixView(T.issueText("bad", false, 0));
    if (y.value < MIN_GREG_YEAR) return fixView(T.issueText("year", false, 0));
    if (y.value > MAX_GREG_YEAR) return fixView(T.issueText("year", false, 0));
    const list = keyDates(o.method, adj, y.value);
    const rows: Row[] = list.map((k) => ({
      label: T.eventNames[k.key] ?? k.key,
      value: T.gregText(k.weekday, k.greg.day, k.greg.month, k.greg.year),
      note: T.hijriText(k.hijri.day, k.hijri.month, k.hijri.year),
    }));
    return okView(T.headKeys(y.value), rows, T.keysNote);
  }

  const rd = readGreg(f.wD, f.wM, f.wY);
  if (rd.blank) return emptyView();
  if (!rd.ok) return fixView(T.issueText(rd.code, false, rd.max));
  const h = hawlDates(o.method, adj, rd.jdn, today);
  if (!h.ok) return fixView(T.issueText(h.code, false, 0));
  const endText = T.gregText(h.endWeekday, h.endGreg.day, h.endGreg.month, h.endGreg.year);
  const rows: Row[] = [
    {
      label: T.rowStartHijri,
      value: T.hijriText(h.startHijri.day, h.startHijri.month, h.startHijri.year),
      note: "",
    },
    {
      label: T.rowEndHijri,
      value: T.hijriText(h.endHijri.day, h.endHijri.month, h.endHijri.year),
      note: h.shortened ? T.shortenedNote : "",
    },
    { label: T.rowEndGreg, value: endText, note: "" },
    { label: T.rowDays, value: T.daysText(h.days), note: "" },
    { label: T.rowLeft, value: T.leftText(h.daysLeft), note: "" },
  ];
  return okView(
    T.headHawl(T.gregShort(h.endGreg.day, h.endGreg.month, h.endGreg.year)),
    rows,
    h.shortened ? T.shortenedNote : "",
  );
}

function DateInputs(props: {
  idBase: string;
  monthNames: string[];
  d: string;
  m: string;
  y: string;
  onD: (v: string) => void;
  onM: (v: string) => void;
  onY: (v: string) => void;
}) {
  return (
    <div className="grid grid-cols-[5rem_minmax(0,1fr)] gap-3">
      <div className="flex flex-col gap-1">
        <label htmlFor={props.idBase + "-d"} className="text-sm font-medium">
          {T.dayLabel}
        </label>
        <input
          id={props.idBase + "-d"}
          className="input min-h-11 w-full"
          type="text"
          inputMode="numeric"
          dir="ltr"
          autoComplete="off"
          maxLength={4}
          value={props.d}
          onChange={(e) => props.onD(e.target.value)}
        />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor={props.idBase + "-m"} className="text-sm font-medium">
          {T.monthLabel}
        </label>
        <select
          id={props.idBase + "-m"}
          className="input min-h-11 w-full"
          value={props.m}
          onChange={(e) => props.onM(e.target.value)}
        >
          <option value="">{T.monthPick}</option>
          {props.monthNames.map((nm, i) => (
            <option key={i} value={String(i + 1)}>
              {nm}
            </option>
          ))}
        </select>
      </div>
      <div className="col-span-2 flex flex-col gap-1">
        <label htmlFor={props.idBase + "-y"} className="text-sm font-medium">
          {T.yearLabel}
        </label>
        <input
          id={props.idBase + "-y"}
          className="input min-h-11 w-full"
          type="text"
          inputMode="numeric"
          dir="ltr"
          autoComplete="off"
          maxLength={4}
          value={props.y}
          onChange={(e) => props.onY(e.target.value)}
        />
      </div>
    </div>
  );
}

function ResultRow(props: { row: Row; onCopy: () => void }) {
  return (
    <div
      className="flex items-start justify-between gap-2 border-b py-2"
      style={BORDER}
    >
      <div className="flex min-w-0 flex-col">
        <span className="text-sm">{props.row.label}</span>
        {props.row.note !== "" ? (
          <span className="text-xs opacity-70">{props.row.note}</span>
        ) : null}
      </div>
      <span className="flex shrink-0 items-center gap-2">
        <span className="text-end text-sm font-semibold" dir="ltr">
          {props.row.value}
        </span>
        <button
          type="button"
          className={"btn-ghost px-3 text-xs " + BTN}
          aria-label={T.copyRow(props.row.label)}
          onClick={props.onCopy}
        >
          {T.copy}
        </button>
      </span>
    </div>
  );
}

export default function HijriDateConverterTool() {
  const [opts, setOpts] = useState(DEFAULT_OPTIONS);
  const [fields, setFields] = useState(blankFields());
  const [loaded, setLoaded] = useState(false);
  const [umOk, setUmOk] = useState(true);
  const [savedAt, setSavedAt] = useState("");
  const [saveFailed, setSaveFailed] = useState(false);
  const [notice, setNotice] = useState("");
  const [armed, setArmed] = useState(false);
  const [undoStack, setUndoStack] = useState([] as Snapshot[]);
  const [canShare, setCanShare] = useState(false);
  const resultRef = useRef(null as unknown as HTMLElement);
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);

  function say(msg: string): void {
    setNotice(msg);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 4000);
  }

  useEffect(() => {
    return () => {
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
    };
  }, []);

  useEffect(() => {
    let o = DEFAULT_OPTIONS;
    try {
      const s = window.localStorage.getItem(KEY_OPTS);
      if (s !== null) o = cleanOptions(JSON.parse(s));
    } catch {
      /* storage blocked or damaged: use the defaults */
    }
    setOpts(o);
    setFields(todayFields(o));
    setUmOk(umAvailable());
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    const id = window.setTimeout(() => {
      try {
        window.localStorage.setItem(KEY_OPTS, JSON.stringify(opts));
        setSavedAt(nowStamp());
        setSaveFailed(false);
      } catch {
        setSaveFailed(true);
      }
    }, 300);
    return () => window.clearTimeout(id);
  }, [opts, loaded]);

  const calc = useMemo(() => {
    try {
      return { view: buildView(opts, fields, todayJdn()), failed: false };
    } catch {
      return { view: emptyView(), failed: true };
    }
  }, [opts, fields]);

  const view = calc.view;
  const savedText = saveFailed ? T.notSaved : savedAt !== "" ? T.savedAt(savedAt) : "";
  const headline = calc.failed ? T.headFailed : view.headline;
  const statusText = calc.failed ? T.statusFailed : view.status;
  const statusStyle = calc.failed
    ? RED
    : view.level === 1
      ? ACTIVE
      : view.level === 2
        ? AMBER
        : BORDER;

  function setF(patch: Partial<Fields>): void {
    setFields((p) => ({ ...p, ...patch }));
  }

  function setO(patch: Partial<HijriOptions>): void {
    setOpts((p) => ({ ...p, ...patch }));
  }

  function pushUndo(): void {
    setUndoStack((p) => p.concat([{ options: opts, fields: fields }]).slice(-5));
  }

  function focusResult(): void {
    window.setTimeout(() => {
      const el = resultRef.current;
      if (!el) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      el.focus({ preventScroll: true });
    }, 60);
  }

  function moveGreg(which: string, delta: number, useToday: boolean): void {
    const rd =
      which === "w"
        ? readGreg(fields.wD, fields.wM, fields.wY)
        : readGreg(fields.gD, fields.gM, fields.gY);
    const base = useToday ? todayJdn() : rd.ok ? rd.jdn : todayJdn();
    const g = jdnToGreg(base + delta);
    if (g.year < MIN_GREG_YEAR) return;
    if (g.year > MAX_GREG_YEAR) return;
    if (which === "w") {
      setF({ wD: String(g.day), wM: String(g.month), wY: String(g.year) });
    } else {
      setF({ gD: String(g.day), gM: String(g.month), gY: String(g.year) });
    }
  }

  function moveHijri(delta: number, useToday: boolean): void {
    const adj = adjNumber(opts.adj);
    const rd = readHijri(opts.method, adj, fields.hD, fields.hM, fields.hY);
    const base = useToday ? todayJdn() : rd.ok ? rd.jdn : todayJdn();
    const h = hijriFromJdn(opts.method, base + delta + adj);
    if (h.year < MIN_HIJRI_YEAR) return;
    if (h.year > MAX_HIJRI_YEAR) return;
    setF({ hD: String(h.day), hM: String(h.month), hY: String(h.year) });
  }

  function loadExample(): void {
    pushUndo();
    if (opts.tab === "g2h") setF({ gD: "8", gM: "2", gY: "2027" });
    if (opts.tab === "h2g") setF({ hD: "1", hM: "9", hY: "1448" });
    if (opts.tab === "keys") setF({ kY: "2027" });
    if (opts.tab === "hawl") setF({ wD: "1", wM: "3", wY: "2026" });
    say(T.exampleLoaded);
    focusResult();
  }

  function undo(): void {
    const last = undoStack[undoStack.length - 1];
    if (!last) return;
    setOpts(last.options);
    setFields(last.fields);
    setUndoStack((p) => p.slice(0, -1));
    say(T.undone);
  }

  function resetAll(): void {
    if (!armed) {
      setArmed(true);
      say(T.resetHint);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => setArmed(false), 5000);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    pushUndo();
    setOpts(DEFAULT_OPTIONS);
    setFields(todayFields(DEFAULT_OPTIONS));
    say(T.cleared);
  }

  async function copyText(text: string, okMsg: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      say(okMsg);
      return;
    } catch {
      /* try the older way */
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
      say(ok ? okMsg : T.copyFailed);
    } catch {
      say(T.copyFailed);
    }
  }

  function downloadResult(): void {
    if (view.copyAll === "") return;
    try {
      downloadText("hijri-date-result.txt", view.copyAll, "text/plain;charset=utf-8");
      say(T.downloaded);
    } catch {
      say(T.copyFailed);
    }
  }

  async function shareResult(): Promise<void> {
    if (view.copyAll === "") return;
    try {
      await navigator.share({ title: T.summaryTitle, text: view.copyAll });
    } catch {
      /* cancelled by the user */
    }
  }

  const tabTitle =
    opts.tab === "g2h"
      ? T.gregTitle
      : opts.tab === "h2g"
        ? T.hijriTitle
        : opts.tab === "keys"
          ? T.keysTitle
          : T.hawlTitle;

  const stepRow = (onToday: () => void, onPrev: () => void, onNext: () => void) => (
    <div className="flex gap-2 overflow-x-auto pb-1">
      <button type="button" className={"btn-secondary " + BTN} onClick={onToday}>
        {T.todayBtn}
      </button>
      <button type="button" className={"btn-secondary " + BTN} onClick={onPrev}>
        {T.prevDay}
      </button>
      <button type="button" className={"btn-secondary " + BTN} onClick={onNext}>
        {T.nextDay}
      </button>
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm opacity-80">{T.privacyNote}</p>

      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Tabs">
        {TAB_KEYS.map((k) => (
          <button
            key={k}
            type="button"
            className={"chip " + BTN}
            style={opts.tab === k ? ACTIVE : BORDER}
            aria-pressed={opts.tab === k}
            onClick={() => setO({ tab: k })}
          >
            {T.tabNames[k] ?? k}
          </button>
        ))}
      </div>

      <section className="card flex flex-col gap-3 p-4" aria-labelledby="hj-input">
        <div className="flex items-center justify-between gap-2">
          <h2 id="hj-input" className="text-lg font-semibold">
            {tabTitle}
          </h2>
          <button type="button" className={"btn-secondary " + BTN} onClick={loadExample}>
            {T.loadExample}
          </button>
        </div>
        <p className="text-xs opacity-70">{T.tabHelp[opts.tab] ?? ""}</p>

        {opts.tab === "g2h" ? (
          <>
            <DateInputs
              idBase="hj-g"
              monthNames={T.gregMonths}
              d={fields.gD}
              m={fields.gM}
              y={fields.gY}
              onD={(v) => setF({ gD: v })}
              onM={(v) => setF({ gM: v })}
              onY={(v) => setF({ gY: v })}
            />
            {stepRow(
              () => moveGreg("g", 0, true),
              () => moveGreg("g", -1, false),
              () => moveGreg("g", 1, false),
            )}
          </>
        ) : null}

        {opts.tab === "h2g" ? (
          <>
            <DateInputs
              idBase="hj-h"
              monthNames={T.hijriMonths}
              d={fields.hD}
              m={fields.hM}
              y={fields.hY}
              onD={(v) => setF({ hD: v })}
              onM={(v) => setF({ hM: v })}
              onY={(v) => setF({ hY: v })}
            />
            {stepRow(
              () => moveHijri(0, true),
              () => moveHijri(-1, false),
              () => moveHijri(1, false),
            )}
          </>
        ) : null}

        {opts.tab === "keys" ? (
          <div className="flex flex-col gap-1">
            <label htmlFor="hj-k" className="text-sm font-medium">
              {T.keysYearLabel}
            </label>
            <input
              id="hj-k"
              className="input min-h-11 w-full"
              type="text"
              inputMode="numeric"
              dir="ltr"
              autoComplete="off"
              maxLength={4}
              value={fields.kY}
              onChange={(e) => setF({ kY: e.target.value })}
            />
          </div>
        ) : null}

        {opts.tab === "hawl" ? (
          <>
            <DateInputs
              idBase="hj-w"
              monthNames={T.gregMonths}
              d={fields.wD}
              m={fields.wM}
              y={fields.wY}
              onD={(v) => setF({ wD: v })}
              onM={(v) => setF({ wM: v })}
              onY={(v) => setF({ wY: v })}
            />
            {stepRow(
              () => moveGreg("w", 0, true),
              () => moveGreg("w", -1, false),
              () => moveGreg("w", 1, false),
            )}
          </>
        ) : null}
      </section>

      <section
        ref={resultRef}
        tabIndex={-1}
        className="card flex flex-col gap-3 p-4 outline-none"
        aria-labelledby="hj-result"
      >
        <h2 id="hj-result" className="text-lg font-semibold">
          {T.resultTitle}
        </h2>
        <div
          className="rounded-xl border p-3 text-sm"
          style={statusStyle}
          role={calc.failed ? "alert" : undefined}
        >
          {statusText}
        </div>
        {view.issue !== "" ? (
          <p className="rounded-lg border p-2 text-sm" style={AMBER}>
            {view.issue}
          </p>
        ) : null}

        {view.rows.length > 0 ? (
          <div className="flex flex-col">
            {view.rows.map((row, n) => (
              <ResultRow
                key={n}
                row={row}
                onCopy={() => void copyText(row.value, T.copiedValue)}
              />
            ))}
          </div>
        ) : null}

        {view.copyAll !== "" ? (
          <div className="flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              className={"btn-secondary " + BTN}
              onClick={() => void copyText(view.copyAll, T.copiedAll)}
            >
              {T.copyAll}
            </button>
            <button type="button" className={"btn-secondary " + BTN} onClick={downloadResult}>
              {T.download}
            </button>
            {canShare ? (
              <button
                type="button"
                className={"btn-secondary " + BTN}
                onClick={() => void shareResult()}
              >
                {T.share}
              </button>
            ) : null}
          </div>
        ) : null}
      </section>

      <section className="card flex flex-col gap-3 p-4" aria-labelledby="hj-settings">
        <h2 id="hj-settings" className="text-lg font-semibold">
          {T.settingsTitle}
        </h2>

        <div className="flex flex-col gap-1">
          <span className="text-sm font-medium" id="hj-method-label">
            {T.methodLabel}
          </span>
          <div
            className="flex gap-2 overflow-x-auto pb-1"
            role="group"
            aria-labelledby="hj-method-label"
          >
            {METHOD_KEYS.map((k) => (
              <button
                key={k}
                type="button"
                className={"chip " + BTN}
                style={opts.method === k ? ACTIVE : BORDER}
                aria-pressed={opts.method === k}
                onClick={() => setO({ method: k })}
              >
                {T.methodNames[k] ?? k}
              </button>
            ))}
          </div>
          <p className="text-xs opacity-70">{T.methodHelp[opts.method] ?? ""}</p>
          {opts.method === "umalqura" && !umOk ? (
            <p className="rounded-lg border p-2 text-sm" style={AMBER}>
              {T.umMissing}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-sm font-medium" id="hj-adj-label">
            {T.adjLabel}
          </span>
          <div
            className="flex gap-2 overflow-x-auto pb-1"
            role="group"
            aria-labelledby="hj-adj-label"
          >
            {ADJ_KEYS.map((k) => (
              <button
                key={k}
                type="button"
                className={"chip " + BTN}
                style={opts.adj === k ? ACTIVE : BORDER}
                aria-pressed={opts.adj === k}
                onClick={() => setO({ adj: k })}
              >
                {T.adjName(k)}
              </button>
            ))}
          </div>
          <p className="text-xs opacity-70">{T.adjHint}</p>
        </div>
      </section>

      <section className="card flex flex-col gap-2 p-4" aria-labelledby="hj-limits">
        <h2 id="hj-limits" className="text-lg font-semibold">
          {T.limitsTitle}
        </h2>
        <ul className="flex list-disc flex-col gap-1 ps-5 text-sm">
          {T.limits.map((t, n) => (
            <li key={n} className="text-start">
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
          {notice !== "" ? notice : savedText}
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button type="button" className={"btn-primary " + BTN} onClick={loadExample}>
            {T.loadExample}
          </button>
          <button
            type="button"
            className={"btn-secondary " + BTN}
            disabled={view.copyAll === ""}
            onClick={() => void copyText(view.copyAll, T.copiedAll)}
          >
            {T.copyAll}
          </button>
          <button
            type="button"
            className={"btn-secondary " + BTN}
            onClick={undo}
            disabled={undoStack.length === 0}
          >
            {T.undo}
          </button>
          <button
            type="button"
            className={"btn-secondary " + BTN}
            onClick={resetAll}
            style={armed ? RED : undefined}
          >
            {armed ? T.resetArmed : T.reset}
          </button>
        </div>
      </div>
    </div>
  );
}
