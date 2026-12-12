"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  addDaysIso,
  computeAdd,
  computeBetween,
  computeInfo,
  computeWorkAdd,
  computeWorkCount,
  dayOfYearOf,
  defaultSettings,
  fromDayNumber,
  isoWeekOf,
  loadSettings,
  nextOccurrence,
  parseHolidays,
  remainingUntil,
  saveSettings,
  todayIso,
  todayNumber,
  weekdayOf,
  weekendDays,
} from "../../lib/date-calc-engine";
import type { DateSettings } from "../../lib/date-calc-engine";
import { DATE_TEXT as T } from "../../lib/date-calc-text";

const BTN =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const amberStyle = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };

interface Row {
  label: string;
  value: string;
}

interface View {
  message: string;
  bad: boolean;
  headline: string;
  sub: string;
  rows: Row[];
}

const EMPTY_VIEW: View = { message: "", bad: false, headline: "", sub: "", rows: [] };

function messageView(message: string, bad: boolean): View {
  return { message, bad, headline: "", sub: "", rows: [] };
}

function longDate(n: number): string {
  const p = fromDayNumber(n);
  return T.longDate(T.weekdayNames[weekdayOf(n)] ?? "", p.d, T.monthNames[p.m - 1] ?? "", p.y);
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the older way */
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const done = document.execCommand("copy");
    document.body.removeChild(area);
    return done;
  } catch {
    return false;
  }
}

function saveText(name: string, text: string) {
  const blob = new Blob(["\uFEFF", text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function Chip(props: { label: string; on: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      className="chip min-h-11 shrink-0 whitespace-nowrap"
      aria-pressed={props.on}
      style={props.on ? activeStyle : undefined}
      onClick={props.onClick}
    >
      {props.label}
    </button>
  );
}

function Btn(props: { label: string; kind?: string; disabled?: boolean; onClick: () => void }) {
  const cls =
    props.kind === "primary" ? "btn-primary" : props.kind === "ghost" ? "btn-ghost" : "btn-secondary";
  return (
    <button type="button" className={`${BTN} ${cls}`} disabled={props.disabled} onClick={props.onClick}>
      {props.label}
    </button>
  );
}

function DateField(props: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  onToday: () => void;
}) {
  return (
    <div>
      <span className="mb-1 block text-sm font-medium">{props.label}</span>
      <div className="flex gap-2">
        <input
          type="date"
          className="input min-h-11 min-w-0 flex-1"
          dir="ltr"
          min="0001-01-01"
          max="9999-12-31"
          aria-label={props.label}
          value={props.value}
          onChange={(e) => props.onChange(e.target.value)}
        />
        <Btn label={T.today} onClick={props.onToday} />
      </div>
    </div>
  );
}

function NumField(props: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <span className="mb-1 block text-sm font-medium">{props.label}</span>
      <input
        className="input min-h-11 w-full"
        inputMode="numeric"
        dir="ltr"
        aria-label={props.label}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value.replace(/[^0-9]/g, "").slice(0, 7))}
      />
    </div>
  );
}

function Stat(props: { label: string; value: string }) {
  return (
    <div className="rounded-xl border p-3" style={borderStyle}>
      <div className="text-xs opacity-70">{props.label}</div>
      <div className="break-words text-base font-semibold">{props.value}</div>
    </div>
  );
}

