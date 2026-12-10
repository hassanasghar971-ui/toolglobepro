"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CARD_LIMIT,
  CASE_STYLES,
  CURRENCIES,
  DEFAULT_OPTIONS,
  EXAMPLE_TEXT,
  FORMATS,
  MAX_CHARS,
  MAX_FILE_BYTES,
  MAX_LINES,
  MODES,
  SETTINGS_KEY,
  SYSTEMS,
  buildCsv,
  convertAll,
  formatNumber,
  joinOutput,
  mergeOptions,
} from "../../lib/number-words-engine";
import type { Choice, WordOptions } from "../../lib/number-words-engine";

const ICON_COPY = "M9 9h10v10H9z M5 15V5h10";
const ICON_DOWNLOAD = "M12 4v11 M7 11l5 5 5-5 M5 20h14";
const ICON_UPLOAD = "M12 16V5 M7 9l5-5 5 5 M5 20h14";
const ICON_TRASH = "M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13";
const ICON_PASTE = "M9 4h6v3H9z M7 6H5v14h14V6h-2";
const ICON_SHARE = "M12 16V4 M8 8l4-4 4 4 M5 12v8h14v-8";
const ICON_SPARK = "M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z";
const ICON_REFRESH = "M20 11a8 8 0 0 0-14-4 M4 4v4h4 M4 13a8 8 0 0 0 14 4 M20 20v-4h-4";
const ICON_TABLE = "M4 5h16v14H4z M4 11h16 M10 5v14";

const BTN =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const amberStyle = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const redStyle = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };
const preWrap = { whiteSpace: "pre-wrap" as const, overflowWrap: "anywhere" as const };

function Svg(props: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={props.d} />
    </svg>
  );
}

function Btn(props: { label: string; icon: string; kind: string; disabled?: boolean; onClick: () => void }) {
  const cls = props.kind === "primary" ? "btn-primary" : props.kind === "ghost" ? "btn-ghost" : "btn-secondary";
  return (
    <button type="button" className={BTN + " " + cls} disabled={props.disabled === true} onClick={props.onClick}>
      <Svg d={props.icon} />
      <span>{props.label}</span>
    </button>
  );
}

function Chip(props: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button type="button" className="chip min-h-11" aria-pressed={props.active} style={props.active ? activeStyle : borderStyle} onClick={props.onClick}>
      {props.label}
    </button>
  );
}

function ChoiceRow(props: { label: string; choices: Choice[]; value: string; onPick: (key: string) => void }) {
  return (
    <div className="space-y-1">
      <div className="text-sm font-semibold">{props.label}</div>
      <div className="flex flex-wrap gap-2">
        {props.choices.map((c) => (
          <Chip key={c.key} label={c.label} active={props.value === c.key} onClick={() => props.onPick(c.key)} />
        ))}
      </div>
    </div>
  );
}

function Stat(props: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-3" style={borderStyle}>
      <div className="text-xs opacity-70">{props.label}</div>
      <div className="text-lg font-semibold">{props.value}</div>
    </div>
  );
}

function pause(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    window.setTimeout(() => {
      resolve();
    }, ms);
  });
}

function readWithReader(file: File): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve(typeof reader.result === "string" ? reader.result : "");
    };
    reader.onerror = () => {
      reject(new Error("read failed"));
    };
    reader.readAsText(file);
  });
}

async function readTextFile(file: File): Promise<string> {
  const waits = [0, 300, 900];
  for (let pass = 0; pass < waits.length; pass += 1) {
    await pause(waits[pass] ?? 0);
    try {
      const direct = await file.text();
      return direct;
    } catch {
      /* try the reader next */
    }
    try {
      const viaReader = await readWithReader(file);
      return viaReader;
    } catch {
      /* wait and retry */
    }
  }
  throw new Error("The file could not be read.");
}

async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    /* fall back below */
  }
  try {
    const box = document.createElement("textarea");
    box.value = value;
    box.setAttribute("readonly", "");
    box.style.position = "fixed";
    box.style.opacity = "0";
    document.body.appendChild(box);
    box.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(box);
    return ok;
  } catch {
    return false;
  }
}

function saveBlob(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 2000);
}

