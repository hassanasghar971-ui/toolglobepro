"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  DEFAULT_FORM,
  DECIMAL_CHOICES,
  DIM_KEYS,
  MARLA_PRESETS,
  MAX_CUR_CHARS,
  MAX_FIELD_CHARS,
  MODE_KEYS,
  SETTING_KEYS,
  TAB_KEYS,
  UNIT_KEYS,
  convSqft,
  convertRows,
  decodeForm,
  encodeForm,
  exampleFor,
  fmtNum,
  fromSqft,
  makeBasis,
  pickKeys,
  plotSqft,
  priceCalc,
  sanitizeForm,
} from "../../lib/land-area-converter-engine";
import type { Basis, Form } from "../../lib/land-area-converter-engine";
import { T } from "../../lib/land-area-converter-text";

const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 shrink-0 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const RED = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };
const SETTINGS_KEY = "tgp-land-area-settings";

interface OutRow {
  key: string;
  label: string;
  text: string;
  copy: string;
}

interface Out {
  kind: string;
  issue: string;
  head: string;
  headline: string;
  total: string;
  rows: OutRow[];
  copyHead: string;
}

const EMPTY_OUT: Out = { kind: "none", issue: "", head: "", headline: "", total: "", rows: [], copyHead: "" };

function fullName(key: string, f: Form): string {
  if (key === "custom") {
    const n = f.custName.trim();
    return n === "" ? T.customDefault : n;
  }
  return T.unitNames[key] ?? key;
}

function shortName(key: string, f: Form): string {
  if (key === "custom") return fullName(key, f);
  return T.unitShort[key] ?? key;
}

function build(f: Form, b: Basis): Out {
  const d = f.dec;
  const areaRows = (sqft: number) =>
    convertRows(sqft, b).map((r) => ({
      key: r.key,
      label: fullName(r.key, f),
      text: fmtNum(r.amount, d, true),
      copy: fmtNum(r.amount, d, false) + " " + shortName(r.key, f),
    }));
  if (f.tab === "plot") {
    const r = plotSqft(f.w, f.l, f.dim);
    if (r.code !== "") {
      return { ...EMPTY_OUT, kind: r.code === "empty" ? "info" : "warn", issue: T.issueText(r.code, r.field) };
    }
    const rows = areaRows(r.sqft);
    const marlaRow = rows.find((x) => x.key === "marla");
    return {
      ...EMPTY_OUT,
      head: T.plotRowsHead,
      rows,
      headline: T.plotHeadline(fmtNum(r.sqft, d, true), marlaRow ? marlaRow.text : "-"),
      copyHead: T.plotCopyHead(f.w.trim(), f.l.trim(), T.dimShort[f.dim] ?? f.dim),
    };
  }
  if (f.tab === "price") {
    const r = priceCalc(f.pMode, f.price, f.pUnit, f.aVal, f.aUnit, b);
    if (r.code !== "") {
      return { ...EMPTY_OUT, kind: r.code === "empty" ? "info" : "warn", issue: T.issueText(r.code, r.field) };
    }
    const cur = f.cur.trim();
    const money = (n: number) => (cur === "" ? "" : cur + " ") + fmtNum(n, d, true);
    const rows = r.rows.map((x) => ({
      key: x.key,
      label: T.perUnit(shortName(x.key, f)),
      text: money(x.amount),
      copy: T.perUnit(shortName(x.key, f)) + ": " + money(x.amount),
    }));
    const total = money(r.total);
    return {
      ...EMPTY_OUT,
      head: T.priceRowsHead,
      rows,
      total,
      headline: T.priceHeadline(total, fmtNum(fromSqft(r.areaSqft, f.aUnit, b), d, true), shortName(f.aUnit, f)),
      copyHead: T.priceCopyHead,
    };
  }
  const r = convSqft(f.val, f.unit, b);
  if (r.code !== "") {
    return { ...EMPTY_OUT, kind: r.code === "empty" ? "info" : "warn", issue: T.issueText(r.code, r.field) };
  }
  return {
    ...EMPTY_OUT,
    head: T.convRowsHead,
    rows: areaRows(r.sqft),
    headline: T.convHeadline(fmtNum(r.value, d, true), shortName(f.unit, f), fmtNum(r.sqft, d, true)),
    copyHead: T.convCopyHead(fmtNum(r.value, d, true), shortName(f.unit, f)),
  };
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (e) {
    /* fall through to the old way */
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
  } catch (e) {
    return false;
  }
}

function nowHm(): string {
  const d = new Date();
  return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
}

