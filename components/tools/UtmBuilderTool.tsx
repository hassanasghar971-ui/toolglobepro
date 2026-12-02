"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CHANNEL_PRESETS,
  EXAMPLE_CHANNELS,
  EXAMPLE_URLS,
  MAX_CHARS,
  MAX_ROWS,
  SETTINGS_KEY,
  buildAll,
  toCsv,
  toHtml,
  toJson,
  toMarkdown,
  toPlainText,
  toTsv,
} from "../../lib/utm-engine";
import type { Channel } from "../../lib/utm-engine";

type Saved = {
  lowercase?: boolean;
  spaces?: string;
  campaign?: string;
  channels?: Channel[];
};

const ICON_COPY = "M9 9h11v11H9z M5 15H4V4h11v1";
const ICON_DOWNLOAD = "M12 3v12 M7 10l5 5 5-5 M5 21h14";
const ICON_SHARE = "M4 12v7h16v-7 M12 16V4 M7 9l5-5 5 5";
const ICON_RESET = "M3 12a9 9 0 1 0 3-6.7 M3 4v5h5";
const ICON_PASTE = "M9 4h6v3H9z M7 5H5v16h14V5h-2";
const ICON_OPEN = "M14 4h6v6 M20 4l-9 9 M18 14v6H4V6h6";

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

