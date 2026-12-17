"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { T } from "../../lib/zakat-calculator-text";
import {
  DEFAULT_OPTIONS,
  EXAMPLE_DATA,
  MAX_BACKUP_BYTES,
  MAX_CURRENCY_CHARS,
  MAX_FIELD_CHARS,
  NISAB_KEYS,
  SHARE_PREFIX,
  UNIT_KEYS,
  cleanData,
  cleanOptions,
  compute,
  emptyData,
  emptyResult,
  fmtMoney,
  getField,
  makeBackup,
  makeShareHash,
  readBackup,
  readShareHash,
  setField,
} from "../../lib/zakat-calculator-engine";
import type { ZakatData, ZakatOptions } from "../../lib/zakat-calculator-engine";

interface Snapshot {
  options: ZakatOptions;
  data: ZakatData;
}

const KEY_OPTS = "tgp-zakat-calculator-settings";
const KEY_DATA = "tgp-zakat-calculator-data";

const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 shrink-0 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const RED = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };

function nowStamp(): string {
  const d = new Date();
  return (
    String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0")
  );
}

function readWithReader(file: File): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(typeof fr.result === "string" ? fr.result : "");
    fr.onerror = () => reject(new Error("read failed"));
    fr.readAsText(file);
  });
}

async function readFileText(file: File): Promise<string> {
  const delays = [0, 300, 900];
  for (let i = 0; i < delays.length; i++) {
    const wait = delays[i] ?? 0;
    if (wait > 0) {
      await new Promise<void>((res) => window.setTimeout(res, wait));
    }
    try {
      return await file.text();
    } catch {
      /* try the next way */
    }
    try {
      return await readWithReader(file);
    } catch {
      /* try again after a pause */
    }
  }
  throw new Error("read failed");
}

