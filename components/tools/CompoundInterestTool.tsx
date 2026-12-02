"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import {
  CHART,
  COMPOUNDING,
  CURRENCIES,
  DEFAULT_FIELDS,
  EXAMPLE_FIELDS,
  MAX_MONEY,
  SETTINGS_KEY,
  TABLE_PREVIEW_ROWS,
  buildCsv,
  buildJson,
  buildReportText,
  buildTsv,
  chartPaths,
  compactNumber,
  compareCompounding,
  formatDuration,
  fromQuery,
  monthsToGoal,
  moneyFormatter,
  parseFields,
  parseNum,
  simulate,
  toQuery,
} from "../../lib/compound-interest-engine";
import type { Fields } from "../../lib/compound-interest-engine";

const ICON_COPY = "M8 8h12v12H8z M4 16V4h12";
const ICON_DOWNLOAD = "M12 3v12 M7 10l5 5 5-5 M4 21h16";
const ICON_SHARE = "M4 12v7h16v-7 M12 16V3 M7 8l5-5 5 5";
const ICON_RESET = "M3 12a9 9 0 1 0 3-6.7 M3 4v5h5";
const ICON_LINK = "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1 M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1";
const ICON_SPARK = "M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z";

const btn = "btn-secondary inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };

const RATE_PRESETS = ["3", "5", "7", "10"];
const YEAR_PRESETS = ["5", "10", "20", "30"];

