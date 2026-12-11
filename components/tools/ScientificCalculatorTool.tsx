"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CHAIN_KEYS,
  DEFAULT_SETTINGS,
  DIGIT_CHOICES,
  EMPTY_OUTCOME,
  EXAMPLES,
  HISTORY_KEY,
  MAX_EXPR_LENGTH,
  MAX_HISTORY,
  SETTINGS_KEY,
  buildCsv,
  cleanHistory,
  cleanSettings,
  evaluate,
  formatNumber,
  historyToText,
} from "../../lib/scientific-calculator-engine";
import type { HistoryItem } from "../../lib/scientific-calculator-engine";

interface Key {
  label: string;
  text: string;
  action: string;
  aria?: string;
}

function fn(label: string, text: string): Key {
  return { label, text, action: "ins" };
}

const PAD: Key[] = [
  { label: "AC", text: "", action: "clear", aria: "Clear the calculation" },
  { label: "⌫", text: "", action: "back", aria: "Backspace" },
  fn("(", "("),
  fn(")", ")"),
  { label: "÷", text: "÷", action: "ins", aria: "Divide" },
  fn("7", "7"),
  fn("8", "8"),
  fn("9", "9"),
  { label: "×", text: "×", action: "ins", aria: "Multiply" },
  { label: "^", text: "^", action: "ins", aria: "Power" },
  fn("4", "4"),
  fn("5", "5"),
  fn("6", "6"),
  { label: "−", text: "-", action: "ins", aria: "Minus" },
  { label: "!", text: "!", action: "ins", aria: "Factorial" },
  fn("1", "1"),
  fn("2", "2"),
  fn("3", "3"),
  { label: "+", text: "+", action: "ins", aria: "Plus" },
  { label: "%", text: "%", action: "ins", aria: "Percent" },
  fn("0", "0"),
  { label: ".", text: ".", action: "ins", aria: "Decimal point" },
  { label: ",", text: ",", action: "ins", aria: "Comma between numbers" },
  { label: "Ans", text: "ans", action: "ins", aria: "Previous answer" },
  { label: "=", text: "", action: "eq", aria: "Equals" },
];

const FN_BASIC: Key[] = [
  fn("sin", "sin("),
  fn("cos", "cos("),
  fn("tan", "tan("),
  fn("π", "π"),
  fn("asin", "asin("),
  fn("acos", "acos("),
  fn("atan", "atan("),
  fn("e", "e"),
  fn("ln", "ln("),
  fn("log", "log("),
  { label: "√", text: "√(", action: "ins", aria: "Square root" },
  { label: "x²", text: "^2", action: "ins", aria: "Square" },
];

const FN_MORE: Key[] = [
  fn("sinh", "sinh("),
  fn("cosh", "cosh("),
  fn("tanh", "tanh("),
  { label: "1/x", text: "1/(", action: "ins", aria: "One divided by" },
  fn("abs", "abs("),
  fn("floor", "floor("),
  fn("ceil", "ceil("),
  fn("round", "round("),
  fn("cbrt", "cbrt("),
  fn("exp", "exp("),
  fn("min", "min("),
  fn("max", "max("),
  fn("nPr", "npr("),
  fn("nCr", "ncr("),
  fn("gcd", "gcd("),
  fn("lcm", "lcm("),
  fn("mod", "mod("),
  fn("logb", "logb("),
  fn("pow", "pow("),
  fn("to deg", "todeg("),
  fn("to rad", "torad("),
];

const BTN =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const amberStyle = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };

const ICON_COPY = "M9 9h11v11H9z M5 15V4h11";
const ICON_DOWNLOAD = "M12 3v12 M7 10l5 5 5-5 M5 21h14";
const ICON_PASTE = "M9 4h6v3H9z M7 5H5v16h14V5h-2";
const ICON_SHARE = "M12 3v12 M7 8l5-5 5 5 M5 15v6h14v-6";
const ICON_TRASH = "M4 7h16 M9 7V4h6v3 M6 7l1 14h10l1-14";
const ICON_SPARK = "M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z";
const ICON_REFRESH = "M20 12a8 8 0 1 1-3-6.2 M20 4v5h-5";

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

