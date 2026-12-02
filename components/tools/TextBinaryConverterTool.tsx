"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import {
  EXAMPLE_TEXT,
  FORMATS,
  MAX_CHARS,
  MAX_FILE_BYTES,
  MAX_PLAY_CHARS,
  SEPARATORS,
  SETTINGS_KEY,
  SPEEDS,
  convert,
  formatLabel,
  morseSchedule,
  toJson,
} from "../../lib/text-encode-engine";

type Saved = {
  format?: string;
  decode?: boolean;
  separator?: string;
  prefix?: boolean;
  upper?: boolean;
  wpm?: number;
};

type AudioWindow = {
  AudioContext?: typeof AudioContext;
  webkitAudioContext?: typeof AudioContext;
};

const ICON_COPY = "M9 9h11v11H9z M5 15H4V4h11v1";
const ICON_DOWNLOAD = "M12 3v12 M7 10l5 5 5-5 M5 21h14";
const ICON_UPLOAD = "M12 21V9 M7 14l5-5 5 5 M5 3h14";
const ICON_SHARE = "M4 12v7h16v-7 M12 16V4 M7 9l5-5 5 5";
const ICON_RESET = "M3 12a9 9 0 1 0 3-6.7 M3 4v5h5";
const ICON_PASTE = "M9 4h6v3H9z M7 5H5v16h14V5h-2";
const ICON_SWAP = "M7 4v16 M3 8l4-4 4 4 M17 20V4 M13 16l4 4 4-4";
const ICON_PLAY = "M6 4l14 8-14 8z";
const ICON_STOP = "M6 6h12v12H6z";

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

