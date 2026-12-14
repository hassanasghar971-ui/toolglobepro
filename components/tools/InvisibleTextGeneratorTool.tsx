"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  CAT_IDS,
  EXAMPLE_TEXT,
  LINE_CHOICES,
  MAX_CHARS,
  PICK_CODES,
  REPEAT_CHOICES,
  TAB_IDS,
  cleanText,
  defaultSettings,
  hex4,
  loadSettings,
  makeBlank,
  markText,
  saveSettings,
  scanText,
} from "../../lib/invisible-text-engine";
import type { Settings } from "../../lib/invisible-text-engine";
import {
  CAT_HINTS,
  CAT_LABELS,
  INVISIBLE_TEXT as T,
  NAMES,
  NOTES,
  TAB_TEXT,
} from "../../lib/invisible-text-text";

const BTN =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const RED = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };
const BLUE = { borderColor: "rgba(59,130,246,0.8)", background: "rgba(59,130,246,0.15)" };
const BAR = { background: "rgba(128,128,128,0.2)", backdropFilter: "blur(10px)" };
const RED_TEXT = { color: "#ef4444" };

function nameOf(code: number): string {
  return NAMES[hex4(code)] ?? T.controlName;
}

function legacyCopy(value: string): boolean {
  try {
    const area = document.createElement("textarea");
    area.value = value;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    area.setSelectionRange(0, value.length);
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

async function copyText(value: string): Promise<boolean> {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    return legacyCopy(value);
  }
  return legacyCopy(value);
}

function saveFile(name: string, content: string) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Btn(props: { label: string; kind?: string; disabled?: boolean; onClick: () => void }) {
  const cls = props.kind === "primary" ? "btn-primary" : props.kind === "ghost" ? "btn-ghost" : "btn-secondary";
  return (
    <button type="button" className={cls + " " + BTN} disabled={props.disabled} onClick={props.onClick}>
      {props.label}
    </button>
  );
}

function Chip(props: { on: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      className="chip min-h-11 shrink-0 whitespace-nowrap"
      aria-pressed={props.on}
      style={props.on ? ACTIVE : BORDER}
      onClick={props.onClick}
    >
      {props.label}
    </button>
  );
}

function Card(props: { title: string; children: ReactNode }) {
  return (
    <section className="card space-y-3 p-4">
      <h2 className="text-base font-semibold">{props.title}</h2>
      {props.children}
    </section>
  );
}

function Note(props: { tone: string; children: ReactNode }) {
  const style =
    props.tone === "amber" ? AMBER : props.tone === "green" ? ACTIVE : props.tone === "red" ? RED : BLUE;
  return (
    <div className="rounded-lg border p-3 text-sm text-start" style={style}>
      {props.children}
    </div>
  );
}

function Stat(props: { value: number; label: string }) {
  return (
    <div className="rounded-lg border p-2 text-center" style={BORDER}>
      <div className="text-lg font-semibold">{props.value}</div>
      <div className="text-xs opacity-70">{props.label}</div>
    </div>
  );
}

export default function InvisibleTextGeneratorTool() {
  const [settings, setSettings] = useState(() => defaultSettings());
  const [loaded, setLoaded] = useState(false);
  const [text, setText] = useState("");
  const [testText, setTestText] = useState("");
  const [notice, setNotice] = useState({ text: "", bad: false });
  const [armed, setArmed] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);
  const resultRef = useRef(null as unknown as HTMLDivElement);

  useEffect(() => {
    setSettings(loadSettings());
    setLoaded(true);
    setCanShare(typeof navigator.share === "function");
    return () => {
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    const id = window.setTimeout(() => saveSettings(settings), 300);
    return () => window.clearTimeout(id);
  }, [loaded, settings]);

  const patch = (p: Partial<Settings>) => setSettings((s) => ({ ...s, ...p }));

  const toggleRemove = (cat: string) => {
    setSettings((s) => ({ ...s, remove: { ...s.remove, [cat]: s.remove[cat] !== true } }));
  };

  const flash = (message: string, bad?: boolean) => {
    setNotice({ text: message, bad: bad === true });
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice({ text: "", bad: false }), 4200);
  };

  const makeText = useMemo(
    () => makeBlank(settings.code, settings.repeat, settings.lines),
    [settings.code, settings.repeat, settings.lines],
  );
  const makeTags = useMemo(() => {
    const tags = markText(makeText);
    return tags.length > 160 ? tags.slice(0, 160) + "..." : tags;
  }, [makeText]);
  const scan = useMemo(() => scanText(text), [text]);
  const testScan = useMemo(() => scanText(testText), [testText]);
  const cleaned = useMemo(() => cleanText(text, settings.remove), [text, settings.remove]);
  const marked = useMemo(() => (scan.hidden > 0 ? markText(text) : ""), [text, scan.hidden]);
  const report = useMemo(() => {
    if (scan.total === 0) return "";
    const rows = scan.found.map(
      (f) => "U+" + hex4(f.code) + " " + nameOf(f.code) + ": " + f.count + " (" + T.rowWhere(f.line, f.col) + ")",
    );
    return [
      T.reportTitle,
      T.statChars + ": " + scan.total,
      T.statVisible + ": " + scan.visible,
      T.statHidden + ": " + scan.hidden,
    ]
      .concat(rows)
      .join("\n");
  }, [scan]);

  const scrollToResult = () => {
    window.setTimeout(() => {
      if (resultRef.current) {
        resultRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 80);
  };

  const doCopy = (value: string, okMessage: string) => {
    if (value === "") {
      flash(T.nothingToCopy, true);
      return;
    }
    void copyText(value).then((ok) => {
      flash(ok ? okMessage : T.copyFailed, !ok);
    });
  };

  const doPaste = (toTest: boolean) => {
    const clip = navigator.clipboard;
    if (!clip) {
      flash(T.pasteFailed, true);
      return;
    }
    if (typeof clip.readText !== "function") {
      flash(T.pasteFailed, true);
      return;
    }
    clip.readText().then(
      (value) => {
        if (value === "") {
          flash(T.pasteEmpty, true);
          return;
        }
        const cut = value.slice(0, MAX_CHARS);
        if (toTest) {
          setTestText(cut);
        } else {
          setText(cut);
          scrollToResult();
        }
        flash(value.length > MAX_CHARS ? T.tooLong(MAX_CHARS) : T.pasted, value.length > MAX_CHARS);
      },
      () => {
        flash(T.pasteFailed, true);
      },
    );
  };

  const doShare = (value: string) => {
    if (value === "") {
      flash(T.nothingToCopy, true);
      return;
    }
    navigator.share({ text: value }).then(
      () => {
        flash(T.shared, false);
      },
      () => {
        return;
      },
    );
  };

  const onTextChange = (value: string) => {
    if (value.length > MAX_CHARS) {
      setText(value.slice(0, MAX_CHARS));
      flash(T.tooLong(MAX_CHARS), true);
      return;
    }
    setText(value);
  };

  const onTestChange = (value: string) => {
    setTestText(value.slice(0, MAX_CHARS));
  };

  const loadExample = () => {
    patch({ tab: "scan" });
    setText(EXAMPLE_TEXT);
    flash(T.exampleLoaded, false);
    scrollToResult();
  };

  const doDownload = () => {
    if (cleaned.text === "") {
      flash(T.nothingToCopy, true);
      return;
    }
    saveFile("clean-text.txt", cleaned.text);
    flash(T.downloaded, false);
  };

  const resetAll = () => {
    if (!armed) {
      setArmed(true);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => setArmed(false), 5000);
      flash(T.resetAsk, false);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    setSettings(defaultSettings());
    setText("");
    setTestText("");
    flash(T.resetDone, false);
  };

  const headline =
    settings.tab === "make"
      ? T.headlineMake(makeText.length, hex4(settings.code))
      : text === ""
        ? T.headlineScanEmpty
        : T.headlineScan(scan.hidden, scan.total);

  const lineCount = settings.lines;

  return (
    <div className="space-y-4">
      <p className="text-sm text-start opacity-90">{T.lead}</p>

      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Tool sections">
        {TAB_IDS.map((id) => (
          <Chip key={id} on={settings.tab === id} label={TAB_TEXT[id] ?? id} onClick={() => patch({ tab: id })} />
        ))}
      </div>

      {settings.tab === "make" ? (
        <div className="space-y-4">
          <Card title={T.pickTitle}>
            <div className="flex flex-wrap gap-2">
              {PICK_CODES.map((code) => (
                <Chip
                  key={code}
                  on={settings.code === code}
                  label={"U+" + hex4(code) + " " + nameOf(code)}
                  onClick={() => patch({ code })}
                />
              ))}
            </div>
            <p className="text-sm text-start opacity-80">{NOTES[hex4(settings.code)] ?? ""}</p>
          </Card>

          <Card title={T.amountTitle}>
            <p className="text-sm font-medium">{T.repeatLabel}</p>
            <div className="flex flex-wrap gap-2">
              {REPEAT_CHOICES.map((n) => (
                <Chip key={n} on={settings.repeat === n} label={String(n)} onClick={() => patch({ repeat: n })} />
              ))}
            </div>
            <p className="text-sm font-medium">{T.linesLabel}</p>
            <div className="flex flex-wrap gap-2">
              {LINE_CHOICES.map((n) => (
                <Chip key={n} on={settings.lines === n} label={String(n)} onClick={() => patch({ lines: n })} />
              ))}
            </div>
          </Card>

          <Card title={T.previewTitle}>
            <p className="text-sm text-start opacity-80">{T.previewNote}</p>
            <p
              dir="ltr"
              className="whitespace-pre-wrap break-all rounded-lg border p-3 font-mono text-sm text-start"
              style={BORDER}
            >
              {makeTags}
            </p>
            <p className="text-xs text-start opacity-80">
              {T.previewLine(settings.repeat, lineCount, hex4(settings.code), nameOf(settings.code))}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Stat value={makeText.length} label={T.statChars} />
              <Stat value={lineCount} label={T.statLines} />
            </div>
          </Card>

          <Card title={T.testTitle}>
            <p className="text-sm text-start opacity-80">{T.testHint}</p>
            <textarea
              className="input min-h-24 w-full"
              dir="auto"
              rows={3}
              value={testText}
              placeholder={T.testPlaceholder}
              aria-label={T.testTitle}
              onChange={(e) => onTestChange(e.target.value)}
            />
            <div className="grid grid-cols-3 gap-2">
              <Stat value={testScan.total} label={T.statChars} />
              <Stat value={testScan.visible} label={T.statVisible} />
              <Stat value={testScan.hidden} label={T.statHidden} />
            </div>
            {testText !== "" ? (
              testScan.hidden > 0 ? (
                <Note tone="green">{T.testHit(testScan.hidden)}</Note>
              ) : (
                <Note tone="amber">{T.testMiss}</Note>
              )
            ) : null}
            <div className="flex gap-2 overflow-x-auto pb-1">
              <Btn kind="ghost" label={T.btnClearTest} onClick={() => setTestText("")} />
            </div>
          </Card>
        </div>
      ) : (
        <div className="space-y-4">
          <Card title={T.scanTitle}>
            <textarea
              className="input min-h-36 w-full"
              dir="auto"
              rows={6}
              value={text}
              placeholder={T.scanPlaceholder}
              aria-label={T.scanTitle}
              onChange={(e) => onTextChange(e.target.value)}
            />
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Stat value={scan.total} label={T.statChars} />
              <Stat value={scan.visible} label={T.statVisible} />
              <Stat value={scan.plain} label={T.statPlain} />
              <Stat value={scan.hidden} label={T.statHidden} />
            </div>
          </Card>

          <div ref={resultRef} className="space-y-4">
            {text === "" ? <Note tone="blue">{T.scanEmpty}</Note> : null}

            {text !== "" && scan.visible === 0 ? <Note tone="amber">{T.looksBlank(scan.total)}</Note> : null}

            {text !== "" && scan.hidden === 0 ? <Note tone="green">{T.noneFound}</Note> : null}

            {scan.hidden > 0 ? (
              <Card title={T.foundTitle}>
                <ul className="space-y-2">
                  {scan.found.map((f) => (
                    <li key={f.code} className="rounded-lg border p-3 text-sm text-start" style={BORDER}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium" dir="ltr">
                          {"U+" + hex4(f.code)}
                        </span>
                        <span>{T.rowCount(f.count)}</span>
                      </div>
                      <div>{nameOf(f.code)}</div>
                      <div className="text-xs opacity-70">
                        {(CAT_LABELS[f.cat] ?? f.cat) + " - " + T.rowWhere(f.line, f.col)}
                      </div>
                    </li>
                  ))}
                </ul>
              </Card>
            ) : null}

            {scan.hidden > 0 ? (
              <Card title={T.markedTitle}>
                <textarea
                  className="input min-h-24 w-full font-mono text-sm"
                  dir="auto"
                  rows={4}
                  readOnly
                  value={marked}
                  aria-label={T.markedTitle}
                />
                <div className="flex gap-2 overflow-x-auto pb-1">
                  <Btn label={T.btnCopyMarked} onClick={() => doCopy(marked, T.copiedMarked)} />
                </div>
              </Card>
            ) : null}

            <Card title={T.chooseTitle}>
              <div className="space-y-2">
                {CAT_IDS.map((cat) => (
                  <label
                    key={cat}
                    className="flex min-h-11 items-start gap-3 rounded-lg border p-3 text-sm text-start"
                    style={settings.remove[cat] === true ? ACTIVE : BORDER}
                  >
                    <input
                      type="checkbox"
                      className="mt-1 h-5 w-5 shrink-0"
                      checked={settings.remove[cat] === true}
                      onChange={() => toggleRemove(cat)}
                    />
                    <span>
                      <span className="block font-medium">{CAT_LABELS[cat] ?? cat}</span>
                      <span className="block text-xs opacity-80">{CAT_HINTS[cat] ?? ""}</span>
                    </span>
                  </label>
                ))}
              </div>
            </Card>

            {text !== "" ? (
              <Card title={T.cleanedTitle}>
                <textarea
                  className="input min-h-24 w-full"
                  dir="auto"
                  rows={4}
                  readOnly
                  value={cleaned.text}
                  aria-label={T.cleanedTitle}
                />
                <p className="text-sm text-start opacity-80">
                  {cleaned.removed + cleaned.replaced === 0
                    ? T.noChange
                    : T.cleanedStats(cleaned.removed, cleaned.replaced, Array.from(cleaned.text).length)}
                </p>
              </Card>
            ) : null}
          </div>
        </div>
      )}

      <Card title={T.limitsTitle}>
        <ul className="list-disc space-y-1 ps-5 text-sm text-start opacity-90">
          {T.limits.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </Card>

      <div className="sticky bottom-0 z-10 space-y-2 rounded-xl border p-2" style={{ ...BAR, ...BORDER }}>
        <p className="px-1 text-sm font-medium">{headline}</p>
        <p
          role="status"
          aria-live="polite"
          className="min-h-5 px-1 text-xs"
          style={notice.bad ? RED_TEXT : undefined}
        >
          {notice.text}
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {settings.tab === "make" ? (
            <>
              <Btn kind="primary" label={T.btnCopyBlank} onClick={() => doCopy(makeText, T.copiedBlank(makeText.length))} />
              <Btn
                label={T.btnCopyChar}
                onClick={() => doCopy(String.fromCodePoint(settings.code), T.charCopied(hex4(settings.code)))}
              />
              <Btn kind="ghost" label={T.btnPasteTest} onClick={() => doPaste(true)} />
              {canShare ? <Btn kind="ghost" label={T.btnShare} onClick={() => doShare(makeText)} /> : null}
              <Btn kind="ghost" label={armed ? T.btnResetAsk : T.btnReset} onClick={resetAll} />
            </>
          ) : (
            <>
              <Btn kind="primary" label={T.btnCopyClean} onClick={() => doCopy(cleaned.text, T.copiedClean)} />
              <Btn label={T.btnCopyReport} onClick={() => doCopy(report, T.copiedReport)} />
              <Btn label={T.btnDownload} onClick={doDownload} />
              <Btn kind="ghost" label={T.btnPaste} onClick={() => doPaste(false)} />
              <Btn kind="ghost" label={T.btnExample} onClick={loadExample} />
              <Btn
                kind="ghost"
                label={T.btnClear}
                onClick={() => {
                  setText("");
                  flash(T.cleared, false);
                }}
              />
              {canShare ? <Btn kind="ghost" label={T.btnShare} onClick={() => doShare(cleaned.text)} /> : null}
              <Btn kind="ghost" label={armed ? T.btnResetAsk : T.btnReset} onClick={resetAll} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
