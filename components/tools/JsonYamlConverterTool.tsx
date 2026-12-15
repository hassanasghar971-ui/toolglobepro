"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  EMPTY_RESULT,
  JSON_INDENTS,
  MAX_CHARS,
  YAML_INDENTS,
  jsonToYaml,
  yamlToJson,
} from "../../lib/json-yaml-engine";
import type { ConvResult, Note } from "../../lib/json-yaml-engine";
import { T } from "../../lib/json-yaml-text";

const KEY = "tgp-json-yaml-settings";
const TAB_IDS = ["y2j", "j2y", "guide"];
const SAVE_LIMIT = 20000;

const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 shrink-0 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const RED = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };
const BAR_STYLE = {
  background: "rgba(128,128,128,0.2)",
  backdropFilter: "blur(10px)",
  borderColor: "rgba(128,128,128,0.35)",
};

interface Saved {
  tab: string;
  jsonIndent: string;
  yamlIndent: string;
  sortKeys: boolean;
  yamlIn: string;
  jsonIn: string;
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

function formatNote(n: Note, table: Record<string, (line: number, detail: string) => string>): string {
  const f = table[n.code] ?? T.errors.unknown;
  return f(n.line, n.detail);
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

interface MessagesProps {
  res: ConvResult;
}

function Messages(props: MessagesProps) {
  const res = props.res;
  return (
    <div className="flex flex-col gap-2">
      {res.ok ? null : (
        <div
          className="flex flex-col gap-1 rounded-lg border p-3 text-start text-sm"
          style={res.error.code === "unknown" ? RED : AMBER}
          role="status"
        >
          <span>
            <strong>{T.errorPrefix}</strong> {formatNote(res.error, T.errors)}
          </span>
          <span className="opacity-80">{T.errorNext}</span>
        </div>
      )}
      {res.notes.length > 0 ? (
        <div className="rounded-lg border p-3 text-sm" style={AMBER} role="status">
          <strong>{T.warnTitle}</strong>
          <ul className="mt-1 list-disc ps-5">
            {res.notes.slice(0, 10).map(function (n, i) {
              return (
                <li key={n.code + i} className="text-start">
                  {formatNote(n, T.warnings)}
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
      {res.ok && !res.empty ? (
        <p className="text-start text-xs opacity-70">
          {T.statsLine(res.stats.maps, res.stats.lists, res.stats.values, res.out.length)}
        </p>
      ) : null}
    </div>
  );
}

export default function JsonYamlConverterTool() {
  const [tab, setTab] = useState("y2j");
  const [yamlIn, setYamlIn] = useState("");
  const [jsonIn, setJsonIn] = useState("");
  const [jsonIndent, setJsonIndent] = useState("2");
  const [yamlIndent, setYamlIndent] = useState("2");
  const [sortKeys, setSortKeys] = useState(false);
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
        if (typeof s.jsonIndent === "string" && JSON_INDENTS.includes(s.jsonIndent)) {
          setJsonIndent(s.jsonIndent);
        }
        if (typeof s.yamlIndent === "string" && YAML_INDENTS.includes(s.yamlIndent)) {
          setYamlIndent(s.yamlIndent);
        }
        if (typeof s.sortKeys === "boolean") {
          setSortKeys(s.sortKeys);
        }
        if (typeof s.yamlIn === "string") {
          setYamlIn(s.yamlIn);
        }
        if (typeof s.jsonIn === "string") {
          setJsonIn(s.jsonIn);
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
            jsonIndent: jsonIndent,
            yamlIndent: yamlIndent,
            sortKeys: sortKeys,
            yamlIn: yamlIn.length <= SAVE_LIMIT ? yamlIn : "",
            jsonIn: jsonIn.length <= SAVE_LIMIT ? jsonIn : "",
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
    [loaded, tab, jsonIndent, yamlIndent, sortKeys, yamlIn, jsonIn],
  );

  useEffect(function () {
    return function () {
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
    };
  }, []);

  const y2j = useMemo(
    function () {
      if (tab !== "y2j") {
        return EMPTY_RESULT;
      }
      if (yamlIn.length > MAX_CHARS) {
        return EMPTY_RESULT;
      }
      return yamlToJson(yamlIn, jsonIndent, sortKeys);
    },
    [tab, yamlIn, jsonIndent, sortKeys],
  );

  const j2y = useMemo(
    function () {
      if (tab !== "j2y") {
        return EMPTY_RESULT;
      }
      if (jsonIn.length > MAX_CHARS) {
        return EMPTY_RESULT;
      }
      return jsonToYaml(jsonIn, yamlIndent, sortKeys);
    },
    [tab, jsonIn, yamlIndent, sortKeys],
  );

  const isY2j = tab === "y2j";
  const isGuide = tab === "guide";
  const res = isY2j ? y2j : tab === "j2y" ? j2y : EMPTY_RESULT;
  const inputValue = isY2j ? yamlIn : jsonIn;
  const tooBig = inputValue.length > MAX_CHARS;
  const output = isGuide ? "" : res.out;
  const L = isY2j ? T.y2j : T.j2y;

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
      const blob = new Blob([output], { type: isY2j ? "application/json" : "text/yaml" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = isY2j ? T.fileJson : T.fileYaml;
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
      if (isY2j) {
        setYamlIn(t);
      } else {
        setJsonIn(t);
      }
      flash(T.pasted);
      scrollToResult();
    } catch {
      flash(T.pasteBlocked);
    }
  }

  function loadExample() {
    if (isY2j) {
      setYamlIn(T.exampleYaml);
    } else {
      setJsonIn(T.exampleJson);
    }
    scrollToResult();
  }

  function sendAcross() {
    if (output === "") {
      flash(T.nothingToCopy);
      return;
    }
    if (isY2j) {
      setJsonIn(res.out);
      setTab("j2y");
    } else {
      setYamlIn(res.out);
      setTab("y2j");
    }
    scrollToResult();
  }

  function tryExample(code: string) {
    setYamlIn(code);
    setTab("y2j");
    flash(T.tried);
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
    if (isY2j) {
      setYamlIn("");
      setJsonIndent("2");
    } else if (isGuide) {
      setYamlIn("");
      setJsonIn("");
    } else {
      setJsonIn("");
      setYamlIndent("2");
    }
    setSortKeys(false);
    flash(T.resetDone);
  }

  let headline = T.headlineIdle;
  if (isGuide) {
    headline = T.headlineGuide;
  } else if (tooBig) {
    headline = T.headlineTooBig;
  } else if (inputValue.trim() === "") {
    headline = T.headlineIdle;
  } else if (!res.ok) {
    headline = T.headlineError;
  } else {
    headline = T.headlineOk(res.stats.maps, res.stats.lists, res.stats.values);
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

      {isGuide ? (
        <div className="flex flex-col gap-4">
          <div className="card flex flex-col gap-2 p-4">
            <h2 className="text-base font-semibold">{T.guide.title}</h2>
            <p className="text-start text-sm opacity-80">{T.guide.intro}</p>
          </div>

          {T.guide.items.map(function (it) {
            return (
              <div key={it.title} className="card flex flex-col gap-2 p-4">
                <h3 className="text-sm font-semibold">{it.title}</h3>
                <p className="text-start text-sm opacity-80">{it.note}</p>
                <pre
                  dir="ltr"
                  className="overflow-x-auto whitespace-pre rounded-lg border p-3 text-xs"
                  style={BORDER}
                >
                  {it.code}
                </pre>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  <button
                    type="button"
                    className={"btn-primary " + BTN}
                    onClick={function () {
                      tryExample(it.code);
                    }}
                  >
                    {T.guide.tryIt}
                  </button>
                  <button
                    type="button"
                    className={"btn-secondary " + BTN}
                    style={BORDER}
                    onClick={function () {
                      void copyValue(it.code, T.what.example);
                    }}
                  >
                    {T.guide.copyExample}
                  </button>
                </div>
              </div>
            );
          })}

          <div className="card flex flex-col gap-2 p-4">
            <h3 className="text-sm font-semibold">{T.guide.typesTitle}</h3>
            <ul className="flex flex-col gap-1">
              {T.guide.types.map(function (line) {
                return (
                  <li key={line} className="text-start">
                    <code dir="ltr" className="text-xs">
                      {line}
                    </code>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="card flex flex-col gap-2 p-4">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="jy-in" className="text-sm font-medium">
                {L.inputLabel}
              </label>
              <button type="button" className={"btn-secondary " + BTN} style={BORDER} onClick={loadExample}>
                {T.loadExample}
              </button>
            </div>
            <textarea
              id="jy-in"
              dir="auto"
              rows={9}
              spellCheck={false}
              className="input w-full font-mono text-sm"
              placeholder={L.placeholder}
              value={inputValue}
              onChange={function (e) {
                if (isY2j) {
                  setYamlIn(e.target.value);
                } else {
                  setJsonIn(e.target.value);
                }
              }}
            />
            {tooBig ? (
              <p className="rounded-lg border p-3 text-sm" style={AMBER} role="status">
                {T.tooBig(MAX_CHARS)}
              </p>
            ) : null}
          </div>

          <div className="card flex flex-col gap-3 p-4">
            <ChipRow
              label={L.indentLabel}
              ids={isY2j ? JSON_INDENTS : YAML_INDENTS}
              value={isY2j ? jsonIndent : yamlIndent}
              names={L.indentNames}
              onPick={isY2j ? setJsonIndent : setYamlIndent}
            />
            <label className="flex min-h-11 items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                className="h-5 w-5"
                checked={sortKeys}
                onChange={function (e) {
                  setSortKeys(e.target.checked);
                }}
              />
              <span>{T.sortLabel}</span>
            </label>
            <p className="text-start text-sm opacity-80">{T.sortHelp}</p>
          </div>

          <div ref={resultRef} className="card flex flex-col gap-3 p-4">
            <label htmlFor="jy-out" className="text-sm font-medium">
              {L.outputLabel}
            </label>
            <textarea
              id="jy-out"
              readOnly
              dir="ltr"
              rows={9}
              className="input w-full font-mono text-sm"
              value={res.out}
            />
            <Messages res={res} />
          </div>
        </div>
      )}

      <section className="card p-4" aria-labelledby="jy-limits">
        <h2 id="jy-limits" className="text-base font-semibold">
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
          {isGuide ? (
            <button
              type="button"
              className={"btn-primary " + BTN}
              onClick={function () {
                void copyValue(
                  T.guide.items
                    .map(function (it) {
                      return it.code;
                    })
                    .join("\n\n"),
                  T.what.examples,
                );
              }}
            >
              {T.copyAll}
            </button>
          ) : (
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
                {isY2j ? T.sendToJson2y : T.sendToY2json}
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
