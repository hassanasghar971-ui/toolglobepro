"use client";

import { useEffect, useRef, useState } from "react";
import { WORK_TEXT as T } from "../../lib/work-hours-text";
import {
  CHART_MINUTES,
  EMPTY_ADD,
  EXAMPLE_ADD,
  EXAMPLE_CONVERT,
  MAX_ROWS,
  MAX_TEXT,
  MULTIPLIER_CHOICES,
  ROUND_CHOICES,
  computeAdd,
  computeSheet,
  csvCell,
  decimalHours,
  defaultRows,
  exampleRows,
  formatClock,
  formatMoney,
  formatWords,
  loadSettings,
  makeRow,
  niceNumber,
  parseDuration,
  saveSettings,
} from "../../lib/work-hours-engine";
import type { DayRow, RowResult } from "../../lib/work-hours-engine";

const BTN =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const amberStyle = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const redStyle = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };
const barStyle = {
  background: "rgba(128,128,128,0.2)",
  backdropFilter: "blur(10px)",
  borderColor: "rgba(128,128,128,0.35)",
};

const ICON_COPY = "M9 9h10v10H9z M5 15V5h10";
const ICON_DOWNLOAD = "M12 3v12 M7 10l5 5 5-5 M5 21h14";
const ICON_SHARE = "M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7 M16 6l-4-4-4 4 M12 2v13";
const ICON_TRASH = "M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13";
const ICON_PLUS = "M12 5v14 M5 12h14";
const ICON_REFRESH = "M4 4v6h6 M20 20v-6h-6 M5 15a8 8 0 0 0 14 3 M19 9a8 8 0 0 0-14-3";
const ICON_PASTE = "M9 4h6v3H9z M7 5H5v16h14V5h-2";
const ICON_SPARK = "M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z";
const ICON_ROWS = "M5 4h14 M12 8v10 M8 14l4 4 4-4";

function Svg(props: { d: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={props.d} />
    </svg>
  );
}

function Btn(props: { label: string; icon: string; kind: string; disabled?: boolean; onClick: () => void }) {
  const kindClass =
    props.kind === "primary" ? "btn-primary" : props.kind === "secondary" ? "btn-secondary" : "btn-ghost";
  return (
    <button
      type="button"
      className={BTN + " " + kindClass}
      disabled={props.disabled === true}
      onClick={props.onClick}
    >
      <Svg d={props.icon} />
      <span>{props.label}</span>
    </button>
  );
}

function Chip(props: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      className="chip min-h-11"
      aria-pressed={props.active}
      style={props.active ? activeStyle : borderStyle}
      onClick={props.onClick}
    >
      {props.label}
    </button>
  );
}

function Stat(props: { label: string; value: string; sub?: string; strong?: boolean }) {
  return (
    <div className="rounded-xl border p-3" style={props.strong === true ? activeStyle : borderStyle}>
      <div className="text-xs opacity-70">{props.label}</div>
      <div className="mt-1 text-xl font-semibold" dir="ltr">
        {props.value}
      </div>
      {props.sub ? (
        <div className="text-xs opacity-70" dir="ltr">
          {props.sub}
        </div>
      ) : null}
    </div>
  );
}

