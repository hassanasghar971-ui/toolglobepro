"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { T } from "../../lib/internet-speed-text";
import {
  ACTIVITY_KEYS,
  RANGES,
  TAB_KEYS,
  computeData,
  computeNeeds,
  decodeShare,
  defaultSettings,
  encodeShare,
  exampleSettings,
  findBad,
  fmtNum,
  mergeSettings,
  pad2,
  setListItem,
  setScalar,
  typicalSettings,
} from "../../lib/internet-speed-engine";
import type { Settings } from "../../lib/internet-speed-engine";

const KEY = "tgp-internet-speed-settings";
const BACKUP_APP = "toolglobe-internet-speed";
const BACKUP_FILE = "internet-speed-needs-backup.json";
const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 shrink-0 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = {
  borderColor: "rgba(34,197,94,0.8)",
  background: "rgba(34,197,94,0.15)",
};
const AMBER = {
  borderColor: "rgba(245,158,11,0.7)",
  background: "rgba(245,158,11,0.12)",
};
const RED = {
  borderColor: "rgba(239,68,68,0.7)",
  background: "rgba(239,68,68,0.1)",
};

interface Pair {
  label: string;
  value: string;
}

function prefersReduced(): boolean {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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
    /* fall through to the older way */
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
  } catch {
    return false;
  }
}

async function readText(file: File): Promise<string> {
  const waits = [0, 300, 900];
  for (const w of waits) {
    if (w > 0) {
      await new Promise<void>((resolve) => {
        window.setTimeout(resolve, w);
      });
    }
    try {
      if (typeof file.text === "function") {
        const t = await file.text();
        return t;
      }
    } catch {
      /* try the older way */
    }
    try {
      const t2 = await new Promise<string>((resolve, reject) => {
        const fr = new FileReader();
        fr.onload = () => resolve(String(fr.result ?? ""));
        fr.onerror = () => reject(new Error("read"));
        fr.readAsText(file);
      });
      return t2;
    } catch {
      /* retry */
    }
  }
  throw new Error("read");
}

function Row(props: {
  label: string;
  value: string;
  copyLabel: string;
  onCopy: (v: string) => void;
}) {
  return (
    <div
      className="flex items-center justify-between gap-2 rounded-lg border p-2"
      style={BORDER}
    >
      <div className="min-w-0">
        <p className="text-xs opacity-70">{props.label}</p>
        <p className="break-words text-base font-semibold">{props.value}</p>
      </div>
      <button
        type="button"
        className={BTN + " btn-secondary rounded-lg px-3"}
        onClick={() => props.onCopy(props.value)}
        aria-label={props.copyLabel + ": " + props.label}
      >
        {props.copyLabel}
      </button>
    </div>
  );
}

