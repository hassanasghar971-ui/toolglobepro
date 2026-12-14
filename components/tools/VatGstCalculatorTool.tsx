"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  DECIMAL_CHOICES,
  DIR_IDS,
  GROUP_IDS,
  KIND_IDS,
  MAX_LINES,
  MAX_NAME,
  RATE_CHOICES,
  SYMBOL_CHOICES,
  TAB_IDS,
  addTax,
  billCalc,
  billToCsv,
  defaultSettings,
  discountCalc,
  emptyLine,
  exampleLines,
  firstNumber,
  formatNumber,
  loadSettings,
  money,
  parseAmount,
  parseRate,
  removeTax,
  roundTo,
  saveSettings,
  trimNumber,
} from "../../lib/tax-calc-engine";
import type { Line, Settings } from "../../lib/tax-calc-engine";
import { TAX_TEXT as T } from "../../lib/tax-calc-text";

interface Row {
  label: string;
  value: string;
  raw: string;
  strong: boolean;
}

const BTN =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const RED_BORDER = { borderColor: "rgba(239,68,68,0.7)" };
const RED_TEXT = { color: "rgb(239,68,68)" };
const BAR = { background: "rgba(128,128,128,0.2)", backdropFilter: "blur(10px)" };

function legacyCopy(text: string): boolean {
  try {
    const box = document.createElement("textarea");
    box.value = text;
    box.setAttribute("readonly", "");
    box.style.position = "fixed";
    box.style.opacity = "0";
    document.body.appendChild(box);
    box.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(box);
    return ok;
  } catch {
    return false;
  }
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    return legacyCopy(text);
  }
  return legacyCopy(text);
}

