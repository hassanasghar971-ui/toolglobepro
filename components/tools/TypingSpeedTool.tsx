"use client";

import { useEffect, useRef, useState } from "react";
import {
  DEFAULT_CONFIG,
  DURATIONS,
  HISTORY_LIMIT,
  HISTORY_SHOWN,
  MAX_CUSTOM_CHARS,
  MAX_FILE_BYTES,
  MIN_CUSTOM_CHARS,
  MODES,
  SOURCES,
  WORD_COUNTS,
  buildPractice,
  cleanCustom,
  computeResult,
  configKey,
  countCorrect,
  emptyResult,
  fmt1,
  historyCsv,
  historyText,
  initialWordCount,
  makeText,
  normalizeText,
  parseHistory,
  ratingFor,
  resultText,
  sanitizeConfig,
  testLabel,
} from "../../lib/typing-test-engine";
import type { HistoryEntry, RunResult, TestConfig } from "../../lib/typing-test-engine";

const SETTINGS_KEY = "tgp-typing-test-settings";
const HISTORY_KEY = "tgp-typing-test-history";

const ICON_COPY = "M9 9h10v10H9zM5 15H4V5h10v1";
const ICON_DOWNLOAD = "M12 4v12m0 0l-4-4m4 4l4-4M4 20h16";
const ICON_SHARE = "M12 3v12m0-12l-4 4m4-4l4 4M5 13v7h14v-7";
const ICON_RESET = "M4 12a8 8 0 1 1 3 6.2M4 20v-5h5";
const ICON_PASTE = "M9 4h6v3H9zM7 6H5v14h14V6h-2";
const ICON_TRASH = "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3";
const ICON_FILE = "M7 3h8l4 4v14H7zM15 3v4h4";
const ICON_LIST = "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01";
const ICON_NEW = "M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z";
const ICON_TARGET = "M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 12m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0";

const btn =
  "btn-secondary inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
const primary =
  "btn-primary inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };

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

async function copyText(text: string): Promise<boolean> {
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
  window.setTimeout(() => URL.revokeObjectURL(url), 20000);
}

function stamp(): string {
  return new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
}

function Stat(props: { label: string; value: string }) {
  return (
    <div className="card" style={{ padding: 12 }}>
      <p className="text-xs opacity-70">{props.label}</p>
      <p className="text-lg font-semibold">{props.value}</p>
    </div>
  );
}

function Spark(props: { series: number[] }) {
  const s = props.series;
  if (s.length < 2) return null;
  const max = Math.max(10, ...s);
  const pts = s
    .map((v, i) => {
      const x = (i / (s.length - 1)) * 300;
      const y = 76 - (v / max) * 68;
      return Math.round(x * 10) / 10 + "," + Math.round(y * 10) / 10;
    })
    .join(" ");
  return (
    <div>
      <svg
        viewBox="0 0 300 80"
        width="100%"
        height="80"
        role="img"
        aria-label="Words per minute for each second of the test"
      >
        <polyline
          points={pts}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
      <p className="text-xs opacity-70">
        Speed for each second (highest point: {Math.round(max)} WPM).
      </p>
    </div>
  );
}

