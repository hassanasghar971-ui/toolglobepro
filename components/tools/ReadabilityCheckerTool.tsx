"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import {
  MAX_CHARS,
  MAX_FILE_BYTES,
  analyzeReadability,
  buildJson,
  buildReport,
  buildSummary,
  buildTips,
  formatDuration,
  isTargetMet,
  scoresCsv,
  sentencesCsv,
  wordsCsv,
} from "../../lib/readability-engine";

const ICON_COPY = "M8 8h12v12H8z M4 16V4h12";
const ICON_DOWNLOAD = "M12 3v12 M7 10l5 5 5-5 M4 21h16";
const ICON_SHARE = "M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7 M16 6l-4-4-4 4 M12 2v13";
const ICON_RESET = "M3 12a9 9 0 1 0 3-6.7 M3 4v5h5";
const ICON_PASTE = "M9 4h6v3H9z M7 5H5v16h14V5h-2";
const ICON_UPLOAD = "M12 15V3 M7 8l5-5 5 5 M4 21h16";
const ICON_TRASH = "M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13";

const SETTINGS_KEY = "tgp-readability-settings";
const btn = "btn-secondary inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };

const TARGETS: { grade: number; label: string; hint: string }[] = [
  { grade: 5, label: "Grade 5", hint: "Kids, very simple help pages" },
  { grade: 6, label: "Grade 6", hint: "Email, health and public information" },
  { grade: 7, label: "Grade 7", hint: "Marketing copy, ads, product pages" },
  { grade: 8, label: "Grade 8", hint: "Blog posts and general web content" },
  { grade: 10, label: "Grade 10", hint: "News, reports, longer articles" },
  { grade: 12, label: "Grade 12", hint: "Academic, legal and technical writing" },
];

const LIMITS: number[] = [20, 25, 30];

const TABS: { id: string; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "sentences", label: "Sentences" },
  { id: "words", label: "Words and tips" },
];

const EXAMPLES: { id: string; label: string; text: string }[] = [
  {
    id: "jargon",
    label: "Corporate jargon",
    text:
      "In order to facilitate the implementation of the new procedure, all employees are required to utilize the designated platform for the submission of their documentation prior to the commencement of each quarterly review, and subsequent to that submission, the management team will endeavor to provide sufficient clarification regarding any additional requirements that may be necessary.\n\nDue to the fact that numerous departments have demonstrated a lack of familiarity with the terminology, a comprehensive orientation session will be conducted by the administration at this point in time.",
  },
  {
    id: "plain",
    label: "Plain English",
    text:
      "We made the signup form shorter. It now has three fields. Most people finish it in under a minute.\n\nIf you get stuck, send us a message. A real person will answer, usually the same day.",
  },
  {
    id: "blog",
    label: "Blog intro",
    text:
      "Good writing is not about using big words. It is about helping the reader understand your idea quickly. When a sentence is too long, readers get lost halfway through and often start again from the beginning, which wastes their time and your effort.\n\nShort sentences help. Plain words help too. Read your draft out loud, and wherever you run out of breath, split the sentence in two.",
  },
];

function Svg(props: { d: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={props.d} />
    </svg>
  );
}

function fallbackCopy(text: string): boolean {
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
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

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    return fallbackCopy(text);
  } catch {
    return fallbackCopy(text);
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

function saveText(filename: string, text: string) {
  saveBlob(filename, new Blob([text], { type: "text/plain;charset=utf-8" }));
}

function saveCsv(filename: string, text: string) {
  saveBlob(filename, new Blob(["\uFEFF" + text], { type: "text/csv;charset=utf-8" }));
}

function saveJson(filename: string, text: string) {
  saveBlob(filename, new Blob([text], { type: "application/json;charset=utf-8" }));
}

function stamp(): string {
  return new Date().toISOString().slice(0, 10);
}

function fmt(n: number): string {
  return n.toLocaleString("en-US");
}

function toneClass(tone: string): string {
  if (tone === "good") return "text-green-600";
  if (tone === "ok") return "text-amber-600";
  return "text-red-600";
}

function toneColor(tone: string): string {
  if (tone === "good") return "rgb(34,197,94)";
  if (tone === "ok") return "rgb(245,158,11)";
  return "rgb(239,68,68)";
}

function levelColor(level: string): string {
  if (level === "ok") return "rgb(34,197,94)";
  if (level === "long") return "rgb(245,158,11)";
  return "rgb(239,68,68)";
}

function levelTint(level: string): string {
  if (level === "ok") return "rgba(34,197,94,0.06)";
  if (level === "long") return "rgba(245,158,11,0.10)";
  return "rgba(239,68,68,0.10)";
}

function levelLabel(level: string): string {
  if (level === "ok") return "OK";
  if (level === "long") return "Long";
  return "Very long";
}

function Stat(props: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-3" style={borderStyle}>
      <p className="text-xs opacity-70">{props.label}</p>
      <p className="mt-0.5 text-base font-semibold">{props.value}</p>
    </div>
  );
}