function Btn(props: {
  label: string;
  icon: string;
  kind: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  const kindClass =
    props.kind === "primary" ? "btn-primary" : props.kind === "ghost" ? "btn-ghost" : "btn-secondary";
  return (
    <button
      type="button"
      className={BTN + " " + kindClass}
      disabled={props.disabled === true}
      onClick={props.onClick}
    >
      {props.icon === "" ? null : <Svg d={props.icon} />}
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

async function copyText(text: string) {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the older method */
  }
  const area = document.createElement("textarea");
  area.value = text;
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  document.body.removeChild(area);
  return ok;
}

function saveBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export default function ScientificCalculatorTool() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [expr, setExpr] = useState("");
  const [ans, setAns] = useState(0);
  const [error, setError] = useState("");
  const [justSolved, setJustSolved] = useState(false);
  const [solvedText, setSolvedText] = useState("");
  const [history, setHistory] = useState([] as HistoryItem[]);
  const [memory, setMemory] = useState(0);
  const [hasMemory, setHasMemory] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [armed, setArmed] = useState("");
  const [canShare, setCanShare] = useState(false);
  const [notice, setNotice] = useState({ text: "", bad: false });
  const [exampleIndex, setExampleIndex] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const inputRef = useRef(null as unknown as HTMLInputElement);
  const noticeTimer = useRef(0);

  useEffect(() => {
    try {
      const rawSettings = window.localStorage.getItem(SETTINGS_KEY);
      if (rawSettings) {
        setSettings(cleanSettings(JSON.parse(rawSettings)));
      }
      const rawHistory = window.localStorage.getItem(HISTORY_KEY);
      if (rawHistory) {
        setHistory(cleanHistory(JSON.parse(rawHistory)));
      }
    } catch {
      setSettings(DEFAULT_SETTINGS);
    }
    setCanShare(typeof navigator.share === "function");
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    } catch {
      return undefined;
    }
    return undefined;
  }, [settings, history, loaded]);

  useEffect(() => {
    return () => {
      window.clearTimeout(noticeTimer.current);
    };
  }, []);

  useEffect(() => {
    if (armed === "") return undefined;
    const id = window.setTimeout(() => setArmed(""), 5000);
    return () => window.clearTimeout(id);
  }, [armed]);

  const flash = (text: string, bad?: boolean) => {
    setNotice({ text, bad: bad === true });
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice({ text: "", bad: false }), 4200);
  };

  const live = useMemo(
    () => (expr.trim() === "" ? EMPTY_OUTCOME : evaluate(expr, settings.angle, ans)),
    [expr, settings.angle, ans],
  );
  const liveText = live.ok ? formatNumber(live.value, settings.digits) : "";
  const currentText = justSolved ? solvedText : liveText;
  const currentValue = justSolved ? ans : live.value;
  const shown = currentText === "" ? (expr.trim() === "" ? "0" : "…") : currentText;

  const placeCursor = (pos: number) => {
    window.setTimeout(() => {
      const el = inputRef.current;
      if (el) {
        el.focus({ preventScroll: true });
        el.setSelectionRange(pos, pos);
      }
    }, 0);
  };

  const selection = () => {
    const el = inputRef.current;
    const len = expr.length;
    if (!el) {
      return { start: len, end: len };
    }
    const s = el.selectionStart ?? len;
    const e = el.selectionEnd ?? len;
    return { start: Math.min(s, len), end: Math.min(e, len) };
  };

  const insert = (text: string) => {
    let base = expr;
    let sel = selection();
    if (justSolved) {
      base = CHAIN_KEYS.includes(text) ? "ans" : "";
      sel = { start: base.length, end: base.length };
    }
    const next = base.slice(0, sel.start) + text + base.slice(sel.end);
    if (next.length > MAX_EXPR_LENGTH) {
      flash("That is the longest calculation I can take (" + MAX_EXPR_LENGTH + " characters).", true);
      return;
    }
    setExpr(next);
    setJustSolved(false);
    setError("");
    placeCursor(sel.start + text.length);
  };

  const backspace = () => {
    const sel = selection();
    let start = sel.start;
    if (start === sel.end) {
      if (start === 0) return;
      start -= 1;
    }
    setExpr(expr.slice(0, start) + expr.slice(sel.end));
    setJustSolved(false);
    setError("");
    placeCursor(start);
  };

  const clearAll = () => {
    setExpr("");
    setError("");
    setJustSolved(false);
    placeCursor(0);
  };

  const calculate = () => {
    const text = expr.trim();
    if (text === "") {
      flash("Type a calculation first.", true);
      return;
    }
    const r = evaluate(text, settings.angle, ans);
    if (!r.ok) {
      setError(r.error);
      return;
    }
    const result = formatNumber(r.value, settings.digits);
    setError("");
    setAns(r.value);
    setSolvedText(result);
    setJustSolved(true);
    setHistory([{ expr: text, result }].concat(history).slice(0, MAX_HISTORY));
  };

  const press = (k: Key) => {
    if (k.action === "clear") {
      clearAll();
    } else if (k.action === "back") {
      backspace();
    } else if (k.action === "eq") {
      calculate();
    } else {
      insert(k.text);
    }
  };

  const copyResult = async () => {
    if (currentText === "") {
      flash("There is no result to copy yet.", true);
      return;
    }
    const ok = await copyText(currentText);
    flash(ok ? "Copied " + currentText : "Copy was blocked by the browser.", !ok);
  };

  const copyLine = async () => {
    if (currentText === "") {
      flash("There is no result to copy yet.", true);
      return;
    }
    const ok = await copyText(expr.trim() + " = " + currentText);
    flash(ok ? "Copied the calculation and its answer." : "Copy was blocked by the browser.", !ok);
  };

  const shareResult = async () => {
    if (currentText === "") {
      flash("There is no result to share yet.", true);
      return;
    }
    try {
      await navigator.share({ title: "Calculation", text: expr.trim() + " = " + currentText });
    } catch {
      return;
    }
  };

  const pasteText = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text.trim() === "") {
        flash("The clipboard is empty.", true);
        return;
      }
      setExpr(text.trim().slice(0, MAX_EXPR_LENGTH));
      setJustSolved(false);
      setError("");
      flash("Pasted. Press = to solve it.");
    } catch {
      flash("Your browser blocked paste. Press and hold in the box, then choose Paste.", true);
    }
  };

  const loadExample = () => {
    const text = EXAMPLES[exampleIndex % EXAMPLES.length] ?? "1+1";
    setExpr(text);
    setExampleIndex(exampleIndex + 1);
    setJustSolved(false);
    setError("");
    flash("Example loaded. Press = to solve it.");
  };

  const downloadTxt = () => {
    if (history.length === 0) {
      flash("The history is empty. Solve something first.", true);
      return;
    }
    saveBlob("calculator-history.txt", new Blob([historyToText(history)], { type: "text/plain;charset=utf-8" }));
    flash("Downloaded calculator-history.txt");
  };

  const downloadCsv = () => {
    if (history.length === 0) {
      flash("The history is empty. Solve something first.", true);
      return;
    }
    saveBlob(
      "calculator-history.csv",
      new Blob(["\uFEFF" + buildCsv(history)], { type: "text/csv;charset=utf-8" }),
    );
    flash("Downloaded calculator-history.csv");
  };

  const memoryAdd = (sign: number) => {
    if (currentText === "") {
      flash("Work out a result first, then use M+ or M-.", true);
      return;
    }
    setMemory(memory + sign * currentValue);
    setHasMemory(true);
    flash(sign > 0 ? "Added to memory." : "Subtracted from memory.");
  };

  const memoryRecall = () => {
    if (!hasMemory) {
      flash("Memory is empty. Solve something and tap M+.", true);
      return;
    }
    const text = formatNumber(memory, 15);
    insert(memory < 0 ? "(" + text + ")" : text);
  };

  const memoryClear = () => {
    setMemory(0);
    setHasMemory(false);
    flash("Memory cleared.");
  };

  const clearHistory = () => {
    if (history.length === 0) {
      flash("The history is already empty.");
      return;
    }
    if (armed !== "history") {
      setArmed("history");
      flash("Tap Clear history again to confirm.");
      return;
    }
    setHistory([]);
    setArmed("");
    flash("History cleared.");
  };

  const resetAll = () => {
    if (armed !== "reset") {
      setArmed("reset");
      flash("Tap Reset everything again to confirm.");
      return;
    }
    setSettings(DEFAULT_SETTINGS);
    setHistory([]);
    setMemory(0);
    setHasMemory(false);
    setExpr("");
    setError("");
    setJustSolved(false);
    setShowMore(false);
    setArmed("");
    flash("Everything was reset.");
  };

  const editItem = (item: HistoryItem) => {
    setExpr(item.expr);
    setJustSolved(false);
    setError("");
    placeCursor(item.expr.length);
  };

  const keyClass = (k: Key) => {
    const base = "min-h-12 w-full border text-lg font-medium ";
    if (k.action === "eq") return "btn-primary min-h-12 w-full text-lg font-medium";
    if (k.action === "ins" && "0123456789.".includes(k.text)) return base + "btn-secondary";
    return base + "btn-ghost";
  };

  return (
    <div className="space-y-4">
      <section className="card space-y-3 p-4" aria-label="Calculator display">
        <div className="flex flex-wrap gap-2">
          <Btn label="Paste" icon={ICON_PASTE} kind="secondary" onClick={pasteText} />
          <Btn label="Load example" icon={ICON_SPARK} kind="secondary" onClick={loadExample} />
          <Btn label="Copy result" icon={ICON_COPY} kind="secondary" onClick={copyResult} />
        </div>
        <label htmlFor="calc-input" className="block text-sm font-medium">
          Your calculation
        </label>
        <input
          id="calc-input"
          ref={inputRef}
          type="text"
          className="input w-full font-mono text-lg"
          value={expr}
          onChange={(e) => {
            setExpr(e.target.value.slice(0, MAX_EXPR_LENGTH));
            setJustSolved(false);
            setError("");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              calculate();
            }
          }}
          inputMode={settings.keyboard ? "text" : "none"}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="Try (2+3)*4^2/8"
        />
        <div
          className="break-all text-3xl font-semibold"
          aria-live="polite"
          aria-label="Result"
        >
          {shown}
        </div>
        {error === "" ? null : (
          <div role="alert" className="rounded-lg border p-3 text-sm" style={amberStyle}>
            {error}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <Chip
            label="Degrees"
            active={settings.angle === "deg"}
            onClick={() => setSettings({ ...settings, angle: "deg" })}
          />
          <Chip
            label="Radians"
            active={settings.angle === "rad"}
            onClick={() => setSettings({ ...settings, angle: "rad" })}
          />
          <span className="text-sm opacity-80">
            {hasMemory ? "Memory: " + formatNumber(memory, settings.digits) : "Memory is empty"}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <Btn label="M+" icon="" kind="ghost" onClick={() => memoryAdd(1)} />
          <Btn label="M−" icon="" kind="ghost" onClick={() => memoryAdd(-1)} />
          <Btn label="MR" icon="" kind="ghost" onClick={memoryRecall} />
          <Btn label="MC" icon="" kind="ghost" onClick={memoryClear} />
        </div>
      </section>

      <section className="card space-y-3 p-4" aria-label="Keypad">
        <div className="grid grid-cols-5 gap-2">
          {PAD.map((k) => (
            <button
              key={k.label}
              type="button"
              className={keyClass(k)}
              style={k.action === "eq" ? undefined : borderStyle}
              aria-label={k.aria ?? k.label}
              onClick={() => press(k)}
            >
              {k.label}
            </button>
          ))}
        </div>
      </section>

      <section className="card space-y-3 p-4" aria-label="Functions">
        <h2 className="text-base font-semibold">Functions and constants</h2>
        <div className="grid grid-cols-4 gap-2">
          {FN_BASIC.map((k) => (
            <button
              key={k.label}
              type="button"
              className="chip min-h-11 justify-center"
              style={borderStyle}
              aria-label={k.aria ?? k.label}
              onClick={() => insert(k.text)}
            >
              {k.label}
            </button>
          ))}
        </div>
        <Chip
          label={showMore ? "Hide more functions" : "More functions"}
          active={showMore}
          onClick={() => setShowMore(!showMore)}
        />
        {showMore ? (
          <div className="grid grid-cols-4 gap-2">
            {FN_MORE.map((k) => (
              <button
                key={k.label}
                type="button"
                className="chip min-h-11 justify-center"
                style={borderStyle}
                aria-label={k.aria ?? k.label}
                onClick={() => insert(k.text)}
              >
                {k.label}
              </button>
            ))}
          </div>
        ) : null}
      </section>

      <section className="card space-y-3 p-4" aria-label="History">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold">History ({history.length})</h2>
          <Btn
            label={armed === "history" ? "Tap again to confirm" : "Clear history"}
            icon={ICON_TRASH}
            kind="ghost"
            onClick={clearHistory}
          />
        </div>
        {history.length === 0 ? (
          <p className="text-sm opacity-80">
            Solved calculations appear here. They stay in this browser only.
          </p>
        ) : (
          <ul className="max-h-96 space-y-2 overflow-auto">
            {history.map((item, index) => (
              <li key={index + item.expr} className="rounded-lg border p-3" style={borderStyle}>
                <div className="break-all font-mono text-sm opacity-80">{item.expr}</div>
                <div className="break-all text-lg font-semibold">= {item.result}</div>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn-ghost min-h-11 px-3 text-sm"
                    onClick={() => editItem(item)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn-ghost min-h-11 px-3 text-sm"
                    onClick={() => insert(item.result)}
                  >
                    Use result
                  </button>
                  <button
                    type="button"
                    className="btn-ghost min-h-11 px-3 text-sm"
                    onClick={async () => {
                      const ok = await copyText(item.result);
                      flash(ok ? "Copied " + item.result : "Copy was blocked by the browser.", !ok);
                    }}
                  >
                    Copy
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card space-y-3 p-4" aria-label="Settings">
        <h2 className="text-base font-semibold">Settings</h2>
        <div>
          <p className="mb-2 text-sm font-medium">Digits shown in answers</p>
          <div className="flex flex-wrap gap-2">
            {DIGIT_CHOICES.map((d) => (
              <Chip
                key={d}
                label={String(d)}
                active={settings.digits === d}
                onClick={() => setSettings({ ...settings, digits: d })}
              />
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-sm font-medium">Typing on a phone</p>
          <Chip
            label={settings.keyboard ? "Phone keyboard: On" : "Phone keyboard: Off (use the keypad)"}
            active={settings.keyboard}
            onClick={() => setSettings({ ...settings, keyboard: !settings.keyboard })}
          />
        </div>
        <Btn
          label={armed === "reset" ? "Tap again to confirm" : "Reset everything"}
          icon={ICON_REFRESH}
          kind="ghost"
          onClick={resetAll}
        />
      </section>

      <section className="card space-y-2 p-4" aria-label="Limits">
        <h2 className="text-base font-semibold">What this tool can do, and its limits</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>Up to {MAX_EXPR_LENGTH} characters per calculation and {MAX_HISTORY} saved history items.</li>
          <li>Answers are computed in standard double precision, so about 15 digits are reliable.</li>
          <li>% divides by 100 (50% is 0.5). Use mod(a,b) for a remainder.</li>
          <li>Factorials go up to 170. nPr and nCr accept whole numbers up to 100,000.</li>
          <li>Real numbers only: no complex numbers, variables, graphs, matrices or unit conversion.</li>
          <li>Nothing is uploaded. History and settings stay in this browser only.</li>
        </ul>
      </section>

      <div
        className="sticky bottom-0 z-10 rounded-xl border p-2"
        style={{ ...borderStyle, background: "rgba(128,128,128,0.2)", backdropFilter: "blur(10px)" }}
      >
        {notice.text === "" ? null : (
          <p
            role="status"
            className="mb-2 text-sm"
            style={notice.bad ? { color: "#ef4444" } : undefined}
          >
            {notice.text}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Btn label="Copy result" icon={ICON_COPY} kind="primary" onClick={copyResult} />
          <Btn label="Copy as text" icon={ICON_COPY} kind="secondary" onClick={copyLine} />
          <Btn label="Download .txt" icon={ICON_DOWNLOAD} kind="secondary" onClick={downloadTxt} />
          <Btn label="Download .csv" icon={ICON_DOWNLOAD} kind="secondary" onClick={downloadCsv} />
          {canShare ? <Btn label="Share" icon={ICON_SHARE} kind="secondary" onClick={shareResult} /> : null}
        </div>
      </div>
    </div>
  );
}