export default function LandAreaConverterTool() {
  const [f, setF] = useState(DEFAULT_FORM);
  const [loaded, setLoaded] = useState(false);
  const [savedAt, setSavedAt] = useState("");
  const [notice, setNotice] = useState("");
  const [armed, setArmed] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [focusTick, setFocusTick] = useState(0);
  const [undoStack, setUndoStack] = useState([] as Form[]);
  const resultRef = useRef(null as unknown as HTMLElement);
  const armTimer = useRef(0);
  const noticeTimer = useRef(0);

  function set(p: Partial<Form>) {
    setF((prev) => ({ ...prev, ...p }));
  }

  function say(msg: string) {
    setNotice(msg);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 4000);
  }

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SETTINGS_KEY);
      let next: Partial<Form> = {};
      if (raw) next = sanitizeForm(JSON.parse(raw) as Record<string, unknown>);
      const hash = window.location.hash;
      let fromLink = false;
      if (hash.startsWith("#s=")) {
        next = { ...next, ...decodeForm(hash.slice(3)) };
        fromLink = true;
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
      }
      setF({ ...DEFAULT_FORM, ...next });
      if (fromLink) {
        setNotice(T.fromLink);
        setFocusTick(1);
      }
    } catch (e) {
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
        window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(pickKeys(f, SETTING_KEYS)));
        setSavedAt(nowHm());
      } catch (e) {
        setSavedAt("");
      }
    }, 300);
    return () => window.clearTimeout(id);
  }, [f, loaded]);

  useEffect(() => {
    if (focusTick === 0) return undefined;
    const el = resultRef.current;
    if (el) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      el.focus({ preventScroll: true });
    }
    return undefined;
  }, [focusTick]);

  useEffect(() => {
    return () => {
      window.clearTimeout(armTimer.current);
      window.clearTimeout(noticeTimer.current);
    };
  }, []);

  const basisInfo = useMemo(() => makeBasis(f.marla, f.ratio, f.cust), [f.marla, f.ratio, f.cust]);
  const basis = basisInfo.basis;
  const out = useMemo(() => {
    try {
      return build(f, basis);
    } catch (e) {
      return { ...EMPTY_OUT, kind: "crash" };
    }
  }, [f, basis]);

  function loadExample() {
    setUndoStack([f]);
    set(exampleFor(f.tab));
    setFocusTick((t) => t + 1);
    say(T.exampleLoaded);
  }

  function doReset() {
    if (!armed) {
      setArmed(true);
      say(T.tapAgain);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => setArmed(false), 5000);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    setUndoStack([f]);
    setF({ ...DEFAULT_FORM, tab: f.tab });
    say(T.resetDone);
  }

  function doUndo() {
    const prev = undoStack[undoStack.length - 1];
    if (prev) {
      setF(prev);
      setUndoStack([]);
      say(T.undone);
    }
  }

  async function copyRow(text: string) {
    const ok = await copyText(text);
    say(ok ? T.copied : T.copyFailed);
  }

  async function copyAll() {
    if (out.rows.length === 0) {
      say(T.nothingToCopy);
      return;
    }
    const lines = [] as string[];
    if (out.copyHead !== "") lines.push(out.copyHead);
    if (out.total !== "") lines.push(T.totalLabel + ": " + out.total);
    for (const r of out.rows) lines.push(r.label + ": " + r.text);
    lines.push(T.basisNote(String(basis.marlaSqft), String(basis.marlasPerKanal)));
    const ok = await copyText(lines.join("\n"));
    say(ok ? T.copied : T.copyFailed);
  }

  function linkUrl(): string {
    return window.location.origin + window.location.pathname + "#s=" + encodeForm(f);
  }

  async function copyLink() {
    try {
      const ok = await copyText(linkUrl());
      say(ok ? T.linkCopied : T.copyFailed);
    } catch (e) {
      say(T.copyFailed);
    }
  }

  async function shareLink() {
    try {
      await navigator.share({ title: T.title, url: linkUrl() });
    } catch (e) {
      /* share cancelled */
    }
  }

  function field(id: string, label: string, value: string, onChange: (v: string) => void, hint: string, maxLen: number) {
    return (
      <div className="flex flex-col gap-1">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        <input
          id={id}
          className="input min-h-11 w-full"
          dir="ltr"
          inputMode="decimal"
          autoComplete="off"
          maxLength={maxLen}
          value={value}
          placeholder={hint}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    );
  }

  function textField(id: string, label: string, value: string, onChange: (v: string) => void, hint: string, maxLen: number) {
    return (
      <div className="flex flex-col gap-1">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        <input
          id={id}
          className="input min-h-11 w-full"
          dir="auto"
          autoComplete="off"
          maxLength={maxLen}
          value={value}
          placeholder={hint}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    );
  }

  function unitSelect(id: string, label: string, value: string, onChange: (v: string) => void) {
    return (
      <div className="flex flex-col gap-1">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        <select id={id} className="input min-h-11 w-full" value={value} onChange={(e) => onChange(e.target.value)}>
          {UNIT_KEYS.map((k) => (
            <option key={k} value={k}>
              {fullName(k, f) + (k === "custom" && basis.customSqft <= 0 ? " " + T.notSet : "")}
            </option>
          ))}
        </select>
      </div>
    );
  }

  function exampleHeader(title: string) {
    return (
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold">{title}</h2>
        <button type="button" className={"btn-secondary px-3 " + BTN} onClick={loadExample}>
          {T.loadExample}
        </button>
      </div>
    );
  }

  const resultTitle = out.head === "" ? T.resultTitle : out.head;
  const barLine = notice === "" ? (savedAt === "" ? "" : T.savedAt(savedAt)) : notice;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm opacity-80">{T.intro}</p>

      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label={T.tabsLabel}>
        {TAB_KEYS.map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={f.tab === k}
            className={"chip px-4 " + BTN}
            style={f.tab === k ? ACTIVE : BORDER}
            onClick={() => set({ tab: k })}
          >
            {T.tabs[k] ?? k}
          </button>
        ))}
      </div>

      {f.tab === "convert" ? (
        <div className="card flex flex-col gap-3 p-4">
          {exampleHeader(T.convertCard)}
          {field("la-val", "Amount", f.val, (v) => set({ val: v }), T.placeholderAmount, MAX_FIELD_CHARS)}
          {unitSelect("la-unit", T.fromLabel, f.unit, (v) => set({ unit: v }))}
        </div>
      ) : null}

      {f.tab === "plot" ? (
        <div className="card flex flex-col gap-3 p-4">
          {exampleHeader(T.plotCard)}
          <div className="grid grid-cols-2 gap-3">
            {field("la-w", "Width", f.w, (v) => set({ w: v }), T.placeholderSide, MAX_FIELD_CHARS)}
            {field("la-l", "Length", f.l, (v) => set({ l: v }), T.placeholderSide, MAX_FIELD_CHARS)}
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-sm font-medium">{T.measuredIn}</span>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {DIM_KEYS.map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={f.dim === k}
                  className={"chip px-4 " + BTN}
                  style={f.dim === k ? ACTIVE : BORDER}
                  onClick={() => set({ dim: k })}
                >
                  {T.dimNames[k] ?? k}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {f.tab === "price" ? (
        <div className="card flex flex-col gap-3 p-4">
          {exampleHeader(T.priceCard)}
          <div className="flex gap-2 overflow-x-auto pb-1">
            {MODE_KEYS.map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={f.pMode === k}
                className={"chip px-4 " + BTN}
                style={f.pMode === k ? ACTIVE : BORDER}
                onClick={() => set({ pMode: k })}
              >
                {T.modeNames[k] ?? k}
              </button>
            ))}
          </div>
          {field(
            "la-price",
            f.pMode === "total" ? T.priceLabelTotal : T.priceLabelUnit,
            f.price,
            (v) => set({ price: v }),
            T.placeholderPrice,
            MAX_FIELD_CHARS,
          )}
          {f.pMode === "total" ? null : unitSelect("la-punit", T.priceIsPer, f.pUnit, (v) => set({ pUnit: v }))}
          {field("la-aval", T.areaLabel, f.aVal, (v) => set({ aVal: v }), T.placeholderAmount, MAX_FIELD_CHARS)}
          {unitSelect("la-aunit", T.areaUnitLabel, f.aUnit, (v) => set({ aUnit: v }))}
          {textField("la-cur", T.currencyLabel, f.cur, (v) => set({ cur: v }), T.currencyHint, MAX_CUR_CHARS)}
        </div>
      ) : null}

      <section
        ref={resultRef}
        tabIndex={-1}
        aria-label={T.resultTitle}
        className="card flex flex-col gap-3 p-4 outline-none"
      >
        <h2 className="text-base font-semibold">{resultTitle}</h2>
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <span className="shrink-0 text-sm">{T.decimals}</span>
          {DECIMAL_CHOICES.map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={f.dec === n}
              className={"chip px-4 " + BTN}
              style={f.dec === n ? ACTIVE : BORDER}
              onClick={() => set({ dec: n })}
            >
              {n}
            </button>
          ))}
        </div>

        {out.kind === "crash" ? (
          <div className="rounded-xl border p-3 text-sm" style={RED}>
            {T.crash}
          </div>
        ) : out.issue !== "" ? (
          <div className="rounded-xl border p-3 text-sm" style={out.kind === "info" ? BORDER : AMBER}>
            {out.issue}
          </div>
        ) : (
          <>
            {out.total !== "" ? (
              <div className="rounded-xl border p-3" style={ACTIVE}>
                <p className="text-sm">{T.totalLabel}</p>
                <p className="break-all text-lg font-semibold" dir="ltr">
                  {out.total}
                </p>
              </div>
            ) : null}
            <ul className="flex flex-col gap-2">
              {out.rows.map((r) => (
                <li
                  key={r.key}
                  className="flex items-center justify-between gap-2 rounded-xl border p-3"
                  style={f.tab === "convert" && r.key === f.unit ? ACTIVE : BORDER}
                >
                  <div className="min-w-0 text-start">
                    <p className="text-sm">{r.label}</p>
                    <p className="break-all font-semibold" dir="ltr">
                      {r.text}
                    </p>
                  </div>
                  <button type="button" className={"btn-secondary px-3 " + BTN} onClick={() => copyRow(r.copy)}>
                    {T.copy}
                  </button>
                </li>
              ))}
            </ul>
            <p className="text-sm opacity-80">
              {T.basisNote(String(basis.marlaSqft), String(basis.marlasPerKanal)) + " " + T.basisChange}
            </p>
            <p className="text-sm opacity-80">{T.shareNote}</p>
          </>
        )}
      </section>

      <div className="card flex flex-col gap-3 p-4">
        <h2 className="text-base font-semibold">{T.sizesCard}</h2>
        <p className="text-sm opacity-80">{T.sizesNote}</p>
        {basisInfo.issues.map((code) => (
          <div key={code} className="rounded-xl border p-3 text-sm" style={AMBER}>
            {T.basisIssue(code)}
          </div>
        ))}
        {field("la-marla", T.marlaLabel, f.marla, (v) => set({ marla: v }), "272.25", MAX_FIELD_CHARS)}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {MARLA_PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={f.marla.trim() === String(p)}
              className={"chip px-4 " + BTN}
              style={f.marla.trim() === String(p) ? ACTIVE : BORDER}
              onClick={() => set({ marla: String(p) })}
            >
              {T.presetLabel(p)}
            </button>
          ))}
        </div>
        <p className="text-sm opacity-80">{T.presetNote}</p>
        {field("la-ratio", T.ratioLabel, f.ratio, (v) => set({ ratio: v }), "20", MAX_FIELD_CHARS)}
        {textField("la-cname", T.custNameLabel, f.custName, (v) => set({ custName: v }), T.custNamePlaceholder, 20)}
        {field("la-cust", T.custSizeLabel, f.cust, (v) => set({ cust: v }), T.custSizePlaceholder, MAX_FIELD_CHARS)}
      </div>

      <div className="card flex flex-col gap-2 p-4">
        <h2 className="text-base font-semibold">{T.limitsTitle}</h2>
        <ul className="list-disc ps-5 text-sm">
          {T.limits.map((line) => (
            <li key={line} className="text-start">
              {line}
            </li>
          ))}
        </ul>
      </div>

      <div
        className="sticky bottom-0 z-10 flex flex-col gap-1 rounded-xl border p-2"
        style={{ background: "rgba(128,128,128,0.2)", backdropFilter: "blur(10px)", borderColor: "rgba(128,128,128,0.35)" }}
      >
        <p className="text-sm font-semibold" dir="auto">
          {out.headline === "" ? T.emptyHeadline : out.headline}
        </p>
        <p className="min-h-5 text-sm" role="status" aria-live="polite">
          {barLine}
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button type="button" className={"btn-secondary px-3 " + BTN} onClick={loadExample}>
            {T.loadExample}
          </button>
          <button type="button" className={"btn-primary px-3 " + BTN} onClick={copyAll}>
            {T.copyAll}
          </button>
          <button type="button" className={"btn-secondary px-3 " + BTN} onClick={copyLink}>
            {T.copyLink}
          </button>
          {canShare ? (
            <button type="button" className={"btn-secondary px-3 " + BTN} onClick={shareLink}>
              {T.share}
            </button>
          ) : null}
          <button type="button" className={"btn-ghost px-3 " + BTN} onClick={doUndo} disabled={undoStack.length === 0}>
            {T.undo}
          </button>
          <button
            type="button"
            className={"btn-secondary px-3 " + BTN}
            style={armed ? RED : BORDER}
            onClick={doReset}
          >
            {armed ? T.resetArmed : T.reset}
          </button>
        </div>
      </div>
    </div>
  );
}