export default function TypingSpeedTool() {
  const [cfg, setCfg] = useState<TestConfig>(DEFAULT_CONFIG);
  const [customDraft, setCustomDraft] = useState("");
  const [customText, setCustomText] = useState("");
  const [target, setTarget] = useState("");
  const [typed, setTyped] = useState("");
  const [phase, setPhase] = useState("idle");
  const [elapsed, setElapsed] = useState(0);
  const [keyC, setKeyC] = useState(0);
  const [keyW, setKeyW] = useState(0);
  const [result, setResult] = useState<RunResult>(emptyResult());
  const [doneAt, setDoneAt] = useState("");
  const [bestMsg, setBestMsg] = useState("");
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [runKey, setRunKey] = useState(0);
  const [notice, setNotice] = useState("");
  const [noticeBad, setNoticeBad] = useState(false);
  const [canShare, setCanShare] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const curRef = useRef<HTMLSpanElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const startRef = useRef(0);
  const typedRef = useRef("");
  const targetRef = useRef("");
  const correctRef = useRef(0);
  const wrongRef = useRef(0);
  const phaseRef = useRef("idle");
  const samplesRef = useRef<number[]>([]);
  const cfgRef = useRef<TestConfig>(DEFAULT_CONFIG);
  const historyRef = useRef<HistoryEntry[]>([]);
  const noticeTimer = useRef(0);
  const finishRef = useRef<(sec: number) => void>(() => undefined);

  cfgRef.current = cfg;
  historyRef.current = history;

  function flash(message: string, bad?: boolean) {
    setNotice(message);
    setNoticeBad(bad === true);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 3500);
  }

  function setOpt(patch: Partial<TestConfig>) {
    setCfg((p) => ({ ...p, ...patch }));
  }

  function focusInput() {
    const el = inputRef.current;
    if (el) el.focus();
  }

  function resetTyping() {
    typedRef.current = "";
    correctRef.current = 0;
    wrongRef.current = 0;
    startRef.current = 0;
    samplesRef.current = [];
    phaseRef.current = "idle";
    setTyped("");
    setKeyC(0);
    setKeyW(0);
    setPhase("idle");
    setElapsed(0);
    setResult(emptyResult());
    setBestMsg("");
    setDoneAt("");
  }

  function finishRun(sec: number) {
    if (phaseRef.current === "done") return;
    phaseRef.current = "done";
    const conf = cfgRef.current;
    const res = computeResult(
      targetRef.current,
      typedRef.current,
      correctRef.current,
      wrongRef.current,
      sec,
      samplesRef.current
    );
    const key = configKey(conf);
    let prevBest = 0;
    for (const h of historyRef.current) {
      if (h.key === key && h.wpm > prevBest) prevBest = h.wpm;
    }
    let msg = "";
    if (key === "custom") {
      msg = "Scores for your own text are saved but not compared.";
    } else if (prevBest === 0) {
      msg = "First score saved for this test.";
    } else if (res.wpm > prevBest) {
      msg = "New personal best! Your old best was " + fmt1(prevBest) + " WPM.";
    } else {
      msg = "Your best for this test: " + fmt1(prevBest) + " WPM.";
    }
    const at = new Date().toISOString();
    const entry: HistoryEntry = {
      at,
      key,
      label: testLabel(conf),
      wpm: res.wpm,
      raw: res.raw,
      acc: res.accuracy,
      sec: Math.round(res.seconds * 10) / 10,
    };
    setHistory((prev) => [entry].concat(prev).slice(0, HISTORY_LIMIT));
    setResult(res);
    setBestMsg(msg);
    setDoneAt(at);
    setElapsed(sec);
    setPhase("done");
  }

  finishRef.current = finishRun;

  useEffect(() => {
    setCanShare(typeof navigator.share === "function");
    return undefined;
  }, []);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<TestConfig>;
        setCfg(sanitizeConfig({ ...DEFAULT_CONFIG, ...parsed }));
      }
    } catch {
      setCfg(DEFAULT_CONFIG);
    }
    try {
      const rawH = window.localStorage.getItem(HISTORY_KEY);
      if (rawH) setHistory(parseHistory(rawH));
    } catch {
      setHistory([]);
    }
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(cfg));
    } catch {
      return undefined;
    }
    return undefined;
  }, [cfg, loaded]);

  useEffect(() => {
    if (!loaded) return undefined;
    try {
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    } catch {
      return undefined;
    }
    return undefined;
  }, [history, loaded]);

  useEffect(() => {
    if (!loaded) return undefined;
    const text = cfg.source === "custom" ? customText : makeText(cfg, initialWordCount(cfg));
    targetRef.current = text;
    setTarget(text);
    resetTyping();
    return undefined;
  }, [loaded, cfg, customText, runKey]);

  useEffect(() => {
    if (phase !== "running") return undefined;
    const id = window.setInterval(() => {
      const sec = (Date.now() - startRef.current) / 1000;
      setElapsed(sec);
      const whole = Math.floor(sec);
      while (samplesRef.current.length < whole) {
        samplesRef.current.push(countCorrect(targetRef.current, typedRef.current));
      }
      const conf = cfgRef.current;
      if (conf.mode === "time" && sec >= conf.duration) {
        finishRef.current(conf.duration);
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [phase]);

  useEffect(() => {
    const c = curRef.current;
    const b = boxRef.current;
    if (c && b) {
      b.scrollTop = Math.max(0, c.offsetTop - 38);
    }
    return undefined;
  }, [typed, target]);

  useEffect(() => {
    return () => {
      window.clearTimeout(noticeTimer.current);
    };
  }, []);

  function onType(value: string) {
    if (phaseRef.current === "done") return;
    const tgt = targetRef.current;
    if (tgt === "") return;
    const prev = typedRef.current;
    let c = correctRef.current;
    let w = wrongRef.current;
    if (value.length > prev.length) {
      for (let i = prev.length; i < value.length; i++) {
        if (value.charAt(i) === tgt.charAt(i)) {
          c += 1;
        } else {
          w += 1;
        }
      }
    }
    correctRef.current = c;
    wrongRef.current = w;
    typedRef.current = value;
    if (phaseRef.current === "idle" && value.length > 0) {
      phaseRef.current = "running";
      startRef.current = Date.now();
      samplesRef.current = [];
      setPhase("running");
    }
    setTyped(value);
    setKeyC(c);
    setKeyW(w);
    const conf = cfgRef.current;
    const extendable = conf.source !== "custom" && conf.mode === "time";
    if (extendable) {
      if (value.length > tgt.length - 150) {
        const more = tgt + " " + makeText(conf, 40);
        targetRef.current = more;
        setTarget(more);
      }
    } else if (value.length >= tgt.length) {
      finishRun((Date.now() - startRef.current) / 1000);
    }
  }

  function restartSame() {
    resetTyping();
    focusInput();
  }

  function newText() {
    setRunKey((k) => k + 1);
    focusInput();
  }

  function applyCustomText(raw: string) {
    const normalized = normalizeText(raw);
    if (normalized.length < MIN_CUSTOM_CHARS) {
      flash("Add at least " + MIN_CUSTOM_CHARS + " characters of text.", true);
      return;
    }
    const cleaned = cleanCustom(raw);
    setCustomDraft(cleaned);
    setCustomText(cleaned);
    setCfg((p) => ({ ...p, source: "custom" }));
    setRunKey((k) => k + 1);
    flash(
      normalized.length > MAX_CUSTOM_CHARS
        ? "Text ready, cut to " + MAX_CUSTOM_CHARS + " characters."
        : "Your text is ready. Click the typing box and start."
    );
  }

  async function pasteCustom() {
    try {
      const t = await navigator.clipboard.readText();
      if (t.trim() === "") {
        flash("The clipboard is empty.", true);
        return;
      }
      applyCustomText(t);
    } catch {
      flash("Your browser blocked clipboard access. Paste into the box by hand.", true);
    }
  }

  async function openFile(file: File) {
    if (file.size > MAX_FILE_BYTES) {
      flash("That file is over 1 MB. Use a shorter text file.", true);
      return;
    }
    try {
      const text = await file.text();
      applyCustomText(text);
    } catch {
      flash("Could not read that file.", true);
    }
  }

  function practiceMissed() {
    const text = buildPractice(result.missed);
    if (text === "") {
      flash("No missed words to practise.", true);
      return;
    }
    setCustomDraft(text);
    setCustomText(text);
    setCfg((p) => ({ ...p, source: "custom", mode: "words" }));
    setRunKey((k) => k + 1);
    flash("Practice text ready. Click the typing box and start.");
    focusInput();
  }

  function currentResultText(): string {
    const link = typeof window !== "undefined" ? window.location.href : "";
    return resultText(result, testLabel(cfg), link, doneAt === "" ? new Date().toISOString() : doneAt);
  }

  async function copyResult() {
    const ok = await copyText(currentResultText());
    flash(ok ? "Result copied." : "Copy failed.", !ok);
  }

  async function shareResult() {
    try {
      await navigator.share({ title: "My typing speed", text: currentResultText() });
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) {
        flash("Sharing failed. Use Copy result instead.", true);
      }
    }
  }

  function downloadResult() {
    const blob = new Blob([currentResultText()], { type: "text/plain;charset=utf-8" });
    saveBlob("typing-test-result-" + stamp() + ".txt", blob);
  }

  async function copyHistory() {
    if (history.length === 0) {
      flash("No saved results yet.", true);
      return;
    }
    const ok = await copyText(historyText(history.slice(0, HISTORY_SHOWN)));
    flash(ok ? "Recent results copied." : "Copy failed.", !ok);
  }

  function downloadHistory() {
    if (history.length === 0) {
      flash("No saved results yet.", true);
      return;
    }
    const blob = new Blob([historyCsv(history)], { type: "text/csv;charset=utf-8" });
    saveBlob("typing-test-history-" + stamp() + ".csv", blob);
  }

  function clearHistory() {
    setHistory([]);
    try {
      window.localStorage.removeItem(HISTORY_KEY);
    } catch {
      flash("History cleared.");
      return;
    }
    flash("History cleared.");
  }

  function resetSettings() {
    setCfg(DEFAULT_CONFIG);
    try {
      window.localStorage.removeItem(SETTINGS_KEY);
    } catch {
      flash("Settings reset.");
      return;
    }
    flash("Settings reset to defaults.");
  }

  const running = phase === "running";
  const done = phase === "done";
  const totalWords = target === "" ? 0 : target.split(" ").length;
  const typedWords = typed === "" ? 0 : typed.split(" ").length;
  const liveCorrect = countCorrect(target, typed);
  const timeShown =
    cfg.mode === "time"
      ? String(Math.max(0, Math.ceil(cfg.duration - elapsed))) + "s"
      : elapsed.toFixed(1) + "s";
  const wpmShown = done
    ? fmt1(result.wpm)
    : phase === "idle"
      ? "-"
      : elapsed < 1.5
        ? "..."
        : String(Math.round(liveCorrect / 5 / (elapsed / 60)));
  const totalKeys = keyC + keyW;
  const accShown = done
    ? fmt1(result.accuracy) + "%"
    : totalKeys === 0
      ? "-"
      : fmt1((keyC / totalKeys) * 100) + "%";

  const passage = target.split("").map((ch, i) => {
    const isCur = i === typed.length && !done;
    let color = "";
    let bg = "";
    if (i < typed.length) {
      if (typed.charAt(i) === ch) {
        color = "rgb(22,163,74)";
      } else {
        color = "rgb(220,38,38)";
        bg = "rgba(239,68,68,0.2)";
      }
    }
    return (
      <span
        key={i}
        ref={isCur ? curRef : undefined}
        style={{
          color: color === "" ? undefined : color,
          background: bg === "" ? undefined : bg,
          opacity: i < typed.length ? 1 : 0.6,
          borderBottom: isCur ? "2px solid rgb(34,197,94)" : "2px solid transparent",
        }}
      >
        {ch}
      </span>
    );
  });

  return (
    <div className="grid gap-4">
      <div role="status" aria-live="polite" style={{ position: "sticky", top: 8, zIndex: 10 }}>
        {notice !== "" ? (
          <div
            className={"card text-sm " + (noticeBad ? "text-red-600" : "text-green-600")}
            style={{ padding: 10 }}
          >
            {notice}
          </div>
        ) : null}
      </div>

      <div className="card">
        <h2 className="text-lg font-semibold">1. Pick your test</h2>

        <p className="mt-3 text-sm font-medium">Test type</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              className="chip"
              aria-pressed={cfg.mode === m.id}
              style={cfg.mode === m.id ? activeStyle : borderStyle}
              onClick={() => setOpt({ mode: m.id })}
            >
              {m.label}
            </button>
          ))}
        </div>

        {cfg.source !== "custom" ? (
          <>
            <p className="mt-4 text-sm font-medium">
              {cfg.mode === "time" ? "Time limit" : "Number of words"}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {cfg.mode === "time"
                ? DURATIONS.map((d) => (
                    <button
                      key={d}
                      type="button"
                      className="chip"
                      aria-pressed={cfg.duration === d}
                      style={cfg.duration === d ? activeStyle : borderStyle}
                      onClick={() => setOpt({ duration: d })}
                    >
                      {d < 60 ? d + " sec" : d / 60 + " min"}
                    </button>
                  ))
                : WORD_COUNTS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      className="chip"
                      aria-pressed={cfg.wordCount === n}
                      style={cfg.wordCount === n ? activeStyle : borderStyle}
                      onClick={() => setOpt({ wordCount: n })}
                    >
                      {n} words
                    </button>
                  ))}
            </div>
          </>
        ) : null}

        <p className="mt-4 text-sm font-medium">Text</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {SOURCES.map((s) => (
            <button
              key={s.id}
              type="button"
              className="chip"
              aria-pressed={cfg.source === s.id}
              style={cfg.source === s.id ? activeStyle : borderStyle}
              onClick={() => setOpt({ source: s.id })}
            >
              {s.label}
            </button>
          ))}
        </div>

        {cfg.source === "common" ? (
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              className="chip"
              aria-pressed={cfg.punctuation}
              style={cfg.punctuation ? activeStyle : borderStyle}
              onClick={() => setOpt({ punctuation: !cfg.punctuation })}
            >
              Punctuation
            </button>
            <button
              type="button"
              className="chip"
              aria-pressed={cfg.numbers}
              style={cfg.numbers ? activeStyle : borderStyle}
              onClick={() => setOpt({ numbers: !cfg.numbers })}
            >
              Numbers
            </button>
          </div>
        ) : null}

        {cfg.source === "custom" ? (
          <div className="mt-3">
            <textarea
              className="input text-sm"
              rows={4}
              value={customDraft}
              onChange={(e) => setCustomDraft(e.target.value)}
              placeholder="Paste or write the text you want to type (at least 10 characters)"
              aria-label="Your own text"
            />
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className={primary} onClick={() => applyCustomText(customDraft)}>
                <Svg d={ICON_TARGET} /> Use this text
              </button>
              <button type="button" className={btn} onClick={() => void pasteCustom()}>
                <Svg d={ICON_PASTE} /> Paste from clipboard
              </button>
              <button type="button" className={btn} onClick={() => fileRef.current?.click()}>
                <Svg d={ICON_FILE} /> Open .txt file
              </button>
              <button
                type="button"
                className={btn}
                disabled={customDraft === "" && customText === ""}
                onClick={() => {
                  setCustomDraft("");
                  setCustomText("");
                }}
              >
                <Svg d={ICON_TRASH} /> Clear
              </button>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept=".txt,text/plain"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files ? e.target.files[0] : undefined;
                if (f) void openFile(f);
                e.target.value = "";
              }}
            />
          </div>
        ) : null}

        <div className="mt-3">
          <button type="button" className={btn} onClick={resetSettings}>
            <Svg d={ICON_RESET} /> Reset settings
          </button>
        </div>
      </div>

      <div className="card">
        <h2 className="text-lg font-semibold">2. Type the text below</h2>
        <p className="mt-1 text-sm opacity-80">
          {cfg.mode === "time"
            ? "The timer starts with your first key."
            : "The test ends when you type the last character."}{" "}
          Press Esc to restart the same text.
        </p>

        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat label={cfg.mode === "time" ? "Time left" : "Time"} value={timeShown} />
          <Stat label="WPM" value={wpmShown} />
          <Stat label="Accuracy" value={accShown} />
          <Stat
            label={cfg.mode === "words" ? "Words" : "Mistakes"}
            value={
              cfg.mode === "words"
                ? Math.min(typedWords, totalWords) + " / " + totalWords
                : String(keyW)
            }
          />
        </div>

        <div
          ref={boxRef}
          className="mt-3 rounded-lg border"
          style={{
            ...borderStyle,
            position: "relative",
            height: 114,
            overflow: "hidden",
            lineHeight: "38px",
            fontSize: 20,
            fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
            padding: "0 10px",
            cursor: "text",
          }}
          onClick={focusInput}
        >
          {target === "" ? (
            <span className="text-sm opacity-70" style={{ fontFamily: "inherit" }}>
              {cfg.source === "custom"
                ? "Add your own text above to begin."
                : "Getting your text ready..."}
            </span>
          ) : (
            passage
          )}
        </div>

        <input
          ref={inputRef}
          type="text"
          className="input mt-3"
          value={typed}
          readOnly={done}
          maxLength={target.length > 0 ? target.length : undefined}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          aria-label="Type the text shown above"
          placeholder={
            done ? "Test finished. See your result below." : "Click here and start typing"
          }
          onChange={(e) => onType(e.target.value)}
          onPaste={(e) => e.preventDefault()}
          onDrop={(e) => e.preventDefault()}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              restartSame();
            }
          }}
        />

        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className={primary} onClick={restartSame}>
            <Svg d={ICON_RESET} /> {running || done ? "Try again (same text)" : "Reset"}
          </button>
          <button type="button" className={btn} onClick={newText}>
            <Svg d={ICON_NEW} /> New text
          </button>
        </div>
      </div>

      <div className="card">
        <h2 className="text-lg font-semibold">3. Your result</h2>

        {done ? (
          <>
            <p className="mt-3 text-4xl font-bold">
              {fmt1(result.wpm)} <span className="text-lg font-medium opacity-70">WPM</span>
            </p>
            <p className="mt-1 text-sm">
              {ratingFor(result.wpm)} (a rough guide). {bestMsg}
            </p>

            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              <Stat label="Raw WPM" value={fmt1(result.raw)} />
              <Stat label="Accuracy" value={fmt1(result.accuracy) + "%"} />
              <Stat label="Time" value={fmt1(result.seconds) + " s"} />
              <Stat label="Correct characters" value={String(result.correctChars)} />
              <Stat label="Wrong characters" value={String(result.wrongChars)} />
              <Stat
                label="Consistency"
                value={result.consistency >= 0 ? result.consistency + "%" : "Needs 5+ sec"}
              />
            </div>

            <div className="mt-3">
              <Spark series={result.series} />
            </div>

            {result.missed.length > 0 ? (
              <div className="mt-3">
                <p className="text-sm font-medium">Words to practise</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {result.missed.slice(0, 12).map((w) => (
                    <span key={w} className="chip" style={borderStyle}>
                      {w}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" className={primary} onClick={restartSame}>
                <Svg d={ICON_RESET} /> Try again
              </button>
              <button type="button" className={btn} onClick={newText}>
                <Svg d={ICON_NEW} /> New text
              </button>
              <button
                type="button"
                className={btn}
                disabled={result.missed.length === 0}
                onClick={practiceMissed}
              >
                <Svg d={ICON_TARGET} /> Practice missed words
              </button>
              <button type="button" className={btn} onClick={() => void copyResult()}>
                <Svg d={ICON_COPY} /> Copy result
              </button>
              {canShare ? (
                <button type="button" className={btn} onClick={() => void shareResult()}>
                  <Svg d={ICON_SHARE} /> Share
                </button>
              ) : null}
              <button type="button" className={btn} onClick={downloadResult}>
                <Svg d={ICON_DOWNLOAD} /> Download .txt
              </button>
            </div>
          </>
        ) : (
          <ul className="mt-3 list-disc pl-5 text-sm opacity-80">
            <li>Click the typing box and start typing. The timer begins with your first key.</li>
            <li>Mistakes stay in the text, so fix them with Backspace or leave them in.</li>
            <li>You get WPM, accuracy, a speed graph and the words you missed.</li>
            <li>Your scores are saved only on this device.</li>
          </ul>
        )}

        {history.length > 0 ? (
          <div className="mt-5">
            <p className="text-sm font-medium">
              Recent results ({Math.min(history.length, HISTORY_SHOWN)} of {history.length})
            </p>
            <ul className="mt-2 grid gap-1 text-sm">
              {history.slice(0, HISTORY_SHOWN).map((h, i) => (
                <li key={h.at + "-" + i} className="flex flex-wrap justify-between gap-2">
                  <span className="opacity-80">
                    {h.at.slice(0, 16).replace("T", " ")} - {h.label}
                  </span>
                  <span className="font-medium">
                    {fmt1(h.wpm)} WPM, {fmt1(h.acc)}%
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className={btn} onClick={() => void copyHistory()}>
                <Svg d={ICON_COPY} /> Copy history
              </button>
              <button type="button" className={btn} onClick={downloadHistory}>
                <Svg d={ICON_LIST} /> History .csv
              </button>
              <button type="button" className={btn} onClick={clearHistory}>
                <Svg d={ICON_TRASH} /> Clear history
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
