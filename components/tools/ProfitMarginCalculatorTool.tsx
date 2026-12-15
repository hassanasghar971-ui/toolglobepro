"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  MAX_BULK_CHARS,
  calcBulk,
  calcMargin,
  calcOrder,
  calcRoas,
  csvCell,
  fmtMoney,
  fmtNum,
  fmtPct,
  isBlank,
  toCsv,
} from "../../lib/profit-margin-engine";
import { T } from "../../lib/profit-margin-text";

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
const KEY = "tgp-profit-margin-settings";
const TABS = ["margin", "order", "roas", "bulk"] as const;
const MODES = ["cp", "pm", "pk", "cm"] as const;

interface Settings {
  tab: string;
  symbol: string;
  mMode: string;
  mA: string;
  mB: string;
  mUnits: string;
  oPrice: string;
  oCost: string;
  oShip: string;
  oOther: string;
  oFeePct: string;
  oFeeFixed: string;
  oAd: string;
  oReturns: string;
  oUnits: string;
  oTarget: string;
  rSpend: string;
  rRevenue: string;
  rMargin: string;
  rAov: string;
  rTarget: string;
  bText: string;
}

interface Row {
  label: string;
  value: string;
  note: string;
  strong: boolean;
}

const DEFAULTS: Settings = {
  tab: "margin",
  symbol: "$",
  mMode: "cp",
  mA: "",
  mB: "",
  mUnits: "1",
  oPrice: "",
  oCost: "",
  oShip: "",
  oOther: "",
  oFeePct: "",
  oFeeFixed: "",
  oAd: "",
  oReturns: "",
  oUnits: "1",
  oTarget: "20",
  rSpend: "",
  rRevenue: "",
  rMargin: "",
  rAov: "",
  rTarget: "10",
  bText: "",
};

function exampleFor(tab: string): Partial<Settings> {
  if (tab === "order") {
    return {
      oPrice: "50",
      oCost: "18",
      oShip: "5",
      oOther: "1",
      oFeePct: "2.9",
      oFeeFixed: "0.30",
      oAd: "6",
      oReturns: "5",
      oUnits: "100",
      oTarget: "20",
    };
  }
  if (tab === "roas") {
    return { rSpend: "1000", rRevenue: "4000", rMargin: "40", rAov: "50", rTarget: "10" };
  }
  if (tab === "bulk") {
    return { bText: T.exampleBulk };
  }
  return { mMode: "cp", mA: "40", mB: "100", mUnits: "10" };
}

function clean(p: Partial<Settings>): Settings {
  const out = { ...DEFAULTS } as unknown as Record<string, string>;
  const src = p as unknown as Record<string, unknown>;
  for (const k of Object.keys(DEFAULTS)) {
    const v = src[k];
    if (typeof v === "string") out[k] = v.slice(0, MAX_BULK_CHARS + 1);
  }
  if (!(TABS as readonly string[]).includes(out.tab ?? "")) out.tab = "margin";
  if (!(MODES as readonly string[]).includes(out.mMode ?? "")) out.mMode = "cp";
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
    </div>
  );
}

