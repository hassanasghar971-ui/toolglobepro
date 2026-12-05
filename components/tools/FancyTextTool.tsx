"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  EXAMPLE_TEXT,
  GROUPS,
  MAX_CHARS,
  SAMPLE_TEXT,
  STYLES,
  WRAPS,
  buildAllText,
  longestLength,
  renderStyle,
} from "../../lib/fancy-text-engine";

const SETTINGS_KEY = "tgp-fancy-text-settings";

const ICON_COPY = "M8 8h12v12H8z M4 16V4h12";
const ICON_DOWNLOAD = "M12 3v12 M7 10l5 5 5-5 M5 21h14";
const ICON_SHARE = "M4 12v7a1 1 0 001 1h14a1 1 0 001-1v-7 M16 6l-4-4-4 4 M12 2v13";
const ICON_TRASH = "M3 6h18 M8 6V4h8v2 M6 6l1 14h10l1-14";
const ICON_PASTE = "M9 4h6v3H9z M7 5H5v16h14V5h-2";
const ICON_STAR = "M12 3l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.8 6.1 21l1.2-6.5L2.5 9.9l6.6-.9z";
const ICON_SHUFFLE = "M16 3h5v5 M4 20L21 3 M21 16v5h-5 M15 15l6 6 M4 4l5 5";
const ICON_EXAMPLE = "M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z";

const ALL_TAB = { id: "all", label: "All styles" };
const FAV_TAB = { id: "fav", label: "Favourites" };
const TABS = [ALL_TAB, FAV_TAB].concat(GROUPS);

const btn =
  "btn-secondary inline-flex min-h-11 items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
const primary =
  "btn-primary inline-flex min-h-11 items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
const ghost =
  "btn-ghost inline-flex min-h-11 items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = {
  borderColor: "rgba(34,197,94,0.8)",
  background: "rgba(34,197,94,0.15)",
};

function Svg(props: { d: string; filled?: boolean }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill={props.filled === true ? "currentColor" : "none"}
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

async function copyText(text: string) {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the old method */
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
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}

function Stat(props: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-2 text-center" style={borderStyle}>
      <div className="text-lg font-semibold">{props.value}</div>
      <div className="text-xs opacity-70">{props.label}</div>
    </div>
  );
}

