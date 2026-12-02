"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  DEFAULT_SETTINGS,
  EXAMPLE_TEXT,
  HASHTAG_LIMIT,
  MAX_CHARS,
  SETTINGS_KEY,
  SPACERS,
  buildCaption,
  countChars,
  parseSettings,
  spacerOption,
} from "../../lib/caption-line-break-engine";
import type { CaptionSettings } from "../../lib/caption-line-break-engine";

export default function CaptionLineBreakTool() {
  const [input, setInput] = useState("");
  const [settings, setSettings] = useState<CaptionSettings>({ ...DEFAULT_SETTINGS });
  const [copied, setCopied] = useState("");
  const [cut, setCut] = useState(false);
  const loadedRef = useRef(false);
  const timerRef = useRef(0);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) setSettings(parseSettings(raw));
    } catch {
      /* storage blocked */
    }
    loadedRef.current = true;
    return undefined;
  }, []);

  useEffect(() => {
    if (!loadedRef.current) return undefined;
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      /* storage blocked */
    }
    return undefined;
  }, [settings]);

  useEffect(() => {
    return () => {
      window.clearTimeout(timerRef.current);
    };
  }, []);

  const result = useMemo(() => buildCaption(input, settings), [input, settings]);
  const inputChars = useMemo(() => countChars(input), [input]);
  const sp = spacerOption(settings.spacer);
  const isBio = settings.target === "bio";

  function onInput(v: string) {
    if (v.length > MAX_CHARS) {
      setInput(v.slice(0, MAX_CHARS));
      setCut(true);
    } else {
      setInput(v);
      setCut(false);
    }
  }

  function flash(msg: string) {
    setCopied(msg);
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopied(""), 2500);
  }

  async function copyOutput() {
    if (result.text === "") return;
    let ok = false;
    try {
      await navigator.clipboard.writeText(result.text);
      ok = true;
    } catch {
      ok = false;
    }
    if (!ok) {
      try {
        const ta = document.createElement("textarea");
        ta.value = result.text;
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

  function downloadText() {
    if (result.text === "") return;
    const blob = new Blob([result.text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "instagram-caption.txt";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  const overLimit = result.over > 0;

  return (
    <div className="space-y-4">
      <div className="card space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold">Writing a</span>
          <button
            type="button"
            className={settings.target === "caption" ? "chip ring-2 ring-blue-500" : "chip"}
            onClick={() => setSettings((p) => ({ ...p, target: "caption" }))}
          >
            Caption (2,200)
          </button>
          <button
            type="button"
            className={settings.target === "bio" ? "chip ring-2 ring-blue-500" : "chip"}
            onClick={() => setSettings((p) => ({ ...p, target: "bio" }))}
          >
            Bio (150)
          </button>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between text-sm font-semibold">
            <label htmlFor="cap-in">Your text</label>
            <span className="text-xs font-normal opacity-70">{inputChars} characters</span>
          </div>
          <textarea
            id="cap-in"
            className="input w-full"
            rows={10}
            value={input}
            placeholder={"Type or paste your caption here.\nPress Enter twice to leave a blank line."}
            onChange={(e) => onInput(e.target.value)}
          />
          {cut ? (
            <p className="mt-1 text-xs text-amber-700" role="status">
              Text was cut at {MAX_CHARS.toLocaleString("en-US")} characters.
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-secondary" onClick={() => onInput(EXAMPLE_TEXT)}>
            Load example
          </button>
          <button
            type="button"
            className="btn-ghost"
            disabled={input === ""}
            onClick={() => {
              setInput("");
              setCut(false);
            }}
          >
            Clear
          </button>
        </div>
      </div>

      <div className="card space-y-4">
        <div>
          <label className="mb-1 block text-sm font-semibold" htmlFor="cap-sp">
            Spacer for blank lines
          </label>
          <select
            id="cap-sp"
            className="input"
            value={settings.spacer}
            onChange={(e) => setSettings((p) => ({ ...p, spacer: e.target.value }))}
          >
            {SPACERS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs opacity-70">{sp.note}</p>
        </div>

        <div>
          <label className="mb-1 block text-sm font-semibold" htmlFor="cap-gap">
            Blank lines between paragraphs
          </label>
          <select
            id="cap-gap"
            className="input"
            value={settings.gap}
            onChange={(e) => setSettings((p) => ({ ...p, gap: Number(e.target.value) }))}
          >
            <option value={0}>Keep as I typed them</option>
            <option value={1}>Exactly 1</option>
            <option value={2}>Exactly 2</option>
            <option value={3}>Exactly 3</option>
          </select>
        </div>

        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            className="mt-1"
            checked={settings.separateEvery}
            onChange={(e) => setSettings((p) => ({ ...p, separateEvery: e.target.checked }))}
          />
          <span>Put a spacer line between every line (good for lists and poems)</span>
        </label>

        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            className="mt-1"
            checked={settings.trimEnds}
            onChange={(e) => setSettings((p) => ({ ...p, trimEnds: e.target.checked }))}
          />
          <span>Remove extra spaces at the end of each line</span>
        </label>

        <div>
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-1"
              checked={settings.hashtagsEnd}
              onChange={(e) => setSettings((p) => ({ ...p, hashtagsEnd: e.target.checked }))}
            />
            <span>Move hashtags at the end of a line to the bottom of the caption</span>
          </label>
          {settings.hashtagsEnd ? (
            <div className="mt-2 flex flex-wrap items-center gap-2 pl-6 text-sm">
              <label htmlFor="cap-hg">Spacer lines before the hashtags</label>
              <select
                id="cap-hg"
                className="input w-24"
                value={settings.hashtagGap}
                onChange={(e) => setSettings((p) => ({ ...p, hashtagGap: Number(e.target.value) }))}
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          {settings.hashtagsEnd ? (
            <p className="mt-1 pl-6 text-xs opacity-70">
              Only hashtags at the very end of a line are moved. Hashtags inside a sentence stay where they are.
            </p>
          ) : null}
        </div>
      </div>

      <div className="card space-y-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          <span className={overLimit ? "font-semibold text-red-600" : "font-semibold"}>
            {result.chars} / {result.limit} characters
          </span>
          <span className="opacity-70">{result.lineCount} lines</span>
          <span className="opacity-70">{result.spacerLines} spacer lines</span>
          {isBio ? null : (
            <span className={result.hashtags > HASHTAG_LIMIT ? "text-red-600" : "opacity-70"}>
              {result.hashtags} / {HASHTAG_LIMIT} hashtags
            </span>
          )}
        </div>

        <div>
          <label className="mb-1 block text-sm font-semibold" htmlFor="cap-out">
            Result
          </label>
          <textarea
            id="cap-out"
            className="input w-full"
            rows={10}
            readOnly
            value={result.text}
            placeholder="Your formatted text appears here."
            onFocus={(e) => e.currentTarget.select()}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="btn-primary" disabled={result.text === ""} onClick={copyOutput}>
            Copy result
          </button>
          <button type="button" className="btn-secondary" disabled={result.text === ""} onClick={downloadText}>
            Download .txt
          </button>
          <span className="text-sm" role="status">
            {copied}
          </span>
        </div>

        {result.notes.length > 0 ? (
          <ul className="list-disc space-y-1 pl-5 text-xs text-amber-700">
            {result.notes.map((m, idx) => (
              <li key={idx}>{m}</li>
            ))}
          </ul>
        ) : null}
      </div>

      {isBio || result.text === "" ? null : (
        <div className="card">
          <p className="mb-2 text-sm font-semibold">What people see before &quot;more&quot; (approximate)</p>
          <div className="whitespace-pre-wrap break-words rounded-lg border border-black/10 p-3 text-sm dark:border-white/10">
            {result.hook}
            {result.hookCut ? <span className="opacity-60"> ... more</span> : null}
          </div>
          <p className="mt-2 text-xs opacity-70">
            Instagram shows only the first part of a long caption. Put your hook in the opening line. Invisible
            spacers are not visible here either.
          </p>
        </div>
      )}

      <div className="card text-xs opacity-80">
        <p className="mb-1 font-semibold">How to use</p>
        <ol className="list-decimal space-y-1 pl-5">
          <li>Copy the result with the button above.</li>
          <li>Paste it into the Instagram caption or bio box.</li>
          <li>If blank lines vanish, change the spacer and copy again.</li>
        </ol>
        <p className="mt-2">Your text stays in your browser. Nothing is uploaded or stored.</p>
      </div>
    </div>
  );
}
