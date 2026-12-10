"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  BASES,
  BASE_IDS,
  UNITS,
  MAX_ROWS,
  MAX_PASTE_CHARS,
  MAX_FILE_BYTES,
  MAX_LABEL,
  adsText,
  computeAds,
  computeForecast,
  computePost,
  defaultAds,
  defaultForecast,
  defaultSettings,
  emptyRow,
  exampleAds,
  exampleForecast,
  exampleRows,
  fmt,
  fmtMoney,
  fmtPct,
  fmtX,
  forecastText,
  isBlankRow,
  makeId,
  parseRows,
  postsCsv,
  postsText,
  postsTsv,
  rateBand,
  starterRows,
  summarise,
} from "../../lib/engagement-engine";
import type { PostResult, PostRow } from "../../lib/engagement-engine";

const STORE_KEY = "tgp-engagement-settings";
const BTN = "inline-flex min-h-11 items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-50";
const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const amberStyle = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const redStyle = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };

const ICON_COPY = "M8 8h11v11H8z M5 16V5h11";
const ICON_DOWNLOAD = "M12 3v12m0 0l-4-4m4 4l4-4M4 20h16";
const ICON_UPLOAD = "M12 15V3m0 0L8 7m4-4l4 4M4 20h16";
const ICON_PLUS = "M12 5v14M5 12h14";
const ICON_TRASH = "M4 7h16M9 7V4h6v3m-8 0l1 13h8l1-13";
const ICON_UNDO = "M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3";
const ICON_REDO = "M15 14l5-5-5-5M20 9H10a6 6 0 000 12h3";
const ICON_SHARE = "M18 8a3 3 0 100-6 3 3 0 000 6zM6 15a3 3 0 100-6 3 3 0 000 6zM18 22a3 3 0 100-6 3 3 0 000 6zM8.6 13.5l6.8 4M15.4 6.5l-6.8 4";
const ICON_REFRESH = "M20 11a8 8 0 10-2.3 5.7M20 4v7h-7";
const ICON_SPARK = "M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z";
const ICON_PASTE = "M9 4h6v3H9zM7 6H5v15h14V6h-2";
const ICON_SORT = "M7 4v16m0 0l-3-3m3 3l3-3M17 20V4m0 0l-3 3m3-3l3 3";

const FIELDS = [
  { key: "likes", label: "Likes" },
  { key: "comments", label: "Comments" },
  { key: "shares", label: "Shares" },
  { key: "saves", label: "Saves" },
  { key: "reach", label: "Reach" },
  { key: "views", label: "Views" },
] as const;

function Svg(props: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={props.d} />
    </svg>
  );
}

interface BtnProps {
  label: string;
  icon: string;
  kind: string;
  onClick: () => void;
  disabled?: boolean;
}

function Btn(props: BtnProps) {
  const cls = props.kind === "primary" ? "btn-primary" : props.kind === "ghost" ? "btn-ghost" : "btn-secondary";
  return (
    <button type="button" className={cls + " " + BTN} onClick={props.onClick} disabled={props.disabled === true}>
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

function Stat(props: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border p-3" style={borderStyle}>
      <p className="text-xs opacity-70">{props.label}</p>
      <p className="break-words text-lg font-semibold">{props.value}</p>
      {props.hint ? <p className="mt-1 text-xs opacity-70">{props.hint}</p> : null}
    </div>
  );
}

interface FieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  placeholder?: string;
}

function Field(props: FieldProps) {
  return (
    <label className="block text-sm">
      <span className="font-medium">{props.label}</span>
      <input className="input mt-1 min-h-11 w-full" inputMode="decimal" value={props.value} placeholder={props.placeholder} onChange={(event) => props.onChange(event.target.value)} />
      {props.hint ? <span className="mt-1 block text-xs opacity-70">{props.hint}</span> : null}
    </label>
  );
}

