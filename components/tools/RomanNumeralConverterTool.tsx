"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  CASE_IDS,
  EXAMPLE_MANY,
  EXAMPLE_NUMBERS,
  EXAMPLE_ROMANS,
  FORM_IDS,
  MAX_CHARS,
  MAX_FIELD,
  MAX_ROMAN,
  MAX_SHOWN,
  PARTS_IDS,
  RANGE_CHOICES,
  READ_IDS,
  SEP_IDS,
  TAB_IDS,
  buildTable,
  convertMany,
  defaultSettings,
  formatDate,
  loadSettings,
  manyPairsText,
  manyResultsText,
  manyToCsv,
  parseDate,
  parseInteger,
  parseRoman,
  readTokens,
  saveSettings,
  styleRoman,
  tableToCsv,
  tableToText,
  toRoman,
  tokensLine,
} from "../../lib/roman-engine";
import type { Settings } from "../../lib/roman-engine";
import {
  CASE_TEXT,
  COPY_TEXT,
  FORM_TEXT,
  PARTS_TEXT,
  READ_TEXT,
  ROMAN_TEXT as T,
  SEP_TEXT,
  STATE_TEXT,
  TAB_TEXT,
} from "../../lib/roman-text";

const BTN =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const RED = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };
const RED_TEXT = { color: "rgb(239,68,68)" };
const BAR_STYLE = {
  background: "rgba(128,128,128,0.2)",
  backdropFilter: "blur(10px)",
  borderColor: "rgba(128,128,128,0.35)",
};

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
    const done = document.execCommand("copy");
    document.body.removeChild(area);
    return done;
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
  const blob = new Blob(["\ufeff", text], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 4000);
}

function noteOf(state: string): string {
  return STATE_TEXT[state] ?? state;
}

function Btn(props: { label: string; kind?: string; disabled?: boolean; onClick: () => void }) {
  const kind = props.kind ?? "secondary";
  const cls = kind === "primary" ? "btn-primary" : kind === "ghost" ? "btn-ghost" : "btn-secondary";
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

function Group(props: { title: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <div className="text-sm font-medium">{props.title}</div>
      <div className="flex gap-2 overflow-x-auto pb-1">{props.children}</div>
    </div>
  );
}

function Problem(props: { text: string; soft: boolean }) {
  if (props.text === "") {
    return null;
  }
  return (
    <div role="status" className="rounded-lg border p-2 text-sm" style={props.soft ? AMBER : RED}>
      {props.text}
    </div>
  );
}

function ResultRow(props: { label: string; value: string; big: boolean; onCopy: (label: string, value: string) => void }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border p-3" style={BORDER}>
      <div className="min-w-0 text-start">
        <div className="text-xs opacity-70">{props.label}</div>
        <div className={(props.big ? "text-2xl font-semibold " : "text-base font-medium ") + "break-all"} dir="ltr">
          {props.value}
        </div>
      </div>
      <button type="button" className={"btn-ghost " + BTN} onClick={() => props.onCopy(props.label, props.value)}>
        {T.copy}
      </button>
    </div>
  );
}