export default function FancyTextTool() {
  const [text, setText] = useState("");
  const [wrapId, setWrapId] = useState("none");
  const [tab, setTab] = useState("all");
  const [favs, setFavs] = useState([] as string[]);
  const [loaded, setLoaded] = useState(false);
  const [notice, setNotice] = useState({ text: "", bad: false });
  const [canShare, setCanShare] = useState(false);
  const [copiedId, setCopiedId] = useState("");
  const [pickedId, setPickedId] = useState("");
  const timer = useRef(0);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (data && typeof data.wrap === "string" && WRAPS.some((w) => w.id === data.wrap)) {
          setWrapId(data.wrap);
        }
        if (data && typeof data.tab === "string" && TABS.some((t) => t.id === data.tab)) {
          setTab(data.tab);
        }
        if (data && Array.isArray(data.favs)) {
          setFavs(
            data.favs.filter(
              (x: unknown) => typeof x === "string" && STYLES.some((s) => s.id === x)
            )
          );
        }
      }
    } catch {
      /* ignore broken saved settings */
    }
    setLoaded(true);
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
    return () => {
      window.clearTimeout(timer.current);
    };
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    try {
      window.localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({ wrap: wrapId, tab: tab, favs: favs })
      );
    } catch {
      /* storage may be blocked */
    }
    return undefined;
  }, [loaded, wrapId, tab, favs]);

  function flash(message: string, bad?: boolean) {
    setNotice({ text: message, bad: bad === true });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNotice({ text: "", bad: false }), 3500);
  }

  const hasText = text.trim().length > 0;
  const preview = hasText ? text : SAMPLE_TEXT;

  const visible = useMemo(() => {
    if (tab === "all") return STYLES;
    if (tab === "fav") return STYLES.filter((s) => favs.includes(s.id));
    return STYLES.filter((s) => s.group === tab);
  }, [tab, favs]);

  const results = useMemo(
    () => visible.map((s) => ({ style: s, out: renderStyle(s, preview, wrapId) })),
    [visible, preview, wrapId]
  );

  const longest = useMemo(
    () => longestLength(visible, preview, wrapId),
    [visible, preview, wrapId]
  );

  const charCount = Array.from(text).length;
  const canCopyAll = hasText && visible.length > 0;

  async function pasteText() {
    try {
      const clip = await navigator.clipboard.readText();
      if (!clip) {
        flash("Your clipboard is empty.", true);
        return;
      }
      const tooLong = clip.length > MAX_CHARS;
      setText(tooLong ? clip.slice(0, MAX_CHARS) : clip);
      flash(tooLong ? "Pasted. Text was cut at " + MAX_CHARS + " characters." : "Pasted from your clipboard.");
    } catch {
      flash("Your browser blocked clipboard access. Long-press the box and choose Paste instead.", true);
    }
  }

  function loadExample() {
    setText(EXAMPLE_TEXT);
    flash("Example loaded. Scroll down to copy a style.");
  }

  function clearAll() {
    setText("");
    setPickedId("");
    flash("Cleared.");
  }

  async function copyOne(id: string, label: string, out: string) {
    if (!hasText) {
      flash("Type or paste your text first.", true);
      return;
    }
    const ok = await copyText(out);
    if (ok) {
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(""), 1500);
      flash(label + " copied. Paste it anywhere.");
    } else {
      flash("Copy was blocked. Long-press the text to copy it.", true);
    }
  }

  async function copyAll(withLabels: boolean) {
    if (!canCopyAll) {
      flash("Type or paste your text first.", true);
      return;
    }
    const ok = await copyText(buildAllText(visible, text, wrapId, withLabels));
    flash(ok ? "All shown styles copied." : "Copy was blocked by your browser.", !ok);
  }

  function downloadAll() {
    if (!canCopyAll) {
      flash("Type or paste your text first.", true);
      return;
    }
    const content = buildAllText(visible, text, wrapId, true) + "\n";
    saveBlob("fancy-text.txt", new Blob([content], { type: "text/plain;charset=utf-8" }));
    flash("Downloaded fancy-text.txt");
  }

  async function shareOne(out: string) {
    if (!hasText) {
      flash("Type or paste your text first.", true);
      return;
    }
    try {
      await navigator.share({ text: out });
    } catch {
      /* the person closed the share sheet */
    }
  }

  function toggleFav(id: string, label: string) {
    const has = favs.includes(id);
    setFavs((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : prev.concat([id])));
    flash(has ? label + " removed from favourites." : label + " saved to favourites.");
  }

  function surprise() {
    if (!hasText) {
      flash("Type or paste your text first.", true);
      return;
    }
    const pool = visible.length > 0 ? visible : STYLES;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (!pick) return;
    setPickedId(pick.id);
    const el = document.getElementById("fancy-" + pick.id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    void copyOne(pick.id, pick.label, renderStyle(pick, text, wrapId));
  }

  function resetOptions() {
    setWrapId("none");
    setTab("all");
    flash("Options reset. Your favourites are kept.");
  }

  return (
    <div className="space-y-4">
      <div className="card space-y-3">
        <h2 className="text-base font-semibold">1. Type or paste your text</h2>
        <textarea
          className="input w-full"
          style={{ minHeight: 110 }}
          rows={4}
          dir="auto"
          spellCheck={false}
          maxLength={MAX_CHARS}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Your name, bio or caption"
          aria-label="Text to style"
        />
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btn} onClick={pasteText}>
            <Svg d={ICON_PASTE} />
            Paste
          </button>
          <button type="button" className={btn} onClick={loadExample}>
            <Svg d={ICON_EXAMPLE} />
            Load example
          </button>
          <button type="button" className={ghost} onClick={clearAll} disabled={text.length === 0}>
            <Svg d={ICON_TRASH} />
            Clear
          </button>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Stat label="Characters typed" value={String(charCount)} />
          <Stat label="Styles shown" value={String(visible.length)} />
          <Stat label="Longest result" value={String(longest)} />
        </div>
        {!hasText ? (
          <p className="text-sm opacity-80">
            Showing a preview with the words Hello World. Type or paste your own text and the Copy buttons switch on.
          </p>
        ) : null}
      </div>

      <div className="card space-y-3">
        <h2 className="text-base font-semibold">2. Pick a look</h2>
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className="chip min-h-10"
              aria-pressed={tab === t.id}
              style={tab === t.id ? activeStyle : borderStyle}
              onClick={() => setTab(t.id)}
            >
              {t.id === "fav" ? t.label + " (" + favs.length + ")" : t.label}
            </button>
          ))}
        </div>
        <div>
          <div className="mb-2 text-sm font-medium">Decoration around each line</div>
          <div className="flex flex-wrap gap-2">
            {WRAPS.map((w) => (
              <button
                key={w.id}
                type="button"
                className="chip min-h-10"
                aria-pressed={wrapId === w.id}
                style={wrapId === w.id ? activeStyle : borderStyle}
                onClick={() => setWrapId(w.id)}
              >
                {w.id === "none" ? "No decoration" : w.left.trim() + " " + w.label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={primary} onClick={() => copyAll(false)} disabled={!canCopyAll}>
            <Svg d={ICON_COPY} />
            Copy all
          </button>
          <button type="button" className={btn} onClick={() => copyAll(true)} disabled={!canCopyAll}>
            <Svg d={ICON_COPY} />
            Copy with names
          </button>
          <button type="button" className={btn} onClick={downloadAll} disabled={!canCopyAll}>
            <Svg d={ICON_DOWNLOAD} />
            Download .txt
          </button>
          <button type="button" className={btn} onClick={surprise} disabled={!hasText}>
            <Svg d={ICON_SHUFFLE} />
            Surprise me
          </button>
          <button type="button" className={ghost} onClick={resetOptions}>
            Reset options
          </button>
        </div>
      </div>

      {results.length === 0 ? (
        <div className="card text-sm">
          No favourites yet. Tap the star on any style to keep it here, and it will still be here next time you visit on this device.
        </div>
      ) : (
        <ul className="space-y-3">
          {results.map((r) => (
            <li
              key={r.style.id}
              id={"fancy-" + r.style.id}
              className="rounded-xl border p-3"
              style={pickedId === r.style.id ? activeStyle : borderStyle}
            >
              <div className="text-xs font-semibold opacity-70">{r.style.label}</div>
              <p className="mt-2 whitespace-pre-wrap break-words text-lg" dir="auto">
                {r.out}
              </p>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  className={btn + " flex-1"}
                  onClick={() => copyOne(r.style.id, r.style.label, r.out)}
                  disabled={!hasText}
                >
                  <Svg d={ICON_COPY} />
                  {copiedId === r.style.id ? "Copied" : "Copy"}
                </button>
                <button
                  type="button"
                  className={ghost + " min-w-11"}
                  aria-pressed={favs.includes(r.style.id)}
                  aria-label={favs.includes(r.style.id) ? "Remove " + r.style.label + " from favourites" : "Save " + r.style.label + " to favourites"}
                  onClick={() => toggleFav(r.style.id, r.style.label)}
                >
                  <Svg d={ICON_STAR} filled={favs.includes(r.style.id)} />
                </button>
                {canShare ? (
                  <button
                    type="button"
                    className={ghost + " min-w-11"}
                    aria-label={"Share " + r.style.label}
                    onClick={() => shareOne(r.out)}
                    disabled={!hasText}
                  >
                    <Svg d={ICON_SHARE} />
                  </button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}

      <div
        className="sticky bottom-0 z-10 rounded-xl border p-2"
        style={{
          ...borderStyle,
          background: "rgba(128,128,128,0.2)",
          backdropFilter: "blur(10px)",
        }}
      >
        <p
          role="status"
          aria-live="polite"
          className={
            "text-sm " +
            (notice.text ? "mb-1 " : "") +
            (notice.bad ? "text-red-600" : "text-green-600")
          }
        >
          {notice.text}
        </p>
        <div className="flex gap-2">
          <button type="button" className={btn + " flex-1"} onClick={pasteText}>
            <Svg d={ICON_PASTE} />
            Paste
          </button>
          <button type="button" className={primary + " flex-1"} onClick={() => copyAll(false)} disabled={!canCopyAll}>
            <Svg d={ICON_COPY} />
            Copy all
          </button>
          <button type="button" className={ghost + " flex-1"} onClick={clearAll} disabled={text.length === 0}>
            <Svg d={ICON_TRASH} />
            Clear
          </button>
        </div>
      </div>

      <div className="card space-y-2 text-sm">
        <h2 className="text-base font-semibold">What this tool can do, and its limits</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Turns up to {MAX_CHARS} characters into every style at once, with a live preview as you type.</li>
          <li>Only English letters and numbers change. Urdu, Arabic, emoji and other scripts pass through untouched.</li>
          <li>These are Unicode symbols, not real fonts. Rare styles such as squares, upside down and small caps can show as empty boxes on older phones.</li>
          <li>Some apps limit names to plain letters and may turn a style back into normal text. Try another style if that happens.</li>
          <li>Screen readers may read styled letters as maths symbols. Keep important details in plain text.</li>
          <li>Your text is never uploaded or saved. Only your favourites and options are remembered on this device.</li>
        </ul>
      </div>
    </div>
  );
}
