"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { csvCell, fmtMoney, fmtPct, isBlank, toCsv } from "../../lib/profit-margin-engine";
import {
  MAX_CHARS,
  calcCharge,
  calcCompare,
  calcFeeBulk,
  calcReceive,
  readRates,
} from "../../lib/platform-fee-engine";
import { T } from "../../lib/platform-fee-text";

const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 shrink-0 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const BAR = {
  background: "rgba(128,128,128,0.2)",
  backdropFilter: "blur(10px)",
  borderColor: "rgba(128,128,128,0.35)",
};
const KEY = "tgp-platform-fee-settings";
const TABS = ["receive", "charge", "compare", "bulk"] as const;
const BMODES = ["recv", "charge"] as const;

interface Settings {
  tab: string;
  symbol: string;
  preset: string;
  pct: string;
  extra: string;
  fixed: string;
  amount: string;
  wanted: string;
  bMode: string;
  bText: string;
}

interface Row {
  label: string;
  value: string;
  note: string;
  strong: boolean;
}

const DEFAULTS: Settings = {
  tab: "receive",
  symbol: "$",
  preset: "custom",
  pct: "",
  extra: "",
  fixed: "",
  amount: "",
  wanted: "",
  bMode: "recv",
  bText: "",
};

function exampleFor(tab: string): Partial<Settings> {
  const base = { preset: "stripe", pct: "2.9", extra: "", fixed: "0.30" };
  if (tab === "charge") return { ...base, wanted: "100" };
  if (tab === "bulk") return { ...base, bText: T.exampleBulk };
  return { ...base, amount: "100" };
}