function saveFile(name: string, text: string, mime: string): void {
  const blob = new Blob(["\ufeff" + text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function Btn(props: { label: string; kind: string; onClick: () => void; disabled?: boolean }) {
  const cls = props.kind === "primary" ? "btn-primary" : props.kind === "secondary" ? "btn-secondary" : "btn-ghost";
  return (
    <button type="button" className={cls + " " + BTN} disabled={props.disabled} onClick={props.onClick}>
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
      style={props.active ? ACTIVE : undefined}
      onClick={props.onClick}
    >
      {props.label}
    </button>
  );
}

function Card(props: { title: string; children: ReactNode }) {
  return (
    <section className="card space-y-3 p-4">
      <h2 className="text-lg font-semibold">{props.title}</h2>
      {props.children}
    </section>
  );
}

function NumField(props: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint: string;
  bad: boolean;
}) {
  return (
    <label className="block text-sm">
      <span className="font-medium">{props.label}</span>
      <input
        type="text"
        inputMode="decimal"
        dir="ltr"
        autoComplete="off"
        maxLength={24}
        className="input mt-1 min-h-11 w-full"
        style={props.bad ? RED_BORDER : undefined}
        aria-invalid={props.bad}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
      />
      <span className="mt-1 block text-xs opacity-70">{props.hint}</span>
    </label>
  );
}

function ResultRow(props: { row: Row; onCopy: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b py-2 last:border-b-0" style={BORDER}>
      <div className="min-w-0">
        <div className="text-sm opacity-80">{props.row.label}</div>
        <div className={props.row.strong ? "text-2xl font-bold" : "text-lg font-semibold"} dir="ltr">
          {props.row.value}
        </div>
      </div>
      <button
        type="button"
        className="btn-ghost inline-flex min-h-11 shrink-0 items-center whitespace-nowrap"
        onClick={props.onCopy}
      >
        {T.copy}
      </button>
    </div>
  );
}

export default function VatGstCalculatorTool() {
  const [settings, setSettings] = useState(() => defaultSettings());
  const [loaded, setLoaded] = useState(false);
  const [notice, setNotice] = useState({ text: "", bad: false });
  const [armed, setArmed] = useState("");
  const [canShare, setCanShare] = useState(false);
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);
  const resultRef = useRef(null as unknown as HTMLDivElement);

  useEffect(() => {
    setSettings(loadSettings());
    setLoaded(true);
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    const id = window.setTimeout(() => saveSettings(settings), 300);
    return () => window.clearTimeout(id);
  }, [settings, loaded]);

  useEffect(() => {
    return () => {
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
    };
  }, []);

  const s = settings;
  const decimals = s.decimals;

  function patch(p: Partial<Settings>): void {
    setSettings((prev) => ({ ...prev, ...p }));
  }

  function setLine(index: number, p: Partial<Line>): void {
    setSettings((prev) => ({
      ...prev,
      lines: prev.lines.map((l, i) => (i === index ? { ...l, ...p } : l)),
    }));
  }

  function flash(text: string, bad?: boolean): void {
    setNotice({ text, bad: bad === true });
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice({ text: "", bad: false }), 4200);
  }

  function arm(id: string): void {
    setArmed(id);
    window.clearTimeout(armTimer.current);
    armTimer.current = window.setTimeout(() => setArmed(""), 5000);
  }

  const rateNum = parseRate(s.rate);
  const rateOk = !Number.isNaN(rateNum);
  const rateText = rateOk ? trimNumber(rateNum) : "";
  const halfRate = rateOk ? trimNumber(rateNum / 2) : "";
  const fmt = (n: number): string => money(n, s.symbol, decimals, s.grouping);
  const plain = (n: number): string => formatNumber(n, decimals, s.grouping);

  const amountNum = parseAmount(s.amount);
  const amountBad = s.amount.trim() !== "" && Number.isNaN(amountNum);
  const single =
    rateOk && !Number.isNaN(amountNum)
      ? s.dir === "remove"
        ? removeTax(amountNum, rateNum, decimals)
        : addTax(amountNum, rateNum, decimals)
      : null;

  const priceNum = parseAmount(s.price);
  const priceBad = s.price.trim() !== "" && Number.isNaN(priceNum);
  const discText = s.discValue.trim();
  const discNum = discText === "" ? 0 : parseAmount(discText);
  let discBad = Number.isNaN(discNum);
  if (!discBad && s.discKind === "percent" && discNum > 100) discBad = true;
  const disc =
    rateOk && !Number.isNaN(priceNum) && !discBad
      ? discountCalc(priceNum, s.discKind, discNum, rateNum, decimals)
      : null;

  const bill = useMemo(
    () => billCalc(s.lines, rateNum, s.include, decimals),
    [s.lines, rateNum, s.include, decimals],
  );

  function mk(label: string, n: number, strong: boolean): Row {
    return { label, value: fmt(n), raw: n.toFixed(decimals), strong };
  }

  function taxRows(tax: number, label: string): Row[] {
    const list: Row[] = [mk(label, tax, false)];
    if (s.split) {
      const h1 = roundTo(tax / 2, decimals);
      const h2 = roundTo(tax - h1, decimals);
      list.push(mk(T.half(1, halfRate), h1, false));
      list.push(mk(T.half(2, halfRate), h2, false));
    }
    return list;
  }

  const rows: Row[] = [];
  let title = "";
  if (s.tab === "single" && single !== null) {
    if (s.dir === "remove") {
      title = T.titleRemove(rateText);
      rows.push(mk(T.withTax, single.gross, false));
      taxRows(single.tax, T.taxIn(rateText)).forEach((r) => rows.push(r));
      rows.push(mk(T.beforeTax, single.net, true));
    } else {
      title = T.titleAdd(rateText);
      rows.push(mk(T.beforeTax, single.net, false));
      taxRows(single.tax, T.taxAt(rateText)).forEach((r) => rows.push(r));
      rows.push(mk(T.withTax, single.gross, true));
    }
  }
  if (s.tab === "discount" && disc !== null) {
    title = T.titleDiscount(rateText);
    rows.push(mk(T.original, disc.price, false));
    rows.push(mk(T.saveAt(trimNumber(disc.percentOff)), disc.saving, false));
    rows.push(mk(T.afterDiscount, disc.discounted, false));
    if (rateNum > 0) taxRows(disc.tax, T.taxAt(rateText)).forEach((r) => rows.push(r));
    rows.push(mk(T.youPay, disc.total, true));
  }

  const strongRow = rows.find((r) => r.strong);

  let headline = T.headlineEmpty;
  if (s.tab === "bill") {
    if (bill.used > 0) headline = T.billHeadline(bill.used, fmt(bill.gross));
  } else if (strongRow !== undefined) {
    headline = strongRow.label + ": " + strongRow.value;
  }

  const problems: string[] = [];
  if (s.tab === "single" && amountBad) problems.push(T.amountBad);
  if (s.tab === "discount") {
    if (priceBad) problems.push(T.amountBad);
    if (discBad) problems.push(s.discKind === "percent" ? T.discPercentBad : T.discAmountBad);
  }
  if (!rateOk) problems.push(T.rateBad);
  if (s.tab === "bill" && bill.bad > 0) problems.push(T.linesBad(bill.bad));

  function billReport(): string {
    const out: string[] = [T.reportBillTitle(s.include)];
    bill.lines.forEach((l, i) => {
      if (l.state !== "ok") return;
      out.push(
        T.textLine(
          i + 1,
          l.name === "" ? T.unnamed : l.name,
          String(l.qty),
          plain(l.unit),
          String(l.rate),
          plain(l.net),
          plain(l.tax),
          plain(l.gross),
        ),
      );
    });
    out.push("");
    bill.groups.forEach((g) => {
      out.push(T.groupLine(String(g.rate), plain(g.net), plain(g.tax), plain(g.gross)));
    });
    out.push(T.netTotal + ": " + fmt(bill.net));
    out.push(T.taxTotal + ": " + fmt(bill.tax));
    out.push(T.grandTotal + ": " + fmt(bill.gross));
    return out.join("\n");
  }

  function buildReport(): string {
    if (s.tab === "bill") return bill.used > 0 ? billReport() : "";
    if (rows.length === 0) return "";
    return [title].concat(rows.map((r) => r.label + ": " + r.value)).join("\n");
  }

  async function doCopy(text: string, message: string): Promise<void> {
    if (text === "") {
      flash(T.nothingToCopy, true);
      return;
    }
    const ok = await copyText(text);
    flash(ok ? message : T.copyFailed, !ok);
  }

  function copyTotal(): void {
    if (s.tab === "bill") {
      void doCopy(bill.used > 0 ? bill.gross.toFixed(decimals) : "", T.copiedTotal);
      return;
    }
    void doCopy(strongRow === undefined ? "" : strongRow.raw, T.copiedTotal);
  }

  async function pasteAmount(): Promise<void> {
    try {
      const text = await navigator.clipboard.readText();
      const num = firstNumber(text);
      if (num === "") {
        flash(T.pasteEmpty, true);
        return;
      }
      if (s.tab === "discount") patch({ price: num });
      else patch({ amount: num });
      flash(T.pasted(num));
    } catch {
      flash(T.pasteDenied, true);
    }
  }

  function scrollToResult(): void {
    window.setTimeout(() => {
      if (resultRef.current) resultRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 60);
  }

  function loadExample(): void {
    if (s.tab === "single") {
      patch({ amount: s.dir === "remove" ? "1180" : "1000", rate: "18" });
    } else if (s.tab === "discount") {
      patch({ price: "2500", discKind: "percent", discValue: "20", rate: "18" });
    } else {
      patch({ lines: exampleLines(), rate: "18", include: false });
    }
    flash(T.exampleLoaded);
    scrollToResult();
  }

  function reverseIt(): void {
    const nextDir = s.dir === "add" ? "remove" : "add";
    if (single !== null) {
      patch({ dir: nextDir, amount: String(s.dir === "add" ? single.gross : single.net) });
    } else {
      patch({ dir: nextDir });
    }
  }

  function addLine(): void {
    if (s.lines.length >= MAX_LINES) {
      flash(T.maxLines(MAX_LINES), true);
      return;
    }
    patch({ lines: s.lines.concat([emptyLine()]) });
  }

  function removeLine(index: number): void {
    const next = s.lines.filter((_, i) => i !== index);
    patch({ lines: next.length > 0 ? next : [emptyLine()] });
  }

  function clearLines(): void {
    if (armed !== "clear") {
      arm("clear");
      return;
    }
    setArmed("");
    patch({ lines: [emptyLine(), emptyLine(), emptyLine()] });
    flash(T.cleared);
  }

  function resetAll(): void {
    if (armed !== "reset") {
      arm("reset");
      return;
    }
    setArmed("");
    setSettings({ ...defaultSettings(), tab: s.tab });
    flash(T.resetDone);
  }

  function downloadCsv(): void {
    if (bill.used === 0) {
      flash(T.nothingToCopy, true);
      return;
    }
    saveFile("bill.csv", billToCsv(bill, T.csvLabels, decimals), "text/csv;charset=utf-8");
    flash(T.savedCsv);
  }

  function doShare(): void {
    const text = buildReport();
    if (text === "") {
      flash(T.nothingToCopy, true);
      return;
    }
    if (typeof navigator.share === "function") {
      navigator.share({ text }).catch(() => undefined);
    }
  }

  function renderRate(label: string) {
    return (
      <div className="space-y-2">
        <NumField
          label={label}
          value={s.rate}
          bad={s.rate.trim() !== "" && !rateOk}
          hint={T.rateHint}
          onChange={(v) => patch({ rate: v })}
        />
        <div className="flex gap-2 overflow-x-auto pb-1">
          {RATE_CHOICES.map((r) => (
            <Chip key={r} label={r + "%"} active={s.rate.trim() === r} onClick={() => patch({ rate: r })} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm opacity-80">{T.intro}</p>

      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label={T.tabsLabel}>
        {TAB_IDS.map((id) => (
          <Chip key={id} label={T.tabs[id] ?? id} active={s.tab === id} onClick={() => patch({ tab: id })} />
        ))}
      </div>

      {s.tab === "single" ? (
        <Card title={T.singleTitle}>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {DIR_IDS.map((id) => (
              <Chip key={id} label={T.dirs[id] ?? id} active={s.dir === id} onClick={() => patch({ dir: id })} />
            ))}
          </div>
          <NumField
            label={s.dir === "remove" ? T.amountWith : T.amountBefore}
            value={s.amount}
            bad={amountBad}
            hint={T.amountHint}
            onChange={(v) => patch({ amount: v })}
          />
          {renderRate(T.rateLabel)}
        </Card>
      ) : null}

      {s.tab === "discount" ? (
        <Card title={T.discountTitle}>
          <NumField
            label={T.priceLabel}
            value={s.price}
            bad={priceBad}
            hint={T.amountHint}
            onChange={(v) => patch({ price: v })}
          />
          <div className="text-sm font-medium">{T.discKindLabel}</div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {KIND_IDS.map((id) => (
              <Chip
                key={id}
                label={T.kinds[id] ?? id}
                active={s.discKind === id}
                onClick={() => patch({ discKind: id })}
              />
            ))}
          </div>
          <NumField
            label={s.discKind === "percent" ? T.discValuePercent : T.discValueAmount}
            value={s.discValue}
            bad={discBad}
            hint={T.discHint}
            onChange={(v) => patch({ discValue: v })}
          />
          {renderRate(T.rateDiscountLabel)}
        </Card>
      ) : null}

      {s.tab === "bill" ? (
        <Card title={T.billTitle}>
          {renderRate(T.rateBillLabel)}
          <label className="flex min-h-11 items-center gap-3 text-sm">
            <input
              type="checkbox"
              className="h-5 w-5"
              checked={s.include}
              onChange={(e) => patch({ include: e.target.checked })}
            />
            <span>{T.includeLabel}</span>
          </label>
          {s.lines.map((line, i) => {
            const res = bill.lines[i];
            const okText =
              res !== undefined && res.state === "ok" ? T.lineResult(fmt(res.net), fmt(res.tax), fmt(res.gross)) : "";
            const isBad = res !== undefined && res.state === "bad";
            return (
              <div key={i} className="space-y-2 rounded-lg border p-3" style={BORDER}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium">{T.lineNo(i + 1)}</span>
                  <button
                    type="button"
                    className="btn-ghost inline-flex min-h-11 shrink-0 items-center whitespace-nowrap"
                    onClick={() => removeLine(i)}
                  >
                    {T.removeLine}
                  </button>
                </div>
                <input
                  type="text"
                  dir="auto"
                  autoComplete="off"
                  maxLength={MAX_NAME}
                  className="input min-h-11 w-full"
                  placeholder={T.lineName}
                  aria-label={T.lineName}
                  value={line.name}
                  onChange={(e) => setLine(i, { name: e.target.value })}
                />
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    inputMode="decimal"
                    dir="ltr"
                    autoComplete="off"
                    maxLength={24}
                    className="input min-h-11 w-full"
                    placeholder={T.lineAmount}
                    aria-label={T.lineAmount}
                    style={isBad ? RED_BORDER : undefined}
                    value={line.amount}
                    onChange={(e) => setLine(i, { amount: e.target.value })}
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    dir="ltr"
                    autoComplete="off"
                    maxLength={24}
                    className="input min-h-11 w-full"
                    placeholder={T.lineQty}
                    aria-label={T.lineQty}
                    value={line.qty}
                    onChange={(e) => setLine(i, { qty: e.target.value })}
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    dir="ltr"
                    autoComplete="off"
                    maxLength={24}
                    className="input min-h-11 w-full"
                    placeholder={T.lineRate}
                    aria-label={T.lineRate}
                    value={line.rate}
                    onChange={(e) => setLine(i, { rate: e.target.value })}
                  />
                </div>
                {okText !== "" ? (
                  <p className="text-xs opacity-80" dir="ltr">
                    {okText}
                  </p>
                ) : null}
                {isBad ? (
                  <p className="text-xs" style={RED_TEXT}>
                    {T.lineBad}
                  </p>
                ) : null}
              </div>
            );
          })}
          <div>
            <Btn label={T.addLine} kind="secondary" onClick={addLine} />
          </div>
        </Card>
      ) : null}

      {problems.length > 0 ? (
        <div role="alert" className="space-y-1 rounded-lg border p-3 text-sm" style={AMBER}>
          {problems.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      ) : null}

      {s.tab !== "bill" ? (
        <div ref={resultRef}>
          <Card title={T.resultTitle}>
            {rows.length === 0 ? <p className="text-sm opacity-80">{T.emptyResult}</p> : null}
            {rows.map((r, i) => (
              <ResultRow key={i} row={r} onCopy={() => void doCopy(r.raw, T.copiedRow(r.label))} />
            ))}
          </Card>
        </div>
      ) : null}

      {s.tab === "bill" ? (
        <div ref={resultRef}>
          <Card title={T.totalsTitle}>
            {bill.used === 0 ? <p className="text-sm opacity-80">{T.emptyBill}</p> : null}
            {bill.used > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm" dir="ltr">
                  <thead>
                    <tr>
                      <th className="py-1 pe-2 text-start font-medium">{T.colRate}</th>
                      <th className="px-2 py-1 text-end font-medium">{T.colNet}</th>
                      <th className="px-2 py-1 text-end font-medium">{T.colTax}</th>
                      <th className="px-2 py-1 text-end font-medium">{T.colTotal}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bill.groups.map((g) => (
                      <tr key={g.rate} className="border-t" style={BORDER}>
                        <td className="py-1 pe-2">{trimNumber(g.rate) + "%"}</td>
                        <td className="px-2 py-1 text-end">{plain(g.net)}</td>
                        <td className="px-2 py-1 text-end">{plain(g.tax)}</td>
                        <td className="px-2 py-1 text-end">{plain(g.gross)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
            {bill.used > 0 ? (
              <div>
                <ResultRow
                  row={mk(T.netTotal, bill.net, false)}
                  onCopy={() => void doCopy(bill.net.toFixed(decimals), T.copiedRow(T.netTotal))}
                />
                <ResultRow
                  row={mk(T.taxTotal, bill.tax, false)}
                  onCopy={() => void doCopy(bill.tax.toFixed(decimals), T.copiedRow(T.taxTotal))}
                />
                <ResultRow
                  row={mk(T.grandTotal, bill.gross, true)}
                  onCopy={() => void doCopy(bill.gross.toFixed(decimals), T.copiedRow(T.grandTotal))}
                />
              </div>
            ) : null}
          </Card>
        </div>
      ) : null}

      <Card title={T.settingsTitle}>
        <div className="text-sm font-medium">{T.currencyLabel}</div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {SYMBOL_CHOICES.map((sym) => (
            <Chip
              key={sym === "" ? "none" : sym}
              label={sym === "" ? T.currencyNone : sym}
              active={s.symbol === sym}
              onClick={() => patch({ symbol: sym })}
            />
          ))}
        </div>
        <label className="block text-sm">
          <span className="opacity-80">{T.currencyCustom}</span>
          <input
            type="text"
            dir="ltr"
            autoComplete="off"
            maxLength={6}
            className="input mt-1 min-h-11 w-full"
            value={s.symbol}
            onChange={(e) => patch({ symbol: e.target.value })}
          />
        </label>
        <div className="text-sm font-medium">{T.decimalsLabel}</div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {DECIMAL_CHOICES.map((d) => (
            <Chip key={d} label={String(d)} active={s.decimals === d} onClick={() => patch({ decimals: d })} />
          ))}
        </div>
        <div className="text-sm font-medium">{T.groupingLabel}</div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {GROUP_IDS.map((id) => (
            <Chip
              key={id}
              label={T.groups[id] ?? id}
              active={s.grouping === id}
              onClick={() => patch({ grouping: id })}
            />
          ))}
        </div>
        <label className="flex min-h-11 items-center gap-3 text-sm">
          <input
            type="checkbox"
            className="h-5 w-5"
            checked={s.split}
            onChange={(e) => patch({ split: e.target.checked })}
          />
          <span>{T.splitLabel}</span>
        </label>
      </Card>

      <Card title={T.limitsTitle}>
        <ul className="list-disc space-y-1 ps-5 text-sm">
          {T.limits.map((l, i) => (
            <li key={i} className="text-start">
              {l}
            </li>
          ))}
        </ul>
      </Card>

      <div className="sticky bottom-0 z-10 space-y-2 rounded-xl border p-2" style={{ ...BAR, ...BORDER }}>
        <p className="px-1 text-sm font-medium" dir="auto">
          {headline}
        </p>
        <p
          role="status"
          aria-live="polite"
          className="min-h-4 px-1 text-xs"
          style={notice.bad ? RED_TEXT : undefined}
        >
          {notice.text}
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <Btn
            label={s.tab === "bill" ? T.copyBill : T.copyResult}
            kind="primary"
            onClick={() => void doCopy(buildReport(), T.copiedResult)}
          />
          <Btn label={T.copyTotal} kind="secondary" onClick={copyTotal} />
          {s.tab === "bill" ? <Btn label={T.downloadCsv} kind="secondary" onClick={downloadCsv} /> : null}
          {s.tab === "bill" ? <Btn label={T.addLine} kind="secondary" onClick={addLine} /> : null}
          {s.tab !== "bill" ? <Btn label={T.paste} kind="ghost" onClick={() => void pasteAmount()} /> : null}
          {s.tab === "single" ? <Btn label={T.reverse} kind="ghost" onClick={reverseIt} /> : null}
          <Btn label={T.example} kind="ghost" onClick={loadExample} />
          {canShare ? <Btn label={T.share} kind="ghost" onClick={doShare} /> : null}
          {s.tab === "bill" ? (
            <Btn label={armed === "clear" ? T.clearSure : T.clearLines} kind="ghost" onClick={clearLines} />
          ) : null}
          <Btn label={armed === "reset" ? T.resetSure : T.reset} kind="ghost" onClick={resetAll} />
        </div>
      </div>
    </div>
  );
}
