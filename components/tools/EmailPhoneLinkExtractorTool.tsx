"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { csvCell, toCsv } from "../../lib/profit-margin-engine";
import {
  EMPTY_RESULT,
  MAX_CHARS,
  MAX_SHOW,
  extract,
  joinItems,
  type ExtractOptions,
  type ExtractResult,
} from "../../lib/contact-extractor-engine";
import { T } from "../../lib/contact-extractor-text";

const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 shrink-0 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const RED = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };
const BAR = {
  background: "rgba(128,128,128,0.2)",
  backdropFilter: "blur(10px)",
  borderColor: "rgba(128,128,128,0.35)",
};
const KEY = "tgp-contact-extractor-settings";
const MAX_FILE = 5 * 1024 * 1024;
const SAVE_TEXT_MAX = 100000;
const TABS = ["emails", "links", "phones"];
const SORTS = ["found", "az", "count"];
const SEPS = ["newline", "comma", "semicolon"];
const LINKMODES = ["full", "domain"];
const MINS = ["7", "9", "10"];
const FORMATS = ["written", "digits"];
const ONOFF = ["1", "0"];

interface Settings {
  tab: string;
  text: string;
  dedupe: string;
  sort: string;
  sep: string;
  lower: string;
  linkMode: string;
  bare: string;
  minDigits: string;
  phoneFormat: string;
}

interface Picked {
  name: string;
  text: string;
  state: string;
}

const DEFAULTS: Settings = {
  tab: "emails",
  text: "",
  dedupe: "1",
  sort: "found",
  sep: "newline",
  lower: "1",
  linkMode: "full",
  bare: "1",
  minDigits: "7",
  phoneFormat: "written",
};

function pick(v: unknown, allowed: string[], fallback: string): string {
  return typeof v === "string" && allowed.includes(v) ? v : fallback;
}

function clean(p: Record<string, unknown>): Settings {
  return {
    tab: pick(p.tab, TABS, "emails"),
    text: typeof p.text === "string" ? p.text.slice(0, MAX_CHARS) : "",
    dedupe: pick(p.dedupe, ONOFF, "1"),
    sort: pick(p.sort, SORTS, "found"),
    sep: pick(p.sep, SEPS, "newline"),
    lower: pick(p.lower, ONOFF, "1"),
    linkMode: pick(p.linkMode, LINKMODES, "full"),
    bare: pick(p.bare, ONOFF, "1"),
    minDigits: pick(p.minDigits, MINS, "7"),
    phoneFormat: pick(p.phoneFormat, FORMATS, "written"),
  };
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

function saveFile(name: string, text: string, mime: string, bom: boolean): boolean {
  try {
    const blob = new Blob([(bom ? "\ufeff" : "") + text], { type: mime });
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

function readWithReader(file: File): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(typeof fr.result === "string" ? fr.result : "");
    fr.onerror = () => reject(new Error("read"));
    fr.readAsText(file);
  });
}

async function readPicked(file: File): Promise<Picked> {
  if (file.size > MAX_FILE) return { name: file.name, text: "", state: "big" };
  const gaps = [0, 300, 900];
  for (const gap of gaps) {
    if (gap > 0) {
      await new Promise<void>((resolve) => {
        window.setTimeout(resolve, gap);
      });
    }
    try {
      if (typeof file.text === "function") {
        const t = await file.text();
        return { name: file.name, text: t, state: "ok" };
      }
    } catch {
      /* try the reader next */
    }
    try {
      const t2 = await readWithReader(file);
      return { name: file.name, text: t2, state: "ok" };
    } catch {
      /* wait and try again */
    }
  }
  return { name: file.name, text: "", state: "fail" };
}

function Toggle(props: { label: string; on: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={props.on}
      className={"chip " + BTN}
      style={props.on ? ACTIVE : BORDER}
      onClick={props.onClick}
    >
      {T.toggleLabel(props.label, props.on)}
    </button>
  );
}

