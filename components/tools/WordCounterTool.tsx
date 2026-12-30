"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, CSSProperties } from "react";
import {
  buttonClass,
  cardClass,
  textareaClass,
  useCopy,
} from "@/components/tools/shared";
import {
  LIMITS,
  MAX_PHRASES,
  MAX_TEXT_CHARS,
  analyseText,
  checkFile,
  clearSavedText,
  formatDuration,
  keywordDensity,
  limitText,
  meterState,
  progressPercent,
  readAutosaveFlag,
  readSavedText,
  readability,
  tokenize,
  writeAutosaveFlag,
  writeSavedText,
} from "@/lib/word-counter-extra";
import type { BaseStats, PhraseRow, Readability } from "@/lib/word-counter-extra";
import {
  EXAMPLE_TEXT,
  WC_TEXT,
  bandLabel,
  cutNotice,
  densityTabLabel,
  fileLoaded,
  meterLabel,
  overBy,
  targetProgress,
  usedOfLimit,
  utf16Note,
  wordsInSentence,
} from "@/lib/word-counter-text";

const SIZES: number[] = [1, 2, 3];
const UNDO_MS = 10000;
const PREVIEW_CHARS = 220;
const BUTTON = buttonClass + " min-h-11";
const FIELD =
  "min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100";
const PANEL =
  "rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-950";
const MUTED = "text-xs text-slate-500 dark:text-slate-400";
const HEADING = "text-sm font-semibold text-slate-900 dark:text-slate-100";

function num(value: number): string {
  return value.toLocaleString("en-US");
}

function barStyle(percent: number): CSSProperties {
  return { width: Math.min(100, Math.max(0, percent)) + "%" };
}

function barColour(status: string): string {
  if (status === "over") return "bg-red-500";
  if (status === "near") return "bg-amber-500";
  return "bg-emerald-500";
}

function clip(text: string, max: number): string {
  if (text.length <= max) return text;
  const head = text.slice(0, max);
  const last = head.charCodeAt(head.length - 1);
  const safe = last >= 0xd800 && last <= 0xdbff ? head.slice(0, head.length - 1) : head;
  return safe + "\u2026";
}

function StatCard({ value, label }: { value: string; label: string }) {
  return (
    <div className={PANEL + " text-center"}>
      <div className="break-words text-xl font-bold text-slate-900 dark:text-slate-100">{value}</div>
      <div className={MUTED}>{label}</div>
    </div>
  );
}

function buildReport(
  stats: BaseStats,
  read: Readability,
  rows: PhraseRow[],
  size: number,
  targetNum: number
): string {
  const lines: string[] = [];
  lines.push(WC_TEXT.reportTitle);
  lines.push("");
  lines.push(WC_TEXT.words + ": " + num(stats.words));
  lines.push(WC_TEXT.characters + ": " + num(stats.chars));
  lines.push(WC_TEXT.charsNoSpaces + ": " + num(stats.charsNoSpaces));
  lines.push(WC_TEXT.sentences + ": " + num(stats.sentences));
  lines.push(WC_TEXT.paragraphs + ": " + num(stats.paragraphs));
  lines.push(WC_TEXT.readingTime + ": " + formatDuration(stats.readingSeconds));
  lines.push(WC_TEXT.speakingTime + ": " + formatDuration(stats.speakingSeconds));
  lines.push(WC_TEXT.avgWords + ": " + stats.avgWordsPerSentence);
  if (read.applies) {
    lines.push(WC_TEXT.readabilityEase + ": " + read.ease + " (" + bandLabel(read.band) + ")");
    lines.push(WC_TEXT.readabilityGrade + ": " + read.grade);
  }
  if (stats.longest.words > 0) {
    lines.push(WC_TEXT.longestHeading + ": " + wordsInSentence(stats.longest.words));
  }
  if (targetNum > 0) {
    lines.push(
      WC_TEXT.targetHeading + ": " +
        targetProgress(num(stats.words), num(targetNum), progressPercent(stats.words, targetNum))
    );
  }
  if (rows.length > 0) {
    lines.push("");
    lines.push(WC_TEXT.densityHeading + " (" + densityTabLabel(size) + ")");
    rows.forEach((row) => {
      lines.push(row.phrase + ": " + row.count + " (" + row.percent + "%)");
    });
  }
  return lines.join("\n") + "\n";
}