function downloadText(filename: string, text: string, mime: string, bom: boolean) {
  const blob = new Blob([bom ? "\uFEFF" + text : text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

const EMPTY_CHANNEL: Channel = { source: "", medium: "" };

export default function UtmBuilderTool() {
  const [urls, setUrls] = useState("");
  const [campaign, setCampaign] = useState("");
  const [term, setTerm] = useState("");
  const [content, setContent] = useState("");
  const [campaignId, setCampaignId] = useState("");
  const [channels, setChannels] = useState<Channel[]>([{ ...EMPTY_CHANNEL }]);
  const [lowercase, setLowercase] = useState(true);
  const [spaces, setSpaces] = useState("underscore");
  const [notice, setNotice] = useState("");
  const [canShare, setCanShare] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const timer = useRef(0);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const data = JSON.parse(raw) as Saved;
        if (typeof data.lowercase === "boolean") {
          setLowercase(data.lowercase);
        }
        if (typeof data.spaces === "string") {
          setSpaces(data.spaces);
        }
        if (typeof data.campaign === "string") {
          setCampaign(data.campaign);
        }
        if (Array.isArray(data.channels)) {
          const list: Channel[] = [];
          for (const item of data.channels) {
            if (typeof item.source === "string" && typeof item.medium === "string") {
              list.push({ source: item.source, medium: item.medium });
            }
          }
          if (list.length > 0) {
            setChannels(list.slice(0, 20));
          }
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
        JSON.stringify({ lowercase, spaces, campaign, channels }),
      );
    } catch {
      /* storage may be blocked */
    }
    return undefined;
  }, [loaded, lowercase, spaces, campaign, channels]);

  useEffect(() => {
    return () => window.clearTimeout(timer.current);
  }, []);

  const result = useMemo(
    () =>
      buildAll(
        urls,
        channels,
        { campaign, term, content, id: campaignId },
        { lowercase, spaces },
      ),
    [urls, channels, campaign, term, content, campaignId, lowercase, spaces],
  );

  const validRows = result.rows.filter((r) => r.error === "");
  const errorRows = result.rows.filter((r) => r.error !== "");

  const errorLines: string[] = [];
  for (const r of errorRows) {
    const line = r.error + (r.input !== "" ? " (" + r.input + ")" : "");
    if (!errorLines.includes(line)) {
      errorLines.push(line);
    }
  }

  const warningLines: string[] = [];
  for (const r of validRows) {
    for (const w of r.warnings) {
      if (!warningLines.includes(w)) {
        warningLines.push(w);
      }
    }
  }

  const shown = showAll ? validRows : validRows.slice(0, 50);
  const hasUrls = urls.trim() !== "";
  const hasChannel = channels.some((c) => (c.source + c.medium).trim() !== "");
  const noRows = validRows.length === 0;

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

  function doDownload(filename: string, text: string, mime: string, bom: boolean) {
    if (text === "") {
      flash("Nothing to download yet.");
      return;
    }
    downloadText(filename, text, mime, bom);
    flash(filename + " downloaded");
  }

  async function doShare() {
    const text = toPlainText(result.rows);
    if (text === "") {
      return;
    }
    try {
      await navigator.share({ title: "Tagged campaign links", text });
    } catch {
      /* share sheet was closed */
    }
  }

  async function doPaste() {
    try {
      const text = await navigator.clipboard.readText();
      if (text.trim() === "") {
        flash("Clipboard is empty.");
        return;
      }
      setUrls((prev) =>
        (prev.trim() === "" ? text : prev.replace(/\s+$/, "") + "\n" + text).slice(0, MAX_CHARS),
      );
    } catch {
      flash("Clipboard access was blocked. Paste into the box by hand.");
    }
  }

  function loadExample() {
    setUrls(EXAMPLE_URLS);
    setCampaign("spring_sale");
    setTerm("");
    setContent("");
    setCampaignId("");
    setChannels(EXAMPLE_CHANNELS.map((c) => ({ source: c.source, medium: c.medium })));
  }

  function resetAll() {
    setUrls("");
    setCampaign("");
    setTerm("");
    setContent("");
    setCampaignId("");
    setChannels([{ ...EMPTY_CHANNEL }]);
    setLowercase(true);
    setSpaces("underscore");
    setShowAll(false);
  }

  function updateChannel(index: number, field: string, value: string) {
    setChannels((prev) =>
      prev.map((c, i) =>
        i === index
          ? field === "source"
            ? { ...c, source: value }
            : { ...c, medium: value }
          : c,
      ),
    );
  }

  function removeChannel(index: number) {
    setChannels((prev) => {
      const left = prev.filter((c, i) => i !== index);
      return left.length > 0 ? left : [{ ...EMPTY_CHANNEL }];
    });
  }

  function addChannel() {
    setChannels((prev) => (prev.length >= 20 ? prev : prev.concat([{ ...EMPTY_CHANNEL }])));
  }

  function togglePreset(source: string, medium: string) {
    setChannels((prev) => {
      const has = prev.some((c) => c.source === source && c.medium === medium);
      if (has) {
        const left = prev.filter((c) => !(c.source === source && c.medium === medium));
        return left.length > 0 ? left : [{ ...EMPTY_CHANNEL }];
      }
      const emptyIndex = prev.findIndex((c) => (c.source + c.medium).trim() === "");
      if (emptyIndex >= 0) {
        return prev.map((c, i) => (i === emptyIndex ? { source, medium } : c));
      }
      if (prev.length >= 20) {
        return prev;
      }
      return prev.concat([{ source, medium }]);
    });
  }

  const btn = "btn-secondary inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
  const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };

  return (
    <div className="space-y-6">
      <div className="card space-y-5">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
            <label htmlFor="utm-urls" className="text-sm font-medium">
              Page addresses (one per line)
            </label>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn-ghost inline-flex items-center gap-1 text-sm" onClick={doPaste}>
                <Svg d={ICON_PASTE} />
                Paste
              </button>
              <button type="button" className="btn-ghost text-sm" onClick={loadExample}>
                Load example
              </button>
              <button type="button" className="btn-ghost inline-flex items-center gap-1 text-sm" onClick={resetAll}>
                <Svg d={ICON_RESET} />
                Reset
              </button>
            </div>
          </div>
          <textarea
            id="utm-urls"
            className="input font-mono text-sm"
            rows={4}
            value={urls}
            maxLength={MAX_CHARS}
            onChange={(e) => setUrls(e.target.value)}
            placeholder="example.com/pricing"
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
          />
        </div>

        <div>
          <label htmlFor="utm-campaign" className="block text-sm font-medium mb-1">
            Campaign name (utm_campaign)
          </label>
          <input
            id="utm-campaign"
            className="input"
            value={campaign}
            onChange={(e) => setCampaign(e.target.value)}
            placeholder="spring_sale"
            autoCapitalize="off"
          />
        </div>

        <details>
          <summary className="cursor-pointer text-sm font-medium">
            Optional: term, content and campaign ID
          </summary>
          <div className="grid gap-3 sm:grid-cols-3 mt-3">
            <div>
              <label htmlFor="utm-term" className="block text-sm mb-1">
                Term (utm_term)
              </label>
              <input id="utm-term" className="input" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="running_shoes" />
            </div>
            <div>
              <label htmlFor="utm-content" className="block text-sm mb-1">
                Content (utm_content)
              </label>
              <input id="utm-content" className="input" value={content} onChange={(e) => setContent(e.target.value)} placeholder="banner_a" />
            </div>
            <div>
              <label htmlFor="utm-id" className="block text-sm mb-1">
                Campaign ID (utm_id)
              </label>
              <input id="utm-id" className="input" value={campaignId} onChange={(e) => setCampaignId(e.target.value)} placeholder="2026_q1" />
            </div>
          </div>
        </details>

        <div>
          <div className="text-sm font-medium mb-2">Channels (where the link will be posted)</div>
          <div className="flex flex-wrap gap-2 mb-3">
            {CHANNEL_PRESETS.map((p) => {
              const active = channels.some((c) => c.source === p.source && c.medium === p.medium);
              return (
                <button
                  key={p.label}
                  type="button"
                  className={active ? "chip ring-2 ring-blue-500" : "chip"}
                  aria-pressed={active}
                  onClick={() => togglePreset(p.source, p.medium)}
                >
                  {active ? "Selected: " + p.label : p.label}
                </button>
              );
            })}
          </div>
          <div className="space-y-2">
            {channels.map((c, i) => (
              <div key={i} className="flex flex-col gap-2 sm:flex-row">
                <input
                  className="input"
                  value={c.source}
                  onChange={(e) => updateChannel(i, "source", e.target.value)}
                  placeholder="Source, e.g. facebook"
                  aria-label={"Source for channel " + (i + 1)}
                  autoCapitalize="off"
                />
                <input
                  className="input"
                  value={c.medium}
                  onChange={(e) => updateChannel(i, "medium", e.target.value)}
                  placeholder="Medium, e.g. social"
                  aria-label={"Medium for channel " + (i + 1)}
                  autoCapitalize="off"
                />
                <button type="button" className="btn-ghost text-sm" onClick={() => removeChannel(i)}>
                  Remove
                </button>
              </div>
            ))}
          </div>
          <button type="button" className="btn-ghost text-sm mt-2" onClick={addChannel}>
            Add another channel
          </button>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="inline-flex items-center gap-2 text-sm">
            <input type="checkbox" checked={lowercase} onChange={(e) => setLowercase(e.target.checked)} />
            Make everything lowercase
          </label>
          <label className="inline-flex items-center gap-2 text-sm">
            Spaces:
            <select className="input" value={spaces} onChange={(e) => setSpaces(e.target.value)}>
              <option value="underscore">Replace with underscore</option>
              <option value="dash">Replace with dash</option>
              <option value="keep">Keep (encoded as %20)</option>
            </select>
          </label>
        </div>
      </div>

      <div className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">
            {noRows ? "Your tagged links" : validRows.length + (validRows.length === 1 ? " link ready" : " links ready")}
          </h2>
          <span role="status" aria-live="polite" className="text-sm font-medium text-green-600">
            {notice}
          </span>
        </div>

        {result.error !== "" ? <p className="text-sm text-red-600">{result.error}</p> : null}

        {result.rows.length === 0 && result.error === "" ? (
          <p className="text-sm opacity-80">
            {!hasUrls
              ? "Paste at least one page address above, or tap Load example."
              : !hasChannel
                ? "Pick a channel chip or type a source and medium to see your links."
                : "Your links will appear here."}
          </p>
        ) : null}

        {errorLines.length > 0 ? (
          <ul className="space-y-1 text-sm text-red-600">
            {errorLines.slice(0, 8).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        ) : null}

        {warningLines.length > 0 ? (
          <ul className="space-y-1 text-sm text-amber-600">
            {warningLines.slice(0, 6).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        ) : null}

        <div className="space-y-3">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide opacity-70 mb-2">Copy</div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={btn} disabled={noRows} onClick={() => doCopy(toPlainText(result.rows), "All links")}>
                <Svg d={ICON_COPY} />
                Copy all links
              </button>
              <button type="button" className={btn} disabled={noRows} onClick={() => doCopy(toTsv(result.rows), "Table")}>
                <Svg d={ICON_COPY} />
                Copy for Sheets
              </button>
              <button type="button" className={btn} disabled={noRows} onClick={() => doCopy(toMarkdown(result.rows), "Markdown")}>
                <Svg d={ICON_COPY} />
                Copy Markdown
              </button>
              <button type="button" className={btn} disabled={noRows} onClick={() => doCopy(toHtml(result.rows), "HTML")}>
                <Svg d={ICON_COPY} />
                Copy HTML
              </button>
            </div>
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide opacity-70 mb-2">Download and share</div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn-primary inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed" disabled={noRows} onClick={() => doDownload("utm-links.csv", toCsv(result.rows), "text/csv;charset=utf-8", true)}>
                <Svg d={ICON_DOWNLOAD} />
                Download .csv
              </button>
              <button type="button" className={btn} disabled={noRows} onClick={() => doDownload("utm-links.txt", toPlainText(result.rows), "text/plain;charset=utf-8", false)}>
                <Svg d={ICON_DOWNLOAD} />
                .txt
              </button>
              <button type="button" className={btn} disabled={noRows} onClick={() => doDownload("utm-links.json", toJson(result.rows), "application/json;charset=utf-8", false)}>
                <Svg d={ICON_DOWNLOAD} />
                .json
              </button>
              {canShare ? (
                <button type="button" className={btn} disabled={noRows} onClick={doShare}>
                  <Svg d={ICON_SHARE} />
                  Share
                </button>
              ) : null}
            </div>
          </div>
        </div>

        {shown.length > 0 ? (
          <ul className="space-y-2">
            {shown.map((r, i) => (
              <li key={r.link + String(i)} className="rounded-lg border p-3" style={borderStyle}>
                <div className="text-xs opacity-70 mb-1">
                  {r.source} / {r.medium}
                </div>
                <div className="break-all font-mono text-sm">{r.link}</div>
                <div className="flex flex-wrap gap-2 mt-2">
                  <button type="button" className="btn-ghost inline-flex items-center gap-1 text-sm" onClick={() => doCopy(r.link, "Link")}>
                    <Svg d={ICON_COPY} />
                    Copy
                  </button>
                  <a className="btn-ghost inline-flex items-center gap-1 text-sm" href={r.link} target="_blank" rel="noopener noreferrer">
                    <Svg d={ICON_OPEN} />
                    Test link
                  </a>
                </div>
              </li>
            ))}
          </ul>
        ) : null}

        {validRows.length > 50 ? (
          <button type="button" className="btn-ghost text-sm" onClick={() => setShowAll((v) => !v)}>
            {showAll ? "Show first 50 only" : "Show all " + validRows.length + " links"}
          </button>
        ) : null}

        <p className="text-xs opacity-70">
          Up to {MAX_ROWS} links per run. Exports always include every link, even when the list above shows only the first 50. Everything is built in your browser and nothing is uploaded.
        </p>
      </div>
    </div>
  );
}
