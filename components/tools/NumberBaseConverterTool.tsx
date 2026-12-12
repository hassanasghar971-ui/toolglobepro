"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { BASE_TEXT as T } from "../../lib/number-base-text";
import {
  CONVERT_EXAMPLES,
  DEFAULT_SETTINGS,
  FROM_IDS,
  LIST_EXAMPLE,
  MAX_INPUT_CHARS,
  MAX_LIST_CHARS,
  TO_IDS,
  WIDTHS,
  ZERO,
  allOnes,
  baseOf,
  bitLengthOf,
  bitsView,
  clampBase,
  convertList,
  fitsWidth,
  formatNumber,
  invertBits,
  isBitSet,
  loadSettings,
  negateBits,
  parseNumber,
  saveSettings,
  shiftLeftBits,
  shiftRightBits,
  toggleBit,
  wrapBits,
} from "../../lib/number-base-engine";

const BTN =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const amberStyle = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const PLAIN = { group: false, upper: false, prefix: false };
const SHOW_ROWS = 300;
const BASE_CHOICES = Array.from({ length: 35 }, (_, i) => i + 2);
const BIT_POSITIONS = [7, 6, 5, 4, 3, 2, 1, 0];
const TABS = [
  { id: "convert", label: T.tabConvert },
  { id: "list", label: T.tabList },
  { id: "bits", label: T.tabBits },
];

interface OutRow {
  base: number;
  text: string;
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the old method */
  }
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