function Svg(props: { d: string }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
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

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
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

function Field(props: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint?: string;
  placeholder?: string;
}) {
  return (
    <div>
      <label htmlFor={props.id} className="mb-1 block font-semibold">
        {props.label}
      </label>
      <input
        id={props.id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        className="input w-full"
        value={props.value}
        placeholder={props.placeholder ?? ""}
        onChange={(e: ChangeEvent<HTMLInputElement>) => props.onChange(e.target.value)}
      />
      {props.hint ? <p className="mt-1 text-xs opacity-70">{props.hint}</p> : null}
    </div>
  );
}

export default function CompoundInterestTool() {
  const [principal, setPrincipal] = useState(DEFAULT_FIELDS.principal);
  const [contribution, setContribution] = useState(DEFAULT_FIELDS.contribution);
  const [rate, setRate] = useState(DEFAULT_FIELDS.rate);
  const [years, setYears] = useState(DEFAULT_FIELDS.years);
  const [months, setMonths] = useState(DEFAULT_FIELDS.months);
  const [growth, setGrowth] = useState(DEFAULT_FIELDS.growth);
  const [inflation, setInflation] = useState(DEFAULT_FIELDS.inflation);
  const [compounding, setCompounding] = useState(DEFAULT_FIELDS.compounding);
  const [step, setStep] = useState(DEFAULT_FIELDS.step);
  const [atStart, setAtStart] = useState(DEFAULT_FIELDS.atStart);
  const [currency, setCurrency] = useState("USD");
  const [goal, setGoal] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeBad, setNoticeBad] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const timer = useRef(0);

  const fields: Fields = useMemo(
    () => ({ principal, contribution, rate, years, months, growth, inflation, compounding, step, atStart }),
    [principal, contribution, rate, years, months, growth, inflation, compounding, step, atStart],
  );

  const parsed = useMemo(() => parseFields(fields), [fields]);
  const result = useMemo(() => simulate(parsed.input), [parsed]);
  const fmt = useMemo(() => moneyFormatter(currency), [currency]);
  const ready = parsed.ok && result.finite;

  const compare = useMemo(() => compareCompounding(parsed.input), [parsed]);
  const chart = useMemo(
    () => chartPaths(result.rows, parsed.input.principal, parsed.input.totalMonths),
    [result, parsed],
  );

  const goalInfo = useMemo(() => {
    if (goal.trim().length === 0) {
      return { status: "none", months: 0, balance: 0, target: 0 };
    }
    const target = parseNum(goal);
    if (!(target > 0 && target <= MAX_MONEY)) {
      return { status: "invalid", months: 0, balance: 0, target: 0 };
    }
    if (!parsed.ok) {
      return { status: "wait", months: 0, balance: 0, target };
    }
    const g = monthsToGoal(parsed.input, target);
    return { status: g.reached ? "yes" : "no", months: g.months, balance: g.balance, target };
  }, [goal, parsed]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const data = JSON.parse(raw) as {
          currency?: string;
          compounding?: number;
          step?: number;
          atStart?: boolean;
        };
        const cur = data.currency;
        if (typeof cur === "string" && CURRENCIES.some((c) => c.code === cur)) {
          setCurrency(cur);
        }
        const comp = data.compounding;
        if (typeof comp === "number" && COMPOUNDING.some((c) => c.id === comp)) {
          setCompounding(comp);
        }
        if (data.step === 1) {
          setStep(1);
        }
        if (data.step === 12) {
          setStep(12);
        }
        if (typeof data.atStart === "boolean") {
          setAtStart(data.atStart);
        }
      }
    } catch {
      setCurrency("USD");
    }
    try {
      const q = fromQuery(window.location.search);
      if (q.found) {
        const f = q.fields;
        if (f.principal !== undefined) {
          setPrincipal(f.principal);
        }
        if (f.contribution !== undefined) {
          setContribution(f.contribution);
        }
        if (f.rate !== undefined) {
          setRate(f.rate);
        }
        if (f.years !== undefined) {
          setYears(f.years);
        }
        if (f.months !== undefined) {
          setMonths(f.months);
        }
        if (f.growth !== undefined) {
          setGrowth(f.growth);
          if (f.growth.trim().length > 0 && f.growth !== "0") {
            setShowAdvanced(true);
          }
        }
        if (f.inflation !== undefined) {
          setInflation(f.inflation);
          if (f.inflation.trim().length > 0 && f.inflation !== "0") {
            setShowAdvanced(true);
          }
        }
        if (f.compounding !== undefined) {
          setCompounding(f.compounding);
        }
        if (f.step !== undefined) {
          setStep(f.step);
        }
        if (f.atStart !== undefined) {
          setAtStart(f.atStart);
        }
        if (q.currency.length > 0) {
          setCurrency(q.currency);
        }
      }
    } catch {
      setPrincipal(DEFAULT_FIELDS.principal);
    }
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) {
      return undefined;
    }
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ currency, compounding, step, atStart }));
    } catch {
      return undefined;
    }
    return undefined;
  }, [loaded, currency, compounding, step, atStart]);

  useEffect(() => {
    setCanShare("share" in navigator);
    return undefined;
  }, []);

  useEffect(() => {
    return () => window.clearTimeout(timer.current);
  }, []);

  function flash(message: string, bad?: boolean) {
    setNotice(message);
    setNoticeBad(bad ?? false);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNotice(""), 3500);
  }

  function applyFields(f: Fields) {
    setPrincipal(f.principal);
    setContribution(f.contribution);
    setRate(f.rate);
    setYears(f.years);
    setMonths(f.months);
    setGrowth(f.growth);
    setInflation(f.inflation);
    setCompounding(f.compounding);
    setStep(f.step);
    setAtStart(f.atStart);
  }

  function loadExample() {
    applyFields(EXAMPLE_FIELDS);
    setShowAdvanced(true);
    setGoal("500000");
  }

  function resetAll() {
    applyFields(DEFAULT_FIELDS);
    setGoal("");
    setShowAdvanced(false);
    setShowAll(false);
    try {
      window.localStorage.removeItem(SETTINGS_KEY);
      window.history.replaceState(null, "", window.location.pathname);
    } catch {
      setNotice("");
    }
    flash("Everything was reset.");
  }

  function show(n: number) {
    return Number.isFinite(n) ? fmt(n) : "Too large";
  }

  function reportText() {
    return buildReportText(parsed.input, result, fmt);
  }

  function shareLink() {
    return window.location.origin + window.location.pathname + "?" + toQuery(fields, currency);
  }

  async function copySummary() {
    const ok = await copyText(reportText());
    flash(ok ? "Summary copied." : "Copy failed.", !ok);
  }

  async function copyTable() {
    const ok = await copyText(buildTsv(result.rows));
    flash(ok ? "Table copied. Paste it into Excel or Google Sheets." : "Copy failed.", !ok);
  }

  async function copyLink() {
    const ok = await copyText(shareLink());
    flash(ok ? "Link copied. It opens with these exact numbers." : "Copy failed.", !ok);
  }

  function downloadCsv() {
    saveBlob(
      "compound-interest-table.csv",
      new Blob(["\uFEFF" + buildCsv(result.rows)], { type: "text/csv;charset=utf-8" }),
    );
    flash("Downloaded compound-interest-table.csv");
  }

  function downloadTxt() {
    saveBlob("compound-interest-report.txt", new Blob([reportText()], { type: "text/plain;charset=utf-8" }));
    flash("Downloaded compound-interest-report.txt");
  }

  function downloadJson() {
    saveBlob(
      "compound-interest-report.json",
      new Blob([buildJson(parsed.input, result)], { type: "application/json" }),
    );
    flash("Downloaded compound-interest-report.json");
  }

  async function shareResult() {
    try {
      await navigator.share({ title: "Compound interest result", text: reportText(), url: shareLink() });
    } catch {
      flash("Sharing was cancelled.");
    }
  }

  const inp = parsed.input;
  const final = result.finalBalance;
  const principalPct = final > 0 ? Math.min((inp.principal / final) * 100, 100) : 0;
  const depositPct = final > 0 ? Math.min((result.depositsOnly / final) * 100, 100 - principalPct) : 0;
  const interestPct = Math.max(100 - principalPct - depositPct, 0);
  const rowsShown = showAll ? result.rows : result.rows.slice(0, TABLE_PREVIEW_ROWS);
  const showReal = inp.inflationPercent > 0;

  return (
    <div className="space-y-6">
      <div className="card space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <Field
            id="ci-principal"
            label="Starting amount"
            value={principal}
            onChange={setPrincipal}
            hint="What you have today. Can be 0."
          />
          <div>
            <Field
              id="ci-contribution"
              label="Regular deposit"
              value={contribution}
              onChange={setContribution}
              hint="Leave empty or 0 for no deposits."
            />
            <label htmlFor="ci-step" className="sr-only">
              Deposit frequency
            </label>
            <select
              id="ci-step"
              className="input mt-2 w-full"
              value={String(step)}
              onChange={(e: ChangeEvent<HTMLSelectElement>) => setStep(Number(e.target.value))}
            >
              <option value="1">Deposit every month</option>
              <option value="12">Deposit once a year</option>
            </select>
          </div>
          <div>
            <Field
              id="ci-rate"
              label="Annual interest rate (%)"
              value={rate}
              onChange={setRate}
              hint="Expected yearly return before tax and fees."
            />
            <div className="mt-2 flex flex-wrap gap-2">
              {RATE_PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  className="chip"
                  aria-pressed={rate === p}
                  style={rate === p ? activeStyle : borderStyle}
                  onClick={() => setRate(p)}
                >
                  {p}%
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="grid grid-cols-2 gap-3">
              <Field id="ci-years" label="Years" value={years} onChange={setYears} />
              <Field id="ci-months" label="Extra months" value={months} onChange={setMonths} />
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {YEAR_PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  className="chip"
                  aria-pressed={years === p && (months === "0" || months === "")}
                  style={years === p && (months === "0" || months === "") ? activeStyle : borderStyle}
                  onClick={() => {
                    setYears(p);
                    setMonths("0");
                  }}
                >
                  {p} years
                </button>
              ))}
            </div>
          </div>
          <div>
            <label htmlFor="ci-comp" className="mb-1 block font-semibold">
              Compounding
            </label>
            <select
              id="ci-comp"
              className="input w-full"
              value={String(compounding)}
              onChange={(e: ChangeEvent<HTMLSelectElement>) => setCompounding(Number(e.target.value))}
            >
              {COMPOUNDING.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="ci-timing" className="mb-1 block font-semibold">
              Deposit timing
            </label>
            <select
              id="ci-timing"
              className="input w-full"
              value={atStart ? "start" : "end"}
              onChange={(e: ChangeEvent<HTMLSelectElement>) => setAtStart(e.target.value === "start")}
            >
              <option value="end">End of each period</option>
              <option value="start">Start of each period</option>
            </select>
          </div>
          <div>
            <label htmlFor="ci-currency" className="mb-1 block font-semibold">
              Currency
            </label>
            <select
              id="ci-currency"
              className="input w-full"
              value={currency}
              onChange={(e: ChangeEvent<HTMLSelectElement>) => setCurrency(e.target.value)}
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <button type="button" className="btn-ghost text-sm" onClick={() => setShowAdvanced(!showAdvanced)}>
            {showAdvanced ? "Hide advanced options" : "Show advanced options (inflation, deposit growth)"}
          </button>
          {showAdvanced ? (
            <div className="mt-3 grid gap-4 md:grid-cols-2">
              <Field
                id="ci-inflation"
                label="Expected inflation (% per year)"
                value={inflation}
                onChange={setInflation}
                hint="Shows what the result is worth in today's money."
              />
              <Field
                id="ci-growth"
                label="Increase deposit each year by (%)"
                value={growth}
                onChange={setGrowth}
                hint="For example 3 if you raise your deposit with your salary."
              />
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" className={btn} style={borderStyle} onClick={loadExample}>
            <Svg d={ICON_SPARK} />
            Load example
          </button>
          <button type="button" className={btn} style={borderStyle} onClick={resetAll}>
            <Svg d={ICON_RESET} />
            Reset all
          </button>
        </div>
      </div>

      {!parsed.ok ? (
        <div className="card" role="alert">
          <p className="mb-1 font-semibold text-red-600">Please check your numbers</p>
          <ul className="list-disc space-y-1 pl-5 text-sm text-red-600">
            {parsed.errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {parsed.ok && !result.finite ? (
        <div className="card" role="alert">
          <p className="text-sm text-red-600">
            The result is too large to show. Lower the interest rate or the time period.
          </p>
        </div>
      ) : null}

      {ready ? (
        <>
          <div className="card space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border p-3" style={borderStyle}>
                <p className="text-xs opacity-70">Future value</p>
                <p className="text-xl font-bold">{show(final)}</p>
              </div>
              <div className="rounded-lg border p-3" style={borderStyle}>
                <p className="text-xs opacity-70">Total contributed</p>
                <p className="text-xl font-bold">{show(result.totalContributed)}</p>
              </div>
              <div className="rounded-lg border p-3" style={borderStyle}>
                <p className="text-xs opacity-70">Interest earned</p>
                <p className="text-xl font-bold">{show(result.totalInterest)}</p>
              </div>
              <div className="rounded-lg border p-3" style={borderStyle}>
                <p className="text-xs opacity-70">{showReal ? "In today's money" : "Effective annual rate"}</p>
                <p className="text-xl font-bold">
                  {showReal ? show(result.realValue) : result.effectiveRate.toFixed(3) + "%"}
                </p>
              </div>
            </div>

            <div>
              <div
                className="flex h-3.5 w-full overflow-hidden rounded-full"
                role="img"
                aria-label="Share of starting amount, deposits and interest in the final balance"
              >
                <div style={{ width: principalPct.toFixed(2) + "%", background: "rgba(59,130,246,0.85)" }} />
                <div style={{ width: depositPct.toFixed(2) + "%", background: "rgba(34,197,94,0.85)" }} />
                <div style={{ width: interestPct.toFixed(2) + "%", background: "rgba(245,158,11,0.9)" }} />
              </div>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                <span>
                  <span style={{ color: "rgb(59,130,246)" }}>&#9632;</span> Starting amount {principalPct.toFixed(1)}%
                </span>
                <span>
                  <span style={{ color: "rgb(34,197,94)" }}>&#9632;</span> Deposits {depositPct.toFixed(1)}%
                </span>
                <span>
                  <span style={{ color: "rgb(245,158,11)" }}>&#9632;</span> Interest {interestPct.toFixed(1)}%
                </span>
              </div>
            </div>

            <p className="text-sm opacity-80">
              Effective annual rate (APY): {result.effectiveRate.toFixed(3)}%.{" "}
              {result.doublingYears > 0
                ? "Your money doubles in about " +
                  result.doublingYears.toFixed(1) +
                  " years" +
                  (inp.ratePercent > 0 ? " (rule of 72: " + (72 / inp.ratePercent).toFixed(1) + " years)." : ".")
                : "With a 0% rate the money does not grow by itself."}
            </p>

            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn-primary inline-flex items-center gap-2" onClick={copySummary}>
                <Svg d={ICON_COPY} />
                Copy summary
              </button>
              <button type="button" className={btn} style={borderStyle} onClick={copyTable}>
                <Svg d={ICON_COPY} />
                Copy table
              </button>
              <button type="button" className={btn} style={borderStyle} onClick={downloadCsv}>
                <Svg d={ICON_DOWNLOAD} />
                CSV
              </button>
              <button type="button" className={btn} style={borderStyle} onClick={downloadTxt}>
                <Svg d={ICON_DOWNLOAD} />
                .txt
              </button>
              <button type="button" className={btn} style={borderStyle} onClick={downloadJson}>
                <Svg d={ICON_DOWNLOAD} />
                JSON
              </button>
              <button type="button" className={btn} style={borderStyle} onClick={copyLink}>
                <Svg d={ICON_LINK} />
                Copy link
              </button>
              {canShare ? (
                <button type="button" className={btn} style={borderStyle} onClick={shareResult}>
                  <Svg d={ICON_SHARE} />
                  Share
                </button>
              ) : null}
            </div>
            <p role="status" aria-live="polite" className={"min-h-5 text-sm " + (noticeBad ? "text-red-600" : "text-green-600")}>
              {notice}
            </p>
          </div>

          <div className="card space-y-2">
            <p className="font-semibold">Growth over time</p>
            <svg
              viewBox={"0 0 " + String(CHART.w) + " " + String(CHART.h)}
              className="w-full"
              role="img"
              aria-label="Line chart of your balance and your total contributions over time"
            >
              <line
                x1={CHART.left}
                y1={CHART.h - CHART.bottom}
                x2={CHART.w - CHART.right}
                y2={CHART.h - CHART.bottom}
                stroke="currentColor"
                strokeOpacity="0.3"
              />
              <line
                x1={CHART.left}
                y1={CHART.top}
                x2={CHART.left}
                y2={CHART.h - CHART.bottom}
                stroke="currentColor"
                strokeOpacity="0.3"
              />
              <polyline
                points={chart.deposits}
                fill="none"
                stroke="rgb(59,130,246)"
                strokeWidth="2"
                strokeDasharray="5 4"
              />
              <polyline points={chart.balance} fill="none" stroke="rgb(34,197,94)" strokeWidth="3" />
              <text x="4" y={CHART.top + 8} fontSize="11" fill="currentColor">
                {compactNumber(chart.max)}
              </text>
              <text x="4" y={CHART.h - CHART.bottom} fontSize="11" fill="currentColor">
                0
              </text>
              <text x={CHART.left} y={CHART.h - 8} fontSize="11" fill="currentColor">
                Start
              </text>
              <text x={CHART.w - CHART.right} y={CHART.h - 8} fontSize="11" fill="currentColor" textAnchor="end">
                {formatDuration(inp.totalMonths)}
              </text>
            </svg>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
              <span>
                <span style={{ color: "rgb(34,197,94)" }}>&#9632;</span> Balance
              </span>
              <span>
                <span style={{ color: "rgb(59,130,246)" }}>&#9632;</span> Total contributed
              </span>
            </div>
          </div>

          <div className="card space-y-3">
            <p className="font-semibold">How long to reach a goal?</p>
            <div className="grid gap-3 md:grid-cols-2 md:items-end">
              <Field
                id="ci-goal"
                label="Target amount"
                value={goal}
                onChange={setGoal}
                placeholder="For example 100000"
              />
              <div className="text-sm">
                {goalInfo.status === "invalid" ? (
                  <p className="text-red-600">Enter a goal between 1 and 1,000,000,000,000.</p>
                ) : null}
                {goalInfo.status === "yes" ? (
                  <p className="font-semibold text-green-600">
                    {goalInfo.months === 0
                      ? "Your starting amount already reaches this goal."
                      : "You reach " +
                        show(goalInfo.target) +
                        " in " +
                        formatDuration(goalInfo.months) +
                        " (balance then: " +
                        show(goalInfo.balance) +
                        ")."}
                  </p>
                ) : null}
                {goalInfo.status === "no" ? (
                  <p className="text-amber-600">
                    With these settings the goal is not reached within 100 years. Try a higher deposit or rate.
                  </p>
                ) : null}
                {goalInfo.status === "none" ? (
                  <p className="opacity-70">Type a target to see how many years and months it takes.</p>
                ) : null}
              </div>
            </div>
          </div>

          <div className="card space-y-3">
            <p className="font-semibold">Same inputs, different compounding</p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left">
                    <th className="py-1 pr-3">Compounding</th>
                    <th className="py-1 pr-3">Future value</th>
                    <th className="py-1">Interest</th>
                  </tr>
                </thead>
                <tbody>
                  {compare.map((c) => (
                    <tr key={c.id} style={c.id === compounding ? { fontWeight: 700 } : undefined}>
                      <td className="py-1 pr-3">{c.name}</td>
                      <td className="py-1 pr-3">{show(c.finalBalance)}</td>
                      <td className="py-1">{show(c.interest)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card space-y-3">
            <p className="font-semibold">Year by year</p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left">
                    <th className="py-1 pr-3">Year</th>
                    <th className="py-1 pr-3">Deposits</th>
                    <th className="py-1 pr-3">Interest</th>
                    <th className="py-1 pr-3">Balance</th>
                    {showReal ? <th className="py-1">Today's money</th> : null}
                  </tr>
                </thead>
                <tbody>
                  {rowsShown.map((r) => (
                    <tr key={r.label}>
                      <td className="py-1 pr-3">
                        {r.label}
                        {r.months < 12 ? " (" + String(r.months) + " mo)" : ""}
                      </td>
                      <td className="py-1 pr-3">{show(r.deposits)}</td>
                      <td className="py-1 pr-3">{show(r.interest)}</td>
                      <td className="py-1 pr-3">{show(r.endBalance)}</td>
                      {showReal ? <td className="py-1">{show(r.realBalance)}</td> : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {result.rows.length > TABLE_PREVIEW_ROWS ? (
              <button type="button" className="btn-ghost text-sm" onClick={() => setShowAll(!showAll)}>
                {showAll ? "Show fewer years" : "Show all " + String(result.rows.length) + " years"}
              </button>
            ) : null}
          </div>
        </>
      ) : null}

      <p className="text-sm opacity-70">
        Everything runs in your browser. Nothing is uploaded. This is an estimate for planning, not financial advice.
        Real returns change from year to year, and taxes and fees are not included.
      </p>
    </div>
  );
}