export default function NumberToWordsTool() {
  const [text, setText] = useState("");
  const [options, setOptions] = useState(DEFAULT_OPTIONS);
  const [loaded, setLoaded] = useState(false);
  const [shown, setShown] = useState(CARD_LIMIT);
  const [notice, setNotice] = useState({ text: "", bad: false });
  const [readError, setReadError] = useState(false);
  const [fileKey, setFileKey] = useState(0);
  const [armed, setArmed] = useState(false);
  const [canShare, setCanShare] = useState(false);

  const fileRef = useRef(null as unknown as HTMLInputElement);
  const resultRef = useRef(null as unknown as HTMLDivElement);
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);

  const batch = useMemo(() => convertAll(text, options), [text, options]);
  const outputText = useMemo(() => joinOutput(batch.lines, options.format), [batch, options.format]);
  const pairText = useMemo(() => joinOutput(batch.lines, "pair"), [batch]);
  const canAct = batch.good > 0 && batch.error === "";

  function flash(message: string, bad?: boolean) {
    setNotice({ text: message, bad: bad === true });
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => {
      setNotice({ text: "", bad: false });
    }, 4200);
  }

  function setOpt(patch: Partial<WordOptions>) {
    setOptions((prev) => ({ ...prev, ...patch }));
  }

  function scrollToResult() {
    window.setTimeout(() => {
      const el = resultRef.current;
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 300);
  }

  function replaceText(next: string) {
    setText(next);
    setShown(CARD_LIMIT);
  }

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SETTINGS_KEY);
      if (raw) setOptions(mergeOptions(JSON.parse(raw)));
    } catch {
      /* ignore broken saved settings */
    }
    setCanShare(typeof navigator.share === "function");
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(options));
    } catch {
      /* storage may be blocked */
    }
    return undefined;
  }, [loaded, options]);

  useEffect(() => {
    return () => {
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
    };
  }, []);

  function loadExample() {
    replaceText(EXAMPLE_TEXT);
    flash("Example loaded.");
    scrollToResult();
  }

  async function pasteText() {
    try {
      const value = await navigator.clipboard.readText();
      if (value === "") {
        flash("The clipboard is empty.", true);
        return;
      }
      if (value.length > MAX_CHARS) {
        flash("That text has " + formatNumber(value.length) + " characters. The limit is " + formatNumber(MAX_CHARS) + ".", true);
        return;
      }
      replaceText(value);
      flash("Pasted from the clipboard.");
      scrollToResult();
    } catch {
      flash("Your browser did not allow reading the clipboard. Long-press in the box and choose Paste.", true);
    }
  }

  async function loadFile(file: File) {
    setReadError(false);
    if (file.size > MAX_FILE_BYTES) {
      flash("That file is " + (file.size / 1048576).toFixed(1) + " MB. Text files up to 1 MB can be opened.", true);
      return;
    }
    try {
      const value = await readTextFile(file);
      if (value.length > MAX_CHARS) {
        flash("That file has " + formatNumber(value.length) + " characters. The limit is " + formatNumber(MAX_CHARS) + ".", true);
        return;
      }
      if (value.indexOf("\u0000") !== -1) {
        flash("That looks like a binary file, not text.", true);
        return;
      }
      replaceText(value);
      flash("Opened " + file.name + ".");
      scrollToResult();
    } catch {
      setReadError(true);
    }
  }

  async function doCopy(value: string, label: string) {
    if (value === "") {
      flash("Nothing to copy yet.", true);
      return;
    }
    const ok = await copyText(value);
    flash(ok ? label + " copied." : "Copy was blocked by the browser. Select the text and copy it by hand.", !ok);
  }

  function downloadTxt() {
    saveBlob("numbers-in-words.txt", new Blob([outputText], { type: "text/plain;charset=utf-8" }));
    flash("Saved numbers-in-words.txt.");
  }

  function downloadCsv() {
    saveBlob("numbers-in-words.csv", new Blob([buildCsv(batch.lines)], { type: "text/csv;charset=utf-8" }));
    flash("Saved numbers-in-words.csv.");
  }

  async function shareResult() {
    try {
      await navigator.share({ title: "Numbers in words", text: outputText.slice(0, 20000) });
    } catch {
      /* cancelled */
    }
  }

  function resetAll() {
    if (!armed) {
      setArmed(true);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => {
        setArmed(false);
      }, 5000);
      flash("Tap Reset everything again within 5 seconds to confirm.");
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    replaceText("");
    setOptions({ ...DEFAULT_OPTIONS });
    flash("Everything was reset.");
  }

  const currencyChoices = CURRENCIES.map((c) => ({ key: c.key, label: c.label }));
  const visible = batch.lines.slice(0, shown);
  const moreCount = batch.lines.length - visible.length;

  return (
    <div className="space-y-4">
      <section
        className="card space-y-3 p-4"
        onDragOver={(event) => {
          event.preventDefault();
        }}
        onDrop={(event) => {
          event.preventDefault();
          const f = event.dataTransfer.files[0];
          if (f) {
            void loadFile(f);
          }
        }}
      >
        <h2 className="text-base font-semibold">1. Your number</h2>
        <p className="text-sm opacity-80">Type one number, or paste a list with one number per line. Commas, spaces and currency signs are ignored.</p>
        <textarea
          className="input w-full font-mono text-base"
          rows={5}
          value={text}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          placeholder="For example 1250.50"
          aria-label="Numbers to turn into words"
          onChange={(event) => replaceText(event.target.value)}
        />
        <div className="text-xs opacity-70">{formatNumber(text.length) + " of " + formatNumber(MAX_CHARS) + " characters"}</div>
        <div className="flex flex-wrap gap-2">
          <Btn label="Paste" icon={ICON_PASTE} kind="secondary" onClick={() => void pasteText()} />
          <Btn label="Open file" icon={ICON_UPLOAD} kind="secondary" onClick={() => fileRef.current.click()} />
          <Btn label="Load example" icon={ICON_SPARK} kind="primary" onClick={loadExample} />
          <Btn label="Clear" icon={ICON_TRASH} kind="ghost" disabled={text === ""} onClick={() => replaceText("")} />
        </div>
        <input
          key={fileKey}
          ref={fileRef}
          type="file"
          className="sr-only"
          accept=".txt,.csv,.tsv,.log,text/plain"
          aria-label="Open a text file"
          onChange={(event) => {
            const f = event.target.files ? event.target.files[0] : undefined;
            if (f) {
              void loadFile(f);
            }
            setFileKey((k) => k + 1);
          }}
        />
        {readError ? (
          <div role="alert" className="space-y-2 rounded-lg border p-3 text-sm" style={redStyle}>
            <div>That file could not be read. This sometimes happens with files from cloud apps on Android. Refresh the page and pick the file again.</div>
            <Btn label="Refresh page" icon={ICON_REFRESH} kind="secondary" onClick={() => window.location.reload()} />
          </div>
        ) : null}
      </section>

      <section className="card space-y-4 p-4">
        <h2 className="text-base font-semibold">2. Choose the style</h2>
        <ChoiceRow label="What do you want?" choices={MODES} value={options.mode} onPick={(key) => setOpt({ mode: key })} />
        {options.mode === "ordinal" ? (
          <p className="text-sm opacity-80">Ordinals always use the international system.</p>
        ) : (
          <ChoiceRow label="Number system" choices={SYSTEMS} value={options.system} onPick={(key) => setOpt({ system: key })} />
        )}
        {options.mode === "money" ? (
          <ChoiceRow label="Currency" choices={currencyChoices} value={options.currency} onPick={(key) => setOpt({ currency: key })} />
        ) : null}
        <div className="space-y-1">
          <div className="text-sm font-semibold">Wording</div>
          <div className="flex flex-wrap gap-2">
            <Chip label={"Say \"and\" (one hundred and five)"} active={options.useAnd} onClick={() => setOpt({ useAnd: !options.useAnd })} />
            <Chip label="Hyphens (twenty-one)" active={options.hyphen} onClick={() => setOpt({ hyphen: !options.hyphen })} />
            {options.mode === "money" ? (
              <Chip label={"Add \"only\" at the end"} active={options.only} onClick={() => setOpt({ only: !options.only })} />
            ) : null}
            {options.mode === "money" ? (
              <Chip label="Currency name first" active={options.nameFirst} onClick={() => setOpt({ nameFirst: !options.nameFirst })} />
            ) : null}
          </div>
        </div>
        <ChoiceRow label="Letter case" choices={CASE_STYLES} value={options.caseStyle} onPick={(key) => setOpt({ caseStyle: key })} />
        <ChoiceRow label="When you copy a list" choices={FORMATS} value={options.format} onPick={(key) => setOpt({ format: key })} />
      </section>

      <section ref={resultRef} className="card space-y-3 p-4">
        <h2 className="text-base font-semibold">3. In words</h2>
        {batch.error !== "" ? (
          <div role="alert" className="rounded-lg border p-3 text-sm" style={amberStyle}>{batch.error}</div>
        ) : null}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat label="Numbers" value={formatNumber(batch.lines.length)} />
          <Stat label="Converted" value={formatNumber(batch.good)} />
          <Stat label="Not numbers" value={formatNumber(batch.bad)} />
          <Stat label="Characters in result" value={formatNumber(canAct ? outputText.length : 0)} />
        </div>
        {batch.lines.length === 0 && batch.error === "" ? (
          <div className="rounded-lg border p-4 text-sm opacity-70" style={borderStyle}>Your number in words will appear here. Tap Load example to see it.</div>
        ) : null}
        <div className="space-y-2" aria-live="polite">
          {visible.map((line, index) => (
            <div key={index} className="space-y-2 rounded-lg border p-3" style={line.ok ? borderStyle : amberStyle}>
              {line.ok ? (
                <div className="space-y-2">
                  <div className="font-mono text-xs opacity-70">{line.display}</div>
                  <div className="text-lg font-semibold" style={preWrap}>{line.words}</div>
                  {line.note !== "" ? <div className="text-xs opacity-80">{line.note}</div> : null}
                  <Btn label="Copy" icon={ICON_COPY} kind="secondary" onClick={() => void doCopy(line.words, "Words")} />
                </div>
              ) : (
                <div className="space-y-1">
                  <div className="font-mono text-sm" style={preWrap}>{line.raw}</div>
                  <div className="text-sm">{line.error}</div>
                </div>
              )}
            </div>
          ))}
        </div>
        {moreCount > 0 ? (
          <Btn label={"Show " + Math.min(100, moreCount) + " more (" + formatNumber(moreCount) + " hidden)"} icon={ICON_TABLE} kind="secondary" onClick={() => setShown(shown + 100)} />
        ) : null}
      </section>

      <section className="card space-y-2 p-4">
        <h2 className="text-base font-semibold">What this tool can do, and its limits</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>{"Up to " + formatNumber(MAX_LINES) + " numbers at a time and " + formatNumber(MAX_CHARS) + " characters. Text files up to 1 MB."}</li>
          <li>International numbers read up to 36 digits (decillions). Lakh and crore read up to 19 digits.</li>
          <li>Decimals in Number mode are read digit by digit, up to 30 places. In Money mode they are rounded to two places.</li>
          <li>The words are in English only. Urdu and Arabic digits are understood as input, but there are no Urdu words.</li>
          <li>Ordinals need a whole number of zero or more. Scientific notation such as 1e5 is not accepted.</li>
          <li>Banks and offices can have their own rules for wording. For a legal document, check the result against your own format.</li>
          <li>Your numbers are never uploaded or saved. Only your style choices are remembered in this browser.</li>
        </ul>
        <Btn label={armed ? "Tap again to confirm" : "Reset everything"} icon={ICON_TRASH} kind="ghost" onClick={resetAll} />
      </section>

      <div className="sticky bottom-0 z-10 space-y-2 rounded-xl border p-2" style={{ ...borderStyle, background: "rgba(128,128,128,0.2)", backdropFilter: "blur(10px)" }}>
        {notice.text !== "" ? (
          <div role="status" aria-live="polite" className="rounded-lg border p-2 text-sm" style={notice.bad ? amberStyle : activeStyle}>{notice.text}</div>
        ) : null}
        <div className="flex gap-2 overflow-x-auto">
          <Btn label="Copy result" icon={ICON_COPY} kind="primary" disabled={!canAct} onClick={() => void doCopy(outputText, "Result")} />
          <Btn label="Copy with numbers" icon={ICON_COPY} kind="secondary" disabled={!canAct} onClick={() => void doCopy(pairText, "Result with numbers")} />
          <Btn label="Download .txt" icon={ICON_DOWNLOAD} kind="secondary" disabled={!canAct} onClick={downloadTxt} />
          <Btn label="Download CSV" icon={ICON_TABLE} kind="secondary" disabled={!canAct} onClick={downloadCsv} />
          {canShare ? <Btn label="Share" icon={ICON_SHARE} kind="secondary" disabled={!canAct} onClick={() => void shareResult()} /> : null}
        </div>
      </div>
    </div>
  );
}
