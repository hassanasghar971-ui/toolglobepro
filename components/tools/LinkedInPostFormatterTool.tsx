"use client";

import { useEffect, useRef, useState } from "react";
import {
  HOOK_CHARS,
  LIMIT,
  LIST_MARKERS,
  SAMPLE_POST,
  STYLES,
  analyzeText,
  applyStyle,
  expandToLines,
  getStats,
  hookPreview,
  makeList,
  removeList,
  spaceOut,
  tidy,
} from "@/lib/linkedin-formatter-engine";

function levelClass(level: string): string {
  if (level === "good") {
    return "border-emerald-500/40 bg-emerald-500/10";
  }
  if (level === "bad") {
    return "border-red-500/40 bg-red-500/10";
  }
  if (level === "warn") {
    return "border-amber-500/40 bg-amber-500/10";
  }
  return "border-black/10 dark:border-white/10";
}

function levelMark(level: string): string {
  if (level === "good") {
    return "OK";
  }
  if (level === "bad") {
    return "Fix";
  }
  if (level === "warn") {
    return "Check";
  }
  return "Tip";
}

export default function LinkedInPostFormatterTool() {
  const [text, setText] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [selLen, setSelLen] = useState(0);
  const [fullPreview, setFullPreview] = useState(false);
  const [copied, setCopied] = useState("");

  const areaRef = useRef<HTMLTextAreaElement>(null);
  const pendingRef = useRef({ start: -1, end: -1 });
  const timerRef = useRef(0);

  const stats = getStats(text);
  const findings = analyzeText(text, stats);
  const hook = hookPreview(text);
  const barWidth = Math.min(100, (stats.safeChars / LIMIT) * 100);
  const barColor =
    stats.safeChars > LIMIT ? "bg-red-500" : stats.chars > LIMIT * 0.9 ? "bg-amber-500" : "bg-emerald-500";

  useEffect(() => {
    const p = pendingRef.current;
    const el = areaRef.current;
    if (p.start >= 0 && el !== null) {
      el.setSelectionRange(p.start, p.end);
      pendingRef.current = { start: -1, end: -1 };
    }
    return undefined;
  }, [text]);

  useEffect(() => {
    return () => {
      window.clearTimeout(timerRef.current);
    };
  }, []);

  function run(fn: (s: string) => string, lineMode: boolean) {
    if (text === "") {
      return;
    }
    const el = areaRef.current;
    let start = 0;
    let end = text.length;
    let hadSelection = false;
    if (el !== null) {
      if (el.selectionEnd > el.selectionStart) {
        start = el.selectionStart;
        end = el.selectionEnd;
        hadSelection = true;
      }
    }
    if (lineMode) {
      const r = expandToLines(text, start, end);
      start = r.start;
      end = r.end;
    }
    const mid = fn(text.slice(start, end));
    const next = text.slice(0, start) + mid + text.slice(end);
    if (next === text) {
      return;
    }
    setHistory((h) => h.slice(-29).concat([text]));
    setText(next);
    if (hadSelection) {
      pendingRef.current = { start, end: start + mid.length };
      setSelLen(mid.length);
    } else {
      setSelLen(0);
    }
  }

  function undo() {
    if (history.length === 0) {
      return;
    }
    const prev = history.slice(-1).join("");
    setHistory((h) => h.slice(0, -1));
    setText(prev);
    setSelLen(0);
  }

  function clearAll() {
    setText("");
    setHistory([]);
    setSelLen(0);
    setCopied("");
  }

  function loadExample() {
    setHistory((h) => h.slice(-29).concat([text]));
    setText(SAMPLE_POST);
    setSelLen(0);
  }

  async function copyText() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied("ok");
    } catch {
      setCopied("failed");
    }
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopied(""), 2000);
  }

  const toolbarClass = "flex flex-wrap items-center gap-2";
  const labelClass = "mb-2 text-sm font-medium";

  return (
    <div className="space-y-6">
      <div className="card space-y-5 p-5">
        <div onMouseDown={(e) => e.preventDefault()} className="space-y-4">
          <div>
            <p className={labelClass}>Text style</p>
            <div className={toolbarClass}>
              {STYLES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className="chip"
                  onClick={() => run((t) => applyStyle(t, s.id), false)}
                >
                  {s.label}
                </button>
              ))}
              <button
                type="button"
                className="chip"
                onClick={() => run((t) => applyStyle(t, "plain"), false)}
              >
                Plain
              </button>
            </div>
          </div>

          <div>
            <p className={labelClass}>Lists (applies to the selected lines)</p>
            <div className={toolbarClass}>
              {LIST_MARKERS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className="chip"
                  onClick={() => run((t) => makeList(t, m.id), true)}
                >
                  {m.label}
                </button>
              ))}
              <button type="button" className="chip" onClick={() => run(removeList, true)}>
                Remove markers
              </button>
            </div>
          </div>

          <div>
            <p className={labelClass}>Spacing</p>
            <div className={toolbarClass}>
              <button type="button" className="chip" onClick={() => run(spaceOut, true)}>
                Blank line between lines
              </button>
              <button type="button" className="chip" onClick={() => run(tidy, false)}>
                Tidy extra spaces
              </button>
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="li-text" className="mb-1 block text-sm font-medium">
            Your post
          </label>
          <textarea
            id="li-text"
            ref={areaRef}
            rows={12}
            className="input"
            placeholder="Write or paste your LinkedIn post here. Select some words, then press a style."
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setSelLen(0);
            }}
            onSelect={(e) => setSelLen(e.currentTarget.selectionEnd - e.currentTarget.selectionStart)}
          />
          <p className="mt-1 text-xs opacity-70">
            {selLen > 0
              ? String(selLen) + " characters selected. Buttons apply only to the selection."
              : "Nothing selected. Buttons apply to the whole post."}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-primary" disabled={text === ""} onClick={copyText}>
            {copied === "ok" ? "Copied" : "Copy post"}
          </button>
          <button type="button" className="btn-secondary" disabled={history.length === 0} onClick={undo}>
            Undo
          </button>
          <button type="button" className="btn-secondary" onClick={loadExample}>
            Load example
          </button>
          <button type="button" className="btn-ghost" disabled={text === ""} onClick={clearAll}>
            Clear
          </button>
        </div>
        {copied === "failed" && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            The browser blocked copying. Select the text in the box and copy it manually.
          </p>
        )}
      </div>

      <div className="card space-y-4 p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Length and preview</h2>
          <span className="text-sm">
            {stats.chars} / {LIMIT}
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
          <div className={"h-full " + barColor} style={{ width: String(barWidth) + "%" }} />
        </div>

        <ul className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
          <li className="rounded-xl border border-black/10 p-3 dark:border-white/10">
            <span className="block text-xs opacity-70">Words</span>
            <strong>{stats.words}</strong>
          </li>
          <li className="rounded-xl border border-black/10 p-3 dark:border-white/10">
            <span className="block text-xs opacity-70">Lines</span>
            <strong>{stats.lines}</strong>
          </li>
          <li className="rounded-xl border border-black/10 p-3 dark:border-white/10">
            <span className="block text-xs opacity-70">Paragraphs</span>
            <strong>{stats.paragraphs}</strong>
          </li>
          <li className="rounded-xl border border-black/10 p-3 dark:border-white/10">
            <span className="block text-xs opacity-70">Hashtags</span>
            <strong>{stats.hashtags}</strong>
          </li>
        </ul>
        {stats.styled > 0 && (
          <p className="text-xs opacity-70">
            Safe count with styled letters counted twice: {stats.safeChars}. Some systems count them that way.
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={!fullPreview}
            className={"chip" + (!fullPreview ? " ring-2 ring-indigo-500" : "")}
            onClick={() => setFullPreview(false)}
          >
            Before see more
          </button>
          <button
            type="button"
            aria-pressed={fullPreview}
            className={"chip" + (fullPreview ? " ring-2 ring-indigo-500" : "")}
            onClick={() => setFullPreview(true)}
          >
            Full post
          </button>
        </div>

        <div className="rounded-xl border border-black/10 p-4 dark:border-white/10">
          {text.trim() === "" ? (
            <p className="text-sm opacity-60">Your post preview appears here.</p>
          ) : (
            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
              {fullPreview ? text.trim() : hook.shown}
              {!fullPreview && hook.more && <span className="ml-1 opacity-60">...see more</span>}
            </p>
          )}
        </div>
        <p className="text-xs opacity-70">
          The cut-off is an estimate (about {HOOK_CHARS} characters or {3} lines). LinkedIn decides the real
          cut-off, and it is shorter on some phones.
        </p>
      </div>

      {findings.length > 0 && (
        <div className="card space-y-3 p-5">
          <h2 className="text-lg font-semibold">Post check</h2>
          <ul className="space-y-2">
            {findings.map((f) => (
              <li key={f.text} className={"rounded-xl border p-3 text-sm " + levelClass(f.level)}>
                <strong className="mr-2">{levelMark(f.level)}</strong>
                {f.text}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
