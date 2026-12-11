"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  DEFAULT_SETTINGS,
  EXAMPLE_TEXT,
  MAX_CHARS,
  MAX_FILE_BYTES,
  MAX_RULES,
  RATE_CHIPS,
  SETTINGS_KEY,
  SLEEP_CHOICES,
  applyRules,
  cleanSettings,
  detectScript,
  estimateMinutes,
  formatMinutes,
  preferredPrefixes,
  prepareText,
  scriptLabel,
  voiceMatchesScript,
} from "../../lib/speech-reader-engine";
import type { Settings } from "../../lib/speech-reader-engine";

const BTN =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const amberStyle = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const redStyle = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };

const ICON_PLAY = "M8 5v14l11-7z";
const ICON_PAUSE = "M6 5h4v14H6zM14 5h4v14h-4z";
const ICON_STOP = "M6 6h12v12H6z";
const ICON_PREV = "M6 6h2v12H6zM9.5 12L18 6v12z";
const ICON_NEXT = "M16 6h2v12h-2zM6 18V6l8.5 6z";
const ICON_COPY = "M8 8h11v13H8zM5 3h11v3";
const ICON_DOWNLOAD = "M12 3v12m0 0l-4-4m4 4l4-4M5 21h14";
const ICON_UPLOAD = "M12 21V9m0 0l-4 4m4-4l4 4M5 3h14";
const ICON_PASTE = "M9 4h6v3H9zM7 6H5v15h14V6h-2";
const ICON_TRASH = "M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14";
const ICON_SHARE = "M4 12v7h16v-7M12 3v12m0-12L8 7m4-4l4 4";
const ICON_SPARK = "M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z";
const ICON_REFRESH = "M20 11a8 8 0 10-2 6M20 4v7h-7";

function Svg(props: { d: string; fill?: boolean }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill={props.fill ? "currentColor" : "none"}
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

function Btn(props: {
  label: string;
  d: string;
  fill?: boolean;
  kind?: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  const cls =
    props.kind === "primary" ? "btn-primary" : props.kind === "ghost" ? "btn-ghost" : "btn-secondary";
  return (
    <button type="button" className={`${cls} ${BTN}`} disabled={props.disabled} onClick={props.onClick}>
      <Svg d={props.d} fill={props.fill} />
      <span>{props.label}</span>
    </button>
  );
}

function IconBtn(props: { label: string; d: string; disabled?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      className={`btn-secondary ${BTN}`}
      aria-label={props.label}
      title={props.label}
      disabled={props.disabled}
      onClick={props.onClick}
    >
      <Svg d={props.d} fill />
    </button>
  );
}

function Chip(props: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      className="chip min-h-11"
      aria-pressed={props.active}
      style={props.active ? activeStyle : borderStyle}
      onClick={props.onClick}
    >
      {props.label}
    </button>
  );
}

function Stat(props: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-2 text-center" style={borderStyle}>
      <div className="text-base font-semibold">{props.value}</div>
      <div className="text-xs opacity-70">{props.label}</div>
    </div>
  );
}

function Check(props: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex min-h-11 items-center gap-3 rounded-lg border px-3 text-sm" style={borderStyle}>
      <input
        type="checkbox"
        className="h-5 w-5"
        checked={props.checked}
        onChange={(e) => props.onChange(e.target.checked)}
      />
      <span>{props.label}</span>
    </label>
  );
}

async function copyText(value: string) {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
  }
  try {
    const area = document.createElement("textarea");
    area.value = value;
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
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function pause(ms: number) {
  return new Promise<void>((resolve) => {
    window.setTimeout(() => resolve(), ms);
  });
}

function readWithReader(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve(String(reader.result ?? ""));
    };
    reader.onerror = () => {
      reject(new Error("read"));
    };
    reader.readAsText(file);
  });
}

async function readTextFile(file: File) {
  const waits = [0, 300, 900];
  for (const wait of waits) {
    if (wait > 0) {
      await pause(wait);
    }
    try {
      return await file.text();
    } catch {
    }
    try {
      return await readWithReader(file);
    } catch {
    }
  }
  throw new Error("read");
}

function fmtN(n: number) {
  return n.toLocaleString("en-US");
}

