"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import {
  BACKUP_APP,
  DEFAULT_INPUTS,
  EMPTY_EVALUATION,
  EXAMPLE_INPUTS,
  MAX_BACKUP_CHARS,
  MAX_CURRENCY,
  MAX_FIELD,
  MAX_LINK_CHARS,
  evaluate,
  fmtHours,
  fmtMoney,
  parseBackup,
  parseShareHash,
  parseStored,
  shareHash,
} from "../../lib/freelance-rate-engine";
import type { Evaluation, Inputs, Snapshot } from "../../lib/freelance-rate-engine";
import { T } from "../../lib/freelance-rate-text";

const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 shrink-0 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const RED = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };
const SETTINGS_KEY = "tgp-freelance-rate-settings";
const DATA_KEY = "tgp-freelance-rate-data";
const UNDO_LIMIT = 10;

interface Line {
  key: string;
  label: string;
  value: string;
  hint: string;
}

interface Pair {
  k: string;
  v: string;
}

function clock(): string {
  const d = new Date();
  return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the older way */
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

function downloadFile(name: string, text: string, mime: string): void {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 4000);
}

async function readFileText(file: File): Promise<string> {
  const delays = [0, 300, 900];
  for (let i = 0; i < delays.length; i += 1) {
    const wait = delays[i] ?? 0;
    if (wait > 0) {
      await new Promise<void>((resolve) => {
        window.setTimeout(resolve, wait);
      });
    }
    try {
      if (typeof file.text === "function") {
        const t = await file.text();
        return t;
      }
    } catch {
      /* try the next way */
    }
    try {
      const t2 = await new Promise<string>((resolve, reject) => {
        const fr = new FileReader();
        fr.onload = () => {
          resolve(typeof fr.result === "string" ? fr.result : "");
        };
        fr.onerror = () => {
          reject(new Error("read"));
        };
        fr.readAsText(file);
      });
      return t2;
    } catch {
      /* retry after a short wait */
    }
  }
  throw new Error("read failed");
}

function mk(key: string, label: string, value: string, hint: string): Line {
  return { key, label, value, hint };
}

function buildLines(mode: string, ev: Evaluation, cur: string) {
  const r = ev.r;
  const m = (n: number): string => fmtMoney(n, cur);
  const main: Line[] =
    mode === "need"
      ? [
          mk("hourly", T.rows.hourly, m(r.hourly), ""),
          mk("daily", T.rows.daily, m(r.daily), T.hints.daily),
          mk("revMonth", T.rows.revenueMonth, m(r.revenueMonth), ""),
          mk("revYear", T.rows.revenueYear, m(r.revenueYear), ""),
        ]
      : [
          mk("takeMonth", T.rows.takeMonth, m(r.takeMonth), ""),
          mk("takeYear", T.rows.takeYear, m(r.takeYear), ""),
          mk("daily", T.rows.daily, m(r.daily), T.hints.daily),
          mk("revYear", T.rows.revenueYear, m(r.revenueYear), ""),
        ];
  const split: Line[] = [
    mk("fees", T.rows.fees, m(r.feesYear), ""),
    mk("costs", T.rows.costs, m(r.expensesYear), ""),
    mk("tax", T.rows.tax, m(r.taxYear), T.hints.tax),
  ];
  if (mode === "need") split.push(mk("takeYear", T.rows.takeYear, m(r.takeYear), ""));
  const facts: Line[] = [
    mk("bHours", T.rows.billableHours, fmtHours(r.billableHours), T.hints.billableHours),
    mk("bDays", T.rows.billableDays, fmtHours(r.billableDays), ""),
    mk("weeks", T.rows.workWeeks, fmtHours(r.workWeeks), ""),
    mk("real", T.rows.realHourly, m(r.realHourly), T.hints.realHourly),
    mk("even", T.rows.breakEven, m(r.breakEven), T.hints.breakEven),
  ];
  return { main, split, facts };
}

