"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  COUNT_IDS,
  EXAMPLE_EXPR,
  FIELD_MINS,
  FIELD_TOTALS,
  KIND_IDS,
  MAX_COMMAND,
  MAX_EXPRESSION,
  PRESETS,
  TAB_IDS,
  ZONE_IDS,
  buildExpression,
  buildSnippets,
  defaultSettings,
  describeParsed,
  findWarnings,
  formatRun,
  loadSettings,
  nextRuns,
  parseExpression,
  parseStart,
  saveSettings,
} from "../../lib/cron-engine";
import type { BuilderState, RunsResult, Settings } from "../../lib/cron-engine";
import {
  CRON_TEXT as T,
  DAY_NAMES,
  DAY_SHORT,
  FIELD_LABELS,
  KIND_TEXT,
  MONTH_NAMES,
  MONTH_SHORT,
  PRESET_TEXT,
  SYNTAX_ROWS,
  TAB_TEXT,
  WORDS,
  ZONE_TEXT,
} from "../../lib/cron-text";

const BTN =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const RED = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };
const BLUE = { borderColor: "rgba(59,130,246,0.8)", background: "rgba(59,130,246,0.15)" };
const BAR = { background: "rgba(128,128,128,0.2)", backdropFilter: "blur(10px)" };
const RED_TEXT = { color: "rgb(239,68,68)" };
const EMPTY_RUNS: RunsResult = { runs: [], capped: false };

function legacyCopy(text: string): boolean {
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard !== undefined) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    return legacyCopy(text);
  }
  return legacyCopy(text);
}

function saveFile(name: string, text: string): void {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Btn(props: { label: string; kind: string; onClick: () => void; disabled?: boolean }) {
  const cls = props.kind === "primary" ? "btn-primary" : props.kind === "secondary" ? "btn-secondary" : "btn-ghost";
  return (
    <button type="button" className={cls + " " + BTN} onClick={props.onClick} disabled={props.disabled === true}>
      {props.label}
    </button>
  );
}

function Chip(props: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={props.active}
      className="chip min-h-11 shrink-0 whitespace-nowrap"
      style={props.active ? ACTIVE : BORDER}
      onClick={props.onClick}
    >
      {props.label}
    </button>
  );
}

function Card(props: { title: string; children: ReactNode }) {
  return (
    <section className="card space-y-3 p-4">
      <h2 className="text-base font-semibold">{props.title}</h2>
      {props.children}
    </section>
  );
}

function Note(props: { tone: string; children: ReactNode }) {
  const style = props.tone === "red" ? RED : props.tone === "amber" ? AMBER : props.tone === "blue" ? BLUE : ACTIVE;
  return (
    <div role={props.tone === "red" ? "alert" : "status"} className="rounded-lg border p-3 text-sm" style={style}>
      {props.children}
    </div>
  );
}

function Field(props: { id: string; label: string; value: string; onChange: (value: string) => void }) {
  return (
    <div className="space-y-1">
      <label htmlFor={props.id} className="block text-sm font-medium">
        {props.label}
      </label>
      <input
        id={props.id}
        className="input w-full"
        dir="ltr"
        inputMode="numeric"
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
      />
    </div>
  );
}

function valuesLabel(index: number, values: number[]): string {
  const total = FIELD_TOTALS[index] ?? 0;
  const min = FIELD_MINS[index] ?? 0;
  if (values.length === total) {
    return T.valuesAll(min, min + total - 1);
  }
  const names = values.slice(0, 12).map((v) => {
    if (index === 3) {
      return MONTH_SHORT[v - 1] ?? "";
    }
    if (index === 4) {
      return DAY_SHORT[v] ?? "";
    }
    return String(v);
  });
  const more = values.length > 12 ? T.moreValues(values.length - 12) : "";
  return names.join(", ") + more;
}

function warnTone(code: string): string {
  return code === "frequent" ? "blue" : "amber";
}

