"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import {
  DEFAULT_SETTINGS,
  FORMAT_KEYS,
  MAX_TEXT_CHARS,
  SIZE_KEYS,
  TAB_KEYS,
  TYPE_KEYS,
  buildZip,
  dosStamp,
  emptyBatch,
  emptyGeo,
  encode,
  exampleMany,
  exampleOne,
  failEnc,
  geometry,
  lookFor,
  mergeSettings,
  processLines,
  safeName,
  toCsv,
  toSvg,
} from "../../lib/barcode-generator-engine";
import type { Batch, Encoded, Geo, Settings, ZipFile } from "../../lib/barcode-generator-engine";
import { T } from "../../lib/barcode-generator-text";

const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 shrink-0 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const RED = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };
const KEY = "tgp-barcode-generator-settings";
const ROWS_SHOWN = 40;
const MAX_INPUT = 70000;

interface Snap {
  settings: Settings;
  one: string;
  many: string;
}

function pad2(n: number): string {
  return n < 10 ? "0" + n : String(n);
}

function pad3(n: number): string {
  return n < 10 ? "00" + n : n < 100 ? "0" + n : String(n);
}

function nowHm(): string {
  const d = new Date();
  return pad2(d.getHours()) + ":" + pad2(d.getMinutes());
}

function svgUrl(svg: string): string {
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

async function pngBytes(geo: Geo, text: string): Promise<Uint8Array> {
  const canvas = document.createElement("canvas");
  canvas.width = geo.w;
  canvas.height = geo.h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("NO_CANVAS");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, geo.w, geo.h);
  ctx.fillStyle = "#000000";
  for (let i = 0; i < geo.bars.length; i++) {
    const b = geo.bars[i] ?? [0, 0];
    ctx.fillRect(b[0] ?? 0, geo.barY, b[1] ?? 0, geo.barH);
  }
  if (geo.showText) {
    ctx.font = geo.font + "px Arial, Helvetica, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(text, geo.w / 2, geo.textY);
  }
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (b === null) {
        reject(new Error("NO_BLOB"));
      } else {
        resolve(b);
      }
    }, "image/png");
  });
  const buf = await blob.arrayBuffer();
  const bytes: Uint8Array = new Uint8Array(buf);
  return bytes;
}