function buildSummary(mode: string, inputs: Inputs, ev: Evaluation, cur: string): string {
  const parts = buildLines(mode, ev, cur);
  const per = inputs.targetPeriod === "year" ? T.perYear : T.perMonth;
  const dash = (s: string): string => (s.trim() === "" ? "0" : s.trim());
  const pairs: Pair[] = [];
  pairs.push({ k: T.currencyLabel, v: cur });
  if (mode === "need") {
    pairs.push({ k: T.targetLabel, v: dash(inputs.target) + " " + per });
  } else {
    pairs.push({ k: T.rateLabel, v: dash(inputs.rate) });
  }
  pairs.push({ k: T.expensesLabel, v: dash(inputs.expenses) });
  pairs.push({ k: T.taxLabel, v: dash(inputs.tax) });
  pairs.push({ k: T.feeLabel, v: dash(inputs.fee) });
  pairs.push({ k: T.hoursLabel, v: dash(inputs.hoursWeek) });
  pairs.push({ k: T.daysLabel, v: dash(inputs.daysWeek) });
  pairs.push({ k: T.weeksLabel, v: dash(inputs.weeksOff) });
  pairs.push({ k: T.billableLabel, v: dash(inputs.billable) });
  const out: string[] = [];
  out.push(T.summary.title + " (" + (mode === "need" ? T.tabNeed : T.tabEarn) + ")");
  out.push("");
  out.push(T.summary.inputsHead);
  for (const p of pairs) out.push("- " + p.k + ": " + p.v);
  out.push("");
  out.push(T.summary.resultHead);
  for (const l of parts.main) out.push("- " + l.label + ": " + l.value);
  for (const l of parts.split) out.push("- " + l.label + ": " + l.value);
  for (const l of parts.facts) out.push("- " + l.label + ": " + l.value);
  out.push("");
  out.push(T.summary.footer);
  return out.join("\n");
}

interface FieldProps {
  id: string;
  label: string;
  help: string;
  value: string;
  max: number;
  numeric: boolean;
  bad: boolean;
  onChange: (v: string) => void;
}

function Field(props: FieldProps) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={props.id} className="text-sm font-medium">
        {props.label}
      </label>
      <input
        id={props.id}
        className="input min-h-11"
        inputMode={props.numeric ? "decimal" : "text"}
        dir="ltr"
        autoComplete="off"
        maxLength={props.max}
        value={props.value}
        aria-invalid={props.bad}
        aria-describedby={props.id + "-help"}
        style={props.bad ? RED : undefined}
        onChange={(e) => {
          props.onChange(e.target.value);
        }}
      />
      <p id={props.id + "-help"} className="text-xs opacity-70">
        {props.help}
      </p>
    </div>
  );
}

function LineList(props: { lines: Line[]; onCopy: (l: Line) => void }) {
  return (
    <ul className="flex flex-col gap-2">
      {props.lines.map((l) => (
        <li
          key={l.key}
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-2"
          style={BORDER}
        >
          <div className="min-w-[8rem] flex-1">
            <p className="text-sm font-medium">{l.label}</p>
            {l.hint !== "" ? <p className="text-xs opacity-70">{l.hint}</p> : null}
          </div>
          <p className="text-base font-semibold" dir="ltr">
            {l.value}
          </p>
          <button
            type="button"
            className={"btn-ghost " + BTN}
            aria-label={T.copyRow + " " + l.label}
            onClick={() => {
              props.onCopy(l);
            }}
          >
            {T.copyRow}
          </button>
        </li>
      ))}
    </ul>
  );
}

