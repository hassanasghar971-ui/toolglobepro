"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  HOWS,
  MAX_APPLIANCES,
  MAX_BACKUP_CHARS,
  MAX_CURRENCY,
  MAX_FIELD,
  MAX_LINK_CHARS,
  MAX_NAME,
  MAX_TIERS,
  MODES,
  UNDO_LIMIT,
  appliancesCsv,
  billUnits,
  computeAll,
  defaultSnapshot,
  exampleSnapshot,
  fmtMoney,
  fmtPct,
  fmtRate,
  fmtUnits,
  makeBackup,
  newAppliance,
  newTier,
  parseBackup,
  parseShareHash,
  parseStored,
  shareHash,
  toPlain,
} from "../../lib/electricity-bill-engine";
import type { Appliance, BillResult, Snapshot } from "../../lib/electricity-bill-engine";
import { T } from "../../lib/electricity-bill-text";

const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 shrink-0 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const RED = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };
const SETTINGS_KEY = "tgp-electricity-bill-settings";
const DATA_KEY = "tgp-electricity-bill-data";

interface RowItem {
  label: string;
  value: string;
  strong?: boolean;
}

function timeNow(): string {
  const d = new Date();
  return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
}

async function readFileText(file: File): Promise<string> {
  const delays = [0, 300, 900];
  for (let i = 0; i < delays.length; i += 1) {
    const wait = delays[i] ?? 0;
    if (wait > 0) {
      await new Promise<void>((resolve) => {
        window.setTimeout(resolve, wait);
      });
    }
    try {
      const t = await file.text();
      return t;
    } catch {
      /* try the next way */
    }
    try {
      const t = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
        reader.onerror = () => reject(new Error("read"));
        reader.readAsText(file);
      });
      return t;
    } catch {
      /* retry after a short wait */
    }
  }
  throw new Error("read failed");
}

function Field(props: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint?: string;
  text?: boolean;
  max?: number;
  placeholder?: string;
}) {
  const max = props.max ?? MAX_FIELD;
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium">{props.label}</span>
      <input
        className="input min-h-11 w-full"
        type="text"
        inputMode={props.text ? "text" : "decimal"}
        dir={props.text ? "auto" : "ltr"}
        autoComplete="off"
        maxLength={max}
        placeholder={props.placeholder ?? ""}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value.slice(0, max))}
      />
      {props.hint ? <span className="text-xs opacity-75">{props.hint}</span> : null}
    </label>
  );
}

function ResultRow(props: { item: RowItem; onCopy: (t: string) => void }) {
  const text = props.item.label + ": " + props.item.value;
  return (
    <li className="flex items-start justify-between gap-2 border-b py-2" style={BORDER}>
      <div className="min-w-0 flex-1">
        <p className="text-sm opacity-80">{props.item.label}</p>
        <p className={props.item.strong ? "break-words text-lg font-bold" : "break-words font-medium"} dir="ltr">
          {props.item.value}
        </p>
      </div>
      <button
        type="button"
        className={"btn-ghost " + BTN}
        aria-label={T.buttons.copy + ": " + props.item.label}
        onClick={() => props.onCopy(text)}
      >
        {T.buttons.copy}
      </button>
    </li>
  );
}