export default function ProfitMarginCalculatorTool() {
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
      setField("bText", t.slice(0, MAX_BULK_CHARS + 1));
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
  const ratio = (n: number) => (Number.isFinite(n) ? fmtNum(n, T.na) + "x" : T.na);

  const margin = calcMargin(s.mMode, s.mA, s.mB, s.mUnits);
  const order = calcOrder({
    price: s.oPrice,
    cost: s.oCost,
    shipping: s.oShip,
    other: s.oOther,
    feePct: s.oFeePct,
    feeFixed: s.oFeeFixed,
    ad: s.oAd,
    returnsPct: s.oReturns,
    units: s.oUnits,
    targetPct: s.oTarget,
  });
  const roas = calcRoas({
    spend: s.rSpend,
    revenue: s.rRevenue,
    marginPct: s.rMargin,
    aov: s.rAov,
    targetPct: s.rTarget,
  });
  const bulk = useMemo(() => calcBulk(s.bText), [s.bText]);

  function applyOrderMargin() {
    if (order.code !== "" || !Number.isFinite(order.beforeAdsMarginPct) || order.beforeAdsMarginPct <= 0) {
      say(T.fillOrderFirst, "warn");
      return;
    }
    pushUndo();
    setField("rMargin", String(Math.round(order.beforeAdsMarginPct * 100) / 100));
    say(T.marginApplied, "info");
  }

  let code = "";
  let rows: Row[] = [];
  let banner = { text: "", good: true };

  if (s.tab === "margin") {
    code = margin.code;
    if (code === "") {
      const lead = s.mMode;
      const rPrice = mk(T.rows.price, money(margin.price), "", true);
      const rCost = mk(T.rows.cost, money(margin.cost), "", true);
      const rProfit = mk(T.rows.profitUnit, money(margin.profit), "", lead === "cp");
      const rMargin = mk(T.rows.margin, pct(margin.marginPct), T.notes.margin, false);
      const rMarkup = mk(T.rows.markup, pct(margin.markupPct), T.notes.markup, false);
      if (lead === "pm" || lead === "pk") {
        rows = [rPrice, rProfit, rMargin, rMarkup];
      } else if (lead === "cm") {
        rows = [rCost, rProfit, rMargin, rMarkup];
      } else {
        rows = [rProfit, rMargin, rMarkup];
      }
      if (margin.units !== 1) {
        rows.push(mk(T.totalFor(T.words.revenue, margin.units), money(margin.totalRevenue), "", false));
        rows.push(mk(T.totalFor(T.words.cost, margin.units), money(margin.totalCost), "", false));
        rows.push(mk(T.totalFor(T.words.profit, margin.units), money(margin.totalProfit), "", false));
      }
    }
  } else if (s.tab === "order") {
    code = order.code;
    if (code === "") {
      rows.push(mk(T.rows.netProfit, money(order.profit), "", true));
      rows.push(mk(T.rows.netMargin, pct(order.marginPct), T.notes.netMargin, false));
      rows.push(mk(T.rows.markupCost, pct(order.markupPct), T.notes.markup, false));
      rows.push(mk(T.rows.beforeAds, money(order.beforeAds), "", false));
      rows.push(mk(T.rows.beforeAdsMargin, pct(order.beforeAdsMarginPct), "", false));
      for (const line of order.lines) {
        rows.push(mk(T.lineLabels[line.key] ?? line.key, money(line.amount), "", false));
      }
      rows.push(
        mk(
          T.rows.breakEvenPrice,
          Number.isFinite(order.breakEvenPrice) ? money(order.breakEvenPrice) : T.notPossible,
          T.notes.breakEvenPrice,
          false,
        ),
      );
      if (!isBlank(s.oTarget)) {
        rows.push(
          mk(
            T.priceForTarget(s.oTarget.trim()),
            Number.isFinite(order.targetPrice) ? money(order.targetPrice) : T.notPossible,
            "",
            false,
          ),
        );
      }
      if (order.units !== 1) {
        rows.push(mk(T.totalProfitFor(order.units), money(order.totalProfit), "", false));
      }
      banner =
        order.profit >= 0
          ? { text: T.orderGood(money(order.profit), pct(order.marginPct)), good: true }
          : { text: T.orderBad(money(Math.abs(order.profit))), good: false };
    }
  } else if (s.tab === "roas") {
    code = roas.code;
    if (code === "") {
      rows.push(mk(T.rows.roas, ratio(roas.roas), "", true));
      rows.push(mk(T.rows.breakEvenRoas, ratio(roas.breakEvenRoas), T.notes.breakEvenRoas, false));
      rows.push(mk(T.rows.roasProfit, money(roas.profit), "", true));
      rows.push(mk(T.rows.roasMargin, pct(roas.marginAfterAdsPct), "", false));
      rows.push(mk(T.rows.acos, pct(roas.acosPct), T.notes.acos, false));
      rows.push(mk(T.rows.maxSpend, money(roas.maxSpend), "", false));
      if (roas.hasTarget) {
        rows.push(
          mk(
            T.neededRoasFor(s.rTarget.trim()),
            Number.isFinite(roas.neededRoas) ? ratio(roas.neededRoas) : T.notPossible,
            "",
            false,
          ),
        );
      }
      if (roas.hasAov) {
        rows.push(mk(T.rows.orders, fmtNum(roas.orders, T.na), "", false));
        rows.push(mk(T.rows.cpa, money(roas.cpa), "", false));
        rows.push(mk(T.rows.breakEvenCpa, money(roas.breakEvenCpa), "", false));
      }
      banner =
        roas.profit >= 0
          ? { text: T.roasGood(ratio(roas.roas), ratio(roas.breakEvenRoas)), good: true }
          : { text: T.roasBad(ratio(roas.roas), ratio(roas.breakEvenRoas)), good: false };
    }
  } else {
    if (isBlank(s.bText)) code = "empty";
    else if (bulk.tooLong) code = "toolong";
    else if (bulk.rows.length === 0) code = "nodata";
    if (code === "") {
      rows.push(mk(T.rows.bulkProfit, money(bulk.totalProfit), "", true));
      rows.push(mk(T.rows.bulkMargin, pct(bulk.marginPct), T.notes.margin, false));
      rows.push(mk(T.rows.bulkMarkup, pct(bulk.markupPct), T.notes.markup, false));
      rows.push(mk(T.rows.bulkRevenue, money(bulk.totalRevenue), "", false));
      rows.push(mk(T.rows.bulkCost, money(bulk.totalCost), "", false));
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
        [
          bulkName(r.name, r.line).split("\t").join(" "),
          fx(r.cost),
          fx(r.price),
          String(r.qty),
          fx(r.profit),
          fx(r.marginPct),
          fx(r.markupPct),
          fx(r.lineProfit),
        ].join("\t"),
      );
    }
    lines.push(["", "", "", "", "", fx(bulk.marginPct), fx(bulk.markupPct), fx(bulk.totalProfit)].join("\t"));
    return lines.join("\n");
  }

  function bulkCsv(): string {
    const table: string[][] = [T.csvBulkHeaders.map((h) => csvCell(h, false))];
    for (const r of bulk.rows) {
      table.push([
        csvCell(bulkName(r.name, r.line), true),
        fx(r.cost),
        fx(r.price),
        String(r.qty),
        fx(r.profit),
        fx(r.marginPct),
        fx(r.markupPct),
        fx(r.lineProfit),
      ]);
    }
    table.push(["", "", "", "", "", fx(bulk.marginPct), fx(bulk.markupPct), fx(bulk.totalProfit)]);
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
    const ok = saveFile("profit-margin-results.csv", csv);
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

  const mf = T.marginFields[s.mMode] ?? { a: "", b: "" };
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
        <label htmlFor="pm-symbol" className="text-sm font-medium">
          {T.symbolLabel}
        </label>
        <input
          id="pm-symbol"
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

        {s.tab === "margin" ? (
          <div className="space-y-3">
            <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={T.modesLabel}>
              {MODES.map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={s.mMode === m}
                  className={"chip " + BTN}
                  style={s.mMode === m ? ACTIVE : BORDER}
                  onClick={() => setField("mMode", m)}
                >
                  {T.modes[m]}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field id="pm-a" label={mf.a} value={s.mA} onChange={(v) => setField("mA", v)} placeholder={T.ph} />
              <Field id="pm-b" label={mf.b} value={s.mB} onChange={(v) => setField("mB", v)} placeholder={T.ph} />
              <Field
                id="pm-u"
                label={T.unitsLabel}
                value={s.mUnits}
                onChange={(v) => setField("mUnits", v)}
                placeholder="1"
              />
            </div>
          </div>
        ) : null}

        {s.tab === "order" ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field id="po-price" label={T.orderFields.price} value={s.oPrice} onChange={(v) => setField("oPrice", v)} placeholder={T.ph} />
            <Field id="po-cost" label={T.orderFields.cost} value={s.oCost} onChange={(v) => setField("oCost", v)} placeholder={T.ph} />
            <Field id="po-ship" label={T.orderFields.shipping} value={s.oShip} onChange={(v) => setField("oShip", v)} placeholder="0" />
            <Field id="po-other" label={T.orderFields.other} value={s.oOther} onChange={(v) => setField("oOther", v)} placeholder="0" />
            <Field id="po-feepct" label={T.orderFields.feePct} value={s.oFeePct} onChange={(v) => setField("oFeePct", v)} placeholder="0" />
            <Field id="po-feefix" label={T.orderFields.feeFixed} value={s.oFeeFixed} onChange={(v) => setField("oFeeFixed", v)} placeholder="0" />
            <Field id="po-ad" label={T.orderFields.ad} value={s.oAd} onChange={(v) => setField("oAd", v)} placeholder="0" />
            <Field id="po-ret" label={T.orderFields.returns} value={s.oReturns} onChange={(v) => setField("oReturns", v)} placeholder="0" />
            <Field id="po-target" label={T.orderFields.target} value={s.oTarget} onChange={(v) => setField("oTarget", v)} placeholder="20" />
            <Field id="po-units" label={T.orderFields.units} value={s.oUnits} onChange={(v) => setField("oUnits", v)} placeholder="1" />
          </div>
        ) : null}

        {s.tab === "roas" ? (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field id="pr-spend" label={T.roasFields.spend} value={s.rSpend} onChange={(v) => setField("rSpend", v)} placeholder={T.ph} />
              <Field id="pr-rev" label={T.roasFields.revenue} value={s.rRevenue} onChange={(v) => setField("rRevenue", v)} placeholder={T.ph} />
              <Field id="pr-margin" label={T.roasFields.margin} value={s.rMargin} onChange={(v) => setField("rMargin", v)} placeholder="40" />
              <Field id="pr-aov" label={T.roasFields.aov} value={s.rAov} onChange={(v) => setField("rAov", v)} placeholder="50" />
              <Field id="pr-target" label={T.roasFields.target} value={s.rTarget} onChange={(v) => setField("rTarget", v)} placeholder="10" />
            </div>
            <button type="button" className={"btn-ghost px-3 " + BTN} onClick={applyOrderMargin}>
              {T.applyMargin}
            </button>
          </div>
        ) : null}

        {s.tab === "bulk" ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="pm-bulk" className="text-sm font-medium">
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
              id="pm-bulk"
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
              <table className="w-full min-w-[34rem] text-sm">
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
                      <td className="px-2 py-2" dir="ltr">{money(r.cost)}</td>
                      <td className="px-2 py-2" dir="ltr">{money(r.price)}</td>
                      <td className="px-2 py-2" dir="ltr">{String(r.qty)}</td>
                      <td className="px-2 py-2" dir="ltr">{money(r.profit)}</td>
                      <td className="px-2 py-2" dir="ltr">{pct(r.marginPct)}</td>
                      <td className="px-2 py-2" dir="ltr">{pct(r.markupPct)}</td>
                      <td className="px-2 py-2" dir="ltr">{money(r.lineProfit)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {s.tab === "bulk" && bulk.bad.length > 0 && !bulk.tooLong ? (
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
