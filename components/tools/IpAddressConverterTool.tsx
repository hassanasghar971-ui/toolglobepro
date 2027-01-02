// File path: components/tools/IpAddressConverterTool.tsx (verify exact path in your repo)
"use client";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import {
  EXAMPLE_MANY,
  EXAMPLE_ONE,
  MAX_LINES,
  MAX_TOTAL_CHARS,
  RANGE_V4,
  RANGE_V6,
  blankResult,
  columnValue,
  convert,
  convertMany,
  csvFor,
  emptyMany,
  isPublicKind,
  tokenise,
} from "../../lib/ip-address-converter-engine";
import type { Result } from "../../lib/ip-address-converter-engine";
import { T } from "../../lib/ip-address-converter-text";
const KEY = "tgp-ip-converter-settings";
const TAB_IDS = ["one", "many", "ranges"];
const COL_IDS = ["standard", "number", "hex", "binary", "full", "reverse", "kind"];
const FILTER_IDS = ["all", "problems", "public", "notpublic"];
const SHOW_CAP = 300;
const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 shrink-0 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER: CSSProperties = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE: CSSProperties = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER: CSSProperties = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const RED: CSSProperties = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };
const BAR: CSSProperties = {
  background: "rgba(128,128,128,0.2)",
  backdropFilter: "blur(10px)",
  borderColor: "rgba(128,128,128,0.35)",
};
interface Snap {
  one: string;
  many: string;
}
interface Settings {
  tab: string;
  upper: boolean;
  col: string;
  filter: string;
}
function kindLabel(id: string): string {
  return T.kinds[id] ?? id;
}
function kindNote(id: string): string {
  return T.kindNotes[id] ?? "";
}
function rowLabel(id: string): string {
  return T.rowLabels[id] ?? id;
}
function problemText(code: string): string {
  return T.problems[code] ?? T.problems["unknown"] ?? "";
}
function cellValue(r: Result, col: string): string {
  return col === "kind" ? (r.ok ? kindLabel(r.kind) : "") : columnValue(r, col);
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
function downloadCsv(name: string, text: string): void {
  const blob = new Blob([String.fromCharCode(0xfeff) + text], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(function () {
    URL.revokeObjectURL(url);
  }, 4000);
}
function OneResult(props: { res: Result; copiedRow: string; onCopy: (id: string, text: string) => void }) {
  const r = props.res;
  const pub = isPublicKind(r.kind);
  const formText = T.formLabels[r.form] ?? "";
  return (
    <div className="flex flex-col gap-2">
      <div className="card flex flex-col gap-1 p-3" style={BORDER}>
        <p className="text-base font-semibold">{kindLabel(r.kind)}</p>
        <p className="text-sm">{pub ? T.publicVerdict : T.notPublicVerdict}</p>
        <p className="text-sm opacity-80">{kindNote(r.kind)}</p>
        <p className="text-xs opacity-70">{formText + (r.zone !== "" ? " " + T.zoneNote(r.zone) : "")}</p>
      </div>
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {r.rows.map(function (row) {
          const id = "one-" + row.id;
          return (
            <li key={row.id} className="card flex flex-col gap-1 p-3" style={BORDER}>
              <span className="text-xs opacity-70">{rowLabel(row.id)}</span>
              <div className="flex items-center justify-between gap-2">
                <code className="min-w-0 flex-1 break-all text-sm" dir="ltr">
                  {row.value}
                </code>
                <button
                  type="button"
                  className={"btn-secondary " + BTN}
                  aria-label={T.copyRowLabel(rowLabel(row.id))}
                  onClick={function () {
                    props.onCopy(id, row.value);
                  }}
                >
                  {props.copiedRow === id ? T.copied : T.copy}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
export default function IpAddressConverterTool() {
  const [tab, setTab] = useState("one");
  const [one, setOne] = useState("");
  const [many, setMany] = useState("");
  const [upper, setUpper] = useState(false);
  const [col, setCol] = useState("standard");
  const [filter, setFilter] = useState("all");
  const [loaded, setLoaded] = useState(false);
  const [savedAt, setSavedAt] = useState("");
  const [notice, setNotice] = useState("");
  const [armed, setArmed] = useState(false);
  const [undoStack, setUndoStack] = useState([] as Snap[]);
  const [copiedRow, setCopiedRow] = useState("");
  const resultRef = useRef(null as unknown as HTMLElement);
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);
  const copyTimer = useRef(0);
  const deferredMany = useDeferredValue(many);
  useEffect(function () {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) {
        const d = JSON.parse(raw) as Partial<Settings>;
        if (typeof d.tab === "string" && TAB_IDS.indexOf(d.tab) >= 0) setTab(d.tab);
        if (typeof d.upper === "boolean") setUpper(d.upper);
        if (typeof d.col === "string" && COL_IDS.indexOf(d.col) >= 0) setCol(d.col);
        if (typeof d.filter === "string" && FILTER_IDS.indexOf(d.filter) >= 0) setFilter(d.filter);
      }
    } catch {
      /* ignore broken saved settings */
    }
    setLoaded(true);
    return undefined;
  }, []);
  useEffect(
    function () {
      if (!loaded) return undefined;
      const id = window.setTimeout(function () {
        try {
          window.localStorage.setItem(KEY, JSON.stringify({ tab: tab, upper: upper, col: col, filter: filter }));
          setSavedAt(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
        } catch {
          setSavedAt("");
        }
      }, 300);
      return function () {
        window.clearTimeout(id);
      };
    },
    [loaded, tab, upper, col, filter]
  );
  useEffect(function () {
    return function () {
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
      window.clearTimeout(copyTimer.current);
    };
  }, []);
  const oneOut = useMemo(
    function () {
      try {
        return { res: convert(one, upper), failed: false };
      } catch {
        return { res: blankResult(), failed: true };
      }
    },
    [one, upper]
  );
  const manyOut = useMemo(
    function () {
      try {
        return { data: convertMany(deferredMany, upper), failed: false };
      } catch {
        return { data: emptyMany(), failed: true };
      }
    },
    [deferredMany, upper]
  );
  const shown = useMemo(
    function () {
      return manyOut.data.items.filter(function (r) {
        if (filter === "problems") return !r.ok;
        if (filter === "public") return r.ok && isPublicKind(r.kind);
        if (filter === "notpublic") return r.ok && !isPublicKind(r.kind);
        return true;
      });
    },
    [manyOut, filter]
  );
  function showNotice(msg: string) {
    setNotice(msg);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(function () {
      setNotice("");
    }, 4000);
  }
  function focusResult() {
    window.setTimeout(function () {
      const el = resultRef.current;
      if (!el) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      el.focus({ preventScroll: true });
    }, 60);
  }
  function pushUndo() {
    setUndoStack(function (prev) {
      return prev.concat([{ one: one, many: many }]).slice(-10);
    });
  }
  function moveToMany(text: string) {
    pushUndo();
    setTab("many");
    setMany(text.slice(0, MAX_TOTAL_CHARS));
    showNotice(text.length > MAX_TOTAL_CHARS ? T.tooLong(MAX_TOTAL_CHARS) : T.movedToMany);
  }
  function loadExample() {
    pushUndo();
    if (tab === "many") setMany(EXAMPLE_MANY);
    else {
      setTab("one");
      setOne(EXAMPLE_ONE);
    }
    showNotice(T.exampleLoaded);
    focusResult();
  }
  async function doPaste() {
    try {
      const text = await navigator.clipboard.readText();
      if (text.trim() === "") {
        showNotice(T.pasteEmpty);
        return;
      }
      const tokens = tokenise(text);
      if (tab !== "many" && tokens.length > 1) {
        moveToMany(text);
      } else if (tab === "many") {
        pushUndo();
        setMany(text.slice(0, MAX_TOTAL_CHARS));
        showNotice(text.length > MAX_TOTAL_CHARS ? T.tooLong(MAX_TOTAL_CHARS) : T.pasted);
      } else {
        pushUndo();
        setOne(tokens[0] ?? text.trim());
        showNotice(T.pasted);
      }
      focusResult();
    } catch {
      showNotice(T.pasteFailed);
    }
  }
  function clearActive() {
    if ((tab === "many" ? many : one) === "") return;
    pushUndo();
    if (tab === "many") setMany("");
    else setOne("");
    showNotice(T.cleared);
  }
  function doUndo() {
    if (undoStack.length === 0) {
      showNotice(T.nothingToUndo);
      return;
    }
    const last = undoStack[undoStack.length - 1];
    setUndoStack(undoStack.slice(0, undoStack.length - 1));
    if (last) {
      setOne(last.one);
      setMany(last.many);
    }
    showNotice(T.undone);
  }
  function doReset() {
    if (!armed) {
      setArmed(true);
      showNotice(T.resetArmed);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(function () {
        setArmed(false);
      }, 5000);
      return;
    }
    pushUndo();
    setOne("");
    setMany("");
    setUpper(false);
    setCol("standard");
    setFilter("all");
    setArmed(false);
    showNotice(T.resetDone);
  }
  async function copyRow(id: string, text: string) {
    const ok = await copyText(text);
    if (ok) {
      setCopiedRow(id);
      window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(function () {
        setCopiedRow("");
      }, 1500);
    }
    showNotice(ok ? T.copied : T.copyFailed);
  }
  function rangesText(): string {
    const lines: string[] = [T.rangesTextTitle, "", T.v4Title];
    for (const r of RANGE_V4) lines.push(r.value + "  " + kindLabel(r.id));
    lines.push("");
    lines.push(T.v6Title);
    for (const r of RANGE_V6) lines.push(r.value + "  " + kindLabel(r.id));
    return lines.join("\n");
  }
  async function copyActive() {
    let text = "";
    if (tab === "one") {
      text = oneOut.res.ok ? oneOut.res.main : "";
    } else if (tab === "many") {
      text = shown
        .filter(function (r) {
          return r.ok;
        })
        .map(function (r) {
          return cellValue(r, col);
        })
        .filter(function (v) {
          return v !== "";
        })
        .join("\n");
    } else {
      text = rangesText();
    }
    if (text === "") {
      showNotice(T.nothingToCopy);
      return;
    }
    const ok = await copyText(text);
    showNotice(ok ? T.copied : T.copyFailed);
  }
  function doCsv() {
    try {
      const csv = csvFor(shown, T.csvHeads, kindLabel, problemText);
      downloadCsv(T.csvName, csv);
      showNotice(T.csvDone(shown.length));
    } catch {
      showNotice(T.calcError);
    }
  }
  let headline = T.headRanges;
  if (tab === "one") {
    headline =
      one.trim() === ""
        ? T.headEmpty
        : oneOut.res.ok
          ? T.headOne(kindLabel(oneOut.res.kind), oneOut.res.main)
          : T.headBad;
  } else if (tab === "many") {
    headline =
      manyOut.data.total === 0
        ? T.headEmpty
        : T.headMany(manyOut.data.total, manyOut.data.ok, manyOut.data.bad);
  }
  const barNotice = notice !== "" ? notice : savedAt !== "" ? T.savedAt(savedAt) : "";
  const canCopy =
    tab === "one" ? oneOut.res.ok : tab === "many" ? shown.some(function (r) { return r.ok; }) : true;
  return (
    <div className="flex flex-col gap-3">
      <div role="group" aria-label={T.tabsLabel} className="flex gap-2 overflow-x-auto pb-1">
        {TAB_IDS.map(function (id) {
          return (
            <button
              key={id}
              type="button"
              aria-pressed={tab === id}
              className={"chip " + BTN}
              style={tab === id ? ACTIVE : BORDER}
              onClick={function () {
                setTab(id);
              }}
            >
              {T.tabs[id] ?? id}
            </button>
          );
        })}
      </div>
      {tab !== "ranges" ? (
        <div className="card flex flex-col gap-2 p-3" style={BORDER}>
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="ipc-input" className="text-sm font-semibold">
              {tab === "many" ? T.manyLabel : T.oneLabel}
            </label>
            <button type="button" className={"btn-secondary " + BTN} onClick={loadExample}>
              {T.loadExample}
            </button>
          </div>
          {tab === "many" ? (
            <textarea
              id="ipc-input"
              dir="ltr"
              rows={8}
              className="input font-mono text-base sm:text-sm"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              maxLength={MAX_TOTAL_CHARS}
              placeholder={T.manyPlaceholder}
              value={many}
              onChange={function (e) {
                setMany(e.target.value);
                if (e.target.value.length >= MAX_TOTAL_CHARS) showNotice(T.tooLong(MAX_TOTAL_CHARS));
              }}
            />
          ) : (
            <input
              id="ipc-input"
              type="text"
              dir="ltr"
              className="input font-mono text-base"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              maxLength={200}
              placeholder={T.onePlaceholder}
              value={one}
              onChange={function (e) {
                setOne(e.target.value);
              }}
              onPaste={function (e) {
                const text = e.clipboardData.getData("text");
                if (tokenise(text).length <= 1) return;
                e.preventDefault();
                moveToMany(text);
                focusResult();
              }}
            />
          )}
          <p className="text-xs opacity-70">{tab === "many" ? T.manyHint(MAX_LINES) : T.oneHint}</p>
          <div className="flex gap-2 overflow-x-auto pb-1">
            <button type="button" className={"btn-secondary " + BTN} onClick={function () { void doPaste(); }}>
              {T.paste}
            </button>
            <button type="button" className={"btn-ghost " + BTN} onClick={clearActive}>
              {T.clear}
            </button>
          </div>
        </div>
      ) : null}
      <section ref={resultRef} tabIndex={-1} aria-label={T.resultTitle} className="flex flex-col gap-3 outline-none">
        {tab === "one" ? (
          one.trim() === "" ? (
            <div className="card p-3 text-sm" style={BORDER}>
              {T.oneEmpty}
            </div>
          ) : oneOut.failed ? (
            <div className="card p-3 text-sm" style={RED} role="alert">
              {T.calcError}
            </div>
          ) : !oneOut.res.ok ? (
            <div className="card p-3 text-sm" style={AMBER}>
              {problemText(oneOut.res.code)}
            </div>
          ) : (
            <OneResult res={oneOut.res} copiedRow={copiedRow} onCopy={function (id, text) { void copyRow(id, text); }} />
          )
        ) : null}
        {tab === "many" ? (
          manyOut.failed ? (
            <div className="card p-3 text-sm" style={RED} role="alert">
              {T.calcError}
            </div>
          ) : manyOut.data.total === 0 ? (
            <div className="card p-3 text-sm" style={BORDER}>
              {T.manyEmpty}
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <div className="card p-3 text-sm" style={BORDER}>
                {T.manySummary(
                  manyOut.data.total,
                  manyOut.data.ok,
                  manyOut.data.bad,
                  manyOut.data.v4,
                  manyOut.data.v6,
                  manyOut.data.publicCount
                )}
              </div>
              {manyOut.data.cut ? (
                <div className="card p-3 text-sm" style={AMBER}>
                  {T.tooMany(MAX_LINES)}
                </div>
              ) : null}
              {shown.length === 0 ? (
                <div className="card p-3 text-sm" style={BORDER}>
                  {T.noMatch}
                </div>
              ) : (
                <ul className="m-0 flex list-none flex-col gap-2 p-0">
                  {shown.slice(0, SHOW_CAP).map(function (r, i) {
                    if (!r.ok) {
                      return (
                        <li key={i} className="card flex flex-col gap-1 p-3" style={AMBER}>
                          <code className="break-all text-sm" dir="ltr">
                            {r.input}
                          </code>
                          <span className="text-sm">{problemText(r.code)}</span>
                        </li>
                      );
                    }
                    const val = cellValue(r, col);
                    const id = "m" + String(i);
                    return (
                      <li key={i} className="card flex flex-col gap-1 p-3" style={BORDER}>
                        <code className="break-all text-xs opacity-70" dir="ltr">
                          {r.input}
                        </code>
                        <div className="flex items-center justify-between gap-2">
                          <code className="min-w-0 flex-1 break-all text-sm" dir="ltr">
                            {val === "" ? T.dash : val}
                          </code>
                          <button
                            type="button"
                            className={"btn-secondary " + BTN}
                            disabled={val === ""}
                            aria-label={T.copyRowLabel(val)}
                            onClick={function () {
                              void copyRow(id, val);
                            }}
                          >
                            {copiedRow === id ? T.copied : T.copy}
                          </button>
                        </div>
                        <span className="text-xs opacity-80">{kindLabel(r.kind)}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
              {shown.length > SHOW_CAP ? (
                <p className="text-xs opacity-70">{T.showingCap(SHOW_CAP, shown.length)}</p>
              ) : null}
            </div>
          )
        ) : null}
        {tab === "ranges" ? (
          <div className="flex flex-col gap-3">
            <p className="text-sm">{T.rangesIntro}</p>
            <h3 className="text-base font-semibold">{T.v4Title}</h3>
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {RANGE_V4.map(function (r, i) {
                return (
                  <li key={"a" + String(i)} className="card flex flex-col gap-1 p-3" style={BORDER}>
                    <code className="text-sm" dir="ltr">
                      {r.value}
                    </code>
                    <span className="text-sm font-semibold">{kindLabel(r.id)}</span>
                    <span className="text-xs opacity-80">{kindNote(r.id)}</span>
                  </li>
                );
              })}
            </ul>
            <h3 className="text-base font-semibold">{T.v6Title}</h3>
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {RANGE_V6.map(function (r, i) {
                return (
                  <li key={"b" + String(i)} className="card flex flex-col gap-1 p-3" style={BORDER}>
                    <code className="text-sm" dir="ltr">
                      {r.value}
                    </code>
                    <span className="text-sm font-semibold">{kindLabel(r.id)}</span>
                    <span className="text-xs opacity-80">{kindNote(r.id)}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}
      </section>
      {tab !== "ranges" ? (
        <div className="card flex flex-col gap-3 p-3" style={BORDER}>
          <h3 className="text-sm font-semibold">{T.optionsTitle}</h3>
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={upper}
              onChange={function (e) {
                setUpper(e.target.checked);
              }}
            />
            {T.upperLabel}
          </label>
          {tab === "many" ? (
            <div className="flex flex-col gap-2">
              <span className="text-sm font-semibold">{T.colTitle}</span>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {COL_IDS.map(function (id) {
                  return (
                    <button
                      key={id}
                      type="button"
                      className={"chip " + BTN}
                      aria-pressed={col === id}
                      style={col === id ? ACTIVE : BORDER}
                      onClick={function () {
                        setCol(id);
                      }}
                    >
                      {T.cols[id] ?? id}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs opacity-70">{T.colHint}</p>
              <span className="text-sm font-semibold">{T.filterTitle}</span>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {FILTER_IDS.map(function (id) {
                  return (
                    <button
                      key={id}
                      type="button"
                      className={"chip " + BTN}
                      aria-pressed={filter === id}
                      style={filter === id ? ACTIVE : BORDER}
                      onClick={function () {
                        setFilter(id);
                      }}
                    >
                      {T.filters[id] ?? id}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
      <div className="card flex flex-col gap-2 p-3" style={BORDER}>
        <h3 className="text-sm font-semibold">{T.limitsTitle}</h3>
        <ul className="m-0 list-disc ps-5 text-sm">
          {T.canDo.map(function (s, i) {
            return (
              <li key={"c" + String(i)} className="text-start">
                {s}
              </li>
            );
          })}
        </ul>
        <ul className="m-0 list-disc ps-5 text-sm opacity-90">
          {T.limits.map(function (s, i) {
            return (
              <li key={"l" + String(i)} className="text-start">
                {s}
              </li>
            );
          })}
        </ul>
        <p className="text-xs opacity-70">{T.privacy}</p>
      </div>
      <div className="sticky bottom-0 z-10 flex flex-col gap-1 rounded-xl border p-2" style={BAR}>
        <p className="break-words text-sm font-semibold">{headline}</p>
        <p className="min-h-5 text-xs opacity-80" role="status" aria-live="polite">
          {barNotice}
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {tab !== "ranges" ? (
            <button type="button" className={"btn-secondary " + BTN} onClick={loadExample}>
              {T.loadExample}
            </button>
          ) : null}
          <button type="button" className={"btn-primary " + BTN} disabled={!canCopy} onClick={function () { void copyActive(); }}>
            {tab === "many" ? T.copyColumn : T.copy}
          </button>
          {tab === "many" ? (
            <button type="button" className={"btn-secondary " + BTN} disabled={shown.length === 0} onClick={doCsv}>
              {T.downloadCsv}
            </button>
          ) : null}
          {tab !== "ranges" ? (
            <button type="button" className={"btn-ghost " + BTN} onClick={doUndo}>
              {T.undo}
            </button>
          ) : null}
          <button type="button" className={"btn-ghost " + BTN} style={armed ? AMBER : BORDER} onClick={doReset}>
            {armed ? T.resetAgain : T.reset}
          </button>
        </div>
      </div>
    </div>
  );
}
