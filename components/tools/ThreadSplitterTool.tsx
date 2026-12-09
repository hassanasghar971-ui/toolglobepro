"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, ReactNode } from "react";
import {
  DEFAULT_SETTINGS,
  EXAMPLE_TEXT,
  MAX_CLOSING,
  MAX_FILE_BYTES,
  MAX_INPUT_CHARS,
  MAX_LIMIT,
  MAX_POSTS,
  MAX_SPARE,
  MIN_LIMIT,
  NUMBERING,
  PLATFORMS,
  formatBytes,
  intentUrl,
  joinPosts,
  mergeSettings,
  platformById,
  splitThread,
} from "../../lib/thread-splitter-engine";
import type { Settings } from "../../lib/thread-splitter-engine";

const BTN = "inline-flex min-h-11 items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-50";
const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const amberStyle = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const redStyle = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };
const STORAGE_KEY = "tgp-thread-split-settings";

const ICON_DOWNLOAD = "M12 3v12m0 0l-4-4m4 4l4-4M4 17v3h16v-3";
const ICON_COPY = "M9 9h11v11H9zM5 15H4V4h11v1";
const ICON_SHARE = "M4 12v7h16v-7M12 3v12M8 7l4-4 4 4";
const ICON_UNDO = "M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3";
const ICON_TRASH = "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3";
const ICON_LEFT = "M15 5l-7 7 7 7";
const ICON_RIGHT = "M9 5l7 7-7 7";
const ICON_OPEN = "M14 4h6v6M20 4l-9 9M18 14v6H4V6h6";

function Svg(props: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={props.d} />
    </svg>
  );
}

function Chip(props: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className="chip min-h-11" aria-pressed={props.on} style={props.on ? activeStyle : borderStyle} onClick={props.onClick}>
      {props.children}
    </button>
  );
}

function Stat(props: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-2 text-center" style={borderStyle}>
      <div className="text-lg font-semibold">{props.value}</div>
      <div className="text-xs opacity-70">{props.label}</div>
    </div>
  );
}

function pause(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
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

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    /* fall back to the old way */
  }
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

function readWithReader(file: File): Promise<ArrayBuffer> {
  return new Promise<ArrayBuffer>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => {
      if (r.result instanceof ArrayBuffer) resolve(r.result);
      else reject(new Error("read"));
    };
    r.onerror = () => reject(new Error("read"));
    r.readAsArrayBuffer(file);
  });
}

async function readBuffer(file: File): Promise<ArrayBuffer> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await file.arrayBuffer();
    } catch {
      /* try the reader next */
    }
    try {
      return await readWithReader(file);
    } catch {
      /* wait, then try again */
    }
    await pause(attempt === 0 ? 150 : 600);
  }
  throw new Error("read failed");
}