export default function FreelanceRateCalculatorTool() {
  const [mode, setMode] = useState("need");
  const [inputs, setInputs] = useState(DEFAULT_INPUTS);
  const [remember, setRemember] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [notice, setNotice] = useState("");
  const [savedAt, setSavedAt] = useState("");
  const [saveFailed, setSaveFailed] = useState(false);
  const [readFailed, setReadFailed] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [armed, setArmed] = useState(false);
  const [undoCount, setUndoCount] = useState(0);
  const [fileKey, setFileKey] = useState(0);
  const undoRef = useRef([] as Snapshot[]);
  const lastEditRef = useRef(0);
  const skipSaveRef = useRef(false);
  const armTimer = useRef(0);
  const resultRef = useRef(null as unknown as HTMLDivElement);
  const fileRef = useRef(null as unknown as HTMLInputElement);

  const view = useMemo(() => {
    try {
      return { crashed: false, ev: evaluate(mode, inputs) };
    } catch {
      return { crashed: true, ev: EMPTY_EVALUATION };
    }
  }, [mode, inputs]);
  const ev = view.ev;
  const cur = inputs.currency;
  const m = (n: number): string => fmtMoney(n, cur);

  function showResult(): void {
    window.setTimeout(() => {
      const el = resultRef.current;
      if (!el) return;
      const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      el.focus({ preventScroll: true });
    }, 60);
  }

  function pushUndo(): void {
    const list = undoRef.current;
    list.push({ mode, inputs: { ...inputs } });
    while (list.length > UNDO_LIMIT) list.shift();
    setUndoCount(list.length);
  }

  function touch(): void {
    skipSaveRef.current = false;
    setNotice("");
  }

  function changeField(key: string, value: string): void {
    const now = Date.now();
    if (now - lastEditRef.current > 1500) pushUndo();
    lastEditRef.current = now;
    touch();
    setInputs((prev) => ({ ...prev, [key]: value }));
  }

  function choosePeriod(p: string): void {
    pushUndo();
    lastEditRef.current = 0;
    touch();
    setInputs((prev) => ({ ...prev, targetPeriod: p }));
  }

  function changeMode(id: string): void {
    touch();
    setMode(id);
  }

  function onExample(): void {
    pushUndo();
    lastEditRef.current = 0;
    touch();
    setInputs({ ...EXAMPLE_INPUTS });
    setNotice(T.notices.exampleLoaded);
    showResult();
  }

  function onUndo(): void {
    const list = undoRef.current;
    const snap = list.pop();
    setUndoCount(list.length);
    if (!snap) {
      setNotice(T.notices.nothingToUndo);
      return;
    }
    lastEditRef.current = 0;
    touch();
    setInputs(snap.inputs);
    setNotice(T.notices.undone);
  }

  function onReset(): void {
    if (!armed) {
      setArmed(true);
      setNotice(T.notices.resetArmed);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => {
        setArmed(false);
      }, 5000);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    pushUndo();
    lastEditRef.current = 0;
    touch();
    setInputs({ ...DEFAULT_INPUTS });
    setNotice(T.notices.resetDone);
  }

  async function copyLine(l: Line): Promise<void> {
    const ok = await copyText(l.value);
    setNotice(ok ? T.notices.copiedRow(l.label) : T.notices.copyFailed);
  }

  async function onCopySummary(): Promise<void> {
    if (!ev.ok) return;
    const ok = await copyText(buildSummary(mode, inputs, ev, cur));
    setNotice(ok ? T.notices.summaryCopied : T.notices.copyFailed);
  }

  function onDownloadSummary(): void {
    if (!ev.ok) return;
    downloadFile("freelance-rate-summary.txt", buildSummary(mode, inputs, ev, cur), "text/plain");
    setNotice(T.notices.summarySaved);
  }

  function onSaveBackup(): void {
    const body = JSON.stringify({ app: BACKUP_APP, version: 1, mode, inputs }, null, 2);
    downloadFile("freelance-rate-backup.json", body, "application/json");
    setNotice(T.notices.backupSaved);
  }

  async function onPickFile(e: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = e.target.files ? e.target.files[0] : undefined;
    if (!file) return;
    setReadFailed(false);
    let text = "";
    try {
      text = await readFileText(file);
    } catch {
      setReadFailed(true);
      setFileKey((k) => k + 1);
      return;
    }
    setFileKey((k) => k + 1);
    if (text.length > MAX_BACKUP_CHARS) {
      setNotice(T.notices.tooBig);
      return;
    }
    const snap = parseBackup(text);
    if (!snap) {
      setNotice(T.notices.wrongFile);
      return;
    }
    pushUndo();
    lastEditRef.current = 0;
    touch();
    setMode(snap.mode);
    setInputs(snap.inputs);
    setNotice(T.notices.restored);
    showResult();
  }

  async function onCopyLink(): Promise<void> {
    const hash = shareHash({ mode, inputs });
    if (hash.length > MAX_LINK_CHARS) {
      setNotice(T.notices.linkTooLong);
      return;
    }
    const ok = await copyText(window.location.origin + window.location.pathname + hash);
    setNotice(ok ? T.notices.linkCopied : T.notices.copyFailed);
  }

  async function onShare(): Promise<void> {
    const hash = shareHash({ mode, inputs });
    if (hash.length > MAX_LINK_CHARS) {
      setNotice(T.notices.linkTooLong);
      return;
    }
    try {
      await navigator.share({
        title: T.shareTitle,
        text: T.shareText,
        url: window.location.origin + window.location.pathname + hash,
      });
    } catch {
      /* the user closed the share sheet */
    }
  }

  useEffect(() => {
    try {
      setCanShare(typeof navigator.share === "function");
    } catch {
      setCanShare(false);
    }
    let fromLink = false;
    try {
      const h = window.location.hash;
      if (h.startsWith("#s=")) {
        const snap = parseShareHash(h);
        if (snap) {
          setMode(snap.mode);
          setInputs(snap.inputs);
          fromLink = true;
          skipSaveRef.current = true;
          setNotice(T.notices.openedLink);
        } else {
          setNotice(T.notices.badLink);
        }
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
      }
    } catch {
      /* ignore a damaged address */
    }
    let wantRemember = true;
    try {
      const s = window.localStorage.getItem(SETTINGS_KEY);
      if (s) {
        const o = JSON.parse(s) as { remember?: boolean };
        if (o.remember === false) {
          wantRemember = false;
          setRemember(false);
        }
      }
      if (!fromLink && wantRemember) {
        const d = window.localStorage.getItem(DATA_KEY);
        if (d) {
          const snap2 = parseStored(d);
          if (snap2) {
            setMode(snap2.mode);
            setInputs(snap2.inputs);
          }
        }
      }
    } catch {
      /* storage not available */
    }
    setLoaded(true);
    if (fromLink) showResult();
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    const id = window.setTimeout(() => {
      try {
        window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ remember }));
        if (remember) {
          if (skipSaveRef.current) return;
          window.localStorage.setItem(DATA_KEY, JSON.stringify({ mode, inputs }));
          setSavedAt(clock());
        } else {
          window.localStorage.removeItem(DATA_KEY);
          setSavedAt("");
        }
        setSaveFailed(false);
      } catch {
        setSaveFailed(true);
      }
    }, 300);
    return () => {
      window.clearTimeout(id);
    };
  }, [loaded, remember, mode, inputs]);

  useEffect(() => {
    return () => {
      window.clearTimeout(armTimer.current);
    };
  }, []);

  const lines = buildLines(mode, ev, cur);
  const headline = ev.ok
    ? mode === "need"
      ? m(ev.r.hourly) + " " + T.suffixNeed
      : m(ev.r.takeMonth) + " " + T.suffixEarn
    : T.headIdle;
  const problemText = T.problems[ev.problem.code] ?? "";
  const isBad = (field: string): boolean => ev.problem.level === "warn" && ev.problem.field === field;
  const tabs = [
    { id: "need", label: T.tabNeed },
    { id: "earn", label: T.tabEarn },
  ];
  const periods = [
    { id: "month", label: T.periodMonth },
    { id: "year", label: T.periodYear },
  ];

  return (
    <div className="flex flex-col gap-4 pb-2">
      <div role="tablist" aria-label={T.tabsLabel} className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={mode === t.id}
            className={"chip " + BTN}
            style={mode === t.id ? ACTIVE : BORDER}
            onClick={() => {
              changeMode(t.id);
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="card flex flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold">{mode === "need" ? T.goalNeedTitle : T.goalEarnTitle}</h2>
          <button type="button" className={"btn-secondary " + BTN} onClick={onExample}>
            {T.loadExample}
          </button>
        </div>
        <Field
          id="fr-currency"
          label={T.currencyLabel}
          help={T.currencyHelp}
          value={inputs.currency}
          max={MAX_CURRENCY}
          numeric={false}
          bad={false}
          onChange={(v) => {
            changeField("currency", v);
          }}
        />
        {mode === "need" ? (
          <>
            <Field
              id="fr-target"
              label={T.targetLabel}
              help={T.targetHelp}
              value={inputs.target}
              max={MAX_FIELD}
              numeric={true}
              bad={isBad("target")}
              onChange={(v) => {
                changeField("target", v);
              }}
            />
            <div role="group" aria-label={T.periodLabel} className="flex flex-col gap-1">
              <p className="text-sm font-medium">{T.periodLabel}</p>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {periods.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={inputs.targetPeriod === p.id}
                    className={"chip " + BTN}
                    style={inputs.targetPeriod === p.id ? ACTIVE : BORDER}
                    onClick={() => {
                      choosePeriod(p.id);
                    }}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : (
          <Field
            id="fr-rate"
            label={T.rateLabel}
            help={T.rateHelp}
            value={inputs.rate}
            max={MAX_FIELD}
            numeric={true}
            bad={isBad("rate")}
            onChange={(v) => {
              changeField("rate", v);
            }}
          />
        )}
      </div>

      <div className="card flex flex-col gap-3 p-4">
        <h2 className="text-base font-semibold">{T.costsTitle}</h2>
        <Field
          id="fr-expenses"
          label={T.expensesLabel}
          help={T.expensesHelp}
          value={inputs.expenses}
          max={MAX_FIELD}
          numeric={true}
          bad={isBad("expenses")}
          onChange={(v) => {
            changeField("expenses", v);
          }}
        />
        <Field
          id="fr-tax"
          label={T.taxLabel}
          help={T.taxHelp}
          value={inputs.tax}
          max={MAX_FIELD}
          numeric={true}
          bad={isBad("tax")}
          onChange={(v) => {
            changeField("tax", v);
          }}
        />
        <Field
          id="fr-fee"
          label={T.feeLabel}
          help={T.feeHelp}
          value={inputs.fee}
          max={MAX_FIELD}
          numeric={true}
          bad={isBad("fee")}
          onChange={(v) => {
            changeField("fee", v);
          }}
        />
      </div>

      <div className="card flex flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold">{T.yearTitle}</h2>
          <button type="button" className={"btn-secondary " + BTN} onClick={onExample}>
            {T.loadExample}
          </button>
        </div>
        <Field
          id="fr-hours"
          label={T.hoursLabel}
          help={T.hoursHelp}
          value={inputs.hoursWeek}
          max={MAX_FIELD}
          numeric={true}
          bad={isBad("hoursWeek")}
          onChange={(v) => {
            changeField("hoursWeek", v);
          }}
        />
        <Field
          id="fr-days"
          label={T.daysLabel}
          help={T.daysHelp}
          value={inputs.daysWeek}
          max={MAX_FIELD}
          numeric={true}
          bad={isBad("daysWeek")}
          onChange={(v) => {
            changeField("daysWeek", v);
          }}
        />
        <Field
          id="fr-weeks"
          label={T.weeksLabel}
          help={T.weeksHelp}
          value={inputs.weeksOff}
          max={MAX_FIELD}
          numeric={true}
          bad={isBad("weeksOff")}
          onChange={(v) => {
            changeField("weeksOff", v);
          }}
        />
        <Field
          id="fr-billable"
          label={T.billableLabel}
          help={T.billableHelp}
          value={inputs.billable}
          max={MAX_FIELD}
          numeric={true}
          bad={isBad("billable")}
          onChange={(v) => {
            changeField("billable", v);
          }}
        />
      </div>

      <div
        ref={resultRef}
        tabIndex={-1}
        role="region"
        aria-label={T.resultTitle}
        className="card flex flex-col gap-3 p-4 outline-none"
      >
        <h2 className="text-base font-semibold">{T.resultTitle}</h2>
        {view.crashed ? (
          <div role="alert" className="rounded-lg border p-3 text-sm" style={RED}>
            {T.errors.crashed}
          </div>
        ) : null}
        {!ev.ok && ev.problem.code !== "" ? (
          <div
            className="rounded-lg border p-3 text-sm"
            style={ev.problem.level === "warn" ? AMBER : BORDER}
          >
            {(ev.problem.level === "warn" ? T.problemWarn : T.problemInfo) + problemText}
          </div>
        ) : null}
        {ev.ok ? (
          <>
            <div className="flex flex-col gap-1">
              <p className="text-sm opacity-80">{mode === "need" ? T.leadNeed : T.leadEarn}</p>
              <p className="break-words text-3xl font-bold" dir="ltr">
                {mode === "need" ? m(ev.r.hourly) : m(ev.r.takeMonth)}
              </p>
              <p className="text-sm opacity-80">{mode === "need" ? T.suffixNeed : T.suffixEarn}</p>
            </div>
            {ev.r.loss ? (
              <div className="rounded-lg border p-3 text-sm" style={AMBER}>
                {T.lossNote}
              </div>
            ) : null}
            <LineList
              lines={lines.main}
              onCopy={(l) => {
                void copyLine(l);
              }}
            />
            <h3 className="text-sm font-semibold">{T.splitTitle}</h3>
            <LineList
              lines={lines.split}
              onCopy={(l) => {
                void copyLine(l);
              }}
            />
            <h3 className="text-sm font-semibold">{T.factsTitle}</h3>
            <LineList
              lines={lines.facts}
              onCopy={(l) => {
                void copyLine(l);
              }}
            />
            {ev.rows.length > 0 ? (
              <div className="flex flex-col gap-2">
                <h3 className="text-sm font-semibold">
                  {mode === "need" ? T.scenarioNeedTitle : T.scenarioEarnTitle}
                </h3>
                <p className="text-xs opacity-70">
                  {mode === "need" ? T.scenarioNeedNote : T.scenarioEarnNote}
                </p>
                <ul className="flex flex-col gap-1">
                  {ev.rows.map((row) => (
                    <li
                      key={row.share}
                      className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm"
                      style={BORDER}
                    >
                      <span>{T.shareWord(row.share)}</span>
                      <span className="font-semibold" dir="ltr">
                        {m(row.value)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <p className="text-xs opacity-70">{T.estimateNote}</p>
          </>
        ) : null}
      </div>

      <div className="card flex flex-col gap-2 p-4">
        <h2 className="text-base font-semibold">{T.limits.title}</h2>
        <ul className="flex list-disc flex-col gap-1 ps-5 text-sm">
          {T.limits.items.map((item) => (
            <li key={item} className="text-start">
              {item}
            </li>
          ))}
        </ul>
        <p className="text-sm">{T.limits.privacy}</p>
      </div>

      <div className="card flex flex-col gap-3 p-4">
        <h2 className="text-base font-semibold">{T.dataTitle}</h2>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => {
              setRemember(e.target.checked);
            }}
          />
          <span>{T.remember}</span>
        </label>
        <p className="text-xs opacity-80" role="status">
          {remember ? (savedAt !== "" ? T.savedAt(savedAt) : T.savedNone) : T.notSaved}
        </p>
        {saveFailed ? (
          <div role="alert" className="rounded-lg border p-3 text-sm" style={RED}>
            {T.errors.saveFailed}
          </div>
        ) : null}
        {readFailed ? (
          <div role="alert" className="flex flex-col gap-2 rounded-lg border p-3 text-sm" style={RED}>
            <span>{T.errors.readFailed}</span>
            <button
              type="button"
              className={"btn-secondary " + BTN}
              onClick={() => {
                window.location.reload();
              }}
            >
              {T.errors.refreshPage}
            </button>
          </div>
        ) : null}
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            className={"btn-secondary " + BTN}
            onClick={() => {
              void onCopyLink();
            }}
          >
            {T.copyLink}
          </button>
          {canShare ? (
            <button
              type="button"
              className={"btn-secondary " + BTN}
              onClick={() => {
                void onShare();
              }}
            >
              {T.share}
            </button>
          ) : null}
          <button type="button" className={"btn-secondary " + BTN} onClick={onSaveBackup}>
            {T.saveBackup}
          </button>
          <button
            type="button"
            className={"btn-secondary " + BTN}
            onClick={() => {
              if (fileRef.current) fileRef.current.click();
            }}
          >
            {T.openBackup}
          </button>
          <button type="button" className={"btn-secondary " + BTN} disabled={!ev.ok} onClick={onDownloadSummary}>
            {T.downloadSummary}
          </button>
        </div>
        <p className="text-xs opacity-70">{T.linkWarning}</p>
        <input
          key={fileKey}
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          className="sr-only"
          tabIndex={-1}
          aria-label={T.openBackup}
          onChange={(e) => {
            void onPickFile(e);
          }}
        />
      </div>

      <div
        className="sticky bottom-0 z-10 flex flex-col gap-1 rounded-xl border p-2"
        style={{
          background: "rgba(128,128,128,0.2)",
          backdropFilter: "blur(10px)",
          borderColor: "rgba(128,128,128,0.35)",
        }}
      >
        <p className="truncate text-sm font-semibold" dir="auto">
          {headline}
        </p>
        <p className="min-h-5 text-xs" role="status" aria-live="polite">
          {notice}
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            className={"btn-primary " + BTN}
            disabled={!ev.ok}
            onClick={() => {
              void onCopySummary();
            }}
          >
            {T.copySummary}
          </button>
          <button type="button" className={"btn-secondary " + BTN} disabled={undoCount === 0} onClick={onUndo}>
            {T.undo}
          </button>
          <button type="button" className={"btn-secondary " + BTN} onClick={onReset}>
            {armed ? T.resetAgain : T.reset}
          </button>
          <button type="button" className={"btn-ghost " + BTN} onClick={onExample}>
            {T.loadExample}
          </button>
        </div>
      </div>
    </div>
  );
}