export default function BarcodeGeneratorTool() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS as Settings);
  const [loaded, setLoaded] = useState(false);
  const [one, setOne] = useState("");
  const [many, setMany] = useState("");
  const [onlyBad, setOnlyBad] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [notice, setNotice] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [savedAt, setSavedAt] = useState("");
  const [saveFail, setSaveFail] = useState(false);
  const [armed, setArmed] = useState(false);
  const [hist, setHist] = useState([] as Snap[]);
  const resultRef = useRef(null as unknown as HTMLDivElement);
  const timer = useRef(0);
  const cancelRef = useRef(false);

  const flash = (msg: string): void => {
    setNotice(msg);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNotice(""), 4000);
  };

  useEffect(() => {
    return () => {
      cancelRef.current = true;
      window.clearTimeout(timer.current);
    };
  }, []);

  useEffect(() => {
    try {
      const s = window.localStorage.getItem(KEY);
      if (s) setSettings(mergeSettings(JSON.parse(s)));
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
        window.localStorage.setItem(KEY, JSON.stringify(settings));
        setSavedAt(nowHm());
        setSaveFail(false);
      } catch {
        setSaveFail(true);
      }
    }, 300);
    return () => window.clearTimeout(id);
  }, [settings, loaded]);

  useEffect(() => {
    if (!armed) return undefined;
    const id = window.setTimeout(() => setArmed(false), 5000);
    return () => window.clearTimeout(id);
  }, [armed]);

  const isOne = settings.tab !== "many";
  const look = lookFor(settings.size);
  const typeName = T.types[settings.type] ?? settings.type;

  const encOne = useMemo((): Encoded => {
    try {
      return encode(one, settings.type);
    } catch {
      return failEnc("internal", "");
    }
  }, [one, settings.type]);

  const geoOne = useMemo((): Geo => {
    if (!encOne.ok) return emptyGeo();
    return geometry(encOne.widths, lookFor(settings.size), settings.showText);
  }, [encOne, settings.size, settings.showText]);

  const svgOne = useMemo((): string => {
    if (!encOne.ok) return "";
    return toSvg(geoOne, encOne.display);
  }, [encOne, geoOne]);

  const deferredMany = useDeferredValue(many);
  const batch = useMemo((): Batch => {
    try {
      return processLines(deferredMany, settings.type);
    } catch {
      return emptyBatch(true);
    }
  }, [deferredMany, settings.type]);

  const pushHist = (): void => {
    setHist((h) => h.concat([{ settings: settings, one: one, many: many }]).slice(-20));
  };

  const change = (patch: Partial<Settings>, track: boolean): void => {
    if (track) pushHist();
    setSettings((s) => ({ ...s, ...patch }));
  };

  const focusResult = (): void => {
    window.setTimeout(() => {
      const el = resultRef.current;
      if (!el) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      el.focus({ preventScroll: true });
    }, 50);
  };

  const copyText = async (text: string, okMsg: string): Promise<void> => {
    if (text.length === 0) {
      flash(T.nothingToCopy);
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      flash(okMsg);
      return;
    } catch {
      /* try the older way below */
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
      flash(ok ? okMsg : T.copyFailed);
    } catch {
      flash(T.copyFailed);
    }
  };

  const saveBlob = (name: string, blob: Blob): boolean => {
    try {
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
      setErrorMsg(T.downloadFailed);
      return false;
    }
  };

  const downloadPng = async (): Promise<void> => {
    setErrorMsg("");
    if (!encOne.ok) return;
    try {
      const bytes = await pngBytes(geoOne, encOne.display);
      const ok = saveBlob("barcode-" + safeName(encOne.used) + ".png", new Blob([bytes as BlobPart], { type: "image/png" }));
      if (ok) flash(T.pngDone);
    } catch {
      setErrorMsg(T.pngFailed);
    }
  };

  const downloadSvg = (): void => {
    setErrorMsg("");
    if (!encOne.ok) return;
    const ok = saveBlob("barcode-" + safeName(encOne.used) + ".svg", new Blob([svgOne], { type: "image/svg+xml" }));
    if (ok) flash(T.svgDone);
  };

  const downloadCsv = (): void => {
    setErrorMsg("");
    const rows: string[][] = [T.csvHead];
    for (let i = 0; i < batch.items.length; i++) {
      const it = batch.items[i];
      if (it === undefined) continue;
      rows.push([
        String(it.line),
        it.input,
        it.enc.ok ? it.enc.used : "",
        it.enc.ok ? T.csvOk + noteSuffix(it.enc) : reasonText(it.enc),
      ]);
    }
    const ok = saveBlob("barcode-list.csv", new Blob(["\uFEFF" + toCsv(rows)], { type: "text/csv" }));
    if (ok) flash(T.csvDone);
  };

  const makeZip = async (): Promise<void> => {
    setErrorMsg("");
    const good = batch.items.filter((it) => it.enc.ok);
    if (good.length === 0) {
      flash(T.zipNone);
      return;
    }
    setBusy(true);
    cancelRef.current = false;
    try {
      const files: ZipFile[] = [];
      const lk = lookFor(settings.size);
      for (let i = 0; i < good.length; i++) {
        if (cancelRef.current) {
          flash(T.cancelled);
          return;
        }
        const it = good[i];
        if (it === undefined) continue;
        const geo = geometry(it.enc.widths, lk, settings.showText);
        const data: Uint8Array =
          settings.format === "svg"
            ? new TextEncoder().encode(toSvg(geo, it.enc.display))
            : await pngBytes(geo, it.enc.display);
        files.push({
          name: pad3(i + 1) + "-" + safeName(it.enc.used) + "." + (settings.format === "svg" ? "svg" : "png"),
          data: data,
        });
        if (i % 5 === 4) {
          setProgress(T.progress(i + 1, good.length));
          await new Promise<void>((resolve) => window.setTimeout(resolve, 0));
        }
      }
      const st = dosStamp(new Date());
      const zip = buildZip(files, st[0] ?? 0, st[1] ?? 0);
      const ok = saveBlob(
        "barcodes-" + (settings.format === "svg" ? "svg" : "png") + ".zip",
        new Blob([zip as BlobPart], { type: "application/zip" }),
      );
      if (ok) {
        flash(T.zipDone(files.length));
        focusResult();
      }
    } catch {
      setErrorMsg(T.zipFailed);
    } finally {
      setBusy(false);
      setProgress("");
    }
  };

  const loadExample = (): void => {
    pushHist();
    setErrorMsg("");
    if (isOne) {
      setOne(exampleOne(settings.type));
    } else {
      setMany(exampleMany(settings.type));
      setOnlyBad(false);
    }
    flash(T.exampleLoaded);
    focusResult();
  };

  const undo = (): void => {
    const last = hist[hist.length - 1];
    if (last === undefined) {
      flash(T.undoNone);
      return;
    }
    setHist(hist.slice(0, -1));
    setSettings(last.settings);
    setOne(last.one);
    setMany(last.many);
    flash(T.undone);
  };

  const reset = (): void => {
    if (!armed) {
      setArmed(true);
      flash(T.tapAgain);
      return;
    }
    pushHist();
    setArmed(false);
    setSettings({ ...DEFAULT_SETTINGS, tab: settings.tab });
    setOne("");
    setMany("");
    setOnlyBad(false);
    setErrorMsg("");
    flash(T.resetDone);
  };

  const pasteIn = async (): Promise<void> => {
    try {
      const t = await navigator.clipboard.readText();
      pushHist();
      if (isOne) {
        setOne(t.split(/\r?\n/)[0] ?? "");
      } else {
        setMany(t.slice(0, MAX_INPUT));
      }
      flash(T.pasted);
    } catch {
      flash(T.pasteFailed);
    }
  };

  const clearText = (): void => {
    pushHist();
    if (isOne) {
      setOne("");
    } else {
      setMany("");
      setOnlyBad(false);
    }
    flash(T.cleared);
  };

  const reasonText = (e: Encoded): string => {
    if (e.reason === "check") return T.checkWrong(e.expected);
    return T.reasons[e.reason] ?? "";
  };

  const noteText = (e: Encoded): string => {
    if (e.note === "checkAdded") return T.noteCheckAdded(e.expected);
    if (e.note === "upper") return T.noteUpper;
    return "";
  };

  const noteSuffix = (e: Encoded): string => {
    const n = noteText(e);
    return n.length > 0 ? " (" + n + ")" : "";
  };

  const chip = (key: string, label: string, on: boolean, onClick: () => void) => (
    <button
      key={key}
      type="button"
      aria-pressed={on}
      className={"chip " + BTN}
      style={on ? ACTIVE : BORDER}
      onClick={onClick}
    >
      {label}
    </button>
  );

  const shownItems = batch.items.filter((it) => (onlyBad ? !it.enc.ok : true)).slice(0, ROWS_SHOWN);
  const filteredCount = batch.items.filter((it) => (onlyBad ? !it.enc.ok : true)).length;

  const head = isOne
    ? encOne.ok
      ? T.headOne(typeName, encOne.used)
      : T.headNoneOne
    : batch.items.length > 0
      ? T.headMany(batch.ok, batch.bad)
      : T.headNoneMany;

  return (
    <div className="flex flex-col gap-4">
      <div role="tablist" aria-label={T.tabsAria} className="flex gap-2 overflow-x-auto pb-1">
        {TAB_KEYS.map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={settings.tab === k}
            className={"chip " + BTN}
            style={settings.tab === k ? ACTIVE : BORDER}
            onClick={() => change({ tab: k }, false)}
          >
            {T.tabs[k] ?? k}
          </button>
        ))}
      </div>

      <section className="card flex flex-col gap-3" style={BORDER}>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold">{T.inputTitle}</h2>
          <button type="button" className={"btn-ghost " + BTN} onClick={loadExample}>
            {T.loadExample}
          </button>
        </div>

        <div className="flex flex-col gap-1">
          <span id="bc-type-label" className="text-sm font-medium">
            {T.typeLabel}
          </span>
          <div role="group" aria-labelledby="bc-type-label" className="flex gap-2 overflow-x-auto pb-1">
            {TYPE_KEYS.map((k) =>
              chip(k, T.types[k] ?? k, settings.type === k, () => change({ type: k }, true)),
            )}
          </div>
          <p className="text-sm opacity-80">{T.typeHints[settings.type] ?? ""}</p>
        </div>

        {isOne ? (
          <div className="flex flex-col gap-1">
            <label htmlFor="bc-value" className="text-sm font-medium">
              {T.valueLabel}
            </label>
            <input
              id="bc-value"
              className="input"
              dir="ltr"
              maxLength={80}
              value={one}
              placeholder={T.valuePlaceholder}
              aria-invalid={one.trim().length > 0 && !encOne.ok}
              onChange={(e) => setOne(e.target.value)}
            />
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            <label htmlFor="bc-many" className="text-sm font-medium">
              {T.manyLabel}
            </label>
            <textarea
              id="bc-many"
              className="input font-mono text-sm"
              dir="ltr"
              rows={6}
              value={many}
              placeholder={T.manyPlaceholder}
              onChange={(e) => setMany(e.target.value.slice(0, MAX_INPUT))}
            />
          </div>
        )}

        <div className="flex gap-2 overflow-x-auto pb-1">
          <button type="button" className={"btn-secondary " + BTN} onClick={pasteIn}>
            {T.paste}
          </button>
          <button
            type="button"
            className={"btn-secondary " + BTN}
            disabled={isOne ? one.length === 0 : many.length === 0}
            onClick={clearText}
          >
            {T.clear}
          </button>
        </div>

        <div className="flex flex-col gap-1">
          <span id="bc-look-label" className="text-sm font-medium">
            {T.lookTitle + ": " + T.sizeLabel}
          </span>
          <div role="group" aria-labelledby="bc-look-label" className="flex gap-2 overflow-x-auto pb-1">
            {SIZE_KEYS.map((k) =>
              chip(k, T.sizes[k] ?? k, settings.size === k, () => change({ size: k }, true)),
            )}
            {chip("text", T.showText, settings.showText, () => change({ showText: !settings.showText }, true))}
          </div>
        </div>

        {!isOne ? (
          <div className="flex flex-col gap-1">
            <span id="bc-format-label" className="text-sm font-medium">
              {T.formatLabel}
            </span>
            <div role="group" aria-labelledby="bc-format-label" className="flex gap-2 overflow-x-auto pb-1">
              {FORMAT_KEYS.map((k) =>
                chip(k, T.formats[k] ?? k, settings.format === k, () => change({ format: k }, true)),
              )}
            </div>
          </div>
        ) : null}
      </section>

      <div ref={resultRef} tabIndex={-1} className="card flex flex-col gap-3" style={BORDER}>
        {errorMsg !== "" ? (
          <p role="alert" className="rounded-lg border p-2 text-sm" style={RED}>
            {errorMsg}
          </p>
        ) : null}

        {isOne ? (
          <>
            <h2 className="text-base font-semibold">{T.resultTitle}</h2>
            {one.trim().length === 0 ? <p className="text-sm opacity-80">{T.hintEmpty}</p> : null}
            {one.trim().length > 0 && !encOne.ok ? (
              <p
                role={encOne.reason === "internal" ? "alert" : undefined}
                className="rounded-lg border p-2 text-sm"
                style={encOne.reason === "internal" ? RED : AMBER}
              >
                {reasonText(encOne)}
              </p>
            ) : null}
            {encOne.ok ? (
              <>
                <div
                  className="overflow-x-auto rounded-lg border p-2"
                  style={{ borderColor: "rgba(128,128,128,0.35)", background: "#ffffff" }}
                >
                  <img
                    src={svgUrl(svgOne)}
                    alt={T.previewAlt(encOne.display)}
                    width={geoOne.w}
                    height={geoOne.h}
                    style={{ maxWidth: "100%", height: "auto", margin: "0 auto" }}
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs opacity-70">{T.encodedLabel}</p>
                    <code dir="ltr" className="break-all text-sm">
                      {encOne.used}
                    </code>
                  </div>
                  <button
                    type="button"
                    className={"btn-secondary " + BTN}
                    onClick={() => copyText(encOne.used, T.copyOk)}
                  >
                    {T.copyOne}
                  </button>
                </div>
                {noteText(encOne) !== "" ? <p className="text-sm font-medium">{noteText(encOne)}</p> : null}
                <p className="text-sm opacity-80">{T.sizeLine(geoOne.w, geoOne.h)}</p>
                {settings.type === "ean13" || settings.type === "upca" || settings.type === "ean8" ? (
                  <p className="text-sm opacity-80">{T.gs1Note}</p>
                ) : null}
              </>
            ) : null}
          </>
        ) : (
          <>
            <h2 className="text-base font-semibold">{T.manyTitle}</h2>
            {batch.failed ? (
              <p role="alert" className="rounded-lg border p-2 text-sm" style={RED}>
                {T.failedCheck}
              </p>
            ) : null}
            {batch.items.length > 0 ? (
              <p className="text-sm font-medium">{T.manySummary(batch.items.length, batch.ok, batch.bad)}</p>
            ) : (
              <p className="text-sm opacity-80">{T.noRows}</p>
            )}
            {batch.cut ? (
              <p className="rounded-lg border p-2 text-sm" style={AMBER}>
                {T.cutNote}
              </p>
            ) : null}
            {batch.skipped > 0 ? (
              <p className="rounded-lg border p-2 text-sm" style={AMBER}>
                {T.skippedNote(batch.skipped)}
              </p>
            ) : null}
            {batch.bad > 0 ? (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {chip("bad", onlyBad ? T.allRows : T.onlyProblems, onlyBad, () => setOnlyBad(!onlyBad))}
              </div>
            ) : null}
            <ul className="flex flex-col gap-2">
              {shownItems.map((it, i) => (
                <li
                  key={i}
                  className="flex flex-col gap-1 rounded-lg border p-2"
                  style={it.enc.ok ? BORDER : AMBER}
                >
                  <p className="text-xs opacity-70">{T.lineLabel(it.line)}</p>
                  {it.enc.ok ? (
                    <>
                      <div
                        className="overflow-x-auto rounded-lg border p-1"
                        style={{ borderColor: "rgba(128,128,128,0.35)", background: "#ffffff" }}
                      >
                        <img
                          src={svgUrl(toSvg(geometry(it.enc.widths, look, settings.showText), it.enc.display))}
                          alt={T.previewAlt(it.enc.display)}
                          style={{ maxWidth: "100%", height: "auto", margin: "0 auto" }}
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <code dir="ltr" className="min-w-0 break-all text-sm">
                          {it.enc.used}
                        </code>
                        <button
                          type="button"
                          className={"btn-secondary " + BTN}
                          onClick={() => copyText(it.enc.used, T.copyOk)}
                        >
                          {T.copyOne}
                        </button>
                      </div>
                      {noteText(it.enc) !== "" ? <p className="text-sm">{noteText(it.enc)}</p> : null}
                    </>
                  ) : (
                    <>
                      <code dir="ltr" className="break-all text-sm opacity-80">
                        {it.input}
                      </code>
                      <p className="text-sm">{reasonText(it.enc)}</p>
                    </>
                  )}
                </li>
              ))}
            </ul>
            {filteredCount > ROWS_SHOWN ? (
              <p className="text-sm opacity-80">{T.rowsShown(ROWS_SHOWN, filteredCount)}</p>
            ) : null}
            {progress !== "" ? (
              <p className="text-sm font-medium" role="status">
                {progress}
              </p>
            ) : null}
          </>
        )}
      </div>

      <section className="card flex flex-col gap-2" style={BORDER}>
        <h2 className="text-base font-semibold">{T.limitsTitle}</h2>
        <ul className="ps-5 text-start text-sm list-disc">
          {T.limits.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ul>
        <p className="text-sm opacity-80">{T.privacy}</p>
        {savedAt !== "" && !saveFail ? <p className="text-sm opacity-80">{T.saved(savedAt)}</p> : null}
        {saveFail ? (
          <p className="rounded-lg border p-2 text-sm" style={AMBER}>
            {T.saveFailed}
          </p>
        ) : null}
      </section>

      <div
        className="sticky bottom-0 z-10 flex flex-col gap-1 rounded-xl border p-2"
        style={{
          background: "rgba(128,128,128,0.2)",
          backdropFilter: "blur(10px)",
          borderColor: "rgba(128,128,128,0.35)",
        }}
      >
        <p className="text-sm font-medium">{head}</p>
        <p className="min-h-5 text-sm" role="status" aria-live="polite">
          {notice}
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {isOne ? (
            <>
              <button
                type="button"
                className={"btn-primary " + BTN}
                disabled={!encOne.ok}
                onClick={() => downloadPng()}
              >
                {T.downloadPng}
              </button>
              <button type="button" className={"btn-secondary " + BTN} disabled={!encOne.ok} onClick={downloadSvg}>
                {T.downloadSvg}
              </button>
              <button
                type="button"
                className={"btn-secondary " + BTN}
                disabled={!encOne.ok}
                onClick={() => copyText(svgOne, T.copiedSvg)}
              >
                {T.copySvg}
              </button>
            </>
          ) : (
            <>
              {busy ? (
                <button
                  type="button"
                  className={"btn-primary " + BTN}
                  onClick={() => {
                    cancelRef.current = true;
                  }}
                >
                  {T.cancel}
                </button>
              ) : (
                <button
                  type="button"
                  className={"btn-primary " + BTN}
                  disabled={batch.ok === 0}
                  onClick={() => makeZip()}
                >
                  {T.makeZip}
                </button>
              )}
              <button
                type="button"
                className={"btn-secondary " + BTN}
                disabled={batch.items.length === 0 ? true : busy}
                onClick={downloadCsv}
              >
                {T.downloadList}
              </button>
            </>
          )}
          <button type="button" className={"btn-ghost " + BTN} onClick={loadExample}>
            {T.loadExample}
          </button>
          <button type="button" className={"btn-ghost " + BTN} onClick={undo}>
            {T.undo}
          </button>
          <button
            type="button"
            className={"btn-ghost " + BTN}
            style={armed ? AMBER : undefined}
            onClick={reset}
          >
            {armed ? T.resetArmed : T.reset}
          </button>
        </div>
      </div>
    </div>
  );
}