export default function ElectricityBillCalculatorTool() {
  const [snap, setSnap] = useState(defaultSnapshot);
  const [remember, setRemember] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [savedAt, setSavedAt] = useState("");
  const [saveFailed, setSaveFailed] = useState(false);
  const [readFailed, setReadFailed] = useState(false);
  const [undoStack, setUndoStack] = useState([] as Snapshot[]);
  const [armed, setArmed] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [fileKey, setFileKey] = useState(0);
  const resultRef = useRef(null as unknown as HTMLDivElement);
  const fileRef = useRef(null as unknown as HTMLInputElement);
  const armTimer = useRef(0);
  const noticeTimer = useRef(0);
  const saveTimer = useRef(0);
  const skipSave = useRef(false);

  const flash = useCallback((msg: string) => {
    setNotice(msg);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 6000);
  }, []);

  /* load saved data, or a shared link */
  useEffect(() => {
    try {
      let rem = true;
      const s = window.localStorage.getItem(SETTINGS_KEY);
      if (s !== null) {
        const o = JSON.parse(s) as { remember?: boolean };
        if (o.remember === false) rem = false;
      }
      setRemember(rem);
      const fromLink = parseShareHash(window.location.hash);
      if (fromLink.ok) {
        skipSave.current = true;
        setSnap(fromLink.snap);
        setNotice(T.status.fromLink);
        try {
          window.history.replaceState(null, "", window.location.pathname + window.location.search);
        } catch {
          /* ignore */
        }
      } else if (rem) {
        const d = window.localStorage.getItem(DATA_KEY);
        if (d !== null) {
          const p = parseStored(d);
          if (p.ok) setSnap(p.snap);
        }
      }
    } catch {
      /* storage blocked: the tool still works */
    }
    setCanShare(typeof navigator.share === "function");
    setLoaded(true);
    return undefined;
  }, []);

  /* save after changes, 300 ms debounce */
  useEffect(() => {
    if (!loaded) return undefined;
    if (skipSave.current) {
      skipSave.current = false;
      return undefined;
    }
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      try {
        window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ remember }));
        if (remember) {
          window.localStorage.setItem(DATA_KEY, JSON.stringify(toPlain(snap)));
          setSavedAt(timeNow());
        } else {
          window.localStorage.removeItem(DATA_KEY);
          setSavedAt("");
        }
        setSaveFailed(false);
      } catch {
        setSaveFailed(true);
      }
    }, 300);
    return () => window.clearTimeout(saveTimer.current);
  }, [snap, remember, loaded]);

  useEffect(() => {
    return () => {
      window.clearTimeout(armTimer.current);
      window.clearTimeout(noticeTimer.current);
    };
  }, []);

  const view = useMemo(() => {
    try {
      return { crashed: false, all: computeAll(snap) };
    } catch {
      return { crashed: true, all: computeAll(defaultSnapshot()) };
    }
  }, [snap]);

  const all = view.all;
  const bill = all.bill;
  const ap = all.appl;
  const apBill = all.applBill;
  const pr = snap.pricing;
  const bu = billUnits(snap);
  const money = (n: number): string => fmtMoney(n, pr.currency);
  const isBill = snap.tab === "bill";

  /* ---------- state helpers ---------- */

  const update = (patch: Partial<Snapshot>) => setSnap((s) => ({ ...s, ...patch }));
  const updatePricing = (patch: Partial<Snapshot["pricing"]>) =>
    setSnap((s) => ({ ...s, pricing: { ...s.pricing, ...patch } }));
  const pushUndo = () => setUndoStack((st) => [...st.slice(-(UNDO_LIMIT - 1)), snap]);

  const editAppliance = (id: number, patch: Partial<Appliance>) =>
    setSnap((s) => ({
      ...s,
      appliances: s.appliances.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }));
  const editTier = (id: number, patch: { upTo?: string; rate?: string }) =>
    setSnap((s) => ({
      ...s,
      pricing: {
        ...s.pricing,
        tiers: s.pricing.tiers.map((t) => (t.id === id ? { ...t, ...patch } : t)),
      },
    }));

  const focusResult = () => {
    window.setTimeout(() => {
      const el = resultRef.current;
      if (!el) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      el.focus({ preventScroll: true });
    }, 80);
  };

  const addAppliance = (name: string, watts: string, hours: string) => {
    if (snap.appliances.length >= MAX_APPLIANCES) {
      flash(T.status.maxRows(MAX_APPLIANCES));
      return;
    }
    pushUndo();
    update({ appliances: [...snap.appliances, newAppliance(name, watts, hours)] });
  };

  const removeAppliance = (id: number) => {
    pushUndo();
    update({ appliances: snap.appliances.filter((a) => a.id !== id) });
  };

  const addTier = () => {
    if (pr.tiers.length >= MAX_TIERS) {
      flash(T.status.maxTiers(MAX_TIERS));
      return;
    }
    pushUndo();
    updatePricing({ tiers: [...pr.tiers, newTier("", "")] });
  };

  const removeTier = (id: number) => {
    pushUndo();
    updatePricing({ tiers: pr.tiers.filter((t) => t.id !== id) });
  };

  const loadExample = () => {
    pushUndo();
    setSnap(exampleSnapshot(snap.tab, T.example.names));
    setError("");
    flash(T.status.exampleLoaded);
    focusResult();
  };

  const undo = () => {
    if (undoStack.length === 0) {
      flash(T.status.nothingToUndo);
      return;
    }
    const last = undoStack[undoStack.length - 1] ?? snap;
    setUndoStack((st) => st.slice(0, st.length - 1));
    setSnap({ ...last, tab: snap.tab });
    flash(T.status.undone);
  };

  const resetTap = () => {
    if (!armed) {
      setArmed(true);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => setArmed(false), 5000);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    pushUndo();
    setSnap({ ...defaultSnapshot(), tab: snap.tab });
    setError("");
    flash(T.status.resetDone);
  };

  /* ---------- copy, download, share ---------- */

  const copyText = async (text: string, okMsg: string): Promise<void> => {
    try {
      await navigator.clipboard.writeText(text);
      flash(okMsg);
      return;
    } catch {
      /* try the old way */
    }
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      if (ok) {
        flash(okMsg);
      } else {
        setError(T.errors.copyFailed);
      }
    } catch {
      setError(T.errors.copyFailed);
    }
  };

  const download = (name: string, text: string, mime: string, bom: boolean) => {
    try {
      const parts: BlobPart[] = bom ? [String.fromCharCode(0xfeff), text] : [text];
      const blob = new Blob(parts, { type: mime + ";charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      flash(T.status.downloaded(name));
    } catch {
      setError(T.errors.downloadFailed);
    }
  };

  /* ---------- rows and text for results ---------- */

  const makeRows = (b: BillResult): RowItem[] => {
    const rows: RowItem[] = [];
    rows.push({ label: T.rows.units, value: fmtUnits(b.units) });
    b.lines.forEach((l) => {
      rows.push({
        label: T.rows.tierLabel(fmtUnits(l.from), l.to < 0 ? "" : fmtUnits(l.to)),
        value: T.rows.lineValue(fmtUnits(l.units), fmtRate(l.rate), money(l.amount)),
      });
    });
    rows.push({ label: T.rows.energy, value: money(b.energy) });
    if (b.addRate > 0) rows.push({ label: T.rows.add(fmtRate(b.addRate)), value: money(b.adjust) });
    if (b.fixed > 0) rows.push({ label: T.rows.fixed, value: money(b.fixed) });
    rows.push({ label: T.rows.subtotal, value: money(b.subtotal) });
    if (b.taxPct > 0) rows.push({ label: T.rows.tax(fmtPct(b.taxPct)), value: money(b.tax) });
    if (b.fees > 0) rows.push({ label: T.rows.fees, value: money(b.fees) });
    rows.push({ label: T.rows.total, value: money(b.total), strong: true });
    rows.push({ label: T.rows.perUnit, value: money(b.perUnit) });
    return rows;
  };

  const ranked = ap.rows
    .map((r, i) => ({ r, n: i + 1, name: (snap.appliances[i]?.name ?? "").trim() }))
    .filter((x) => x.r.state === "ok")
    .sort((x, y) => y.r.kwh - x.r.kwh);

  const ready = isBill ? bill.ok : ap.counted > 0;

  const buildSummary = (): string => {
    const lines: string[] = [];
    if (isBill) {
      lines.push(T.sum.billTitle);
      if (bill.ok) {
        makeRows(bill).forEach((r) => lines.push(r.label + ": " + r.value));
      } else {
        lines.push(T.sum.incomplete);
      }
    } else {
      lines.push(T.sum.applTitle);
      if (ap.counted > 0) {
        lines.push(T.sum.totalKwh + ": " + fmtUnits(ap.totalKwh));
        if (apBill.ok) lines.push(T.sum.estBill + ": " + money(apBill.total));
        ranked.forEach((x) => {
          const share = ap.totalKwh > 0 ? (x.r.kwh / ap.totalKwh) * 100 : 0;
          const nm = x.name.length > 0 ? x.name : T.appl.unnamed(x.n);
          lines.push(nm + ": " + fmtUnits(x.r.kwh) + " kWh (" + fmtPct(share) + "%)");
        });
      } else {
        lines.push(T.sum.incomplete);
      }
    }
    lines.push(T.sum.footer);
    return lines.join("\n");
  };

  const makeLink = (): string => window.location.origin + window.location.pathname + shareHash(snap);

  const copyLink = async (): Promise<void> => {
    const link = makeLink();
    if (link.length > MAX_LINK_CHARS) {
      setError(T.errors.linkTooLong);
      return;
    }
    await copyText(link, T.status.linkCopied);
  };

  const doShare = async (): Promise<void> => {
    try {
      const link = makeLink();
      const url = link.length <= MAX_LINK_CHARS ? link : window.location.origin + window.location.pathname;
      await navigator.share({ title: T.share.title, text: buildSummary(), url });
    } catch {
      /* cancelled */
    }
  };

  const saveBackup = () =>
    download("electricity-bill-backup.json", makeBackup(snap), "application/json", false);

  const downloadCsv = () =>
    download(
      "appliances-electricity.csv",
      appliancesCsv(snap.appliances, ap, T.csv.headers, T.csv.total),
      "text/csv",
      true,
    );

  const onPickFile = async (file: File): Promise<void> => {
    setReadFailed(false);
    try {
      if (file.size > MAX_BACKUP_CHARS * 4) {
        setError(T.errors.restore.tooBig ?? "");
        return;
      }
      const text = await readFileText(file);
      const p = parseBackup(text);
      if (!p.ok) {
        setError(T.errors.restore[p.problem] ?? T.errors.restore.notJson ?? "");
        return;
      }
      pushUndo();
      setSnap(p.snap);
      setError("");
      flash(T.status.restored);
      focusResult();
    } catch {
      setReadFailed(true);
      setError(T.errors.readFailed);
    } finally {
      setFileKey((k) => k + 1);
    }
  };

  const renderProblems = (codes: string[]) => (
    <ul className="flex flex-col gap-2">
      {codes.map((code) => {
        const neutral = code.indexOf("blank") === 0 || code === "unitsBlank";
        return (
          <li key={code} className="rounded-xl border p-3 text-sm" style={neutral ? BORDER : AMBER}>
            {neutral ? null : <strong>{T.result.cannotUse} </strong>}
            {T.problems[code] ?? code}
          </li>
        );
      })}
    </ul>
  );

  const headline = isBill
    ? bill.ok
      ? T.headline.bill(money(bill.total), fmtUnits(bill.units))
      : T.headline.waiting
    : ap.counted > 0
      ? apBill.ok
        ? T.headline.applBill(fmtUnits(ap.totalKwh), money(apBill.total))
        : T.headline.applKwh(fmtUnits(ap.totalKwh))
      : T.headline.waiting;

  const saveLine = savedAt.length > 0 ? T.save.savedAt(savedAt) : remember ? T.save.notYet : T.save.off;

  /* ---------- render ---------- */

  return (
    <div className="flex flex-col gap-4">
      {error.length > 0 ? (
        <div role="alert" className="rounded-xl border p-3 text-sm" style={RED}>
          <p>{error}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {readFailed ? (
              <button type="button" className={"btn-secondary " + BTN} onClick={() => window.location.reload()}>
                {T.buttons.refresh}
              </button>
            ) : null}
            <button type="button" className={"btn-ghost " + BTN} onClick={() => setError("")}>
              {T.buttons.dismiss}
            </button>
          </div>
        </div>
      ) : null}

      {view.crashed ? (
        <div role="alert" className="rounded-xl border p-3 text-sm" style={RED}>
          <p>{T.errors.crashed}</p>
          <button type="button" className={"btn-secondary mt-2 " + BTN} onClick={() => window.location.reload()}>
            {T.buttons.refresh}
          </button>
        </div>
      ) : null}

      {saveFailed ? (
        <div role="alert" className="rounded-xl border p-3 text-sm" style={RED}>
          <p>{T.errors.saveFailed}</p>
          <button type="button" className={"btn-secondary mt-2 " + BTN} onClick={saveBackup}>
            {T.buttons.saveBackup}
          </button>
        </div>
      ) : null}

      <div role="tablist" aria-label={T.tabs.label} className="flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          role="tab"
          aria-selected={isBill}
          className={"chip " + BTN}
          style={isBill ? ACTIVE : BORDER}
          onClick={() => update({ tab: "bill" })}
        >
          {T.tabs.bill}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={!isBill}
          className={"chip " + BTN}
          style={!isBill ? ACTIVE : BORDER}
          onClick={() => update({ tab: "appliances" })}
        >
          {T.tabs.appliances}
        </button>
      </div>

      {isBill ? (
        <section className="card flex flex-col gap-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold">{T.billCard.title}</h2>
            <button type="button" className={"btn-secondary " + BTN} onClick={loadExample}>
              {T.buttons.example}
            </button>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={T.billCard.howLabel}>
            {HOWS.map((h) => (
              <button
                key={h}
                type="button"
                aria-pressed={snap.how === h}
                className={"chip " + BTN}
                style={snap.how === h ? ACTIVE : BORDER}
                onClick={() => update({ how: h })}
              >
                {h === "units" ? T.billCard.howUnits : T.billCard.howReadings}
              </button>
            ))}
          </div>
          {snap.how === "units" ? (
            <Field
              label={T.billCard.units}
              value={snap.units}
              hint={T.billCard.unitsHint}
              onChange={(v) => update({ units: v })}
            />
          ) : (
            <div className="flex flex-col gap-2">
              <div className="grid grid-cols-2 gap-2">
                <Field label={T.billCard.prev} value={snap.prev} onChange={(v) => update({ prev: v })} />
                <Field label={T.billCard.curr} value={snap.curr} onChange={(v) => update({ curr: v })} />
              </div>
              <p className="text-xs opacity-75">{T.billCard.readingsHint}</p>
              {bu.problem.length === 0 ? (
                <p className="text-sm font-medium">{T.billCard.readingsResult(fmtUnits(bu.value))}</p>
              ) : null}
            </div>
          )}
        </section>
      ) : (
        <section className="card flex flex-col gap-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold">{T.applCard.title}</h2>
            <button type="button" className={"btn-secondary " + BTN} onClick={loadExample}>
              {T.buttons.example}
            </button>
          </div>
          <div>
            <p className="mb-1 text-sm font-medium">{T.applCard.presetsLabel}</p>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {T.presets.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  className={"chip " + BTN}
                  style={BORDER}
                  onClick={() => addAppliance(p.name, p.watts, p.hours)}
                >
                  {"+ " + p.name}
                </button>
              ))}
            </div>
            <p className="mt-1 text-xs opacity-75">{T.applCard.presetsNote}</p>
          </div>
          <ul className="flex flex-col gap-3">
            {snap.appliances.map((a, idx) => {
              const rr = ap.rows[idx];
              return (
                <li key={a.id} className="rounded-xl border p-3" style={BORDER}>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold">{T.applCard.rowTitle(idx + 1)}</span>
                    <button
                      type="button"
                      className={"btn-ghost " + BTN}
                      aria-label={T.buttons.removeRow(idx + 1)}
                      onClick={() => removeAppliance(a.id)}
                    >
                      {T.buttons.remove}
                    </button>
                  </div>
                  <div className="flex flex-col gap-2">
                    <Field
                      label={T.applCard.name}
                      text
                      max={MAX_NAME}
                      placeholder={T.applCard.namePlaceholder}
                      value={a.name}
                      onChange={(v) => editAppliance(a.id, { name: v })}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <Field label={T.applCard.watts} value={a.watts} onChange={(v) => editAppliance(a.id, { watts: v })} />
                      <Field label={T.applCard.qty} value={a.qty} onChange={(v) => editAppliance(a.id, { qty: v })} />
                      <Field label={T.applCard.hours} value={a.hours} onChange={(v) => editAppliance(a.id, { hours: v })} />
                      <Field label={T.applCard.days} value={a.days} onChange={(v) => editAppliance(a.id, { days: v })} />
                    </div>
                    {rr && rr.state === "ok" ? (
                      <p className="text-sm font-medium">{T.applCard.rowKwh(fmtUnits(rr.kwh))}</p>
                    ) : null}
                    {rr && rr.state === "bad" ? (
                      <p className="rounded-lg border p-2 text-sm" style={AMBER}>
                        <strong>{T.result.cannotUse} </strong>
                        {T.rowProblems[rr.problem] ?? ""}
                      </p>
                    ) : null}
                    {rr && rr.state === "blank" ? <p className="text-xs opacity-75">{T.applCard.rowBlank}</p> : null}
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="flex items-center justify-between gap-2">
            <button type="button" className={"btn-secondary " + BTN} onClick={() => addAppliance("", "", "")}>
              {T.buttons.addAppliance}
            </button>
            <span className="text-xs opacity-75">{T.applCard.count(snap.appliances.length, MAX_APPLIANCES)}</span>
          </div>
        </section>
      )}

      <section className="card flex flex-col gap-3 p-4">
        <h2 className="text-base font-semibold">{T.pricing.title}</h2>
        <p className="text-sm opacity-80">{T.pricing.notReal}</p>
        <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={T.pricing.modeLabel}>
          {MODES.map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={pr.mode === m}
              className={"chip " + BTN}
              style={pr.mode === m ? ACTIVE : BORDER}
              onClick={() => {
                pushUndo();
                updatePricing({ mode: m });
              }}
            >
              {T.pricing.modes[m] ?? m}
            </button>
          ))}
        </div>
        <p className="text-sm">{T.pricing.modeHelp[pr.mode] ?? ""}</p>

        {pr.mode === "flat" ? (
          <Field label={T.pricing.flatRate} value={pr.flatRate} onChange={(v) => updatePricing({ flatRate: v })} />
        ) : (
          <div className="flex flex-col gap-2">
            <ul className="flex flex-col gap-2">
              {pr.tiers.map((t, i) => (
                <li key={t.id} className="rounded-xl border p-3" style={BORDER}>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold">{T.pricing.tierLabel(i + 1)}</span>
                    <button
                      type="button"
                      className={"btn-ghost " + BTN}
                      aria-label={T.buttons.removeTier(i + 1)}
                      onClick={() => removeTier(t.id)}
                    >
                      {T.buttons.remove}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Field
                      label={T.pricing.tierUpTo}
                      value={t.upTo}
                      placeholder={i === pr.tiers.length - 1 ? T.pricing.andAbove : ""}
                      onChange={(v) => editTier(t.id, { upTo: v })}
                    />
                    <Field label={T.pricing.tierRate} value={t.rate} onChange={(v) => editTier(t.id, { rate: v })} />
                  </div>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between gap-2">
              <button type="button" className={"btn-secondary " + BTN} onClick={addTier}>
                {T.buttons.addTier}
              </button>
              <span className="text-xs opacity-75">{pr.tiers.length + " / " + MAX_TIERS}</span>
            </div>
            <p className="text-xs opacity-75">{T.pricing.tierHint}</p>
          </div>
        )}

        <h3 className="mt-1 text-sm font-semibold">{T.pricing.extrasTitle}</h3>
        <div className="grid grid-cols-2 gap-2">
          <Field label={T.pricing.add} value={pr.perUnitAdd} onChange={(v) => updatePricing({ perUnitAdd: v })} />
          <Field label={T.pricing.fixed} value={pr.fixedCharge} onChange={(v) => updatePricing({ fixedCharge: v })} />
          <Field label={T.pricing.tax} value={pr.taxPct} onChange={(v) => updatePricing({ taxPct: v })} />
          <Field label={T.pricing.fees} value={pr.flatFees} onChange={(v) => updatePricing({ flatFees: v })} />
        </div>
        <Field
          label={T.pricing.currency}
          text
          max={MAX_CURRENCY}
          hint={T.pricing.currencyHint}
          value={pr.currency}
          onChange={(v) => updatePricing({ currency: v })}
        />
        <p className="text-xs opacity-75">{T.pricing.taxNote}</p>
      </section>

      <section ref={resultRef} tabIndex={-1} className="card flex flex-col gap-3 p-4 outline-none">
        <h2 className="text-base font-semibold">{isBill ? T.result.billTitle : T.result.applTitle}</h2>
        {isBill ? (
          bill.ok ? (
            <ul className="flex flex-col">
              {makeRows(bill).map((r, i) => (
                <ResultRow key={i} item={r} onCopy={(t) => void copyText(t, T.status.copied)} />
              ))}
            </ul>
          ) : (
            renderProblems(bill.problems)
          )
        ) : ap.counted > 0 ? (
          <div className="flex flex-col gap-3">
            <ul className="flex flex-col">
              <ResultRow
                item={{ label: T.appl.totalKwh, value: fmtUnits(ap.totalKwh), strong: true }}
                onCopy={(t) => void copyText(t, T.status.copied)}
              />
              {apBill.ok ? (
                <ResultRow
                  item={{ label: T.appl.estBill, value: money(apBill.total), strong: true }}
                  onCopy={(t) => void copyText(t, T.status.copied)}
                />
              ) : null}
              <ResultRow
                item={{ label: T.appl.perYearKwh, value: fmtUnits(Math.round(ap.totalKwh * 12 * 100) / 100) }}
                onCopy={(t) => void copyText(t, T.status.copied)}
              />
              {apBill.ok ? (
                <ResultRow
                  item={{ label: T.appl.perYearBill, value: money(Math.round(apBill.total * 12 * 100) / 100) }}
                  onCopy={(t) => void copyText(t, T.status.copied)}
                />
              ) : null}
            </ul>
            <p className="text-xs opacity-75">{T.appl.yearNote}</p>
            {apBill.ok ? null : renderProblems(apBill.problems)}
            {ap.bad > 0 ? (
              <p className="rounded-lg border p-2 text-sm" style={AMBER}>
                <strong>{T.result.cannotUse} </strong>
                {T.appl.skipped(ap.bad)}
              </p>
            ) : null}
            <h3 className="text-sm font-semibold">{T.appl.biggest}</h3>
            <ul className="flex flex-col gap-2">
              {ranked.map((x) => {
                const share = ap.totalKwh > 0 ? (x.r.kwh / ap.totalKwh) * 100 : 0;
                const cost = apBill.ok && ap.totalKwh > 0 ? money((apBill.total * x.r.kwh) / ap.totalKwh) : "";
                return (
                  <li key={x.r.id} className="rounded-xl border p-3 text-start text-sm" style={BORDER}>
                    <p className="font-semibold" dir="auto">
                      {x.name.length > 0 ? x.name : T.appl.unnamed(x.n)}
                    </p>
                    <p dir="ltr">{T.appl.itemLine(fmtUnits(x.r.kwh), fmtPct(share), cost)}</p>
                  </li>
                );
              })}
            </ul>
            <p className="text-xs opacity-75">{T.appl.sharesNote}</p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {renderProblems(["blankAppliances"])}
            {ap.bad > 0 ? (
              <p className="rounded-lg border p-2 text-sm" style={AMBER}>
                <strong>{T.result.cannotUse} </strong>
                {T.appl.skipped(ap.bad)}
              </p>
            ) : null}
          </div>
        )}
      </section>

      <section className="card flex flex-col gap-3 p-4">
        <h2 className="text-base font-semibold">{T.save.title}</h2>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="h-5 w-5"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
          />
          <span>{T.save.remember}</span>
        </label>
        <p className="text-sm" role="status">
          {saveLine}
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={"btn-secondary " + BTN} onClick={saveBackup}>
            {T.buttons.saveBackup}
          </button>
          <button type="button" className={"btn-secondary " + BTN} onClick={() => fileRef.current.click()}>
            {T.buttons.openBackup}
          </button>
          <button type="button" className={"btn-secondary " + BTN} onClick={() => void copyLink()}>
            {T.buttons.copyLink}
          </button>
          {canShare ? (
            <button type="button" className={"btn-secondary " + BTN} disabled={!ready} onClick={() => void doShare()}>
              {T.buttons.share}
            </button>
          ) : null}
          <button
            type="button"
            className={"btn-secondary " + BTN}
            disabled={ap.counted === 0}
            onClick={downloadCsv}
          >
            {T.buttons.csv}
          </button>
        </div>
        <input
          key={fileKey}
          ref={fileRef}
          type="file"
          className="hidden"
          accept=".json,application/json,text/plain"
          onChange={(e) => {
            const f = e.target.files ? e.target.files[0] : undefined;
            if (f) void onPickFile(f);
          }}
        />
        <p className="text-xs opacity-75">{T.save.note}</p>
      </section>

      <section className="card flex flex-col gap-2 p-4">
        <h2 className="text-base font-semibold">{T.limits.title}</h2>
        <ul className="flex list-disc flex-col gap-1 ps-5 text-start text-sm">
          {T.limits.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="text-sm font-medium">{T.privacy}</p>
      </section>

      <div
        className="sticky bottom-0 z-10 flex flex-col gap-1 rounded-xl border p-2"
        style={{
          background: "rgba(128,128,128,0.2)",
          backdropFilter: "blur(10px)",
          borderColor: "rgba(128,128,128,0.35)",
        }}
      >
        <p className="truncate text-sm font-semibold">{headline}</p>
        <p className="min-h-5 text-xs" role="status" aria-live="polite">
          {notice}
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            className={"btn-primary " + BTN}
            disabled={!ready}
            onClick={() => void copyText(buildSummary(), T.status.copied)}
          >
            {T.buttons.copySummary}
          </button>
          <button type="button" className={"btn-secondary " + BTN} onClick={loadExample}>
            {T.buttons.example}
          </button>
          <button type="button" className={"btn-secondary " + BTN} disabled={undoStack.length === 0} onClick={undo}>
            {T.buttons.undo}
          </button>
          <button type="button" className={"btn-ghost " + BTN} onClick={resetTap}>
            {armed ? T.buttons.resetArmed : T.buttons.reset}
          </button>
        </div>
      </div>
    </div>
  );
}
