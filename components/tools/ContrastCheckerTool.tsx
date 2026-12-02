"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  EXAMPLE_PAIRS,
  EXAMPLE_PALETTE,
  MAX_PALETTE,
  SETTINGS_KEY,
  checkPalette,
  evaluate,
  parseColor,
  suggestForeground,
  toCss,
  toHex,
  toHslString,
  toJson,
  toPaletteCsv,
  toPaletteTsv,
  toReport,
  toRgbString,
} from "../../lib/contrast-engine";

type Saved = { fg?: string; bg?: string };
type DropperCtor = new () => { open: () => Promise<{ sRGBHex: string }> };

const DEFAULT_FG = "#767676";
const DEFAULT_BG = "#ffffff";

const ICON_COPY = "M9 9h11v11H9z M5 15H4V4h11v1";
const ICON_DOWNLOAD = "M12 3v12 M7 10l5 5 5-5 M5 21h14";
const ICON_SHARE = "M4 12v7h16v-7 M12 16V4 M7 9l5-5 5 5";
const ICON_RESET = "M3 12a9 9 0 1 0 3-6.7 M3 4v5h5";
const ICON_PASTE = "M9 4h6v3H9z M7 5H5v16h14V5h-2";
const ICON_SWAP = "M7 4v16 M3 8l4-4 4 4 M17 20V4 M13 16l4 4 4-4";

function Svg(props: { d: string }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={props.d} />
    </svg>
  );
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the legacy path */
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

function saveBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function ColorField(props: {
  id: string;
  label: string;
  text: string;
  hex: string;
  error: string;
  rgbText: string;
  hslText: string;
  canPick: boolean;
  onText: (value: string) => void;
  onPick: () => void;
}) {
  return (
    <div>
      <label htmlFor={props.id} className="block text-sm font-medium mb-1">
        {props.label}
      </label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={props.label + " picker"}
          value={props.hex}
          onChange={(e) => props.onText(e.target.value)}
          className="h-10 w-12 shrink-0 cursor-pointer rounded border"
          style={{ borderColor: "rgba(128,128,128,0.35)" }}
        />
        <input
          id={props.id}
          className="input font-mono"
          value={props.text}
          maxLength={40}
          onChange={(e) => props.onText(e.target.value)}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
        />
        {props.canPick ? (
          <button type="button" className="btn-ghost text-sm" onClick={props.onPick}>
            Eyedropper
          </button>
        ) : null}
      </div>
      {props.error !== "" ? (
        <p className="text-sm text-red-600 mt-1">{props.error}</p>
      ) : (
        <p className="text-xs opacity-70 mt-1 font-mono">
          {props.rgbText} / {props.hslText}
        </p>
      )}
    </div>
  );
}