export default function RomanNumeralConverterTool() {
  const [settings, setSettings] = useState(() => defaultSettings());
  const [loaded, setLoaded] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeBad, setNoticeBad] = useState(false);
  const [armed, setArmed] = useState(false);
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
    if (!loaded) {
      return undefined;
    }
    const id = window.setTimeout(() => {
      saveSettings(settings);
    }, 300);
    return () => {
      window.clearTimeout(id);
    };
  }, [settings, loaded]);

  useEffect(() => {
    return () => {
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
    };
  }, []);

  const additive = settings.form === "additive";
  const lower = settings.letters === "lower";
  const strict = settings.read === "strict";
  const tab = settings.tab;

  const numberParse = useMemo(() => parseInteger(settings.number), [settings.number]);
  const romanParse = useMemo(() => parseRoman(settings.roman, strict), [settings.roman, strict]);
  const many = useMemo(
    () => convertMany(settings.many, additive, strict, lower),
    [settings.many, additive, strict, lower],
  );
  const dateParse = useMemo(
    () => parseDate(settings.day, settings.month, settings.year),
    [settings.day, settings.month, settings.year],
  );
  const table = useMemo(
    () => buildTable(settings.from, settings.to, additive, lower),
    [settings.from, settings.to, additive, lower],
  );

  const numberRows = useMemo(() => {
    const rows: Row[] = [];
    if (numberParse.state !== "ok") {
      return rows;
    }
    const n = numberParse.value;
    const main = styleRoman(toRoman(n, additive), lower);
    rows.push({ label: T.resultRoman, value: main, big: true });
    rows.push({
      label: T.resultBreakdown,
      value: styleRoman(tokensLine(readTokens(toRoman(n, additive))), lower),
      big: false,
    });
    const other = styleRoman(toRoman(n, !additive), lower);
    if (other !== main) {
      rows.push({ label: additive ? T.otherStandard : T.otherOld, value: other, big: false });
    }
    return rows;
  }, [numberParse, additive, lower]);

  const romanRows = useMemo(() => {
    const rows: Row[] = [];
    if (!["ok", "okOld", "notStandard"].includes(romanParse.state)) {
      return rows;
    }
    rows.push({ label: T.resultNumber, value: String(romanParse.value), big: true });
    if (romanParse.standard !== romanParse.letters) {
      rows.push({ label: T.resultStandard, value: styleRoman(romanParse.standard, lower), big: false });
    }
    rows.push({
      label: T.resultReading,
      value: styleRoman(tokensLine(readTokens(romanParse.letters)), lower),
      big: false,
    });
    return rows;
  }, [romanParse, lower]);

  const dateRows = useMemo(() => {
    const rows: Row[] = [];
    if (dateParse.state !== "ok") {
      return rows;
    }
    rows.push({
      label: T.resultDate,
      value: formatDate(dateParse, settings.parts, settings.sep, additive, lower),
      big: true,
    });
    rows.push({ label: T.resultDay, value: styleRoman(toRoman(dateParse.day, additive), lower), big: false });
    rows.push({ label: T.resultMonth, value: styleRoman(toRoman(dateParse.month, additive), lower), big: false });
    rows.push({ label: T.resultYear, value: styleRoman(toRoman(dateParse.year, additive), lower), big: false });
    return rows;
  }, [dateParse, settings.parts, settings.sep, additive, lower]);

  const main = useMemo(() => {
    if (tab === "number") {
      return numberRows[0]?.value ?? "";
    }
    if (tab === "roman") {
      return romanRows[0]?.value ?? "";
    }
    if (tab === "many") {
      return many.good > 0 ? manyResultsText(many.rows) : "";
    }
    if (tab === "date") {
      return dateRows[0]?.value ?? "";
    }
    return table.state === "ok" ? tableToText(table.rows) : "";
  }, [tab, numberRows, romanRows, many, dateRows, table]);

  const headline = useMemo(() => {
    if (tab === "number" && numberRows.length > 0) {
      return T.headlineNumber(numberParse.value, numberRows[0]?.value ?? "");
    }
    if (tab === "roman" && romanRows.length > 0) {
      return T.headlineRoman(styleRoman(romanParse.letters, lower), romanParse.value);
    }
    if (tab === "many" && many.good + many.bad > 0) {
      return T.headlineMany(many.good, many.bad);
    }
    if (tab === "date" && dateRows.length > 0) {
      return T.headlineDate(dateRows[0]?.value ?? "");
    }
    if (tab === "table" && table.state === "ok" && table.rows.length > 0) {
      const first = table.rows[0]?.n ?? 0;
      const last = table.rows[table.rows.length - 1]?.n ?? 0;
      return T.headlineTable(first, last, table.rows.length);
    }
    return T.headlineIdle;
  }, [tab, numberRows, numberParse, romanRows, romanParse, many, dateRows, table, lower]);

  function patch(part: Partial<Settings>): void {
    setSettings((prev) => ({ ...prev, ...part }));
  }

  function flash(message: string, bad?: boolean): void {
    setNotice(message);
    setNoticeBad(bad === true);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => {
      setNotice("");
    }, 4200);
  }

  async function doCopy(label: string, value: string): Promise<void> {
    const ok = await copyText(value);
    flash(ok ? T.copiedRow(label) : T.copyFailed, !ok);
  }

  function copyRow(label: string, value: string): void {
    void doCopy(label, value);
  }

  async function pasteInto(): Promise<void> {
    try {
      if (!navigator.clipboard) {
        flash(T.pasteFailed, true);
        return;
      }
      const text = await navigator.clipboard.readText();
      if (text.trim() === "") {
        flash(T.pasteEmpty, true);
        return;
      }
      if (tab === "number") {
        patch({ number: text.trim().slice(0, MAX_FIELD) });
      } else if (tab === "roman") {
        patch({ roman: text.trim().slice(0, MAX_FIELD) });
      } else if (tab === "many") {
        patch({ many: text.slice(0, MAX_CHARS) });
      }
      flash(T.pasted);
    } catch {
      flash(T.pasteFailed, true);
    }
  }

  function loadExample(): void {
    if (tab === "number") {
      patch({ number: "1994" });
    } else if (tab === "roman") {
      patch({ roman: "MCMXCIV" });
    } else if (tab === "many") {
      patch({ many: EXAMPLE_MANY });
    } else if (tab === "date") {
      patch({ day: "18", month: "12", year: "2026" });
    } else {
      patch({ from: "1", to: "20" });
    }
    flash(T.loaded);
    window.setTimeout(() => {
      if (resultRef.current) {
        resultRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }, 80);
  }

  function clearCurrent(): void {
    if (tab === "number") {
      patch({ number: "" });
    } else if (tab === "roman") {
      patch({ roman: "" });
    } else if (tab === "many") {
      patch({ many: "" });
    } else if (tab === "date") {
      patch({ day: "", month: "", year: "" });
    } else {
      patch({ from: "1", to: "100" });
    }
    flash(T.cleared);
  }

  function fillToday(): void {
    const now = new Date();
    patch({
      day: String(now.getDate()),
      month: String(now.getMonth() + 1),
      year: String(now.getFullYear()),
    });
  }

  function download(): void {
    if (tab === "many" && many.good + many.bad > 0) {
      saveFile("roman-numerals.csv", manyToCsv(many.rows, T.csvLabels, noteOf), "text/csv;charset=utf-8");
      flash(T.saved("roman-numerals.csv"));
    } else if (tab === "table" && table.state === "ok") {
      saveFile("roman-table.csv", tableToCsv(table.rows, T.csvLabels), "text/csv;charset=utf-8");
      flash(T.saved("roman-table.csv"));
    }
  }

  async function share(): Promise<void> {
    if (main === "") {
      return;
    }
    try {
      await navigator.share({ text: main });
    } catch {
      return;
    }
  }

  function resetAll(): void {
    if (!armed) {
      setArmed(true);
      flash(T.tapAgain);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => {
        setArmed(false);
      }, 5000);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    setSettings({ ...defaultSettings(), tab: settings.tab });
    flash(T.resetDone);
  }

  const numberMessage =
    numberParse.state === "ok" || numberParse.state === "empty" ? "" : (STATE_TEXT[numberParse.state] ?? "");
  const romanMessage =
    romanParse.state === "ok" || romanParse.state === "empty" ? "" : (STATE_TEXT[romanParse.state] ?? "");
  const romanSoft = ["okOld", "notStandard"].includes(romanParse.state);
  const dateMessage =
    dateParse.state === "ok" || dateParse.state === "empty" ? "" : (STATE_TEXT[dateParse.state] ?? "");
  const tableMessage = table.state === "ok" ? "" : (STATE_TEXT[table.state] ?? "");
  const hasList = many.good + many.bad > 0;
  const canDownload = tab === "many" ? hasList : tab === "table" ? table.state === "ok" : false;

  return (
    <div className="space-y-4">
      <Group title={T.tabsLabel}>
        {TAB_IDS.map((id) => (
          <Chip key={id} label={TAB_TEXT[id] ?? id} active={tab === id} onClick={() => patch({ tab: id })} />
        ))}
      </Group>

      {tab === "number" && (
        <Card title={T.numberTitle}>
          <label htmlFor="rn-number" className="block text-sm font-medium">
            {T.numberLabel}
          </label>
          <input
            id="rn-number"
            className="input w-full"
            dir="ltr"
            inputMode="numeric"
            autoComplete="off"
            placeholder={T.numberPlaceholder}
            value={settings.number}
            onChange={(e) => patch({ number: e.target.value.slice(0, MAX_FIELD) })}
          />
          <Problem text={numberMessage} soft={false} />
          <Group title={T.examplesLabel}>
            {EXAMPLE_NUMBERS.map((n) => (
              <Chip key={n} label={n} active={settings.number === n} onClick={() => patch({ number: n })} />
            ))}
            <Chip
              label={T.thisYear}
              active={false}
              onClick={() => patch({ number: String(new Date().getFullYear()) })}
            />
            <Chip
              label={T.random}
              active={false}
              onClick={() => patch({ number: String(1 + Math.floor(Math.random() * MAX_ROMAN)) })}
            />
          </Group>
        </Card>
      )}

      {tab === "roman" && (
        <Card title={T.romanTitle}>
          <label htmlFor="rn-roman" className="block text-sm font-medium">
            {T.romanLabel}
          </label>
          <input
            id="rn-roman"
            className="input w-full"
            dir="ltr"
            autoCapitalize="characters"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder={T.romanPlaceholder}
            value={settings.roman}
            onChange={(e) => patch({ roman: e.target.value.slice(0, MAX_FIELD) })}
          />
          <Problem text={romanMessage} soft={romanSoft} />
          <Group title={T.padLabel}>
            {Array.from("IVXLCDM").map((letter) => (
              <button
                key={letter}
                type="button"
                className={"btn-secondary min-w-11 " + BTN}
                onClick={() => patch({ roman: (settings.roman + letter).slice(0, MAX_FIELD) })}
              >
                {letter}
              </button>
            ))}
            <button
              type="button"
              className={"btn-ghost " + BTN}
              onClick={() => patch({ roman: Array.from(settings.roman).slice(0, -1).join("") })}
            >
              {T.deleteLast}
            </button>
          </Group>
          <Group title={T.examplesLabel}>
            {EXAMPLE_ROMANS.map((r) => (
              <Chip key={r} label={r} active={settings.roman === r} onClick={() => patch({ roman: r })} />
            ))}
          </Group>
        </Card>
      )}

      {tab === "many" && (
        <Card title={T.manyTitle}>
          <label htmlFor="rn-many" className="block text-sm font-medium">
            {T.manyLabel}
          </label>
          <textarea
            id="rn-many"
            className="input min-h-40 w-full"
            dir="ltr"
            autoComplete="off"
            spellCheck={false}
            placeholder={T.manyPlaceholder}
            value={settings.many}
            onChange={(e) => patch({ many: e.target.value.slice(0, MAX_CHARS) })}
          />
          {many.cut && <Problem text={T.manyCutNote} soft={true} />}
        </Card>
      )}

      {tab === "date" && (
        <Card title={T.dateTitle}>
          <div className="grid grid-cols-3 gap-2">
            <div className="space-y-1">
              <label htmlFor="rn-day" className="block text-sm font-medium">
                {T.dayLabel}
              </label>
              <input
                id="rn-day"
                className="input w-full"
                dir="ltr"
                inputMode="numeric"
                autoComplete="off"
                placeholder="18"
                value={settings.day}
                onChange={(e) => patch({ day: e.target.value.slice(0, MAX_FIELD) })}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="rn-month" className="block text-sm font-medium">
                {T.monthLabel}
              </label>
              <input
                id="rn-month"
                className="input w-full"
                dir="ltr"
                inputMode="numeric"
                autoComplete="off"
                placeholder="12"
                value={settings.month}
                onChange={(e) => patch({ month: e.target.value.slice(0, MAX_FIELD) })}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="rn-year" className="block text-sm font-medium">
                {T.yearLabel}
              </label>
              <input
                id="rn-year"
                className="input w-full"
                dir="ltr"
                inputMode="numeric"
                autoComplete="off"
                placeholder="2026"
                value={settings.year}
                onChange={(e) => patch({ year: e.target.value.slice(0, MAX_FIELD) })}
              />
            </div>
          </div>
          <Problem text={dateMessage} soft={dateParse.state === "incomplete"} />
          <div className="flex gap-2">
            <Btn label={T.fillToday} onClick={fillToday} />
          </div>
          <Group title={T.partsLabel}>
            {PARTS_IDS.map((id) => (
              <Chip
                key={id}
                label={PARTS_TEXT[id] ?? id}
                active={settings.parts === id}
                onClick={() => patch({ parts: id })}
              />
            ))}
          </Group>
          <Group title={T.sepLabel}>
            {SEP_IDS.map((id) => (
              <Chip
                key={id}
                label={SEP_TEXT[id] ?? id}
                active={settings.sep === id}
                onClick={() => patch({ sep: id })}
              />
            ))}
          </Group>
        </Card>
      )}

      {tab === "table" && (
        <Card title={T.tableTitle}>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label htmlFor="rn-from" className="block text-sm font-medium">
                {T.fromLabel}
              </label>
              <input
                id="rn-from"
                className="input w-full"
                dir="ltr"
                inputMode="numeric"
                autoComplete="off"
                value={settings.from}
                onChange={(e) => patch({ from: e.target.value.slice(0, MAX_FIELD) })}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="rn-to" className="block text-sm font-medium">
                {T.toLabel}
              </label>
              <input
                id="rn-to"
                className="input w-full"
                dir="ltr"
                inputMode="numeric"
                autoComplete="off"
                value={settings.to}
                onChange={(e) => patch({ to: e.target.value.slice(0, MAX_FIELD) })}
              />
            </div>
          </div>
          <Problem text={tableMessage} soft={false} />
          <Group title={T.quickRanges}>
            {RANGE_CHOICES.map((r) => (
              <Chip
                key={r[0] + "-" + r[1]}
                label={T.rangeChip(r[0], r[1])}
                active={settings.from === r[0] && settings.to === r[1]}
                onClick={() => patch({ from: r[0], to: r[1] })}
              />
            ))}
          </Group>
        </Card>
      )}

      <div ref={resultRef}>
        <Card title={T.resultTitle}>
          {tab === "number" && (
            <div className="space-y-2">
              {numberRows.length === 0 ? (
                <p className="text-sm opacity-70">{T.resultIdle}</p>
              ) : (
                numberRows.map((row) => (
                  <ResultRow key={row.label} label={row.label} value={row.value} big={row.big} onCopy={copyRow} />
                ))
              )}
            </div>
          )}

          {tab === "roman" && (
            <div className="space-y-2">
              {romanRows.length === 0 ? (
                <p className="text-sm opacity-70">{T.resultIdle}</p>
              ) : (
                romanRows.map((row) => (
                  <ResultRow key={row.label} label={row.label} value={row.value} big={row.big} onCopy={copyRow} />
                ))
              )}
            </div>
          )}

          {tab === "many" && (
            <div className="space-y-2">
              {!hasList ? (
                <p className="text-sm opacity-70">{T.resultIdle}</p>
              ) : (
                <>
                  <p className="text-sm font-medium">{T.manySummary(many.good, many.bad)}</p>
                  <div className="max-h-96 space-y-2 overflow-y-auto">
                    {many.rows.slice(0, MAX_SHOWN).map((row) =>
                      row.state === "blank" ? null : (
                        <div
                          key={row.index}
                          className="flex items-center justify-between gap-2 rounded-lg border p-2"
                          style={BORDER}
                        >
                          <div className="min-w-0 text-start">
                            <div className="break-all text-xs opacity-70" dir="ltr">
                              {T.lineLabel(row.index, row.input)}
                            </div>
                            {row.output !== "" ? (
                              <div className="break-all text-lg font-semibold" dir="ltr">
                                {row.output}
                              </div>
                            ) : (
                              <div className="text-sm" style={RED_TEXT}>
                                {STATE_TEXT[row.state] ?? row.state}
                              </div>
                            )}
                          </div>
                          {row.output !== "" && (
                            <button
                              type="button"
                              className={"btn-ghost " + BTN}
                              onClick={() => copyRow(row.input, row.output)}
                            >
                              {T.copy}
                            </button>
                          )}
                        </div>
                      ),
                    )}
                  </div>
                  {many.rows.length > MAX_SHOWN && (
                    <p className="text-xs opacity-70">{T.manyShownNote(MAX_SHOWN, many.rows.length)}</p>
                  )}
                </>
              )}
            </div>
          )}

          {tab === "date" && (
            <div className="space-y-2">
              {dateRows.length === 0 ? (
                <p className="text-sm opacity-70">{T.resultIdle}</p>
              ) : (
                dateRows.map((row) => (
                  <ResultRow key={row.label} label={row.label} value={row.value} big={row.big} onCopy={copyRow} />
                ))
              )}
            </div>
          )}

          {tab === "table" && (
            <div className="space-y-2">
              {table.state !== "ok" ? (
                <p className="text-sm opacity-70">{T.resultIdle}</p>
              ) : (
                <>
                  <p className="text-sm font-medium">{T.tableInfo(table.rows.length)}</p>
                  <p className="text-xs opacity-70">{T.tapToCopy}</p>
                  <div className="grid max-h-96 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3">
                    {table.rows.slice(0, MAX_SHOWN).map((row) => (
                      <button
                        key={row.n}
                        type="button"
                        className="flex min-h-11 items-center justify-between gap-2 rounded-lg border px-3 py-2 text-start"
                        style={BORDER}
                        onClick={() => copyRow(String(row.n), row.roman)}
                      >
                        <span className="opacity-70" dir="ltr">
                          {row.n}
                        </span>
                        <span className="break-all font-semibold" dir="ltr">
                          {row.roman}
                        </span>
                      </button>
                    ))}
                  </div>
                  {table.rows.length > MAX_SHOWN && (
                    <p className="text-xs opacity-70">{T.tableMore(MAX_SHOWN, table.rows.length)}</p>
                  )}
                </>
              )}
            </div>
          )}
        </Card>
      </div>

      <Card title={T.optionsTitle}>
        <Group title={T.formLabel}>
          {FORM_IDS.map((id) => (
            <Chip
              key={id}
              label={FORM_TEXT[id] ?? id}
              active={settings.form === id}
              onClick={() => patch({ form: id })}
            />
          ))}
        </Group>
        <Group title={T.caseLabel}>
          {CASE_IDS.map((id) => (
            <Chip
              key={id}
              label={CASE_TEXT[id] ?? id}
              active={settings.letters === id}
              onClick={() => patch({ letters: id })}
            />
          ))}
        </Group>
        {(tab === "roman" || tab === "many") && (
          <Group title={T.readLabel}>
            {READ_IDS.map((id) => (
              <Chip
                key={id}
                label={READ_TEXT[id] ?? id}
                active={settings.read === id}
                onClick={() => patch({ read: id })}
              />
            ))}
          </Group>
        )}
      </Card>

      <Card title={T.limitsTitle}>
        <ul className="list-disc space-y-1 ps-5 text-sm">
          {T.limits.map((line) => (
            <li key={line} className="text-start">
              {line}
            </li>
          ))}
        </ul>
      </Card>

      <div className="sticky bottom-0 z-10 space-y-2 rounded-xl border p-2" style={BAR_STYLE}>
        <div className="px-1 text-sm font-medium" dir="auto">
          {headline}
        </div>
        {notice !== "" && (
          <div role="status" aria-live="polite" className="px-1 text-xs" style={noticeBad ? RED_TEXT : undefined}>
            {notice}
          </div>
        )}
        <div className="flex gap-2 overflow-x-auto pb-1">
          <Btn
            label={COPY_TEXT[tab] ?? T.copy}
            kind="primary"
            disabled={main === ""}
            onClick={() => {
              void doCopy(COPY_TEXT[tab] ?? T.copy, main);
            }}
          />
          {tab === "many" && (
            <Btn
              label={T.copyPairs}
              disabled={!hasList}
              onClick={() => {
                void doCopy(T.copyPairs, manyPairsText(many.rows));
              }}
            />
          )}
          {(tab === "number" || tab === "roman" || tab === "many") && (
            <Btn
              label={T.paste}
              onClick={() => {
                void pasteInto();
              }}
            />
          )}
          <Btn label={T.loadExample} onClick={loadExample} />
          {(tab === "many" || tab === "table") && (
            <Btn label={T.download} disabled={!canDownload} onClick={download} />
          )}
          {canShare && (
            <Btn
              label={T.share}
              disabled={main === ""}
              onClick={() => {
                void share();
              }}
            />
          )}
          <Btn label={T.clear} kind="ghost" onClick={clearCurrent} />
          <Btn label={armed ? T.tapAgain.split(" ").slice(0, 3).join(" ") : T.resetAll} kind="ghost" onClick={resetAll} />
        </div>
      </div>
    </div>
  );
}
