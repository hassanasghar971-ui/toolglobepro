"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  DEFAULT_FREQ,
  DEFAULT_VOLUME,
  DEFAULT_WPM,
  EXAMPLE_MORSE,
  EXAMPLE_TEXT,
  FARNSWORTH_CHOICES,
  MAX_FILE_BYTES,
  MAX_FREQ,
  MAX_MORSE_CHARS,
  MAX_TEXT_CHARS,
  MAX_VIBRATE_TONES,
  MAX_WPM,
  MIN_FREQ,
  MIN_WPM,
  MORSE_TABLE,
  buildTimeline,
  chartText,
  clampNumber,
  formatDuration,
  formatNumber,
  makeWav,
  morseToText,
  parseMorseWords,
  textToMorse,
} from "../../lib/morse-engine";

const ICON_COPY = "M9 9h10v10H9z M5 15V5h10";
const ICON_DOWNLOAD = "M12 4v11 M7 11l5 5 5-5 M5 20h14";
const ICON_UPLOAD = "M12 16V5 M7 9l5-5 5 5 M5 20h14";
const ICON_TRASH = "M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13";
const ICON_PASTE = "M9 4h6v3H9z M7 6H5v14h14V6h-2";
const ICON_SHARE = "M12 16V4 M8 8l4-4 4 4 M5 12v8h14v-8";
const ICON_SPARK = "M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z";
const ICON_REFRESH = "M20 11a8 8 0 0 0-14-4 M4 4v4h4 M4 13a8 8 0 0 0 14 4 M20 20v-4h-4";
const ICON_SWAP = "M7 7h12 M15 3l4 4-4 4 M17 17H5 M9 13l-4 4 4 4";
const ICON_PLAY = "M7 4l13 8-13 8z";
const ICON_STOP = "M6 6h12v12H6z";
const ICON_BUZZ = "M4 9v6 M8 7v10 M16 7v10 M20 9v6 M12 5v14";
const ICON_BACK = "M20 6H9l-6 6 6 6h11z M13 10l4 4 M17 10l-4 4";

const BTN = "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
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

