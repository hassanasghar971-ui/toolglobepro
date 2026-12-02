"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  calcAge,
  dateDifference,
  formatNumber,
  todayString,
} from "../../lib/date-diff-engine";

function Stat(props: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-black/10 p-3 dark:border-white/10">
      <p className="text-xs opacity-70">{props.label}</p>
      <p className="mt-1 text-base font-semibold">{props.value}</p>
    </div>
  );
}

export default function AgeCalculatorTool() {
  const [mode, setMode] = useState("age");
  const [birth, setBirth] = useState("");
  const [asOf, setAsOf] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [includeEnd, setIncludeEnd] = useState(false);
  const [copied, setCopied] = useState("");
  const timerRef = useRef(0);

  useEffect(() => {
    const t = todayString();
    setAsOf((p) => (p === "" ? t : p));
    setTo((p) => (p === "" ? t : p));
    return undefined;
  }, []);

  useEffect(() => {
    return () => {
      window.clearTimeout(timerRef.current);
    };
  }, []);

  const age = useMemo(() => calcAge(birth, asOf), [birth, asOf]);
  const diff = useMemo(() => dateDifference(from, to, includeEnd), [from, to, includeEnd]);

  function flash(msg: string) {
    setCopied(msg);
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopied(""), 2500);
  }

  async function copyText(text: string) {
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      ok = false;
    }
    if (!ok) {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand("copy");
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }
    flash(ok ? "Copied" : "Copy failed. Select the text and copy it by hand.");
  }

  const showAge = birth !== "" && asOf !== "";
  const showDiff = from !== "" && to !== "";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className={mode === "age" ? "chip ring-2 ring-blue-500" : "chip"}
          onClick={() => setMode("age")}
        >
          Age calculator
        </button>
        <button
          type="button"
          className={mode === "diff" ? "chip ring-2 ring-blue-500" : "chip"}
          onClick={() => setMode("diff")}
        >
          Date difference
        </button>
      </div>

      {mode === "age" ? (
        <>
          <div className="card grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-semibold" htmlFor="age-b">
                Date of birth
              </label>
              <input
                id="age-b"
                type="date"
                className="input w-full"
                min="1000-01-01"
                max="9999-12-31"
                value={birth}
                onChange={(e) => setBirth(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold" htmlFor="age-t">
                Age at the date of
              </label>
              <div className="flex gap-2">
                <input
                  id="age-t"
                  type="date"
                  className="input w-full"
                  min="1000-01-01"
                  max="9999-12-31"
                  value={asOf}
                  onChange={(e) => setAsOf(e.target.value)}
                />
                <button type="button" className="btn-secondary" onClick={() => setAsOf(todayString())}>
                  Today
                </button>
              </div>
            </div>
          </div>

          {showAge && !age.ok ? (
            <div className="card text-sm text-red-600" role="alert">
              {age.error}
            </div>
          ) : null}

          {showAge && age.ok ? (
            <div className="card space-y-4">
              <div>
                <p className="text-xs opacity-70">Exact age</p>
                <p className="text-2xl font-bold">{age.diff.summary}</p>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <Stat label="Total months" value={formatNumber(age.diff.totalMonths)} />
                <Stat
                  label="Total weeks"
                  value={formatNumber(age.diff.weeks) + " (+" + age.diff.weekRemDays + " d)"}
                />
                <Stat label="Total days" value={formatNumber(age.diff.totalDays)} />
                <Stat label="Total hours" value={formatNumber(age.diff.hours)} />
                <Stat label="Total minutes" value={formatNumber(age.diff.minutes)} />
                <Stat label="Born on a" value={age.bornWeekday} />
              </div>
              <div className="rounded-lg bg-black/5 p-3 text-sm dark:bg-white/10">
                {age.birthdayToday ? (
                  <p className="font-semibold">Today is the birthday. Turning {age.turning}.</p>
                ) : (
                  <p>
                    Next birthday: <strong>{age.nextDate}</strong>, in{" "}
                    <strong>{formatNumber(age.daysUntil)}</strong> {age.daysUntil === 1 ? "day" : "days"} (turning{" "}
                    {age.turning}).
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() =>
                    copyText(
                      "Age: " +
                        age.diff.summary +
                        " (born " +
                        age.bornWeekday +
                        ", " +
                        birth +
                        "; measured at " +
                        asOf +
                        ")",
                    )
                  }
                >
                  Copy result
                </button>
                <span className="text-sm" role="status">
                  {copied}
                </span>
              </div>
            </div>
          ) : null}
        </>
      ) : (
        <>
          <div className="card space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-semibold" htmlFor="dd-f">
                  Start date
                </label>
                <input
                  id="dd-f"
                  type="date"
                  className="input w-full"
                  min="1000-01-01"
                  max="9999-12-31"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold" htmlFor="dd-t">
                  End date
                </label>
                <div className="flex gap-2">
                  <input
                    id="dd-t"
                    type="date"
                    className="input w-full"
                    min="1000-01-01"
                    max="9999-12-31"
                    value={to}
                    onChange={(e) => setTo(e.target.value)}
                  />
                  <button type="button" className="btn-secondary" onClick={() => setTo(todayString())}>
                    Today
                  </button>
                </div>
              </div>
            </div>
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="mt-1"
                checked={includeEnd}
                onChange={(e) => setIncludeEnd(e.target.checked)}
              />
              <span>Count the end date too (adds one day to the totals)</span>
            </label>
          </div>

          {showDiff && !diff.ok ? (
            <div className="card text-sm text-red-600" role="alert">
              {diff.error}
            </div>
          ) : null}

          {showDiff && diff.ok ? (
            <div className="card space-y-4">
              <div>
                <p className="text-xs opacity-70">Difference</p>
                <p className="text-2xl font-bold">{diff.summary}</p>
                {diff.swapped ? (
                  <p className="mt-1 text-xs text-amber-700">The start date was later, so the two dates were swapped.</p>
                ) : null}
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <Stat label="Total days" value={formatNumber(diff.totalDays)} />
                <Stat
                  label="Total weeks"
                  value={formatNumber(diff.weeks) + " (+" + diff.weekRemDays + " d)"}
                />
                <Stat label="Total months" value={formatNumber(diff.totalMonths)} />
                <Stat label="Weekdays (Mon to Fri)" value={formatNumber(diff.weekdays)} />
                <Stat label="Total hours" value={formatNumber(diff.hours)} />
                <Stat label="Total minutes" value={formatNumber(diff.minutes)} />
              </div>
              <p className="text-xs opacity-70">
                Weekdays do not account for public holidays. Hours and minutes are whole calendar days times 24 and
                1,440.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() =>
                    copyText(
                      "From " +
                        from +
                        " to " +
                        to +
                        ": " +
                        diff.summary +
                        " (" +
                        formatNumber(diff.totalDays) +
                        " days)",
                    )
                  }
                >
                  Copy result
                </button>
                <span className="text-sm" role="status">
                  {copied}
                </span>
              </div>
            </div>
          ) : null}
        </>
      )}

      <p className="text-xs opacity-70">
        Calculated in your browser. The dates you enter are not uploaded or stored.
      </p>
    </div>
  );
}
