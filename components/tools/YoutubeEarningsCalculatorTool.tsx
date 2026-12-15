"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { T } from "../../lib/youtube-earnings-text";
import {
  EMPTY_STATE,
  EXAMPLE_STATE,
  TAB_IDS,
  buildCsv,
  calcAds,
  calcGoal,
  calcMonth,
  calcSponsor,
  fmtRow,
  makeRow,
  sanitizeState,
} from "../../lib/youtube-earnings-engine";
import type { EarnState } from "../../lib/youtube-earnings-engine";

const KEY = "tgp-youtube-earnings-settings";
const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 shrink-0 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const BAR_STYLE = {
  background: "rgba(128,128,128,0.2)",
  backdropFilter: "blur(10px)",
  borderColor: "rgba(128,128,128,0.35)",
};

interface FieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint: string;
  placeholder: string;
}

function Field(p: FieldProps) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={p.id} className="text-sm font-medium">
        {p.label}
      </label>
      <input
        id={p.id}
        className="input min-h-11"
        dir="ltr"
        inputMode="decimal"
        autoComplete="off"
        value={p.value}
        placeholder={p.placeholder}
        onChange={(e) => p.onChange(e.target.value)}
      />
      {p.hint !== "" ? <p className="text-xs opacity-70">{p.hint}</p> : null}
    </div>
  );
}