function saveText(filename: string, text: string): void {
  const blob = new Blob(["\ufeff", text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function idOfBase(base: number): string {
  return base === 2 ? "2" : base === 8 ? "8" : base === 10 ? "10" : base === 16 ? "16" : "other";
}

function chipLabel(id: string): string {
  if (id === "auto") return T.chipAuto;
  if (id === "2") return T.chipBinary;
  if (id === "8") return T.chipOctal;
  if (id === "10") return T.chipDecimal;
  if (id === "16") return T.chipHex;
  return T.chipOther;
}

function Chip(props: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      className="chip min-h-11"
      aria-pressed={props.active}
      style={props.active ? activeStyle : undefined}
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
    <div className="rounded-lg border p-2 text-center" style={borderStyle}>
      <p className="text-lg font-semibold">{props.value}</p>
      <p className="text-xs opacity-80">{props.label}</p>
    </div>
  );
}

function BaseSelect(props: { id: string; label: string; value: number; onChange: (n: number) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label htmlFor={props.id} className="text-sm">
        {props.label}
      </label>
      <select
        id={props.id}
        className="input min-h-11 w-auto"
        value={props.value}
        onChange={(e) => props.onChange(clampBase(Number(e.target.value)))}
      >
        {BASE_CHOICES.map((b) => (
          <option key={b} value={b}>
            {T.baseOption(b)}
          </option>
        ))}
      </select>
    </div>
  );
}

export default function NumberBaseConverterTool() {
  const [tab, setTab] = useState("convert");
  const [input, setInput] = useState("");
  const [fromId, setFromId] = useState("auto");
  const [customFrom, setCustomFrom] = useState(36);
  const [toCustom, setToCustom] = useState(36);
  const [listToId, setListToId] = useState("2");
  const [group, setGroup] = useState(true);
  const [upper, setUpper] = useState(true);
  const [prefix, setPrefix] = useState(false);
  const [width, setWidth] = useState(8);
  const [listText, setListText] = useState("");
  const [bitText, setBitText] = useState("");
  const [bitValue, setBitValue] = useState(ZERO);
  const [exampleIndex, setExampleIndex] = useState(0);
  const [notice, setNotice] = useState({ text: "", bad: false });
  const [loaded, setLoaded] = useState(false);
  const [armed, setArmed] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);

  useEffect(() => {
    const s = loadSettings();
    setTab(s.tab);
    setFromId(s.fromId);
    setCustomFrom(s.customFrom);
    setToCustom(s.toCustom);
    setListToId(s.listToId);
    setGroup(s.group);
    setUpper(s.upper);
    setPrefix(s.prefix);
    setWidth(s.width);
    setCanShare(typeof navigator.share === "function");
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    saveSettings({ tab, fromId, customFrom, toCustom, listToId, group, upper, prefix, width });
    return undefined;
  }, [loaded, tab, fromId, customFrom, toCustom, listToId, group, upper, prefix, width]);

  useEffect(() => {
    return () => {
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
    };
  }, []);

  const fromBase = baseOf(fromId, customFrom);
  const listToBase = baseOf(listToId, toCustom);
  const options = useMemo(() => ({ group, upper, prefix }), [group, upper, prefix]);
  const parsed = useMemo(() => parseNumber(input, fromBase), [input, fromBase]);
  const hasInput = input.trim().length > 0;

  const rows = useMemo((): OutRow[] => {
    if (!parsed.ok) return [];
    const bases = [2, 8, 10, 16];
    const all = bases.includes(toCustom) ? bases : [2, 8, 10, 16, toCustom];
    return all.map((b) => ({ base: b, text: formatNumber(parsed.value, b, options) }));
  }, [parsed, toCustom, options]);

  const listResult = useMemo(
    () => convertList(listText, fromBase, listToBase, options),
    [listText, fromBase, listToBase, options],
  );
  const bitParsed = useMemo(() => parseNumber(bitText, 0), [bitText]);
  const view = useMemo(() => bitsView(bitValue, width, options), [bitValue, width, options]);

  function flash(text: string, bad?: boolean): void {
    setNotice({ text, bad: bad === true });
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice({ text: "", bad: false }), 4200);
  }

  async function onCopy(text: string): Promise<void> {
    const ok = await copyText(text);
    flash(ok ? T.copied : T.copyFailed, !ok);
  }

  function onBitText(text: string): void {
    setBitText(text);
    if (text.trim().length === 0) {
      setBitValue(ZERO);
      return;
    }
    const p = parseNumber(text, 0);
    if (p.ok) setBitValue(wrapBits(p.value, width));
  }

  function applyBits(next: bigint): void {
    setBitValue(next);
    setBitText(next.toString(10));
  }

  function onWidth(w: number): void {
    setWidth(w);
    const p = parseNumber(bitText, 0);
    setBitValue(wrapBits(p.ok ? p.value : bitValue, w));
  }

  async function pasteInto(kind: string): Promise<void> {
    try {
      const text = await navigator.clipboard.readText();
      if (text.length === 0) {
        flash(T.pasteEmpty, true);
        return;
      }
      if (kind === "convert") setInput(text.slice(0, MAX_INPUT_CHARS));
      else if (kind === "list") setListText(text.slice(0, MAX_LIST_CHARS));
      else onBitText(text.slice(0, 200));
      flash(T.pasted);
    } catch {
      flash(T.pasteBlocked, true);
    }
  }

  function onExample(): void {
    const ex = CONVERT_EXAMPLES[exampleIndex % CONVERT_EXAMPLES.length] ?? { text: "255", from: "10", custom: 36 };
    setInput(ex.text);
    setFromId(ex.from);
    setCustomFrom(ex.custom);
    setExampleIndex(exampleIndex + 1);
    flash(T.exampleLoaded);
  }

  function onUse(base: number): void {
    if (!parsed.ok) return;
    const id = idOfBase(base);
    setInput(formatNumber(parsed.value, base, PLAIN));
    setFromId(id);
    if (id === "other") setCustomFrom(base);
    flash(T.usedAsInput);
  }

  function onLoadList(): void {
    setListText(LIST_EXAMPLE);
    setFromId("auto");
    setListToId("2");
    flash(T.exampleLoaded);
  }

  function buildReport(forFile: boolean): string {
    if (tab === "convert") {
      if (!parsed.ok) return "";
      const lines = [T.reportTitle, T.reportInput + " " + input.trim() + " (" + T.baseTitle(parsed.base) + ")"];
      rows.forEach((r) => {
        lines.push(T.baseTitle(r.base) + ": " + r.text);
      });
      return lines.join("\n");
    }
    if (tab === "list") {
      if (listResult.okCount === 0) return "";
      if (forFile) {
        return listResult.rows
          .map((r) => r.input + " = " + (r.error === "" ? r.output : T.errorText(r.error, r.bad, r.base)))
          .join("\n");
      }
      return listResult.rows
        .filter((r) => r.error === "")
        .map((r) => r.output)
        .join("\n");
    }
    const lines = [
      T.reportTitle + " (" + T.widthChip(width) + ")",
      T.rowUnsigned + ": " + view.unsigned,
      T.rowSigned + ": " + view.signed,
      T.rowBinary + ": " + view.binary,
      T.rowHex + ": " + view.hex,
      T.rowOctal + ": " + view.octal,
      T.onesLine(view.ones, width),
    ];
    return lines.join("\n");
  }

  async function onCopyReport(): Promise<void> {
    const text = buildReport(false);
    if (text.length === 0) {
      flash(T.noResult, true);
      return;
    }
    await onCopy(text);
  }

  function onDownload(): void {
    const text = buildReport(true);
    if (text.length === 0) {
      flash(T.noResult, true);
      return;
    }
    saveText(T.fileName(tab), text);
  }

  async function onShare(): Promise<void> {
    const text = buildReport(false);
    if (text.length === 0) {
      flash(T.noResult, true);
      return;
    }
    try {
      await navigator.share({ title: T.shareTitle, text });
    } catch {
      return;
    }
  }

  function onReset(): void {
    if (!armed) {
      setArmed(true);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => setArmed(false), 5000);
      flash(T.resetArm);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    setInput("");
    setListText("");
    setBitText("");
    setBitValue(ZERO);
    setTab(DEFAULT_SETTINGS.tab);
    setFromId(DEFAULT_SETTINGS.fromId);
    setCustomFrom(DEFAULT_SETTINGS.customFrom);
    setToCustom(DEFAULT_SETTINGS.toCustom);
    setListToId(DEFAULT_SETTINGS.listToId);
    setGroup(DEFAULT_SETTINGS.group);
    setUpper(DEFAULT_SETTINGS.upper);
    setPrefix(DEFAULT_SETTINGS.prefix);
    setWidth(DEFAULT_SETTINGS.width);
    flash(T.resetDone);
  }

  let headline = T.headlineIdle;
  if (tab === "convert") {
    if (hasInput) headline = parsed.ok ? T.headlineConvert(parsed.base, parsed.digits) : T.headlineBad;
  } else if (tab === "list") {
    if (listResult.rows.length > 0) headline = T.headlineList(listResult.okCount, listResult.badCount);
  } else {
    headline = T.headlineBits(width, view.unsigned, view.signed);
  }

  const fromPicker = (
    <div className="space-y-2">
      <p className="text-sm font-medium">{T.readAsLabel}</p>
      <div className="flex flex-wrap gap-2">
        {FROM_IDS.map((id) => (
          <Chip key={id} label={chipLabel(id)} active={fromId === id} onClick={() => setFromId(id)} />
        ))}
      </div>
      {fromId === "other" ? (
        <BaseSelect id="nb-from" label={T.inputBaseLabel} value={customFrom} onChange={setCustomFrom} />
      ) : null}
    </div>
  );

  const optionChips = (
    <div className="flex flex-wrap gap-2">
      <Chip label={T.optGroup} active={group} onClick={() => setGroup(!group)} />
      <Chip label={T.optUpper} active={upper} onClick={() => setUpper(!upper)} />
      <Chip label={T.optPrefix} active={prefix} onClick={() => setPrefix(!prefix)} />
    </div>
  );

  const byteIndexes = Array.from({ length: width / 8 }, (_, n) => width / 8 - 1 - n);
  const bitRows = [
    { label: T.rowUnsigned, text: view.unsigned },
    { label: T.rowSigned, text: view.signed },
    { label: T.rowBinary, text: view.binary },
    { label: T.rowHex, text: view.hex },
    { label: T.rowOctal, text: view.octal },
  ];
  const bitsNote =
    bitText.trim().length === 0
      ? ""
      : !bitParsed.ok
        ? T.errorText(bitParsed.error, bitParsed.bad, bitParsed.base)
        : !fitsWidth(bitParsed.value, width)
          ? T.bitsTrunc(width)
          : "";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Chip key={t.id} label={t.label} active={tab === t.id} onClick={() => setTab(t.id)} />
        ))}
      </div>

      <p
        role="status"
        aria-live="polite"
        className="min-h-5 text-sm"
        style={notice.bad ? { color: "#ef4444" } : undefined}
      >
        {notice.text}
      </p>

      {tab === "convert" ? (
        <div className="space-y-4">
          <div className="card space-y-3">
            <label className="block text-sm font-medium" htmlFor="nb-input">
              {T.inputLabel}
            </label>
            <input
              id="nb-input"
              className="input font-mono"
              dir="ltr"
              type="text"
              inputMode="text"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              maxLength={MAX_INPUT_CHARS}
              value={input}
              placeholder={T.inputPlaceholder}
              onChange={(e) => setInput(e.target.value)}
            />
            <div className="flex flex-wrap gap-2">
              <Btn label={T.btnExample} kind="primary" onClick={onExample} />
              <Btn
                label={T.btnPaste}
                kind="secondary"
                onClick={() => {
                  void pasteInto("convert");
                }}
              />
              <Btn label={T.btnClear} kind="ghost" disabled={input.length === 0} onClick={() => setInput("")} />
            </div>
            {fromPicker}
            {optionChips}
            <BaseSelect id="nb-to" label={T.alsoShowIn} value={toCustom} onChange={setToCustom} />
          </div>

          <div className="card space-y-3">
            <h2 className="text-lg font-semibold">{T.resultsTitle}</h2>
            {!hasInput ? (
              <p className="text-sm opacity-80">{T.emptyHint}</p>
            ) : !parsed.ok ? (
              <div role="alert" className="rounded-lg border p-3 text-sm" style={amberStyle}>
                {T.errorText(parsed.error, parsed.bad, parsed.base)}
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-sm">
                  {T.readAs(parsed.base, parsed.digits)} {T.sizeLine(bitLengthOf(parsed.value))}
                </p>
                <ul className="space-y-2">
                  {rows.map((r) => (
                    <li key={r.base} className="rounded-lg border p-3" style={borderStyle}>
                      <p className="text-xs font-medium">{T.baseTitle(r.base)}</p>
                      <p className="break-all font-mono text-base" dir="ltr">
                        {r.text}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <Btn
                          label={T.btnCopy}
                          kind="secondary"
                          onClick={() => {
                            void onCopy(r.text);
                          }}
                        />
                        <Btn label={T.btnUse} kind="ghost" onClick={() => onUse(r.base)} />
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      ) : null}

      {tab === "list" ? (
        <div className="space-y-4">
          <div className="card space-y-3">
            <label className="block text-sm font-medium" htmlFor="nb-list">
              {T.listLabel}
            </label>
            <textarea
              id="nb-list"
              className="input min-h-40 font-mono"
              dir="ltr"
              rows={8}
              spellCheck={false}
              maxLength={MAX_LIST_CHARS}
              value={listText}
              placeholder={T.listPlaceholder}
              onChange={(e) => setListText(e.target.value)}
            />
            <div className="flex flex-wrap gap-2">
              <Btn label={T.btnLoadList} kind="primary" onClick={onLoadList} />
              <Btn
                label={T.btnPaste}
                kind="secondary"
                onClick={() => {
                  void pasteInto("list");
                }}
              />
              <Btn label={T.btnClear} kind="ghost" disabled={listText.length === 0} onClick={() => setListText("")} />
            </div>
            {fromPicker}
            <div className="space-y-2">
              <p className="text-sm font-medium">{T.convertToLabel}</p>
              <div className="flex flex-wrap gap-2">
                {TO_IDS.map((id) => (
                  <Chip key={id} label={chipLabel(id)} active={listToId === id} onClick={() => setListToId(id)} />
                ))}
              </div>
              {listToId === "other" ? (
                <BaseSelect id="nb-list-to" label={T.outputBaseLabel} value={toCustom} onChange={setToCustom} />
              ) : null}
            </div>
            {optionChips}
          </div>

          <div className="card space-y-3">
            <h2 className="text-lg font-semibold">{T.listResultsTitle}</h2>
            {listResult.rows.length === 0 ? (
              <p className="text-sm opacity-80">{T.listEmptyHint}</p>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  <Stat label={T.statConverted} value={String(listResult.okCount)} />
                  <Stat label={T.statProblems} value={String(listResult.badCount)} />
                  <Stat label={T.statBlank} value={String(listResult.blank)} />
                </div>
                <ul className="space-y-2">
                  {listResult.rows.slice(0, SHOW_ROWS).map((r) => (
                    <li
                      key={r.line}
                      className="rounded-lg border p-2 text-sm"
                      style={r.error === "" ? borderStyle : amberStyle}
                    >
                      <span className="text-xs opacity-70">{T.lineLabel(r.line)}</span>
                      <p className="break-all font-mono" dir="ltr">
                        {r.input}
                      </p>
                      {r.error === "" ? (
                        <p className="break-all font-mono font-semibold" dir="ltr">
                          {"= " + r.output}
                        </p>
                      ) : (
                        <p>{T.errorText(r.error, r.bad, r.base)}</p>
                      )}
                    </li>
                  ))}
                </ul>
                {listResult.rows.length > SHOW_ROWS ? (
                  <p className="text-sm opacity-80">{T.showingFirst(SHOW_ROWS)}</p>
                ) : null}
                {listResult.beyond > 0 ? (
                  <div className="rounded-lg border p-3 text-sm" style={amberStyle}>
                    {T.skippedBeyond(listResult.beyond)}
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </div>
      ) : null}

      {tab === "bits" ? (
        <div className="space-y-4">
          <div className="card space-y-3">
            <h2 className="text-lg font-semibold">{T.bitsTitle}</h2>
            <p className="text-sm font-medium">{T.widthLabel}</p>
            <div className="flex flex-wrap gap-2">
              {WIDTHS.map((w) => (
                <Chip key={w} label={T.widthChip(w)} active={width === w} onClick={() => onWidth(w)} />
              ))}
            </div>
            <label className="block text-sm font-medium" htmlFor="nb-bits">
              {T.bitsInputLabel}
            </label>
            <input
              id="nb-bits"
              className="input font-mono"
              dir="ltr"
              type="text"
              inputMode="text"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              maxLength={200}
              value={bitText}
              placeholder={T.bitsPlaceholder}
              onChange={(e) => onBitText(e.target.value)}
            />
            {bitsNote.length > 0 ? (
              <div role="alert" className="rounded-lg border p-3 text-sm" style={amberStyle}>
                {bitsNote}
              </div>
            ) : null}
            <p className="text-sm opacity-80">{T.bitsHint}</p>
            <div className="space-y-2">
              {byteIndexes.map((b) => (
                <div key={b}>
                  <p className="mb-1 text-xs opacity-70">{T.byteRange(b * 8 + 7, b * 8)}</p>
                  <div className="grid grid-cols-8 gap-1">
                    {BIT_POSITIONS.map((i) => {
                      const k = b * 8 + i;
                      const on = isBitSet(bitValue, k, width);
                      return (
                        <button
                          key={k}
                          type="button"
                          aria-pressed={on}
                          aria-label={T.bitLabel(k)}
                          className="min-h-11 rounded-lg border font-mono text-base"
                          style={on ? activeStyle : borderStyle}
                          onClick={() => applyBits(toggleBit(bitValue, k, width))}
                        >
                          {on ? "1" : "0"}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <Btn label={T.btnInvert} kind="secondary" onClick={() => applyBits(invertBits(bitValue, width))} />
              <Btn label={T.btnNegate} kind="secondary" onClick={() => applyBits(negateBits(bitValue, width))} />
              <Btn label={T.btnShiftLeft} kind="secondary" onClick={() => applyBits(shiftLeftBits(bitValue, width))} />
              <Btn label={T.btnShiftRight} kind="secondary" onClick={() => applyBits(shiftRightBits(bitValue))} />
              <Btn label={T.btnZero} kind="ghost" onClick={() => applyBits(ZERO)} />
              <Btn label={T.btnAllOnes} kind="ghost" onClick={() => applyBits(allOnes(width))} />
              <Btn
                label={T.btnPaste}
                kind="ghost"
                onClick={() => {
                  void pasteInto("bits");
                }}
              />
            </div>
            {optionChips}
          </div>

          <div className="card space-y-3">
            <h2 className="text-lg font-semibold">{T.readoutsTitle}</h2>
            <ul className="space-y-2">
              {bitRows.map((r) => (
                <li key={r.label} className="rounded-lg border p-3" style={borderStyle}>
                  <p className="text-xs font-medium">{r.label}</p>
                  <p className="break-all font-mono text-base" dir="ltr">
                    {r.text}
                  </p>
                  <div className="mt-2">
                    <Btn
                      label={T.btnCopy}
                      kind="secondary"
                      onClick={() => {
                        void onCopy(r.text);
                      }}
                    />
                  </div>
                </li>
              ))}
            </ul>
            <p className="text-sm">{T.onesLine(view.ones, width)}</p>
          </div>
        </div>
      ) : null}

      <div className="card space-y-2">
        <h2 className="text-lg font-semibold">{T.limitsTitle}</h2>
        <ul className="list-disc space-y-1 ps-5 text-sm">
          {T.limits.map((line) => (
            <li key={line} className="text-start">
              {line}
            </li>
          ))}
        </ul>
      </div>

      <div
        className="sticky bottom-0 z-10 rounded-xl border p-2"
        style={{
          borderColor: "rgba(128,128,128,0.35)",
          background: "rgba(128,128,128,0.2)",
          backdropFilter: "blur(10px)",
        }}
      >
        <p className="mb-2 truncate px-1 text-sm font-medium">{headline}</p>
        <div className="flex flex-wrap gap-2">
          <Btn
            label={T.btnCopyResult}
            kind="primary"
            onClick={() => {
              void onCopyReport();
            }}
          />
          <Btn label={T.btnDownload} kind="secondary" onClick={onDownload} />
          {canShare ? (
            <Btn
              label={T.btnShare}
              kind="secondary"
              onClick={() => {
                void onShare();
              }}
            />
          ) : null}
          <Btn label={armed ? T.btnResetSure : T.btnReset} kind="ghost" onClick={onReset} />
        </div>
      </div>
    </div>
  );
}
