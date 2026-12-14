"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ENTITIES,
  GROUP_IDS,
  MAX_CHARS,
  SCOPES,
  STYLES,
  decodeText,
  encodeText,
  entityDec,
  entityHex,
  entityNamed,
  isInvisible,
} from "../../lib/html-entity-engine";
import { T } from "../../lib/html-entity-text";

const KEY = "tgp-html-entity-settings";
const TAB_IDS = ["encode", "decode", "ref"];
const SAVE_LIMIT = 20000;
const MAX_ROWS = 40;

const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 shrink-0 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const BAR_STYLE = {
  background: "rgba(128,128,128,0.2)",
  backdropFilter: "blur(10px)",
  borderColor: "rgba(128,128,128,0.35)",
};

interface Saved {
  tab: string;
  scope: string;
  style: string;
  upperHex: boolean;
  repeat: boolean;
  encIn: string;
  decIn: string;
}

interface RowItem {
  key: string;
  ch: string;
  code: string;
  count: number;
  copyText: string;
  copyWhat: string;
}

function fallbackCopy(text: string): boolean {
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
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

async function writeClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the fallback */
  }
  return fallbackCopy(text);
}

function showChar(ch: string): string {
  const cp = ch.codePointAt(0) ?? 0;
  if (isInvisible(cp)) {
    return T.invisibleMark;
  }
  if (ch === " ") {
    return T.spaceMark;
  }
  if (cp < 32) {
    return T.controlMark;
  }
  return ch;
}

interface ChipRowProps {
  label: string;
  ids: string[];
  value: string;
  names: Record<string, string>;
  onPick: (id: string) => void;
}