export default function YoutubeEarningsCalculatorTool() {
  const [s, setS] = useState(EMPTY_STATE);
  const [loaded, setLoaded] = useState(false);
  const [undoStack, setUndoStack] = useState([] as EarnState[]);
  const [notice, setNotice] = useState("");
  const [armed, setArmed] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);
  const resultRef = useRef(null as unknown as HTMLDivElement);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw !== null) {
        const parsed = JSON.parse(raw) as Partial<EarnState>;
        setS(sanitizeState(parsed));
      }
    } catch {
      /* ignore broken saved data */
    }
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    const id = window.setTimeout(() => {
      try {
        window.localStorage.setItem(KEY, JSON.stringify(s));
      } catch {
        /* storage may be blocked */
      }
    }, 300);
    return () => window.clearTimeout(id);
  }, [s, loaded]);

  useEffect(() => {
    setCanShare(typeof navigator.share === "function");
    return undefined;
  }, []);

  useEffect(() => {
    return () => {
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
    };
  }, []);

  const calc = useMemo(() => {
    if (s.tab === "month") return calcMonth(s);
    if (s.tab === "sponsor") return calcSponsor(s);
    if (s.tab === "goal") return calcGoal(s);
    return calcAds(s);
  }, [s]);

  const say = (msg: string): void => {
    setNotice(msg);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 3500);
  };

  const setField = (key: string, value: string): void => {
    setS((prev) => ({ ...prev, [key]: value }));
  };

  const pushUndo = (): void => {
    setUndoStack((u) => [...u.slice(-19), s]);
  };

  const loadExample = (): void => {
    pushUndo();
    setS({ ...EXAMPLE_STATE, tab: s.tab, cur: s.cur });
    say(T.exampleLoaded);
    window.setTimeout(() => {
      if (resultRef.current) resultRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 150);
  };

  const undo = (): void => {
    if (undoStack.length === 0) {
      say(T.nothingUndo);
      return;
    }
    const last = undoStack[undoStack.length - 1] ?? EMPTY_STATE;
    setUndoStack(undoStack.slice(0, -1));
    setS(last);
    say(T.undone);
  };

  const resetAll = (): void => {
    if (!armed) {
      setArmed(true);
      say(T.armed);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => setArmed(false), 5000);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    pushUndo();
    setS({ ...EMPTY_STATE, tab: s.tab, cur: s.cur });
    say(T.resetDone);
  };

  const copyText = async (text: string, okMsg: string): Promise<void> => {
    try {
      await navigator.clipboard.writeText(text);
      say(okMsg);
      return;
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
      const done = document.execCommand("copy");
      document.body.removeChild(ta);
      say(done ? okMsg : T.copyFail);
    } catch {
      say(T.copyFail);
    }
  };

  const rowLabel = (id: string): string => T.rows[id] ?? id;

  const monthViewsText = (v: number): string => fmtRow(makeRow("", "count", v), s.cur, T.toWord);
  const monthEarnText = (lo: number, hi: number): string =>
    fmtRow(makeRow("", "money", lo, hi), s.cur, T.toWord);

  const buildSummary = (): string => {
    const lines: string[] = [T.copyHead + " - " + (T.tabs[s.tab] ?? "")];
    calc.rows.forEach((r) => {
      lines.push(rowLabel(r.id) + ": " + fmtRow(r, s.cur, T.toWord));
    });
    if (calc.verdict !== "") lines.push(T.verdicts[calc.verdict] ?? "");
    if (s.tab === "month") {
      lines.push("");
      calc.months.forEach((m) => {
        lines.push(T.colMonth + " " + m.n + ": " + monthViewsText(m.views) + ", " + monthEarnText(m.low, m.high));
      });
    }
    lines.push("");
    lines.push(T.footerNote);
    return lines.join("\n");
  };

  const copyAll = (): void => {
    void copyText(buildSummary(), T.copiedAll);
  };

  const downloadCsv = (): void => {
    const table: string[][] = [[T.csvItem, T.csvValue]];
    calc.rows.forEach((r) => {
      table.push([rowLabel(r.id), fmtRow(r, s.cur, T.toWord)]);
    });
    if (calc.verdict !== "") table.push([T.verdicts[calc.verdict] ?? "", ""]);
    if (s.tab === "month") {
      table.push([""]);
      table.push([T.colMonth, T.colViews, T.colEarn]);
      calc.months.forEach((m) => {
        table.push([String(m.n), monthViewsText(m.views), monthEarnText(m.low, m.high)]);
      });
    }
    const bom = String.fromCharCode(0xfeff);
    const blob = new Blob([bom + buildCsv(table)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = T.csvFile;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    say(T.downloaded);
  };

  const shareIt = async (): Promise<void> => {
    try {
      await navigator.share({ title: T.shareTitle, text: buildSummary() });
    } catch {
      /* the user closed the share sheet */
    }
  };

  const okNow = calc.state === "ok";
  const headRow = calc.rows.find((r) => r.id === calc.head);
  const headline =
    okNow && headRow ? rowLabel(headRow.id) + ": " + fmtRow(headRow, s.cur, T.toWord) : T.barIdle;

  const cardHead = (title: string) => (
    <div className="flex items-center justify-between gap-2">
      <h2 className="text-base font-semibold">{title}</h2>
      <button type="button" className={"btn-secondary " + BTN} onClick={loadExample}>
        {T.exampleBtn}
      </button>
    </div>
  );

  const rateCard = (
    <div className="card flex flex-col gap-3 p-4">
      <h2 className="text-base font-semibold">{T.rateTitle}</h2>
      <p className="text-xs opacity-70">{T.rateHelp}</p>
      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={T.rateTitle}>
        {["rpm", "cpm"].map((m) => (
          <button
            key={m}
            type="button"
            className={"chip " + BTN}
            style={s.mode === m ? ACTIVE : BORDER}
            aria-pressed={s.mode === m}
            onClick={() => setField("mode", m)}
          >
            {s.mode === m ? "\u2713 " : ""}
            {m === "rpm" ? T.modeRpm : T.modeCpm}
          </button>
        ))}
      </div>
      <p className="text-xs opacity-70">{s.mode === "cpm" ? T.cpmHelp : T.rpmHelp}</p>
      {s.mode === "cpm" ? (
        <>
          <Field id="yt-cpm-low" label={T.fields.cpmLow} value={s.cpmLow} onChange={(v) => setField("cpmLow", v)} hint={T.hints.cpmLow} placeholder={T.ph.cpmLow} />
          <Field id="yt-cpm-high" label={T.fields.cpmHigh} value={s.cpmHigh} onChange={(v) => setField("cpmHigh", v)} hint={T.hints.cpmHigh} placeholder={T.ph.cpmHigh} />
          <Field id="yt-ad-pct" label={T.fields.adPct} value={s.adPct} onChange={(v) => setField("adPct", v)} hint={T.hints.adPct} placeholder={T.ph.adPct} />
          <Field id="yt-share-pct" label={T.fields.sharePct} value={s.sharePct} onChange={(v) => setField("sharePct", v)} hint={T.hints.sharePct} placeholder={T.ph.sharePct} />
        </>
      ) : (
        <>
          <Field id="yt-rpm-low" label={T.fields.rpmLow} value={s.rpmLow} onChange={(v) => setField("rpmLow", v)} hint={T.hints.rpmLow} placeholder={T.ph.rpmLow} />
          <Field id="yt-rpm-high" label={T.fields.rpmHigh} value={s.rpmHigh} onChange={(v) => setField("rpmHigh", v)} hint={T.hints.rpmHigh} placeholder={T.ph.rpmHigh} />
        </>
      )}
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label={T.tablistLabel}>
        {TAB_IDS.map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={s.tab === id}
            className={"chip " + BTN}
            style={s.tab === id ? ACTIVE : BORDER}
            onClick={() => setField("tab", id)}
          >
            {T.tabs[id] ?? id}
          </button>
        ))}
      </div>

      <div className="card flex flex-wrap items-center gap-2 p-3">
        <label htmlFor="yt-cur" className="text-sm font-medium">
          {T.currencyLabel}
        </label>
        <input
          id="yt-cur"
          className="input min-h-11 w-20"
          dir="ltr"
          maxLength={4}
          autoComplete="off"
          value={s.cur}
          onChange={(e) => setField("cur", e.target.value)}
        />
        <p className="text-xs opacity-70">{T.currencyHint}</p>
      </div>

      <div className="card flex flex-col gap-3 p-4">
        {cardHead(T.inputsTitle[s.tab] ?? "")}
        {s.tab === "ads" ? (
          <Field id="yt-views" label={T.fields.views} value={s.views} onChange={(v) => setField("views", v)} hint={T.hints.views} placeholder={T.ph.views} />
        ) : null}
        {s.tab === "month" ? (
          <>
            <Field id="yt-videos" label={T.fields.videos} value={s.videos} onChange={(v) => setField("videos", v)} hint={T.hints.videos} placeholder={T.ph.videos} />
            <Field id="yt-avg" label={T.fields.avgViews} value={s.avgViews} onChange={(v) => setField("avgViews", v)} hint={T.hints.avgViews} placeholder={T.ph.avgViews} />
            <Field id="yt-growth" label={T.fields.growth} value={s.growth} onChange={(v) => setField("growth", v)} hint={T.hints.growth} placeholder={T.ph.growth} />
          </>
        ) : null}
        {s.tab === "sponsor" ? (
          <>
            <Field id="yt-sp-avg" label={T.fields.avgViews} value={s.avgViews} onChange={(v) => setField("avgViews", v)} hint={T.hints.avgViews} placeholder={T.ph.avgViews} />
            <Field id="yt-sp-cpm" label={T.fields.sponsorCpm} value={s.sponsorCpm} onChange={(v) => setField("sponsorCpm", v)} hint={T.hints.sponsorCpm} placeholder={T.ph.sponsorCpm} />
            <Field id="yt-sp-deal" label={T.fields.dealVideos} value={s.dealVideos} onChange={(v) => setField("dealVideos", v)} hint={T.hints.dealVideos} placeholder={T.ph.dealVideos} />
            <Field id="yt-sp-up" label={T.fields.uplift} value={s.uplift} onChange={(v) => setField("uplift", v)} hint={T.hints.uplift} placeholder={T.ph.uplift} />
            <Field id="yt-sp-ag" label={T.fields.agency} value={s.agency} onChange={(v) => setField("agency", v)} hint={T.hints.agency} placeholder={T.ph.agency} />
            <Field id="yt-sp-tax" label={T.fields.tax} value={s.tax} onChange={(v) => setField("tax", v)} hint={T.hints.tax} placeholder={T.ph.tax} />
            <Field id="yt-sp-offer" label={T.fields.offer} value={s.offer} onChange={(v) => setField("offer", v)} hint={T.hints.offer} placeholder={T.ph.offer} />
          </>
        ) : null}
        {s.tab === "goal" ? (
          <>
            <Field id="yt-goal" label={T.fields.goal} value={s.goal} onChange={(v) => setField("goal", v)} hint={T.hints.goal} placeholder={T.ph.goal} />
            <Field id="yt-other" label={T.fields.other} value={s.other} onChange={(v) => setField("other", v)} hint={T.hints.other} placeholder={T.ph.other} />
            <Field id="yt-goal-videos" label={T.fields.videosGoal} value={s.videos} onChange={(v) => setField("videos", v)} hint={T.hints.videosGoal} placeholder={T.ph.videos} />
          </>
        ) : null}
      </div>

      {s.tab === "sponsor" ? null : rateCard}

      <div ref={resultRef} className="card flex scroll-mt-4 flex-col gap-3 p-4" aria-live="polite">
        <h2 className="text-base font-semibold">{T.resultTitle}</h2>
        {calc.state === "empty" ? (
          <p className="text-sm opacity-80">{T.emptyHint[s.tab] ?? ""}</p>
        ) : null}
        {calc.state === "error" ? (
          <div className="rounded-lg border p-3 text-sm" style={AMBER}>
            {T.errPrefix}
            {T.errors[calc.err] ?? calc.err}
          </div>
        ) : null}
        {okNow ? (
          <ul className="flex flex-col gap-2">
            {calc.rows.map((r) => {
              const label = rowLabel(r.id);
              const value = fmtRow(r, s.cur, T.toWord);
              return (
                <li
                  key={r.id}
                  className="flex items-center justify-between gap-2 rounded-lg border p-2 text-start"
                  style={r.id === calc.head ? ACTIVE : BORDER}
                >
                  <div className="min-w-0">
                    <p className="text-xs opacity-70">{label}</p>
                    <p className="break-words text-base font-semibold">{value}</p>
                  </div>
                  <button
                    type="button"
                    className={"btn-ghost " + BTN}
                    onClick={() => {
                      void copyText(label + ": " + value, T.copied);
                    }}
                  >
                    {T.copy}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : null}
        {okNow && calc.verdict !== "" ? (
          <div className="rounded-lg border p-3 text-sm" style={calc.verdict === "below" ? AMBER : ACTIVE}>
            {T.verdicts[calc.verdict] ?? ""}
          </div>
        ) : null}
        {okNow && s.tab === "sponsor" ? <p className="text-xs opacity-70">{T.perVideoNote}</p> : null}
        <p className="text-xs opacity-70">{T.footerNote}</p>
      </div>

      {okNow && s.tab === "month" ? (
        <div className="card flex flex-col gap-2 p-4">
          <h2 className="text-base font-semibold">{T.monthTableTitle}</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="py-1 pe-2 text-start">{T.colMonth}</th>
                  <th className="py-1 pe-2 text-start">{T.colViews}</th>
                  <th className="py-1 text-start">{T.colEarn}</th>
                </tr>
              </thead>
              <tbody>
                {calc.months.map((m) => (
                  <tr key={m.n} className="border-t" style={BORDER}>
                    <td className="py-1 pe-2">{m.n}</td>
                    <td className="py-1 pe-2">{monthViewsText(m.views)}</td>
                    <td className="py-1">{monthEarnText(m.low, m.high)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      <div className="card flex flex-col gap-2 p-4">
        <h2 className="text-base font-semibold">{T.limitsTitle}</h2>
        <ul className="flex list-disc flex-col gap-1 ps-5 text-sm">
          {T.limits.map((line) => (
            <li key={line} className="text-start">
              {line}
            </li>
          ))}
        </ul>
        <p className="text-xs opacity-70">{T.privacy}</p>
      </div>

      <div className="sticky bottom-0 z-10 flex flex-col gap-1 rounded-xl border p-2" style={BAR_STYLE}>
        <p className="break-words text-sm font-medium">{headline}</p>
        <p className="min-h-5 text-xs" role="status" aria-live="polite">
          {notice}
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button type="button" className={"btn-primary " + BTN} disabled={!okNow} onClick={copyAll}>
            {T.copyAll}
          </button>
          <button type="button" className={"btn-secondary " + BTN} disabled={!okNow} onClick={downloadCsv}>
            {T.download}
          </button>
          {canShare ? (
            <button
              type="button"
              className={"btn-secondary " + BTN}
              disabled={!okNow}
              onClick={() => {
                void shareIt();
              }}
            >
              {T.share}
            </button>
          ) : null}
          <button type="button" className={"btn-secondary " + BTN} onClick={loadExample}>
            {T.exampleBtn}
          </button>
          <button type="button" className={"btn-ghost " + BTN} disabled={undoStack.length === 0} onClick={undo}>
            {T.undo}
          </button>
          <button
            type="button"
            className={"btn-ghost " + BTN}
            style={armed ? AMBER : undefined}
            onClick={resetAll}
          >
            {armed ? T.tapAgain : T.reset}
          </button>
        </div>
      </div>
    </div>
  );
}
