"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, CSSProperties, DragEvent } from "react";
import {
  ALIGNS,
  BIG_CHARS,
  COUNTDOWN_SECONDS,
  DEFAULT_SETTINGS,
  FONT_MAX,
  FONT_MIN,
  FONT_STEP,
  LARGE_CHARS,
  LINE_HEIGHTS,
  MAX_CHARS,
  MAX_FILE_BYTES,
  PACE_WPM,
  PREVIEW_CHARS,
  READING_WPM,
  SAMPLE_SCRIPT,
  SCRIPT_KEY,
  SCRIPT_SAVE_MAX,
  SPEED_MAX,
  SPEED_MIN,
  SPEED_PRESETS,
  SPEED_STEP,
  STORAGE_KEY,
  TEXT_EXTENSIONS,
  THEMES,
  WIDTH_MAX,
  WIDTH_MIN,
  clamp,
  countWords,
  estimateSeconds,
  formatTime,
  getTheme,
  normalizeText,
  parseSettings,
  speedForWpm,
  splitBlocks,
} from "@/lib/teleprompter-engine";
import type { Block, Settings } from "@/lib/teleprompter-engine";

type WakeSentinel = { release: () => Promise<void> };
type WakeNav = { wakeLock?: { request: (kind: string) => Promise<WakeSentinel> } };

type RangeProps = {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (v: number) => void;
};

