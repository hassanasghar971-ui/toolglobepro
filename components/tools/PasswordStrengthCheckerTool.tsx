"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  EXAMPLE_LIST,
  EXAMPLE_PASSWORDS,
  MAX_LENGTH,
  MAX_LIST_CHARS,
  SCENARIOS,
  analyse,
  analyseList,
  checkBreaches,
  durationOf,
  loadSettings,
  log2Seconds,
  saveSettings,
  tipsFor,
} from "../../lib/password-check-engine";
import { PW_TEXT as T } from "../../lib/password-check-text";

const BTN = "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const amberStyle = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const redStyle = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };
const SCORE_COLORS = [
  "rgba(239,68,68,0.9)",
  "rgba(249,115,22,0.9)",
  "rgba(245,158,11,0.9)",
  "rgba(132,204,22,0.9)",
  "rgba(34,197,94,0.9)",
];

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the older method */
  }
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

function saveText(filename: string, text: string) {
  const blob = new Blob(["\uFEFF" + text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(function () {
    URL.revokeObjectURL(url);
  }, 4000);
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

function Btn(props: { label: string; kind: string; disabled?: boolean; onClick: () => void }) {
  const cls = props.kind === "primary" ? "btn-primary" : props.kind === "ghost" ? "btn-ghost" : "btn-secondary";
  return (
    <button type="button" className={cls + " " + BTN} disabled={props.disabled === true} onClick={props.onClick}>
      {props.label}
    </button>
  );
}

function Stat(props: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-3" style={borderStyle}>
      <div className="text-xs opacity-70">{props.label}</div>
      <div className="mt-1 text-lg font-semibold">{props.value}</div>
    </div>
  );
}

export default function PasswordStrengthCheckerTool() {
  const [tab, setTab] = useState("single");
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [listText, setListText] = useState("");
  const [batch, setBatch] = useState(() => analyseList(""));
  const [notice, setNotice] = useState("");
  const [noticeBad, setNoticeBad] = useState(false);
  const [breach, setBreach] = useState({ status: "idle", count: 0 });
  const [exampleIdx, setExampleIdx] = useState(0);
  const [armed, setArmed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);
  const breachRun = useRef(0);

  const analysis = useMemo(() => analyse(pw), [pw]);

  useEffect(() => {
    const s = loadSettings();
    setTab(s.tab);
    setCanShare(typeof navigator.share === "function");
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) {
      return undefined;
    }
    saveSettings({ tab });
    return undefined;
  }, [tab, loaded]);

  useEffect(() => {
    breachRun.current += 1;
    setBreach({ status: "idle", count: 0 });
    return undefined;
  }, [pw]);

  useEffect(() => {
    return () => {
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
      breachRun.current += 1;
    };
  }, []);

  function flash(message: string, bad?: boolean) {
    setNotice(message);
    setNoticeBad(bad === true);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(function () {
      setNotice("");
    }, 4200);
  }

  async function onBreach() {
    if (pw.length === 0) {
      flash(T.needPassword, true);
      return;
    }
    breachRun.current += 1;
    const run = breachRun.current;
    setBreach({ status: "busy", count: 0 });
    const result = await checkBreaches(pw);
    if (run !== breachRun.current) {
      return;
    }
    if (!result.ok) {
      setBreach({ status: "failed", count: 0 });
      return;
    }
    setBreach({ status: result.count > 0 ? "found" : "clean", count: result.count });
  }

  async function onPasteOne() {
    try {
      const text = await navigator.clipboard.readText();
      const first = (text.split(/\r?\n/)[0] ?? "").slice(0, MAX_LENGTH);
      if (first.length === 0) {
        flash(T.clipboardEmpty, true);
        return;
      }
      setPw(first);
    } catch {
      flash(T.pasteBlocked, true);
    }
  }

  async function onPasteList() {
    try {
      const text = await navigator.clipboard.readText();
      if (text.length === 0) {
        flash(T.clipboardEmpty, true);
        return;
      }
      setListText(text.slice(0, MAX_LIST_CHARS));
    } catch {
      flash(T.pasteBlocked, true);
    }
  }

  function onExample() {
    const next = EXAMPLE_PASSWORDS[exampleIdx % EXAMPLE_PASSWORDS.length] ?? "";
    setPw(next);
    setShow(true);
    setExampleIdx(exampleIdx + 1);
    flash(T.exampleLoaded);
  }

  function onCheckList() {
    if (listText.trim().length === 0) {
      flash(T.listEmpty, true);
      return;
    }
    const result = analyseList(listText);
    setBatch(result);
    flash(T.listDone(result.rows.length));
  }

  function singleReport() {
    if (analysis.empty) {
      return "";
    }
    const level = T.levels[analysis.score] ?? "";
    const lines = [] as string[];
    lines.push(T.reportTitle);
    lines.push(T.reportNote);
    lines.push("");
    lines.push(T.strengthLine(level));
    lines.push(T.lenLine(analysis.length));
    lines.push(T.bitsLine(Math.round(analysis.bits)));
    lines.push("");
    lines.push(T.crackHeading + ":");
    SCENARIOS.forEach((s) => {
      const d = durationOf(log2Seconds(analysis.bits, s.rate));
      lines.push("- " + T.scenarioLabel(s.id) + ": " + T.duration(d.unit, d.value));
    });
    const seen = [] as string[];
    analysis.pieces.forEach((p) => {
      if (p.kind !== "random" && !seen.includes(p.kind)) {
        seen.push(p.kind);
      }
    });
    if (seen.length > 0) {
      lines.push("");
      lines.push(T.noticedLine);
      seen.forEach((k) => {
        lines.push("- " + T.kindLabel(k));
      });
    }
    const tips = tipsFor(analysis);
    if (tips.length > 0) {
      lines.push("");
      lines.push(T.tipsLine);
      tips.forEach((id) => {
        lines.push("- " + T.tip(id));
      });
    }
    lines.push("");
    lines.push(T.reportFooter);
    return lines.join("\n");
  }

  function listReport() {
    if (!batch.ran) {
      return "";
    }
    const lines = [] as string[];
    lines.push(T.reportListTitle);
    lines.push(T.reportNote);
    lines.push("");
    T.levels.forEach((label, k) => {
      lines.push(T.countLine(label, batch.counts[k] ?? 0));
    });
    lines.push("");
    batch.rows.forEach((r) => {
      lines.push(T.reportRow(r.line, T.levels[r.score] ?? "", Math.round(r.bits), r.length));
    });
    if (batch.tooLong > 0) {
      lines.push("");
      lines.push(T.skippedTooLong(batch.tooLong));
    }
    if (batch.beyond > 0) {
      lines.push("");
      lines.push(T.skippedBeyond(batch.beyond));
    }
    lines.push("");
    lines.push(T.reportFooter);
    return lines.join("\n");
  }

  function currentReport() {
    return tab === "single" ? singleReport() : listReport();
  }

  async function onCopy() {
    const text = currentReport();
    if (text === "") {
      flash(T.noResult, true);
      return;
    }
    const ok = await copyText(text);
    flash(ok ? T.copied : T.copyFailed, !ok);
  }

  function onDownload() {
    const text = currentReport();
    if (text === "") {
      flash(T.noResult, true);
      return;
    }
    saveText(T.fileName(tab), text);
    flash(T.saved);
  }

  async function onShare() {
    const text = currentReport();
    if (text === "") {
      flash(T.noResult, true);
      return;
    }
    try {
      await navigator.share({ title: T.reportTitle, text: text });
    } catch {
      return;
    }
  }

  function onReset() {
    if (!armed) {
      setArmed(true);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(function () {
        setArmed(false);
      }, 5000);
      flash(T.resetArm);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    setPw("");
    setShow(false);
    setListText("");
    setBatch(analyseList(""));
    setExampleIdx(0);
    flash(T.resetDone);
  }

  const level = T.levels[analysis.score] ?? "";
  const color = SCORE_COLORS[analysis.score] ?? "";
  const tips = tipsFor(analysis);
  const headline =
    tab === "single"
      ? analysis.empty
        ? T.barEmpty
        : T.barText(level, Math.round(analysis.bits))
      : batch.ran
        ? T.barList(batch.rows.length)
        : T.barEmpty;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {T.tabs.map((t) => (
          <Chip key={t.id} label={t.label} active={tab === t.id} onClick={() => setTab(t.id)} />
        ))}
      </div>

      {tab === "single" ? (
        <>
          <div className="card space-y-3 p-4">
            <label htmlFor="pw-input" className="block text-sm font-medium">
              {T.inputLabel}
            </label>
            <input
              id="pw-input"
              className="input w-full font-mono"
              dir="ltr"
              type={show ? "text" : "password"}
              value={pw}
              maxLength={MAX_LENGTH}
              autoComplete="new-password"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              placeholder={T.inputPlaceholder}
              onChange={(e) => setPw(e.target.value)}
            />
            <div className="flex flex-wrap gap-2">
              <Btn label={show ? T.hide : T.show} kind="secondary" onClick={() => setShow(!show)} />
              <Btn
                label={T.paste}
                kind="secondary"
                onClick={() => {
                  void onPasteOne();
                }}
              />
              <Btn label={T.example} kind="secondary" onClick={onExample} />
              <Btn label={T.clear} kind="ghost" disabled={pw.length === 0} onClick={() => setPw("")} />
            </div>
            <p className="text-xs opacity-80">{T.privacyLine}</p>
          </div>

          <div className="card space-y-4 p-4">
            {analysis.empty ? (
              <p className="text-sm opacity-80">{T.emptyHint}</p>
            ) : (
              <>
                <div>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="text-2xl font-bold">{level}</div>
                    <div className="text-sm opacity-80">{T.bitsLine(Math.round(analysis.bits))}</div>
                  </div>
                  <div
                    className="mt-2 flex gap-1"
                    role="progressbar"
                    aria-label={T.meterLabel}
                    aria-valuemin={0}
                    aria-valuemax={4}
                    aria-valuenow={analysis.score}
                  >
                    {[0, 1, 2, 3, 4].map((k) => (
                      <div
                        key={k}
                        className="h-3 flex-1 rounded"
                        style={{ background: k <= analysis.score ? color : "rgba(128,128,128,0.25)" }}
                      />
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <Stat label={T.statLength} value={String(analysis.length)} />
                  <Stat label={T.statTypes} value={T.typesText(analysis.types)} />
                  <Stat label={T.statBits} value={String(Math.round(analysis.bits))} />
                </div>

                {analysis.tooLong ? (
                  <div role="alert" className="rounded-lg border p-3 text-sm" style={amberStyle}>
                    {T.truncatedNote}
                  </div>
                ) : null}

                <div>
                  <h3 className="text-sm font-semibold">{T.crackHeading}</h3>
                  <p className="mt-1 text-xs opacity-80">{T.crackIntro}</p>
                  <ul className="mt-2 space-y-2">
                    {SCENARIOS.map((s) => {
                      const d = durationOf(log2Seconds(analysis.bits, s.rate));
                      return (
                        <li
                          key={s.id}
                          className="flex flex-wrap items-start justify-between gap-2 rounded-lg border p-3 text-sm"
                          style={borderStyle}
                        >
                          <div>
                            <div className="font-medium">{T.scenarioLabel(s.id)}</div>
                            <div className="text-xs opacity-70">{T.scenarioNote(s.id)}</div>
                          </div>
                          <div className="font-semibold">{T.duration(d.unit, d.value)}</div>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div>
                  <h3 className="text-sm font-semibold">{T.patternsHeading}</h3>
                  <ul className="mt-2 space-y-2 text-sm">
                    {analysis.pieces.map((p, i) => (
                      <li key={i} className="flex flex-wrap items-center gap-2">
                        <span className="chip" style={borderStyle}>
                          {T.kindLabel(p.kind)}
                        </span>
                        <span className="font-mono" dir="ltr">
                          {show ? p.text : "\u2022".repeat(Array.from(p.text).length)}
                        </span>
                        <span className="opacity-70">{T.bitsShort(p.bits)}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-sm font-semibold">{T.tipsHeading}</h3>
                  <ul className="mt-2 list-disc space-y-1 ps-5 text-sm">
                    {tips.map((id) => (
                      <li key={id}>{T.tip(id)}</li>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </div>

          <div className="card space-y-3 p-4">
            <h2 className="text-base font-semibold">{T.breachHeading}</h2>
            <p className="text-sm opacity-80">{T.breachExplain}</p>
            <div className="flex flex-wrap gap-2">
              <Btn
                label={breach.status === "busy" ? T.breachBusy : T.breachButton}
                kind="secondary"
                disabled={pw.length === 0 ? true : breach.status === "busy"}
                onClick={() => {
                  void onBreach();
                }}
              />
            </div>
            {breach.status === "found" ? (
              <div role="alert" className="rounded-lg border p-3 text-sm" style={redStyle}>
                {T.breachFound(breach.count)}
              </div>
            ) : null}
            {breach.status === "clean" ? (
              <div role="status" className="rounded-lg border p-3 text-sm" style={activeStyle}>
                {T.breachClean}
              </div>
            ) : null}
            {breach.status === "failed" ? (
              <div role="alert" className="rounded-lg border p-3 text-sm" style={amberStyle}>
                {T.breachFailed}
              </div>
            ) : null}
          </div>
        </>
      ) : (
        <>
          <div className="card space-y-3 p-4">
            <label htmlFor="pw-list" className="block text-sm font-medium">
              {T.listLabel}
            </label>
            <textarea
              id="pw-list"
              className="input min-h-40 w-full font-mono"
              dir="ltr"
              rows={8}
              value={listText}
              maxLength={MAX_LIST_CHARS}
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              placeholder={T.listPlaceholder}
              onChange={(e) => setListText(e.target.value)}
            />
            <p className="text-xs opacity-80">{T.listHelp}</p>
            <div className="flex flex-wrap gap-2">
              <Btn label={T.checkList} kind="primary" onClick={onCheckList} />
              <Btn
                label={T.paste}
                kind="secondary"
                onClick={() => {
                  void onPasteList();
                }}
              />
              <Btn label={T.loadListExample} kind="secondary" onClick={() => setListText(EXAMPLE_LIST)} />
              <Btn label={T.clear} kind="ghost" disabled={listText.length === 0} onClick={() => setListText("")} />
            </div>
          </div>

          {batch.ran ? (
            <div className="card space-y-4 p-4">
              <h2 className="text-base font-semibold">{T.summaryHeading}</h2>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {T.levels.map((label, k) => (
                  <Stat key={k} label={label} value={String(batch.counts[k] ?? 0)} />
                ))}
              </div>
              {batch.tooLong > 0 ? (
                <div role="alert" className="rounded-lg border p-3 text-sm" style={amberStyle}>
                  {T.skippedTooLong(batch.tooLong)}
                </div>
              ) : null}
              {batch.beyond > 0 ? (
                <div role="alert" className="rounded-lg border p-3 text-sm" style={amberStyle}>
                  {T.skippedBeyond(batch.beyond)}
                </div>
              ) : null}
              <ul className="space-y-2">
                {batch.rows.map((r) => (
                  <li
                    key={r.line}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm"
                    style={borderStyle}
                  >
                    <span>{T.lineLabel(r.line)}</span>
                    <span className="flex items-center gap-2">
                      <span
                        className="inline-block h-3 w-3 rounded-full"
                        style={{ background: SCORE_COLORS[r.score] ?? "" }}
                      />
                      <span className="font-medium">{T.levels[r.score] ?? ""}</span>
                    </span>
                    <span className="opacity-80">{T.rowDetail(r.bits, r.length)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="card p-4 text-sm opacity-80">{T.listHint}</div>
          )}
        </>
      )}

      {notice !== "" ? (
        <div role="status" aria-live="polite" className="rounded-lg border p-3 text-sm" style={noticeBad ? amberStyle : activeStyle}>
          {notice}
        </div>
      ) : null}

      <div className="card space-y-2 p-4">
        <h2 className="text-base font-semibold">{T.limitsHeading}</h2>
        <ul className="list-disc space-y-1 ps-5 text-sm opacity-90">
          {T.limits.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ul>
      </div>

      <div
        className="sticky bottom-0 z-10 rounded-xl border p-2"
        style={{ borderColor: "rgba(128,128,128,0.35)", background: "rgba(128,128,128,0.2)", backdropFilter: "blur(10px)" }}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="min-w-0 flex-1 text-sm font-medium">{headline}</span>
          <Btn
            label={T.copyReport}
            kind="primary"
            onClick={() => {
              void onCopy();
            }}
          />
          <Btn label={T.download} kind="secondary" onClick={onDownload} />
          {canShare ? (
            <Btn
              label={T.share}
              kind="secondary"
              onClick={() => {
                void onShare();
              }}
            />
          ) : null}
          <Btn label={armed ? T.resetSure : T.reset} kind="ghost" onClick={onReset} />
        </div>
      </div>
    </div>
  );
}