interface PostCardProps {
  row: PostRow;
  result: PostResult;
  index: number;
  basis: string;
  maxRate: number;
  onField: (id: string, key: string, value: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
}

function PostCard(props: PostCardProps) {
  const row = props.row;
  const result = props.result;
  const baseKey = props.basis === "reach" ? "reach" : props.basis === "views" ? "views" : "";
  const pct = result.ok && props.maxRate > 0 ? Math.min(100, (result.rate / props.maxRate) * 100) : 0;
  return (
    <div className="rounded-xl border p-3" style={borderStyle}>
      <div className="flex items-center gap-2">
        <input
          className="input min-h-11 flex-1"
          value={row.label}
          maxLength={MAX_LABEL}
          placeholder={"Post " + (props.index + 1)}
          aria-label={"Name of post " + (props.index + 1)}
          onChange={(event) => props.onField(row.id, "label", event.target.value)}
        />
        <div className="min-w-[4.5rem] text-right">
          {result.ok ? (
            <span className="text-lg font-bold">{fmtPct(result.rate)}</span>
          ) : (
            <span className="text-xs opacity-70">{result.blank ? "Empty" : "Check"}</span>
          )}
        </div>
      </div>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {FIELDS.map((f) => (
          <label key={f.key} className="block text-xs">
            <span className={baseKey === f.key ? "font-semibold" : ""}>{f.label + (baseKey === f.key ? " (base)" : "")}</span>
            <input className="input mt-1 min-h-11 w-full" inputMode="decimal" value={row[f.key]} onChange={(event) => props.onField(row.id, f.key, event.target.value)} />
          </label>
        ))}
      </div>
      {result.ok ? (
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full" style={{ background: "rgba(128,128,128,0.2)" }}>
          <div className="h-2 rounded-full" style={{ width: pct + "%", background: "rgba(34,197,94,0.8)" }} />
        </div>
      ) : null}
      {!result.ok && !result.blank ? (
        <p className="mt-2 rounded-lg border p-2 text-xs" style={amberStyle}>
          {result.reason}
        </p>
      ) : null}
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" className={"btn-ghost " + BTN} onClick={() => props.onDuplicate(row.id)}>
          <Svg d={ICON_COPY} />
          <span>Duplicate</span>
        </button>
        <button type="button" className={"btn-ghost " + BTN} onClick={() => props.onDelete(row.id)}>
          <Svg d={ICON_TRASH} />
          <span>Delete</span>
        </button>
      </div>
    </div>
  );
}

function pause(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

async function copyText(text: string) {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the older method */
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const done = document.execCommand("copy");
    area.remove();
    return done;
  } catch {
    return false;
  }
}

function saveBlob(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

async function readTextFile(file: File) {
  const waits = [0, 300, 900];
  for (const wait of waits) {
    if (wait > 0) await pause(wait);
    try {
      return await file.text();
    } catch {
      /* try the FileReader method next */
    }
    try {
      const text = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result ?? ""));
        reader.onerror = () => reject(new Error("read"));
        reader.readAsText(file);
      });
      return String(text);
    } catch {
      /* wait and try again */
    }
  }
  return undefined;
}

function pick(source: unknown, key: string): unknown {
  if (source !== null && typeof source === "object") {
    return (source as { [key: string]: unknown })[key];
  }
  return undefined;
}

function asText(value: unknown, fallback: string, max: number): string {
  return typeof value === "string" ? value.slice(0, max) : fallback;
}