export default function ThreadSplitterTool() {
  const [text, setText] = useState("");
  const [backup, setBackup] = useState({ has: false, text: "" });
  const [s, setS] = useState(DEFAULT_SETTINGS as Settings);
  const [customStr, setCustomStr] = useState(String(DEFAULT_SETTINGS.custom));
  const [loaded, setLoaded] = useState(false);
  const [view, setView] = useState("list");
  const [step, setStep] = useState(0);
  const [msg, setMsg] = useState({ text: "", bad: false });
  const [notice, setNotice] = useState({ text: "", refresh: false });
  const [canShare, setCanShare] = useState(false);
  const [fileKey, setFileKey] = useState(0);

  const resultsRef = useRef(null as unknown as HTMLDivElement);
  const timerRef = useRef(0);

  const platform = platformById(s.platformId);
  const parsed = parseInt(customStr, 10);
  const customLimit = Number.isFinite(parsed) ? Math.min(MAX_LIMIT, Math.max(MIN_LIMIT, parsed)) : DEFAULT_SETTINGS.custom;
  const limit = platform.id === "custom" ? customLimit : platform.limit;
  const mode = platform.mode;

  const result = useMemo(
    () =>
      splitThread(text, {
        limit,
        mode,
        numbering: s.numbering,
        numLine: s.numLine,
        oneParaPerPost: s.oneParaPerPost,
        joinLines: s.joinLines,
        spare: s.spare,
        closing: s.closing,
      }),
    [text, limit, mode, s.numbering, s.numLine, s.oneParaPerPost, s.joinLines, s.spare, s.closing],
  );

  const posts = result.posts;
  const total = posts.length;
  const stepIdx = Math.min(step, Math.max(0, total - 1));
  const maxCount = posts.reduce((m, p) => Math.max(m, p.count), 0);
  const hasOver = posts.some((p) => p.over);
  const hasText = total > 0;

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const m = mergeSettings(JSON.parse(raw));
        setS(m);
        setCustomStr(String(m.custom));
      }
    } catch {
      /* ignore broken saved settings */
    }
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...s, custom: customLimit }));
    } catch {
      /* storage may be blocked */
    }
    return undefined;
  }, [loaded, s, customLimit]);

  useEffect(() => {
    const nav = navigator as unknown as { share?: unknown };
    setCanShare(typeof nav.share === "function");
    return undefined;
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current !== 0) window.clearTimeout(timerRef.current);
    };
  }, []);

  function flash(message: string, bad?: boolean) {
    setMsg({ text: message, bad: bad === true });
    if (timerRef.current !== 0) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setMsg({ text: "", bad: false }), 3800);
  }

  function setSetting(patch: Partial<Settings>) {
    setS((prev) => ({ ...prev, ...patch }));
  }

  function scrollToResults() {
    window.setTimeout(() => {
      const el = resultsRef.current;
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  }

  function replaceText(next: string, message: string, scroll: boolean) {
    setBackup({ has: text !== "", text });
    setText(next);
    setStep(0);
    flash(message);
    if (scroll) scrollToResults();
  }

  function restoreText() {
    if (!backup.has) return;
    setText(backup.text);
    setBackup({ has: false, text: "" });
    flash("Previous text restored.");
  }

  async function pasteFromClipboard() {
    try {
      const t = await navigator.clipboard.readText();
      if (t.trim() === "") {
        flash("The clipboard is empty.", true);
        return;
      }
      replaceText(t, "Pasted from the clipboard.", true);
    } catch {
      flash("Your browser blocked clipboard access. Long-press inside the box and choose Paste.", true);
    }
  }

  async function loadFile(file: File) {
    setNotice({ text: "", refresh: false });
    const lower = file.name.toLowerCase();
    const textName = lower.endsWith(".txt") ? true : lower.endsWith(".md") ? true : lower.endsWith(".text");
    const textType = file.type.startsWith("text/");
    if (!textName && !textType) {
      setNotice({
        text: "That does not look like a plain text file (.txt or .md). Word and PDF files cannot be read here. Open the file, copy the text, and tap Paste.",
        refresh: false,
      });
      return;
    }
    if (file.size === 0) {
      setNotice({
        text: "That file is empty (0 bytes). If it came from the cloud, wait for it to download and try again.",
        refresh: false,
      });
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setNotice({
        text: "That file is " + formatBytes(file.size) + ". The limit here is " + formatBytes(MAX_FILE_BYTES) + ".",
        refresh: false,
      });
      return;
    }
    let buf: ArrayBuffer;
    try {
      buf = await readBuffer(file);
    } catch {
      setNotice({
        text: "Your phone could not read this file. It may still be downloading from the cloud, or the picker lost access. Refresh the page and pick it again.",
        refresh: true,
      });
      return;
    }
    const decoded = new TextDecoder("utf-8").decode(buf);
    if (decoded.indexOf("\u0000") >= 0) {
      setNotice({
        text: "This file looks like binary data, not text. Open it in an editor, copy the text, and tap Paste.",
        refresh: false,
      });
      return;
    }
    const clean = decoded.charCodeAt(0) === 0xfeff ? decoded.slice(1) : decoded;
    if (clean.length > MAX_INPUT_CHARS) {
      setNotice({
        text: "That file has " + clean.length.toLocaleString() + " characters and the limit is " + MAX_INPUT_CHARS.toLocaleString() + ". Cut it into parts first, for example with the Text File Splitter.",
        refresh: false,
      });
      return;
    }
    replaceText(clean, "Opened " + file.name + ".", true);
  }

  function onPick(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    setFileKey((k) => k + 1);
    if (f) void loadFile(f);
  }

  async function doCopy(value: string, what: string) {
    const ok = await copyText(value);
    flash(ok ? what + " copied." : "Copy failed. Select the text and copy it by hand.", !ok);
  }

  async function copyStep(advance: boolean) {
    const p = posts[stepIdx];
    if (!p) return;
    const ok = await copyText(p.text);
    if (!ok) {
      flash("Copy failed. Select the text and copy it by hand.", true);
      return;
    }
    if (advance && stepIdx < total - 1) {
      setStep(stepIdx + 1);
      flash("Post " + (stepIdx + 1) + " copied. Next one is ready.");
    } else {
      flash("Post " + (stepIdx + 1) + " copied.");
    }
  }

  function downloadAll() {
    if (!hasText) return;
    saveBlob("thread-posts.txt", new Blob([joinPosts(posts, s.divider)], { type: "text/plain;charset=utf-8" }));
    flash("Saved thread-posts.txt with " + total + " post" + (total === 1 ? "" : "s") + ".");
  }

  async function shareAll() {
    if (!hasText) return;
    const nav = navigator as unknown as { share?: (d: object) => Promise<void> };
    const doShare = nav.share;
    if (typeof doShare !== "function") {
      flash("Sharing is not available in this browser. Use Copy or Download.", true);
      return;
    }
    try {
      await doShare.call(navigator, { title: "Thread posts", text: joinPosts(posts, s.divider) });
    } catch (e) {
      if (!(e instanceof Error && e.name === "AbortError")) {
        flash("Sharing failed. Use Copy or Download.", true);
      }
    }
  }

  function resetSettings() {
    setS(DEFAULT_SETTINGS);
    setCustomStr(String(DEFAULT_SETTINGS.custom));
    flash("Settings reset to the defaults.");
  }

  function renderBar(p: { count: number; over: boolean }) {
    const pct = Math.min(100, Math.round((p.count / limit) * 100));
    const color = p.over ? "rgba(239,68,68,0.85)" : pct >= 90 ? "rgba(245,158,11,0.85)" : "rgba(34,197,94,0.85)";
    return (
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full" style={{ background: "rgba(128,128,128,0.25)" }}>
        <div className="h-full rounded-full" style={{ width: pct + "%", background: color }} />
      </div>
    );
  }

  const current = posts[stepIdx];

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <h2 className="text-lg font-semibold">1. Your long text</h2>
        <label htmlFor="thread-text" className="mt-2 block text-sm">
          Paste or write it here. Blank lines mark paragraphs.
        </label>
        <textarea
          id="thread-text"
          dir="auto"
          className="input mt-1 min-h-48 w-full"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste your long post here..."
        />
        <p className="mt-1 text-xs opacity-70">
          {text.length.toLocaleString()} characters typed. Up to {MAX_INPUT_CHARS.toLocaleString()} are used.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className={"btn-primary " + BTN} onClick={() => void pasteFromClipboard()}>
            <Svg d={ICON_COPY} /> Paste
          </button>
          <label className={"btn-secondary cursor-pointer " + BTN}>
            Open .txt file
            <input key={fileKey} type="file" accept=".txt,.md,.text,text/plain,text/markdown" className="sr-only" onChange={onPick} />
          </label>
          <button type="button" className={"btn-secondary " + BTN} onClick={() => replaceText(EXAMPLE_TEXT, "Example loaded.", true)}>
            Load example
          </button>
          <button type="button" className={"btn-secondary " + BTN} onClick={restoreText} disabled={!backup.has}>
            <Svg d={ICON_UNDO} /> Undo replace
          </button>
          <button type="button" className={"btn-ghost " + BTN} onClick={() => replaceText("", "Cleared. Tap Undo replace to bring it back.", false)} disabled={text === ""}>
            <Svg d={ICON_TRASH} /> Clear
          </button>
        </div>
        <div className="mt-3">
          <Chip on={s.joinLines} onClick={() => setSetting({ joinLines: !s.joinLines })}>
            Join hard-wrapped lines: {s.joinLines ? "on" : "off"}
          </Chip>
          <p className="mt-1 text-xs opacity-70">
            Turn this on for text copied from a PDF or an email, where every line ends early. Blank lines still mark paragraphs.
          </p>
        </div>
        {notice.text !== "" ? (
          <div role="alert" className="mt-3 rounded-lg border p-3 text-sm" style={amberStyle}>
            <p>{notice.text}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {notice.refresh ? (
                <button type="button" className={"btn-primary " + BTN} onClick={() => window.location.reload()}>
                  Refresh page
                </button>
              ) : null}
              <button type="button" className={"btn-secondary " + BTN} onClick={() => setNotice({ text: "", refresh: false })}>
                Dismiss
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <div className="card p-4">
        <h2 className="text-lg font-semibold">2. Where will you post it?</h2>
        <div className="mt-2 flex flex-wrap gap-2">
          {PLATFORMS.map((p) => (
            <Chip key={p.id} on={s.platformId === p.id} onClick={() => setSetting({ platformId: p.id })}>
              {p.name} {p.id === "custom" ? "" : " " + p.limit}
            </Chip>
          ))}
        </div>
        <p className="mt-2 text-sm opacity-80">{platform.note}</p>
        {platform.id === "custom" ? (
          <div className="mt-2">
            <label htmlFor="custom-limit" className="text-sm font-medium">
              Characters per post ({MIN_LIMIT} to {MAX_LIMIT.toLocaleString()})
            </label>
            <input
              id="custom-limit"
              type="number"
              inputMode="numeric"
              className="input mt-1 w-full"
              min={MIN_LIMIT}
              max={MAX_LIMIT}
              value={customStr}
              onChange={(e) => setCustomStr(e.target.value)}
            />
            <p className="mt-1 text-xs opacity-70">Using {customLimit.toLocaleString()} per post.</p>
          </div>
        ) : null}

        <p className="mt-4 text-sm font-medium">Numbering</p>
        <div className="mt-1 flex flex-wrap gap-2">
          {NUMBERING.map((n) => (
            <Chip key={n.id} on={s.numbering === n.id} onClick={() => setSetting({ numbering: n.id })}>
              {n.name}
            </Chip>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <Chip on={s.numLine} onClick={() => setSetting({ numLine: !s.numLine })}>
            Number on its own line: {s.numLine ? "on" : "off"}
          </Chip>
          <Chip on={s.oneParaPerPost} onClick={() => setSetting({ oneParaPerPost: !s.oneParaPerPost })}>
            One paragraph per post: {s.oneParaPerPost ? "on" : "off"}
          </Chip>
        </div>
        <p className="mt-1 text-xs opacity-70">
          With One paragraph per post, short paragraphs are not merged. A paragraph that is too long is still split.
        </p>

        <div className="mt-3">
          <div className="flex items-center justify-between text-sm">
            <label htmlFor="spare-room">Spare room in every post</label>
            <span className="opacity-70">{s.spare} characters</span>
          </div>
          <input
            id="spare-room"
            type="range"
            className="mt-1 h-11 w-full"
            min={0}
            max={MAX_SPARE}
            step={1}
            value={s.spare}
            onChange={(e) => setSetting({ spare: Number(e.target.value) })}
          />
          <p className="text-xs opacity-70">Keeps a few characters free in case the app counts a little differently than this page.</p>
        </div>

        <div className="mt-3">
          <label htmlFor="closing-post" className="text-sm font-medium">
            Closing post (optional, added as the last post)
          </label>
          <textarea
            id="closing-post"
            dir="auto"
            className="input mt-1 min-h-20 w-full"
            maxLength={MAX_CLOSING}
            value={s.closing}
            onChange={(e) => setSetting({ closing: e.target.value })}
            placeholder="For example: If this helped, follow for more."
          />
        </div>

        <div className="mt-3">
          <button type="button" className={"btn-ghost " + BTN} onClick={resetSettings}>
            Reset settings
          </button>
        </div>
      </div>

      <div ref={resultsRef} className="card p-4">
        <h2 className="text-lg font-semibold">3. Your posts</h2>
        {result.error !== "" ? (
          <div role="alert" className="mt-2 rounded-lg border p-3 text-sm" style={amberStyle}>
            {result.error}
          </div>
        ) : null}
        {result.truncated ? (
          <div role="alert" className="mt-2 rounded-lg border p-3 text-sm" style={amberStyle}>
            Your text is longer than {MAX_INPUT_CHARS.toLocaleString()} characters. Only the first {MAX_INPUT_CHARS.toLocaleString()} are split. Run the rest in a second batch.
          </div>
        ) : null}
        {hasOver ? (
          <div role="alert" className="mt-2 rounded-lg border p-3 text-sm" style={redStyle}>
            At least one post is over the limit. This usually means the closing post is too long. Shorten it, or raise the limit.
          </div>
        ) : null}
        {!hasText && result.error === "" ? (
          <p className="mt-2 text-sm opacity-80">Nothing to split yet. Paste some text above, or tap Load example to see how it works.</p>
        ) : null}
        {hasText ? (
          <div>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Stat label="Posts" value={String(total)} />
              <Stat label="Characters counted" value={result.chars.toLocaleString()} />
              <Stat label="Words" value={result.words.toLocaleString()} />
              <Stat label="Longest post" value={maxCount + "/" + limit} />
            </div>
            <p className="mt-2 text-xs opacity-70">
              Limit {limit.toLocaleString()} per post, with {s.spare} spare. Up to {MAX_POSTS} posts.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Chip on={view === "list"} onClick={() => setView("list")}>
                All posts
              </Chip>
              <Chip on={view === "step"} onClick={() => setView("step")}>
                Step by step
              </Chip>
              <Chip on={s.divider} onClick={() => setSetting({ divider: !s.divider })}>
                Dividers in Copy all: {s.divider ? "on" : "off"}
              </Chip>
            </div>

            {view === "list" ? (
              <div className="mt-3 space-y-3">
                {posts.map((p, i) => {
                  const link = intentUrl(platform.id, p.text);
                  return (
                    <div key={i} className="rounded-lg border p-3" style={p.over ? redStyle : borderStyle}>
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium">Post {i + 1}</span>
                        <span className="opacity-70">
                          {p.count}/{limit}
                        </span>
                      </div>
                      {renderBar(p)}
                      <p dir="auto" className="mt-2 whitespace-pre-wrap break-words text-sm">
                        {p.text}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <button type="button" className={"btn-secondary " + BTN} onClick={() => void doCopy(p.text, "Post " + (i + 1))}>
                          <Svg d={ICON_COPY} /> Copy
                        </button>
                        {link !== "" ? (
                          <a href={link} target="_blank" rel="noopener noreferrer" className={"btn-ghost " + BTN}>
                            <Svg d={ICON_OPEN} /> Open in {platform.app}
                          </a>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : null}

            {view === "step" && current ? (
              <div className="mt-3 rounded-lg border p-3" style={current.over ? redStyle : borderStyle}>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">
                    Post {stepIdx + 1} of {total}
                  </span>
                  <span className="opacity-70">
                    {current.count}/{limit}
                  </span>
                </div>
                {renderBar(current)}
                <p dir="auto" className="mt-3 whitespace-pre-wrap break-words text-base">
                  {current.text}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" className={"btn-primary " + BTN} onClick={() => void copyStep(true)}>
                    <Svg d={ICON_COPY} /> Copy and next
                  </button>
                  <button type="button" className={"btn-secondary " + BTN} onClick={() => void copyStep(false)}>
                    Copy only
                  </button>
                  {intentUrl(platform.id, current.text) !== "" ? (
                    <a href={intentUrl(platform.id, current.text)} target="_blank" rel="noopener noreferrer" className={"btn-ghost " + BTN}>
                      <Svg d={ICON_OPEN} /> Open in {platform.app}
                    </a>
                  ) : null}
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" className={"btn-secondary " + BTN} onClick={() => setStep(Math.max(0, stepIdx - 1))} disabled={stepIdx === 0}>
                    <Svg d={ICON_LEFT} /> Previous
                  </button>
                  <button type="button" className={"btn-secondary " + BTN} onClick={() => setStep(Math.min(total - 1, stepIdx + 1))} disabled={stepIdx >= total - 1}>
                    Next <Svg d={ICON_RIGHT} />
                  </button>
                </div>
                <p className="mt-2 text-xs opacity-70">
                  Copy a post, paste it into the app, come back and tap Copy and next. In the app, post each one as a reply to the one before.
                </p>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="card p-4">
        <h2 className="text-base font-semibold">What this tool can do, and its limits</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm opacity-90">
          <li>Text up to {MAX_INPUT_CHARS.toLocaleString()} characters, or a .txt or .md file up to {formatBytes(MAX_FILE_BYTES)}. Up to {MAX_POSTS} posts per run.</li>
          <li>Posts break at paragraphs first, then lines, sentences and words. A single word longer than a post is cut into pieces. Short forms such as e.g. may be mistaken for a sentence end.</li>
          <li>Character counts are close estimates. X-style counting treats links as 23 and some scripts and emoji as double. The app has the final say, so use Spare room if you are near the edge.</li>
          <li>Platform limits are the usual ones at the time of writing and apps change them. Use Custom limit whenever your account allows more.</li>
          <li>This tool does not post or schedule. Open in app only fills the compose page, and the app may ignore the text. Copy always works.</li>
          <li>Everything runs in your browser and nothing is uploaded. Your text is not remembered after you close the page, only your settings and closing post.</li>
          <li>Urdu and Arabic text is counted by visible characters and shown right to left. Check the first post in the app before sending the rest.</li>
        </ul>
      </div>

      <div className="sticky bottom-0 z-10 rounded-xl border p-2" style={{ ...borderStyle, background: "rgba(128,128,128,0.2)", backdropFilter: "blur(10px)" }}>
        {msg.text !== "" ? (
          <p role="status" aria-live="polite" className="mb-2 rounded-lg border p-2 text-sm" style={msg.bad ? redStyle : activeStyle}>
            {msg.text}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-1 text-sm">
            {total} post{total === 1 ? "" : "s"}
          </span>
          <button type="button" className={"btn-primary px-3 " + BTN} onClick={() => void doCopy(joinPosts(posts, s.divider), "All posts")} disabled={!hasText}>
            <Svg d={ICON_COPY} /> Copy all
          </button>
          <button type="button" className={"btn-secondary px-3 " + BTN} onClick={downloadAll} disabled={!hasText}>
            <Svg d={ICON_DOWNLOAD} /> .txt
          </button>
          {canShare ? (
            <button type="button" className={"btn-secondary px-3 " + BTN} onClick={() => void shareAll()} disabled={!hasText}>
              <Svg d={ICON_SHARE} /> Share
            </button>
          ) : null}
          <button type="button" className={"btn-ghost px-3 " + BTN} onClick={() => replaceText("", "Cleared. Tap Undo replace to bring it back.", false)} disabled={text === ""}>
            <Svg d={ICON_TRASH} /> Clear
          </button>
        </div>
      </div>
    </div>
  );
}