export default function InternetSpeedNeedsCalculatorTool() {
  const [st, setSt] = useState(defaultSettings());
  const [loaded, setLoaded] = useState(false);
  const [savedAt, setSavedAt] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [armed, setArmed] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [fileKey, setFileKey] = useState(0);

  const resultRef = useRef(null as unknown as HTMLDivElement);
  const fileRef = useRef(null as unknown as HTMLInputElement);
  const undoRef = useRef("");
  const armTimer = useRef(0);

  function say(m: string) {
    setNotice(m);
  }

  function clock(): string {
    const d = new Date();
    return pad2(d.getHours()) + ":" + pad2(d.getMinutes());
  }

  useEffect(() => {
    let base = defaultSettings();
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) base = mergeSettings(JSON.parse(raw));
    } catch {
      /* nothing saved yet */
    }
    let fromLink = false;
    let linkProblem = false;
    try {
      const h = window.location.hash;
      if (h.indexOf("#s=") === 0) {
        const d = decodeShare(decodeURIComponent(h.slice(3)));
        if (d.ok) {
          undoRef.current = JSON.stringify(base);
          setCanUndo(true);
          base = d.settings;
          fromLink = true;
        } else {
          linkProblem = true;
        }
      }
    } catch {
      linkProblem = true;
    }
    setSt(base);
    if (fromLink) setNotice(T.openedLink);
    if (linkProblem) setNotice(T.linkBad);
    setCanShare(typeof navigator.share === "function");
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    const id = window.setTimeout(() => {
      try {
        window.localStorage.setItem(KEY, JSON.stringify(st));
        setSavedAt(clock());
      } catch {
        setSavedAt("");
      }
    }, 300);
    return () => window.clearTimeout(id);
  }, [st, loaded]);

  useEffect(() => {
    return () => {
      window.clearTimeout(armTimer.current);
    };
  }, []);

  function focusResult() {
    window.setTimeout(() => {
      const el = resultRef.current;
      if (!el) return;
      try {
        el.focus();
        el.scrollIntoView({
          block: "center",
          behavior: prefersReduced() ? "auto" : "smooth",
        });
      } catch {
        /* nothing */
      }
    }, 80);
  }

  function apply(next: Settings, msg: string) {
    undoRef.current = JSON.stringify(st);
    setCanUndo(true);
    setSt(next);
    if (msg) say(msg);
  }

  function change(field: string, index: number, raw: string) {
    const v = raw.slice(0, 10);
    setSt((prev) =>
      index >= 0 ? setListItem(prev, field, index, v) : setScalar(prev, field, v),
    );
  }

  function loadExample() {
    setError("");
    apply(exampleSettings(st.tab), T.exampleDone);
    focusResult();
  }

  function restoreTypical() {
    apply(typicalSettings(st), T.restored);
  }

  function undo() {
    if (!undoRef.current) {
      say(T.nothingUndo);
      return;
    }
    try {
      const prev = mergeSettings(JSON.parse(undoRef.current));
      undoRef.current = JSON.stringify(st);
      setSt(prev);
      setCanUndo(true);
      say(T.undone);
    } catch {
      undoRef.current = "";
      setCanUndo(false);
    }
  }

  function doReset() {
    if (!armed) {
      setArmed(true);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => setArmed(false), 5000);
      say(T.tapAgain);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    setError("");
    apply(defaultSettings(), T.resetDone);
  }

  async function copyOne(v: string) {
    const ok = await copyText(v);
    say(ok ? T.copied : T.copyFail);
  }

  function makeLink(): string {
    return (
      window.location.origin +
      window.location.pathname +
      "#s=" +
      encodeURIComponent(encodeShare(st))
    );
  }

  async function copyLink() {
    try {
      const ok = await copyText(makeLink());
      say(ok ? T.linkCopied : T.copyFail);
    } catch {
      setError(T.linkFail);
    }
  }

  async function shareLink() {
    try {
      await navigator.share({ title: T.shareTitle, url: makeLink() });
    } catch {
      /* cancelled or not allowed */
    }
  }

  function downloadBackup() {
    try {
      const payload = JSON.stringify(
        {
          app: BACKUP_APP,
          version: 1,
          savedAt: new Date().toISOString(),
          settings: st,
        },
        null,
        2,
      );
      const blob = new Blob([payload], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = BACKUP_FILE;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      say(T.backupDone);
    } catch {
      setError(T.backupFail);
    }
  }

  async function onRestore(e: ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    const file = files ? files.item(0) : null;
    if (!file) return;
    setError("");
    if (file.size > 200000) {
      setFileKey((k) => k + 1);
      setError(T.restoreBig);
      return;
    }
    let text = "";
    try {
      text = await readText(file);
    } catch {
      setFileKey((k) => k + 1);
      setError(T.restoreRead);
      return;
    }
    setFileKey((k) => k + 1);
    try {
      const data = JSON.parse(text) as { app?: string; settings?: unknown };
      if (data.app !== BACKUP_APP) {
        setError(T.restoreBad);
        return;
      }
      if (typeof data.settings !== "object" || data.settings === null) {
        setError(T.restoreBad);
        return;
      }
      apply(mergeSettings(data.settings), T.restoreDone);
      focusResult();
    } catch {
      setError(T.restoreBad);
    }
  }

  const bads = findBad(st, st.tab);
  const needs = computeNeeds(st);
  const data = computeData(st);

  function isBad(field: string, index: number): boolean {
    return bads.some((b) => b.field === field && b.index === index);
  }

  const badMessages: string[] = bads.slice(0, 4).map((b) => {
    const r = RANGES[b.field] ?? [0, 0];
    const who =
      b.index >= 0 ? (T.actNames[ACTIVITY_KEYS[b.index] ?? ""] ?? "") : "";
    return T.badField(
      T.fieldNames[b.field] ?? b.field,
      who,
      String(r[0] ?? 0),
      String(r[1] ?? 0),
      b.field === "count",
    );
  });

  const speedRows: Pair[] = [];
  if (needs.ok && !needs.empty) {
    speedRows.push({ label: T.rowRecDown, value: T.mbps(fmtNum(needs.downRec, 0)) });
    speedRows.push({ label: T.rowRecUp, value: T.mbps(fmtNum(needs.upRec, 0)) });
    speedRows.push({ label: T.rowAdvDown, value: T.mbps(fmtNum(needs.downAdv, 0)) });
    speedRows.push({ label: T.rowAdvUp, value: T.mbps(fmtNum(needs.upAdv, 0)) });
    speedRows.push({
      label: T.rowPlan,
      value: needs.planOver ? T.planOver : T.mbps(fmtNum(needs.plan, 0)),
    });
    speedRows.push({ label: T.rowPeakDown, value: T.mbps(fmtNum(needs.downPeak, 1)) });
    speedRows.push({ label: T.rowPeakUp, value: T.mbps(fmtNum(needs.upPeak, 1)) });
  }

  const dataRows: Pair[] = [];
  if (data.ok && !data.empty) {
    dataRows.push({ label: T.rowTotal, value: T.gb(fmtNum(data.totalGb, 1)) });
    dataRows.push({ label: T.rowPerDay, value: T.gb(fmtNum(data.perDay, 1)) });
    if (data.limit > 0) {
      dataRows.push({
        label: T.rowUsed,
        value: T.pct(fmtNum(data.usedPct, 1)),
      });
      dataRows.push({
        label: data.over ? T.rowOver : T.rowLeft,
        value: T.gb(fmtNum(Math.abs(data.leftGb), 1)),
      });
    }
  }

  const resultPairs: Pair[] = st.tab === "speed" ? speedRows : st.tab === "data" ? dataRows : [];
  const resultLines: string[] = resultPairs.map((p) => p.label + ": " + p.value);

  let headline = T.headTypical;
  if (st.tab !== "typical") {
    if (bads.length > 0) headline = T.headBad;
    else if (st.tab === "speed") {
      headline = needs.empty
        ? T.headEmpty
        : T.headSpeed(fmtNum(needs.downRec, 0), fmtNum(needs.upRec, 0));
    } else {
      headline = data.empty ? T.headEmpty : T.headData(fmtNum(data.totalGb, 1));
    }
  }

  function numInput(
    label: string,
    field: string,
    index: number,
    value: string,
    whole: boolean,
  ) {
    const bad = isBad(field, index);
    return (
      <label className="flex flex-col gap-1 text-sm">
        <span>{label}</span>
        <input
          type="text"
          inputMode={whole ? "numeric" : "decimal"}
          dir="ltr"
          autoComplete="off"
          className="input min-h-11"
          style={bad ? AMBER : undefined}
          aria-invalid={bad}
          value={value}
          onChange={(e) => change(field, index, e.target.value)}
        />
      </label>
    );
  }

  const loadBtn = (
    <button
      type="button"
      className={BTN + " btn-ghost rounded-lg px-3"}
      onClick={loadExample}
    >
      {T.loadExample}
    </button>
  );

  const howList = T.how[st.tab] ?? [];

  return (
    <div className="flex flex-col gap-4">
      <p className="text-xs opacity-70" role="status">
        {savedAt ? T.savedAt(savedAt) : T.savedNone}
      </p>

      <div
        role="tablist"
        aria-label={T.tabsAria}
        className="flex gap-2 overflow-x-auto pb-1"
      >
        {TAB_KEYS.map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={st.tab === k}
            className={"chip " + BTN}
            style={st.tab === k ? ACTIVE : BORDER}
            onClick={() => {
              setSt((p) => setScalar({ ...p, tab: k }, "none", ""));
              setNotice("");
            }}
          >
            {T.tabNames[k] ?? k}
          </button>
        ))}
      </div>

      {error ? (
        <div
          className="flex flex-col gap-2 rounded-xl border p-3 text-sm"
          style={RED}
          role="alert"
        >
          <p>{error}</p>
          <button
            type="button"
            className={BTN + " btn-secondary rounded-lg px-4"}
            onClick={() => window.location.reload()}
          >
            {T.refreshPage}
          </button>
        </div>
      ) : null}

      {bads.length > 0 ? (
        <div className="flex flex-col gap-1 rounded-xl border p-3 text-sm" style={AMBER}>
          <p className="font-semibold">{T.badTitle}</p>
          <ul className="ps-5" style={{ listStyle: "disc" }}>
            {badMessages.map((m, i) => (
              <li key={i} className="text-start">
                {m}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {st.tab !== "typical" ? (
        <section className="card flex flex-col gap-3 p-4" aria-labelledby="is-house">
          <div className="flex items-center justify-between gap-2">
            <h2 id="is-house" className="text-lg font-semibold">
              {T.householdTitle}
            </h2>
            {loadBtn}
          </div>
          <p className="text-sm opacity-80">
            {st.tab === "data" ? T.householdHelpData : T.householdHelpSpeed}
          </p>
          {ACTIVITY_KEYS.map((k, i) => (
            <div key={k} className="rounded-lg border p-2" style={BORDER}>
              <p className="text-sm font-semibold">{T.actNames[k] ?? k}</p>
              <p className="mb-2 text-xs opacity-70">{T.actHints[k] ?? ""}</p>
              <div
                className={
                  st.tab === "data"
                    ? "grid grid-cols-2 gap-2"
                    : "grid grid-cols-1 gap-2"
                }
              >
                {numInput(T.countLabel, "count", i, st.counts[i] ?? "", true)}
                {st.tab === "data"
                  ? numInput(T.hoursLabel, "hours", i, st.hours[i] ?? "", false)
                  : null}
              </div>
            </div>
          ))}
          <p className="text-xs opacity-70">{T.exampleHint}</p>
        </section>
      ) : null}

      {st.tab === "speed" ? (
        <section className="card flex flex-col gap-3 p-4" aria-labelledby="is-room">
          <h2 id="is-room" className="text-lg font-semibold">
            {T.roomTitle}
          </h2>
          <p className="text-sm opacity-80">{T.roomHelp}</p>
          {numInput(T.headroomLabel, "headroom", -1, st.headroom, false)}
          {numInput(T.effLabel, "eff", -1, st.eff, false)}
          <p className="text-xs opacity-70">{T.effHelp}</p>
        </section>
      ) : null}

      {st.tab === "data" ? (
        <section className="card flex flex-col gap-3 p-4" aria-labelledby="is-month">
          <h2 id="is-month" className="text-lg font-semibold">
            {T.monthTitle}
          </h2>
          <p className="text-sm opacity-80">{T.monthHelp}</p>
          {numInput(T.daysLabel, "days", -1, st.days, true)}
          {numInput(T.limitLabel, "limit", -1, st.limit, false)}
        </section>
      ) : null}

      {st.tab === "typical" ? (
        <section className="card flex flex-col gap-3 p-4" aria-labelledby="is-typ">
          <div className="flex items-center justify-between gap-2">
            <h2 id="is-typ" className="text-lg font-semibold">
              {T.typicalTitle}
            </h2>
            {loadBtn}
          </div>
          <p className="text-sm opacity-80">{T.typicalHelp}</p>
          {ACTIVITY_KEYS.map((k, i) => (
            <div key={k} className="rounded-lg border p-2" style={BORDER}>
              <p className="mb-2 text-sm font-semibold">{T.actNames[k] ?? k}</p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {numInput(T.downLabel, "down", i, st.down[i] ?? "", false)}
                {numInput(T.upLabel, "up", i, st.up[i] ?? "", false)}
                {numInput(T.gbLabel, "gb", i, st.gb[i] ?? "", false)}
              </div>
            </div>
          ))}
          <button
            type="button"
            className={BTN + " btn-secondary rounded-lg px-4"}
            onClick={restoreTypical}
          >
            {T.restoreTypical}
          </button>
        </section>
      ) : null}

      {st.tab !== "typical" ? (
        <section className="card flex flex-col gap-2 p-4" aria-labelledby="is-res">
          <h2 id="is-res" className="text-lg font-semibold">
            {T.resultTitle}
          </h2>
          <div
            ref={resultRef}
            tabIndex={-1}
            className="flex flex-col gap-2 outline-none"
          >
            {bads.length > 0 ? (
              <p className="text-sm opacity-80">{T.resultBlocked}</p>
            ) : resultPairs.length === 0 ? (
              <p className="text-sm opacity-80">{T.resultNone}</p>
            ) : (
              <>
                {resultPairs.map((p) => (
                  <Row
                    key={p.label}
                    label={p.label}
                    value={p.value}
                    copyLabel={T.copy}
                    onCopy={copyOne}
                  />
                ))}
                {st.tab === "speed" ? (
                  <p className="text-xs opacity-70">{T.planNote}</p>
                ) : null}
                <button
                  type="button"
                  className={BTN + " btn-secondary rounded-lg px-4"}
                  onClick={() => copyOne(resultLines.join("\n"))}
                >
                  {T.copyAll}
                </button>
                <h3 className="mt-2 text-base font-semibold">{T.breakTitle}</h3>
                <ul className="flex flex-col gap-1">
                  {st.tab === "speed"
                    ? needs.rows.map((r) => (
                        <li
                          key={r.key}
                          className="rounded-lg border p-2 text-start text-sm"
                          style={BORDER}
                        >
                          {T.breakSpeed(
                            T.actNames[r.key] ?? r.key,
                            r.count,
                            fmtNum(r.down, 1),
                            fmtNum(r.up, 1),
                          )}
                        </li>
                      ))
                    : data.rows.map((r) => (
                        <li
                          key={r.key}
                          className="rounded-lg border p-2 text-start text-sm"
                          style={BORDER}
                        >
                          {T.breakData(T.actNames[r.key] ?? r.key, fmtNum(r.gb, 1))}
                        </li>
                      ))}
                </ul>
              </>
            )}
          </div>
        </section>
      ) : null}

      <section className="card flex flex-col gap-2 p-4" aria-labelledby="is-how">
        <h2 id="is-how" className="text-lg font-semibold">
          {T.howTitle}
        </h2>
        <ul className="ps-5 text-sm" style={{ listStyle: "disc" }}>
          {howList.map((line, i) => (
            <li key={i} className="mb-1 text-start">
              {line}
            </li>
          ))}
        </ul>
      </section>

      <section className="card flex flex-col gap-3 p-4" aria-labelledby="is-save">
        <h2 id="is-save" className="text-lg font-semibold">
          {T.saveTitle}
        </h2>
        <p className="text-sm opacity-80">{T.saveHelp}</p>
        <div className="rounded-lg border p-2 text-xs" style={AMBER}>
          {T.shareWarn}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={BTN + " btn-secondary rounded-lg px-4"}
            onClick={copyLink}
          >
            {T.copyLink}
          </button>
          {canShare ? (
            <button
              type="button"
              className={BTN + " btn-secondary rounded-lg px-4"}
              onClick={shareLink}
            >
              {T.shareLink}
            </button>
          ) : null}
          <button
            type="button"
            className={BTN + " btn-secondary rounded-lg px-4"}
            onClick={downloadBackup}
          >
            {T.backup}
          </button>
          <button
            type="button"
            className={BTN + " btn-secondary rounded-lg px-4"}
            onClick={() => {
              if (fileRef.current) fileRef.current.click();
            }}
          >
            {T.restore}
          </button>
          <input
            key={fileKey}
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={onRestore}
          />
        </div>
      </section>

      <section className="card flex flex-col gap-2 p-4" aria-labelledby="is-limits">
        <h2 id="is-limits" className="text-lg font-semibold">
          {T.limitsTitle}
        </h2>
        <ul className="ps-5 text-sm" style={{ listStyle: "disc" }}>
          {T.limits.map((line, i) => (
            <li key={i} className="mb-1 text-start">
              {line}
            </li>
          ))}
        </ul>
        <p className="text-xs opacity-70">{T.privacy}</p>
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
          {notice}
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            className={BTN + " btn-primary rounded-lg px-4"}
            disabled={resultLines.length === 0}
            onClick={() => copyOne(resultLines.join("\n"))}
          >
            {T.copyResult}
          </button>
          <button
            type="button"
            className={BTN + " btn-secondary rounded-lg px-4"}
            onClick={loadExample}
          >
            {T.loadExample}
          </button>
          <button
            type="button"
            className={BTN + " btn-secondary rounded-lg px-4"}
            disabled={!canUndo}
            onClick={undo}
          >
            {T.undo}
          </button>
          <button
            type="button"
            className={BTN + " btn-ghost rounded-lg px-4"}
            onClick={doReset}
          >
            {armed ? T.resetSure : T.reset}
          </button>
        </div>
      </div>
    </div>
  );
}