function Check(props: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-sm">
      <input type="checkbox" checked={props.checked} onChange={(e) => props.onChange(e.target.checked)} />
      <span>{props.label}</span>
    </label>
  );
}

export default function ReadabilityCheckerTool() {
  const [text, setText] = useState("");
  const [target, setTarget] = useState(8);
  const [longLimit, setLongLimit] = useState(25);
  const [lineMode, setLineMode] = useState(false);
  const [tab, setTab] = useState("overview");
  const [onlyLong, setOnlyLong] = useState(false);
  const [notice, setNotice] = useState({ text: "", bad: false });
  const [loaded, setLoaded] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [dragging, setDragging] = useState(false);
  const timer = useRef(0);
  const fileRef = useRef<HTMLInputElement>(null);

  const deferred = useDeferredValue(text);
  const r = useMemo(() => analyzeReadability(deferred, lineMode, longLimit), [deferred, lineMode, longLimit]);
  const tips = useMemo(() => buildTips(r, target), [r, target]);
  const filtered = useMemo(
    () => (onlyLong ? r.sentenceList.filter((s) => s.level !== "ok") : r.sentenceList),
    [r, onlyLong]
  );
  const shown = useMemo(() => filtered.slice(0, 200), [filtered]);

  const flash = useCallback((message: string, bad?: boolean) => {
    setNotice({ text: message, bad: bad === true });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNotice({ text: "", bad: false }), 3500);
  }, []);

  useEffect(() => {
    setCanShare("share" in navigator);
    let parsed: Record<string, unknown> = {};
    try {
      const raw = window.localStorage.getItem(SETTINGS_KEY);
      if (raw !== null) {
        const obj: unknown = JSON.parse(raw);
        if (typeof obj === "object" && obj !== null) parsed = obj as Record<string, unknown>;
      }
    } catch {
      parsed = {};
    }
    const tg = parsed.target;
    if (typeof tg === "number" && TARGETS.map((t) => t.grade).includes(tg)) setTarget(tg);
    const ll = parsed.longLimit;
    if (typeof ll === "number" && LIMITS.includes(ll)) setLongLimit(ll);
    if (typeof parsed.lineMode === "boolean") setLineMode(parsed.lineMode);
    const tb = parsed.tab;
    if (typeof tb === "string" && TABS.some((t) => t.id === tb)) setTab(tb);
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ target, longLimit, lineMode, tab }));
    } catch {
      return undefined;
    }
    return undefined;
  }, [loaded, target, longLimit, lineMode, tab]);

  useEffect(() => {
    return () => {
      window.clearTimeout(timer.current);
    };
  }, []);

  const doCopy = async (value: string, label: string) => {
    const ok = await copyText(value);
    flash(ok ? label + " copied" : "Copy failed. Select the text and copy it manually.", !ok);
  };

  const pasteText = async () => {
    try {
      const t = await navigator.clipboard.readText();
      if (t.length === 0) {
        flash("Clipboard is empty.", true);
        return;
      }
      setText(t.slice(0, MAX_CHARS));
    } catch {
      flash("Your browser blocked clipboard access. Paste into the box with Ctrl+V or long-press instead.", true);
    }
  };

  const readFile = async (file: File) => {
    if (file.size > MAX_FILE_BYTES) {
      flash("That file is larger than 2 MB. Paste the part you need instead.", true);
      return;
    }
    try {
      const t = await file.text();
      setText(t.slice(0, MAX_CHARS));
      flash(t.length > MAX_CHARS ? "File loaded. Only the first 300,000 characters are used." : "File loaded: " + file.name);
    } catch {
      flash("Could not read that file.", true);
    }
  };

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) await readFile(file);
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files?.[0];
    if (f) void readFile(f);
  };

  const share = async () => {
    try {
      await navigator.share({ title: "Readability report", text: buildSummary(r, target) });
    } catch {
      return;
    }
  };

  const resetAll = () => {
    setText("");
    setTarget(8);
    setLongLimit(25);
    setLineMode(false);
    setOnlyLong(false);
    setTab("overview");
    flash("Everything was reset.");
  };

  const targetHint = TARGETS.find((t) => t.grade === target)?.hint ?? "";
  const met = isTargetMet(r, target);
  const gap = r.avgGrade - target;
  const maxBucket = Math.max(1, ...r.lengthBuckets.map((b) => b.count));
  const summary = buildSummary(r, target);

  return (
    <div className="space-y-4">
      <div className="card space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="font-semibold">1. Paste or drop your text</p>
            <p className="text-sm opacity-70">English text works best. Scores update as you type and nothing is uploaded.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btn} style={borderStyle} onClick={pasteText}>
              <Svg d={ICON_PASTE} />
              Paste
            </button>
            <button type="button" className={btn} style={borderStyle} onClick={() => fileRef.current?.click()}>
              <Svg d={ICON_UPLOAD} />
              Open .txt
            </button>
            <button type="button" className={btn} style={borderStyle} onClick={() => setText("")} disabled={text.length === 0}>
              <Svg d={ICON_TRASH} />
              Clear
            </button>
            <input ref={fileRef} type="file" accept=".txt,.md,.markdown,text/plain" className="hidden" onChange={onFile} />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm opacity-70">Try an example:</span>
          {EXAMPLES.map((ex) => (
            <button key={ex.id} type="button" className="chip" style={borderStyle} onClick={() => setText(ex.text)}>
              {ex.label}
            </button>
          ))}
        </div>

        <div
          className="rounded-xl border border-transparent"
          style={dragging ? activeStyle : undefined}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          <textarea
            className="input w-full"
            rows={10}
            maxLength={MAX_CHARS}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste your article, email, product description or essay here. You can also drag a .txt file onto this box."
            aria-label="Text to analyse"
            style={{ minHeight: 200 }}
          />
        </div>
        <p className="text-xs opacity-70">
          {fmt(r.words)} words, {fmt(text.length)} of {fmt(MAX_CHARS)} characters
          {deferred !== text ? " (updating...)" : ""}
        </p>
      </div>

      <div className="card space-y-3">
        <div>
          <p className="text-sm font-medium">Target reading level</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {TARGETS.map((t) => (
              <button
                key={t.grade}
                type="button"
                className="chip"
                aria-pressed={target === t.grade}
                style={target === t.grade ? activeStyle : borderStyle}
                onClick={() => setTarget(t.grade)}
                title={t.hint}
              >
                {t.label}
              </button>
            ))}
          </div>
          <p className="mt-1 text-xs opacity-70">{targetHint}</p>
        </div>
        <div>
          <p className="text-sm font-medium">Flag sentences longer than</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {LIMITS.map((n) => (
              <button
                key={n}
                type="button"
                className="chip"
                aria-pressed={longLimit === n}
                style={longLimit === n ? activeStyle : borderStyle}
                onClick={() => setLongLimit(n)}
              >
                {n} words
              </button>
            ))}
          </div>
        </div>
        <Check checked={lineMode} onChange={setLineMode} label="Treat each line as its own sentence (good for lists and headlines)" />
      </div>

      <div className="card space-y-4" aria-live="polite">
        <p className="font-semibold">2. Result</p>

        {!r.hasText ? (
          <div className="space-y-2 text-sm opacity-80">
            <p>Paste some text above, or press an example, to see:</p>
            <ul className="list-disc space-y-1 pl-5">
              <li>Your average grade level and Flesch Reading Ease score</li>
              <li>Whether you hit your target level</li>
              <li>Long sentences and hard words, with plainer ideas</li>
              <li>One-click Copy, .txt, .csv and .json export</li>
            </ul>
          </div>
        ) : (
          <>
            {r.truncated ? (
              <p className="text-sm text-amber-600">Only the first 300,000 characters were analysed.</p>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border p-4" style={borderStyle}>
                <p className="text-xs opacity-70">Average grade</p>
                <p className="text-3xl font-bold">{r.avgGrade.toFixed(1)}</p>
                <p className="text-xs opacity-70">{r.audience}</p>
              </div>
              <div className="rounded-xl border p-4" style={borderStyle}>
                <p className="text-xs opacity-70">Flesch Reading Ease</p>
                <p className={"text-3xl font-bold " + toneClass(r.freTone)}>{r.fre.toFixed(1)}</p>
                <p className={"text-xs font-medium " + toneClass(r.freTone)}>{r.freLabel}</p>
                <div className="mt-2 h-2 w-full rounded-full" style={{ background: "rgba(128,128,128,0.25)" }}>
                  <div className="h-2 rounded-full" style={{ width: r.fre + "%", background: toneColor(r.freTone) }} />
                </div>
              </div>
              <div className="rounded-xl border p-4" style={borderStyle}>
                <p className="text-xs opacity-70">Target: grade {target}</p>
                <p className={"text-3xl font-bold " + (met ? "text-green-600" : "text-red-600")}>{met ? "Met" : "Not met"}</p>
                <p className="text-xs opacity-70">
                  {met
                    ? "Your text is at or below your target."
                    : "About " + Math.max(0, gap).toFixed(1) + " grades above your target."}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button type="button" className={btn} style={borderStyle} onClick={() => doCopy(summary, "Summary")}>
                <Svg d={ICON_COPY} />
                Copy summary
              </button>
              <button type="button" className={btn} style={borderStyle} onClick={() => doCopy(buildReport(r, target), "Report")}>
                <Svg d={ICON_COPY} />
                Copy report
              </button>
              <button type="button" className={btn} style={borderStyle} onClick={() => saveText("readability-report-" + stamp() + ".txt", buildReport(r, target))}>
                <Svg d={ICON_DOWNLOAD} />
                Report .txt
              </button>
              <button type="button" className={btn} style={borderStyle} onClick={() => saveCsv("readability-scores-" + stamp() + ".csv", scoresCsv(r, target))}>
                <Svg d={ICON_DOWNLOAD} />
                Scores .csv
              </button>
              <button type="button" className={btn} style={borderStyle} onClick={() => saveCsv("readability-sentences-" + stamp() + ".csv", sentencesCsv(r))}>
                <Svg d={ICON_DOWNLOAD} />
                Sentences .csv
              </button>
              <button type="button" className={btn} style={borderStyle} onClick={() => saveCsv("readability-words-" + stamp() + ".csv", wordsCsv(r))}>
                <Svg d={ICON_DOWNLOAD} />
                Words .csv
              </button>
              <button type="button" className={btn} style={borderStyle} onClick={() => saveJson("readability-" + stamp() + ".json", buildJson(r, target))}>
                <Svg d={ICON_DOWNLOAD} />
                All .json
              </button>
              {canShare ? (
                <button type="button" className={btn} style={borderStyle} onClick={share}>
                  <Svg d={ICON_SHARE} />
                  Share summary
                </button>
              ) : null}
              <button type="button" className={btn} style={borderStyle} onClick={resetAll}>
                <Svg d={ICON_RESET} />
                Reset all
              </button>
            </div>

            <div className="flex flex-wrap gap-2" role="group" aria-label="Result views">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className="chip"
                  aria-pressed={tab === t.id}
                  style={tab === t.id ? activeStyle : borderStyle}
                  onClick={() => setTab(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {tab === "overview" ? (
              <div className="space-y-5">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left opacity-70">
                        <th className="py-1 pr-3 font-medium">Score</th>
                        <th className="py-1 pr-3 font-medium">Result</th>
                        <th className="py-1 pr-3 font-medium">What it means</th>
                        <th className="py-1 font-medium">
                          <span className="sr-only">Copy</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {r.scores.map((row) => (
                        <tr key={row.id} className="border-t" style={borderStyle}>
                          <td className="py-2 pr-3 font-medium">{row.name}</td>
                          <td className="py-2 pr-3 whitespace-nowrap">{row.display}</td>
                          <td className="py-2 pr-3 opacity-80">{row.meaning}</td>
                          <td className="py-2">
                            <button
                              type="button"
                              className="btn-ghost"
                              aria-label={"Copy " + row.name}
                              onClick={() => doCopy(row.name + ": " + row.display + " (" + row.meaning + ")", row.name)}
                            >
                              <Svg d={ICON_COPY} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <Stat label="Words" value={fmt(r.words)} />
                  <Stat label="Sentences" value={fmt(r.sentences)} />
                  <Stat label="Paragraphs" value={fmt(r.paragraphs)} />
                  <Stat label="Characters" value={fmt(r.characters)} />
                  <Stat label="Words per sentence" value={r.wordsPerSentence.toFixed(1)} />
                  <Stat label="Syllables per word" value={r.syllablesPerWord.toFixed(2)} />
                  <Stat label="Words with 3+ syllables" value={r.complexPercent.toFixed(1) + "%"} />
                  <Stat label={"Sentences over " + r.longLimit + " words"} value={fmt(r.longSentences)} />
                  <Stat label="Reading time" value={formatDuration(r.readingSeconds)} />
                  <Stat label="Speaking time" value={formatDuration(r.speakingSeconds)} />
                  <Stat label="Adverbs (-ly)" value={fmt(r.adverbs)} />
                  <Stat label="Possible passive (approx.)" value={fmt(r.passiveSentences)} />
                </div>

                <div>
                  <p className="mb-2 text-sm font-medium">Sentence lengths</p>
                  <div className="space-y-2">
                    {r.lengthBuckets.map((b) => (
                      <div key={b.label} className="flex items-center gap-2">
                        <span className="w-44 shrink-0 text-xs opacity-80">{b.label}</span>
                        <div className="h-2 flex-1 rounded-full" style={{ background: "rgba(128,128,128,0.25)" }}>
                          <div className="h-2 rounded-full" style={{ width: Math.round((b.count / maxBucket) * 100) + "%", background: "rgb(34,197,94)" }} />
                        </div>
                        <span className="w-10 text-right text-xs">{b.count}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium">What to fix first</p>
                    <button type="button" className={btn} style={borderStyle} onClick={() => doCopy(tips.join("\n"), "Tips")}>
                      <Svg d={ICON_COPY} />
                      Copy tips
                    </button>
                  </div>
                  <ul className="list-disc space-y-1 pl-5 text-sm">
                    {tips.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : null}

            {tab === "sentences" ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Check checked={onlyLong} onChange={setOnlyLong} label={"Only show sentences over " + r.longLimit + " words"} />
                  <p className="text-xs opacity-70">
                    Showing {fmt(shown.length)} of {fmt(filtered.length)}. Exports include all sentences.
                  </p>
                </div>
                {shown.length === 0 ? (
                  <p className="text-sm text-green-600">No sentences are over {r.longLimit} words. Nice.</p>
                ) : (
                  <ul className="space-y-2">
                    {shown.map((s) => (
                      <li
                        key={s.index}
                        className="rounded-lg p-3 text-sm"
                        style={{ background: levelTint(s.level), borderLeft: "4px solid " + levelColor(s.level) }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs opacity-70">
                            #{s.index} - {s.words} words - {levelLabel(s.level)}
                          </span>
                          <button
                            type="button"
                            className="btn-ghost"
                            aria-label={"Copy sentence " + s.index}
                            onClick={() => doCopy(s.text, "Sentence")}
                          >
                            <Svg d={ICON_COPY} />
                          </button>
                        </div>
                        <p className="mt-1">{s.text}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : null}

            {tab === "words" ? (
              <div className="space-y-5">
                <div>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium">
                      Hard words (3+ syllables): {fmt(r.hardUnique)} different
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className={btn}
                        style={borderStyle}
                        disabled={r.hardWords.length === 0}
                        onClick={() => doCopy(r.hardWords.map((w) => w.word).join(", "), "Word list")}
                      >
                        <Svg d={ICON_COPY} />
                        Copy list
                      </button>
                      <button
                        type="button"
                        className={btn}
                        style={borderStyle}
                        disabled={r.hardWords.length === 0}
                        onClick={() => saveCsv("hard-words-" + stamp() + ".csv", wordsCsv(r))}
                      >
                        <Svg d={ICON_DOWNLOAD} />
                        .csv
                      </button>
                    </div>
                  </div>
                  {r.hardWords.length === 0 ? (
                    <p className="text-sm text-green-600">No hard words found.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="text-left opacity-70">
                            <th className="py-1 pr-3 font-medium">Word</th>
                            <th className="py-1 pr-3 font-medium">Syllables</th>
                            <th className="py-1 pr-3 font-medium">Used</th>
                            <th className="py-1 pr-3 font-medium">Plainer option</th>
                            <th className="py-1 font-medium">
                              <span className="sr-only">Copy</span>
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {r.hardWords.map((w) => (
                            <tr key={w.word} className="border-t" style={borderStyle}>
                              <td className="py-1.5 pr-3 font-medium">{w.word}</td>
                              <td className="py-1.5 pr-3">{w.syllables}</td>
                              <td className="py-1.5 pr-3">{w.count}</td>
                              <td className="py-1.5 pr-3 opacity-80">{w.plain.length > 0 ? w.plain : "-"}</td>
                              <td className="py-1.5">
                                <button type="button" className="btn-ghost" aria-label={"Copy " + w.word} onClick={() => doCopy(w.word, "Word")}>
                                  <Svg d={ICON_COPY} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div>
                  <p className="mb-2 text-sm font-medium">Plainer word ideas</p>
                  {r.plainWords.length === 0 ? (
                    <p className="text-sm opacity-70">None of the words in our short list were found.</p>
                  ) : (
                    <ul className="grid gap-2 sm:grid-cols-2">
                      {r.plainWords.map((w) => (
                        <li key={w.word} className="flex items-center justify-between gap-2 rounded-lg border p-2 text-sm" style={borderStyle}>
                          <span>
                            <span className="font-medium">{w.word}</span> to <span className="font-medium">{w.plain}</span>
                            <span className="opacity-60"> (x{w.count})</span>
                          </span>
                          <button type="button" className="btn-ghost" aria-label={"Copy " + w.plain} onClick={() => doCopy(w.plain, "Suggestion")}>
                            <Svg d={ICON_COPY} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div>
                  <p className="mb-2 text-sm font-medium">Wordy phrases</p>
                  {r.wordyPhrases.length === 0 ? (
                    <p className="text-sm opacity-70">No wordy phrases from our list were found.</p>
                  ) : (
                    <ul className="grid gap-2 sm:grid-cols-2">
                      {r.wordyPhrases.map((p) => (
                        <li key={p.phrase} className="flex items-center justify-between gap-2 rounded-lg border p-2 text-sm" style={borderStyle}>
                          <span>
                            <span className="font-medium">{p.phrase}</span> to <span className="font-medium">{p.plain}</span>
                            <span className="opacity-60"> (x{p.count})</span>
                          </span>
                          <button type="button" className="btn-ghost" aria-label={"Copy " + p.plain} onClick={() => doCopy(p.plain, "Suggestion")}>
                            <Svg d={ICON_COPY} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <p className="text-xs opacity-70">
                  Passive voice and adverb counts are approximate and can flag words like "excited" or "family" by mistake.
                </p>
              </div>
            ) : null}
          </>
        )}
      </div>

      <p className="min-h-5 text-sm" role="status" aria-live="polite">
        {notice.text.length > 0 ? (
          <span className={notice.bad ? "text-red-600" : "text-green-600"}>{notice.text}</span>
        ) : null}
      </p>
    </div>
  );
}