export default function TextToSpeechReaderTool() {
  const [text, setText] = useState("");
  const [s, setS] = useState(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);
  const [voices, setVoices] = useState([] as SpeechSynthesisVoice[]);
  const [supported, setSupported] = useState(true);
  const [status, setStatus] = useState("idle");
  const [idx, setIdx] = useState(0);
  const [notice, setNotice] = useState("");
  const [noticeBad, setNoticeBad] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [fileKey, setFileKey] = useState(0);
  const [readFailed, setReadFailed] = useState(false);
  const [armedReset, setArmedReset] = useState(false);
  const [ruleFind, setRuleFind] = useState("");
  const [ruleSay, setRuleSay] = useState("");
  const [dragging, setDragging] = useState(false);

  const playingRef = useRef(false);
  const runIdRef = useRef(0);
  const idxRef = useRef(0);
  const chunksRef = useRef([] as string[]);
  const settingsRef = useRef(DEFAULT_SETTINGS);
  const voicesRef = useRef([] as SpeechSynthesisVoice[]);
  const utterRef = useRef(null as unknown as SpeechSynthesisUtterance);
  const sleepTimerRef = useRef(0);
  const noticeTimerRef = useRef(0);
  const resetTimerRef = useRef(0);
  const listRef = useRef(null as unknown as HTMLDivElement);
  const activeRef = useRef(null as unknown as HTMLButtonElement);
  const fileRef = useRef(null as unknown as HTMLInputElement);

  const prepared = useMemo(
    () => prepareText(text, s.cleanBreaks, s.skipLinks, s.skipNotes),
    [text, s.cleanBreaks, s.skipLinks, s.skipNotes],
  );
  const script = useMemo(() => detectScript(text), [text]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        setS(cleanSettings(JSON.parse(raw)));
      }
    } catch {
    }
    setLoaded(true);
    setCanShare(typeof navigator.share === "function");
    if (!("speechSynthesis" in window)) {
      setSupported(false);
    }
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) {
      return undefined;
    }
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
    } catch {
    }
    return undefined;
  }, [s, loaded]);

  useEffect(() => {
    if (!("speechSynthesis" in window)) {
      return undefined;
    }
    const synth = window.speechSynthesis;
    const load = () => {
      setVoices(Array.from(synth.getVoices()));
    };
    load();
    synth.addEventListener("voiceschanged", load);
    const timer = window.setTimeout(load, 800);
    return () => {
      synth.removeEventListener("voiceschanged", load);
      window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    settingsRef.current = s;
    voicesRef.current = voices;
    return undefined;
  }, [s, voices]);

  useEffect(() => {
    chunksRef.current = prepared.chunks;
    halt();
    setStatus("idle");
    idxRef.current = 0;
    setIdx(0);
    return undefined;
  }, [prepared.chunks]);

  useEffect(() => {
    return () => {
      runIdRef.current += 1;
      playingRef.current = false;
      window.clearTimeout(sleepTimerRef.current);
      window.clearTimeout(noticeTimerRef.current);
      window.clearTimeout(resetTimerRef.current);
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    const list = listRef.current;
    const el = activeRef.current;
    if (status === "playing" && list && el) {
      list.scrollTop = Math.max(0, el.offsetTop - list.clientHeight / 2);
    }
    return undefined;
  }, [idx, status]);

  function flash(message: string, bad?: boolean) {
    setNotice(message);
    setNoticeBad(bad === true);
    window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => setNotice(""), 4200);
  }

  function patch(p: Partial<Settings>) {
    setS((prev) => ({ ...prev, ...p }));
  }

  function moveTo(i: number) {
    idxRef.current = i;
    setIdx(i);
  }

  function halt() {
    runIdRef.current += 1;
    playingRef.current = false;
    window.clearTimeout(sleepTimerRef.current);
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }

  function finishReading() {
    halt();
    setStatus("idle");
    moveTo(0);
    flash("Finished reading.");
  }

  function startSleepTimer() {
    window.clearTimeout(sleepTimerRef.current);
    const mins = settingsRef.current.sleepMin;
    if (mins > 0) {
      sleepTimerRef.current = window.setTimeout(() => {
        halt();
        setStatus("paused");
        flash("Sleep timer ended. Reading is paused.");
      }, mins * 60000);
    }
  }

  function speakChunk(index: number, runId: number) {
    if (runIdRef.current !== runId) {
      return;
    }
    const list = chunksRef.current;
    if (index >= list.length) {
      finishReading();
      return;
    }
    const cfg = settingsRef.current;
    const spoken = applyRules(list[index] ?? "", cfg.rules);
    if (spoken.trim() === "") {
      moveTo(index + 1);
      speakChunk(index + 1, runId);
      return;
    }
    const u = new SpeechSynthesisUtterance(spoken);
    const picked = voicesRef.current.find((v) => v.voiceURI === cfg.voiceUri);
    if (picked) {
      u.voice = picked;
      u.lang = picked.lang;
    }
    u.rate = cfg.rate;
    u.pitch = cfg.pitch;
    u.volume = cfg.volume;
    u.onend = () => {
      if (runIdRef.current !== runId) {
        return;
      }
      if (!playingRef.current) {
        return;
      }
      moveTo(index + 1);
      speakChunk(index + 1, runId);
    };
    u.onerror = (e) => {
      if (runIdRef.current !== runId) {
        return;
      }
      const code = String(e.error);
      if (code === "interrupted") {
        return;
      }
      if (code === "canceled") {
        return;
      }
      halt();
      setStatus("paused");
      flash(
        code === "not-allowed"
          ? "The browser blocked speech. Tap Play again."
          : "The voice stopped with an error (" + code + "). Try another voice.",
        true,
      );
    };
    utterRef.current = u;
    window.speechSynthesis.speak(u);
  }

  function play(from: number) {
    if (!("speechSynthesis" in window)) {
      flash("This browser has no speech engine.", true);
      return;
    }
    const list = chunksRef.current;
    if (list.length === 0) {
      flash("Add some text first.", true);
      return;
    }
    halt();
    const start = from >= list.length ? 0 : Math.max(0, from);
    moveTo(start);
    playingRef.current = true;
    setStatus("playing");
    const runId = runIdRef.current;
    startSleepTimer();
    window.setTimeout(() => {
      if (runIdRef.current === runId) {
        speakChunk(start, runId);
      }
    }, 90);
  }

  function pauseReading() {
    halt();
    setStatus("paused");
  }

  function stopReading() {
    halt();
    setStatus("idle");
    moveTo(0);
  }

  function togglePlay() {
    if (status === "playing") {
      pauseReading();
      return;
    }
    play(idxRef.current);
  }

  function jump(target: number) {
    const last = chunksRef.current.length - 1;
    if (last < 0) {
      return;
    }
    const t = Math.min(last, Math.max(0, target));
    if (playingRef.current) {
      play(t);
    } else {
      moveTo(t);
    }
  }

  function loadText(value: string, label: string) {
    if (value.length > MAX_CHARS) {
      setText(value.slice(0, MAX_CHARS));
      flash(label + " It was cut to the first 200,000 characters.", true);
    } else {
      setText(value);
      flash(label + " " + fmtN(value.length) + " characters.");
    }
  }

  function changeText(value: string) {
    if (value.length > MAX_CHARS) {
      setText(value.slice(0, MAX_CHARS));
      flash("Only the first 200,000 characters are kept.", true);
      return;
    }
    setText(value);
  }

  async function pasteText() {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip.trim() === "") {
        flash("The clipboard is empty.", true);
        return;
      }
      loadText(clip, "Pasted.");
    } catch {
      flash("Your browser blocked clipboard reading. Long-press the box and choose Paste instead.", true);
    }
  }

  async function onFile(file: File) {
    setReadFailed(false);
    if (file.size > MAX_FILE_BYTES) {
      flash("That file is over 1 MB. Open a smaller .txt or .md file, or paste part of it.", true);
      setFileKey((k) => k + 1);
      return;
    }
    try {
      const content = await readTextFile(file);
      if (content.includes("\u0000")) {
        flash("That looks like a binary file, not plain text.", true);
      } else {
        loadText(content, "Opened " + file.name + ".");
      }
    } catch {
      setReadFailed(true);
      flash("Your phone would not let the page read that file. Refresh the page and pick it again.", true);
    }
    setFileKey((k) => k + 1);
  }

  async function copyAll() {
    if (prepared.text === "") {
      flash("There is no text to copy.", true);
      return;
    }
    const ok = await copyText(prepared.text);
    flash(ok ? "Text copied." : "Copy was blocked by the browser.", !ok);
  }

  function downloadText() {
    if (prepared.text === "") {
      flash("There is no text to download.", true);
      return;
    }
    saveBlob("speech-text.txt", new Blob([prepared.text], { type: "text/plain;charset=utf-8" }));
    flash("Downloaded speech-text.txt");
  }

  async function shareText() {
    if (prepared.text === "") {
      flash("There is no text to share.", true);
      return;
    }
    try {
      await navigator.share({ title: "Text to read", text: prepared.text.slice(0, 20000) });
    } catch (err) {
      const name = err instanceof Error ? err.name : "";
      if (name !== "AbortError") {
        flash("Sharing was not possible here.", true);
      }
    }
  }

  function pickBestVoice() {
    if (voices.length === 0) {
      flash("No voices found yet. See the note about installing a voice.", true);
      return;
    }
    const prefixes = preferredPrefixes(script);
    for (const p of prefixes) {
      const matches = voices.filter((v) => v.lang.toLowerCase().replace("_", "-").startsWith(p));
      const local = matches.find((v) => v.localService);
      const pick = local ?? matches[0];
      if (pick) {
        patch({ voiceUri: pick.voiceURI });
        flash("Voice set to " + pick.name + " (" + pick.lang + ").");
        return;
      }
    }
    flash(
      "No voice for " + scriptLabel(script) + " on this device. Install one in your text-to-speech settings.",
      true,
    );
  }

  function addRule() {
    const find = ruleFind.trim();
    if (find === "") {
      flash("Type the word as it is written first.", true);
      return;
    }
    const key = find.toLowerCase();
    const rest = s.rules.filter((r) => r.find.toLowerCase() !== key);
    if (rest.length >= MAX_RULES) {
      flash("You can keep up to 50 pronunciation fixes.", true);
      return;
    }
    patch({ rules: [...rest, { find: find.slice(0, 60), say: ruleSay.trim().slice(0, 100) }] });
    setRuleFind("");
    setRuleSay("");
    flash("Pronunciation fix saved. It applies from the next sentence.");
  }

  function removeRule(find: string) {
    patch({ rules: s.rules.filter((r) => r.find !== find) });
  }

  function resetAll() {
    if (!armedReset) {
      setArmedReset(true);
      window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = window.setTimeout(() => setArmedReset(false), 5000);
      flash("Tap Reset settings again to confirm.");
      return;
    }
    window.clearTimeout(resetTimerRef.current);
    setArmedReset(false);
    setS(DEFAULT_SETTINGS);
    flash("Settings and pronunciation fixes were reset.");
  }

  const filterText = s.langFilter.trim().toLowerCase();
  const shownVoices = voices
    .filter((v) => {
      const label = (v.name + " " + v.lang).toLowerCase();
      const hit = filterText === "" ? true : label.includes(filterText);
      return hit ? true : v.voiceURI === s.voiceUri;
    })
    .sort((a, b) => {
      const byLang = a.lang.localeCompare(b.lang);
      return byLang !== 0 ? byLang : a.name.localeCompare(b.name);
    });
  const voice = voices.find((v) => v.voiceURI === s.voiceUri);

  let scriptNote = "";
  if (script !== "latin" && text.trim() !== "") {
    if (!voice) {
      scriptNote =
        "This text looks like " +
        scriptLabel(script) +
        ". Tap Best voice for this text, because the default voice may not read it.";
    } else if (!voiceMatchesScript(script, voice.lang)) {
      scriptNote =
        "This text looks like " +
        scriptLabel(script) +
        ", but the chosen voice is " +
        voice.lang +
        ". It may read it badly or skip it.";
    }
  }
  const onlineNote =
    voice && !voice.localService
      ? "This is an online voice. It may send each sentence to the company that runs the voice. Pick a voice without the online label for private text."
      : "";

  const total = prepared.chunks.length;
  const minutes = estimateMinutes(prepared.words, s.rate);
  const winStart = Math.max(0, Math.min(idx - 8, total - 40));
  const winEnd = Math.min(total, winStart + 40);
  const windowItems = prepared.chunks.slice(winStart, winEnd);
  const progressLine =
    total === 0
      ? "Add text to begin."
      : "Sentence " +
        Math.min(idx + 1, total) +
        " of " +
        total +
        (status === "playing" ? " - reading" : status === "paused" ? " - paused" : "");

  return (
    <div className="space-y-4">
      {supported ? null : (
        <div role="alert" className="rounded-lg border p-3 text-sm" style={redStyle}>
          This browser has no built-in speech engine, so the reader cannot speak. Try Chrome, Edge or Safari
          on your phone or computer.
        </div>
      )}

      <section className="card space-y-3 p-4">
        <h2 className="text-lg font-semibold">1. Add your text</h2>
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const f = e.dataTransfer.files[0];
            if (f) {
              void onFile(f);
            }
          }}
        >
          <textarea
            className="input h-48 w-full resize-y"
            style={dragging ? activeStyle : undefined}
            aria-label="Text to read aloud"
            placeholder="Paste or type text here, or open a .txt file. Then press Play. Tip: tap Load example to hear it work."
            value={text}
            onChange={(e) => changeText(e.target.value)}
          />
        </div>
        <input
          key={fileKey}
          ref={fileRef}
          type="file"
          accept=".txt,.md,.text,text/plain,text/markdown"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) {
              void onFile(f);
            }
          }}
        />
        <div className="flex flex-wrap gap-2">
          <Btn label="Paste" d={ICON_PASTE} onClick={() => void pasteText()} />
          <Btn label="Open file" d={ICON_UPLOAD} onClick={() => fileRef.current.click()} />
          <Btn label="Load example" d={ICON_SPARK} onClick={() => loadText(EXAMPLE_TEXT, "Example loaded.")} />
          <Btn label="Copy text" d={ICON_COPY} disabled={text === ""} onClick={() => void copyAll()} />
          <Btn label="Download .txt" d={ICON_DOWNLOAD} disabled={text === ""} onClick={downloadText} />
          {canShare ? <Btn label="Share" d={ICON_SHARE} disabled={text === ""} onClick={() => void shareText()} /> : null}
          <Btn
            label="Clear"
            d={ICON_TRASH}
            kind="ghost"
            disabled={text === ""}
            onClick={() => {
              setText("");
              flash("Text cleared.");
            }}
          />
        </div>
        {readFailed ? (
          <div role="alert" className="flex flex-wrap items-center gap-2 rounded-lg border p-3 text-sm" style={redStyle}>
            <span>The file could not be read.</span>
            <Btn label="Refresh page" d={ICON_REFRESH} onClick={() => window.location.reload()} />
          </div>
        ) : null}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat label="Words" value={fmtN(prepared.words)} />
          <Stat label="Characters" value={fmtN(prepared.text.length)} />
          <Stat label="Sentences" value={fmtN(total)} />
          <Stat label="Listening time" value={total === 0 ? "0 min" : formatMinutes(minutes)} />
        </div>
      </section>

      <section className="card space-y-3 p-4">
        <h2 className="text-lg font-semibold">2. Pick a voice and speed</h2>
        {voices.length === 0 && supported ? (
          <div className="rounded-lg border p-3 text-sm" style={amberStyle}>
            No voices have shown up yet. Wait a second, or open your device text-to-speech settings, install a
            voice, then reload this page.
          </div>
        ) : null}
        <div className="space-y-2">
          <label className="block text-sm font-medium" htmlFor="tgp-voice">
            Voice
          </label>
          <select
            id="tgp-voice"
            className="input min-h-11 w-full"
            value={s.voiceUri}
            onChange={(e) => patch({ voiceUri: e.target.value })}
          >
            <option value="">Device default voice</option>
            {shownVoices.map((v, k) => (
              <option key={v.voiceURI + "-" + k} value={v.voiceURI}>
                {v.name + " (" + v.lang + ")" + (v.localService ? "" : " - online voice")}
              </option>
            ))}
          </select>
          <input
            className="input min-h-11 w-full"
            aria-label="Filter voices"
            placeholder="Filter voices, for example en-GB, ur or Google"
            value={s.langFilter}
            onChange={(e) => patch({ langFilter: e.target.value })}
          />
          <div className="flex flex-wrap gap-2">
            <Btn label="Best voice for this text" d={ICON_SPARK} onClick={pickBestVoice} />
          </div>
          <p className="text-xs opacity-70">
            {voices.length > 0 ? fmtN(voices.length) + " voices found on this device. " : ""}
            Changes apply from the next sentence.
          </p>
        </div>
        {scriptNote !== "" ? (
          <div role="alert" className="rounded-lg border p-3 text-sm" style={amberStyle}>
            {scriptNote}
          </div>
        ) : null}
        {onlineNote !== "" ? (
          <div className="rounded-lg border p-3 text-sm" style={amberStyle}>
            {onlineNote}
          </div>
        ) : null}

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm font-medium">
            <span>Speed</span>
            <span>{s.rate.toFixed(2)}x</span>
          </div>
          <input
            type="range"
            className="h-8 w-full"
            min="0.5"
            max="2"
            step="0.05"
            value={s.rate}
            aria-label="Speed"
            onChange={(e) => patch({ rate: Number(e.target.value) })}
          />
          <div className="flex flex-wrap gap-2">
            {RATE_CHIPS.map((r) => (
              <Chip key={r} label={r + "x"} active={Math.abs(s.rate - r) < 0.01} onClick={() => patch({ rate: r })} />
            ))}
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-sm font-medium">
              <span>Pitch</span>
              <span>{s.pitch.toFixed(2)}</span>
            </div>
            <input
              type="range"
              className="h-8 w-full"
              min="0.5"
              max="2"
              step="0.05"
              value={s.pitch}
              aria-label="Pitch"
              onChange={(e) => patch({ pitch: Number(e.target.value) })}
            />
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-between text-sm font-medium">
              <span>Volume</span>
              <span>{Math.round(s.volume * 100)}%</span>
            </div>
            <input
              type="range"
              className="h-8 w-full"
              min="0"
              max="1"
              step="0.05"
              value={s.volume}
              aria-label="Volume"
              onChange={(e) => patch({ volume: Number(e.target.value) })}
            />
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-3">
          <Check label="Fix broken lines" checked={s.cleanBreaks} onChange={(v) => patch({ cleanBreaks: v })} />
          <Check label="Skip web links" checked={s.skipLinks} onChange={(v) => patch({ skipLinks: v })} />
          <Check label="Skip [notes] in brackets" checked={s.skipNotes} onChange={(v) => patch({ skipNotes: v })} />
        </div>

        <div className="space-y-2">
          <div className="text-sm font-medium">Sleep timer (pauses reading after this long)</div>
          <div className="flex flex-wrap gap-2">
            {SLEEP_CHOICES.map((m) => (
              <Chip
                key={m}
                label={m === 0 ? "Off" : m + " min"}
                active={s.sleepMin === m}
                onClick={() => patch({ sleepMin: m })}
              />
            ))}
          </div>
          <p className="text-xs opacity-70">The timer starts again each time you press Play or Resume.</p>
        </div>
      </section>

      <details className="card p-4">
        <summary className="min-h-11 cursor-pointer text-lg font-semibold">
          3. Pronunciation fixes ({s.rules.length})
        </summary>
        <div className="mt-3 space-y-3">
          <p className="text-sm opacity-80">
            If a name or abbreviation sounds wrong, write it the way it should sound. English words match as
            whole words, ignoring capitals. Leave the second box empty to skip a word. Fixes change only what is
            spoken, not your text.
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            <input
              className="input min-h-11 w-full"
              aria-label="Written as"
              placeholder="Written as (for example GIF)"
              value={ruleFind}
              onChange={(e) => setRuleFind(e.target.value)}
            />
            <input
              className="input min-h-11 w-full"
              aria-label="Say it as"
              placeholder="Say it as (for example jiff)"
              value={ruleSay}
              onChange={(e) => setRuleSay(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Btn label="Save fix" d={ICON_SPARK} kind="primary" onClick={addRule} />
            <Btn
              label="Clear all fixes"
              d={ICON_TRASH}
              kind="ghost"
              disabled={s.rules.length === 0}
              onClick={() => patch({ rules: [] })}
            />
          </div>
          {s.rules.length === 0 ? (
            <p className="text-sm opacity-70">No fixes yet.</p>
          ) : (
            <ul className="space-y-2">
              {s.rules.map((r) => (
                <li
                  key={r.find}
                  className="flex items-center justify-between gap-2 rounded-lg border p-2 text-sm"
                  style={borderStyle}
                >
                  <span className="min-w-0 break-words">
                    <strong>{r.find}</strong> {"->"} {r.say === "" ? "(skipped)" : r.say}
                  </span>
                  <Btn label="Remove" d={ICON_TRASH} kind="ghost" onClick={() => removeRule(r.find)} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </details>

      <section className="card space-y-3 p-4">
        <h2 className="text-lg font-semibold">4. Listen and follow along</h2>
        {total === 0 ? (
          <p className="text-sm opacity-70">
            Your sentences will appear here once you add text. Tap Load example to try it.
          </p>
        ) : (
          <>
            <div ref={listRef} className="relative max-h-72 space-y-1 overflow-y-auto rounded-lg border p-2" style={borderStyle}>
              {windowItems.map((c, k) => {
                const i = winStart + k;
                const isActive = i === idx;
                return (
                  <button
                    key={i}
                    type="button"
                    ref={isActive ? activeRef : undefined}
                    aria-current={isActive ? "true" : undefined}
                    className="block min-h-11 w-full rounded-lg border px-3 py-2 text-left text-sm"
                    style={isActive ? activeStyle : { borderColor: "transparent" }}
                    onClick={() => play(i)}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
            <p className="text-xs opacity-70">
              Showing sentences {winStart + 1} to {winEnd} of {fmtN(total)}. Tap one to start reading from it.
            </p>
          </>
        )}
      </section>

      <section className="card space-y-2 p-4 text-sm">
        <h2 className="text-base font-semibold">What this tool can do, and its limits</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Reads up to 200,000 pasted characters, or a .txt or .md file up to 1 MB.</li>
          <li>The voices come from your device. This page cannot add new ones or save the speech as an audio file.</li>
          <li>Voices marked online may send each sentence to the company behind the voice.</li>
          <li>Pause stops the voice, and Resume starts the current sentence again.</li>
          <li>Reading may stop if you lock the screen or switch apps, so keep this page open while you listen.</li>
          <li>Only your settings and pronunciation fixes are remembered. Your text is not stored.</li>
        </ul>
        <div className="pt-1">
          <Btn
            label={armedReset ? "Tap again to confirm" : "Reset settings"}
            d={ICON_REFRESH}
            kind="ghost"
            onClick={resetAll}
          />
        </div>
      </section>

      <div
        className="sticky bottom-0 z-10 rounded-xl border p-2"
        style={{ ...borderStyle, background: "rgba(128,128,128,0.2)", backdropFilter: "blur(10px)" }}
      >
        {notice !== "" ? (
          <div
            role="status"
            aria-live="polite"
            className="mb-2 rounded-lg border p-2 text-center text-sm"
            style={noticeBad ? redStyle : activeStyle}
          >
            {notice}
          </div>
        ) : null}
        <div className="mb-2 text-center text-xs opacity-80">{progressLine}</div>
        <div className="grid grid-cols-[1fr_2fr_1fr_1fr] gap-2">
          <IconBtn label="Previous sentence" d={ICON_PREV} disabled={total === 0} onClick={() => jump(idx - 1)} />
          <button
            type="button"
            className={`btn-primary ${BTN}`}
            disabled={total === 0}
            onClick={togglePlay}
          >
            <Svg d={status === "playing" ? ICON_PAUSE : ICON_PLAY} fill />
            <span>{status === "playing" ? "Pause" : status === "paused" ? "Resume" : "Play"}</span>
          </button>
          <IconBtn label="Next sentence" d={ICON_NEXT} disabled={total === 0} onClick={() => jump(idx + 1)} />
          <IconBtn label="Stop" d={ICON_STOP} disabled={total === 0} onClick={stopReading} />
        </div>
      </div>
    </div>
  );
}