function clean(p: Partial<Settings>): Settings {
  const out = { ...DEFAULTS } as unknown as Record<string, string>;
  const src = p as unknown as Record<string, unknown>;
  for (const k of Object.keys(DEFAULTS)) {
    const v = src[k];
    if (typeof v === "string") out[k] = v.slice(0, MAX_CHARS + 1);
  }
  if (!(TABS as readonly string[]).includes(out.tab ?? "")) out.tab = "receive";
  if (!(BMODES as readonly string[]).includes(out.bMode ?? "")) out.bMode = "recv";
  return out as unknown as Settings;
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the old way */
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

function saveFile(name: string, text: string): boolean {
  try {
    const blob = new Blob(["\ufeff" + text], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    return true;
  } catch {
    return false;
  }
}

function fx(n: number): string {
  return Number.isFinite(n) ? n.toFixed(2) : "";
}

function mk(label: string, value: string, note: string, strong: boolean): Row {
  return { label, value, note, strong };
}

function Field(props: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  help?: string;
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={props.id} className="mb-1 block text-sm font-medium">
        {props.label}
      </label>
      <input
        id={props.id}
        className="input w-full"
        type="text"
        inputMode="decimal"
        dir="ltr"
        autoComplete="off"
        value={props.value}
        placeholder={props.placeholder}
        onChange={(e) => props.onChange(e.target.value)}
      />
      {props.help ? <p className="mt-1 text-xs opacity-70">{props.help}</p> : null}
    </div>
  );
}

export default function PlatformFeeCalculatorTool() {
  const [s, setS] = useState(DEFAULTS);
  const [loaded, setLoaded] = useState(false);
  const [notice, setNotice] = useState({ text: "", kind: "info" });
  const [armed, setArmed] = useState(false);
  const [undoCount, setUndoCount] = useState(0);
  const [canShare, setCanShare] = useState(false);
  const [scrollTick, setScrollTick] = useState(0);
  const undoRef = useRef([] as Settings[]);
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);
  const resultRef = useRef(null as unknown as HTMLDivElement);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) {
        setS(clean(JSON.parse(raw) as Partial<Settings>));
      }
    } catch {
      /* ignore broken saved data */
    }
    setCanShare(typeof navigator.share === "function");
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    const id = window.setTimeout(() => {
      try {
        window.localStorage.setItem(KEY, JSON.stringify(s));
      } catch {
        /* storage may be full or blocked */
      }
    }, 300);
    return () => window.clearTimeout(id);
  }, [s, loaded]);

  useEffect(() => {
    return () => {
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
    };
  }, []);

  useEffect(() => {
    if (scrollTick > 0 && resultRef.current) {
      resultRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    return undefined;
  }, [scrollTick]);

  function say(text: string, kind: string) {
    setNotice({ text, kind });
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice({ text: "", kind: "info" }), 3500);
  }

  function setField(key: keyof Settings, value: string) {
    setS((prev) => ({ ...prev, [key]: value }));
  }

  function setRate(key: keyof Settings, value: string) {
    setS((prev) => ({ ...prev, [key]: value, preset: key === "extra" ? prev.preset : "custom" }));
  }

  function pushUndo() {
    undoRef.current.push(s);
    if (undoRef.current.length > 30) undoRef.current.shift();
    setUndoCount(undoRef.current.length);
  }

  function doUndo() {
    const prev = undoRef.current.pop();
    setUndoCount(undoRef.current.length);
    if (prev) {
      setS(prev);
      say(T.undone, "info");
    } else {
      say(T.nothingUndo, "warn");
    }
  }

  function loadExample() {
    pushUndo();
    const ex = exampleFor(s.tab);
    setS((prev) => ({ ...prev, ...ex }));
    setScrollTick((n) => n + 1);
    say(T.loadedExample, "info");
  }

  function applyPreset(id: string) {
    const p = T.presets.find((x) => x.id === id);
    if (!p) return;
    pushUndo();
    setS((prev) => ({ ...prev, preset: id, pct: p.pct, fixed: p.fixed }));
    say(T.presetApplied(p.label), "info");
  }

  function doReset() {
    if (!armed) {
      setArmed(true);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => setArmed(false), 5000);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    pushUndo();
    setS(DEFAULTS);
    say(T.resetDone, "info");
  }

  async function doPaste() {
    try {
      const t = await navigator.clipboard.readText();
      if (t.trim() === "") {
        say(T.pasteEmpty, "warn");
        return;
      }
      pushUndo();
      setField("bText", t.slice(0, MAX_CHARS + 1));
      setScrollTick((n) => n + 1);
      say(T.pasted, "info");
    } catch {
      say(T.pasteFailed, "warn");
    }
  }

  function clearBulk() {
    pushUndo();
    setField("bText", "");
  }

  async function doCopy(text: string, okMsg: string) {
    const ok = await copyText(text);
    say(ok ? okMsg : T.copyFailed, ok ? "info" : "error");
  }

  const sym = s.symbol;
  const money = (n: number) => fmtMoney(n, sym, T.na);
  const pct = (n: number) => fmtPct(n, T.na);

  const rates = readRates(s.pct, s.extra, s.fixed);
  const bulk = useMemo(
    () => calcFeeBulk(s.bText, readRates(s.pct, s.extra, s.fixed), s.bMode),
    [s.bText, s.pct, s.extra, s.fixed, s.bMode],
  );

  let code = "";
  const rows: Row[] = [];
  let banner = { text: "", good: true };

  if (s.tab === "receive") {
    const rc = calcReceive(s.amount, rates);
    code = rc.code;
    if (code === "") {
      rows.push(mk(T.rows.receive, money(rc.net), "", true));
      rows.push(mk(T.rows.fees, money(rc.fee), "", true));
      rows.push(mk(T.rows.eff, pct(rc.effPct), T.notes.eff, false));
      if (rates.total > 0) rows.push(mk(T.rows.percentFees, money(rc.percentFee), "", false));
      if (rates.fixed > 0) rows.push(mk(T.rows.fixedFee, money(rc.fixedFee), "", false));
      if (rc.net <= 0) banner = { text: T.feeTooBig, good: false };
    }
  } else if (s.tab === "charge") {
    const ch = calcCharge(s.wanted, rates);
    code = ch.code;
    if (code === "") {
      rows.push(mk(T.rows.charge, money(ch.price), "", true));
      rows.push(mk(T.rows.feesTaken, money(ch.fee), "", true));
      rows.push(mk(T.rows.keep, money(ch.wanted), "", false));
      rows.push(mk(T.rows.effPrice, pct(ch.effPct), "", false));
      rows.push(mk(T.rows.raise, pct(ch.raisePct), T.notes.raise, false));
    }
  } else if (s.tab === "compare") {
    const cp = calcCompare(s.amount, rates, T.presets, T.customLabel);
    code = cp.code;
    if (code === "") {
      for (const l of cp.lines) {
        const best = l.net >= cp.bestNet - 0.005;
        rows.push(mk(l.label, T.compareValue(money(l.fee), money(l.net), pct(l.effPct)), best ? T.notes.best : "", best));
      }
    }
  } else {
    if (isBlank(s.bText)) code = "empty";
    else if (rates.code !== "") code = rates.code;
    else if (bulk.tooLong) code = "toolong";
    else if (bulk.rows.length === 0) code = "nodata";
    if (code === "") {
      rows.push(mk(T.rows.bulkNet, money(bulk.totalNet), "", true));
      rows.push(mk(T.rows.bulkFee, money(bulk.totalFee), "", true));
      rows.push(mk(T.rows.bulkPaid, money(bulk.totalPaid), "", false));
      rows.push(mk(T.rows.bulkEff, pct(bulk.effPct), "", false));
      rows.push(mk(T.rows.bulkCount, T.bulkProducts(bulk.rows.length), "", false));
    }
  }

  function bulkName(name: string, line: number): string {
    return name === "" ? T.rowName(line) : name;
  }

  function bulkTsv(): string {
    const lines: string[] = [T.csvBulkHeaders.join("\t")];
    for (const r of bulk.rows) {
      lines.push(
        [bulkName(r.name, r.line).split("\t").join(" "), fx(r.paid), fx(r.fee), fx(r.net), fx(r.effPct)].join("\t"),
      );
    }
    lines.push(["", fx(bulk.totalPaid), fx(bulk.totalFee), fx(bulk.totalNet), fx(bulk.effPct)].join("\t"));
    return lines.join("\n");
  }

  function bulkCsv(): string {
    const table: string[][] = [T.csvBulkHeaders.map((h) => csvCell(h, false))];
    for (const r of bulk.rows) {
      table.push([csvCell(bulkName(r.name, r.line), true), fx(r.paid), fx(r.fee), fx(r.net), fx(r.effPct)]);
    }
    table.push(["", fx(bulk.totalPaid), fx(bulk.totalFee), fx(bulk.totalNet), fx(bulk.effPct)]);
    return toCsv(table);
  }

  function allText(): string {
    if (s.tab === "bulk") return bulkTsv();
    return rows.map((r) => r.label + ": " + r.value).join("\n");
  }

  function onCopyAll() {
    void doCopy(allText(), T.copiedAll);
  }

  function onDownload() {
    let csv = "";
    if (s.tab === "bulk") {
      csv = bulkCsv();
    } else {
      const table: string[][] = [[csvCell(T.csvLabel, false), csvCell(T.csvValue, false)]];
      for (const r of rows) table.push([csvCell(r.label, false), csvCell(r.value, false)]);
      csv = toCsv(table);
    }
    const ok = saveFile("platform-fee-results.csv", csv);
    say(ok ? T.downloaded : T.downloadFailed, ok ? "info" : "error");
  }

  async function onShare() {
    try {
      await navigator.share({ title: T.shareTitle, text: allText() });
      say(T.shared, "info");
    } catch {
      /* the user closed the share sheet */
    }
  }

  const lead = rows[0] ?? null;
  const noticeColor = notice.kind === "error" ? "#ef4444" : notice.kind === "warn" ? "#d97706" : undefined;
  const hasResult = code === "";

  return (
    <div className="space-y-4">
      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label={T.tabsLabel}>
        {TABS.map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={s.tab === id}
            className={"chip " + BTN}
            style={s.tab === id ? ACTIVE : BORDER}
            onClick={() => setField("tab", id)}
          >
            {T.tabs[id]}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2">
        <label htmlFor="pf-symbol" className="text-sm font-medium">
          {T.symbolLabel}
        </label>
        <input
          id="pf-symbol"
          className="input w-20"
          type="text"
          maxLength={4}
          dir="ltr"
          autoComplete="off"
          value={s.symbol}
          onChange={(e) => setField("symbol", e.target.value)}
        />
      </div>

      <section className="card space-y-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold">{T.inputTitles[s.tab]}</h2>
          <button type="button" className={"btn-secondary px-3 " + BTN} onClick={loadExample}>
            {T.loadExample}
          </button>
        </div>

        {s.tab === "receive" || s.tab === "compare" ? (
          <Field
            id="pf-amount"
            label={T.fields.amount}
            value={s.amount}
            onChange={(v) => setField("amount", v)}
            placeholder={T.ph}
          />
        ) : null}

        {s.tab === "charge" ? (
          <Field
            id="pf-wanted"
            label={T.fields.wanted}
            value={s.wanted}
            onChange={(v) => setField("wanted", v)}
            placeholder={T.ph}
          />
        ) : null}

        {s.tab === "bulk" ? (
          <div className="space-y-2">
            <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={T.bulkModeLabel}>
              {BMODES.map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={s.bMode === m}
                  className={"chip " + BTN}
                  style={s.bMode === m ? ACTIVE : BORDER}
                  onClick={() => setField("bMode", m)}
                >
                  {T.bulkModes[m]}
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="pf-bulk" className="text-sm font-medium">
                {T.bulkLabel}
              </label>
              <div className="flex gap-2">
                <button type="button" className={"btn-ghost px-3 " + BTN} onClick={() => void doPaste()}>
                  {T.paste}
                </button>
                <button type="button" className={"btn-ghost px-3 " + BTN} onClick={clearBulk} disabled={s.bText === ""}>
                  {T.clear}
                </button>
              </div>
            </div>
            <textarea
              id="pf-bulk"
              className="input min-h-48 w-full font-mono text-sm"
              dir="auto"
              spellCheck={false}
              value={s.bText}
              placeholder={T.bulkPlaceholder}
              onChange={(e) => setField("bText", e.target.value)}
            />
            <p className="text-xs opacity-70">{T.bulkHelp}</p>
          </div>
        ) : null}
      </section>

      <section className="card space-y-3 p-4">
        <h2 className="text-base font-semibold">{T.ratesTitle}</h2>
        <div>
          <div className="mb-1 text-sm font-medium">{T.presetsLabel}</div>
          <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={T.presetsLabel}>
            {T.presets.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={s.preset === p.id}
                className={"chip " + BTN}
                style={s.preset === p.id ? ACTIVE : BORDER}
                onClick={() => applyPreset(p.id)}
              >
                {p.label}
              </button>
            ))}
          </div>
          <p className="mt-1 text-xs opacity-70">{T.presetNote}</p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field id="pf-pct" label={T.fields.pct} value={s.pct} onChange={(v) => setRate("pct", v)} placeholder="2.9" />
          <Field id="pf-fixed" label={T.fields.fixed} value={s.fixed} onChange={(v) => setRate("fixed", v)} placeholder="0.30" />
          <Field
            id="pf-extra"
            label={T.fields.extra}
            value={s.extra}
            onChange={(v) => setRate("extra", v)}
            placeholder="0"
            help={T.extraHelp}
          />
        </div>
      </section>

      <section ref={resultRef} className="card space-y-3 p-4" aria-label={T.resultsTitle}>
        <h2 className="text-base font-semibold">{T.resultsTitle}</h2>

        {code === "empty" ? (
          <p className="rounded-xl border p-3 text-sm" style={BORDER}>
            {T.emptyInfo[s.tab] ?? ""}
          </p>
        ) : null}

        {code !== "" && code !== "empty" ? (
          <p className="rounded-xl border p-3 text-sm" style={AMBER} role="status">
            {T.errors[code] ?? T.errors.number ?? ""}
          </p>
        ) : null}

        {hasResult && banner.text !== "" ? (
          <div className="rounded-xl border p-3 text-sm font-medium" style={banner.good ? ACTIVE : AMBER}>
            {banner.text}
          </div>
        ) : null}

        {hasResult ? (
          <ul className="space-y-2">
            {rows.map((r, i) => (
              <li
                key={r.label + String(i)}
                className="flex items-start justify-between gap-2 rounded-xl border p-3"
                style={BORDER}
              >
                <div className="min-w-0 flex-1 text-start">
                  <div className="text-sm opacity-80">{r.label}</div>
                  <div
                    className={r.strong ? "break-words text-xl font-semibold" : "break-words text-base font-medium"}
                    dir="ltr"
                  >
                    {r.value}
                  </div>
                  {r.note !== "" ? <div className="text-xs opacity-70">{r.note}</div> : null}
                </div>
                <button
                  type="button"
                  className={"btn-ghost px-3 " + BTN}
                  aria-label={T.copyRowLabel(r.label)}
                  onClick={() => void doCopy(r.label + ": " + r.value, T.copiedRow(r.label))}
                >
                  {T.copy}
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        {s.tab === "bulk" && hasResult ? (
          <div className="space-y-3">
            {bulk.skippedHeader ? <p className="text-sm opacity-80">{T.headerSkipped}</p> : null}
            {bulk.truncated ? <p className="text-sm opacity-80">{T.truncated}</p> : null}
            <div className="overflow-x-auto rounded-xl border" style={BORDER}>
              <table className="w-full min-w-[30rem] text-sm">
                <thead>
                  <tr>
                    {T.tableHeaders.map((h) => (
                      <th key={h} className="px-2 py-2 text-start font-medium">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {bulk.rows.map((r) => (
                    <tr key={r.line} style={{ borderTop: "1px solid rgba(128,128,128,0.35)" }}>
                      <td className="px-2 py-2 text-start">{bulkName(r.name, r.line)}</td>
                      <td className="px-2 py-2" dir="ltr">{money(r.paid)}</td>
                      <td className="px-2 py-2" dir="ltr">{money(r.fee)}</td>
                      <td className="px-2 py-2" dir="ltr">{money(r.net)}</td>
                      <td className="px-2 py-2" dir="ltr">{pct(r.effPct)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {s.tab === "bulk" && bulk.bad.length > 0 && !bulk.tooLong && rates.code === "" ? (
          <div className="rounded-xl border p-3" style={AMBER}>
            <h3 className="text-sm font-semibold">{T.badTitle}</h3>
            <ul className="mt-1 list-disc space-y-1 ps-5 text-sm">
              {bulk.bad.slice(0, 20).map((b) => (
                <li key={b.line} className="text-start">
                  {T.badLine(b.line, T.bulkReasons[b.reason] ?? "")}
                </li>
              ))}
              {bulk.bad.length > 20 ? <li className="text-start">{T.moreBad(bulk.bad.length - 20)}</li> : null}
            </ul>
          </div>
        ) : null}
      </section>

      <section className="card p-4">
        <h2 className="text-base font-semibold">{T.limitsTitle}</h2>
        <ul className="mt-2 list-disc space-y-1 ps-5 text-sm">
          {T.limits.map((l) => (
            <li key={l} className="text-start">
              {l}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs opacity-70">{T.privacy}</p>
      </section>

      <div className="sticky bottom-0 z-10 rounded-xl border p-2" style={BAR}>
        <div className="flex flex-col gap-1">
          <div className="truncate text-sm font-medium" dir="auto">
            {lead ? lead.label + ": " + lead.value : T.barIdle}
          </div>
          <div className="min-h-5 text-xs" role="status" aria-live="polite" style={{ color: noticeColor }}>
            {notice.text}
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            <button type="button" className={"btn-primary px-3 " + BTN} onClick={onCopyAll} disabled={!hasResult}>
              {T.copyAll}
            </button>
            <button type="button" className={"btn-secondary px-3 " + BTN} onClick={onDownload} disabled={!hasResult}>
              {T.download}
            </button>
            {canShare ? (
              <button type="button" className={"btn-secondary px-3 " + BTN} onClick={() => void onShare()} disabled={!hasResult}>
                {T.share}
              </button>
            ) : null}
            <button type="button" className={"btn-secondary px-3 " + BTN} onClick={loadExample}>
              {T.loadExample}
            </button>
            <button type="button" className={"btn-secondary px-3 " + BTN} onClick={doUndo} disabled={undoCount === 0}>
              {T.undo}
            </button>
            <button
              type="button"
              className={"btn-ghost px-3 " + BTN}
              style={armed ? AMBER : undefined}
              onClick={doReset}
            >
              {armed ? T.resetSure : T.resetTap}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