export default function CronExpressionGeneratorTool() {
  const [settings, setSettings] = useState(() => defaultSettings());
  const [loaded, setLoaded] = useState(false);
  const [notice, setNotice] = useState({ text: "", bad: false });
  const [armed, setArmed] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [nowMs, setNowMs] = useState(0);
  const [zoneName, setZoneName] = useState("");
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);
  const resultRef = useRef(null as unknown as HTMLDivElement);

  useEffect(() => {
    setSettings(loadSettings());
    setLoaded(true);
    setNowMs(Date.now());
    setCanShare(typeof navigator.share === "function");
    try {
      setZoneName(Intl.DateTimeFormat().resolvedOptions().timeZone ?? "");
    } catch {
      setZoneName("");
    }
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) {
      return undefined;
    }
    const id = window.setTimeout(() => saveSettings(settings), 300);
    return () => window.clearTimeout(id);
  }, [loaded, settings]);

  useEffect(() => {
    return () => {
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
    };
  }, []);

  const b = settings.builder;
  const utc = settings.zone === "utc";

  const parsed = useMemo(() => parseExpression(settings.expr), [settings.expr]);
  const describeText = useMemo(() => describeParsed(parsed, WORDS), [parsed]);
  const warnings = useMemo(() => findWarnings(parsed), [parsed]);
  const typedStart = useMemo(
    () => (settings.start.trim() === "" ? Number.NaN : parseStart(settings.start, utc)),
    [settings.start, utc],
  );
  const startBad = settings.start.trim() !== "" && Number.isNaN(typedStart);
  const startMs = Number.isNaN(typedStart) ? nowMs : typedStart;
  const runs = useMemo(
    () => (startMs > 0 ? nextRuns(parsed, startMs, Number(settings.count), utc) : EMPTY_RUNS),
    [parsed, startMs, settings.count, utc],
  );
  const builderExpr = useMemo(() => buildExpression(b), [b]);
  const builderParsed = useMemo(() => parseExpression(builderExpr), [builderExpr]);
  const builderText = useMemo(() => describeParsed(builderParsed, WORDS), [builderParsed]);
  const snippets = useMemo(() => buildSnippets(parsed.normalised, settings.command), [parsed, settings.command]);

  const summaryText = useMemo(() => {
    const lines: string[] = [T.summaryExpression + ": " + settings.expr.trim()];
    if (parsed.ok) {
      lines.push(T.summaryMeaning + ": " + describeText);
      lines.push(T.summaryZone + ": " + (ZONE_TEXT[settings.zone] ?? ""));
      lines.push(T.summaryRuns + ":");
      runs.runs.forEach((r) => {
        lines.push("  " + formatRun(r.ms, utc, DAY_SHORT, MONTH_SHORT));
      });
    } else {
      lines.push(T.errorText(parsed.code, parsed.fieldIndex, parsed.detail));
    }
    return lines.join("\n");
  }, [parsed, describeText, runs, settings.expr, settings.zone, utc]);

  const patch = (p: Partial<Settings>) => {
    setSettings((prev) => ({ ...prev, ...p }));
  };

  const patchBuilder = (p: Partial<BuilderState>) => {
    setSettings((prev) => ({ ...prev, builder: { ...prev.builder, ...p } }));
  };

  const flash = (text: string, bad?: boolean) => {
    setNotice({ text, bad: bad === true });
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice({ text: "", bad: false }), 4200);
  };

  const scrollToResult = () => {
    window.setTimeout(() => {
      try {
        resultRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
      } catch {
        return;
      }
    }, 60);
  };

  const setExpr = (value: string) => {
    patch({ expr: value.slice(0, MAX_EXPRESSION) });
    setNowMs(Date.now());
  };

  const choosePreset = (expr: string) => {
    setExpr(expr);
    scrollToResult();
  };

  const doCopy = async (text: string, label: string): Promise<void> => {
    const ok = await copyText(text);
    flash(ok ? T.copied(label) : T.copyFailed, !ok);
  };

  const doPaste = async (): Promise<void> => {
    try {
      const text = await navigator.clipboard.readText();
      if (text.trim() === "") {
        flash(T.pasteEmpty, true);
        return;
      }
      setExpr(text.trim().split(/\r?\n/)[0] ?? "");
      flash(T.pasted);
    } catch {
      flash(T.pasteFailed, true);
    }
  };

  const doShare = async (): Promise<void> => {
    try {
      await navigator.share({ title: T.shareTitle, text: summaryText });
    } catch {
      return;
    }
  };

  const doDownload = () => {
    saveFile("cron-schedule.txt", summaryText);
    flash(T.downloaded);
  };

  const loadExample = () => {
    patch({ tab: "explain", expr: EXAMPLE_EXPR });
    setNowMs(Date.now());
    flash(T.exampleLoaded);
    scrollToResult();
  };

  const explainThis = () => {
    patch({ tab: "explain", expr: builderExpr });
    setNowMs(Date.now());
    flash(T.movedToExplain);
    scrollToResult();
  };

  const toggleDay = (day: number) => {
    const has = b.weekdays.includes(day);
    patchBuilder({
      weekdays: has ? b.weekdays.filter((x) => x !== day) : [...b.weekdays, day].sort((x, y) => x - y),
    });
  };

  const doReset = () => {
    if (!armed) {
      setArmed(true);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => setArmed(false), 5000);
      flash(T.resetAsk);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    setSettings(defaultSettings());
    setNowMs(Date.now());
    flash(T.resetDone);
  };

  const isBuilder = settings.tab === "builder";
  const headline = isBuilder
    ? T.headlineBuilder(builderExpr)
    : parsed.ok
      ? T.headlineOk(warnings.length)
      : T.headlineBad;
  const showHour = b.kind !== "minutes" && b.kind !== "hours";

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <p className="text-sm">{T.intro}</p>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist">
        {TAB_IDS.map((id) => (
          <Chip key={id} label={TAB_TEXT[id] ?? id} active={settings.tab === id} onClick={() => patch({ tab: id })} />
        ))}
      </div>

      {isBuilder ? (
        <div className="space-y-4">
          <Card title={T.builderTitle}>
            <p className="text-sm font-medium">{T.kindLabel}</p>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {KIND_IDS.map((id) => (
                <Chip key={id} label={KIND_TEXT[id] ?? id} active={b.kind === id} onClick={() => patchBuilder({ kind: id })} />
              ))}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {b.kind === "minutes" ? (
                <Field id="cron-every-min" label={T.everyMinutesLabel} value={b.everyMinutes} onChange={(v) => patchBuilder({ everyMinutes: v })} />
              ) : null}
              {b.kind === "hours" ? (
                <Field id="cron-every-hour" label={T.everyHoursLabel} value={b.everyHours} onChange={(v) => patchBuilder({ everyHours: v })} />
              ) : null}
              {b.kind !== "minutes" ? (
                <Field id="cron-minute" label={T.minuteLabel} value={b.minute} onChange={(v) => patchBuilder({ minute: v })} />
              ) : null}
              {showHour ? (
                <Field id="cron-hour" label={T.hourLabel} value={b.hour} onChange={(v) => patchBuilder({ hour: v })} />
              ) : null}
              {b.kind === "monthly" ? (
                <Field id="cron-dom" label={T.domLabel} value={b.dom} onChange={(v) => patchBuilder({ dom: v })} />
              ) : null}
              {b.kind === "yearly" ? (
                <Field id="cron-dom-y" label={T.domLabel} value={b.dom} onChange={(v) => patchBuilder({ dom: v })} />
              ) : null}
              {b.kind === "yearly" ? (
                <div className="space-y-1">
                  <label htmlFor="cron-month" className="block text-sm font-medium">
                    {T.monthLabel}
                  </label>
                  <select
                    id="cron-month"
                    className="input w-full"
                    value={b.month}
                    onChange={(e) => patchBuilder({ month: e.target.value })}
                  >
                    {MONTH_NAMES.map((name, i) => (
                      <option key={name} value={String(i + 1)}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}
            </div>
            {b.kind === "weekly" ? (
              <div className="space-y-2">
                <p className="text-sm font-medium">{T.weekdaysLabel}</p>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {DAY_NAMES.map((name, day) => (
                    <Chip key={name} label={DAY_SHORT[day] ?? name} active={b.weekdays.includes(day)} onClick={() => toggleDay(day)} />
                  ))}
                </div>
              </div>
            ) : null}
          </Card>

          <Card title={T.resultTitle}>
            <div className="rounded-xl border p-4" style={ACTIVE}>
              <p className="font-mono text-xl font-semibold" dir="ltr">
                {builderExpr}
              </p>
              <p className="mt-2 text-base" dir="auto">
                {builderText}
              </p>
            </div>
          </Card>
        </div>
      ) : (
        <div className="space-y-4">
          <Card title={T.expressionTitle}>
            <label htmlFor="cron-expr" className="block text-sm">
              {T.expressionLabel}
            </label>
            <input
              id="cron-expr"
              className="input w-full font-mono"
              dir="ltr"
              value={settings.expr}
              onChange={(e) => setExpr(e.target.value)}
              placeholder={T.expressionPlaceholder}
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              maxLength={MAX_EXPRESSION}
            />
            <p className="text-sm font-medium">{T.presetsLabel}</p>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {PRESETS.map((preset) => (
                <Chip
                  key={preset.id}
                  label={PRESET_TEXT[preset.id] ?? preset.id}
                  active={settings.expr.trim() === preset.expr}
                  onClick={() => choosePreset(preset.expr)}
                />
              ))}
            </div>
          </Card>

          <div ref={resultRef} className="space-y-4">
            {parsed.ok ? (
              <Card title={T.meaningTitle}>
                <div className="rounded-xl border p-4" style={ACTIVE}>
                  <p className="text-lg font-semibold" dir="auto">
                    {describeText}
                  </p>
                  <p className="mt-1 font-mono text-sm opacity-80" dir="ltr">
                    {parsed.normalised}
                  </p>
                  {parsed.macro !== "" ? (
                    <p className="mt-1 text-sm opacity-80" dir="auto">
                      {T.macroNote(parsed.macro, parsed.normalised)}
                    </p>
                  ) : null}
                </div>
                {warnings.map((w) => (
                  <Note key={w.code} tone={warnTone(w.code)}>
                    {T.warningText(w.code, w.detail)}
                  </Note>
                ))}
                <h3 className="text-sm font-semibold">{T.fieldsTitle}</h3>
                <ul className="space-y-2">
                  {parsed.fields.map((field, i) => (
                    <li key={FIELD_LABELS[i] ?? String(i)} className="rounded-lg border p-3 text-sm" style={BORDER}>
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-medium">{FIELD_LABELS[i] ?? ""}</span>
                        <code className="font-mono" dir="ltr">
                          {field.raw}
                        </code>
                      </div>
                      <p className="mt-1 opacity-80" dir="auto">
                        {valuesLabel(i, field.values)}
                      </p>
                    </li>
                  ))}
                </ul>
              </Card>
            ) : (
              <Card title={T.meaningTitle}>
                <Note tone={parsed.code === "empty" ? "blue" : "red"}>
                  {T.errorText(parsed.code, parsed.fieldIndex, parsed.detail)}
                </Note>
              </Card>
            )}
          </div>

          <Card title={T.runsTitle}>
            <p className="text-sm font-medium">{T.zoneLabel}</p>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {ZONE_IDS.map((id) => (
                <Chip key={id} label={ZONE_TEXT[id] ?? id} active={settings.zone === id} onClick={() => patch({ zone: id })} />
              ))}
            </div>
            <p className="text-sm font-medium">{T.countLabel}</p>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {COUNT_IDS.map((id) => (
                <Chip key={id} label={T.countChip(id)} active={settings.count === id} onClick={() => patch({ count: id })} />
              ))}
            </div>
            <div className="space-y-1">
              <label htmlFor="cron-start" className="block text-sm font-medium">
                {T.startLabel}
              </label>
              <input
                id="cron-start"
                type="datetime-local"
                className="input w-full"
                dir="ltr"
                value={settings.start}
                onChange={(e) => patch({ start: e.target.value })}
              />
              <p className="text-xs opacity-70">{T.startHint}</p>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              <Btn
                label={T.useNow}
                kind="secondary"
                onClick={() => {
                  patch({ start: "" });
                  setNowMs(Date.now());
                }}
              />
              <Btn label={T.refresh} kind="ghost" onClick={() => setNowMs(Date.now())} />
            </div>
            <p className="text-sm opacity-80">{T.zoneNote(utc, zoneName)}</p>
            {startBad ? <Note tone="amber">{T.startBad}</Note> : null}
            {parsed.ok ? (
              <ol className="space-y-2">
                {runs.runs.map((run) => (
                  <li
                    key={run.ms}
                    className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm"
                    style={BORDER}
                  >
                    <span className="font-mono" dir="ltr">
                      {formatRun(run.ms, utc, DAY_SHORT, MONTH_SHORT)}
                    </span>
                    <span className="opacity-70">{T.inTime(run.deltaMinutes)}</span>
                  </li>
                ))}
              </ol>
            ) : null}
            {parsed.ok && runs.capped && startMs > 0 ? <Note tone="amber">{T.cappedNote(runs.runs.length)}</Note> : null}
          </Card>

          {parsed.ok ? (
            <Card title={T.snippetsTitle}>
              <div className="space-y-1">
                <label htmlFor="cron-command" className="block text-sm font-medium">
                  {T.commandLabel}
                </label>
                <input
                  id="cron-command"
                  className="input w-full font-mono"
                  dir="ltr"
                  value={settings.command}
                  maxLength={MAX_COMMAND}
                  autoCapitalize="off"
                  autoCorrect="off"
                  spellCheck={false}
                  onChange={(e) => patch({ command: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <h3 className="text-sm font-semibold">{T.snippetCrontab}</h3>
                <pre className="overflow-x-auto rounded-lg border p-3 text-sm" style={BORDER} dir="ltr">
                  <code>{snippets.crontab}</code>
                </pre>
                <p className="text-xs opacity-70">{T.crontabNote}</p>
                <Btn label={T.copySnippet} kind="secondary" onClick={() => void doCopy(snippets.crontab, T.snippetCrontab)} />
              </div>
              <div className="space-y-2">
                <h3 className="text-sm font-semibold">{T.snippetGithub}</h3>
                <pre className="overflow-x-auto rounded-lg border p-3 text-sm" style={BORDER} dir="ltr">
                  <code>{snippets.github}</code>
                </pre>
                <p className="text-xs opacity-70">{T.githubNote}</p>
                <Btn label={T.copySnippet} kind="secondary" onClick={() => void doCopy(snippets.github, T.snippetGithub)} />
              </div>
              <div className="space-y-2">
                <h3 className="text-sm font-semibold">{T.snippetKube}</h3>
                <pre className="overflow-x-auto rounded-lg border p-3 text-sm" style={BORDER} dir="ltr">
                  <code>{snippets.kube}</code>
                </pre>
                <Btn label={T.copySnippet} kind="secondary" onClick={() => void doCopy(snippets.kube, T.snippetKube)} />
              </div>
            </Card>
          ) : null}

          <details className="card p-4">
            <summary className="min-h-11 cursor-pointer py-2 text-base font-semibold">{T.syntaxTitle}</summary>
            <ul className="mt-3 space-y-2 text-sm">
              {SYNTAX_ROWS.map((row) => (
                <li key={row.symbol} className="flex gap-3">
                  <code className="w-24 shrink-0 font-mono" dir="ltr">
                    {row.symbol}
                  </code>
                  <span dir="auto">{row.meaning}</span>
                </li>
              ))}
            </ul>
          </details>
        </div>
      )}

      <Card title={T.limitsTitle}>
        <ul className="list-disc space-y-1 ps-5 text-sm">
          {T.limits.map((line) => (
            <li key={line} className="text-start">
              {line}
            </li>
          ))}
        </ul>
      </Card>

      <div className="sticky bottom-0 z-10 space-y-2 rounded-xl border p-2" style={{ ...BAR, ...BORDER }}>
        <p className="text-sm font-medium" dir="auto">
          {headline}
        </p>
        <p role="status" aria-live="polite" className="min-h-5 text-sm" style={notice.bad ? RED_TEXT : undefined}>
          {notice.text}
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {isBuilder ? (
            <>
              <Btn label={T.copyExpression} kind="primary" onClick={() => void doCopy(builderExpr, T.labelExpression)} />
              <Btn label={T.copyMeaning} kind="secondary" onClick={() => void doCopy(builderText, T.labelMeaning)} />
              <Btn label={T.explainThis} kind="secondary" onClick={explainThis} />
            </>
          ) : (
            <>
              <Btn
                label={T.copyExpression}
                kind="primary"
                disabled={settings.expr.trim() === ""}
                onClick={() => void doCopy(settings.expr.trim(), T.labelExpression)}
              />
              <Btn
                label={T.copyMeaning}
                kind="secondary"
                disabled={!parsed.ok}
                onClick={() => void doCopy(describeText, T.labelMeaning)}
              />
              <Btn label={T.download} kind="secondary" disabled={!parsed.ok} onClick={doDownload} />
              {canShare ? <Btn label={T.share} kind="ghost" onClick={() => void doShare()} /> : null}
              <Btn label={T.paste} kind="ghost" onClick={() => void doPaste()} />
              <Btn label={T.clear} kind="ghost" onClick={() => setExpr("")} />
            </>
          )}
          <Btn label={T.example} kind="ghost" onClick={loadExample} />
          <Btn label={armed ? T.resetSure : T.reset} kind="ghost" onClick={doReset} />
        </div>
      </div>
    </div>
  );
}