function ChipRow(props: ChipRowProps) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-sm font-medium">{props.label}</span>
      <div role="group" aria-label={props.label} className="flex gap-2 overflow-x-auto pb-1">
        {props.ids.map(function (id) {
          const on = props.value === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={on}
              className={"chip " + BTN}
              style={on ? ACTIVE : BORDER}
              onClick={function () {
                props.onPick(id);
              }}
            >
              {(on ? "\u2713 " : "") + (props.names[id] ?? id)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface RowListProps {
  title: string;
  items: RowItem[];
  onCopy: (text: string, what: string) => void;
}

function RowList(props: RowListProps) {
  if (props.items.length === 0) {
    return null;
  }
  const shown = props.items.slice(0, MAX_ROWS);
  const extra = props.items.length - shown.length;
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold">{props.title}</h3>
      <ul className="flex flex-col gap-2">
        {shown.map(function (it) {
          return (
            <li
              key={it.key}
              className="flex items-center gap-2 rounded-lg border p-2 text-start"
              style={BORDER}
            >
              <span className="min-w-12 text-center text-base">{showChar(it.ch)}</span>
              <code dir="ltr" className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap text-sm">
                {it.code}
              </code>
              <span className="text-xs opacity-70">{T.times(it.count)}</span>
              <button
                type="button"
                className={"btn-secondary " + BTN}
                style={BORDER}
                onClick={function () {
                  props.onCopy(it.copyText, it.copyWhat);
                }}
              >
                {T.copy}
              </button>
            </li>
          );
        })}
      </ul>
      {extra > 0 ? <p className="text-xs opacity-70">{T.moreRows(extra)}</p> : null}
    </div>
  );
}

interface CodeChipsProps {
  title: string;
  items: string[];
}

function CodeChips(props: CodeChipsProps) {
  if (props.items.length === 0) {
    return null;
  }
  return (
    <div className="flex flex-col gap-2 rounded-lg border p-3" style={AMBER}>
      <h3 className="text-sm font-semibold">{props.title}</h3>
      <ul className="flex flex-wrap gap-2">
        {props.items.slice(0, 30).map(function (s, i) {
          return (
            <li key={s + i}>
              <code dir="ltr" className="rounded border px-2 py-1 text-xs" style={BORDER}>
                {s}
              </code>
            </li>
          );
        })}
      </ul>
      {props.items.length > 30 ? <p className="text-xs">{T.moreRows(props.items.length - 30)}</p> : null}
    </div>
  );
}

export default function HtmlEntityEncoderDecoderTool() {
  const [tab, setTab] = useState("encode");
  const [encIn, setEncIn] = useState("");
  const [decIn, setDecIn] = useState("");
  const [scope, setScope] = useState("basic");
  const [style, setStyle] = useState("named");
  const [upperHex, setUpperHex] = useState(true);
  const [repeat, setRepeat] = useState(false);
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("all");
  const [notice, setNotice] = useState("");
  const [armed, setArmed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [canShare, setCanShare] = useState(false);

  const resultRef = useRef(null as unknown as HTMLDivElement);
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);

  useEffect(function () {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw !== null) {
        const s = JSON.parse(raw) as Partial<Saved>;
        if (typeof s.tab === "string" && TAB_IDS.includes(s.tab)) {
          setTab(s.tab);
        }
        if (typeof s.scope === "string" && SCOPES.includes(s.scope)) {
          setScope(s.scope);
        }
        if (typeof s.style === "string" && STYLES.includes(s.style)) {
          setStyle(s.style);
        }
        if (typeof s.upperHex === "boolean") {
          setUpperHex(s.upperHex);
        }
        if (typeof s.repeat === "boolean") {
          setRepeat(s.repeat);
        }
        if (typeof s.encIn === "string") {
          setEncIn(s.encIn);
        }
        if (typeof s.decIn === "string") {
          setDecIn(s.decIn);
        }
      }
    } catch {
      /* ignore broken saved settings */
    }
    setCanShare(typeof navigator.share === "function");
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(
    function () {
      if (!loaded) {
        return undefined;
      }
      const id = window.setTimeout(function () {
        try {
          const data: Saved = {
            tab: tab,
            scope: scope,
            style: style,
            upperHex: upperHex,
            repeat: repeat,
            encIn: encIn.length <= SAVE_LIMIT ? encIn : "",
            decIn: decIn.length <= SAVE_LIMIT ? decIn : "",
          };
          window.localStorage.setItem(KEY, JSON.stringify(data));
        } catch {
          /* storage may be blocked */
        }
      }, 300);
      return function () {
        window.clearTimeout(id);
      };
    },
    [loaded, tab, scope, style, upperHex, repeat, encIn, decIn],
  );

  useEffect(function () {
    return function () {
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
    };
  }, []);

  const encTooBig = encIn.length > MAX_CHARS;
  const decTooBig = decIn.length > MAX_CHARS;

  const enc = useMemo(
    function () {
      return encodeText(encTooBig ? "" : encIn, { scope: scope, style: style, upperHex: upperHex });
    },
    [encIn, encTooBig, scope, style, upperHex],
  );

  const dec = useMemo(
    function () {
      return decodeText(decTooBig ? "" : decIn, repeat);
    },
    [decIn, decTooBig, repeat],
  );

  const refRows = useMemo(
    function () {
      const q = query.trim().toLowerCase();
      return ENTITIES.filter(function (e) {
        if (group !== "all" && e.group !== group) {
          return false;
        }
        if (q === "") {
          return true;
        }
        const hay = (e.name + " " + (T.entityDesc[e.name] ?? "") + " " + e.ch + " " + e.cp).toLowerCase();
        return hay.includes(q);
      });
    },
    [query, group],
  );

  const output = tab === "encode" ? enc.out : tab === "decode" ? dec.out : "";

  function flash(msg: string) {
    setNotice(msg);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(function () {
      setNotice("");
    }, 3000);
  }

  function scrollToResult() {
    window.setTimeout(function () {
      const el = resultRef.current;
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }, 120);
  }

  async function copyValue(text: string, what: string): Promise<void> {
    if (text === "") {
      flash(T.nothingToCopy);
      return;
    }
    const ok = await writeClipboard(text);
    flash(ok ? T.copied(what) : T.copyFailed);
  }

  function downloadOutput() {
    if (output === "") {
      flash(T.nothingToCopy);
      return;
    }
    try {
      const blob = new Blob(["\uFEFF", output], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = tab === "encode" ? T.fileEncoded : T.fileDecoded;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(function () {
        URL.revokeObjectURL(url);
      }, 1500);
      flash(T.downloadStarted);
    } catch {
      flash(T.downloadFailed);
    }
  }

  async function shareOutput(): Promise<void> {
    if (output === "") {
      flash(T.nothingToCopy);
      return;
    }
    try {
      await navigator.share({ text: output });
    } catch {
      /* the share sheet was closed */
    }
  }

  async function pasteInput(): Promise<void> {
    try {
      const t = await navigator.clipboard.readText();
      if (t === "") {
        flash(T.clipboardEmpty);
        return;
      }
      if (tab === "decode") {
        setDecIn(t);
      } else {
        setEncIn(t);
      }
      flash(T.pasted);
      scrollToResult();
    } catch {
      flash(T.pasteBlocked);
    }
  }

  function loadExample() {
    if (tab === "decode") {
      setDecIn(T.exampleDecode);
    } else {
      setEncIn(T.exampleEncode);
    }
    scrollToResult();
  }

  function sendAcross() {
    if (output === "") {
      flash(T.nothingToCopy);
      return;
    }
    if (tab === "encode") {
      setDecIn(enc.out);
      setTab("decode");
    } else {
      setEncIn(dec.out);
      setTab("encode");
    }
    scrollToResult();
  }

  function doReset() {
    if (!armed) {
      setArmed(true);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(function () {
        setArmed(false);
      }, 5000);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    if (tab === "encode") {
      setEncIn("");
      setScope("basic");
      setStyle("named");
      setUpperHex(true);
    } else if (tab === "decode") {
      setDecIn("");
      setRepeat(false);
    } else {
      setQuery("");
      setGroup("all");
    }
    flash(T.resetDone);
  }

  function copyAllReference() {
    const lines = refRows
      .map(function (e) {
        return [e.ch, entityNamed(e), entityDec(e), entityHex(e), T.entityDesc[e.name] ?? ""].join("\t");
      })
      .join("\n");
    void copyValue(lines, T.what.list);
  }

  function onCopyRow(text: string, what: string) {
    void copyValue(text, what);
  }

  const encItems: RowItem[] = enc.rows.map(function (r) {
    return { key: r.ch, ch: r.ch, code: r.ent, count: r.count, copyText: r.ent, copyWhat: T.what.entity };
  });
  const decItems: RowItem[] = dec.rows.map(function (r) {
    return { key: r.src, ch: r.ch, code: r.src, count: r.count, copyText: r.ch, copyWhat: T.what.character };
  });

  let headline = T.headlineIdle;
  if (tab === "encode") {
    if (encTooBig) {
      headline = T.headlineTooBig;
    } else if (encIn === "") {
      headline = T.headlineIdle;
    } else if (enc.changed === 0) {
      headline = T.headlineNoChange;
    } else {
      headline = T.headlineEncode(enc.changed, enc.total);
    }
  } else if (tab === "decode") {
    if (decTooBig) {
      headline = T.headlineTooBig;
    } else if (decIn === "") {
      headline = T.headlineIdle;
    } else if (dec.decoded === 0) {
      headline = T.headlineNoEntities;
    } else {
      headline = T.headlineDecode(dec.decoded, dec.passes);
    }
  } else {
    headline = T.headlineRef(refRows.length, ENTITIES.length);
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-start text-sm opacity-80">{T.introLine}</p>

      <div role="tablist" aria-label={T.tabAria} className="flex gap-2 overflow-x-auto pb-1">
        {TAB_IDS.map(function (id) {
          const on = tab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={on}
              className={"chip " + BTN}
              style={on ? ACTIVE : BORDER}
              onClick={function () {
                setTab(id);
              }}
            >
              {(on ? "\u2713 " : "") + (T.tabLabels[id] ?? id)}
            </button>
          );
        })}
      </div>

      {tab === "encode" ? (
        <div className="flex flex-col gap-4">
          <div className="card flex flex-col gap-2 p-4">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="he-enc-in" className="text-sm font-medium">
                {T.encode.inputLabel}
              </label>
              <button type="button" className={"btn-secondary " + BTN} style={BORDER} onClick={loadExample}>
                {T.loadExample}
              </button>
            </div>
            <textarea
              id="he-enc-in"
              dir="auto"
              rows={7}
              spellCheck={false}
              className="input w-full font-mono text-sm"
              placeholder={T.encode.placeholder}
              value={encIn}
              onChange={function (e) {
                setEncIn(e.target.value);
              }}
            />
            {encTooBig ? (
              <p className="rounded-lg border p-3 text-sm" style={AMBER} role="status">
                {T.tooBig(MAX_CHARS)}
              </p>
            ) : null}
          </div>

          <div className="card flex flex-col gap-3 p-4">
            <ChipRow
              label={T.encode.scopeLabel}
              ids={SCOPES}
              value={scope}
              names={T.encode.scopeNames}
              onPick={setScope}
            />
            <p className="text-start text-sm opacity-80">{T.encode.scopeHelp[scope] ?? ""}</p>
            <ChipRow
              label={T.encode.styleLabel}
              ids={STYLES}
              value={style}
              names={T.encode.styleNames}
              onPick={setStyle}
            />
            <p className="text-start text-sm opacity-80">{T.encode.styleHelp[style] ?? ""}</p>
            {style === "hex" ? (
              <label className="flex min-h-11 items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="h-5 w-5"
                  checked={upperHex}
                  onChange={function (e) {
                    setUpperHex(e.target.checked);
                  }}
                />
                <span>{T.encode.upperHex}</span>
              </label>
            ) : null}
          </div>

          <div ref={resultRef} className="card flex flex-col gap-3 p-4">
            <label htmlFor="he-enc-out" className="text-sm font-medium">
              {T.encode.outputLabel}
            </label>
            <textarea
              id="he-enc-out"
              readOnly
              dir="auto"
              rows={7}
              className="input w-full font-mono text-sm"
              value={enc.out}
            />
            <RowList title={T.encode.changedTitle} items={encItems} onCopy={onCopyRow} />
          </div>
        </div>
      ) : null}

      {tab === "decode" ? (
        <div className="flex flex-col gap-4">
          <div className="card flex flex-col gap-2 p-4">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="he-dec-in" className="text-sm font-medium">
                {T.decode.inputLabel}
              </label>
              <button type="button" className={"btn-secondary " + BTN} style={BORDER} onClick={loadExample}>
                {T.loadExample}
              </button>
            </div>
            <textarea
              id="he-dec-in"
              dir="auto"
              rows={7}
              spellCheck={false}
              className="input w-full font-mono text-sm"
              placeholder={T.decode.placeholder}
              value={decIn}
              onChange={function (e) {
                setDecIn(e.target.value);
              }}
            />
            {decTooBig ? (
              <p className="rounded-lg border p-3 text-sm" style={AMBER} role="status">
                {T.tooBig(MAX_CHARS)}
              </p>
            ) : null}
          </div>

          <div className="card flex flex-col gap-1 p-4">
            <label className="flex min-h-11 items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                className="h-5 w-5"
                checked={repeat}
                onChange={function (e) {
                  setRepeat(e.target.checked);
                }}
              />
              <span>{T.decode.repeatLabel}</span>
            </label>
            <p className="text-start text-sm opacity-80">{T.decode.repeatHelp}</p>
          </div>

          <div ref={resultRef} className="card flex flex-col gap-3 p-4">
            <label htmlFor="he-dec-out" className="text-sm font-medium">
              {T.decode.outputLabel}
            </label>
            <textarea
              id="he-dec-out"
              readOnly
              dir="auto"
              rows={7}
              className="input w-full font-mono text-sm"
              value={dec.out}
            />
            {!repeat && dec.remaining > 0 ? (
              <div className="flex flex-col gap-2 rounded-lg border p-3 text-sm" style={AMBER} role="status">
                <span className="text-start">{T.decode.remaining(dec.remaining)}</span>
                <button
                  type="button"
                  className={"btn-secondary " + BTN}
                  style={BORDER}
                  onClick={function () {
                    setRepeat(true);
                  }}
                >
                  {T.decode.turnOnRepeat}
                </button>
              </div>
            ) : null}
            <CodeChips title={T.decode.unknownTitle} items={dec.unknown} />
            <CodeChips title={T.decode.invalidTitle} items={dec.invalid} />
            <RowList title={T.decode.foundTitle} items={decItems} onCopy={onCopyRow} />
          </div>
        </div>
      ) : null}

      {tab === "ref" ? (
        <div className="flex flex-col gap-4">
          <div className="card flex flex-col gap-3 p-4">
            <label htmlFor="he-search" className="text-sm font-medium">
              {T.ref.searchLabel}
            </label>
            <input
              id="he-search"
              type="search"
              dir="auto"
              className="input w-full"
              placeholder={T.ref.searchPlaceholder}
              value={query}
              onChange={function (e) {
                setQuery(e.target.value);
              }}
            />
            <ChipRow
              label={T.ref.groupLabel}
              ids={["all"].concat(GROUP_IDS)}
              value={group}
              names={T.ref.groups}
              onPick={setGroup}
            />
          </div>

          {refRows.length === 0 ? (
            <p className="rounded-lg border p-3 text-sm" style={AMBER} role="status">
              {T.ref.none}
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {refRows.map(function (e) {
                const inv = isInvisible(e.cp);
                return (
                  <li key={e.name} className="card p-3 text-start">
                    <div className="flex items-center gap-3">
                      <span className={inv ? "min-w-12 text-center text-xs" : "min-w-12 text-center text-2xl"}>
                        {inv ? T.invisibleMark : e.ch}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium">{T.entityDesc[e.name] ?? ""}</div>
                        <code dir="ltr" className="block overflow-x-auto whitespace-pre text-xs opacity-80">
                          {[entityNamed(e), entityDec(e), entityHex(e)].join("   ")}
                        </code>
                      </div>
                    </div>
                    <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
                      <button
                        type="button"
                        className={"btn-secondary " + BTN}
                        style={BORDER}
                        onClick={function () {
                          void copyValue(entityNamed(e), T.what.name);
                        }}
                      >
                        {T.ref.copyName}
                      </button>
                      <button
                        type="button"
                        className={"btn-secondary " + BTN}
                        style={BORDER}
                        onClick={function () {
                          void copyValue(entityDec(e), T.what.number);
                        }}
                      >
                        {T.ref.copyNumber}
                      </button>
                      <button
                        type="button"
                        className={"btn-secondary " + BTN}
                        style={BORDER}
                        onClick={function () {
                          void copyValue(e.ch, T.what.character);
                        }}
                      >
                        {T.ref.copyChar}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}

      <section className="card p-4" aria-labelledby="he-limits">
        <h2 id="he-limits" className="text-base font-semibold">
          {T.limitsTitle}
        </h2>
        <h3 className="mt-3 text-sm font-semibold">{T.canTitle}</h3>
        <ul className="mt-1 list-disc ps-5 text-sm opacity-90">
          {T.can.map(function (line, i) {
            return (
              <li key={i} className="text-start">
                {line}
              </li>
            );
          })}
        </ul>
        <h3 className="mt-3 text-sm font-semibold">{T.limitsHeading}</h3>
        <ul className="mt-1 list-disc ps-5 text-sm opacity-90">
          {T.limits.map(function (line, i) {
            return (
              <li key={i} className="text-start">
                {line}
              </li>
            );
          })}
        </ul>
      </section>

      <div className="sticky bottom-0 z-10 rounded-xl border p-2" style={BAR_STYLE}>
        <div className="text-sm font-medium">{headline}</div>
        <div className="min-h-5 text-xs opacity-80" role="status" aria-live="polite">
          {notice}
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {tab !== "ref" ? (
            <>
              <button
                type="button"
                className={"btn-primary " + BTN}
                disabled={output === ""}
                onClick={function () {
                  void copyValue(output, T.what.result);
                }}
              >
                {T.copy}
              </button>
              <button
                type="button"
                className={"btn-secondary " + BTN}
                style={BORDER}
                disabled={output === ""}
                onClick={downloadOutput}
              >
                {T.download}
              </button>
              {canShare ? (
                <button
                  type="button"
                  className={"btn-secondary " + BTN}
                  style={BORDER}
                  disabled={output === ""}
                  onClick={function () {
                    void shareOutput();
                  }}
                >
                  {T.share}
                </button>
              ) : null}
              <button
                type="button"
                className={"btn-secondary " + BTN}
                style={BORDER}
                disabled={output === ""}
                onClick={sendAcross}
              >
                {tab === "encode" ? T.sendToDecode : T.sendToEncode}
              </button>
              <button
                type="button"
                className={"btn-secondary " + BTN}
                style={BORDER}
                onClick={function () {
                  void pasteInput();
                }}
              >
                {T.paste}
              </button>
              <button type="button" className={"btn-secondary " + BTN} style={BORDER} onClick={loadExample}>
                {T.loadExample}
              </button>
            </>
          ) : (
            <button
              type="button"
              className={"btn-primary " + BTN}
              disabled={refRows.length === 0}
              onClick={copyAllReference}
            >
              {T.copyAll}
            </button>
          )}
          <button
            type="button"
            className={"btn-secondary " + BTN}
            style={armed ? AMBER : BORDER}
            onClick={doReset}
          >
            {armed ? T.resetArmed : T.reset}
          </button>
        </div>
      </div>
    </div>
  );
}