function RangeRow(props: RangeProps) {
  const { id, label, value, min, max, step, unit, onChange } = props;
  return (
    <div>
      <label htmlFor={id} className="mb-1 flex items-center justify-between text-sm font-medium">
        <span>{label}</span>
        <span className="font-normal opacity-70">
          {value}
          {unit}
        </span>
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        className="w-full"
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

function chipClass(active: boolean): string {
  return "chip" + (active ? " ring-2 ring-indigo-500" : "");
}

export default function TeleprompterTool() {
  const [text, setText] = useState("");
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);
  const [mode, setMode] = useState("edit");
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [count, setCount] = useState(0);
  const [progress, setProgress] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [totalSec, setTotalSec] = useState(0);
  const [showControls, setShowControls] = useState(true);
  const [isFs, setIsFs] = useState(false);
  const [fsSupported, setFsSupported] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const posRef = useRef(0);
  const speedRef = useRef(DEFAULT_SETTINGS.speed);
  const countRef = useRef(0);
  const lockRef = useRef<WakeSentinel>(null);
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => undefined);

  const deferredText = useDeferredValue(text);
  const words = useMemo(() => countWords(deferredText), [deferredText]);
  const blocks = useMemo<Block[]>(() => (mode === "prompt" ? splitBlocks(text) : []), [mode, text]);
  const large = text.length > LARGE_CHARS;
  const big = text.length > BIG_CHARS;
  const theme = getTheme(settings.theme);
  const wpm = totalSec > 0 ? Math.round((words * 60) / totalSec) : 0;

  function patch(p: Partial<Settings>) {
    setSettings((s) => ({ ...s, ...p }));
  }

  function updateMetrics() {
    const el = scrollRef.current;
    if (el === null) {
      return;
    }
    const max = Math.max(0, el.scrollHeight - el.clientHeight);
    const top = el.scrollTop;
    const sp = Math.max(1, speedRef.current);
    setProgress(max > 0 ? Math.min(100, Math.round((top / max) * 100)) : 0);
    setRemaining(Math.max(0, Math.round((max - top) / sp)));
    setTotalSec(Math.round(max / sp));
  }

  /* Load saved settings and script once. */
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw !== null) {
        setSettings(parseSettings(raw));
      }
      const saved = window.localStorage.getItem(SCRIPT_KEY);
      if (saved !== null) {
        setText(saved);
      }
    } catch {
      /* storage may be blocked, which is fine */
    }
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) {
      return undefined;
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      /* ignore */
    }
    return undefined;
  }, [settings, loaded]);

  useEffect(() => {
    if (!loaded) {
      return undefined;
    }
    const id = window.setTimeout(() => {
      try {
        if (text !== "" && text.length <= SCRIPT_SAVE_MAX) {
          window.localStorage.setItem(SCRIPT_KEY, text);
        } else {
          window.localStorage.removeItem(SCRIPT_KEY);
        }
      } catch {
        /* ignore */
      }
    }, 600);
    return () => window.clearTimeout(id);
  }, [text, loaded]);

  useEffect(() => {
    speedRef.current = settings.speed;
    return undefined;
  }, [settings.speed]);

  useEffect(() => {
    setFsSupported(document.fullscreenEnabled === true);
    const onChange = () => setIsFs(document.fullscreenElement !== null);
    document.addEventListener("fullscreenchange", onChange);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      window.clearInterval(countRef.current);
      if (document.fullscreenElement !== null) {
        document.exitFullscreen().catch(() => undefined);
      }
    };
  }, []);

  /* Lock page scrolling behind the full-screen prompter. */
  useEffect(() => {
    if (mode !== "prompt") {
      return undefined;
    }
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mode]);

  /* Ask the browser to keep the screen on while the prompter is open. */
  useEffect(() => {
    if (mode !== "prompt") {
      return undefined;
    }
    const nav = navigator as unknown as WakeNav;
    const wl = nav.wakeLock;
    if (wl === undefined) {
      return undefined;
    }
    let cancelled = false;
    wl.request("screen")
      .then((s) => {
        if (cancelled) {
          s.release().catch(() => undefined);
        } else {
          lockRef.current = s;
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      const s = lockRef.current;
      if (s !== null) {
        s.release().catch(() => undefined);
        lockRef.current = null;
      }
    };
  }, [mode]);

  /* The scrolling loop. Position is kept as a decimal so slow speeds stay smooth. */
  useEffect(() => {
    if (!playing) {
      return undefined;
    }
    const startEl = scrollRef.current;
    if (startEl !== null) {
      posRef.current = startEl.scrollTop;
    }
    let raf = 0;
    let last = 0;
    const tick = (now: number): void => {
      const el = scrollRef.current;
      if (el === null) {
        return;
      }
      if (last === 0) {
        last = now;
      }
      const dt = Math.min(100, now - last);
      last = now;
      const max = Math.max(0, el.scrollHeight - el.clientHeight);
      posRef.current = Math.min(max, posRef.current + (speedRef.current * dt) / 1000);
      el.scrollTop = posRef.current;
      if (posRef.current >= max - 0.5) {
        setPlaying(false);
        updateMetrics();
        return;
      }
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [playing]);

  useEffect(() => {
    if (mode !== "prompt") {
      return undefined;
    }
    updateMetrics();
    const onResize = () => updateMetrics();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [mode, blocks, settings.fontSize, settings.width, settings.lineHeight, settings.speed]);

  useEffect(() => {
    keyRef.current = handleKey;
    return undefined;
  });

  useEffect(() => {
    if (mode !== "prompt") {
      return undefined;
    }
    const onKey = (e: KeyboardEvent) => keyRef.current(e);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode]);

  function pauseAll() {
    window.clearInterval(countRef.current);
    setCount(0);
    setPlaying(false);
  }

  function beginCountdown() {
    window.clearInterval(countRef.current);
    let n = COUNTDOWN_SECONDS;
    setCount(n);
    countRef.current = window.setInterval(() => {
      n -= 1;
      if (n <= 0) {
        window.clearInterval(countRef.current);
        setCount(0);
        setPlaying(true);
      } else {
        setCount(n);
      }
    }, 1000);
  }

  function togglePlay() {
    if (playing) {
      pauseAll();
      return;
    }
    if (count > 0) {
      pauseAll();
      return;
    }
    const el = scrollRef.current;
    if (el !== null) {
      const max = el.scrollHeight - el.clientHeight;
      if (max > 0 && el.scrollTop >= max - 1) {
        el.scrollTop = 0;
        posRef.current = 0;
      }
    }
    const atStart = el === null ? true : el.scrollTop < 5;
    if (settings.countdown && atStart) {
      beginCountdown();
    } else {
      setPlaying(true);
    }
  }

  function restart() {
    pauseAll();
    const el = scrollRef.current;
    if (el !== null) {
      el.scrollTop = 0;
    }
    posRef.current = 0;
    updateMetrics();
  }

  function paceTo(target: number) {
    const el = scrollRef.current;
    if (el === null) {
      return;
    }
    const max = el.scrollHeight - el.clientHeight;
    patch({ speed: clamp(speedForWpm(max, words, target), SPEED_MIN, SPEED_MAX) });
  }

  function toggleFullscreen() {
    if (document.fullscreenElement !== null) {
      document.exitFullscreen().catch(() => undefined);
      return;
    }
    const el = stageRef.current;
    if (el === null) {
      return;
    }
    el.requestFullscreen().catch(() => undefined);
  }

  function startPrompter() {
    if (text.trim() === "") {
      setError("Add a script first. Type, paste or upload some text.");
      return;
    }
    setError("");
    posRef.current = 0;
    setPlaying(false);
    setCount(0);
    setProgress(0);
    setShowControls(true);
    setMode("prompt");
  }

  function exitPrompter() {
    pauseAll();
    if (document.fullscreenElement !== null) {
      document.exitFullscreen().catch(() => undefined);
    }
    setMode("edit");
  }

  function handleKey(e: KeyboardEvent) {
    if (e.ctrlKey) {
      return;
    }
    if (e.metaKey) {
      return;
    }
    if (e.altKey) {
      return;
    }
    const t = e.target;
    const tag = t instanceof HTMLElement ? t.tagName : "";
    if (["INPUT", "TEXTAREA", "SELECT"].includes(tag)) {
      return;
    }
    if (tag === "BUTTON" && [" ", "Enter"].includes(e.key)) {
      return;
    }
    const k = e.key.toLowerCase();
    if (k === " ") {
      e.preventDefault();
      togglePlay();
    } else if (k === "arrowup") {
      e.preventDefault();
      patch({ speed: clamp(settings.speed + SPEED_STEP, SPEED_MIN, SPEED_MAX) });
    } else if (k === "arrowdown") {
      e.preventDefault();
      patch({ speed: clamp(settings.speed - SPEED_STEP, SPEED_MIN, SPEED_MAX) });
    } else if (k === "+" || k === "=") {
      patch({ fontSize: clamp(settings.fontSize + FONT_STEP, FONT_MIN, FONT_MAX) });
    } else if (k === "-") {
      patch({ fontSize: clamp(settings.fontSize - FONT_STEP, FONT_MIN, FONT_MAX) });
    } else if (k === "r") {
      restart();
    } else if (k === "m") {
      patch({ mirror: !settings.mirror });
    } else if (k === "h") {
      setShowControls((v) => !v);
    } else if (k === "f") {
      toggleFullscreen();
    } else if (k === "escape") {
      exitPrompter();
    }
  }

  function onScroll() {
    const el = scrollRef.current;
    if (el === null) {
      return;
    }
    if (Math.abs(el.scrollTop - posRef.current) > 2) {
      posRef.current = el.scrollTop;
    }
    updateMetrics();
  }

  async function loadFile(file: File) {
    setError("");
    const lower = file.name.toLowerCase();
    const okType = file.type.startsWith("text/");
    const okExt = TEXT_EXTENSIONS.some((x) => lower.endsWith(x));
    if (!okType && !okExt) {
      setError("Please choose a plain text file (.txt or .md). For Word or PDF files, copy the text and paste it here.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError("This file is larger than " + String(MAX_FILE_BYTES / (1024 * 1024)) + " MB. Please use a smaller text file.");
      return;
    }
    try {
      const raw = await file.text();
      if (raw.includes("\u0000")) {
        setError("This does not look like a text file. Please choose a .txt or .md file.");
        return;
      }
      const clean = normalizeText(raw);
      if (clean.length > MAX_CHARS) {
        setError("The script is longer than " + String(MAX_CHARS) + " characters. Please split it into parts.");
        return;
      }
      setText(clean);
    } catch {
      setError("The file could not be read. Please try again.");
    }
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files.item(0);
    if (f !== null) {
      void loadFile(f);
    }
  }

  function onPick(e: ChangeEvent<HTMLInputElement>) {
    const list = e.target.files;
    if (list !== null) {
      const f = list.item(0);
      if (f !== null) {
        void loadFile(f);
      }
    }
    e.target.value = "";
  }

  function clearScript() {
    setText("");
    setError("");
  }

  /* ---------- Prompter screen ---------- */
  if (mode === "prompt") {
    const gapBase = { marginBottom: "0.9em" };
    const tightBase = { marginBottom: "0" };
    const heavy = { contentVisibility: "auto", containIntrinsicSize: "auto 120px" };
    const gapStyle = (big ? { ...gapBase, ...heavy } : gapBase) as unknown as CSSProperties;
    const tightStyle = (big ? { ...tightBase, ...heavy } : tightBase) as unknown as CSSProperties;
    const textStyle: CSSProperties = {
      width: String(settings.width) + "%",
      margin: "0 auto",
      fontSize: String(settings.fontSize) + "px",
      lineHeight: settings.lineHeight,
      color: theme.fg,
      fontWeight: 600,
      textAlign: settings.align === "center" ? "center" : "start",
      transform: settings.mirror ? "scaleX(-1)" : "none",
    };
    const bandHeight = settings.fontSize * settings.lineHeight;

    return (
      <div ref={stageRef} className="fixed inset-0 z-[100]" style={{ backgroundColor: theme.bg }}>
        <div className="absolute inset-x-0 top-0 z-20 h-1 bg-black/20">
          <div className="h-full bg-indigo-500" style={{ width: String(progress) + "%" }} />
        </div>

        <div
          ref={scrollRef}
          className="absolute inset-0 overflow-y-auto [scrollbar-width:none]"
          style={{ overscrollBehavior: "contain" }}
          onScroll={onScroll}
          onClick={() => setShowControls((v) => !v)}
        >
          <div style={{ height: "40vh" }} />
          <div style={textStyle}>
            {blocks.map((b, i) => (
              <p
                key={i}
                dir="auto"
                className="whitespace-pre-wrap break-words"
                style={b.gapAfter ? gapStyle : tightStyle}
              >
                {b.text}
              </p>
            ))}
          </div>
          <div style={{ height: "60vh" }} />
        </div>

        {settings.guide && (
          <div
            className="pointer-events-none absolute inset-x-0 z-10"
            style={{
              top: "40%",
              height: String(bandHeight) + "px",
              backgroundColor: "rgba(250,204,21,0.10)",
              borderTop: "1px solid rgba(250,204,21,0.55)",
              borderBottom: "1px solid rgba(250,204,21,0.55)",
            }}
          />
        )}

        {count > 0 && (
          <div
            className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center text-9xl font-bold"
            style={{ color: theme.fg, opacity: 0.9 }}
            aria-live="assertive"
          >
            {count}
          </div>
        )}

        {showControls ? (
          <div className="absolute inset-x-0 bottom-0 z-30 p-3">
            <div className="mx-auto max-w-3xl space-y-3 rounded-2xl bg-black/85 p-3 text-white shadow-xl">
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" className="btn-primary" onClick={togglePlay}>
                  {count > 0 ? "Cancel" : playing ? "Pause" : "Play"}
                </button>
                <button type="button" className="btn-secondary" onClick={restart}>
                  Restart
                </button>
                {fsSupported && (
                  <button type="button" className="btn-secondary" onClick={toggleFullscreen}>
                    {isFs ? "Exit full screen" : "Full screen"}
                  </button>
                )}
                <button type="button" className="btn-secondary" onClick={() => setShowControls(false)}>
                  Hide
                </button>
                <button type="button" className="btn-ghost" onClick={exitPrompter}>
                  Back to editor
                </button>
              </div>

              <p className="text-xs opacity-80">
                {progress}% read - {formatTime(remaining)} left
                {wpm > 0 ? " - about " + String(wpm) + " words per minute" : ""}
              </p>

              <div className="grid gap-3 sm:grid-cols-2">
                <RangeRow
                  id="tp-live-speed"
                  label="Speed"
                  value={settings.speed}
                  min={SPEED_MIN}
                  max={SPEED_MAX}
                  step={SPEED_STEP}
                  unit=" px/s"
                  onChange={(v) => patch({ speed: v })}
                />
                <RangeRow
                  id="tp-live-font"
                  label="Text size"
                  value={settings.fontSize}
                  min={FONT_MIN}
                  max={FONT_MAX}
                  step={FONT_STEP}
                  unit=" px"
                  onChange={(v) => patch({ fontSize: v })}
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs opacity-80">Set pace:</span>
                {PACE_WPM.map((w) => (
                  <button key={w} type="button" className="chip" onClick={() => paceTo(w)}>
                    {w} wpm
                  </button>
                ))}
                <button
                  type="button"
                  aria-pressed={settings.mirror}
                  className={chipClass(settings.mirror)}
                  onClick={() => patch({ mirror: !settings.mirror })}
                >
                  Mirror
                </button>
                <button
                  type="button"
                  aria-pressed={settings.guide}
                  className={chipClass(settings.guide)}
                  onClick={() => patch({ guide: !settings.guide })}
                >
                  Guide line
                </button>
              </div>

              <p className="hidden text-xs opacity-60 sm:block">
                Keys: Space play or pause, Up and Down speed, + and - text size, R restart, M mirror, H hide
                controls, F full screen, Esc back to editor.
              </p>
            </div>
          </div>
        ) : (
          <p
            className="pointer-events-none absolute inset-x-0 bottom-2 z-30 text-center text-xs"
            style={{ color: theme.fg, opacity: 0.45 }}
          >
            Tap the screen to show the controls
          </p>
        )}
      </div>
    );
  }

  /* ---------- Editor screen ---------- */
  const readSeconds = estimateSeconds(words, READING_WPM);

  return (
    <div className="space-y-6">
      <div
        className={"card space-y-4 p-5" + (dragging ? " ring-2 ring-indigo-500" : "")}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <div>
          <label htmlFor="tp-script" className="mb-1 block text-sm font-medium">
            Your script
          </label>
          <textarea
            id="tp-script"
            dir="auto"
            rows={12}
            className="input"
            placeholder="Type or paste your script here, or drop a .txt or .md file on this box. Leave a blank line between paragraphs."
            readOnly={large}
            value={large ? text.slice(0, PREVIEW_CHARS) : text}
            onChange={(e) => {
              const v = e.target.value;
              if (v.length > MAX_CHARS) {
                setError("The script is longer than " + String(MAX_CHARS) + " characters. Please shorten it or split it.");
                return;
              }
              setError("");
              setText(v);
            }}
          />
          {large && (
            <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">
              Large script: the box shows only the first {PREVIEW_CHARS} characters and editing is turned
              off to keep the page fast. The full script is used in the prompter. Press Clear to replace
              it.
            </p>
          )}
        </div>

        <input
          ref={fileRef}
          type="file"
          accept=".txt,.md,.markdown,.text,text/plain,text/markdown"
          className="hidden"
          onChange={onPick}
        />
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-secondary" onClick={() => fileRef.current?.click()}>
            Upload .txt or .md
          </button>
          <button type="button" className="btn-secondary" onClick={() => setText(SAMPLE_SCRIPT)}>
            Load example
          </button>
          <button type="button" className="btn-ghost" disabled={text === ""} onClick={clearScript}>
            Clear
          </button>
        </div>

        {error !== "" && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        )}

        <ul className="grid grid-cols-3 gap-2 text-sm">
          <li className="rounded-xl border border-black/10 p-3 dark:border-white/10">
            <span className="block text-xs opacity-70">Words</span>
            <strong>{words}</strong>
          </li>
          <li className="rounded-xl border border-black/10 p-3 dark:border-white/10">
            <span className="block text-xs opacity-70">Characters</span>
            <strong>{text.length}</strong>
          </li>
          <li className="rounded-xl border border-black/10 p-3 dark:border-white/10">
            <span className="block text-xs opacity-70">At {READING_WPM} words/min</span>
            <strong>{formatTime(readSeconds)}</strong>
          </li>
        </ul>
        <p className="text-xs opacity-70">
          Stays on your device. Scripts up to {SCRIPT_SAVE_MAX} characters are remembered in this browser
          only. Up to {MAX_CHARS} characters and {MAX_FILE_BYTES / (1024 * 1024)} MB text files are
          supported.
        </p>
      </div>

      <div className="card space-y-5 p-5">
        <h2 className="text-lg font-semibold">Settings</h2>

        <div>
          <RangeRow
            id="tp-speed"
            label="Scroll speed"
            value={settings.speed}
            min={SPEED_MIN}
            max={SPEED_MAX}
            step={SPEED_STEP}
            unit=" px/s"
            onChange={(v) => patch({ speed: v })}
          />
          <div className="mt-2 flex flex-wrap gap-2">
            {SPEED_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={settings.speed === p.value}
                className={chipClass(settings.speed === p.value)}
                onClick={() => patch({ speed: p.value })}
              >
                {p.label}
              </button>
            ))}
          </div>
          <p className="mt-1 text-xs opacity-70">
            The real words per minute depends on text size and width. Inside the prompter, use Set pace to
            aim for 120, 150 or 180 words per minute.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <RangeRow
            id="tp-font"
            label="Text size"
            value={settings.fontSize}
            min={FONT_MIN}
            max={FONT_MAX}
            step={FONT_STEP}
            unit=" px"
            onChange={(v) => patch({ fontSize: v })}
          />
          <RangeRow
            id="tp-width"
            label="Text width"
            value={settings.width}
            min={WIDTH_MIN}
            max={WIDTH_MAX}
            step={5}
            unit="%"
            onChange={(v) => patch({ width: v })}
          />
        </div>

        <div>
          <p className="mb-2 text-sm font-medium">Line spacing</p>
          <div className="flex flex-wrap gap-2">
            {LINE_HEIGHTS.map((l) => (
              <button
                key={l.id}
                type="button"
                aria-pressed={settings.lineHeight === l.value}
                className={chipClass(settings.lineHeight === l.value)}
                onClick={() => patch({ lineHeight: l.value })}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 text-sm font-medium">Colours</p>
          <div className="flex flex-wrap gap-2">
            {THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={settings.theme === t.id}
                className={chipClass(settings.theme === t.id)}
                onClick={() => patch({ theme: t.id })}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 text-sm font-medium">Alignment</p>
          <div className="flex flex-wrap gap-2">
            {ALIGNS.map((a) => (
              <button
                key={a.id}
                type="button"
                aria-pressed={settings.align === a.id}
                className={chipClass(settings.align === a.id)}
                onClick={() => patch({ align: a.id })}
              >
                {a.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-4 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={settings.mirror}
              onChange={(e) => patch({ mirror: e.target.checked })}
            />
            Mirror text (for teleprompter glass)
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={settings.guide}
              onChange={(e) => patch({ guide: e.target.checked })}
            />
            Reading guide line
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={settings.countdown}
              onChange={(e) => patch({ countdown: e.target.checked })}
            />
            {COUNTDOWN_SECONDS} second countdown
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="btn-primary" disabled={text.trim() === ""} onClick={startPrompter}>
            Start prompter
          </button>
          <span className="text-xs opacity-70">
            Tap the screen to hide or show the controls. Scroll by hand at any time.
          </span>
        </div>
      </div>
    </div>
  );
}