function downloadText(name: string, text: string, mime: string): void {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function Field(props: {
  id: string;
  label: string;
  hint: string;
  value: string;
  bad: boolean;
  maxLen: number;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={props.id} className="text-sm font-medium">
        {props.label}
      </label>
      <input
        id={props.id}
        className="input min-h-11 w-full"
        type="text"
        inputMode="decimal"
        dir="ltr"
        autoComplete="off"
        maxLength={props.maxLen}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        aria-invalid={props.bad}
        style={props.bad ? AMBER : undefined}
      />
      {props.hint !== "" ? <p className="text-xs opacity-70">{props.hint}</p> : null}
    </div>
  );
}

function Row(props: {
  label: string;
  value: string;
  strong: boolean;
  copyLabel: string;
  onCopy: () => void;
}) {
  return (
    <div
      className="flex items-center justify-between gap-2 border-b py-1"
      style={BORDER}
    >
      <span className={props.strong ? "text-sm font-semibold" : "text-sm"}>
        {props.label}
      </span>
      <span className="flex items-center gap-2">
        <span
          className={props.strong ? "font-semibold tabular-nums" : "tabular-nums"}
          dir="ltr"
        >
          {props.value}
        </span>
        <button
          type="button"
          className={"btn-ghost px-3 text-xs " + BTN}
          aria-label={props.copyLabel}
          onClick={props.onCopy}
        >
          {T.copy}
        </button>
      </span>
    </div>
  );
}

export default function ZakatCalculatorTool() {
  const [opts, setOpts] = useState(DEFAULT_OPTIONS);
  const [data, setData] = useState(emptyData());
  const [loaded, setLoaded] = useState(false);
  const [savedAt, setSavedAt] = useState("");
  const [saveFailed, setSaveFailed] = useState(false);
  const [notice, setNotice] = useState("");
  const [armed, setArmed] = useState(false);
  const [undoStack, setUndoStack] = useState([] as Snapshot[]);
  const [errorMsg, setErrorMsg] = useState("");
  const [errorReload, setErrorReload] = useState(false);
  const [restoreKey, setRestoreKey] = useState(0);
  const [canShare, setCanShare] = useState(false);
  const resultRef = useRef(null as unknown as HTMLElement);
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);

  function say(msg: string): void {
    setNotice(msg);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 4000);
  }

  useEffect(() => {
    return () => {
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
    };
  }, []);

  useEffect(() => {
    let o = DEFAULT_OPTIONS;
    let d = emptyData();
    try {
      const so = window.localStorage.getItem(KEY_OPTS);
      if (so !== null) o = cleanOptions(JSON.parse(so));
      const sd = window.localStorage.getItem(KEY_DATA);
      if (sd !== null) d = cleanData(JSON.parse(sd));
    } catch {
      /* storage blocked or damaged: start empty */
    }
    let linkMsg = "";
    try {
      const h = window.location.hash;
      if (h.indexOf(SHARE_PREFIX) === 0) {
        const r = readShareHash(h);
        if (r.ok) {
          setUndoStack([{ options: o, data: d }]);
          o = r.options;
          d = r.data;
          linkMsg = T.linkLoaded;
          window.history.replaceState(null, "", window.location.pathname + window.location.search);
        } else {
          linkMsg = T.linkBad;
        }
      }
    } catch {
      /* ignore a broken link */
    }
    setOpts(o);
    setData(d);
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
    setLoaded(true);
    if (linkMsg !== "") setNotice(linkMsg);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    const id = window.setTimeout(() => {
      try {
        window.localStorage.setItem(KEY_OPTS, JSON.stringify(opts));
        window.localStorage.setItem(KEY_DATA, JSON.stringify(data));
        setSavedAt(nowStamp());
        setSaveFailed(false);
      } catch {
        setSaveFailed(true);
      }
    }, 300);
    return () => window.clearTimeout(id);
  }, [opts, data, loaded]);

  const calc = useMemo(() => {
    try {
      return { result: compute(opts, data), failed: false };
    } catch {
      return { result: emptyResult(), failed: true };
    }
  }, [opts, data]);

  const r = calc.result;
  const cur = opts.currency;
  const bads = r.issues.filter((i) => i.code === "bad").map((i) => i.field);
  const isBad = (k: string): boolean => bads.indexOf(k) >= 0;
  const rateBad = r.issues.some((i) => i.code === "rateBad");
  const unitWord = opts.unit === "tola" ? T.tolaWord : T.gramWord;

  let headline = T.headEmpty;
  let statusText = T.statusEmpty;
  if (calc.failed) {
    headline = T.headFailed;
    statusText = T.statusFailed;
  } else if (r.anyInput) {
    if (!r.nisabKnown) {
      headline = T.headNeed;
      statusText = T.statusNeed;
    } else if (r.due) {
      headline = T.headDue(fmtMoney(r.zakat, cur));
      statusText = T.statusDue;
    } else {
      headline = T.headBelow;
      statusText = T.statusBelow;
    }
  }
  const statusStyle = calc.failed
    ? RED
    : !r.anyInput
      ? BORDER
      : !r.nisabKnown
        ? AMBER
        : r.due
          ? ACTIVE
          : BORDER;

  const nisabName = T.nisabNames[opts.nisab] ?? opts.nisab;
  const savedText = saveFailed ? T.notSaved : savedAt !== "" ? T.savedAt(savedAt) : "";

  function setO(patch: Partial<ZakatOptions>): void {
    setOpts((p) => ({ ...p, ...patch }));
  }

  function setD(key: string, v: string): void {
    setData((p) => setField(p, key, v));
  }

  function pushUndo(): void {
    setUndoStack((p) => p.concat([{ options: opts, data: data }]).slice(-5));
  }

  function focusResult(): void {
    window.setTimeout(() => {
      const el = resultRef.current;
      if (!el) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      el.focus({ preventScroll: true });
    }, 60);
  }

  function loadExample(): void {
    pushUndo();
    setOpts((p) => ({
      ...p,
      nisab: "silver",
      unit: "gram",
      rate: "2.5",
      currency: p.currency.trim() === "" ? "Rs" : p.currency,
    }));
    setData(EXAMPLE_DATA);
    say(T.exampleLoaded);
    focusResult();
  }

  function undo(): void {
    const last = undoStack[undoStack.length - 1];
    if (!last) return;
    setOpts(last.options);
    setData(last.data);
    setUndoStack((p) => p.slice(0, -1));
    say(T.undone);
  }

  function resetAll(): void {
    if (!armed) {
      setArmed(true);
      say(T.resetHint);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => setArmed(false), 5000);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    pushUndo();
    setOpts(DEFAULT_OPTIONS);
    setData(emptyData());
    setErrorMsg("");
    say(T.cleared);
  }

  async function copyText(text: string, okMsg: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      say(okMsg);
      return;
    } catch {
      /* try the older way */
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
      say(ok ? okMsg : T.copyFailed);
    } catch {
      say(T.copyFailed);
    }
  }

  function summaryText(): string {
    const out: string[] = [
      T.summaryTitle,
      T.summaryDate(new Date().toISOString().slice(0, 10)),
      "",
    ];
    r.lines.forEach((l) => {
      out.push((T.lineNames[l.key] ?? l.key) + ": " + fmtMoney(l.amount, cur));
    });
    out.push("");
    out.push(T.rowAssets + ": " + fmtMoney(r.assets, cur));
    out.push(T.rowOwed + ": " + fmtMoney(r.liabilities, cur));
    out.push(T.rowNet + ": " + fmtMoney(r.net, cur));
    out.push(
      T.nisabRow(nisabName) + ": " + (r.nisabKnown ? fmtMoney(r.nisab, cur) : T.unknown),
    );
    out.push(T.rowRate + ": " + r.rate + "%");
    out.push(T.rowZakat + ": " + fmtMoney(r.zakat, cur));
    out.push("");
    out.push(statusText);
    out.push(T.summaryNote);
    return out.join("\n");
  }

  function downloadSummary(): void {
    try {
      downloadText("zakat-summary.txt", summaryText(), "text/plain;charset=utf-8");
      say(T.downloaded);
    } catch {
      say(T.copyFailed);
    }
  }

  async function shareSummary(): Promise<void> {
    try {
      await navigator.share({ title: T.summaryTitle, text: summaryText() });
    } catch {
      /* cancelled by the user */
    }
  }

  function downloadBackup(): void {
    try {
      downloadText("zakat-calculator-backup.json", makeBackup(opts, data), "application/json");
      say(T.downloaded);
    } catch {
      say(T.copyFailed);
    }
  }

  function copyShareLink(): void {
    const url = window.location.origin + window.location.pathname + makeShareHash(opts, data);
    void copyText(url, T.linkCopied);
  }

  async function onRestoreFile(ev: ChangeEvent<HTMLInputElement>): Promise<void> {
    const files = ev.target.files;
    const file = files && files.length > 0 ? files[0] : undefined;
    setRestoreKey((k) => k + 1);
    if (!file) return;
    setErrorMsg("");
    setErrorReload(false);
    if (file.size > MAX_BACKUP_BYTES) {
      setErrorMsg(T.restoreErr("toobig"));
      return;
    }
    let text = "";
    try {
      text = await readFileText(file);
    } catch {
      setErrorMsg(T.restoreErr("unreadable"));
      setErrorReload(true);
      return;
    }
    const res = readBackup(text);
    if (!res.ok) {
      setErrorMsg(T.restoreErr(res.reason));
      return;
    }
    pushUndo();
    setOpts(res.options);
    setData(res.data);
    say(T.restoreOk);
    focusResult();
  }

  const f = (key: string, label: string, hint: string) => (
    <Field
      id={"zk-" + key}
      label={label}
      hint={hint}
      value={getField(data, key)}
      bad={isBad(key)}
      maxLen={MAX_FIELD_CHARS}
      onChange={(v) => setD(key, v)}
    />
  );
  const fn = (key: string) => f(key, T.fieldNames[key] ?? key, "");

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm opacity-80">{T.privacyNote}</p>

      <section className="card flex flex-col gap-3 p-4" aria-labelledby="zk-settings">
        <h2 id="zk-settings" className="text-lg font-semibold">
          {T.settingsTitle}
        </h2>

        <div className="flex flex-col gap-1">
          <span className="text-sm font-medium" id="zk-nisab-label">
            {T.nisabLabel}
          </span>
          <div
            className="flex gap-2 overflow-x-auto pb-1"
            role="group"
            aria-labelledby="zk-nisab-label"
          >
            {NISAB_KEYS.map((k) => (
              <button
                key={k}
                type="button"
                className={"chip " + BTN}
                style={opts.nisab === k ? ACTIVE : BORDER}
                aria-pressed={opts.nisab === k}
                onClick={() => setO({ nisab: k })}
              >
                {T.nisabNames[k] ?? k}
              </button>
            ))}
          </div>
          <p className="text-xs opacity-70">{T.nisabHelp[opts.nisab] ?? ""}</p>
        </div>

        {opts.nisab === "own" ? f("ownNisab", T.fieldNames["ownNisab"] ?? "", T.ownNisabHint) : null}

        <div className="flex flex-col gap-1">
          <span className="text-sm font-medium" id="zk-unit-label">
            {T.unitLabel}
          </span>
          <div
            className="flex gap-2 overflow-x-auto pb-1"
            role="group"
            aria-labelledby="zk-unit-label"
          >
            {UNIT_KEYS.map((k) => (
              <button
                key={k}
                type="button"
                className={"chip " + BTN}
                style={opts.unit === k ? ACTIVE : BORDER}
                aria-pressed={opts.unit === k}
                onClick={() => setO({ unit: k })}
              >
                {T.unitNames[k] ?? k}
              </button>
            ))}
          </div>
          <p className="text-xs opacity-70">{T.unitHint}</p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <label htmlFor="zk-currency" className="text-sm font-medium">
              {T.currencyLabel}
            </label>
            <input
              id="zk-currency"
              className="input min-h-11 w-full"
              type="text"
              dir="auto"
              autoComplete="off"
              maxLength={MAX_CURRENCY_CHARS}
              value={opts.currency}
              onChange={(e) => setO({ currency: e.target.value })}
            />
            <p className="text-xs opacity-70">{T.currencyHint}</p>
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="zk-rate" className="text-sm font-medium">
              {T.rateLabel}
            </label>
            <input
              id="zk-rate"
              className="input min-h-11 w-full"
              type="text"
              inputMode="decimal"
              dir="ltr"
              autoComplete="off"
              maxLength={6}
              value={opts.rate}
              aria-invalid={rateBad}
              style={rateBad ? AMBER : undefined}
              onChange={(e) => setO({ rate: e.target.value })}
            />
            <p className="text-xs opacity-70">{T.rateHint}</p>
          </div>
        </div>
      </section>

      <section className="card flex flex-col gap-3 p-4" aria-labelledby="zk-assets">
        <div className="flex items-center justify-between gap-2">
          <h2 id="zk-assets" className="text-lg font-semibold">
            {T.assetsTitle}
          </h2>
          <button type="button" className={"btn-secondary " + BTN} onClick={loadExample}>
            {T.loadExample}
          </button>
        </div>
        <p className="text-xs opacity-70">{T.assetsHint}</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {fn("cash")}
          {fn("bank")}
        </div>

        <h3 className="text-base font-semibold">{T.metalsTitle}</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {f("goldWeight", T.weightLabel(T.fieldNames["gold"] ?? "Gold", unitWord), "")}
          {f("goldPrice", T.priceLabel(T.fieldNames["gold"] ?? "Gold", opts.unit), "")}
          {f("silverWeight", T.weightLabel(T.fieldNames["silver"] ?? "Silver", unitWord), "")}
          {f("silverPrice", T.priceLabel(T.fieldNames["silver"] ?? "Silver", opts.unit), "")}
        </div>
        <p className="text-xs opacity-70">{T.priceHint}</p>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {fn("investments")}
          {fn("business")}
          {fn("owed")}
          {fn("other")}
        </div>
      </section>

      <section className="card flex flex-col gap-3 p-4" aria-labelledby="zk-debts">
        <h2 id="zk-debts" className="text-lg font-semibold">
          {T.debtsTitle}
        </h2>
        <p className="text-xs opacity-70">{T.debtsHint}</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {fn("debts")}
          {fn("bills")}
        </div>
      </section>

      <section
        ref={resultRef}
        tabIndex={-1}
        className="card flex flex-col gap-3 p-4 outline-none"
        aria-labelledby="zk-result"
      >
        <h2 id="zk-result" className="text-lg font-semibold">
          {T.resultTitle}
        </h2>
        <div
          className="rounded-xl border p-3 text-sm"
          style={statusStyle}
          role={calc.failed ? "alert" : undefined}
        >
          {statusText}
        </div>

        {r.issues.map((i, n) => (
          <p key={n} className="rounded-lg border p-2 text-sm" style={AMBER}>
            {T.issueText(i.code, i.field)}
          </p>
        ))}

        {r.anyInput ? (
          <div className="flex flex-col">
            {r.lines.map((l) => (
              <div key={l.key} className="flex justify-between gap-2 py-1 text-sm">
                <span>{T.lineNames[l.key] ?? l.key}</span>
                <span dir="ltr" className="tabular-nums">
                  {fmtMoney(l.amount, cur)}
                </span>
              </div>
            ))}
            <Row
              label={T.rowAssets}
              value={fmtMoney(r.assets, cur)}
              strong={false}
              copyLabel={T.copyRow(T.rowAssets)}
              onCopy={() => void copyText(fmtMoney(r.assets, cur), T.copiedValue)}
            />
            <Row
              label={T.rowOwed}
              value={fmtMoney(r.liabilities, cur)}
              strong={false}
              copyLabel={T.copyRow(T.rowOwed)}
              onCopy={() => void copyText(fmtMoney(r.liabilities, cur), T.copiedValue)}
            />
            <Row
              label={T.rowNet}
              value={fmtMoney(r.net, cur)}
              strong={false}
              copyLabel={T.copyRow(T.rowNet)}
              onCopy={() => void copyText(fmtMoney(r.net, cur), T.copiedValue)}
            />
            <Row
              label={T.nisabRow(nisabName)}
              value={r.nisabKnown ? fmtMoney(r.nisab, cur) : T.unknown}
              strong={false}
              copyLabel={T.copyRow(T.nisabRow(nisabName))}
              onCopy={() =>
                void copyText(r.nisabKnown ? fmtMoney(r.nisab, cur) : T.unknown, T.copiedValue)
              }
            />
            <div className="flex justify-between gap-2 py-1 text-sm">
              <span>{T.rowRate}</span>
              <span dir="ltr" className="tabular-nums">
                {r.rate + "%"}
              </span>
            </div>
            <Row
              label={T.rowZakat}
              value={fmtMoney(r.zakat, cur)}
              strong={true}
              copyLabel={T.copyRow(T.rowZakat)}
              onCopy={() => void copyText(fmtMoney(r.zakat, cur), T.copiedValue)}
            />
          </div>
        ) : null}

        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            className={"btn-secondary " + BTN}
            onClick={() => void copyText(summaryText(), T.copiedSummary)}
          >
            {T.copySummary}
          </button>
          <button type="button" className={"btn-secondary " + BTN} onClick={downloadSummary}>
            {T.downloadSummary}
          </button>
          {canShare ? (
            <button
              type="button"
              className={"btn-secondary " + BTN}
              onClick={() => void shareSummary()}
            >
              {T.share}
            </button>
          ) : null}
        </div>
      </section>

      <section className="card flex flex-col gap-3 p-4" aria-labelledby="zk-backup">
        <h2 id="zk-backup" className="text-lg font-semibold">
          {T.backupTitle}
        </h2>
        <p className="text-sm">{T.backupText}</p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button type="button" className={"btn-secondary " + BTN} onClick={downloadBackup}>
            {T.backupBtn}
          </button>
          <label htmlFor="zk-restore" className={"btn-secondary cursor-pointer " + BTN}>
            {T.restoreBtn}
          </label>
          <button type="button" className={"btn-secondary " + BTN} onClick={copyShareLink}>
            {T.linkBtn}
          </button>
        </div>
        <input
          key={restoreKey}
          id="zk-restore"
          type="file"
          accept=".json,application/json,text/plain"
          className="sr-only"
          onChange={(e) => {
            void onRestoreFile(e);
          }}
        />
        <p className="text-xs opacity-70">{T.restoreHint}</p>
        <p className="text-xs opacity-70">{T.linkWarn}</p>
        {errorMsg !== "" ? (
          <div className="rounded-xl border p-3 text-sm" style={RED} role="alert">
            <p>{errorMsg}</p>
            {errorReload ? (
              <button
                type="button"
                className={"btn-secondary mt-2 " + BTN}
                onClick={() => window.location.reload()}
              >
                {T.refreshPage}
              </button>
            ) : null}
          </div>
        ) : null}
      </section>

      <section className="card flex flex-col gap-2 p-4" aria-labelledby="zk-limits">
        <h2 id="zk-limits" className="text-lg font-semibold">
          {T.limitsTitle}
        </h2>
        <ul className="flex list-disc flex-col gap-1 ps-5 text-sm">
          {T.limits.map((t, n) => (
            <li key={n} className="text-start">
              {t}
            </li>
          ))}
        </ul>
      </section>

      <div
        className="sticky bottom-0 z-10 flex flex-col gap-1 rounded-xl border p-2"
        style={{
          background: "rgba(128,128,128,0.2)",
          backdropFilter: "blur(10px)",
          borderColor: "rgba(128,128,128,0.35)",
        }}
      >
        <p className="text-sm font-semibold">{headline}</p>
        <p className="min-h-5 text-xs" role="status" aria-live="polite">
          {notice !== "" ? notice : savedText}
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button type="button" className={"btn-primary " + BTN} onClick={loadExample}>
            {T.loadExample}
          </button>
          <button
            type="button"
            className={"btn-secondary " + BTN}
            onClick={() => void copyText(summaryText(), T.copiedSummary)}
          >
            {T.copySummary}
          </button>
          <button
            type="button"
            className={"btn-secondary " + BTN}
            onClick={undo}
            disabled={undoStack.length === 0}
          >
            {T.undo}
          </button>
          <button
            type="button"
            className={"btn-secondary " + BTN}
            onClick={resetAll}
            style={armed ? RED : undefined}
          >
            {armed ? T.resetArmed : T.reset}
          </button>
        </div>
      </div>
    </div>
  );
}
