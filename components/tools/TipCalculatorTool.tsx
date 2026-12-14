"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  BASE_IDS,
  DECIMAL_CHOICES,
  GROUP_IDS,
  MAX_FIELD,
  MAX_NAME,
  MAX_PEOPLE,
  MAX_ROWS,
  ROUND_IDS,
  SYMBOL_CHOICES,
  TAB_IDS,
  TIP_CHOICES,
  defaultPersons,
  defaultSettings,
  emptyPerson,
  examplePersons,
  firstNumber,
  loadSettings,
  money,
  parseCount,
  saveSettings,
  splitCalc,
  tipTable,
  trimNumber,
  unevenCalc,
  unevenToCsv,
} from "../../lib/tip-calc-engine";
import type { Person, Settings } from "../../lib/tip-calc-engine";
import { BASE_TEXT, GROUP_TEXT, ROUND_TEXT, TAB_TEXT, TIP_TEXT as T } from "../../lib/tip-calc-text";

const BTN =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const RED_BORDER = { borderColor: "rgba(239,68,68,0.7)" };
const RED_TEXT = { color: "rgb(239,68,68)" };
const BAR = { background: "rgba(128,128,128,0.2)", backdropFilter: "blur(10px)" };

interface Row {
  label: string;
  value: string;
  big: boolean;
}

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
    if ("clipboard" in navigator) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    return legacyCopy(text);
  }
  return legacyCopy(text);
}

