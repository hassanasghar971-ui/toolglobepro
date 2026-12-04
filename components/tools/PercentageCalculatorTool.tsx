"use client";
import { useEffect, useRef, useState } from "react";
import {
  DIGIT_CHOICES,
  DIRECTIONS,
  EMPTY_RESULT,
  PERCENT_MODES,
  QUICK_PERCENTS,
  calculate,
  formatNumber,
  getMode,
  parseNumber,
} from "@/lib/percentage-calculator-engine";

const STORAGE_KEY = "tgp-percentage-settings";
const MAX_HISTORY = 8;
const btn =
  "btn-secondary inline-flex min-h-11 items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
const primary =
  "btn-primary inline-flex min-h-11 items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
const ghost =
  "btn-ghost inline-flex min-h-11 items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };

type HistoryItem = { id: number; text: string };

export function PercentageCalculatorTool() {
  const [modeId, setModeId] = useState("of");
  const [textA, setTextA] = useState("");
  const [textB, setTextB] = useState("");
  const [direction, setDirection] = useState("increase");
  const [digits, setDigits] = useState(2);
  const [copyNote, setCopyNote] = useState("");
  const [history, setHistory] = useState([] as HistoryItem[]);
  const [canShare, setCanShare] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const timer = useRef(0);
  const idRef = useRef(0);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const data = JSON.parse(raw) as {
          mode?: string;
          direction?: string;
          digits?: number;
        };
        if (data.mode && PERCENT_MODES.some((m) => m.id === data.mode)) {
          setModeId(data.mode);
        }
        if (data.direction && DIRECTIONS.some((d) => d.id === data.direction)) {
          setDirection(data.direction);
        }
        if (
          typeof data.digits === "number" &&
          DIGIT_CHOICES.some((d) => d === data.digits)
        ) {
          setDigits(data.digits);
        }
      }
    } catch {
      setCanShare(false);
    }
    setCanShare(typeof navigator.share === "function");
    setLoaded(true);
    return () => {
      window.clearTimeout(timer.current);
    };
  }, []);

  useEffect(() => {
    if (!loaded) {
      return undefined;
    }
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ mode: modeId, direction: direction, digits: digits }),
      );
    } catch {
      return undefined;
    }
    return undefined;
  }, [loaded, modeId, direction, digits]);

  const mode = getMode(modeId);
  const numA = parseNumber(textA);
  const numB = parseNumber(textB);
  const ready = !Number.isNaN(numA) && !Number.isNaN(numB);
  const result = ready
    ? calculate(modeId, numA, numB, direction, digits)
    : EMPTY_RESULT;
  const badA = textA.trim() !== "" && Number.isNaN(numA);
  const badB = textB.trim() !== "" && Number.isNaN(numB);
  const showQuick = modeId === "of" && !Number.isNaN(numB);

  function flash(message: string) {
    setCopyNote(message);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopyNote(""), 2500);
  }

  async function copyText(text: string, okMessage: string) {
    try {
      await navigator.clipboard.writeText(text);
      flash(okMessage);
    } catch {
      flash("Copy failed. Select the text and copy it manually.");
    }
  }

  async function pasteInto(setter: (value: string) => void) {
    try {
      const text = await navigator.clipboard.readText();
      setter(text.trim());
    } catch {
      flash("Paste is blocked by your browser. Long-press the field and choose Paste.");
    }
  }

  function explanation() {
    if (!result.ok) {
      return "";
    }
    const lines = [String(result.headline), "Formula: " + String(result.formula)];
    result.steps.forEach((s, i) => {
      lines.push(String(i + 1) + ". " + s);
    });
    if (result.note !== "") {
      lines.push(result.note);
    }
    return lines.join("\n");
  }

  async function shareResult() {
    if (!result.ok) {
      return;
    }
    try {
      await navigator.share({
        title: "Percentage calculation",
        text: explanation(),
      });
    } catch {
      flash("Sharing was cancelled.");
    }
  }

  function saveToHistory() {
    if (!result.ok) {
      return;
    }
    idRef.current += 1;
    const item = { id: idRef.current, text: String(result.headline) };
    setHistory((prev) => [item, ...prev].slice(0, MAX_HISTORY));
    flash("Saved to history");
  }

  function removeHistory(id: number) {
    setHistory((prev) => prev.filter((h) => h.id !== id));
  }

  function loadExample() {
    setTextA(mode.placeholderA);
    setTextB(mode.placeholderB);
  }

  function clearAll() {
    setTextA("");
    setTextB("");
    setCopyNote("");
  }

  function swapValues() {
    setTextA(textB);
    setTextB(textA);
  }

  return (
    <div className="space-y-6">
      <section className="card p-5 sm:p-6" aria-label="Percentage calculator">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Calculation type">
          {PERCENT_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              className={(m.id === modeId ? "btn-primary" : "btn-secondary") + " min-h-11"}
              aria-pressed={m.id === modeId}
              onClick={() => setModeId(m.id)}
            >
              {m.label}
            </button>
          ))}
        </div>
        <p className="mt-5 text-lg font-semibold">{mode.prompt}</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label htmlFor="pc-a" className="block text-sm font-medium">
                {mode.labelA}
              </label>
              <button
                type="button"
                className="btn-ghost min-h-11 px-3 text-sm"
                onClick={() => pasteInto(setTextA)}
              >
                Paste
              </button>
            </div>
            <input
              id="pc-a"
              className="input min-h-11 w-full"
              inputMode="decimal"
              autoComplete="off"
              placeholder={mode.placeholderA}
              value={textA}
              onChange={(e) => setTextA(e.target.value)}
              aria-invalid={badA}
            />
            {badA ? (
              <p className="mt-1 text-sm text-red-600">Enter a valid number.</p>
            ) : null}
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label htmlFor="pc-b" className="block text-sm font-medium">
                {mode.labelB}
              </label>
              <button
                type="button"
                className="btn-ghost min-h-11 px-3 text-sm"
                onClick={() => pasteInto(setTextB)}
              >
                Paste
              </button>
            </div>
            <input
              id="pc-b"
              className="input min-h-11 w-full"
              inputMode="decimal"
              autoComplete="off"
              placeholder={mode.placeholderB}
              value={textB}
              onChange={(e) => setTextB(e.target.value)}
              aria-invalid={badB}
            />
            {badB ? (
              <p className="mt-1 text-sm text-red-600">Enter a valid number.</p>
            ) : null}
          </div>
        </div>
        {modeId === "adjust" ? (
          <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Direction">
            {DIRECTIONS.map((d) => (
              <button
                key={d.id}
                type="button"
                className={(d.id === direction ? "btn-primary" : "btn-secondary") + " min-h-11"}
                aria-pressed={d.id === direction}
                onClick={() => setDirection(d.id)}
              >
                {d.label}
              </button>
            ))}
          </div>
        ) : null}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <label htmlFor="pc-digits" className="text-sm font-medium">
            Decimal places
          </label>
          <select
            id="pc-digits"
            className="input min-h-11 w-24"
            value={digits}
            onChange={(e) => setDigits(Number(e.target.value))}
          >
            {DIGIT_CHOICES.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <button type="button" className={btn} onClick={loadExample}>
            Try an example
          </button>
          <button type="button" className={btn} onClick={swapValues}>
            Swap X and Y
          </button>
          <button type="button" className={ghost} onClick={clearAll}>
            Clear
          </button>
        </div>
        {!result.ok && copyNote !== "" ? (
          <p role="status" aria-live="polite" className="mt-3 text-sm opacity-80">
            {copyNote}
          </p>
        ) : null}
      </section>

      <section className="card p-5 sm:p-6" aria-live="polite">
        {result.ok ? (
          <div>
            <p className="text-sm font-medium opacity-70">Result</p>
            <p className="mt-1 break-words text-4xl font-bold tracking-tight">
              {result.display}
            </p>
            <p className="mt-2">{result.headline}</p>
            <p className="mt-3 text-sm opacity-70">Formula: {result.formula}</p>
            <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm">
              {result.steps.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ol>
            {result.note !== "" ? (
              <p className="mt-3 text-sm opacity-80">{result.note}</p>
            ) : null}
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                className={primary}
                onClick={() => copyText(result.display, "Result copied")}
              >
                Copy result
              </button>
              <button
                type="button"
                className={btn}
                onClick={() => copyText(explanation(), "Explanation copied")}
              >
                Copy explanation
              </button>
              {canShare ? (
                <button type="button" className={btn} onClick={shareResult}>
                  Share
                </button>
              ) : null}
              <button type="button" className={btn} onClick={saveToHistory}>
                Save to history
              </button>
            </div>
            {copyNote !== "" ? (
              <p role="status" className="mt-3 text-sm opacity-80">
                {copyNote}
              </p>
            ) : null}
          </div>
        ) : result.message !== "" ? (
          <p role="alert" className="text-sm text-red-600">
            {result.message}
          </p>
        ) : (
          <p className="text-sm opacity-70">
            Enter both numbers to see the answer, or press Try an example.
          </p>
        )}
      </section>

      {showQuick ? (
        <section className="card p-5 sm:p-6">
          <h3 className="text-base font-semibold">
            Common percentages of {formatNumber(numB, 8)}
          </h3>
          <p className="mt-1 text-sm opacity-70">Tap a tile to copy its value.</p>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
            {QUICK_PERCENTS.map((p) => {
              const value = formatNumber((numB * p) / 100, digits);
              return (
                <button
                  key={p}
                  type="button"
                  className="min-h-11 rounded-lg border p-2 text-left text-sm"
                  style={borderStyle}
                  aria-label={"Copy " + p + " percent: " + value}
                  onClick={() => copyText(value, "Copied " + value)}
                >
                  <span className="block opacity-70">{p}%</span>
                  <span className="block font-semibold">{value}</span>
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      {history.length > 0 ? (
        <section className="card p-5 sm:p-6" aria-label="Saved results">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-semibold">Saved results</h3>
            <button type="button" className={ghost} onClick={() => setHistory([])}>
              Clear history
            </button>
          </div>
          <p className="mt-1 text-sm opacity-70">
            Kept only on this page. Reloading clears the list.
          </p>
          <ul className="mt-3 space-y-2">
            {history.map((h) => (
              <li
                key={h.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-2 text-sm"
                style={borderStyle}
              >
                <span className="min-w-0 flex-1 break-words">{h.text}</span>
                <span className="flex gap-2">
                  <button
                    type="button"
                    className={btn}
                    onClick={() => copyText(h.text, "Copied")}
                  >
                    Copy
                  </button>
                  <button
                    type="button"
                    className={ghost}
                    onClick={() => removeHistory(h.id)}
                  >
                    Remove
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
export default PercentageCalculatorTool;