export default function DateCalculatorTool() {
  const [settings, setSettings] = useState(defaultSettings());
  const [loaded, setLoaded] = useState(false);
  const [startIso, setStartIso] = useState("");
  const [endIso, setEndIso] = useState("");
  const [addIso, setAddIso] = useState("");
  const [yrs, setYrs] = useState("0");
  const [mos, setMos] = useState("0");
  const [wks, setWks] = useState("0");
  const [dys, setDys] = useState("30");
  const [subtract, setSubtract] = useState(false);
  const [wMode, setWMode] = useState("count");
  const [wStart, setWStart] = useState("");
  const [wEnd, setWEnd] = useState("");
  const [wCount, setWCount] = useState("10");
  const [wBack, setWBack] = useState(false);
  const [infoIso, setInfoIso] = useState("");
  const [now, setNow] = useState(0);
  const [canShare, setCanShare] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeBad, setNoticeBad] = useState(false);
  const [armed, setArmed] = useState(false);
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);

  function patch(p: Partial<DateSettings>) {
    setSettings((s) => ({ ...s, ...p }));
  }

  function flash(message: string, bad?: boolean) {
    setNotice(message);
    setNoticeBad(bad === true);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 4200);
  }

  function freshDates() {
    const today = todayIso();
    const later = addDaysIso(today, 30);
    setStartIso(today);
    setEndIso(later);
    setAddIso(today);
    setWStart(today);
    setWEnd(later);
    setInfoIso(today);
  }

  useEffect(() => {
    const saved = loadSettings();
    const firstLabel = T.presets[0]?.label ?? "";
    const label = saved.cdLabel === "" ? firstLabel : saved.cdLabel;
    setSettings(saved.cdDate === "" ? { ...saved, cdDate: nextOccurrence(1, 1), cdLabel: label } : saved);
    freshDates();
    setCanShare(typeof navigator.share === "function");
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (loaded) saveSettings(settings);
    return undefined;
  }, [loaded, settings]);

  useEffect(() => {
    return () => {
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
    };
  }, []);

  useEffect(() => {
    if (settings.tab !== "countdown") return undefined;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [settings.tab]);

  const weekend = useMemo(() => weekendDays(settings.weekend), [settings.weekend]);
  const hol = useMemo(() => parseHolidays(settings.holidays), [settings.holidays]);
  const weekendLabel = T.weekendOptions.find((o) => o.id === settings.weekend)?.label ?? "";

  const betweenView = useMemo((): View => {
    if (settings.tab !== "between") return EMPTY_VIEW;
    const r = computeBetween(startIso, endIso, settings.includeEnd, weekend, hol.days);
    if (r.ok === false) return messageView(r.problem === "start" ? T.needStart : T.needEnd, false);
    const notes = [r.reversed ? T.reversedNote : "", settings.includeEnd ? T.includeNoteOn : T.includeNoteOff];
    return {
      message: "",
      bad: false,
      headline: T.days(r.days),
      sub: notes.filter((s) => s !== "").join(" "),
      rows: [
        { label: T.rowFrom, value: longDate(r.lo) },
        { label: T.rowTo, value: longDate(r.hi) },
        { label: T.rowWeeksDays, value: T.weeksAndDays(r.weeks, r.restDays) },
        { label: T.rowYmd, value: T.ymdText(r.years, r.months, r.monthDays) },
        { label: T.rowHours, value: T.num(r.hours) },
        { label: T.rowMinutes, value: T.num(r.minutes) },
        { label: T.rowSeconds, value: T.num(r.seconds) },
        { label: T.rowWorking, value: T.num(r.working) },
        { label: T.rowOff, value: T.num(r.weekendDays + r.holidayDays) },
      ],
    };
  }, [settings.tab, settings.includeEnd, startIso, endIso, weekend, hol]);

  const addView = useMemo((): View => {
    if (settings.tab !== "add") return EMPTY_VIEW;
    const r = computeAdd(addIso, yrs, mos, wks, dys, subtract);
    if (r.ok === false) {
      if (r.problem === "date") return messageView(T.needDate, false);
      if (r.problem === "amount") return messageView(T.badAmount, true);
      return messageView(T.outOfRange, true);
    }
    const iso = isoWeekOf(r.n);
    return {
      message: "",
      bad: false,
      headline: longDate(r.n),
      sub: "",
      rows: [
        { label: T.rowStart, value: longDate(r.n - r.shift) },
        { label: T.rowShift, value: T.shiftText(r.shift) },
        { label: T.rowDayOfYear, value: String(dayOfYearOf(r.n)) },
        { label: T.rowWeek, value: T.weekText(iso.week, iso.year) },
      ],
    };
  }, [settings.tab, addIso, yrs, mos, wks, dys, subtract]);

  const workView = useMemo((): View => {
    if (settings.tab !== "working") return EMPTY_VIEW;
    if (wMode === "count") {
      const r = computeWorkCount(wStart, wEnd, weekend, hol.days);
      if (r.ok === false) return messageView(r.problem === "start" ? T.needStart : T.needEnd, false);
      const notes = [r.reversed ? T.reversedNote : "", T.workCountNote];
      return {
        message: "",
        bad: false,
        headline: T.workingDays(r.working),
        sub: notes.filter((s) => s !== "").join(" "),
        rows: [
          { label: T.rowFrom, value: longDate(r.lo) },
          { label: T.rowTo, value: longDate(r.hi) },
          { label: T.rowTotalDays, value: T.days(r.total) },
          { label: T.rowWeekendDays, value: T.num(r.weekendDays) },
          { label: T.rowHolidayDays, value: T.num(r.holidayDays) },
          { label: T.rowRule, value: weekendLabel },
        ],
      };
    }
    const r = computeWorkAdd(wStart, wCount, wBack, weekend, hol.days);
    if (r.ok === false) {
      if (r.problem === "date") return messageView(T.needDate, false);
      if (r.problem === "amount") return messageView(T.badAmount, true);
      return messageView(T.outOfRange, true);
    }
    return {
      message: "",
      bad: false,
      headline: longDate(r.n),
      sub: T.addWorkSub(r.count, wBack),
      rows: [
        { label: T.rowStart, value: longDate(r.n - r.shift) },
        { label: T.rowMoved, value: T.workingDays(r.count) },
        { label: T.rowCalendar, value: T.days(Math.abs(r.shift)) },
        { label: T.rowRule, value: weekendLabel },
      ],
    };
  }, [settings.tab, wMode, wStart, wEnd, wCount, wBack, weekend, hol, weekendLabel]);

  const infoView = useMemo((): View => {
    if (settings.tab !== "info") return EMPTY_VIEW;
    const i = computeInfo(infoIso);
    if (i.ok === false) return messageView(T.needDate, false);
    return {
      message: "",
      bad: false,
      headline: longDate(i.n),
      sub: "",
      rows: [
        { label: T.rowDayOfYear, value: T.dayOfYearText(i.dayOfYear, i.daysInYear) },
        { label: T.rowWeek, value: T.weekText(i.week, i.weekYear) },
        { label: T.rowQuarter, value: T.quarterText(i.quarter) },
        { label: T.rowMonthLength, value: T.days(i.monthDays) },
        { label: T.rowLeap, value: i.leap ? T.yes : T.no },
        { label: T.rowDaysLeft, value: T.days(i.daysLeft) },
        { label: T.rowToday, value: T.relative(i.n - todayNumber()) },
      ],
    };
  }, [settings.tab, infoIso]);

  const countdownView = useMemo((): View => {
    if (settings.tab !== "countdown") return EMPTY_VIEW;
    if (now === 0) return messageView(T.loading, false);
    const r = remainingUntil(settings.cdDate, settings.cdTime, now);
    if (r.ok === false) return messageView(r.problem === "time" ? T.badTime : T.needTarget, false);
    const timeShown = settings.cdTime === "" ? "00:00" : settings.cdTime.slice(0, 5);
    return {
      message: "",
      bad: false,
      headline: T.countHeadline(r.days, r.past),
      sub: T.countSub(settings.cdLabel.trim(), r.past),
      rows: [
        { label: T.rowDays, value: T.num(r.days) },
        { label: T.rowHours, value: String(r.hours) },
        { label: T.rowMinutes, value: String(r.minutes) },
        { label: T.rowSeconds, value: String(r.seconds) },
        { label: T.rowTotalHours, value: T.num(r.totalHours) },
        { label: T.rowTarget, value: `${longDate(r.targetN)}, ${timeShown}` },
      ],
    };
  }, [settings.tab, settings.cdDate, settings.cdTime, settings.cdLabel, now]);

  const view =
    settings.tab === "between"
      ? betweenView
      : settings.tab === "add"
        ? addView
        : settings.tab === "working"
          ? workView
          : settings.tab === "info"
            ? infoView
            : countdownView;

  const reportText = useMemo(() => {
    if (view.message !== "") return "";
    if (view.headline === "") return "";
    const lines = [view.headline];
    if (view.sub !== "") lines.push(view.sub);
    for (const row of view.rows) {
      lines.push(`${row.label}: ${row.value}`);
    }
    return `${T.reportTitle}\n${lines.join("\n")}`;
  }, [view]);

  async function onCopy() {
    if (reportText === "") {
      flash(T.nothingToCopy, true);
      return;
    }
    const done = await copyText(reportText);
    flash(done ? T.copied : T.copyFailed, done === false);
  }

  function onDownload() {
    if (reportText === "") {
      flash(T.nothingToCopy, true);
      return;
    }
    saveText(T.fileName(settings.tab), reportText);
    flash(T.downloaded, false);
  }

  async function onShare() {
    if (reportText === "") {
      flash(T.nothingToCopy, true);
      return;
    }
    try {
      await navigator.share({ title: T.shareTitle, text: reportText });
    } catch {
      return;
    }
  }

  function onSwap() {
    const keep = startIso;
    setStartIso(endIso);
    setEndIso(keep);
  }

  function onExample() {
    const today = todayIso();
    setStartIso(today);
    setEndIso(addDaysIso(today, 30));
    setWStart(today);
    setWEnd(addDaysIso(today, 30));
  }

  function applyPreset(p: { years: number; months: number; weeks: number; days: number }) {
    setYrs(String(p.years));
    setMos(String(p.months));
    setWks(String(p.weeks));
    setDys(String(p.days));
  }

  function shiftInfo(k: number) {
    setInfoIso((current) => addDaysIso(current === "" ? todayIso() : current, k));
  }

  async function onPasteHolidays() {
    try {
      const text = await navigator.clipboard.readText();
      if (text.trim() === "") {
        flash(T.pasteEmpty, true);
        return;
      }
      const old = settings.holidays.trim();
      const joined = old === "" ? text : `${old}\n${text}`;
      patch({ holidays: joined.slice(0, 20000) });
      flash(T.pasted, false);
    } catch {
      flash(T.pasteFailed, true);
    }
  }

  function onReset() {
    if (armed === false) {
      setArmed(true);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => setArmed(false), 5000);
      flash(T.resetAsk, false);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    const firstLabel = T.presets[0]?.label ?? "";
    setSettings({ ...defaultSettings(), cdDate: nextOccurrence(1, 1), cdLabel: firstLabel });
    freshDates();
    setYrs("0");
    setMos("0");
    setWks("0");
    setDys("30");
    setSubtract(false);
    setWMode("count");
    setWCount("10");
    setWBack(false);
    flash(T.resetDone, false);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label={T.tabsLabel}>
        {T.tabs.map((tab) => (
          <Chip key={tab.id} label={tab.label} on={settings.tab === tab.id} onClick={() => patch({ tab: tab.id })} />
        ))}
      </div>

      {settings.tab === "between" ? (
        <div className="card space-y-4 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <DateField label={T.startDate} value={startIso} onChange={setStartIso} onToday={() => setStartIso(todayIso())} />
            <DateField label={T.endDate} value={endIso} onChange={setEndIso} onToday={() => setEndIso(todayIso())} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Btn label={T.swap} onClick={onSwap} />
            <Btn label={T.example} kind="ghost" onClick={onExample} />
            <Chip label={T.includeEnd} on={settings.includeEnd} onClick={() => patch({ includeEnd: !settings.includeEnd })} />
          </div>
          <p className="text-xs opacity-70">{T.betweenNote}</p>
        </div>
      ) : null}

      {settings.tab === "add" ? (
        <div className="card space-y-4 p-4">
          <DateField label={T.fromDate} value={addIso} onChange={setAddIso} onToday={() => setAddIso(todayIso())} />
          <div className="flex flex-wrap gap-2">
            <Chip label={T.add} on={subtract === false} onClick={() => setSubtract(false)} />
            <Chip label={T.subtract} on={subtract} onClick={() => setSubtract(true)} />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <NumField label={T.fieldYears} value={yrs} onChange={setYrs} />
            <NumField label={T.fieldMonths} value={mos} onChange={setMos} />
            <NumField label={T.fieldWeeks} value={wks} onChange={setWks} />
            <NumField label={T.fieldDays} value={dys} onChange={setDys} />
          </div>
          <div className="flex flex-wrap gap-2">
            {T.addPresets.map((p) => (
              <Chip key={p.label} label={p.label} on={false} onClick={() => applyPreset(p)} />
            ))}
          </div>
        </div>
      ) : null}

      {settings.tab === "working" ? (
        <div className="card space-y-4 p-4">
          <div className="flex flex-wrap gap-2">
            <Chip label={T.modeCount} on={wMode === "count"} onClick={() => setWMode("count")} />
            <Chip label={T.modeAdd} on={wMode === "add"} onClick={() => setWMode("add")} />
          </div>
          <div>
            <div className="mb-1 text-sm font-medium">{T.weekendTitle}</div>
            <div className="flex flex-wrap gap-2">
              {T.weekendOptions.map((o) => (
                <Chip key={o.id} label={o.label} on={settings.weekend === o.id} onClick={() => patch({ weekend: o.id })} />
              ))}
            </div>
          </div>
          {wMode === "count" ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <DateField label={T.startDate} value={wStart} onChange={setWStart} onToday={() => setWStart(todayIso())} />
              <DateField label={T.endDate} value={wEnd} onChange={setWEnd} onToday={() => setWEnd(todayIso())} />
            </div>
          ) : (
            <div className="space-y-3">
              <DateField label={T.fromDate} value={wStart} onChange={setWStart} onToday={() => setWStart(todayIso())} />
              <NumField label={T.workAmount} value={wCount} onChange={setWCount} />
              <div className="flex flex-wrap gap-2">
                <Chip label={T.moveForward} on={wBack === false} onClick={() => setWBack(false)} />
                <Chip label={T.moveBack} on={wBack} onClick={() => setWBack(true)} />
              </div>
            </div>
          )}
          <div>
            <label className="mb-1 block text-sm font-medium" htmlFor="dc-holidays">
              {T.holidaysTitle}
            </label>
            <textarea
              id="dc-holidays"
              className="input w-full font-mono text-sm"
              dir="ltr"
              rows={4}
              spellCheck={false}
              placeholder={T.holidaysPlaceholder}
              value={settings.holidays}
              onChange={(e) => patch({ holidays: e.target.value.slice(0, 20000) })}
            />
            <p className="mt-1 text-xs opacity-70">{T.holidaysCount(hol.days.length)}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Btn label={T.paste} onClick={() => { void onPasteHolidays(); }} />
              <Btn
                label={T.clear}
                kind="ghost"
                disabled={settings.holidays === ""}
                onClick={() => {
                  patch({ holidays: "" });
                  flash(T.cleared, false);
                }}
              />
            </div>
            {hol.bad.length > 0 ? (
              <div role="alert" className="mt-2 rounded-lg border p-3 text-sm" style={amberStyle}>
                {T.badHolidays(hol.bad.length, hol.bad.slice(0, 5).join(", "))}
              </div>
            ) : null}
            {hol.over ? (
              <div role="alert" className="mt-2 rounded-lg border p-3 text-sm" style={amberStyle}>
                {T.tooManyHolidays}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {settings.tab === "info" ? (
        <div className="card space-y-4 p-4">
          <DateField label={T.fromDate} value={infoIso} onChange={setInfoIso} onToday={() => setInfoIso(todayIso())} />
          <div className="flex flex-wrap gap-2">
            <Btn label={T.prevDay} onClick={() => shiftInfo(-1)} />
            <Btn label={T.nextDay} onClick={() => shiftInfo(1)} />
          </div>
        </div>
      ) : null}

      {settings.tab === "countdown" ? (
        <div className="card space-y-4 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <DateField
              label={T.targetDate}
              value={settings.cdDate}
              onChange={(v) => patch({ cdDate: v })}
              onToday={() => patch({ cdDate: todayIso() })}
            />
            <div>
              <span className="mb-1 block text-sm font-medium">{T.targetTime}</span>
              <input
                type="time"
                className="input min-h-11 w-full"
                dir="ltr"
                aria-label={T.targetTime}
                value={settings.cdTime}
                onChange={(e) => patch({ cdTime: e.target.value })}
              />
            </div>
          </div>
          <div>
            <span className="mb-1 block text-sm font-medium">{T.targetName}</span>
            <input
              className="input min-h-11 w-full"
              dir="auto"
              maxLength={60}
              aria-label={T.targetName}
              placeholder={T.namePlaceholder}
              value={settings.cdLabel}
              onChange={(e) => patch({ cdLabel: e.target.value })}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {T.presets.map((p) => (
              <Chip
                key={p.label}
                label={p.label}
                on={settings.cdLabel === p.label}
                onClick={() => patch({ cdDate: nextOccurrence(p.month, p.day), cdTime: "00:00", cdLabel: p.label })}
              />
            ))}
          </div>
        </div>
      ) : null}

      <div className="card space-y-3 p-4" aria-live={settings.tab === "countdown" ? "off" : "polite"}>
        {view.message !== "" ? (
          <p className="rounded-lg border p-3 text-sm" style={view.bad ? amberStyle : borderStyle}>
            {view.message}
          </p>
        ) : (
          <>
            <div className="text-3xl font-bold">{view.headline}</div>
            {view.sub !== "" ? <p className="text-sm opacity-80">{view.sub}</p> : null}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {view.rows.map((row) => (
                <Stat key={row.label} label={row.label} value={row.value} />
              ))}
            </div>
          </>
        )}
      </div>

      {notice !== "" ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-lg border p-3 text-sm"
          style={noticeBad ? amberStyle : borderStyle}
        >
          {notice}
        </div>
      ) : null}

      <div className="card p-4">
        <h2 className="text-base font-semibold">{T.limitsTitle}</h2>
        <ul className="mt-2 list-disc space-y-1 ps-5 text-sm">
          {T.limits.map((line) => (
            <li key={line} className="text-start">
              {line}
            </li>
          ))}
        </ul>
      </div>

      <div
        className="sticky bottom-0 z-10 rounded-xl border p-2"
        style={{ ...borderStyle, background: "rgba(128,128,128,0.2)", backdropFilter: "blur(10px)" }}
      >
        {view.headline !== "" ? <div className="mb-2 truncate px-1 text-sm font-semibold">{view.headline}</div> : null}
        <div className="flex flex-wrap gap-2">
          <Btn label={T.copy} kind="primary" onClick={() => { void onCopy(); }} />
          <Btn label={T.download} onClick={onDownload} />
          {canShare ? <Btn label={T.share} onClick={() => { void onShare(); }} /> : null}
          <Btn label={armed ? T.resetSure : T.reset} kind="ghost" onClick={onReset} />
        </div>
      </div>
    </div>
  );
}