function Chip(props: { label: string; active: boolean; onClick: () => void; title?: string }) {
  return (
    <button type="button" className="chip min-h-11" aria-pressed={props.active} title={props.title} style={props.active ? activeStyle : borderStyle} onClick={props.onClick}>
      {props.label}
    </button>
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

export default function MorseCodeTranslatorTool() {
  const [mode, setMode] = useState("text");
  const [input, setInput] = useState("");
  const [style, setStyle] = useState("standard");
  const [wordSep, setWordSep] = useState("slash");
  const [lower, setLower] = useState(false);
  const [wpm, setWpm] = useState(DEFAULT_WPM);
  const [farns, setFarns] = useState(0);
  const [freq, setFreq] = useState(DEFAULT_FREQ);
  const [volume, setVolume] = useState(DEFAULT_VOLUME);
  const [showLight, setShowLight] = useState(true);
  const [showChart, setShowChart] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [lit, setLit] = useState(false);
  const [progress, setProgress] = useState(0);
  const [notice, setNotice] = useState({ text: "", bad: false });
  const [readError, setReadError] = useState(false);
  const [fileKey, setFileKey] = useState(0);
  const [armed, setArmed] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [canVibrate, setCanVibrate] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const ctxRef = useRef(null as unknown as AudioContext);
  const srcRef = useRef(null as unknown as OscillatorNode);
  const rafRef = useRef(0);
  const litRef = useRef(false);
  const progRef = useRef(0);
  const fileRef = useRef(null as unknown as HTMLInputElement);
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);

  const conv = useMemo(
    () => (mode === "text" ? textToMorse(input, style, wordSep) : morseToText(input, lower)),
    [mode, input, style, wordSep, lower],
  );
  const morseSource = mode === "text" ? conv.output : input;
  const timeline = useMemo(() => buildTimeline(parseMorseWords(morseSource), wpm, farns), [morseSource, wpm, farns]);

  const hasOutput = conv.error === "" && conv.output !== "";
  const inputLimit = mode === "text" ? MAX_TEXT_CHARS : MAX_MORSE_CHARS;
  const canPlay = timeline.tones.length > 0 && !timeline.tooLong;

  function flash(message: string, bad?: boolean) {
    setNotice({ text: message, bad: bad === true });
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => {
      setNotice({ text: "", bad: false });
    }, 4200);
  }

  function stopPlayback() {
    window.cancelAnimationFrame(rafRef.current);
    const src = srcRef.current;
    srcRef.current = null as unknown as OscillatorNode;
    if (src) {
      try {
        src.stop();
      } catch {
        /* already stopped */
      }
    }
    const ctx = ctxRef.current;
    ctxRef.current = null as unknown as AudioContext;
    if (ctx) {
      void ctx.close().catch(() => undefined);
    }
    if (typeof navigator.vibrate === "function") {
      navigator.vibrate(0);
    }
    litRef.current = false;
    progRef.current = 0;
    setPlaying(false);
    setLit(false);
    setProgress(0);
  }

  function startPlayback() {
    if (timeline.tones.length === 0) {
      flash("There is nothing to play yet. Type some text first.", true);
      return;
    }
    if (timeline.tooLong) {
      flash("This message would play for more than 10 minutes. Shorten it first.", true);
      return;
    }
    stopPlayback();
    try {
      const w = window as unknown as { AudioContext: typeof AudioContext; webkitAudioContext: typeof AudioContext };
      const Ctor = typeof w.AudioContext === "function" ? w.AudioContext : w.webkitAudioContext;
      if (typeof Ctor !== "function") {
        flash("Your browser cannot play sound here.", true);
        return;
      }
      const ctx = new Ctor();
      void ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.value = 0;
      osc.connect(gain);
      gain.connect(ctx.destination);
      const peak = (volume / 100) * 0.9;
      const t0 = ctx.currentTime + 0.1;
      const tones = timeline.tones;
      const total = timeline.total;
      tones.forEach((tone) => {
        const a = t0 + tone.start;
        const b = a + tone.dur;
        gain.gain.setValueAtTime(0, a);
        gain.gain.linearRampToValueAtTime(peak, a + 0.004);
        gain.gain.setValueAtTime(peak, Math.max(a + 0.004, b - 0.004));
        gain.gain.linearRampToValueAtTime(0, b);
      });
      osc.onended = () => {
        if (srcRef.current === osc) stopPlayback();
      };
      ctxRef.current = ctx;
      srcRef.current = osc;
      osc.start();
      osc.stop(t0 + total + 0.2);
      setPlaying(true);
      litRef.current = false;
      progRef.current = 0;
      let idx = 0;
      const lightOn = showLight;
      const tick = () => {
        const now = ctx.currentTime - t0;
        while (idx < tones.length) {
          const tn = tones[idx];
          if (!tn) break;
          if (now > tn.start + tn.dur) {
            idx += 1;
          } else {
            break;
          }
        }
        const cur = tones[idx];
        const on = cur ? now >= cur.start && now <= cur.start + cur.dur : false;
        if (lightOn && on !== litRef.current) {
          litRef.current = on;
          setLit(on);
        }
        const pct = total > 0 ? Math.min(100, Math.floor((Math.max(now, 0) / total) * 100)) : 0;
        if (pct !== progRef.current) {
          progRef.current = pct;
          setProgress(pct);
        }
        rafRef.current = window.requestAnimationFrame(tick);
      };
      rafRef.current = window.requestAnimationFrame(tick);
    } catch {
      stopPlayback();
      flash("The sound could not start. Tap Play again.", true);
    }
  }

  function togglePlay() {
    if (playing) {
      stopPlayback();
    } else {
      startPlayback();
    }
  }

  function doVibrate() {
    if (timeline.tones.length === 0) {
      flash("There is nothing to vibrate yet.", true);
      return;
    }
    if (timeline.tones.length > MAX_VIBRATE_TONES) {
      flash("Vibration works for short messages, up to " + MAX_VIBRATE_TONES + " signals. Shorten the text.", true);
      return;
    }
    const pattern = [] as number[];
    timeline.tones.forEach((tone, k) => {
      pattern.push(Math.round(tone.dur * 1000));
      const next = timeline.tones[k + 1];
      if (next) pattern.push(Math.round((next.start - tone.start - tone.dur) * 1000));
    });
    const ok = navigator.vibrate(pattern);
    flash(ok ? "Vibrating the message." : "Your browser did not allow vibration.", !ok);
  }

  function downloadWav() {
    if (timeline.tones.length === 0) {
      flash("There is no sound to save yet.", true);
      return;
    }
    if (timeline.tooLong) {
      flash("This message is longer than 10 minutes. Shorten it to save the sound.", true);
      return;
    }
    const bytes = makeWav(timeline.tones, timeline.total, freq, volume / 100);
    saveBlob("morse-code.wav", new Blob([bytes as BlobPart], { type: "audio/wav" }));
    flash("Saved morse-code.wav (" + (bytes.length / 1024).toFixed(0) + " KB).");
  }

  useEffect(() => {
    let reduce = false;
    try {
      reduce = typeof window.matchMedia === "function" ? window.matchMedia("(prefers-reduced-motion: reduce)").matches : false;
    } catch {
      reduce = false;
    }
    let light = !reduce;
    try {
      const raw = window.localStorage.getItem("tgp-morse-settings");
      if (raw) {
        const data = JSON.parse(raw) as { [key: string]: unknown };
        if (typeof data.mode === "string" && ["text", "morse"].includes(data.mode)) setMode(data.mode);
        if (typeof data.style === "string" && ["standard", "bullet", "underscore"].includes(data.style)) setStyle(data.style);
        if (typeof data.wordSep === "string" && ["slash", "spaces"].includes(data.wordSep)) setWordSep(data.wordSep);
        if (typeof data.lower === "boolean") setLower(data.lower);
        if (typeof data.wpm === "number") setWpm(Math.round(clampNumber(data.wpm, MIN_WPM, MAX_WPM)));
        if (typeof data.farns === "number" && [0, 15, 10, 5].includes(data.farns)) setFarns(data.farns);
        if (typeof data.freq === "number") setFreq(Math.round(clampNumber(data.freq, MIN_FREQ, MAX_FREQ)));
        if (typeof data.volume === "number") setVolume(Math.round(clampNumber(data.volume, 5, 100)));
        if (typeof data.showLight === "boolean") light = data.showLight;
      }
    } catch {
      /* ignore broken saved settings */
    }
    setShowLight(light);
    setCanShare(typeof navigator.share === "function");
    setCanVibrate(typeof navigator.vibrate === "function");
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    try {
      window.localStorage.setItem("tgp-morse-settings", JSON.stringify({ mode, style, wordSep, lower, wpm, farns, freq, volume, showLight }));
    } catch {
      /* storage may be blocked */
    }
    return undefined;
  }, [loaded, mode, style, wordSep, lower, wpm, farns, freq, volume, showLight]);

  useEffect(() => {
    return () => {
      window.cancelAnimationFrame(rafRef.current);
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
      const src = srcRef.current;
      if (src) {
        try {
          src.stop();
        } catch {
          /* already stopped */
        }
      }
      const ctx = ctxRef.current;
      if (ctx) {
        void ctx.close().catch(() => undefined);
      }
      if (typeof navigator.vibrate === "function") {
        navigator.vibrate(0);
      }
    };
  }, []);

  function changeMode(next: string) {
    stopPlayback();
    setMode(next);
  }

  function swapDirection() {
    if (!hasOutput) {
      flash("Type something first. Swap moves the result into the input box.", true);
      return;
    }
    const next = mode === "text" ? "morse" : "text";
    const limit = next === "text" ? MAX_TEXT_CHARS : MAX_MORSE_CHARS;
    if (conv.output.length > limit) {
      flash("The result is too long to use as input in the other direction.", true);
      return;
    }
    stopPlayback();
    setInput(conv.output);
    setMode(next);
  }

  function loadExample() {
    stopPlayback();
    setInput(mode === "text" ? EXAMPLE_TEXT : EXAMPLE_MORSE);
    flash(mode === "text" ? "Example loaded. Tap Play to hear it." : "Example loaded. It should read HELLO WORLD.");
  }

  async function pasteInput() {
    try {
      const value = await navigator.clipboard.readText();
      if (value === "") {
        flash("The clipboard is empty.", true);
        return;
      }
      if (value.length > inputLimit) {
        flash("That text has " + formatNumber(value.length) + " characters. The limit here is " + formatNumber(inputLimit) + ".", true);
        return;
      }
      stopPlayback();
      setInput(value);
      flash("Pasted " + formatNumber(value.length) + " characters.");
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
      if (value.length > inputLimit) {
        flash("That file has " + formatNumber(value.length) + " characters. The limit here is " + formatNumber(inputLimit) + ".", true);
        return;
      }
      if (value.indexOf("\u0000") !== -1) {
        flash("That looks like a binary file, not text.", true);
        return;
      }
      stopPlayback();
      setInput(value);
      flash("Opened " + file.name + " (" + formatNumber(value.length) + " characters).");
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

  async function shareResult() {
    if (!hasOutput) {
      flash("Nothing to share yet.", true);
      return;
    }
    try {
      await navigator.share({ title: "Morse code", text: conv.output.slice(0, 20000) });
    } catch {
      /* cancelled */
    }
  }

  function downloadTxt() {
    if (!hasOutput) {
      flash("Nothing to download yet.", true);
      return;
    }
    const name = mode === "text" ? "morse-code.txt" : "decoded-text.txt";
    saveBlob(name, new Blob([conv.output], { type: "text/plain;charset=utf-8" }));
    flash("Saved " + name + ".");
  }

  function addPiece(piece: string) {
    if (input.length + piece.length > inputLimit) {
      flash("The input box is full.", true);
      return;
    }
    setInput(input + piece);
  }

  function backspace() {
    if (input === "") return;
    if (input.endsWith(" / ")) {
      setInput(input.slice(0, -3));
      return;
    }
    setInput(input.slice(0, -1));
  }

  function insertFromChart(ch: string, code: string) {
    addPiece(mode === "text" ? ch : code + " ");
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
    stopPlayback();
    setInput("");
    setMode("text");
    setStyle("standard");
    setWordSep("slash");
    setLower(false);
    setWpm(DEFAULT_WPM);
    setFarns(0);
    setFreq(DEFAULT_FREQ);
    setVolume(DEFAULT_VOLUME);
    flash("Everything was reset.");
  }

  const skippedText = conv.skipped.slice(0, 20).join("   ");
  const durationLabel = timeline.tones.length > 0 ? formatDuration(timeline.total) : "0.00 s";

  return (
    <div className="space-y-4">
      <section className="card space-y-3 p-4">
        <h2 className="text-base font-semibold">1. Your message</h2>
        <div className="flex flex-wrap gap-2">
          <Chip label="Text to Morse" active={mode === "text"} onClick={() => changeMode("text")} />
          <Chip label="Morse to text" active={mode === "morse"} onClick={() => changeMode("morse")} />
        </div>
        <p className="text-sm opacity-80">
          {mode === "text"
            ? "Type or paste normal text. The Morse code appears below as you type."
            : "Type or paste Morse code. Use a space between letters and a slash or three spaces between words."}
        </p>
        <div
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
          <textarea
            className="input w-full font-mono text-base"
            rows={5}
            value={input}
            maxLength={inputLimit}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            autoComplete="off"
            placeholder={mode === "text" ? "Type your message here, for example: SOS" : "Paste Morse code here, for example: ... --- ..."}
            aria-label={mode === "text" ? "Text to turn into Morse code" : "Morse code to turn into text"}
            onChange={(event) => {
              stopPlayback();
              setInput(event.target.value);
            }}
          />
        </div>
        <div className="text-xs opacity-70">{formatNumber(input.length) + " of " + formatNumber(inputLimit) + " characters"}</div>
        <div className="flex flex-wrap gap-2">
          <Btn label="Paste" icon={ICON_PASTE} kind="secondary" onClick={() => void pasteInput()} />
          <Btn label="Open file" icon={ICON_UPLOAD} kind="secondary" onClick={() => fileRef.current.click()} />
          <Btn label="Load example" icon={ICON_SPARK} kind="primary" onClick={loadExample} />
          <Btn label="Swap" icon={ICON_SWAP} kind="secondary" disabled={!hasOutput} onClick={swapDirection} />
          <Btn label="Clear" icon={ICON_TRASH} kind="ghost" disabled={input === ""} onClick={() => { stopPlayback(); setInput(""); }} />
        </div>
        <input
          key={fileKey}
          ref={fileRef}
          type="file"
          className="sr-only"
          accept=".txt,.md,.csv,.log,text/plain"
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

        {mode === "morse" ? (
          <div className="space-y-2 rounded-lg border p-3" style={borderStyle}>
            <div className="text-sm font-semibold">Morse keypad (adds at the end)</div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={BTN + " btn-secondary min-w-14 text-xl"} aria-label="Add a dot" onClick={() => addPiece(".")}>{"\u2022"}</button>
              <button type="button" className={BTN + " btn-secondary min-w-14 text-xl"} aria-label="Add a dash" onClick={() => addPiece("-")}>{"\u2212"}</button>
              <button type="button" className={BTN + " btn-secondary"} onClick={() => addPiece(" ")}>Letter space</button>
              <button type="button" className={BTN + " btn-secondary"} onClick={() => addPiece(" / ")}>Word gap</button>
              <button type="button" className={BTN + " btn-ghost"} aria-label="Delete the last character" onClick={backspace}>
                <Svg d={ICON_BACK} />
                <span>Back</span>
              </button>
            </div>
          </div>
        ) : null}
      </section>

      <section className="card space-y-3 p-4">
        <h2 className="text-base font-semibold">2. Result</h2>
        {mode === "text" ? (
          <div className="space-y-2">
            <div className="text-sm font-semibold">Morse style</div>
            <div className="flex flex-wrap gap-2">
              <Chip label=". -  standard" active={style === "standard"} onClick={() => setStyle("standard")} />
              <Chip label={"\u2022 \u2212  bullets"} active={style === "bullet"} onClick={() => setStyle("bullet")} />
              <Chip label="._  underscore" active={style === "underscore"} onClick={() => setStyle("underscore")} />
            </div>
            <div className="text-sm font-semibold">Between words</div>
            <div className="flex flex-wrap gap-2">
              <Chip label="Slash ( / )" active={wordSep === "slash"} onClick={() => setWordSep("slash")} />
              <Chip label="Three spaces" active={wordSep === "spaces"} onClick={() => setWordSep("spaces")} />
            </div>
          </div>
        ) : (
          <Chip label="Lowercase result" active={lower} onClick={() => setLower(!lower)} />
        )}

        {conv.error !== "" ? (
          <div role="alert" className="rounded-lg border p-3 text-sm" style={amberStyle}>{conv.error}</div>
        ) : null}

        <div className="min-h-24 rounded-lg border p-3 font-mono text-lg" style={{ ...borderStyle, ...preWrap }} aria-live="polite">
          {hasOutput ? conv.output : <span className="text-sm opacity-60">{mode === "text" ? "Your Morse code will appear here." : "Your decoded text will appear here."}</span>}
        </div>

        {conv.skipped.length > 0 ? (
          <div role="alert" className="rounded-lg border p-3 text-sm" style={amberStyle}>
            {mode === "text"
              ? "These characters have no Morse code here, so they were skipped: " + skippedText
              : "These groups were not recognised and show as a question mark: " + skippedText}
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat label={mode === "text" ? "Letters and signs" : "Groups read"} value={formatNumber(conv.letters)} />
          <Stat label="Words" value={formatNumber(conv.words)} />
          <Stat label="Sound length" value={durationLabel} />
          <Stat label="Signals" value={formatNumber(timeline.tones.length)} />
        </div>
      </section>

      <section className="card space-y-3 p-4">
        <h2 className="text-base font-semibold">3. Sound, light and vibration</h2>
        <p className="text-sm opacity-80">Play the message, flash the screen, buzz your phone, or save the sound as a WAV file. The sound uses your media volume, and silent mode may mute it.</p>
        <div className="flex flex-wrap gap-2">
          <Btn label={playing ? "Stop" : "Play"} icon={playing ? ICON_STOP : ICON_PLAY} kind="primary" disabled={!canPlay && !playing} onClick={togglePlay} />
          <Btn label="Download WAV" icon={ICON_DOWNLOAD} kind="secondary" disabled={!canPlay} onClick={downloadWav} />
          {canVibrate ? <Btn label="Vibrate" icon={ICON_BUZZ} kind="secondary" disabled={timeline.tones.length === 0} onClick={doVibrate} /> : null}
        </div>
        {timeline.tooLong ? (
          <div role="alert" className="rounded-lg border p-3 text-sm" style={amberStyle}>
            This message would play for more than 10 minutes, so Play and Download WAV are turned off. Shorten it or raise the speed.
          </div>
        ) : null}
        {showLight ? (
          <div
            className="flex h-20 items-center justify-center rounded-xl border text-sm font-semibold"
            style={{ ...borderStyle, background: lit ? "#eab308" : "rgba(128,128,128,0.15)", color: lit ? "#111111" : "inherit" }}
            role="img"
            aria-label={lit ? "Signal on" : "Signal off"}
          >
            {playing ? (lit ? "ON" : "off") : "Light preview: press Play"}
          </div>
        ) : null}
        <div className="h-2 w-full rounded-full" style={{ background: "rgba(128,128,128,0.25)" }}>
          <div className="h-2 rounded-full" style={{ width: progress + "%", background: "rgba(34,197,94,0.8)" }} />
        </div>
        <div className="space-y-1">
          <label className="block text-sm font-semibold" htmlFor="morse-wpm">{"Speed: " + wpm + " words per minute"}</label>
          <input id="morse-wpm" type="range" className="w-full" style={{ minHeight: 44 }} min={MIN_WPM} max={MAX_WPM} step={1} value={wpm} onChange={(event) => setWpm(Number(event.target.value))} />
        </div>
        <div className="space-y-1">
          <label className="block text-sm font-semibold" htmlFor="morse-freq">{"Pitch: " + freq + " Hz"}</label>
          <input id="morse-freq" type="range" className="w-full" style={{ minHeight: 44 }} min={MIN_FREQ} max={MAX_FREQ} step={10} value={freq} onChange={(event) => setFreq(Number(event.target.value))} />
        </div>
        <div className="space-y-1">
          <label className="block text-sm font-semibold" htmlFor="morse-vol">{"Volume: " + volume + "%"}</label>
          <input id="morse-vol" type="range" className="w-full" style={{ minHeight: 44 }} min={5} max={100} step={5} value={volume} onChange={(event) => setVolume(Number(event.target.value))} />
        </div>
        <div className="space-y-1">
          <div className="text-sm font-semibold">Learner spacing (Farnsworth): longer gaps, same letter speed</div>
          <div className="flex flex-wrap gap-2">
            {FARNSWORTH_CHOICES.map((choice) => (
              <Chip key={choice} label={choice === 0 ? "Off" : choice + " WPM overall"} active={farns === choice} onClick={() => setFarns(choice)} />
            ))}
          </div>
          {farns > 0 && farns >= wpm ? <p className="text-xs opacity-70">This choice has no effect while the speed is at or below it.</p> : null}
        </div>
        <Chip label="Show screen light" active={showLight} onClick={() => setShowLight(!showLight)} />
        <p className="text-xs opacity-70">The light flashes quickly at high speeds. If flashing lights bother you, switch it off or keep the speed low.</p>
      </section>

      <section className="card space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold">Morse chart</h2>
          <div className="flex flex-wrap gap-2">
            <Chip label={showChart ? "Hide chart" : "Show chart"} active={showChart} onClick={() => setShowChart(!showChart)} />
            <Btn label="Copy chart" icon={ICON_COPY} kind="secondary" onClick={() => void doCopy(chartText(), "Chart")} />
          </div>
        </div>
        {showChart ? (
          <div className="space-y-2">
            <p className="text-xs opacity-70">{mode === "text" ? "Tap a character to add it to your message." : "Tap a character to add its Morse code to the input."}</p>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {MORSE_TABLE.map((entry) => (
                <button key={entry.ch} type="button" className="min-h-11 rounded-lg border px-2 py-1 text-left text-sm" style={borderStyle} onClick={() => insertFromChart(entry.ch, entry.code)}>
                  <span className="font-semibold">{entry.ch}</span>
                  <span className="ml-2 font-mono opacity-80">{entry.code}</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      <section className="card space-y-2 p-4">
        <h2 className="text-base font-semibold">What this tool can do, and its limits</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>{"Letters A to Z, digits, common punctuation and the accented letters \u00c4 \u00d6 \u00dc \u00c9 \u00d1 \u00c5 \u00c7. Arabic, Urdu, Cyrillic and Chinese Morse are not included."}</li>
          <li>{"Up to " + formatNumber(MAX_TEXT_CHARS) + " characters of text or " + formatNumber(MAX_MORSE_CHARS) + " characters of Morse, and text files up to 1 MB."}</li>
          <li>Morse to text needs separators: a space between letters, and a slash or three spaces between words. Without them there is no single correct reading.</li>
          <li>Speed follows the standard PARIS timing. Sound is a plain tone, saved as a mono 16-bit WAV file, up to 10 minutes.</li>
          <li>Vibration only works in browsers that support it, mostly Chrome on Android, and only for short messages.</li>
          <li>Prosigns such as {"<SOS>"} can be typed in angle brackets. Your text is never uploaded or saved; only your settings are kept in this browser.</li>
        </ul>
        <Btn label={armed ? "Tap again to confirm" : "Reset everything"} icon={ICON_TRASH} kind="ghost" onClick={resetAll} />
      </section>

      <div className="sticky bottom-0 z-10 space-y-2 rounded-xl border p-2" style={{ ...borderStyle, background: "rgba(128,128,128,0.2)", backdropFilter: "blur(10px)" }}>
        {notice.text !== "" ? (
          <div role="status" aria-live="polite" className="rounded-lg border p-2 text-sm" style={notice.bad ? amberStyle : activeStyle}>{notice.text}</div>
        ) : null}
        <div className="flex gap-2 overflow-x-auto">
          <Btn label="Copy result" icon={ICON_COPY} kind="primary" disabled={!hasOutput} onClick={() => void doCopy(conv.output, "Result")} />
          <Btn label={playing ? "Stop" : "Play"} icon={playing ? ICON_STOP : ICON_PLAY} kind="secondary" disabled={!canPlay && !playing} onClick={togglePlay} />
          <Btn label="Download WAV" icon={ICON_DOWNLOAD} kind="secondary" disabled={!canPlay} onClick={downloadWav} />
          <Btn label="Download .txt" icon={ICON_DOWNLOAD} kind="secondary" disabled={!hasOutput} onClick={downloadTxt} />
          {canShare ? <Btn label="Share" icon={ICON_SHARE} kind="secondary" disabled={!hasOutput} onClick={() => void shareResult()} /> : null}
        </div>
      </div>
    </div>
  );
}