function Chips(props: {
  label: string;
  value: string;
  ids: string[];
  names: Record<string, string>;
  onPick: (id: string) => void;
}) {
  return (
    <div>
      <div className="mb-1 text-sm font-medium">{props.label}</div>
      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={props.label}>
        {props.ids.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={props.value === id}
            className={"chip " + BTN}
            style={props.value === id ? ACTIVE : BORDER}
            onClick={() => props.onPick(id)}
          >
            {props.names[id] ?? id}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function EmailPhoneLinkExtractorTool() {
  const [s, setS] = useState(DEFAULTS);
  const [loaded, setLoaded] = useState(false);
  const [notice, setNotice] = useState({ text: "", kind: "info" });
  const [armed, setArmed] = useState(false);
  const [undoCount, setUndoCount] = useState(0);
  const [canShare, setCanShare] = useState(false);
  const [scrollTick, setScrollTick] = useState(0);
  const [fileKey, setFileKey] = useState(0);
  const [readFailed, setReadFailed] = useState(false);
  const undoRef = useRef([] as Settings[]);
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);
  const resultRef = useRef(null as unknown as HTMLDivElement);
  const fileRef = useRef(null as unknown as HTMLInputElement);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) {
        setS(clean(JSON.parse(raw) as Record<string, unknown>));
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
        const keep = { ...s, text: s.text.length <= SAVE_TEXT_MAX ? s.text : "" };
        window.localStorage.setItem(KEY, JSON.stringify(keep));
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

  function flip(key: keyof Settings) {
    setS((prev) => ({ ...prev, [key]: prev[key] === "1" ? "0" : "1" }));
  }

  function pushUndo() {
    undoRef.current.push(s);
    if (undoRef.current.length > 20) undoRef.current.shift();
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
    setField("text", T.exampleText);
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
    setReadFailed(false);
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
      setField("text", t.slice(0, MAX_CHARS));
      setScrollTick((n) => n + 1);
      say(T.pasted, "info");
    } catch {
      say(T.pasteFailed, "warn");
    }
  }

  function clearText() {
    pushUndo();
    setField("text", "");
  }

  async function onFiles(files: FileList | null) {
    const list = Array.from(files ?? ([] as File[]));
    setFileKey((n) => n + 1);
    if (list.length === 0) return;
    const picked = await Promise.all(list.map((f) => readPicked(f)));
    let added = 0;
    let big = 0;
    let failed = 0;
    let chunk = "";
    for (const p of picked) {
      if (p.state === "ok") {
        added += 1;
        chunk = chunk === "" ? p.text : chunk + "\n" + p.text;
      } else if (p.state === "big") {
        big += 1;
      } else {
        failed += 1;
      }
    }
    if (failed > 0) setReadFailed(true);
    if (added > 0) {
      const joined = s.text === "" ? chunk : s.text + "\n" + chunk;
      const cut = joined.length > MAX_CHARS;
      pushUndo();
      setS((prev) => ({ ...prev, text: joined.slice(0, MAX_CHARS) }));
      setScrollTick((n) => n + 1);
      say(T.filesResult(added, big, failed, cut), failed > 0 ? "error" : "info");
    } else {
      say(T.filesResult(0, big, failed, false), failed > 0 ? "error" : "warn");
    }
  }

  async function doCopy(text: string, okMsg: string) {
    const ok = await copyText(text);
    say(ok ? okMsg : T.copyFailed, ok ? "info" : "error");
  }

  const deferred = useDeferredValue(s.text);
  const opts: ExtractOptions = useMemo(
    () => ({
      dedupe: s.dedupe === "1",
      sort: s.sort,
      lower: s.lower === "1",
      linkMode: s.linkMode,
      bare: s.bare === "1",
      minDigits: Number(s.minDigits),
      phoneFormat: s.phoneFormat,
    }),
    [s.dedupe, s.sort, s.lower, s.linkMode, s.bare, s.minDigits, s.phoneFormat],
  );
  const all = useMemo(() => {
    const r: Record<string, ExtractResult> = {};
    r.emails = extract("emails", deferred, opts);
    r.links = extract("links", deferred, opts);
    r.phones = extract("phones", deferred, opts);
    return r;
  }, [deferred, opts]);

  const res = all[s.tab] ?? all.emails ?? EMPTY_RESULT;
  const hasText = deferred.trim() !== "";
  const hasItems = res.items.length > 0;
  const wordSet = T.words[s.tab] ?? { one: "item", many: "items" };
  const word = res.total === 1 ? wordSet.one : wordSet.many;
  const shown = res.items.slice(0, MAX_SHOW);

  function onCopyAll() {
    void doCopy(joinItems(res.items, s.sep), T.copiedAll(res.items.length));
  }

  function onDownloadTxt() {
    const ok = saveFile("extracted-" + s.tab + ".txt", joinItems(res.items, "newline"), "text/plain;charset=utf-8", true);
    say(ok ? T.downloaded : T.downloadFailed, ok ? "info" : "error");
  }

  function onDownloadCsv() {
    const table: string[][] = [[csvCell(T.csvValue, false), csvCell(T.csvCount, false)]];
    for (const i of res.items) table.push([csvCell(i.value, true), String(i.count)]);
    const ok = saveFile("extracted-" + s.tab + ".csv", toCsv(table), "text/csv;charset=utf-8", true);
    say(ok ? T.downloaded : T.downloadFailed, ok ? "info" : "error");
  }

  async function onShare() {
    try {
      await navigator.share({ title: T.shareTitle, text: joinItems(res.items, "newline") });
      say(T.shared, "info");
    } catch {
      /* the user closed the share sheet */
    }
  }

  const noticeColor = notice.kind === "error" ? "#ef4444" : notice.kind === "warn" ? "#d97706" : undefined;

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
            {hasText ? T.tabWithCount(T.tabs[id] ?? id, (all[id] ?? EMPTY_RESULT).items.length) : (T.tabs[id] ?? id)}
          </button>
        ))}
      </div>

      <section className="card space-y-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold">{T.inputTitle}</h2>
          <button type="button" className={"btn-secondary px-3 " + BTN} onClick={loadExample}>
            {T.loadExample}
          </button>
        </div>
        <label htmlFor="ex-text" className="block text-sm font-medium">
          {T.inputLabel}
        </label>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button type="button" className={"btn-ghost px-3 " + BTN} onClick={() => void doPaste()}>
            {T.paste}
          </button>
          <button type="button" className={"btn-ghost px-3 " + BTN} onClick={() => fileRef.current.click()}>
            {T.addFiles}
          </button>
          <button type="button" className={"btn-ghost px-3 " + BTN} onClick={clearText} disabled={s.text === ""}>
            {T.clear}
          </button>
        </div>
        <input
          key={fileKey}
          ref={fileRef}
          type="file"
          multiple
          accept=".txt,.csv,.tsv,.html,.htm,.eml,.json,.md,.log,.xml,text/*"
          className="hidden"
          onChange={(e) => void onFiles(e.target.files)}
        />
        <textarea
          id="ex-text"
          className="input min-h-48 w-full font-mono text-sm"
          dir="auto"
          spellCheck={false}
          maxLength={MAX_CHARS}
          value={s.text}
          placeholder={T.placeholder}
          onChange={(e) => setField("text", e.target.value)}
        />
        <p className="text-xs opacity-70">{T.fileHelp}</p>
        {readFailed ? (
          <div className="space-y-2 rounded-xl border p-3 text-sm" style={RED} role="alert">
            <div className="font-semibold">{T.readFailTitle}</div>
            <p>{T.readFailBody}</p>
            <button type="button" className={"btn-secondary px-3 " + BTN} onClick={() => window.location.reload()}>
              {T.refresh}
            </button>
          </div>
        ) : null}
      </section>

      <section className="card space-y-3 p-4">
        <h2 className="text-base font-semibold">{T.optionsTitle}</h2>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <Toggle label={T.toggles.dedupe} on={s.dedupe === "1"} onClick={() => flip("dedupe")} />
          {s.tab === "emails" ? (
            <Toggle label={T.toggles.lower} on={s.lower === "1"} onClick={() => flip("lower")} />
          ) : null}
          {s.tab === "links" ? (
            <Toggle label={T.toggles.bare} on={s.bare === "1"} onClick={() => flip("bare")} />
          ) : null}
        </div>
        {s.tab === "links" ? (
          <Chips
            label={T.linkModeLabel}
            value={s.linkMode}
            ids={LINKMODES}
            names={T.linkModes}
            onPick={(id) => setField("linkMode", id)}
          />
        ) : null}
        {s.tab === "phones" ? (
          <div className="space-y-3">
            <Chips
              label={T.minLabel}
              value={s.minDigits}
              ids={MINS}
              names={T.minNames}
              onPick={(id) => setField("minDigits", id)}
            />
            <Chips
              label={T.formatLabel}
              value={s.phoneFormat}
              ids={FORMATS}
              names={T.formats}
              onPick={(id) => setField("phoneFormat", id)}
            />
          </div>
        ) : null}
        <Chips label={T.sortLabel} value={s.sort} ids={SORTS} names={T.sorts} onPick={(id) => setField("sort", id)} />
        <Chips label={T.sepLabel} value={s.sep} ids={SEPS} names={T.seps} onPick={(id) => setField("sep", id)} />
        <p className="text-xs opacity-70">{T.optionNote}</p>
      </section>

      <section ref={resultRef} className="card space-y-3 p-4" aria-label={T.resultsTitle}>
        <h2 className="text-base font-semibold">{T.resultsTitle}</h2>

        {!hasText ? (
          <p className="rounded-xl border p-3 text-sm" style={BORDER}>
            {T.emptyInfo}
          </p>
        ) : null}

        {hasText && !hasItems ? (
          <p className="rounded-xl border p-3 text-sm" style={AMBER} role="status">
            {T.none[s.tab] ?? ""}
          </p>
        ) : null}

        {hasItems ? (
          <div className="space-y-2">
            <div className="rounded-xl border p-3 text-sm font-medium" style={ACTIVE}>
              {T.foundLine(res.total, res.unique, word)}
            </div>
            {res.capped ? <p className="text-sm opacity-80">{T.capped}</p> : null}
            {s.tab === "links" && s.linkMode === "domain" ? (
              <p className="text-sm opacity-80">{T.domainNote}</p>
            ) : null}
            <ul className="space-y-2">
              {shown.map((it, idx) => (
                <li
                  key={it.key + String(idx)}
                  className="flex items-center justify-between gap-2 rounded-xl border p-3"
                  style={BORDER}
                >
                  <div className="min-w-0 flex-1 text-start">
                    <div className="break-all text-sm font-medium" dir="ltr">
                      {it.value}
                    </div>
                    {it.count > 1 ? <div className="text-xs opacity-70">{T.times(it.count)}</div> : null}
                  </div>
                  <button
                    type="button"
                    className={"btn-ghost px-3 " + BTN}
                    aria-label={T.copyRowLabel(it.value)}
                    onClick={() => void doCopy(it.value, T.copiedRow(it.value))}
                  >
                    {T.copy}
                  </button>
                </li>
              ))}
            </ul>
            {res.items.length > MAX_SHOW ? (
              <p className="text-sm opacity-80">{T.showing(MAX_SHOW, res.items.length)}</p>
            ) : null}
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
            {hasItems ? T.foundLine(res.total, res.unique, word) : T.barIdle}
          </div>
          <div className="min-h-5 text-xs" role="status" aria-live="polite" style={{ color: noticeColor }}>
            {notice.text}
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            <button type="button" className={"btn-primary px-3 " + BTN} onClick={onCopyAll} disabled={!hasItems}>
              {T.copyAll}
            </button>
            <button type="button" className={"btn-secondary px-3 " + BTN} onClick={onDownloadTxt} disabled={!hasItems}>
              {T.downloadTxt}
            </button>
            <button type="button" className={"btn-secondary px-3 " + BTN} onClick={onDownloadCsv} disabled={!hasItems}>
              {T.downloadCsv}
            </button>
            {canShare ? (
              <button type="button" className={"btn-secondary px-3 " + BTN} onClick={() => void onShare()} disabled={!hasItems}>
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