function asFlag(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

export default function EngagementRateCalculatorTool() {
  const [tab, setTab] = useState("posts");
  const [settings, setSettings] = useState(defaultSettings);
  const [ads, setAds] = useState(defaultAds);
  const [forecast, setForecast] = useState(defaultForecast);
  const [rows, setRows] = useState(starterRows);
  const [past, setPast] = useState([] as PostRow[][]);
  const [future, setFuture] = useState([] as PostRow[][]);
  const [visible, setVisible] = useState(30);
  const [showPaste, setShowPaste] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [notice, setNotice] = useState({ text: "", bad: false });
  const [fileKey, setFileKey] = useState(0);
  const [readFailed, setReadFailed] = useState(false);
  const [armed, setArmed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORE_KEY);
      if (raw) {
        const data = JSON.parse(raw) as unknown;
        const s = pick(data, "settings");
        const basis = asText(pick(s, "basis"), "followers", 20);
        setSettings({
          basis: BASE_IDS.includes(basis) ? basis : "followers",
          countShares: asFlag(pick(s, "countShares"), true),
          countSaves: asFlag(pick(s, "countSaves"), true),
          followers: asText(pick(s, "followers"), "", 20),
          unit: asText(pick(s, "unit"), "$", 4),
        });
        const a = pick(data, "ads");
        setAds({
          spend: asText(pick(a, "spend"), "", 20),
          impressions: asText(pick(a, "impressions"), "", 20),
          clicks: asText(pick(a, "clicks"), "", 20),
          conversions: asText(pick(a, "conversions"), "", 20),
          revenue: asText(pick(a, "revenue"), "", 20),
          margin: asText(pick(a, "margin"), "", 20),
        });
        const f = pick(data, "forecast");
        setForecast({
          budget: asText(pick(f, "budget"), "", 20),
          cpm: asText(pick(f, "cpm"), "", 20),
          ctr: asText(pick(f, "ctr"), "", 20),
          convRate: asText(pick(f, "convRate"), "", 20),
          value: asText(pick(f, "value"), "", 20),
          margin: asText(pick(f, "margin"), "", 20),
        });
      }
    } catch {
      /* saved settings could not be read, so the defaults stay */
    }
    setCanShare(typeof navigator.share === "function");
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify({ settings, ads, forecast }));
    } catch {
      /* storage may be full or blocked */
    }
    return undefined;
  }, [loaded, settings, ads, forecast]);

  useEffect(() => {
    return () => {
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
    };
  }, []);

  const results = useMemo(() => rows.map((row) => computePost(row, settings)), [rows, settings]);
  const summary = useMemo(() => summarise(results), [results]);
  const adResult = useMemo(() => computeAds(ads), [ads]);
  const fcResult = useMemo(() => computeForecast(forecast), [forecast]);
  const maxRate = results.reduce((m, r) => (r.ok && r.rate > m ? r.rate : m), 0);
  const readyCount = results.filter((r) => r.ok).length;
  const needCount = results.filter((r) => !r.ok && !r.blank).length;
  const emptyCount = results.filter((r) => r.blank).length;
  const firstProblem = results.find((r) => !r.ok && !r.blank);
  const band = summary.count > 0 ? rateBand(summary.meanRate, settings.basis) : { label: "", note: "" };
  const basisHint = BASES.find((b) => b.id === settings.basis)?.hint ?? "";
  const unit = settings.unit;

  function flash(text: string, bad?: boolean) {
    setNotice({ text, bad: bad === true });
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice({ text: "", bad: false }), 4200);
  }

  function commit(next: PostRow[]) {
    setPast((p) => [...p.slice(-29), rows]);
    setFuture([]);
    setRows(next);
  }

  function undo() {
    const last = past[past.length - 1];
    if (!last) {
      flash("Nothing to undo.");
      return;
    }
    setPast(past.slice(0, -1));
    setFuture((f) => [...f, rows]);
    setRows(last);
  }

  function redo() {
    const next = future[future.length - 1];
    if (!next) {
      flash("Nothing to redo.");
      return;
    }
    setFuture(future.slice(0, -1));
    setPast((p) => [...p, rows]);
    setRows(next);
  }

  function setField(id: string, key: string, value: string) {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        if (key === "label") return { ...r, label: value };
        if (key === "likes") return { ...r, likes: value };
        if (key === "comments") return { ...r, comments: value };
        if (key === "shares") return { ...r, shares: value };
        if (key === "saves") return { ...r, saves: value };
        if (key === "reach") return { ...r, reach: value };
        if (key === "views") return { ...r, views: value };
        return r;
      })
    );
  }

  function addPost() {
    if (rows.length >= MAX_ROWS) {
      flash("You have reached " + MAX_ROWS + " posts. Remove some to add more.", true);
      return;
    }
    commit([...rows, emptyRow("Post " + (rows.length + 1))]);
    setVisible((v) => Math.max(v, rows.length + 1));
  }

  function duplicateRow(id: string) {
    if (rows.length >= MAX_ROWS) {
      flash("You have reached " + MAX_ROWS + " posts. Remove some to add more.", true);
      return;
    }
    const at = rows.findIndex((r) => r.id === id);
    const source = rows[at];
    if (at < 0 || !source) return;
    const copy: PostRow = { ...source, id: makeId(), label: (source.label + " copy").slice(0, MAX_LABEL) };
    commit([...rows.slice(0, at + 1), copy, ...rows.slice(at + 1)]);
  }

  function deleteRow(id: string) {
    const next = rows.filter((r) => r.id !== id);
    commit(next.length === 0 ? [emptyRow("Post 1")] : next);
  }

  function sortBest() {
    const withRate = rows.map((row, i) => {
      const r = results[i];
      return { row, rate: r && r.ok ? r.rate : -1 };
    });
    withRate.sort((a, b) => b.rate - a.rate);
    commit(withRate.map((x) => x.row));
    flash("Posts sorted, best rate first.");
  }

  function clearAll() {
    if (!armed) {
      setArmed(true);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => setArmed(false), 5000);
      flash("Tap Clear all again within 5 seconds to remove every post. Undo can bring them back.");
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    commit([emptyRow("Post 1")]);
    flash("All posts cleared.");
  }

  function loadExample() {
    commit(exampleRows());
    setSettings({ ...settings, basis: "followers", followers: "12.5k", countShares: true, countSaves: true });
    setVisible(30);
    flash("Example loaded: 6 posts on an account with 12,500 followers.");
  }

  function applyText(text: string, replace: boolean) {
    if (text.length > MAX_PASTE_CHARS) {
      flash("That is more than 200,000 characters. Split it into smaller parts.", true);
      return;
    }
    const parsed = parseRows(text);
    if (parsed.rows.length === 0) {
      flash(parsed.notes.join(" "), true);
      return;
    }
    const keep: PostRow[] = replace ? [] : rows.filter((r) => !isBlankRow(r));
    const next = [...keep, ...parsed.rows].slice(0, MAX_ROWS);
    commit(next);
    setVisible(30);
    setShowPaste(false);
    setPasteText("");
    flash("Read " + parsed.rows.length + " posts. " + parsed.notes.join(" "));
  }

  async function pasteFromClipboard() {
    try {
      const text = await navigator.clipboard.readText();
      setPasteText(text.slice(0, MAX_PASTE_CHARS + 1));
      setShowPaste(true);
    } catch {
      setShowPaste(true);
      flash("Your browser did not allow clipboard reading. Long-press in the box and choose Paste.", true);
    }
  }

  async function handleFile(file: File) {
    setReadFailed(false);
    if (file.size > MAX_FILE_BYTES) {
      setFileKey((k) => k + 1);
      flash("That file is over 1 MB. Export fewer rows or split it.", true);
      return;
    }
    const text = await readTextFile(file);
    setFileKey((k) => k + 1);
    if (text === undefined) {
      setReadFailed(true);
      flash("This phone would not let the page read that file. Refresh the page and pick it again.", true);
      return;
    }
    applyText(text, true);
  }

  async function doCopy(text: string, okMessage: string) {
    const ok = await copyText(text);
    flash(ok ? okMessage : "Copy did not work in this browser. Select the text and copy it by hand.", !ok);
  }

  function downloadText(name: string, text: string) {
    saveBlob(name, new Blob([text], { type: "text/plain;charset=utf-8" }));
  }

  async function doShare(title: string, text: string) {
    try {
      await navigator.share({ title, text });
    } catch {
      /* the share sheet was closed */
    }
  }

  function needPosts() {
    flash("Add at least one post with numbers first. Tap Load example to try it.", true);
  }

  function copySummary() {
    if (summary.count === 0) return needPosts();
    return doCopy(postsText(settings, results, summary), "Summary copied.");
  }

  function copyTable() {
    if (summary.count === 0) return needPosts();
    return doCopy(postsTsv(results), "Table copied. Paste it into a spreadsheet.");
  }

  function downloadCsv() {
    if (summary.count === 0) return needPosts();
    saveBlob("engagement-rates.csv", new Blob([postsCsv(results)], { type: "text/csv;charset=utf-8" }));
    flash("CSV downloaded.");
    return undefined;
  }

  function shareSummary() {
    if (summary.count === 0) return needPosts();
    return doShare("Engagement report", postsText(settings, results, summary));
  }

  const unitChips = (
    <div className="flex flex-wrap gap-2">
      {UNITS.map((u) => (
        <Chip key={u} label={u} active={unit === u} onClick={() => setSettings({ ...settings, unit: u })} />
      ))}
    </div>
  );

  const postsPanel = (
    <div className="space-y-4">
      <section className="card space-y-3 p-4">
        <h2 className="text-base font-semibold">1. What should the rate be based on?</h2>
        <div className="flex flex-wrap gap-2">
          {BASES.map((b) => (
            <Chip key={b.id} label={b.label} active={settings.basis === b.id} onClick={() => setSettings({ ...settings, basis: b.id })} />
          ))}
        </div>
        <p className="text-sm opacity-80">{basisHint}</p>
        {settings.basis === "followers" ? (
          <Field
            label="Your follower count"
            value={settings.followers}
            placeholder="for example 12500 or 12.5k"
            hint="Type 12500 or 12.5k. Use a dot for decimals."
            onChange={(v) => setSettings({ ...settings, followers: v })}
          />
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Chip label="Count shares" active={settings.countShares} onClick={() => setSettings({ ...settings, countShares: !settings.countShares })} />
          <Chip label="Count saves" active={settings.countSaves} onClick={() => setSettings({ ...settings, countSaves: !settings.countSaves })} />
        </div>
      </section>

      <section
        className="card space-y-3 p-4"
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          const file = event.dataTransfer.files[0];
          if (file) void handleFile(file);
        }}
      >
        <h2 className="text-base font-semibold">2. Add your posts</h2>
        <p className="text-sm opacity-80">
          Type numbers into the cards, paste rows from a spreadsheet, or open a CSV file (you can also drop one here). Blank boxes count as zero.
        </p>
        <div className="flex flex-wrap gap-2">
          <Btn label="Add post" icon={ICON_PLUS} kind="primary" onClick={addPost} />
          <Btn label={showPaste ? "Hide paste box" : "Paste rows"} icon={ICON_PASTE} kind="secondary" onClick={() => setShowPaste(!showPaste)} />
          <label className={"btn-secondary cursor-pointer " + BTN}>
            <Svg d={ICON_UPLOAD} />
            <span>Open CSV file</span>
            <input
              key={fileKey}
              type="file"
              accept=".csv,.tsv,.txt,text/csv,text/plain,text/tab-separated-values"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void handleFile(file);
              }}
            />
          </label>
          <Btn label="Load example" icon={ICON_SPARK} kind="secondary" onClick={loadExample} />
        </div>
        {readFailed ? (
          <div role="alert" className="rounded-lg border p-3 text-sm" style={redStyle}>
            <p>The file could not be read. This sometimes happens with files from cloud storage on Android.</p>
            <div className="mt-2">
              <Btn label="Refresh page" icon={ICON_REFRESH} kind="secondary" onClick={() => window.location.reload()} />
            </div>
          </div>
        ) : null}
        {showPaste ? (
          <div className="space-y-2 rounded-xl border p-3" style={borderStyle}>
            <label className="block text-sm font-medium" htmlFor="eng-paste">
              Paste rows here
            </label>
            <textarea
              id="eng-paste"
              className="input min-h-32 w-full"
              value={pasteText}
              placeholder={"Post,Likes,Comments,Shares,Saves,Reach\nReel,640,38,52,91,5400\nPhoto,220,9,2,5,1900"}
              onChange={(event) => setPasteText(event.target.value)}
            />
            <p className="text-xs opacity-70">
              With a heading row, columns are matched by name. Without one, each line is: name (optional), likes, comments, shares, saves, reach, views. In comma lists write 1200 or 1.2k, not 1,200.
            </p>
            <div className="flex flex-wrap gap-2">
              <Btn label="Replace all rows" icon={ICON_REFRESH} kind="primary" onClick={() => applyText(pasteText, true)} disabled={pasteText.trim() === ""} />
              <Btn label="Add to my rows" icon={ICON_PLUS} kind="secondary" onClick={() => applyText(pasteText, false)} disabled={pasteText.trim() === ""} />
              <Btn label="Paste from clipboard" icon={ICON_PASTE} kind="ghost" onClick={() => void pasteFromClipboard()} />
              <Btn label="Clear box" icon={ICON_TRASH} kind="ghost" onClick={() => setPasteText("")} disabled={pasteText === ""} />
            </div>
          </div>
        ) : null}
        <p className="text-sm" aria-live="polite">
          <strong>{readyCount}</strong> posts ready, <strong>{needCount}</strong> need attention, <strong>{emptyCount}</strong> empty.
        </p>
        <div className="space-y-3">
          {rows.slice(0, visible).map((row, index) => (
            <PostCard
              key={row.id}
              row={row}
              result={results[index] ?? computePost(row, settings)}
              index={index}
              basis={settings.basis}
              maxRate={maxRate}
              onField={setField}
              onDuplicate={duplicateRow}
              onDelete={deleteRow}
            />
          ))}
        </div>
        {rows.length > visible ? (
          <div>
            <p className="mb-2 text-xs opacity-70">
              Showing {visible} of {rows.length} posts. The results use all of them.
            </p>
            <Btn label="Show 30 more" icon={ICON_PLUS} kind="secondary" onClick={() => setVisible(visible + 30)} />
          </div>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Btn label="Sort best first" icon={ICON_SORT} kind="secondary" onClick={sortBest} disabled={readyCount < 2} />
          <Btn label="Undo" icon={ICON_UNDO} kind="ghost" onClick={undo} disabled={past.length === 0} />
          <Btn label="Redo" icon={ICON_REDO} kind="ghost" onClick={redo} disabled={future.length === 0} />
          <Btn label={armed ? "Tap again to clear" : "Clear all"} icon={ICON_TRASH} kind="ghost" onClick={clearAll} />
        </div>
      </section>

      <section className="card space-y-3 p-4" aria-live="polite">
        <h2 className="text-base font-semibold">3. Your results</h2>
        {summary.count === 0 ? (
          <p className="text-sm opacity-80">Nothing to show yet. Add your follower count and the numbers for at least one post, or tap Load example.</p>
        ) : (
          <div className="space-y-3">
            <div>
              <p className="text-4xl font-bold">{fmtPct(summary.meanRate)}</p>
              <p className="text-sm">
                Average engagement rate across {fmt(summary.count, 0)} {summary.count === 1 ? "post" : "posts"}. Rule of thumb: <strong>{band.label}</strong>.
              </p>
              <p className="mt-1 text-xs opacity-70">{band.note}</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Stat label="Overall rate" value={fmtPct(summary.weightedRate)} hint="All interactions divided by all of the base" />
              <Stat label="Median rate" value={fmtPct(summary.medianRate)} hint="Ignores one lucky or weak post" />
              <Stat label="Best post" value={fmtPct(summary.bestRate)} hint={summary.bestLabel} />
              <Stat label="Lowest post" value={fmtPct(summary.worstRate)} hint={summary.worstLabel} />
              <Stat label="Interactions counted" value={fmt(summary.totalInteractions, 0)} />
              <Stat label="Total base" value={fmt(summary.totalBase, 0)} hint="Added up across posts" />
            </div>
            <h3 className="text-sm font-semibold">Where the engagement comes from</h3>
            <div className="grid grid-cols-2 gap-2">
              <Stat label="Like rate" value={fmtPct(summary.likeRate)} />
              <Stat label="Comment rate" value={fmtPct(summary.commentRate)} />
              <Stat label="Share rate" value={fmtPct(summary.shareRate)} hint={settings.countShares ? "Counted" : "Not counted in the total"} />
              <Stat label="Save rate" value={fmtPct(summary.saveRate)} hint={settings.countSaves ? "Counted" : "Not counted in the total"} />
              <Stat label="Comments per 100 likes" value={fmt(summary.commentsPer100Likes, 1)} hint="Higher means more conversation" />
            </div>
          </div>
        )}
        {summary.skipped > 0 && firstProblem ? (
          <div role="alert" className="rounded-lg border p-3 text-sm" style={amberStyle}>
            {summary.skipped} {summary.skipped === 1 ? "row was" : "rows were"} left out. First one: {firstProblem.label === "" ? "a post" : firstProblem.label}. {firstProblem.reason}
          </div>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Btn label="Copy summary" icon={ICON_COPY} kind="primary" onClick={() => void copySummary()} />
          <Btn label="Copy table" icon={ICON_COPY} kind="secondary" onClick={() => void copyTable()} />
          <Btn label="Download CSV" icon={ICON_DOWNLOAD} kind="secondary" onClick={() => void downloadCsv()} />
          {canShare ? <Btn label="Share" icon={ICON_SHARE} kind="secondary" onClick={() => void shareSummary()} /> : null}
        </div>
      </section>
    </div>
  );

  const adsPanel = (
    <div className="space-y-4">
      <section className="card space-y-3 p-4">
        <h2 className="text-base font-semibold">Your ad numbers</h2>
        <p className="text-sm opacity-80">Copy these from your ad account. Blank boxes count as zero, except spend.</p>
        {unitChips}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Ad spend" value={ads.spend} placeholder="500" onChange={(v) => setAds({ ...ads, spend: v })} />
          <Field label="Impressions" value={ads.impressions} placeholder="120000 or 120k" onChange={(v) => setAds({ ...ads, impressions: v })} />
          <Field label="Clicks" value={ads.clicks} placeholder="2400" onChange={(v) => setAds({ ...ads, clicks: v })} />
          <Field label="Sales or leads" value={ads.conversions} placeholder="60" onChange={(v) => setAds({ ...ads, conversions: v })} />
          <Field label="Revenue from those sales" value={ads.revenue} placeholder="3000" onChange={(v) => setAds({ ...ads, revenue: v })} />
          <Field
            label="Profit margin, percent (optional)"
            value={ads.margin}
            placeholder="40"
            hint="The share of revenue you keep after product costs. Adds break-even ROAS."
            onChange={(v) => setAds({ ...ads, margin: v })}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Btn
            label="Load example"
            icon={ICON_SPARK}
            kind="secondary"
            onClick={() => {
              setAds(exampleAds());
              flash("Example ad numbers loaded.");
            }}
          />
          <Btn
            label="Reset"
            icon={ICON_REFRESH}
            kind="ghost"
            onClick={() => {
              setAds(defaultAds());
              flash("Ad numbers cleared.");
            }}
          />
        </div>
      </section>

      <section className="card space-y-3 p-4" aria-live="polite">
        <h2 className="text-base font-semibold">Ad results</h2>
        {!adResult.ok ? (
          ads.spend.trim() === "" ? (
            <p className="text-sm opacity-80">{adResult.message}</p>
          ) : (
            <div role="alert" className="rounded-lg border p-3 text-sm" style={amberStyle}>
              {adResult.message}
            </div>
          )
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <Stat label="CTR" value={fmtPct(adResult.ctr)} hint="Clicks ÷ impressions" />
              <Stat label="CPM" value={fmtMoney(unit, adResult.cpm)} hint="Cost of 1,000 impressions" />
              <Stat label="CPC" value={fmtMoney(unit, adResult.cpc)} hint="Cost of one click" />
              <Stat label="Sale rate" value={fmtPct(adResult.convRate)} hint="Sales ÷ clicks" />
              <Stat label="Cost per sale or lead" value={fmtMoney(unit, adResult.cpa)} hint="Spend ÷ sales" />
              <Stat label="ROAS" value={fmtX(adResult.roas)} hint="Revenue ÷ spend" />
              <Stat label="ROI" value={fmtPct(adResult.roi)} hint="(Revenue − spend) ÷ spend" />
              <Stat label="Profit before other costs" value={fmtMoney(unit, adResult.profit)} hint="Revenue − spend" />
              <Stat label="Break-even ROAS" value={fmtX(adResult.breakEvenRoas)} hint="Add a margin to see this" />
              <Stat label="Profit after costs" value={fmtMoney(unit, adResult.profitAfterCosts)} hint="After product costs and spend" />
            </div>
            {adResult.notes.map((n) => (
              <p key={n} className="rounded-lg border p-2 text-xs" style={amberStyle}>
                {n}
              </p>
            ))}
            <div className="flex flex-wrap gap-2">
              <Btn label="Copy results" icon={ICON_COPY} kind="primary" onClick={() => void doCopy(adsText(unit, adResult), "Ad results copied.")} />
              <Btn label="Download .txt" icon={ICON_DOWNLOAD} kind="secondary" onClick={() => downloadText("ad-results.txt", adsText(unit, adResult))} />
              {canShare ? <Btn label="Share" icon={ICON_SHARE} kind="secondary" onClick={() => void doShare("Ad results", adsText(unit, adResult))} /> : null}
            </div>
          </div>
        )}
      </section>
    </div>
  );

  const forecastPanel = (
    <div className="space-y-4">
      <section className="card space-y-3 p-4">
        <h2 className="text-base font-semibold">Plan a budget</h2>
        <p className="text-sm opacity-80">Use rates from your past ads. The forecast is only as good as the numbers you give it.</p>
        {unitChips}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Budget" value={forecast.budget} placeholder="1000" onChange={(v) => setForecast({ ...forecast, budget: v })} />
          <Field label="CPM, cost of 1,000 views" value={forecast.cpm} placeholder="5" onChange={(v) => setForecast({ ...forecast, cpm: v })} />
          <Field label="Click rate, percent" value={forecast.ctr} placeholder="1.5" onChange={(v) => setForecast({ ...forecast, ctr: v })} />
          <Field label="Sale rate, percent of clicks" value={forecast.convRate} placeholder="3" onChange={(v) => setForecast({ ...forecast, convRate: v })} />
          <Field label="Value of one sale" value={forecast.value} placeholder="40" onChange={(v) => setForecast({ ...forecast, value: v })} />
          <Field
            label="Profit margin, percent (optional)"
            value={forecast.margin}
            placeholder="50"
            hint="Adds break-even cost per sale and a plain verdict."
            onChange={(v) => setForecast({ ...forecast, margin: v })}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Btn
            label="Load example"
            icon={ICON_SPARK}
            kind="secondary"
            onClick={() => {
              setForecast(exampleForecast());
              flash("Example plan loaded.");
            }}
          />
          <Btn
            label="Reset"
            icon={ICON_REFRESH}
            kind="ghost"
            onClick={() => {
              setForecast(defaultForecast());
              flash("Plan cleared.");
            }}
          />
        </div>
      </section>

      <section className="card space-y-3 p-4" aria-live="polite">
        <h2 className="text-base font-semibold">Forecast</h2>
        {!fcResult.ok ? (
          forecast.budget.trim() === "" ? (
            <p className="text-sm opacity-80">{fcResult.message}</p>
          ) : (
            <div role="alert" className="rounded-lg border p-3 text-sm" style={amberStyle}>
              {fcResult.message}
            </div>
          )
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <Stat label="Expected impressions" value={fmt(fcResult.impressions, 0)} />
              <Stat label="Expected clicks" value={fmt(fcResult.clicks, 0)} />
              <Stat label="Expected sales or leads" value={fmt(fcResult.conversions, 1)} />
              <Stat label="Expected revenue" value={fmtMoney(unit, fcResult.revenue)} />
              <Stat label="Cost per click" value={fmtMoney(unit, fcResult.cpc)} />
              <Stat label="Cost per sale or lead" value={fmtMoney(unit, fcResult.cpa)} />
              <Stat label="ROAS" value={fmtX(fcResult.roas)} />
              <Stat label="Break-even cost per sale" value={fmtMoney(unit, fcResult.breakEvenCpa)} hint="Add a margin to see this" />
              <Stat label="Break-even ROAS" value={fmtX(fcResult.breakEvenRoas)} />
              <Stat label="Profit after costs" value={fmtMoney(unit, fcResult.profitAfterCosts)} />
            </div>
            {fcResult.verdict !== "" ? (
              <p className="rounded-lg border p-3 text-sm" style={borderStyle}>
                {fcResult.verdict}
              </p>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <Btn label="Copy forecast" icon={ICON_COPY} kind="primary" onClick={() => void doCopy(forecastText(unit, fcResult), "Forecast copied.")} />
              <Btn label="Download .txt" icon={ICON_DOWNLOAD} kind="secondary" onClick={() => downloadText("ad-forecast.txt", forecastText(unit, fcResult))} />
              {canShare ? <Btn label="Share" icon={ICON_SHARE} kind="secondary" onClick={() => void doShare("Ad forecast", forecastText(unit, fcResult))} /> : null}
            </div>
          </div>
        )}
      </section>
    </div>
  );

  const limitsCard = (
    <section className="card space-y-2 p-4">
      <h2 className="text-base font-semibold">What this tool can do, and its limits</h2>
      <ul className="list-disc space-y-1 pl-5 text-sm">
        <li>Up to 500 posts at once. Paste up to 200,000 characters, or open a .csv, .tsv or .txt file up to 1 MB.</li>
        <li>Short forms work: 1.2k is 1,200 and 3m is 3,000,000. Use a dot for decimals.</li>
        <li>It does not connect to any social or ad account. You type or paste your own numbers, and nothing is uploaded.</li>
        <li>Words like Average or Strong are rules of thumb, not an official scale. Platforms count engagement in different ways.</li>
        <li>The forecast is an estimate from the rates you enter, not a promise. This is not financial advice.</li>
        <li>Excel .xlsx files cannot be opened. Export as CSV, or copy the cells and use Paste rows.</li>
        <li>Your settings and ad numbers stay in this browser. Post rows are not kept after you close the page, so download the CSV if you need them.</li>
      </ul>
    </section>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Calculator sections">
        <Chip label="Post engagement" active={tab === "posts"} onClick={() => setTab("posts")} />
        <Chip label="Ad results" active={tab === "ads"} onClick={() => setTab("ads")} />
        <Chip label="Ad forecast" active={tab === "forecast"} onClick={() => setTab("forecast")} />
      </div>

      {notice.text !== "" ? (
        <div role="status" aria-live="polite" className="rounded-lg border p-3 text-sm" style={notice.bad ? amberStyle : activeStyle}>
          {notice.text}
        </div>
      ) : null}

      {tab === "posts" ? postsPanel : tab === "ads" ? adsPanel : forecastPanel}

      {limitsCard}

      <div
        className="sticky bottom-0 z-10 rounded-xl border p-2"
        style={{ background: "rgba(128,128,128,0.2)", backdropFilter: "blur(10px)", borderColor: "rgba(128,128,128,0.35)" }}
      >
        {tab === "posts" ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2 text-sm font-semibold">{summary.count > 0 ? "Average " + fmtPct(summary.meanRate) : "No results yet"}</span>
            <Btn label="Copy" icon={ICON_COPY} kind="primary" onClick={() => void copySummary()} />
            <Btn label="CSV" icon={ICON_DOWNLOAD} kind="secondary" onClick={() => void downloadCsv()} />
            <Btn label="Undo" icon={ICON_UNDO} kind="ghost" onClick={undo} disabled={past.length === 0} />
            <Btn label="Redo" icon={ICON_REDO} kind="ghost" onClick={redo} disabled={future.length === 0} />
          </div>
        ) : tab === "ads" ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2 text-sm font-semibold">{adResult.ok ? "ROAS " + fmtX(adResult.roas) : "No results yet"}</span>
            <Btn label="Copy" icon={ICON_COPY} kind="primary" onClick={() => void doCopy(adsText(unit, adResult), "Ad results copied.")} disabled={!adResult.ok} />
            <Btn
              label="Reset"
              icon={ICON_REFRESH}
              kind="ghost"
              onClick={() => {
                setAds(defaultAds());
                flash("Ad numbers cleared.");
              }}
            />
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2 text-sm font-semibold">{fcResult.ok ? "ROAS " + fmtX(fcResult.roas) : "No forecast yet"}</span>
            <Btn label="Copy" icon={ICON_COPY} kind="primary" onClick={() => void doCopy(forecastText(unit, fcResult), "Forecast copied.")} disabled={!fcResult.ok} />
            <Btn
              label="Reset"
              icon={ICON_REFRESH}
              kind="ghost"
              onClick={() => {
                setForecast(defaultForecast());
                flash("Plan cleared.");
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