function Note(props: { text: string; tone: string }) {
  return (
    <div
      role="alert"
      className="mt-3 rounded-lg border p-3 text-sm"
      style={props.tone === "red" ? redStyle : amberStyle}
    >
      {props.text}
    </div>
  );
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall back to the older way below */
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

function saveBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function labelFor(index: number): string {
  const name = T.dayNames[index];
  if (name) return name;
  return T.dayWord + " " + String(index + 1);
}

function displayLabel(row: DayRow, index: number): string {
  const text = row.label.trim();
  return text === "" ? labelFor(index) : text;
}

function rowLine(r: RowResult): string {
  if (r.status === "ok") {
    return formatClock(r.worked) + " (" + decimalHours(r.worked) + " " + T.hoursShort + ")";
  }
  if (r.status === "empty") return T.rowEmpty;
  if (r.status === "incomplete") return T.rowIncomplete;
  if (r.status === "break") return T.rowBreak;
  return T.rowInvalid;
}

export default function WorkHoursCalculatorTool() {
  const [tab, setTab] = useState("timesheet");
  const [rows, setRows] = useState(defaultRows(T.dayNames));
  const [rate, setRate] = useState("");
  const [otAfter, setOtAfter] = useState("");
  const [otMult, setOtMult] = useState("1.5");
  const [currency, setCurrency] = useState("");
  const [roundTo, setRoundTo] = useState(0);
  const [plainUnit, setPlainUnit] = useState("hours");
  const [addText, setAddText] = useState(EXAMPLE_ADD);
  const [convertText, setConvertText] = useState(EXAMPLE_CONVERT);
  const [notice, setNotice] = useState("");
  const [noticeBad, setNoticeBad] = useState(false);
  const [armed, setArmed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);

  useEffect(() => {
    const s = loadSettings(T.dayNames);
    setTab(s.tab);
    setRows(s.rows);
    setRate(s.rate);
    setOtAfter(s.otAfter);
    setOtMult(s.otMult);
    setCurrency(s.currency);
    setRoundTo(s.roundTo);
    setPlainUnit(s.plainUnit);
    setCanShare(typeof navigator.share === "function");
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    saveSettings({ tab, rows, rate, otAfter, otMult, currency, roundTo, plainUnit });
    return undefined;
  }, [loaded, tab, rows, rate, otAfter, otMult, currency, roundTo, plainUnit]);

  useEffect(() => {
    return () => {
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
    };
  }, []);

  const sheet = computeSheet(rows, roundTo, rate, otAfter, otMult);
  const addResult = tab === "add" ? computeAdd(addText, plainUnit) : EMPTY_ADD;
  const convMinutes = tab === "convert" ? parseDuration(convertText, plainUnit) : Number.NaN;

  function flash(message: string, bad?: boolean) {
    setNotice(message);
    setNoticeBad(bad === true);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 4200);
  }

  function updateRow(id: number, field: string, value: string) {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        if (field === "label") return { ...r, label: value };
        if (field === "start") return { ...r, start: value };
        if (field === "end") return { ...r, end: value };
        return { ...r, breakMin: value };
      }),
    );
  }

  function addRow() {
    if (rows.length >= MAX_ROWS) {
      flash(T.rowsLimit, true);
      return;
    }
    const last = rows.length > 0 ? rows[rows.length - 1] : undefined;
    const next = makeRow(
      labelFor(rows.length),
      last ? last.start : "",
      last ? last.end : "",
      last ? last.breakMin : "",
    );
    setRows([...rows, next]);
  }

  function removeRow(id: number) {
    if (rows.length <= 1) {
      setRows(rows.map((r) => ({ ...r, start: "", end: "", breakMin: "" })));
      return;
    }
    setRows(rows.filter((r) => r.id !== id));
  }

  function applyFirst() {
    const first = rows.length > 0 ? rows[0] : undefined;
    if (!first) return;
    setRows(rows.map((r) => ({ ...r, start: first.start, end: first.end, breakMin: first.breakMin })));
    flash(T.rowsCopied);
  }

  function clearTimes() {
    setRows(rows.map((r) => ({ ...r, start: "", end: "", breakMin: "" })));
    flash(T.rowsCleared);
  }

  function loadExample() {
    if (tab === "timesheet") {
      setRows(exampleRows(T.dayNames));
      setRate("20");
      setOtAfter("40");
      setOtMult("1.5");
      setCurrency("$");
      setRoundTo(0);
    } else if (tab === "add") {
      setAddText(EXAMPLE_ADD);
    } else {
      setConvertText(EXAMPLE_CONVERT);
    }
    flash(T.exampleLoaded);
  }

  function sheetText(): string {
    const lines: string[] = [T.summaryTitle, ""];
    rows.forEach((row, i) => {
      const r = sheet.results[i];
      if (!r) return;
      if (r.status !== "ok") return;
      lines.push(
        displayLabel(row, i) +
          ": " +
          row.start +
          " - " +
          row.end +
          ", " +
          T.breakShort +
          " " +
          niceNumber(r.breakMinutes) +
          " " +
          T.minShort +
          " = " +
          formatClock(r.worked) +
          " (" +
          decimalHours(r.worked) +
          " " +
          T.hoursShort +
          ")" +
          (r.overnight ? " " + T.overnightTag : ""),
      );
    });
    lines.push("");
    lines.push(
      T.totalTime + ": " + formatClock(sheet.totalMinutes) + " (" + decimalHours(sheet.totalMinutes) + " " + T.hoursShort + ")",
    );
    lines.push(T.daysWorked + ": " + String(sheet.daysWorked));
    lines.push(
      T.average + ": " + formatClock(sheet.averageMinutes) + " (" + decimalHours(sheet.averageMinutes) + " " + T.hoursShort + ")",
    );
    if (roundTo > 0) lines.push(T.roundNote(roundTo));
    if (sheet.hasOvertime) {
      lines.push(T.regularTime + ": " + formatClock(sheet.regularMinutes) + " (" + decimalHours(sheet.regularMinutes) + " " + T.hoursShort + ")");
      lines.push(T.overtimeTime + ": " + formatClock(sheet.overtimeMinutes) + " (" + decimalHours(sheet.overtimeMinutes) + " " + T.hoursShort + ")");
    }
    if (sheet.hasRate) {
      if (sheet.hasOvertime) {
        lines.push(T.regularPay + ": " + formatMoney(sheet.regularPay, currency));
        lines.push(T.overtimePay + ": " + formatMoney(sheet.overtimePay, currency));
      }
      lines.push(T.totalPay + ": " + formatMoney(sheet.totalPay, currency));
    }
    return lines.join("\n");
  }

  function sheetCsv(): string {
    const out: string[] = [T.csvHeader.map(csvCell).join(",")];
    rows.forEach((row, i) => {
      const r = sheet.results[i];
      if (!r) return;
      if (r.status !== "ok") return;
      out.push(
        [
          displayLabel(row, i),
          row.start,
          row.end,
          niceNumber(r.breakMinutes),
          formatClock(r.worked),
          decimalHours(r.worked),
        ]
          .map(csvCell)
          .join(","),
      );
    });
    out.push(["", "", "", "", "", ""].map(csvCell).join(","));
    out.push(
      [T.totalTime, "", "", "", formatClock(sheet.totalMinutes), decimalHours(sheet.totalMinutes)]
        .map(csvCell)
        .join(","),
    );
    if (sheet.hasOvertime) {
      out.push(
        [T.regularTime, "", "", "", formatClock(sheet.regularMinutes), decimalHours(sheet.regularMinutes)]
          .map(csvCell)
          .join(","),
      );
      out.push(
        [T.overtimeTime, "", "", "", formatClock(sheet.overtimeMinutes), decimalHours(sheet.overtimeMinutes)]
          .map(csvCell)
          .join(","),
      );
    }
    if (sheet.hasRate) {
      out.push([T.totalPay, "", "", "", formatMoney(sheet.totalPay, currency), ""].map(csvCell).join(","));
    }
    return out.join("\n");
  }

  function addOut(): string {
    const lines: string[] = [T.addSummaryTitle, ""];
    addResult.items.forEach((item) => {
      if (item.ok) lines.push(item.raw + " = " + formatClock(item.minutes));
    });
    lines.push("");
    lines.push(T.addTotal + ": " + formatClock(addResult.totalMinutes) + " (" + decimalHours(addResult.totalMinutes) + " " + T.hoursShort + ")");
    lines.push(T.totalMinutes + ": " + niceNumber(addResult.totalMinutes));
    return lines.join("\n");
  }

  function convertOut(): string {
    return [
      T.convertSummaryTitle,
      "",
      T.convertInput + ": " + convertText.trim(),
      T.hoursMinutes + ": " + formatClock(convMinutes),
      T.decimalHours + ": " + decimalHours(convMinutes),
      T.totalMinutes + ": " + niceNumber(convMinutes),
    ].join("\n");
  }

  function currentText(): string {
    if (tab === "timesheet") return sheetText();
    if (tab === "add") return addOut();
    return convertOut();
  }

  function hasContent(): boolean {
    if (tab === "timesheet") return sheet.totalMinutes > 0;
    if (tab === "add") return addResult.goodCount > 0;
    return !Number.isNaN(convMinutes);
  }

  function barText(): string {
    if (tab === "timesheet") {
      return T.barTotal + " " + formatClock(sheet.totalMinutes) + " (" + decimalHours(sheet.totalMinutes) + " " + T.hoursShort + ")";
    }
    if (tab === "add") {
      return T.barTotal + " " + formatClock(addResult.totalMinutes) + " (" + decimalHours(addResult.totalMinutes) + " " + T.hoursShort + ")";
    }
    if (Number.isNaN(convMinutes)) return T.barConvertEmpty;
    return formatClock(convMinutes) + " = " + decimalHours(convMinutes) + " " + T.hoursShort;
  }

  async function doCopy() {
    if (!hasContent()) {
      flash(T.nothingToCopy, true);
      return;
    }
    const ok = await copyText(currentText());
    flash(ok ? T.copied : T.copyFailed, !ok);
  }

  function doDownload() {
    if (!hasContent()) {
      flash(T.nothingToCopy, true);
      return;
    }
    if (tab === "timesheet") {
      saveBlob(T.fileCsv, new Blob(["\uFEFF" + sheetCsv()], { type: "text/csv;charset=utf-8" }));
    } else {
      saveBlob(T.fileTxt, new Blob(["\uFEFF" + currentText()], { type: "text/plain;charset=utf-8" }));
    }
    flash(T.downloaded);
  }

  async function doShare() {
    if (!hasContent()) {
      flash(T.nothingToCopy, true);
      return;
    }
    try {
      await navigator.share({ title: T.shareTitle, text: currentText() });
    } catch {
      return;
    }
  }

  async function pasteInto(target: string) {
    try {
      const text = await navigator.clipboard.readText();
      if (text.trim() === "") {
        flash(T.pasteEmpty, true);
        return;
      }
      if (target === "add") {
        setAddText(text.slice(0, MAX_TEXT));
      } else {
        const firstLine = text.split("\n")[0] ?? "";
        setConvertText(firstLine.trim().slice(0, 60));
      }
      flash(T.pasted);
    } catch {
      flash(T.pasteFailed, true);
    }
  }

  function resetAll() {
    if (!armed) {
      setArmed(true);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => setArmed(false), 5000);
      flash(T.resetArm);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    setRows(defaultRows(T.dayNames));
    setRate("");
    setOtAfter("");
    setOtMult("1.5");
    setCurrency("");
    setRoundTo(0);
    setPlainUnit("hours");
    setAddText(EXAMPLE_ADD);
    setConvertText(EXAMPLE_CONVERT);
    flash(T.resetDone);
  }

  const unitChips = (
    <>
      <Chip label={T.unitHours} active={plainUnit === "hours"} onClick={() => setPlainUnit("hours")} />
      <Chip label={T.unitMinutes} active={plainUnit === "minutes"} onClick={() => setPlainUnit("minutes")} />
    </>
  );

  const badItems = addResult.items.filter((x) => !x.ok);
  const goodItems = addResult.items.filter((x) => x.ok);

  return (
    <div className="space-y-4">
      <div className="card p-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label={T.tabsLabel}>
          {T.tabs.map((item) => (
            <Chip key={item.id} label={item.label} active={tab === item.id} onClick={() => setTab(item.id)} />
          ))}
        </div>
      </div>

      {notice !== "" ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-lg border p-3 text-sm"
          style={noticeBad ? redStyle : activeStyle}
        >
          {notice}
        </div>
      ) : null}

      {tab === "timesheet" ? (
        <>
          <div className="card p-4">
            <h2 className="text-lg font-semibold">{T.rowsTitle}</h2>
            <p className="mt-1 text-sm opacity-80">{T.rowsHint}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Btn label={T.addDay} icon={ICON_PLUS} kind="secondary" onClick={addRow} />
              <Btn label={T.applyFirst} icon={ICON_ROWS} kind="secondary" onClick={applyFirst} />
              <Btn label={T.clearTimes} icon={ICON_TRASH} kind="ghost" onClick={clearTimes} />
              <Btn label={T.loadExample} icon={ICON_SPARK} kind="ghost" onClick={loadExample} />
            </div>
            <ul className="mt-3 space-y-3">
              {rows.map((row, i) => {
                const r = sheet.results[i];
                if (!r) return null;
                const bad = r.status !== "ok" && r.status !== "empty";
                return (
                  <li
                    key={row.id}
                    className="rounded-xl border p-3"
                    style={bad ? amberStyle : borderStyle}
                  >
                    <div className="flex items-center gap-2">
                      <input
                        className="input min-h-11 min-w-0 flex-1"
                        dir="auto"
                        maxLength={30}
                        value={row.label}
                        placeholder={labelFor(i)}
                        aria-label={T.labelDay}
                        onChange={(e) => updateRow(row.id, "label", e.target.value)}
                      />
                      <button
                        type="button"
                        className={BTN + " btn-ghost"}
                        aria-label={T.removeRow}
                        onClick={() => removeRow(row.id)}
                      >
                        <Svg d={ICON_TRASH} />
                      </button>
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <label className="block text-xs">
                        <span className="mb-1 block opacity-80">{T.labelStart}</span>
                        <input
                          type="time"
                          className="input min-h-11 w-full"
                          dir="ltr"
                          value={row.start}
                          onChange={(e) => updateRow(row.id, "start", e.target.value)}
                        />
                      </label>
                      <label className="block text-xs">
                        <span className="mb-1 block opacity-80">{T.labelEnd}</span>
                        <input
                          type="time"
                          className="input min-h-11 w-full"
                          dir="ltr"
                          value={row.end}
                          onChange={(e) => updateRow(row.id, "end", e.target.value)}
                        />
                      </label>
                      <label className="block text-xs">
                        <span className="mb-1 block opacity-80">{T.labelBreak}</span>
                        <input
                          className="input min-h-11 w-full"
                          dir="ltr"
                          inputMode="numeric"
                          maxLength={6}
                          placeholder="0"
                          value={row.breakMin}
                          onChange={(e) => updateRow(row.id, "breakMin", e.target.value)}
                        />
                      </label>
                      <div className="text-xs">
                        <span className="mb-1 block opacity-80">{T.workedLabel}</span>
                        <div className="flex min-h-11 items-center text-sm font-medium" dir="auto">
                          {rowLine(r)}
                          {r.status === "ok" && r.overnight ? " " + T.overnightTag : ""}
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
            {sheet.problems > 0 ? <Note tone="amber" text={T.problemsNote(sheet.problems)} /> : null}
          </div>

          <div className="card p-4">
            <h2 className="text-lg font-semibold">{T.settingsTitle}</h2>
            <p className="mt-3 text-sm opacity-80">{T.roundLabel}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {ROUND_CHOICES.map((n) => (
                <Chip
                  key={n}
                  label={n === 0 ? T.roundOff : T.roundOption(n)}
                  active={roundTo === n}
                  onClick={() => setRoundTo(n)}
                />
              ))}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <label className="block text-sm">
                <span className="mb-1 block opacity-80">{T.currencyLabel}</span>
                <input
                  className="input min-h-11 w-full"
                  dir="ltr"
                  maxLength={4}
                  value={currency}
                  placeholder={T.currencyPlaceholder}
                  onChange={(e) => setCurrency(e.target.value)}
                />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block opacity-80">{T.rateLabel}</span>
                <input
                  className="input min-h-11 w-full"
                  dir="ltr"
                  inputMode="decimal"
                  maxLength={12}
                  value={rate}
                  placeholder={T.ratePlaceholder}
                  onChange={(e) => setRate(e.target.value)}
                />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block opacity-80">{T.otLabel}</span>
                <input
                  className="input min-h-11 w-full"
                  dir="ltr"
                  inputMode="decimal"
                  maxLength={12}
                  value={otAfter}
                  placeholder={T.otPlaceholder}
                  onChange={(e) => setOtAfter(e.target.value)}
                />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block opacity-80">{T.multLabel}</span>
                <input
                  className="input min-h-11 w-full"
                  dir="ltr"
                  inputMode="decimal"
                  maxLength={12}
                  value={otMult}
                  onChange={(e) => setOtMult(e.target.value)}
                />
              </label>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {MULTIPLIER_CHOICES.map((m) => (
                <Chip key={m} label={m + "x"} active={otMult.trim() === m} onClick={() => setOtMult(m)} />
              ))}
            </div>
            <p className="mt-3 text-xs opacity-70">{T.savedNote}</p>
            {sheet.settingsError !== "" ? <Note tone="amber" text={T.errorText(sheet.settingsError)} /> : null}
          </div>

          <div className="card p-4">
            <h2 className="text-lg font-semibold">{T.resultsTitle}</h2>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              <Stat
                strong
                label={T.totalTime}
                value={formatClock(sheet.totalMinutes)}
                sub={formatWords(sheet.totalMinutes)}
              />
              <Stat label={T.decimalHours} value={decimalHours(sheet.totalMinutes)} sub={T.hoursShort} />
              <Stat label={T.daysWorked} value={String(sheet.daysWorked)} />
              <Stat
                label={T.average}
                value={formatClock(sheet.averageMinutes)}
                sub={decimalHours(sheet.averageMinutes) + " " + T.hoursShort}
              />
              {sheet.hasOvertime ? (
                <>
                  <Stat
                    label={T.regularTime}
                    value={formatClock(sheet.regularMinutes)}
                    sub={decimalHours(sheet.regularMinutes) + " " + T.hoursShort}
                  />
                  <Stat
                    label={T.overtimeTime}
                    value={formatClock(sheet.overtimeMinutes)}
                    sub={decimalHours(sheet.overtimeMinutes) + " " + T.hoursShort}
                  />
                </>
              ) : null}
              {sheet.hasRate && sheet.hasOvertime ? (
                <>
                  <Stat label={T.regularPay} value={formatMoney(sheet.regularPay, currency)} />
                  <Stat label={T.overtimePay} value={formatMoney(sheet.overtimePay, currency)} />
                </>
              ) : null}
              {sheet.hasRate ? (
                <Stat strong label={T.totalPay} value={formatMoney(sheet.totalPay, currency)} />
              ) : null}
            </div>
            {roundTo > 0 ? <p className="mt-3 text-xs opacity-70">{T.roundNote(roundTo)}</p> : null}
          </div>
        </>
      ) : null}

      {tab === "add" ? (
        <>
          <div className="card p-4">
            <h2 className="text-lg font-semibold">{T.addTitle}</h2>
            <p className="mt-1 text-sm opacity-80">{T.addHint}</p>
            <textarea
              className="input mt-3 min-h-40 w-full font-mono"
              dir="ltr"
              rows={8}
              maxLength={MAX_TEXT}
              spellCheck={false}
              value={addText}
              placeholder={T.addPlaceholder}
              aria-label={T.addTitle}
              onChange={(e) => setAddText(e.target.value)}
            />
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-sm opacity-80">{T.plainUnitLabel}</span>
              {unitChips}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Btn
                label={T.paste}
                icon={ICON_PASTE}
                kind="secondary"
                onClick={() => {
                  void pasteInto("add");
                }}
              />
              <Btn label={T.loadExample} icon={ICON_SPARK} kind="ghost" onClick={loadExample} />
              <Btn label={T.clear} icon={ICON_TRASH} kind="ghost" onClick={() => setAddText("")} />
            </div>
          </div>

          <div className="card p-4">
            <h2 className="text-lg font-semibold">{T.resultsTitle}</h2>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              <Stat
                strong
                label={T.addTotal}
                value={formatClock(addResult.totalMinutes)}
                sub={formatWords(addResult.totalMinutes)}
              />
              <Stat label={T.decimalHours} value={decimalHours(addResult.totalMinutes)} sub={T.hoursShort} />
              <Stat label={T.totalMinutes} value={niceNumber(addResult.totalMinutes)} />
              <Stat label={T.itemsRead} value={String(addResult.goodCount)} />
            </div>
            {badItems.length > 0 ? (
              <Note
                tone="amber"
                text={
                  T.ignoredTitle +
                  " " +
                  badItems
                    .slice(0, 10)
                    .map((x) => x.raw.slice(0, 40))
                    .join(", ")
                }
              />
            ) : null}
            {addResult.truncated ? <Note tone="amber" text={T.truncatedNote} /> : null}
            {goodItems.length > 0 ? (
              <>
                <h3 className="mt-4 text-sm font-semibold">{T.listTitle}</h3>
                <ul className="mt-2 space-y-1 text-sm" dir="ltr">
                  {goodItems.slice(0, 100).map((item, i) => (
                    <li key={String(i) + item.raw}>
                      {item.raw.slice(0, 40)} = {formatClock(item.minutes)}
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </div>
        </>
      ) : null}

      {tab === "convert" ? (
        <>
          <div className="card p-4">
            <h2 className="text-lg font-semibold">{T.convertTitle}</h2>
            <p className="mt-1 text-sm opacity-80">{T.convertHint}</p>
            <input
              className="input mt-3 min-h-11 w-full"
              dir="ltr"
              maxLength={60}
              value={convertText}
              placeholder={T.convertPlaceholder}
              aria-label={T.convertTitle}
              onChange={(e) => setConvertText(e.target.value)}
            />
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-sm opacity-80">{T.plainUnitLabel}</span>
              {unitChips}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Btn
                label={T.paste}
                icon={ICON_PASTE}
                kind="secondary"
                onClick={() => {
                  void pasteInto("convert");
                }}
              />
              <Btn label={T.loadExample} icon={ICON_SPARK} kind="ghost" onClick={loadExample} />
              <Btn label={T.clear} icon={ICON_TRASH} kind="ghost" onClick={() => setConvertText("")} />
            </div>
          </div>

          <div className="card p-4">
            <h2 className="text-lg font-semibold">{T.resultsTitle}</h2>
            {convertText.trim() === "" ? (
              <Note tone="amber" text={T.convertEmpty} />
            ) : Number.isNaN(convMinutes) ? (
              <Note tone="amber" text={T.errorText("convert")} />
            ) : (
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                <Stat
                  strong
                  label={T.hoursMinutes}
                  value={formatClock(convMinutes)}
                  sub={formatWords(convMinutes)}
                />
                <Stat label={T.decimalHours} value={decimalHours(convMinutes)} sub={T.hoursShort} />
                <Stat label={T.totalMinutes} value={niceNumber(convMinutes)} />
              </div>
            )}
            <h3 className="mt-4 text-sm font-semibold">{T.chartTitle}</h3>
            <ul className="mt-2 grid grid-cols-2 gap-1 text-sm sm:grid-cols-3" dir="ltr">
              {CHART_MINUTES.map((m) => (
                <li key={m}>{T.chartRow(m, decimalHours(m))}</li>
              ))}
            </ul>
          </div>
        </>
      ) : null}

      <div className="card p-4">
        <h2 className="text-lg font-semibold">{T.limitsTitle}</h2>
        <ul className="mt-2 list-disc space-y-1 ps-5 text-sm">
          {T.limits.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ul>
      </div>

      <div className="sticky bottom-0 z-10 rounded-xl border p-2" style={barStyle}>
        <div className="px-1 pb-2 text-sm font-medium" dir="ltr">
          {barText()}
        </div>
        <div className="flex flex-wrap gap-2">
          <Btn
            label={T.copyResult}
            icon={ICON_COPY}
            kind="primary"
            onClick={() => {
              void doCopy();
            }}
          />
          <Btn
            label={tab === "timesheet" ? T.downloadCsv : T.downloadTxt}
            icon={ICON_DOWNLOAD}
            kind="secondary"
            onClick={doDownload}
          />
          {canShare ? (
            <Btn
              label={T.share}
              icon={ICON_SHARE}
              kind="secondary"
              onClick={() => {
                void doShare();
              }}
            />
          ) : null}
          <Btn
            label={armed ? T.resetConfirm : T.resetAll}
            icon={ICON_REFRESH}
            kind="ghost"
            onClick={resetAll}
          />
        </div>
      </div>
    </div>
  );
}