export default function TextBinaryConverterTool() {
  const [text, setText] = useState(EXAMPLE_TEXT);
  const [format, setFormat] = useState("binary");
  const [decode, setDecode] = useState(false);
  const [separator, setSeparator] = useState("space");
  const [prefix, setPrefix] = useState(false);
  const [upper, setUpper] = useState(false);
  const [wpm, setWpm] = useState(15);
  const [playing, setPlaying] = useState(false);
  const [notice, setNotice] = useState("");
  const [canShare, setCanShare] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const timer = useRef(0);
  const playTimer = useRef(0);
  const audioCtxs = useRef<AudioContext[]>([]);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const data = JSON.parse(raw) as Saved;
        if (typeof data.format === "string" && FORMATS.some((f) => f.id === data.format)) {
          setFormat(data.format);
        }
        if (typeof data.decode === "boolean") {
          setDecode(data.decode);
        }
        if (typeof data.separator === "string" && SEPARATORS.some((s) => s.id === data.separator)) {
          setSeparator(data.separator);
        }
        if (typeof data.prefix === "boolean") {
          setPrefix(data.prefix);
        }
        if (typeof data.upper === "boolean") {
          setUpper(data.upper);
        }
        if (typeof data.wpm === "number" && SPEEDS.includes(data.wpm)) {
          setWpm(data.wpm);
        }
      }
    } catch {
      /* ignore broken saved settings */
    }
    setCanShare("share" in navigator);
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) {
      return undefined;
    }
    try {
      window.localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({ format, decode, separator, prefix, upper, wpm }),
      );
    } catch {
      /* storage may be blocked */
    }
    return undefined;
  }, [loaded, format, decode, separator, prefix, upper, wpm]);

  useEffect(() => {
    return () => {
      window.clearTimeout(timer.current);
      window.clearTimeout(playTimer.current);
      for (const c of audioCtxs.current) {
        try {
          c.close().catch(() => undefined);
        } catch {
          /* already closed */
        }
      }
      audioCtxs.current = [];
    };
  }, []);

  const options = useMemo(
    () => ({ format, decode, separator, prefix, upper }),
    [format, decode, separator, prefix, upper],
  );
  const result = useMemo(() => convert(text, options), [text, options]);
  const label = formatLabel(format);
  const hasOutput = result.output !== "";
  const morseSource = format === "morse" ? (decode ? text : result.output) : "";
  const canPlay = morseSource.trim() !== "" && result.error === "";

  function flash(message: string) {
    setNotice(message);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNotice(""), 2200);
  }

  async function doCopy(value: string, what: string) {
    if (value === "") {
      flash("Nothing to copy yet.");
      return;
    }
    const ok = await copyText(value);
    flash(ok ? what + " copied" : "Copy failed. Select the text and copy it by hand.");
  }

  function doDownload(filename: string, value: string, mime: string) {
    if (value === "") {
      flash("Nothing to download yet.");
      return;
    }
    saveBlob(filename, new Blob([value], { type: mime }));
    flash(filename + " downloaded");
  }

  async function doShare() {
    try {
      await navigator.share({ title: "Converted text", text: result.output });
    } catch {
      /* share sheet was closed */
    }
  }

  async function doPaste() {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip === "") {
        flash("Clipboard is empty.");
        return;
      }
      setText(clip.slice(0, MAX_CHARS));
    } catch {
      flash("Clipboard access was blocked. Paste into the box by hand.");
    }
  }

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    const file = files && files.length > 0 ? files[0] : undefined;
    e.target.value = "";
    if (!file) {
      return undefined;
    }
    if (file.size > MAX_FILE_BYTES) {
      flash("That file is larger than 1 MB. Use a smaller text file.");
      return undefined;
    }
    try {
      const content = await file.text();
      setText(content.slice(0, MAX_CHARS));
      flash("Loaded " + file.name);
    } catch {
      flash("Could not read that file.");
    }
    return undefined;
  }

  function swapIO() {
    if (!hasOutput) {
      flash("Nothing to swap yet.");
      return;
    }
    setText(result.output.slice(0, MAX_CHARS));
    setDecode(!decode);
  }

  function resetAll() {
    stopPlay();
    setText("");
    setFormat("binary");
    setDecode(false);
    setSeparator("space");
    setPrefix(false);
    setUpper(false);
    setWpm(15);
  }

  function stopPlay() {
    window.clearTimeout(playTimer.current);
    for (const c of audioCtxs.current) {
      try {
        c.close().catch(() => undefined);
      } catch {
        /* already closed */
      }
    }
    audioCtxs.current = [];
    setPlaying(false);
  }

  function startPlay() {
    if (!canPlay) {
      flash("Nothing to play yet.");
      return;
    }
    const w = window as unknown as AudioWindow;
    const Ctor = w.AudioContext ?? w.webkitAudioContext;
    if (!Ctor) {
      flash("Your browser cannot play sound.");
      return;
    }
    stopPlay();
    try {
      const ctx = new Ctor();
      audioCtxs.current.push(ctx);
      ctx.resume().catch(() => undefined);
      const plan = morseSchedule(morseSource, 1.2 / wpm);
      const begin = ctx.currentTime + 0.1;
      for (const b of plan.beeps) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t0 = begin + b.start;
        const t1 = t0 + b.length;
        osc.type = "sine";
        osc.frequency.value = 600;
        gain.gain.setValueAtTime(0, t0);
        gain.gain.linearRampToValueAtTime(0.25, t0 + 0.005);
        gain.gain.setValueAtTime(0.25, t1 - 0.005);
        gain.gain.linearRampToValueAtTime(0, t1);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t1 + 0.01);
      }
      setPlaying(true);
      playTimer.current = window.setTimeout(() => stopPlay(), (plan.total + 0.5) * 1000);
    } catch {
      flash("Sound could not start in this browser.");
      stopPlay();
    }
  }

  const btn =
    "btn-secondary inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
  const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };

  return (
    <div className="space-y-6">
      <div className="card space-y-5">
        <div>
          <div className="text-sm font-medium mb-2">Format</div>
          <div className="flex flex-wrap gap-2">
            {FORMATS.map((f) => (
              <button
                key={f.id}
                type="button"
                className={format === f.id ? "chip ring-2 ring-blue-500" : "chip"}
                aria-pressed={format === f.id}
                onClick={() => setFormat(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={decode ? "btn-secondary" : "btn-primary"}
            aria-pressed={!decode}
            onClick={() => setDecode(false)}
          >
            {"Text to " + label}
          </button>
          <button
            type="button"
            className={decode ? "btn-primary" : "btn-secondary"}
            aria-pressed={decode}
            onClick={() => setDecode(true)}
          >
            {label + " to text"}
          </button>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          {format !== "morse" && !decode ? (
            <label className="inline-flex items-center gap-2 text-sm">
              Separator:
              <select className="input" value={separator} onChange={(e) => setSeparator(e.target.value)}>
                {SEPARATORS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {format === "hex" && !decode ? (
            <>
              <label className="inline-flex items-center gap-2 text-sm">
                <input type="checkbox" checked={prefix} onChange={(e) => setPrefix(e.target.checked)} />
                Add 0x prefix
              </label>
              <label className="inline-flex items-center gap-2 text-sm">
                <input type="checkbox" checked={upper} onChange={(e) => setUpper(e.target.checked)} />
                Uppercase letters
              </label>
            </>
          ) : null}
          {format === "morse" ? (
            <label className="inline-flex items-center gap-2 text-sm">
              Sound speed:
              <select className="input" value={String(wpm)} onChange={(e) => setWpm(Number(e.target.value))}>
                {SPEEDS.map((s) => (
                  <option key={s} value={String(s)}>
                    {s + " WPM"}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {decode && format !== "morse" ? (
            <p className="text-xs opacity-70">
              Decoding detects spaces, commas and new lines on its own, and accepts 0x and \x prefixes.
            </p>
          ) : null}
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
            <label htmlFor="tb-input" className="text-sm font-medium">
              {decode ? label + " to decode" : "Text to convert"}
            </label>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn-ghost inline-flex items-center gap-1 text-sm" onClick={doPaste}>
                <Svg d={ICON_PASTE} />
                Paste
              </button>
              <button
                type="button"
                className="btn-ghost inline-flex items-center gap-1 text-sm"
                onClick={() => fileInput.current?.click()}
              >
                <Svg d={ICON_UPLOAD} />
                Open .txt file
              </button>
              <button type="button" className="btn-ghost text-sm" onClick={() => setText(EXAMPLE_TEXT)}>
                Load example
              </button>
              <button type="button" className="btn-ghost text-sm" onClick={() => setText("")}>
                Clear
              </button>
              <button type="button" className="btn-ghost inline-flex items-center gap-1 text-sm" onClick={resetAll}>
                <Svg d={ICON_RESET} />
                Reset
              </button>
            </div>
          </div>
          <input
            ref={fileInput}
            type="file"
            accept=".txt,text/plain"
            className="hidden"
            onChange={onFile}
            aria-label="Open a text file"
          />
          <textarea
            id="tb-input"
            className="input font-mono text-sm"
            rows={5}
            value={text}
            maxLength={MAX_CHARS}
            onChange={(e) => setText(e.target.value)}
            placeholder={decode ? "01001000 01101001" : "Type or paste your text"}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
          />
        </div>
      </div>

      <div className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">{decode ? "Decoded text" : label + " output"}</h2>
          <span role="status" aria-live="polite" className="text-sm font-medium text-green-600">
            {notice}
          </span>
        </div>

        {result.error !== "" ? <p className="text-sm text-red-600">{result.error}</p> : null}
        {result.warning !== "" ? <p className="text-sm text-amber-600">{result.warning}</p> : null}

        {text === "" ? (
          <p className="text-sm opacity-80">Type something above, or tap Load example.</p>
        ) : null}

        <textarea
          className="input font-mono text-sm"
          rows={6}
          value={result.output}
          readOnly
          aria-label="Conversion result"
          placeholder="The result appears here"
        />

        {hasOutput ? (
          <p className="text-xs opacity-70">
            {result.count + (format === "morse" ? " symbols" : " bytes") + " converted, " + result.output.length + " characters in the result."}
          </p>
        ) : null}

        <div className="space-y-3">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide opacity-70 mb-2">Copy and convert</div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn-primary inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={!hasOutput}
                onClick={() => doCopy(result.output, "Result")}
              >
                <Svg d={ICON_COPY} />
                Copy output
              </button>
              <button type="button" className={btn} disabled={!hasOutput} onClick={swapIO}>
                <Svg d={ICON_SWAP} />
                Swap
              </button>
              {format === "morse" ? (
                playing ? (
                  <button type="button" className={btn} onClick={stopPlay}>
                    <Svg d={ICON_STOP} />
                    Stop
                  </button>
                ) : (
                  <button type="button" className={btn} disabled={!canPlay} onClick={startPlay}>
                    <Svg d={ICON_PLAY} />
                    Play Morse
                  </button>
                )
              ) : null}
            </div>
            {format === "morse" ? (
              <p className="text-xs opacity-70 mt-2">
                Sound plays the first {MAX_PLAY_CHARS} Morse characters. Turn your volume up first.
              </p>
            ) : null}
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide opacity-70 mb-2">Download and share</div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={btn}
                disabled={!hasOutput}
                onClick={() => doDownload("converted.txt", result.output, "text/plain;charset=utf-8")}
              >
                <Svg d={ICON_DOWNLOAD} />
                Download .txt
              </button>
              <button
                type="button"
                className={btn}
                disabled={!hasOutput}
                onClick={() =>
                  doDownload("converted.json", toJson(text, result.output, options), "application/json;charset=utf-8")
                }
              >
                <Svg d={ICON_DOWNLOAD} />
                .json
              </button>
              {canShare ? (
                <button type="button" className={btn} disabled={!hasOutput} onClick={doShare}>
                  <Svg d={ICON_SHARE} />
                  Share
                </button>
              ) : null}
            </div>
          </div>
        </div>

        <div className="rounded-lg border p-3 text-xs opacity-80 space-y-1" style={borderStyle}>
          <p>Text is converted as UTF-8, so letters like é use 2 bytes and emoji use 4 bytes.</p>
          <p>
            Up to {MAX_CHARS.toLocaleString("en-US")} characters, or a text file up to 1 MB. Everything runs in your browser and nothing is uploaded. Your format and options are remembered on this device, but your text is not.
          </p>
        </div>
      </div>
    </div>
  );
}