function saveFile(name: string, text: string, mime: string, bom: boolean) {
  const parts = bom ? ["\ufeff", text] : [text];
  const blob = new Blob(parts, { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function Btn(props: { label: string; kind?: string; disabled?: boolean; onClick: () => void }) {
  const kind = props.kind ?? "secondary";
  const cls = kind === "primary" ? "btn-primary" : kind === "ghost" ? "btn-ghost" : "btn-secondary";
  return (
    <button type="button" className={BTN + " " + cls} disabled={props.disabled} onClick={props.onClick}>
      {props.label}
    </button>
  );
}

function Chip(props: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      className="chip min-h-11 shrink-0 whitespace-nowrap"
      style={props.active ? ACTIVE : BORDER}
      aria-pressed={props.active}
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

function Group(props: { title: string; children: ReactNode }) {
  return (
    <div>
      <div className="mb-1 text-sm font-medium">{props.title}</div>
      <div className="flex gap-2 overflow-x-auto pb-1">{props.children}</div>
    </div>
  );
}

function NumField(props: {
  label: string;
  value: string;
  placeholder: string;
  hint?: string;
  bad?: boolean;
  onChange: (v: string) => void;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium">{props.label}</span>
      <input
        className="input min-h-11 w-full"
        dir="ltr"
        inputMode="decimal"
        value={props.value}
        placeholder={props.placeholder}
        maxLength={MAX_FIELD}
        style={props.bad ? RED_BORDER : undefined}
        onChange={(e) => props.onChange(e.target.value)}
      />
      {props.hint ? <span className="mt-1 block text-xs opacity-70">{props.hint}</span> : null}
    </label>
  );
}

function ResultRow(props: { row: Row; onCopy: (r: Row) => void }) {
  const r = props.row;
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg border p-3" style={BORDER}>
      <div className="min-w-0">
        <div className="text-xs opacity-70">{r.label}</div>
        <div className={r.big ? "text-2xl font-bold" : "text-lg font-semibold"} dir="ltr">
          {r.value}
        </div>
      </div>
      <button type="button" className={BTN + " btn-ghost"} onClick={() => props.onCopy(r)}>
        {T.copy}
      </button>
    </div>
  );
}

export default function TipCalculatorTool() {
  const [settings, setSettings] = useState(() => defaultSettings());
  const [loaded, setLoaded] = useState(false);
  const [notice, setNotice] = useState("");
  const [armed, setArmed] = useState("");
  const [canShare, setCanShare] = useState(false);
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);
  const resultRef = useRef(null as unknown as HTMLDivElement);

  useEffect(() => {
    setSettings(loadSettings());
    setLoaded(true);
    setCanShare(typeof navigator.share === "function");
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

  const split = useMemo(() => splitCalc(settings), [settings]);
  const uneven = useMemo(() => unevenCalc(settings), [settings]);
  const table = useMemo(() => tipTable(settings), [settings]);

  const tab = settings.tab;
  const c = split.core;
  const fmt = (v: number) => money(v, settings.symbol, settings.decimals, settings.grouping);

  function patch(p: Partial<Settings>) {
    setSettings((cur) => ({ ...cur, ...p }));
  }

  function flash(message: string) {
    setNotice(message);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 4200);
  }

  function confirmTap(kind: string): boolean {
    if (armed === kind) {
      window.clearTimeout(armTimer.current);
      setArmed("");
      return true;
    }
    setArmed(kind);
    window.clearTimeout(armTimer.current);
    armTimer.current = window.setTimeout(() => setArmed(""), 5000);
    return false;
  }

  function showResult() {
    window.setTimeout(() => {
      const el = resultRef.current;
      if (el) el.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 60);
  }

  function bumpPeople(delta: number) {
    const cur = parseCount(settings.people);
    const start = Number.isNaN(cur) ? 1 : cur;
    patch({ people: String(Math.min(MAX_PEOPLE, Math.max(1, start + delta))) });
  }

  function setPerson(i: number, p: Partial<Person>) {
    setSettings((cur) => ({
      ...cur,
      persons: cur.persons.map((x, idx) => (idx === i ? { ...x, ...p } : x)),
    }));
  }

  function addPerson() {
    if (settings.persons.length >= MAX_ROWS) {
      flash(T.maxRows(MAX_ROWS));
      return;
    }
    patch({ persons: [...settings.persons, emptyPerson()] });
  }

  function removePerson(i: number) {
    const next = settings.persons.filter((_, idx) => idx !== i);
    patch({ persons: next.length > 0 ? next : defaultPersons() });
  }

  const splitRows: Row[] = [];
  if (split.ok) {
    splitRows.push({ label: T.rowBill, value: fmt(split.bill), big: false });
    if (split.tax > 0) splitRows.push({ label: T.rowTax, value: fmt(split.tax), big: false });
    splitRows.push({ label: T.rowTip(trimNumber(split.rate)), value: fmt(c.planned), big: false });
    if (c.extra !== 0) {
      splitRows.push({ label: T.rowRounding, value: fmt(c.extra), big: false });
      splitRows.push({ label: T.rowRealRate, value: trimNumber(c.effective) + "%", big: false });
    }
    splitRows.push({ label: T.rowTotal, value: fmt(c.total), big: true });
    if (split.people > 1) {
      splitRows.push({ label: T.rowEach, value: fmt(c.perPerson), big: true });
      splitRows.push({ label: T.rowTipEach, value: fmt(c.tipPerPerson), big: false });
    }
  }

  const unevenRows: Row[] = [];
  if (uneven.ok) {
    unevenRows.push({ label: T.rowItems, value: fmt(uneven.items), big: false });
    if (uneven.tax > 0) unevenRows.push({ label: T.rowTax, value: fmt(uneven.tax), big: false });
    unevenRows.push({ label: T.rowTip(trimNumber(split.rate)), value: fmt(uneven.tip), big: false });
    unevenRows.push({ label: T.rowTotal, value: fmt(uneven.total), big: true });
  }

  const okCount = uneven.rows.filter((r) => r.state === "ok").length;

  let headline = T.headlineEmpty;
  if (tab === "uneven") {
    headline = uneven.ok ? T.headlineUneven(fmt(uneven.total), okCount) : T.headlineEmptyUneven;
  } else if (split.ok) {
    headline = split.people > 1 ? T.headlineEach(fmt(c.perPerson)) : T.headlineTotal(fmt(c.total));
  }

  const problemCodes = tab === "uneven" ? uneven.problems : split.problems;
  const problemLines = problemCodes.map((code) => T.problemText[code] ?? code);
  if (tab === "uneven" && uneven.badCount > 0) problemLines.push(T.itemsBad(uneven.badCount));

  function summaryText(): string {
    const lines: string[] = [];
    if (tab === "uneven") {
      lines.push(T.reportUnevenTitle);
      uneven.rows.forEach((r, i) => {
        if (r.state !== "ok") return;
        const name = r.name === "" ? T.personDefault(i + 1) : r.name;
        lines.push(T.unevenLine(name, fmt(r.amount), fmt(r.tax), fmt(r.tip), fmt(r.total)));
      });
      unevenRows.forEach((r) => lines.push(T.textLine(r.label, r.value)));
    } else if (tab === "table") {
      lines.push(T.reportTableTitle);
      lines.push(T.textLine(T.rowBill, fmt(split.bill)));
      if (split.tax > 0) lines.push(T.textLine(T.rowTax, fmt(split.tax)));
      lines.push(T.peopleLine(split.people));
      table.forEach((r) => {
        lines.push(T.tableLine(trimNumber(r.rate), fmt(r.tip), fmt(r.total), fmt(r.perPerson), split.people));
      });
    } else {
      lines.push(T.reportSplitTitle);
      splitRows.forEach((r) => lines.push(T.textLine(r.label, r.value)));
      lines.push(T.peopleLine(split.people));
    }
    return lines.join("\n");
  }

  const hasResult = tab === "uneven" ? uneven.ok : split.ok;

  async function doCopy(text: string, done: string) {
    const ok = await copyText(text);
    flash(ok ? done : T.copyFailed);
  }

  function copyMain() {
    if (!hasResult) return;
    const done = tab === "uneven" ? T.copiedShares : tab === "table" ? T.copiedTable : T.copiedResult;
    void doCopy(summaryText(), done);
  }

  function copyRow(r: Row) {
    void doCopy(r.value, T.copiedRow(r.label));
  }

  async function pasteBill() {
    try {
      const text = await navigator.clipboard.readText();
      const n = firstNumber(text);
      if (n === "") {
        flash(T.pasteNone);
        return;
      }
      patch({ bill: n });
      flash(T.pasted(n));
    } catch {
      flash(T.pasteBlocked);
    }
  }

  function loadExample() {
    if (tab === "uneven") {
      patch({ persons: examplePersons(), tax: "7", tip: "20" });
    } else {
      patch({ bill: "84.50", tax: "6.76", tip: "18", people: "4" });
    }
    flash(T.exampleLoaded);
    showResult();
  }

  function share() {
    if (!hasResult) return;
    navigator.share({ text: summaryText() }).catch(() => undefined);
  }

  function downloadCsv() {
    if (!uneven.ok) return;
    const text = unevenToCsv(uneven, T.csvLabels, settings.decimals, T.personDefault);
    saveFile("shares.csv", text, "text/csv;charset=utf-8", true);
    flash(T.csvSaved);
  }

  function clearPeople() {
    if (!confirmTap("clear")) return;
    patch({ persons: defaultPersons() });
    flash(T.clearedPeople);
  }

  function resetAll() {
    if (!confirmTap("reset")) return;
    setSettings((cur) => ({ ...defaultSettings(), tab: cur.tab }));
    flash(T.resetDone);
  }

  const billFields = (
    <Card title={T.billTitle}>
      <NumField
        label={T.billLabel}
        value={settings.bill}
        placeholder="0.00"
        bad={split.problems.includes("bill")}
        onChange={(v) => patch({ bill: v })}
      />
      <NumField
        label={T.taxLabel}
        value={settings.tax}
        placeholder="0.00"
        hint={T.taxHint}
        bad={split.problems.includes("tax")}
        onChange={(v) => patch({ tax: v })}
      />
      <div>
        <div className="mb-1 text-sm font-medium">{T.peopleLabel}</div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={T.fewer}
            className={BTN + " btn-secondary w-11"}
            onClick={() => bumpPeople(-1)}
          >
            -
          </button>
          <input
            className="input min-h-11 w-24 text-center"
            dir="ltr"
            inputMode="numeric"
            maxLength={3}
            aria-label={T.peopleLabel}
            value={settings.people}
            style={split.problems.includes("people") ? RED_BORDER : undefined}
            onChange={(e) => patch({ people: e.target.value })}
          />
          <button
            type="button"
            aria-label={T.more}
            className={BTN + " btn-secondary w-11"}
            onClick={() => bumpPeople(1)}
          >
            +
          </button>
        </div>
      </div>
    </Card>
  );

  const tipCard = (
    <Card title={T.tipTitle}>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {TIP_CHOICES.map((choice) => (
          <Chip
            key={choice}
            label={choice + "%"}
            active={settings.tip.trim() === choice}
            onClick={() => patch({ tip: choice })}
          />
        ))}
      </div>
      <NumField
        label={T.tipLabel}
        value={settings.tip}
        placeholder="15"
        hint={T.tipHint}
        bad={problemCodes.includes("tip")}
        onChange={(v) => patch({ tip: v })}
      />
    </Card>
  );

  return (
    <div className="space-y-4 pb-2">
      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist">
        {TAB_IDS.map((id) => (
          <Chip key={id} label={TAB_TEXT[id] ?? id} active={tab === id} onClick={() => patch({ tab: id })} />
        ))}
      </div>

      {problemLines.length > 0 ? (
        <div role="alert" className="rounded-lg border p-3 text-sm" style={AMBER}>
          <ul className="list-disc space-y-1 ps-5">
            {problemLines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {tab === "split" ? (
        <div className="space-y-4">
          {billFields}
          {tipCard}
          <Card title={T.resultTitle}>
            <div ref={resultRef} className="space-y-2">
              {split.ok ? (
                splitRows.map((r) => <ResultRow key={r.label} row={r} onCopy={copyRow} />)
              ) : (
                <p className="text-sm opacity-80">{T.emptyHint}</p>
              )}
            </div>
          </Card>
        </div>
      ) : null}

      {tab === "uneven" ? (
        <div className="space-y-4">
          <Card title={T.peopleTitle}>
            <p className="text-sm opacity-80">{T.unevenNote}</p>
            {settings.persons.map((p, i) => {
              const r = uneven.rows[i];
              return (
                <div key={i} className="space-y-2 rounded-lg border p-3" style={BORDER}>
                  <div className="text-xs font-medium opacity-70">{T.personDefault(i + 1)}</div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block text-sm">
                      <span className="mb-1 block font-medium">{T.nameLabel}</span>
                      <input
                        className="input min-h-11 w-full"
                        dir="auto"
                        maxLength={MAX_NAME}
                        placeholder={T.namePlaceholder}
                        value={p.name}
                        onChange={(e) => setPerson(i, { name: e.target.value })}
                      />
                    </label>
                    <NumField
                      label={T.amountLabel}
                      value={p.amount}
                      placeholder="0.00"
                      bad={r !== undefined && r.state === "bad"}
                      onChange={(v) => setPerson(i, { amount: v })}
                    />
                  </div>
                  {uneven.ok && r !== undefined && r.state === "ok" ? (
                    <p className="text-sm" dir="ltr">
                      {T.shareLine(fmt(r.amount), fmt(r.tax), fmt(r.tip), fmt(r.total))}
                    </p>
                  ) : null}
                  {r !== undefined && r.state === "bad" ? (
                    <p className="text-sm" style={RED_TEXT}>
                      {T.badAmount}
                    </p>
                  ) : null}
                  <Btn label={T.remove} kind="ghost" onClick={() => removePerson(i)} />
                </div>
              );
            })}
            <Btn label={T.btnAddPerson} onClick={addPerson} />
          </Card>
          <Card title={T.billTitle}>
            <NumField
              label={T.taxLabel}
              value={settings.tax}
              placeholder="0.00"
              hint={T.taxHint}
              bad={uneven.problems.includes("tax")}
              onChange={(v) => patch({ tax: v })}
            />
          </Card>
          {tipCard}
          <Card title={T.resultTitle}>
            <div ref={resultRef} className="space-y-2">
              {uneven.ok ? (
                unevenRows.map((r) => <ResultRow key={r.label} row={r} onCopy={copyRow} />)
              ) : (
                <p className="text-sm opacity-80">{T.headlineEmptyUneven}</p>
              )}
            </div>
          </Card>
        </div>
      ) : null}

      {tab === "table" ? (
        <div className="space-y-4">
          {billFields}
          <Card title={T.tableTitle}>
            <p className="text-sm opacity-80">{T.tableHint}</p>
            <div ref={resultRef} className="space-y-2">
              {table.length === 0 ? (
                <p className="text-sm opacity-80">{T.tableEmpty}</p>
              ) : (
                table.map((r) => (
                  <div
                    key={r.rate}
                    className="flex items-center justify-between gap-2 rounded-lg border p-3"
                    style={r.current ? ACTIVE : BORDER}
                  >
                    <div className="min-w-0">
                      <div className="font-semibold">{T.tableRowTitle(trimNumber(r.rate))}</div>
                      <div className="text-sm opacity-80" dir="ltr">
                        {T.tableDetail(fmt(r.tip), fmt(r.total), fmt(r.perPerson), split.people)}
                      </div>
                    </div>
                    <button
                      type="button"
                      className={BTN + " btn-ghost"}
                      onClick={() => patch({ tip: trimNumber(r.rate), tab: "split" })}
                    >
                      {T.useRate}
                    </button>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      ) : null}

      <Card title={T.optionsTitle}>
        <Group title={T.currencyLabel}>
          {SYMBOL_CHOICES.map((sym) => (
            <Chip
              key={sym === "" ? "none" : sym}
              label={sym === "" ? T.noSymbol : sym}
              active={settings.symbol === sym}
              onClick={() => patch({ symbol: sym })}
            />
          ))}
        </Group>
        <label className="block text-sm">
          <span className="mb-1 block">{T.customSymbol}</span>
          <input
            className="input min-h-11 w-32"
            dir="ltr"
            maxLength={6}
            value={settings.symbol}
            onChange={(e) => patch({ symbol: e.target.value.slice(0, 6) })}
          />
        </label>
        <Group title={T.decimalsLabel}>
          {DECIMAL_CHOICES.map((n) => (
            <Chip key={n} label={String(n)} active={settings.decimals === n} onClick={() => patch({ decimals: n })} />
          ))}
        </Group>
        <Group title={T.styleLabel}>
          {GROUP_IDS.map((id) => (
            <Chip
              key={id}
              label={GROUP_TEXT[id] ?? id}
              active={settings.grouping === id}
              onClick={() => patch({ grouping: id })}
            />
          ))}
        </Group>
        <Group title={T.baseLabel}>
          {BASE_IDS.map((id) => (
            <Chip
              key={id}
              label={BASE_TEXT[id] ?? id}
              active={settings.base === id}
              onClick={() => patch({ base: id })}
            />
          ))}
        </Group>
        {tab === "uneven" ? null : (
          <Group title={T.roundLabel}>
            {ROUND_IDS.map((id) => (
              <Chip
                key={id}
                label={ROUND_TEXT[id] ?? id}
                active={settings.round === id}
                onClick={() => patch({ round: id })}
              />
            ))}
          </Group>
        )}
      </Card>

      <Card title={T.limitsTitle}>
        <ul className="list-disc space-y-1 ps-5 text-sm">
          {T.limits.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </Card>

      <div className="sticky bottom-0 z-10 space-y-2 rounded-xl border p-2" style={{ ...BAR, ...BORDER }}>
        <div className="text-sm font-semibold" dir="auto">
          {headline}
        </div>
        <div role="status" aria-live="polite" className="min-h-4 text-xs opacity-80">
          {notice}
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <Btn
            kind="primary"
            label={tab === "uneven" ? T.btnCopyShares : tab === "table" ? T.btnCopyTable : T.btnCopyResult}
            disabled={!hasResult}
            onClick={copyMain}
          />
          {tab === "uneven" ? (
            <Btn label={T.btnCsv} disabled={!uneven.ok} onClick={downloadCsv} />
          ) : (
            <Btn label={T.btnPaste} onClick={() => void pasteBill()} />
          )}
          {tab === "uneven" ? <Btn label={T.btnAddPerson} onClick={addPerson} /> : null}
          <Btn label={T.btnExample} onClick={loadExample} />
          {canShare ? <Btn label={T.btnShare} disabled={!hasResult} onClick={share} /> : null}
          {tab === "uneven" ? (
            <Btn
              kind="ghost"
              label={armed === "clear" ? T.btnClearArm : T.btnClearPeople}
              onClick={clearPeople}
            />
          ) : null}
          <Btn kind="ghost" label={armed === "reset" ? T.btnResetArm : T.btnReset} onClick={resetAll} />
        </div>
      </div>
    </div>
  );
}
