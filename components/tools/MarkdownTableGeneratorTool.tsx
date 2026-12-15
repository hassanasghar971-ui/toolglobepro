"use client";

import { useEffect, useRef, useState } from "react";
import type { ClipboardEvent } from "react";
import {
  ALIGNS,
  FORMATS,
  MODES,
  MAX_ROWS,
  MAX_COLS,
  MAX_IMPORT_CHARS,
  blankTable,
  importTable,
  sanitizeData,
  toAlign,
  toHtml,
  toMarkdown,
  transposeTable,
} from "../../lib/markdown-table-engine";
import type { Align, Format, Mode, TableData } from "../../lib/markdown-table-engine";
import { T } from "../../lib/markdown-table-text";

const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 shrink-0 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const KEY = "tgp-markdown-table-settings";
const TABS = ["build", "paste", "guide"] as const;
type TabId = (typeof TABS)[number];
const ALIGN_CLASS = {
  none: "text-start",
  left: "text-left",
  center: "text-center",
  right: "text-right",
};

function TrashIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 6h18" />
      <path d="M8 6V4h8v2" />
      <path d="M19 6l-1 14H6L5 6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
    </svg>
  );
}

export default function MarkdownTableGeneratorTool() {
  const [tab, setTab] = useState("build" as TabId);
  const [data, setData] = useState(() => blankTable(3, 3));
  const [fmt, setFmt] = useState("markdown" as Format);
  const [pretty, setPretty] = useState(true);
  const [mode, setMode] = useState("auto" as Mode);
  const [pasteText, setPasteText] = useState("");
  const [pasteMsg, setPasteMsg] = useState("");
  const [notice, setNotice] = useState("");
  const [armed, setArmed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [canShare, setCanShare] = useState(false);

  const pastRef = useRef([] as TableData[]);
  const futureRef = useRef([] as TableData[]);
  const typingRef = useRef(false);
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);
  const outRef = useRef(null as unknown as HTMLDivElement);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) {
        const s = JSON.parse(raw) as { data?: unknown; fmt?: unknown; pretty?: unknown; mode?: unknown };
        if (s.data !== undefined && s.data !== null) {
          setData(sanitizeData(s.data));
        }
        if (s.fmt === "html") {
          setFmt("html");
        }
        if (s.pretty === false) {
          setPretty(false);
        }
        if (typeof s.mode === "string" && (MODES as readonly string[]).includes(s.mode)) {
          setMode(s.mode as Mode);
        }
      }
    } catch {
      /* ignore broken saved data */
    }
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    return () => {
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    const id = window.setTimeout(() => {
      try {
        const json = JSON.stringify(data);
        const payload = { data: json.length <= 20000 ? data : null, fmt, pretty, mode };
        window.localStorage.setItem(KEY, JSON.stringify(payload));
      } catch {
        /* storage full or blocked */
      }
    }, 300);
    return () => window.clearTimeout(id);
  }, [data, fmt, pretty, mode, loaded]);

  const output = fmt === "html" ? toHtml(data) : toMarkdown(data, pretty);
  const rowCount = data.rows.length;
  const colCount = data.aligns.length;

  function flash(msg: string) {
    setNotice(msg);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 6000);
  }

  function remember() {
    pastRef.current = [...pastRef.current.slice(-49), data];
    futureRef.current = [];
  }

  function apply(next: TableData) {
    remember();
    setData(next);
    typingRef.current = false;
  }

  function undo() {
    const prev = pastRef.current[pastRef.current.length - 1];
    if (!prev) return;
    pastRef.current = pastRef.current.slice(0, -1);
    futureRef.current = [...futureRef.current, data];
    setData(prev);
    flash(T.n.undone);
  }

  function redo() {
    const next = futureRef.current[futureRef.current.length - 1];
    if (!next) return;
    futureRef.current = futureRef.current.slice(0, -1);
    pastRef.current = [...pastRef.current, data];
    setData(next);
    flash(T.n.redone);
  }

  function scrollToResult() {
    window.setTimeout(() => {
      if (outRef.current) {
        outRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 120);
  }

  function editCell(r: number, c: number, v: string) {
    if (!typingRef.current) {
      remember();
      typingRef.current = true;
    }
    setData((prev) => ({
      rows: prev.rows.map((row, ri) => (ri === r ? row.map((cell, ci) => (ci === c ? v : cell)) : row)),
      aligns: prev.aligns,
    }));
  }

  function addRow() {
    if (data.rows.length >= MAX_ROWS) {
      flash(T.n.maxRows(MAX_ROWS));
      return;
    }
    apply({ rows: [...data.rows, data.aligns.map(() => "")], aligns: data.aligns });
  }

  function addCol() {
    if (data.aligns.length >= MAX_COLS) {
      flash(T.n.maxCols(MAX_COLS));
      return;
    }
    apply({ rows: data.rows.map((r) => [...r, ""]), aligns: [...data.aligns, "none"] });
  }

  function delRow(r: number) {
    if (data.rows.length <= 2) {
      flash(T.n.keepHeader);
      return;
    }
    apply({ rows: data.rows.filter((_, i) => i !== r), aligns: data.aligns });
  }

  function delCol(c: number) {
    if (data.aligns.length <= 1) {
      flash(T.n.keepCol);
      return;
    }
    apply({
      rows: data.rows.map((row) => row.filter((_, i) => i !== c)),
      aligns: data.aligns.filter((_, i) => i !== c),
    });
  }

  function setAlign(c: number, a: Align) {
    apply({ rows: data.rows, aligns: data.aligns.map((x, i) => (i === c ? a : x)) });
  }

  function swapAxes() {
    if (data.rows.length > MAX_COLS) {
      flash(T.n.swapBig(MAX_COLS));
      return;
    }
    apply(transposeTable(data));
    flash(T.n.swapped);
  }

  function clearCells() {
    apply({ rows: data.rows.map((r) => r.map(() => "")), aligns: data.aligns });
    flash(T.n.cleared);
  }

  function makeTable(text: string, m: Mode) {
    const res = importTable(text, m);
    if (!res.ok) {
      const msg =
        res.code === "tooLong"
          ? T.err.tooLong(MAX_IMPORT_CHARS)
          : res.code === "noMarkdown"
            ? T.err.noMarkdown
            : T.err.empty;
      setPasteMsg(msg);
      flash(msg);
      return;
    }
    apply(res.data);
    setPasteMsg("");
    const names = T.kinds as Record<string, string>;
    const kindName = names[res.kind] ?? res.kind;
    flash(
      res.trimmed
        ? T.n.trimmedWarn(MAX_ROWS, MAX_COLS)
        : T.n.madeTable(res.data.rows.length, res.data.aligns.length, kindName),
    );
    setTab("build");
    scrollToResult();
  }

  function loadExample() {
    const res = importTable(T.exampleCsv, "auto");
    setPasteText(T.exampleCsv);
    setPasteMsg("");
    if (!res.ok) return;
    apply(res.data);
    setTab("build");
    flash(T.n.exampleLoaded);
    scrollToResult();
  }

  async function pasteClipboard(): Promise<void> {
    try {
      const text = await navigator.clipboard.readText();
      if (text.trim() === "") {
        flash(T.n.clipEmpty);
        return;
      }
      setPasteText(text.slice(0, MAX_IMPORT_CHARS));
      makeTable(text, mode);
    } catch {
      flash(T.n.clipBlocked);
    }
  }

  async function copyText(text: string, msg: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      flash(msg);
    } catch {
      flash(T.n.copyFail);
    }
  }

  function download() {
    const isHtml = fmt === "html";
    const blob = new Blob([output], { type: isHtml ? "text/html;charset=utf-8" : "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = isHtml ? "table.html" : "table.md";
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    flash(T.n.downloaded);
  }

  async function share(): Promise<void> {
    try {
      await navigator.share({ text: output });
    } catch {
      /* share was cancelled */
    }
  }

  function reset() {
    if (!armed) {
      setArmed(true);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => setArmed(false), 5000);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    pastRef.current = [];
    futureRef.current = [];
    setData(blankTable(3, 3));
    setFmt("markdown");
    setPretty(true);
    setMode("auto");
    setPasteText("");
    setPasteMsg("");
    setTab("build");
    flash(T.n.resetDone);
  }

  function onCellPaste(e: ClipboardEvent<HTMLInputElement>) {
    const raw = e.clipboardData.getData("text");
    const trimmed = raw.replace(/[\r\n]+$/, "");
    const multi = trimmed.includes("\t") ? true : trimmed.includes("\n");
    if (!multi) return;
    e.preventDefault();
    setPasteText(trimmed.slice(0, MAX_IMPORT_CHARS));
    setPasteMsg("");
    setTab("paste");
    flash(T.n.pasteRedirect);
  }

  return (
    <div className="space-y-4">
      <p className="text-sm opacity-80">{T.lead}</p>

      <div role="tablist" aria-label={T.tabsLabel} className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={"chip " + BTN}
            style={tab === id ? ACTIVE : BORDER}
            onClick={() => setTab(id)}
          >
            {T.tabs[id]}
          </button>
        ))}
      </div>

      {tab === "build" ? (
        <div className="space-y-4">
          <div className="card space-y-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold">{T.gridTitle}</h2>
              <button type="button" className={"btn-secondary " + BTN} style={BORDER} onClick={loadExample}>
                {T.loadExample}
              </button>
            </div>
            <p className="text-sm opacity-80">{T.gridHint}</p>
            <div className="overflow-x-auto">
              <table className="border-separate" style={{ borderSpacing: 4 }}>
                <thead>
                  <tr>
                    <th scope="col" className="w-11" />
                    {data.aligns.map((a, c) => (
                      <th key={c} scope="col" className="text-start align-bottom font-normal" style={{ minWidth: 150 }}>
                        <div className="flex items-center gap-1">
                          <select
                            className="input min-h-11 flex-1"
                            aria-label={T.align.label(c + 1)}
                            value={a}
                            onChange={(e) => setAlign(c, toAlign(e.target.value))}
                          >
                            {ALIGNS.map((x) => (
                              <option key={x} value={x}>
                                {T.align[x]}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            className={"btn-ghost " + BTN}
                            style={{ minWidth: 44 }}
                            aria-label={T.delCol(c + 1)}
                            onClick={() => delCol(c)}
                          >
                            <TrashIcon />
                          </button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map((row, r) => (
                    <tr key={r}>
                      <th scope="row" className="text-center font-normal">
                        {r === 0 ? (
                          <span className="text-xs opacity-70">{T.headerTag}</span>
                        ) : (
                          <button
                            type="button"
                            className={"btn-ghost " + BTN}
                            style={{ minWidth: 44 }}
                            aria-label={T.delRow(r)}
                            onClick={() => delRow(r)}
                          >
                            <TrashIcon />
                          </button>
                        )}
                      </th>
                      {row.map((cell, c) => (
                        <td key={c}>
                          <input
                            type="text"
                            className={"input min-h-11 " + ALIGN_CLASS[data.aligns[c] ?? "none"]}
                            dir="auto"
                            style={{ minWidth: 150, fontWeight: r === 0 ? 600 : 400 }}
                            value={cell}
                            maxLength={500}
                            placeholder={r === 0 ? T.headerPh(c + 1) : ""}
                            aria-label={T.cell(r, c + 1)}
                            onFocus={() => {
                              typingRef.current = false;
                            }}
                            onChange={(e) => editCell(r, c, e.target.value)}
                            onPaste={onCellPaste}
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              <button type="button" className={"btn-secondary " + BTN} style={BORDER} onClick={addRow}>
                {T.addRow}
              </button>
              <button type="button" className={"btn-secondary " + BTN} style={BORDER} onClick={addCol}>
                {T.addCol}
              </button>
              <button type="button" className={"btn-secondary " + BTN} style={BORDER} onClick={swapAxes}>
                {T.swap}
              </button>
              <button type="button" className={"btn-secondary " + BTN} style={BORDER} onClick={clearCells}>
                {T.clearCells}
              </button>
            </div>
          </div>

          <div ref={outRef} className="card space-y-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold">{T.outTitle}</h2>
              <button
                type="button"
                className={"btn-secondary " + BTN}
                style={BORDER}
                onClick={() => void copyText(output, T.n.copied)}
              >
                {T.copy}
              </button>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={T.formatLabel}>
              {FORMATS.map((f) => (
                <button
                  key={f}
                  type="button"
                  aria-pressed={fmt === f}
                  className={"chip " + BTN}
                  style={fmt === f ? ACTIVE : BORDER}
                  onClick={() => setFmt(f)}
                >
                  {T.formats[f]}
                </button>
              ))}
            </div>
            {fmt === "markdown" ? (
              <label className="flex min-h-11 items-center gap-2 text-sm">
                <input type="checkbox" checked={pretty} onChange={(e) => setPretty(e.target.checked)} />
                <span>{T.pretty}</span>
              </label>
            ) : null}
            <textarea
              readOnly
              className="input font-mono text-xs"
              dir="ltr"
              wrap="off"
              style={{ whiteSpace: "pre" }}
              rows={Math.min(16, Math.max(5, output.split("\n").length + 1))}
              value={output}
              aria-label={T.outLabel}
            />
            <p className="text-sm opacity-80">{T.stats(rowCount, colCount)}</p>
          </div>
        </div>
      ) : null}

      {tab === "paste" ? (
        <div className="card space-y-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="mt-paste" className="text-base font-semibold">
              {T.pasteTitle}
            </label>
            <button type="button" className={"btn-secondary " + BTN} style={BORDER} onClick={loadExample}>
              {T.loadExample}
            </button>
          </div>
          <p className="text-sm opacity-80">{T.pasteHint}</p>
          <textarea
            id="mt-paste"
            className="input font-mono text-sm"
            dir="auto"
            rows={8}
            value={pasteText}
            placeholder={T.pastePlaceholder}
            onChange={(e) => {
              setPasteText(e.target.value);
              setPasteMsg("");
            }}
          />
          <div role="group" aria-label={T.modeLabel} className="space-y-2">
            <p className="text-sm font-medium">{T.modeLabel}</p>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {MODES.map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={mode === m}
                  className={"chip " + BTN}
                  style={mode === m ? ACTIVE : BORDER}
                  onClick={() => setMode(m)}
                >
                  {T.modes[m]}
                </button>
              ))}
            </div>
          </div>
          {pasteMsg !== "" ? (
            <div className="rounded-xl border p-3 text-sm" style={AMBER} role="alert">
              {pasteMsg}
            </div>
          ) : null}
          <div className="flex gap-2 overflow-x-auto pb-1">
            <button type="button" className={"btn-primary " + BTN} onClick={() => makeTable(pasteText, mode)}>
              {T.makeTable}
            </button>
            <button type="button" className={"btn-secondary " + BTN} style={BORDER} onClick={() => void pasteClipboard()}>
              {T.paste}
            </button>
            <button
              type="button"
              className={"btn-secondary " + BTN}
              style={BORDER}
              onClick={() => {
                setPasteText("");
                setPasteMsg("");
              }}
            >
              {T.clearBox}
            </button>
          </div>
          <p className="text-sm opacity-80">{T.replaceNote}</p>
        </div>
      ) : null}

      {tab === "guide" ? (
        <div className="space-y-3">
          <h2 className="text-base font-semibold">{T.guideTitle}</h2>
          {T.guide.map((item, i) => (
            <div key={i} className="card space-y-2 p-4">
              <h3 className="text-sm font-semibold">{item.title}</h3>
              <p className="text-sm opacity-80">{item.body}</p>
              <pre
                className="overflow-x-auto rounded-lg border p-3 text-xs"
                style={BORDER}
                dir="ltr"
              >
                {item.code}
              </pre>
              <div className="flex gap-2 overflow-x-auto pb-1">
                <button type="button" className={"btn-secondary " + BTN} style={BORDER} onClick={() => makeTable(item.code, "markdown")}>
                  {T.tryIt}
                </button>
                <button
                  type="button"
                  className={"btn-secondary " + BTN}
                  style={BORDER}
                  onClick={() => void copyText(item.code, T.n.snippetCopied)}
                >
                  {T.copySnippet}
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      <section className="card p-4">
        <h2 className="mb-2 text-base font-semibold">{T.limitsTitle}</h2>
        <ul className="list-disc space-y-1 ps-5 text-sm">
          {T.limits.map((t, i) => (
            <li key={i} className="text-start">
              {t}
            </li>
          ))}
        </ul>
      </section>

      <div
        className="sticky bottom-0 z-10 rounded-xl border p-2"
        style={{
          background: "rgba(128,128,128,0.2)",
          backdropFilter: "blur(10px)",
          borderColor: "rgba(128,128,128,0.35)",
        }}
      >
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium">{T.barHeadline(rowCount, colCount)}</p>
          <p className="min-h-5 text-xs opacity-80" role="status" aria-live="polite">
            {notice}
          </p>
          <div className="flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              className={"btn-primary " + BTN}
              onClick={() => void copyText(output, T.n.copied)}
            >
              {T.copyFmt[fmt]}
            </button>
            <button type="button" className={"btn-secondary " + BTN} style={BORDER} onClick={download}>
              {T.download[fmt]}
            </button>
            {canShare ? (
              <button type="button" className={"btn-secondary " + BTN} style={BORDER} onClick={() => void share()}>
                {T.share}
              </button>
            ) : null}
            <button type="button" className={"btn-secondary " + BTN} style={BORDER} onClick={() => void pasteClipboard()}>
              {T.paste}
            </button>
            <button
              type="button"
              className={"btn-secondary " + BTN}
              style={BORDER}
              disabled={pastRef.current.length === 0}
              onClick={undo}
            >
              {T.undo}
            </button>
            <button
              type="button"
              className={"btn-secondary " + BTN}
              style={BORDER}
              disabled={futureRef.current.length === 0}
              onClick={redo}
            >
              {T.redo}
            </button>
            <button type="button" className={"btn-secondary " + BTN} style={BORDER} onClick={loadExample}>
              {T.loadExample}
            </button>
            <button
              type="button"
              className={"btn-secondary " + BTN}
              style={armed ? AMBER : BORDER}
              onClick={reset}
            >
              {armed ? T.resetArmed : T.reset}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