export function WordCounterTool() {
  const [text, setText] = useState("");
  const [cut, setCut] = useState(false);
  const [notice, setNotice] = useState("");
  const [undoText, setUndoText] = useState("");
  const [fileError, setFileError] = useState("");
  const [size, setSize] = useState(1);
  const [skipStop, setSkipStop] = useState(true);
  const [target, setTarget] = useState("");
  const [autosave, setAutosave] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");
  const [ready, setReady] = useState(false);
  const { copied, copy } = useCopy();
  const { copied: reportCopied, copy: copyReport } = useCopy();
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const deferred = useDeferredValue(text);
  const inSync = deferred === text;
  const stats = useMemo(() => analyseText(deferred), [deferred]);
  const tokens = useMemo(() => tokenize(deferred), [deferred]);
  const rows = useMemo(
    () => keywordDensity(tokens, size, skipStop, MAX_PHRASES),
    [tokens, size, skipStop]
  );
  const read = useMemo(
    () => readability(deferred, tokens, stats.sentences),
    [deferred, tokens, stats.sentences]
  );

  const parsedTarget = parseInt(target, 10);
  const targetNum = Number.isFinite(parsedTarget) && parsedTarget > 0 ? parsedTarget : 0;
  const targetPercent = progressPercent(stats.words, targetNum);
  const report = buildReport(stats, read, rows, size, targetNum);

  useEffect(() => {
    if (readAutosaveFlag()) {
      const saved = readSavedText();
      setAutosave(true);
      if (saved !== "") setText(limitText(saved).text);
    }
    setReady(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!ready) return undefined;
    if (!autosave) return undefined;
    if (!writeSavedText(text)) {
      writeAutosaveFlag(false);
      setAutosave(false);
      setSaveMsg(WC_TEXT.saveFailed);
    }
    return undefined;
  }, [ready, autosave, text]);

  useEffect(() => {
    if (notice === "" && undoText === "") return undefined;
    const id = window.setTimeout(() => {
      setNotice("");
      setUndoText("");
    }, UNDO_MS);
    return () => window.clearTimeout(id);
  }, [notice, undoText]);

  function onInput(value: string) {
    const lim = limitText(value);
    setText(lim.text);
    setCut(lim.cut);
    setNotice("");
    setUndoText("");
    setFileError("");
  }

  function loadExample() {
    setText(EXAMPLE_TEXT);
    setCut(false);
    setNotice("");
    setUndoText("");
    setFileError("");
  }

  function clearAll() {
    if (text === "") return;
    setUndoText(text);
    setText("");
    setCut(false);
    setFileError("");
    setNotice(WC_TEXT.clearedNotice);
  }

  function undoClear() {
    if (undoText === "") return;
    setText(undoText);
    setUndoText("");
    setNotice(WC_TEXT.restoredNotice);
  }

  function onFile(e: ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const file = input.files ? input.files[0] : undefined;
    input.value = "";
    if (!file) return;
    setFileError("");
    const problem = checkFile(file.name, file.size);
    if (problem === "type") {
      setFileError(WC_TEXT.fileTypeError);
      return;
    }
    if (problem === "size") {
      setFileError(WC_TEXT.fileSizeError);
      return;
    }
    const previous = text;
    const reader = new FileReader();
    reader.onload = () => {
      const raw = typeof reader.result === "string" ? reader.result : "";
      const lim = limitText(raw.replace(/^\uFEFF/, ""));
      setUndoText(previous);
      setText(lim.text);
      setCut(lim.cut);
      setNotice(fileLoaded(file.name));
    };
    reader.onerror = () => setFileError(WC_TEXT.fileReadError);
    reader.readAsText(file);
  }

  function jumpToLongest() {
    const el = areaRef.current;
    if (!el) return;
    if (!inSync) return;
    const span = stats.longest;
    if (span.words < 1) return;
    el.focus();
    el.setSelectionRange(span.start, span.end);
    const ratio = text.length > 0 ? span.start / text.length : 0;
    el.scrollTop = Math.max(0, ratio * el.scrollHeight - el.clientHeight / 2);
  }

  function toggleAutosave(next: boolean) {
    if (next) {
      if (writeSavedText(text)) {
        writeAutosaveFlag(true);
        setAutosave(true);
        setSaveMsg("");
      } else {
        setSaveMsg(WC_TEXT.saveFailed);
      }
    } else {
      writeAutosaveFlag(false);
      clearSavedText();
      setAutosave(false);
      setSaveMsg("");
    }
  }

  function deleteSaved() {
    clearSavedText();
    writeAutosaveFlag(false);
    setAutosave(false);
    setSaveMsg(WC_TEXT.saveDeleted);
  }

  function downloadReport() {
    try {
      const blob = new Blob([report], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = WC_TEXT.reportFileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      /* the browser blocked the download, and Copy report still works */
    }
  }

  const hasText = text !== "";
  const showUtf16 = hasText && stats.utf16 !== stats.chars;

  return (
    <div className="space-y-6">
      <section className={cardClass} aria-label={WC_TEXT.inputAria}>
        <div className="mb-2 flex items-center justify-between gap-2">
          <label htmlFor="word-input" className={HEADING}>
            {WC_TEXT.inputLabel}
          </label>
          <span className={MUTED}>
            {num(stats.chars)} {WC_TEXT.charactersSuffix}
          </span>
        </div>
        <textarea
          id="word-input"
          ref={areaRef}
          value={text}
          onChange={(e) => onInput(e.target.value)}
          placeholder={WC_TEXT.placeholder}
          className={`${textareaClass} h-48 resize-y`}
        />
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className="chip">{WC_TEXT.limitBadge}</span>
        </div>
        <p className={"mt-2 " + MUTED}>{WC_TEXT.privacyNote}</p>

        <div className="mt-3 flex flex-wrap gap-2">
          {hasText ? null : (
            <button type="button" className={BUTTON} onClick={loadExample}>
              {WC_TEXT.loadExample}
            </button>
          )}
          <button type="button" className={BUTTON} onClick={clearAll} disabled={!hasText}>
            {WC_TEXT.clear}
          </button>
          {undoText !== "" ? (
            <button type="button" className={BUTTON} onClick={undoClear}>
              {WC_TEXT.undo}
            </button>
          ) : null}
          <button type="button" className={BUTTON} onClick={() => void copy(text)} disabled={!hasText}>
            {copied ? WC_TEXT.copied : WC_TEXT.copyText}
          </button>
          <button type="button" className={BUTTON} onClick={() => fileRef.current?.click()}>
            {WC_TEXT.upload}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".txt,.md,text/plain,text/markdown"
            className="hidden"
            aria-label={WC_TEXT.uploadAria}
            onChange={onFile}
          />
        </div>

        <p role="status" aria-live="polite" className="mt-3 min-h-5 text-sm text-slate-700 dark:text-slate-300">
          {notice}
        </p>
        {fileError !== "" ? (
          <p role="alert" className="mt-1 text-sm text-red-700 dark:text-red-400">
            {fileError}
          </p>
        ) : null}
        {cut ? (
          <p role="alert" className="mt-1 text-sm text-amber-700 dark:text-amber-400">
            {cutNotice(num(MAX_TEXT_CHARS))}
          </p>
        ) : null}
      </section>

      <section className={`${cardClass} space-y-4`} aria-label={WC_TEXT.statsAria}>
        <h2 className={HEADING}>{WC_TEXT.statsHeading}</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard value={num(stats.words)} label={WC_TEXT.words} />
          <StatCard value={num(stats.chars)} label={WC_TEXT.characters} />
          <StatCard value={num(stats.charsNoSpaces)} label={WC_TEXT.charsNoSpaces} />
          <StatCard value={num(stats.sentences)} label={WC_TEXT.sentences} />
          <StatCard value={num(stats.paragraphs)} label={WC_TEXT.paragraphs} />
          <StatCard value={formatDuration(stats.readingSeconds)} label={WC_TEXT.readingTime} />
          <StatCard value={formatDuration(stats.speakingSeconds)} label={WC_TEXT.speakingTime} />
          <StatCard value={String(stats.avgWordsPerSentence)} label={WC_TEXT.avgWords} />
        </div>
        <p className={MUTED}>{WC_TEXT.timeNote}</p>
        {showUtf16 ? <p className={MUTED}>{utf16Note(num(stats.utf16))}</p> : null}
        {hasText && !stats.exact ? <p className={MUTED}>{WC_TEXT.fallbackNote}</p> : null}
      </section>

      <section className={`${cardClass} space-y-3`} aria-label={WC_TEXT.readabilityHeading}>
        <h2 className={HEADING}>{WC_TEXT.readabilityHeading}</h2>
        {read.applies ? (
          <div className="grid grid-cols-2 gap-3">
            <StatCard value={read.ease + " (" + bandLabel(read.band) + ")"} label={WC_TEXT.readabilityEase} />
            <StatCard value={String(read.grade)} label={WC_TEXT.readabilityGrade} />
          </div>
        ) : (
          <p className="text-sm text-slate-600 dark:text-slate-400">{WC_TEXT.readabilityHidden}</p>
        )}
        <p className={MUTED}>{WC_TEXT.readabilityNote}</p>

        <h3 className={HEADING}>{WC_TEXT.longestHeading}</h3>
        {stats.longest.words > 0 ? (
          <div className={PANEL}>
            <p className="break-words text-sm text-slate-800 dark:text-slate-200">
              {clip(stats.longest.text, PREVIEW_CHARS)}
            </p>
            <p className={"mt-2 " + MUTED}>{wordsInSentence(stats.longest.words)}</p>
            <button type="button" className={BUTTON + " mt-2"} onClick={jumpToLongest} disabled={!inSync}>
              {WC_TEXT.longestJump}
            </button>
          </div>
        ) : (
          <p className="text-sm text-slate-600 dark:text-slate-400">{WC_TEXT.longestNone}</p>
        )}
      </section>

      <section className={`${cardClass} space-y-3`} aria-label={WC_TEXT.densityAria}>
        <h2 className={HEADING}>{WC_TEXT.densityHeading}</h2>
        <div className="flex flex-wrap gap-2">
          {SIZES.map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={size === n}
              className={BUTTON + (size === n ? " ring-2 ring-slate-900 dark:ring-slate-100" : "")}
              onClick={() => setSize(n)}
            >
              {densityTabLabel(n)}
            </button>
          ))}
        </div>
        <label className="flex min-h-11 items-center gap-2 text-sm text-slate-800 dark:text-slate-200">
          <input
            type="checkbox"
            checked={skipStop}
            onChange={(e) => setSkipStop(e.target.checked)}
            className="h-5 w-5"
          />
          {WC_TEXT.densitySkip}
        </label>
        {rows.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400">
                  <th scope="col" className="py-2 pr-3 font-semibold">{WC_TEXT.densityPhrase}</th>
                  <th scope="col" className="py-2 pr-3 font-semibold">{WC_TEXT.densityCount}</th>
                  <th scope="col" className="py-2 font-semibold">{WC_TEXT.densityShare}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.phrase} className="border-b border-slate-100 dark:border-slate-800">
                    <td className="break-words py-2 pr-3 text-slate-900 dark:text-slate-100">{row.phrase}</td>
                    <td className="py-2 pr-3 text-slate-800 dark:text-slate-200">{row.count}</td>
                    <td className="py-2 text-slate-800 dark:text-slate-200">{row.percent}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-slate-600 dark:text-slate-400">{WC_TEXT.densityEmpty}</p>
        )}
        <p className={MUTED}>{WC_TEXT.densityNote}</p>
      </section>

      <section className={`${cardClass} space-y-3`} aria-label={WC_TEXT.metersHeading}>
        <h2 className={HEADING}>{WC_TEXT.metersHeading}</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {LIMITS.map((def) => {
            const m = meterState(stats.chars, def.limit);
            const label = meterLabel(def.key);
            let status = WC_TEXT.statusOk;
            if (m.status === "over") {
              status = overBy(num(m.over));
            } else if (m.status === "near") {
              status = WC_TEXT.statusNear;
            }
            return (
              <div key={def.key} className={PANEL}>
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="font-medium text-slate-900 dark:text-slate-100">{label}</span>
                  <span className="text-slate-600 dark:text-slate-400">
                    {usedOfLimit(num(m.used), num(m.limit))}
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label={label}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.min(100, m.percent)}
                  className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"
                >
                  <div className={"h-full " + barColour(m.status)} style={barStyle(m.percent)} />
                </div>
                <p className={"mt-1 " + MUTED}>{status}</p>
              </div>
            );
          })}
        </div>
        <p className={MUTED}>{WC_TEXT.metersNote}</p>
      </section>

      <section className={`${cardClass} space-y-3`} aria-label={WC_TEXT.targetHeading}>
        <h2 className={HEADING}>{WC_TEXT.targetHeading}</h2>
        <label htmlFor="word-target" className="text-sm text-slate-800 dark:text-slate-200">
          {WC_TEXT.targetLabel}
        </label>
        <input
          id="word-target"
          type="text"
          inputMode="numeric"
          value={target}
          onChange={(e) => setTarget(e.target.value.replace(/\D/g, "").slice(0, 7))}
          placeholder={WC_TEXT.targetPlaceholder}
          className={FIELD}
        />
        {targetNum > 0 ? (
          <div>
            <div
              role="progressbar"
              aria-label={WC_TEXT.targetHeading}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={targetPercent}
              className="h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"
            >
              <div
                className={"h-full " + (stats.words >= targetNum ? "bg-emerald-500" : "bg-sky-500")}
                style={barStyle(targetPercent)}
              />
            </div>
            <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
              {targetProgress(num(stats.words), num(targetNum), targetPercent)}
              {stats.words >= targetNum ? " - " + WC_TEXT.targetReached : ""}
            </p>
          </div>
        ) : null}
      </section>

      <section className={`${cardClass} space-y-3`} aria-label={WC_TEXT.saveHeading}>
        <h2 className={HEADING}>{WC_TEXT.saveHeading}</h2>
        <label className="flex min-h-11 items-center gap-2 text-sm text-slate-800 dark:text-slate-200">
          <input
            type="checkbox"
            checked={autosave}
            onChange={(e) => toggleAutosave(e.target.checked)}
            className="h-5 w-5"
          />
          {WC_TEXT.saveLabel}
        </label>
        <p className={MUTED}>{WC_TEXT.saveHint}</p>
        <button type="button" className={BUTTON} onClick={deleteSaved}>
          {WC_TEXT.saveDelete}
        </button>
        {saveMsg !== "" ? (
          <p role="status" className="text-sm text-slate-700 dark:text-slate-300">
            {saveMsg}
          </p>
        ) : null}
      </section>

      <section className={`${cardClass} space-y-3`} aria-label={WC_TEXT.reportHeading}>
        <h2 className={HEADING}>{WC_TEXT.reportHeading}</h2>
        {hasText ? null : (
          <p className="text-sm text-slate-600 dark:text-slate-400">{WC_TEXT.reportEmpty}</p>
        )}
        <div className="flex flex-wrap gap-2">
          <button type="button" className={BUTTON} onClick={() => void copyReport(report)} disabled={!hasText}>
            {reportCopied ? WC_TEXT.reportCopied : WC_TEXT.reportCopy}
          </button>
          <button type="button" className={BUTTON} onClick={downloadReport} disabled={!hasText}>
            {WC_TEXT.reportDownload}
          </button>
        </div>
      </section>
    </div>
  );
}

export default WordCounterTool;