export default function ContrastCheckerTool() {
  const [fgText, setFgText] = useState(DEFAULT_FG);
  const [bgText, setBgText] = useState(DEFAULT_BG);
  const [palette, setPalette] = useState("");
  const [notice, setNotice] = useState("");
  const [canShare, setCanShare] = useState(false);
  const [canPick, setCanPick] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const timer = useRef(0);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const data = JSON.parse(raw) as Saved;
        if (typeof data.fg === "string") {
          setFgText(data.fg.slice(0, 40));
        }
        if (typeof data.bg === "string") {
          setBgText(data.bg.slice(0, 40));
        }
      }
    } catch {
      /* ignore broken saved settings */
    }
    setCanShare("share" in navigator);
    setCanPick("EyeDropper" in window);
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) {
      return undefined;
    }
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ fg: fgText, bg: bgText }));
    } catch {
      /* storage may be blocked */
    }
    return undefined;
  }, [loaded, fgText, bgText]);

  useEffect(() => {
    return () => window.clearTimeout(timer.current);
  }, []);

  const fg = useMemo(() => parseColor(fgText), [fgText]);
  const bg = useMemo(() => parseColor(bgText), [bgText]);
  const ready = fg.ok && bg.ok;
  const ev = useMemo(() => evaluate(fg.rgb, bg.rgb), [fg, bg]);
  const fgHex = toHex(fg.rgb);
  const bgHex = toHex(bg.rgb);

  const sugAA = useMemo(
    () => (ready && ev.ratio < 4.5 ? suggestForeground(fg.rgb, bg.rgb, 4.5) : ""),
    [ready, ev, fg, bg],
  );
  const sugAAA = useMemo(
    () => (ready && ev.ratio < 7 ? suggestForeground(fg.rgb, bg.rgb, 7) : ""),
    [ready, ev, fg, bg],
  );

  const paletteRows = useMemo(
    () => (bg.ok ? checkPalette(palette, bg.rgb) : []),
    [palette, bg],
  );
  const paletteValid = paletteRows.filter((r) => r.error === "");

  function flash(message: string) {
    setNotice(message);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNotice(""), 2200);
  }

  async function doCopy(text: string, label: string) {
    if (text === "") {
      flash("Nothing to copy yet.");
      return;
    }
    const ok = await copyText(text);
    flash(ok ? label + " copied" : "Copy failed. Select the text and copy it by hand.");
  }

  function doDownload(filename: string, text: string, mime: string) {
    if (text === "") {
      flash("Nothing to download yet.");
      return;
    }
    const withBom = mime.startsWith("text/csv") ? "\uFEFF" + text : text;
    saveBlob(filename, new Blob([withBom], { type: mime }));
    flash(filename + " downloaded");
  }

  function downloadPng() {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 630;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      flash("Your browser could not create the image.");
      return;
    }
    const family = "Arial, Helvetica, sans-serif";
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 1200, 630);
    ctx.fillStyle = fgHex;
    ctx.font = "bold 200px " + family;
    ctx.fillText("Aa", 80, 300);
    ctx.font = "bold 52px " + family;
    ctx.fillText("Contrast ratio " + ev.shown + ":1", 80, 410);
    ctx.font = "34px " + family;
    ctx.fillText(fgHex + " on " + bgHex, 80, 470);
    ctx.fillText("AA normal text: " + (ev.ratio >= 4.5 ? "Pass" : "Fail"), 80, 520);
    ctx.fillText("AAA normal text: " + (ev.ratio >= 7 ? "Pass" : "Fail"), 80, 570);
    canvas.toBlob((blob) => {
      if (!blob) {
        flash("Could not create the PNG.");
        return;
      }
      saveBlob("contrast-preview.png", blob);
      flash("contrast-preview.png downloaded");
    }, "image/png");
  }

  async function doShare() {
    try {
      await navigator.share({
        title: "Colour contrast result",
        text: toReport(fgHex, bgHex, ev),
      });
    } catch {
      /* share sheet was closed */
    }
  }

  async function doPick(which: string) {
    try {
      const Ctor = (window as unknown as { EyeDropper?: DropperCtor }).EyeDropper;
      if (!Ctor) {
        return;
      }
      const picked = await new Ctor().open();
      if (which === "fg") {
        setFgText(picked.sRGBHex);
      } else {
        setBgText(picked.sRGBHex);
      }
    } catch {
      /* eyedropper was cancelled */
    }
  }

  async function doPastePalette() {
    try {
      const text = await navigator.clipboard.readText();
      if (text.trim() === "") {
        flash("Clipboard is empty.");
        return;
      }
      setPalette((prev) =>
        (prev.trim() === "" ? text : prev.replace(/\s+$/, "") + "\n" + text).slice(0, 20000),
      );
    } catch {
      flash("Clipboard access was blocked. Paste into the box by hand.");
    }
  }

  function swapColors() {
    const a = fgText;
    setFgText(bgText);
    setBgText(a);
  }

  function resetAll() {
    setFgText(DEFAULT_FG);
    setBgText(DEFAULT_BG);
    setPalette("");
  }

  const btn =
    "btn-secondary inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
  const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };

  return (
    <div className="space-y-6">
      <div className="card space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            {EXAMPLE_PAIRS.map((p) => (
              <button
                key={p.label}
                type="button"
                className="chip"
                onClick={() => {
                  setFgText(p.fg);
                  setBgText(p.bg);
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-ghost inline-flex items-center gap-1 text-sm" onClick={swapColors}>
              <Svg d={ICON_SWAP} />
              Swap
            </button>
            <button type="button" className="btn-ghost inline-flex items-center gap-1 text-sm" onClick={resetAll}>
              <Svg d={ICON_RESET} />
              Reset
            </button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <ColorField
            id="contrast-fg"
            label="Text colour"
            text={fgText}
            hex={fgHex}
            error={fg.error}
            rgbText={toRgbString(fg.rgb)}
            hslText={toHslString(fg.rgb)}
            canPick={canPick}
            onText={setFgText}
            onPick={() => doPick("fg")}
          />
          <ColorField
            id="contrast-bg"
            label="Background colour"
            text={bgText}
            hex={bgHex}
            error={bg.error}
            rgbText={toRgbString(bg.rgb)}
            hslText={toHslString(bg.rgb)}
            canPick={canPick}
            onText={setBgText}
            onPick={() => doPick("bg")}
          />
        </div>
      </div>

      <div className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Contrast result</h2>
          <span role="status" aria-live="polite" className="text-sm font-medium text-green-600">
            {notice}
          </span>
        </div>

        {!ready ? (
          <p className="text-sm opacity-80">Fix the colour above to see the result.</p>
        ) : (
          <div className="space-y-4">
            <div>
              <div className="text-4xl font-bold">{ev.shown}:1</div>
              <p className="text-sm mt-1">{ev.verdict}</p>
            </div>

            <div
              className="rounded-xl p-5 space-y-2"
              style={{
                backgroundColor: bgHex,
                color: fgHex,
                border: "1px solid rgba(128,128,128,0.35)",
              }}
            >
              <div style={{ fontSize: 28, fontWeight: 700 }}>Large heading sample</div>
              <div style={{ fontSize: 16 }}>
                Normal body text sample. The quick brown fox jumps over the lazy dog.
              </div>
              <div style={{ fontSize: 13 }}>Small text sample, 13 pixels.</div>
              <span
                style={{
                  display: "inline-block",
                  border: "2px solid " + fgHex,
                  borderRadius: 8,
                  padding: "4px 12px",
                  fontSize: 14,
                }}
              >
                Outlined button
              </span>
            </div>

            <ul className="grid gap-2 sm:grid-cols-2">
              {ev.checks.map((c) => (
                <li
                  key={c.label}
                  className="flex items-center justify-between rounded-lg border p-3 text-sm"
                  style={borderStyle}
                >
                  <span>
                    {c.label}
                    <span className="block text-xs opacity-70">needs {String(c.need)}:1</span>
                  </span>
                  <span className={c.pass ? "font-semibold text-green-600" : "font-semibold text-red-600"}>
                    {c.pass ? "Pass" : "Fail"}
                  </span>
                </li>
              ))}
            </ul>

            {sugAA !== "" ? (
              <div className="rounded-lg border p-3 text-sm space-y-2" style={borderStyle}>
                <div>
                  To reach AA (4.5:1), try the text colour <span className="font-mono font-semibold">{sugAA}</span>
                  <span
                    aria-hidden="true"
                    style={{
                      display: "inline-block",
                      width: 16,
                      height: 16,
                      marginLeft: 8,
                      verticalAlign: "middle",
                      borderRadius: 4,
                      backgroundColor: sugAA,
                      border: "1px solid rgba(128,128,128,0.5)",
                    }}
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="btn-secondary text-sm" onClick={() => setFgText(sugAA)}>
                    Use this colour
                  </button>
                  <button type="button" className="btn-ghost text-sm" onClick={() => doCopy(sugAA, sugAA)}>
                    Copy
                  </button>
                </div>
              </div>
            ) : null}

            {sugAAA !== "" ? (
              <div className="rounded-lg border p-3 text-sm space-y-2" style={borderStyle}>
                <div>
                  To reach AAA (7:1), try the text colour <span className="font-mono font-semibold">{sugAAA}</span>
                  <span
                    aria-hidden="true"
                    style={{
                      display: "inline-block",
                      width: 16,
                      height: 16,
                      marginLeft: 8,
                      verticalAlign: "middle",
                      borderRadius: 4,
                      backgroundColor: sugAAA,
                      border: "1px solid rgba(128,128,128,0.5)",
                    }}
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="btn-secondary text-sm" onClick={() => setFgText(sugAAA)}>
                    Use this colour
                  </button>
                  <button type="button" className="btn-ghost text-sm" onClick={() => doCopy(sugAAA, sugAAA)}>
                    Copy
                  </button>
                </div>
              </div>
            ) : null}

            {ev.ratio < 7 && sugAAA === "" ? (
              <p className="text-sm opacity-80">
                No text colour with the same hue reaches AAA on this background. Change the background instead.
              </p>
            ) : null}

            <div>
              <div className="text-xs font-semibold uppercase tracking-wide opacity-70 mb-2">Copy</div>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={btn} onClick={() => doCopy(ev.shown + ":1", "Ratio")}>
                  <Svg d={ICON_COPY} />
                  Copy ratio
                </button>
                <button type="button" className={btn} onClick={() => doCopy(toReport(fgHex, bgHex, ev), "Report")}>
                  <Svg d={ICON_COPY} />
                  Copy report
                </button>
                <button type="button" className={btn} onClick={() => doCopy(toCss(fgHex, bgHex, ev), "CSS")}>
                  <Svg d={ICON_COPY} />
                  Copy CSS
                </button>
                <button type="button" className={btn} onClick={() => doCopy(toJson(fgHex, bgHex, ev), "JSON")}>
                  <Svg d={ICON_COPY} />
                  Copy JSON
                </button>
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold uppercase tracking-wide opacity-70 mb-2">Download and share</div>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="btn-primary inline-flex items-center gap-2" onClick={downloadPng}>
                  <Svg d={ICON_DOWNLOAD} />
                  Download PNG
                </button>
                <button
                  type="button"
                  className={btn}
                  onClick={() => doDownload("contrast-report.txt", toReport(fgHex, bgHex, ev), "text/plain;charset=utf-8")}
                >
                  <Svg d={ICON_DOWNLOAD} />
                  .txt
                </button>
                <button
                  type="button"
                  className={btn}
                  onClick={() => doDownload("contrast-report.json", toJson(fgHex, bgHex, ev), "application/json;charset=utf-8")}
                >
                  <Svg d={ICON_DOWNLOAD} />
                  .json
                </button>
                <button
                  type="button"
                  className={btn}
                  onClick={() => doDownload("contrast.css", toCss(fgHex, bgHex, ev), "text/css;charset=utf-8")}
                >
                  <Svg d={ICON_DOWNLOAD} />
                  .css
                </button>
                {canShare ? (
                  <button type="button" className={btn} onClick={doShare}>
                    <Svg d={ICON_SHARE} />
                    Share
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Palette check</h2>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-ghost inline-flex items-center gap-1 text-sm" onClick={doPastePalette}>
              <Svg d={ICON_PASTE} />
              Paste
            </button>
            <button type="button" className="btn-ghost text-sm" onClick={() => setPalette(EXAMPLE_PALETTE)}>
              Load example
            </button>
            <button type="button" className="btn-ghost text-sm" onClick={() => setPalette("")}>
              Clear
            </button>
          </div>
        </div>
        <p className="text-sm opacity-80">
          Paste one colour per line. Each one is tested as text colour against the background chosen above.
        </p>
        <textarea
          className="input font-mono text-sm"
          rows={5}
          value={palette}
          maxLength={20000}
          onChange={(e) => setPalette(e.target.value)}
          aria-label="Palette colours, one per line"
          placeholder={"#1a73e8\nrgb(200, 30, 30)\nnavy"}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
        />

        {!bg.ok && palette.trim() !== "" ? (
          <p className="text-sm text-red-600">Fix the background colour first.</p>
        ) : null}

        {paletteRows.length > 0 ? (
          <ul className="space-y-2">
            {paletteRows.map((r, i) => (
              <li
                key={r.input + String(i)}
                className="flex flex-wrap items-center gap-3 rounded-lg border p-3 text-sm"
                style={borderStyle}
              >
                {r.error === "" ? (
                  <>
                    <span
                      aria-hidden="true"
                      style={{
                        display: "inline-block",
                        width: 22,
                        height: 22,
                        borderRadius: 6,
                        backgroundColor: r.hex,
                        border: "1px solid rgba(128,128,128,0.5)",
                      }}
                    />
                    <span className="font-mono">{r.input}</span>
                    <span className="font-mono opacity-70">{r.hex}</span>
                    <span className="font-semibold">{r.ratio}:1</span>
                    <span className={r.aa ? "text-green-600" : "text-red-600"}>AA {r.aa ? "Pass" : "Fail"}</span>
                    <span className={r.aaLarge ? "text-green-600" : "text-red-600"}>
                      AA large {r.aaLarge ? "Pass" : "Fail"}
                    </span>
                    <span className={r.aaa ? "text-green-600" : "text-red-600"}>AAA {r.aaa ? "Pass" : "Fail"}</span>
                  </>
                ) : (
                  <span className="text-red-600">
                    {r.input}: {r.error}
                  </span>
                )}
              </li>
            ))}
          </ul>
        ) : null}

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={btn}
            disabled={paletteValid.length === 0}
            onClick={() => doCopy(toPaletteTsv(paletteRows, bgHex), "Palette table")}
          >
            <Svg d={ICON_COPY} />
            Copy table
          </button>
          <button
            type="button"
            className={btn}
            disabled={paletteValid.length === 0}
            onClick={() => doDownload("palette-contrast.csv", toPaletteCsv(paletteRows, bgHex), "text/csv;charset=utf-8")}
          >
            <Svg d={ICON_DOWNLOAD} />
            Download .csv
          </button>
        </div>

        <p className="text-xs opacity-70">
          Up to {MAX_PALETTE} colours. Everything is calculated in your browser and nothing is uploaded. Your last text and background colours are remembered on this device.
        </p>
      </div>
    </div>
  );
}
