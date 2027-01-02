"use client";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import {
  EXAMPLE_HEADERS,
  MAX_CHARS,
  MAX_FILE_BYTES,
  ORDER_KEYS,
  TAB_KEYS,
  ZONE_KEYS,
  analyze,
  countLevels,
  fmtSeconds,
  fmtTime,
} from "../../lib/email-header-analyzer-engine";
import type { Address, Analysis, Hop } from "../../lib/email-header-analyzer-engine";
import { T } from "../../lib/email-header-analyzer-text";
const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 shrink-0 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const RED = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };
const NEUTRAL = { ...BORDER, background: "transparent" };
const SETTINGS_KEY = "tgp-email-header-settings";
const MAX_SHOWN_HEADERS = 300;
interface FieldRow {
  key: string;
  label: string;
  value: string;
}
interface HopItem {
  h: Hop;
  n: number;
}
function addrText(x: Address): string {
  if (x.addr !== "" && x.name !== "") return x.name + " <" + x.addr + ">";
  if (x.addr !== "") return x.addr;
  return x.name;
}
function fieldRows(a: Analysis): FieldRow[] {
  const raw = [
    { key: "from", value: addrText(a.from) },
    { key: "to", value: a.to },
    { key: "replyTo", value: addrText(a.replyTo) },
    { key: "returnPath", value: addrText(a.returnPath) },
    { key: "subject", value: a.subject },
    { key: "date", value: a.date },
    { key: "messageId", value: a.messageId },
  ];
  const out: FieldRow[] = [];
  for (const r of raw) {
    if (r.value !== "") out.push({ key: r.key, label: T.fieldNames[r.key] ?? r.key, value: r.value });
  }
  return out;
}
function hopLines(h: Hop, n: number, zone: string): string[] {
  const lines: string[] = [];
  lines.push(T.hopTitle(n, h.fromHost, h.byHost));
  if (h.proto !== "") lines.push(T.protoLine(h.proto));
  if (h.ip !== "") lines.push(T.ipLine(h.ip, h.privateIp));
  lines.push(h.hasTs ? T.timeLine(fmtTime(h.ts, zone)) : T.noTime);
  if (h.hasDelay) {
    const neg = h.delay < 0;
    lines.push(T.delayLine((neg ? "-" : "+") + fmtSeconds(Math.abs(h.delay)), neg));
  }
  return lines;
}
function buildReport(a: Analysis, zone: string): string {
  const out: string[] = [];
  out.push(T.reportTitle);
  out.push(T.reportAuth(T.authWord(a.spf), T.authWord(a.dkim), T.authWord(a.dmarc)));
  out.push("");
  out.push(T.reportChecks);
  for (const f of a.findings) out.push((T.levelNames[f.level] ?? f.level) + ": " + T.findingText(f.code, f.arg));
  out.push("");
  out.push(T.reportMessage);
  for (const r of fieldRows(a)) out.push(r.label + ": " + r.value);
  out.push("");
  out.push(T.reportRoute(zone === "utc"));
  if (a.hops.length === 0) out.push(T.noHops);
  a.hops.forEach((h, i) => {
    for (const line of hopLines(h, i + 1, zone)) out.push(line);
  });
  return out.join("\n");
}
function levelStyle(level: string) {
  if (level === "ok") return ACTIVE;
  if (level === "warn") return AMBER;
  if (level === "bad") return RED;
  return NEUTRAL;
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
async function readFileText(file: File): Promise<string> {
  const part = file.slice(0, MAX_FILE_BYTES);
  const waits = [0, 300, 900];
  let lastErr: unknown = null;
  for (const wait of waits) {
    if (wait > 0) await new Promise<void>((res) => window.setTimeout(res, wait));
    try {
      return await part.text();
    } catch (e) {
      lastErr = e;
    }
    try {
      const viaReader = await new Promise<string>((resolve, reject) => {
        const fr = new FileReader();
        fr.onload = () => resolve(String(fr.result ?? ""));
        fr.onerror = () => reject(fr.error);
        fr.readAsText(part);
      });
      return viaReader;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr ?? new Error("read");
}
function nowHm(): string {
  const d = new Date();
  return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
}
export default function EmailHeaderAnalyzerTool() {
  const [text, setText] = useState("");
  const [tab, setTab] = useState("checks");
  const [order, setOrder] = useState("old");
  const [zone, setZone] = useState("utc");
  const [loaded, setLoaded] = useState(false);
  const [savedAt, setSavedAt] = useState("");
  const [notice, setNotice] = useState("");
  const [armed, setArmed] = useState(false);
  const [fileKey, setFileKey] = useState(0);
  const [readFail, setReadFail] = useState(false);
  const [undoText, setUndoText] = useState("");
  const [hasUndo, setHasUndo] = useState(false);
  const [focusTick, setFocusTick] = useState(0);
  const resultRef = useRef(null as unknown as HTMLElement);
  const armTimer = useRef(0);
  const noticeTimer = useRef(0);
  const deferred = useDeferredValue(text);
  function say(msg: string) {
    setNotice(msg);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 4000);
  }
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const o = JSON.parse(raw) as Record<string, unknown>;
        const t = o["tab"];
        const od = o["order"];
        const z = o["zone"];
        if (typeof t === "string" && TAB_KEYS.includes(t)) setTab(t);
        if (typeof od === "string" && ORDER_KEYS.includes(od)) setOrder(od);
        if (typeof z === "string" && ZONE_KEYS.includes(z)) setZone(z);
      }
    } catch (e) {
      /* ignore broken saved data */
    }
    setLoaded(true);
    return undefined;
  }, []);
  useEffect(() => {
    if (!loaded) return undefined;
    const id = window.setTimeout(() => {
      try {
        window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ tab, order, zone }));
        setSavedAt(nowHm());
      } catch (e) {
        setSavedAt("");
      }
    }, 300);
    return () => window.clearTimeout(id);
  }, [tab, order, zone, loaded]);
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
  const analysis = useMemo(() => {
    try {
      return analyze(deferred);
    } catch (e) {
      return null;
    }
  }, [deferred]);
  const ready = analysis !== null && analysis.code === "" ? analysis : null;
  function replaceText(next: string) {
    if (next === text) return;
    setUndoText(text);
    setHasUndo(true);
    setText(next);
  }
  function onText(v: string) {
    if (v.length > MAX_CHARS) {
      setText(v.slice(0, MAX_CHARS));
      say(T.cutNote);
    } else {
      setText(v);
    }
  }
  function loadExample() {
    replaceText(EXAMPLE_HEADERS);
    setTab("checks");
    setFocusTick((t) => t + 1);
    say(T.exampleLoaded);
  }
  async function doPaste() {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip === "") {
        say(T.pasteFailed);
        return;
      }
      replaceText(clip.slice(0, MAX_CHARS));
      if (clip.length > MAX_CHARS) say(T.cutNote);
      else say(T.pasted);
      setFocusTick((t) => t + 1);
    } catch (e) {
      say(T.pasteFailed);
    }
  }
  async function loadFile(file: File) {
    const pending = readFileText(file);
    setFileKey((k) => k + 1);
    setReadFail(false);
    try {
      const t = await pending;
      replaceText(t.slice(0, MAX_CHARS));
      say(T.fileLoaded);
      setFocusTick((n) => n + 1);
    } catch (err) {
      setReadFail(true);
    }
  }
  function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.item(0);
    if (file) void loadFile(file);
  }
  function doReset() {
    if (text === "") {
      setReadFail(false);
      return;
    }
    if (!armed) {
      setArmed(true);
      say(T.tapAgain);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => setArmed(false), 5000);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    replaceText("");
    setReadFail(false);
    say(T.resetDone);
  }
  function doUndo() {
    if (!hasUndo) return;
    setText(undoText);
    setHasUndo(false);
    say(T.undone);
  }
  async function copyOne(value: string) {
    const ok = await copyText(value);
    say(ok ? T.copied : T.copyFailed);
  }
  async function copyReport() {
    if (!ready) {
      say(T.nothingToCopy);
      return;
    }
    const ok = await copyText(buildReport(ready, zone));
    say(ok ? T.copied : T.copyFailed);
  }
  function downloadReport() {
    if (!ready) {
      say(T.nothingToCopy);
      return;
    }
    try {
      const blob = new Blob(["\ufeff" + buildReport(ready, zone)], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "email-header-report.txt";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      say(T.downloaded);
    } catch (err) {
      say(T.downloadFailed);
    }
  }
  const levels = ready ? countLevels(ready.findings) : { ok: 0, note: 0, warn: 0, bad: 0 };
  const noAuth = ready ? ready.spf === "" && ready.dkim === "" && ready.dmarc === "" : false;
  let verdictText = T.verdictOk;
  let verdictStyle = ACTIVE;
  if ((levels["bad"] ?? 0) > 0) {
    verdictText = T.verdictBad;
    verdictStyle = RED;
  } else if ((levels["warn"] ?? 0) > 0) {
    verdictText = T.verdictWarn;
    verdictStyle = AMBER;
  } else if (noAuth) {
    verdictText = T.verdictNoAuth;
    verdictStyle = NEUTRAL;
  }
  const hopList: HopItem[] = ready ? ready.hops.map((h, i) => ({ h, n: i + 1 })) : [];
  const shownHops: HopItem[] = order === "new" ? hopList.slice().reverse() : hopList;
  const fields: FieldRow[] = ready ? fieldRows(ready) : [];
  const headline = ready
    ? T.barHeadline(T.authWord(ready.spf), T.authWord(ready.dkim), T.authWord(ready.dmarc), ready.hops.length)
    : T.emptyHeadline;
  const barLine = notice === "" ? (savedAt === "" ? "" : T.savedAt(savedAt)) : notice;
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm opacity-80">{T.intro}</p>
      <div className="card flex flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold">{T.inputCard}</h2>
          <button type="button" className={"btn-secondary px-3 " + BTN} onClick={loadExample}>
            {T.loadExample}
          </button>
        </div>
        <label htmlFor="eh-text" className="text-sm font-medium">
          {T.inputLabel}
        </label>
        <textarea
          id="eh-text"
          className="input w-full text-base sm:text-sm"
          rows={8}
          dir="ltr"
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          value={text}
          placeholder={T.inputPlaceholder}
          onChange={(e) => onText(e.target.value)}
          onDragOver={(e) => {
            if (e.dataTransfer.types.includes("Files")) e.preventDefault();
          }}
          onDrop={(e) => {
            const file = e.dataTransfer.files.item(0);
            if (!file) return;
            e.preventDefault();
            void loadFile(file);
          }}
        />
        <p className="text-sm opacity-80">{T.charCount(text.length)}</p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button type="button" className={"btn-secondary px-3 " + BTN} onClick={doPaste}>
            {T.paste}
          </button>
          <label className={"btn-secondary cursor-pointer px-3 " + BTN}>
            {T.openFile}
            <input key={fileKey} type="file" accept=".eml,.txt,message/rfc822,text/plain" className="sr-only" onChange={onFile} />
          </label>
          <button type="button" className={"btn-ghost px-3 " + BTN} onClick={doReset} style={armed ? RED : BORDER}>
            {armed ? T.resetArmed : T.clear}
          </button>
        </div>
        {readFail ? (
          <div className="flex flex-col gap-2 rounded-xl border p-3 text-sm" style={RED} role="alert">
            <p>{T.readFailed}</p>
            <button type="button" className={"btn-secondary px-3 " + BTN} onClick={() => window.location.reload()}>
              {T.refresh}
            </button>
          </div>
        ) : null}
        <p className="text-sm opacity-80">{T.where}</p>
        <p className="text-sm opacity-80">{T.privacyNote}</p>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={T.tabsLabel}>
        {TAB_KEYS.map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={tab === k}
            className={"chip px-4 " + BTN}
            style={tab === k ? ACTIVE : BORDER}
            onClick={() => setTab(k)}
          >
            {T.tabs[k] ?? k}
          </button>
        ))}
      </div>
      <section ref={resultRef} tabIndex={-1} aria-label={T.resultTitle} className="card flex flex-col gap-3 p-4 outline-none">
        <h2 className="text-base font-semibold">{T.resultTitle}</h2>
        {analysis === null ? (
          <div className="rounded-xl border p-3 text-sm" style={RED}>
            {T.crash}
          </div>
        ) : analysis.code === "empty" ? (
          <div className="rounded-xl border p-3 text-sm" style={BORDER}>
            {T.emptyInfo}
          </div>
        ) : analysis.code === "nohead" ? (
          <div className="rounded-xl border p-3 text-sm" style={AMBER}>
            {T.noHeadMsg}
          </div>
        ) : null}
        {ready ? (
          <>
            {ready.bodyIgnored ? <p className="text-sm opacity-80">{T.bodyNote}</p> : null}
            {ready.badLines > 0 ? <p className="text-sm opacity-80">{T.badLinesNote(ready.badLines)}</p> : null}
            {tab === "checks" ? (
              <>
                <div className="rounded-xl border p-3" style={verdictStyle}>
                  <p className="font-semibold">{verdictText}</p>
                  <p className="text-sm">
                    {T.countsLine(levels["bad"] ?? 0, levels["warn"] ?? 0, levels["note"] ?? 0, levels["ok"] ?? 0)}
                  </p>
                </div>
                <ul className="flex flex-col gap-2">
                  {ready.findings.map((f) => (
                    <li key={f.code} className="rounded-xl border p-3 text-start" style={levelStyle(f.level)}>
                      <p className="text-sm font-semibold">{T.levelNames[f.level] ?? f.level}</p>
                      <p className="text-sm">{T.findingText(f.code, f.arg)}</p>
                    </li>
                  ))}
                </ul>
                <h3 className="text-base font-semibold">{T.fieldsHead}</h3>
                <ul className="flex flex-col gap-2">
                  {fields.map((r) => (
                    <li key={r.key} className="flex items-center justify-between gap-2 rounded-xl border p-3" style={BORDER}>
                      <div className="min-w-0 text-start">
                        <p className="text-sm">{r.label}</p>
                        <p className="break-all font-semibold" dir="auto">
                          {r.value}
                        </p>
                      </div>
                      <button type="button" className={"btn-secondary px-3 " + BTN} onClick={() => copyOne(r.value)}>
                        {T.copy}
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
            {tab === "route" ? (
              <>
                <p className="font-semibold">{T.routeHead(ready.hops.length, ready.hasTotal ? fmtSeconds(ready.totalSeconds) : "")}</p>
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  <span className="shrink-0 text-sm">{T.orderLabel}</span>
                  {ORDER_KEYS.map((k) => (
                    <button
                      key={k}
                      type="button"
                      aria-pressed={order === k}
                      className={"chip px-4 " + BTN}
                      style={order === k ? ACTIVE : BORDER}
                      onClick={() => setOrder(k)}
                    >
                      {T.orderNames[k] ?? k}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  <span className="shrink-0 text-sm">{T.zoneLabel}</span>
                  {ZONE_KEYS.map((k) => (
                    <button
                      key={k}
                      type="button"
                      aria-pressed={zone === k}
                      className={"chip px-4 " + BTN}
                      style={zone === k ? ACTIVE : BORDER}
                      onClick={() => setZone(k)}
                    >
                      {T.zoneNames[k] ?? k}
                    </button>
                  ))}
                </div>
                {shownHops.length === 0 ? (
                  <div className="rounded-xl border p-3 text-sm" style={AMBER}>
                    {T.noHops}
                  </div>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {shownHops.map((item) => {
                      const lines = hopLines(item.h, item.n, zone);
                      return (
                        <li key={item.n} className="rounded-xl border p-3 text-start" style={BORDER}>
                          {lines.map((line, i) => (
                            <p key={i} className={i === 0 ? "break-all font-semibold" : "break-all text-sm"} dir="auto">
                              {line}
                            </p>
                          ))}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </>
            ) : null}
            {tab === "headers" ? (
              <>
                <p className="font-semibold">{T.headersHead(ready.headers.length)}</p>
                <ul className="flex flex-col gap-2">
                  {ready.headers.slice(0, MAX_SHOWN_HEADERS).map((h, i) => (
                    <li key={i} className="flex items-center justify-between gap-2 rounded-xl border p-3" style={BORDER}>
                      <div className="min-w-0 text-start">
                        <p className="text-sm font-semibold">{h.label}</p>
                        <p className="break-all text-sm" dir="auto">
                          {h.value}
                        </p>
                      </div>
                      <button type="button" className={"btn-secondary px-3 " + BTN} onClick={() => copyOne(h.label + ": " + h.value)}>
                        {T.copy}
                      </button>
                    </li>
                  ))}
                </ul>
                {ready.headers.length > MAX_SHOWN_HEADERS ? (
                  <p className="text-sm opacity-80">{T.headersMore(MAX_SHOWN_HEADERS, ready.headers.length)}</p>
                ) : null}
              </>
            ) : null}
          </>
        ) : null}
      </section>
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
        <p className="break-words text-sm font-semibold" dir="auto">
          {headline}
        </p>
        <p className="min-h-5 text-sm" role="status" aria-live="polite">
          {barLine}
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button type="button" className={"btn-secondary px-3 " + BTN} onClick={loadExample}>
            {T.loadExample}
          </button>
          <button type="button" className={"btn-primary px-3 " + BTN} onClick={copyReport}>
            {T.copyAll}
          </button>
          <button type="button" className={"btn-secondary px-3 " + BTN} onClick={downloadReport}>
            {T.download}
          </button>
          <button type="button" className={"btn-ghost px-3 " + BTN} onClick={doUndo} disabled={!hasUndo}>
            {T.undo}
          </button>
          <button type="button" className={"btn-secondary px-3 " + BTN} style={armed ? RED : BORDER} onClick={doReset}>
            {armed ? T.resetArmed : T.reset}
          </button>
        </div>
      </div>
    </div>
  );
}
