"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  DEFAULT_SETTINGS,
  EXAMPLE_TEXT,
  LIMIT_PRESETS,
  MAX_FILE_BYTES,
  MAX_INPUT_CHARS,
  MAX_NAME_LENGTH,
  MAX_SETS,
  MAX_TAGS_PER_SET,
  applyLimit,
  buildBackupJson,
  buildSetsText,
  cleanSets,
  countChars,
  formatBytes,
  formatTags,
  limitFor,
  makeId,
  mergeSetLists,
  mergeSettings,
  mixSets,
  parseBackup,
  parseTags,
  shuffleTags,
  uniqueName,
} from "../../lib/hashtag-set-engine";
import type { Settings, TagSet } from "../../lib/hashtag-set-engine";

const STORE_KEY = "tgp-hashtag-manager";
const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-50";
const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const amberStyle = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const redStyle = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };

const ICON_COPY = "M9 9h11v11H9z M5 15V5h10";
const ICON_DOWN = "M12 4v12 M7 11l5 5 5-5 M5 20h14";
const ICON_UP = "M12 16V4 M7 9l5-5 5 5 M5 20h14";
const ICON_TRASH = "M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13";
const ICON_PLUS = "M12 5v14 M5 12h14";
const ICON_REFRESH = "M20 11a8 8 0 1 0-2 6 M20 4v7h-7";
const ICON_UNDO = "M9 14L4 9l5-5 M4 9h10a6 6 0 0 1 0 12h-3";
const ICON_REDO = "M15 14l5-5-5-5 M20 9H10a6 6 0 0 0 0 12h3";
const ICON_STAR =
  "M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.2l-5.6 3 1.1-6.2L3 9.6l6.2-.9z";
const ICON_SHARE = "M4 12v7h16v-7 M12 3v12 M8 7l4-4 4 4";
const ICON_PASTE = "M9 4h6v3H9z M7 5H5v15h14V5h-2";
const ICON_HASH = "M5 9h14 M5 15h14 M10 4L8 20 M16 4l-2 16";

const TABS = [
  { id: "clean", label: "Clean" },
  { id: "sets", label: "My sets" },
  { id: "mix", label: "Mix" },
  { id: "backup", label: "Backup" },
];

function pause(ms: number) {
  return new Promise<void>((resolve) => window.setTimeout(() => resolve(), ms));
}

async function copyText(text: string) {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the older way */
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
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function readWithReader(file: File) {
  return new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(file);
  });
}

async function readBuffer(file: File) {
  let lastError: unknown;
  const waits = [0, 300, 900];
  for (const wait of waits) {
    if (wait > 0) await pause(wait);
    try {
      return await file.arrayBuffer();
    } catch (error) {
      lastError = error;
      try {
        return await readWithReader(file);
      } catch (error2) {
        lastError = error2;
      }
    }
  }
  throw lastError;
}

function Svg(props: { d: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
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

function Chip(props: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      className="chip min-h-11"
      aria-pressed={props.active}
      onClick={props.onClick}
      style={props.active ? activeStyle : borderStyle}
    >
      {props.label}
    </button>
  );
}

function Btn(props: {
  label: string;
  icon?: string;
  kind?: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  const cls =
    props.kind === "primary" ? "btn-primary" : props.kind === "ghost" ? "btn-ghost" : "btn-secondary";
  return (
    <button
      type="button"
      className={BTN + " " + cls}
      onClick={props.onClick}
      disabled={props.disabled === true}
    >
      {props.icon ? <Svg d={props.icon} /> : null}
      <span>{props.label}</span>
    </button>
  );
}

function Stat(props: { label: string; value: string }) {
  return (
    <div className="rounded-xl border p-3 text-center" style={borderStyle}>
      <div className="text-xl font-semibold">{props.value}</div>
      <div className="text-xs opacity-70">{props.label}</div>
    </div>
  );
}

export default function HashtagSetManagerTool() {
  const [tab, setTab] = useState("clean");
  const [text, setText] = useState("");
  const [past, setPast] = useState([] as string[]);
  const [future, setFuture] = useState([] as string[]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [sets, setSets] = useState([] as TagSet[]);
  const [loaded, setLoaded] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [note, setNote] = useState({ text: "", bad: false });
  const [setName, setSetName] = useState("");
  const [activeId, setActiveId] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState([] as string[]);
  const [mixCount, setMixCount] = useState(20);
  const [mixRandom, setMixRandom] = useState(true);
  const [mixSeed, setMixSeed] = useState(1);
  const [renameId, setRenameId] = useState("");
  const [renameValue, setRenameValue] = useState("");
  const [deleted, setDeleted] = useState([] as TagSet[]);
  const [importText, setImportText] = useState("");
  const [armed, setArmed] = useState("");
  const [fileKey, setFileKey] = useState(0);
  const [readError, setReadError] = useState("");
  const [shareOk, setShareOk] = useState(false);

  const timer = useRef(0);
  const resultRef = useRef(null as unknown as HTMLDivElement);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORE_KEY);
      if (raw) {
        const data = JSON.parse(raw) as { [key: string]: unknown };
        setSettings(mergeSettings(data.settings));
        setSets(cleanSets(data.sets));
      }
    } catch {
      /* storage unavailable or damaged */
    }
    setLoaded(true);
    setShareOk(typeof navigator.share === "function");
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify({ settings: settings, sets: sets }));
      setSaveFailed(false);
    } catch {
      setSaveFailed(true);
    }
    return undefined;
  }, [loaded, settings, sets]);

  useEffect(() => {
    if (armed === "") return undefined;
    const id = window.setTimeout(() => setArmed(""), 5000);
    return () => window.clearTimeout(id);
  }, [armed]);

  useEffect(() => {
    return () => window.clearTimeout(timer.current);
  }, []);

  const parsed = useMemo(
    () => parseTags(text, settings),
    [text, settings.splitMode, settings.caseStyle]
  );
  const limit = limitFor(settings);
  const shown = settings.enforce ? applyLimit(parsed.tags, limit) : parsed.tags;
  const cut = parsed.tags.length - shown.length;
  const output = formatTags(shown, settings.format, settings.spacer);
  const overLimit = limit > 0 && parsed.tags.length > limit;
  const preset = LIMIT_PRESETS.find((p) => p.id === settings.limitId);
  const activeSet = sets.find((s) => s.id === activeId);

  const visibleSets = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = sets.filter((s) =>
      q === ""
        ? true
        : s.name.toLowerCase().includes(q)
        ? true
        : s.tags.some((t) => t.toLowerCase().includes(q))
    );
    return list
      .slice()
      .sort((a, b) => (a.starred === b.starred ? b.updated - a.updated : a.starred ? -1 : 1));
  }, [sets, search]);

  const chosen = useMemo(() => sets.filter((s) => selected.includes(s.id)), [sets, selected]);
  const mixed = useMemo(
    () => mixSets(chosen, mixCount, mixRandom, mixSeed),
    [chosen, mixCount, mixRandom, mixSeed]
  );
  const poolSize = useMemo(() => mixSets(chosen, 100000, false, 1).length, [chosen]);
  const mixShown = settings.enforce ? applyLimit(mixed, limit) : mixed;
  const mixOutput = formatTags(mixShown, settings.format, settings.spacer);

  function flash(message: string, bad?: boolean) {
    setNote({ text: message, bad: bad === true });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNote({ text: "", bad: false }), 4000);
  }

  function update(patch: Partial<Settings>) {
    setSettings((prev) => ({ ...prev, ...patch }));
  }

  function putText(next: string) {
    const clipped = next.length > MAX_INPUT_CHARS ? next.slice(0, MAX_INPUT_CHARS) : next;
    if (next.length > MAX_INPUT_CHARS) flash("The text was cut to 200,000 characters.", true);
    if (clipped === text) return;
    setPast(past.slice(-39).concat([text]));
    setFuture([]);
    setText(clipped);
  }

  function undo() {
    const last = past[past.length - 1];
    if (last === undefined) return;
    setPast(past.slice(0, -1));
    setFuture(future.concat([text]));
    setText(last);
  }

  function redo() {
    const next = future[future.length - 1];
    if (next === undefined) return;
    setFuture(future.slice(0, -1));
    setPast(past.concat([text]));
    setText(next);
  }

  function showResult() {
    window.setTimeout(() => {
      const el = resultRef.current;
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 120);
  }

  async function copyOut(value: string, label: string) {
    if (value === "") {
      flash("Nothing to copy yet.", true);
      return;
    }
    const ok = await copyText(value);
    flash(ok ? label + " copied." : "Copy was blocked. Select the text and copy it by hand.", !ok);
  }

  async function shareOut(value: string) {
    if (value === "") {
      flash("Nothing to share yet.", true);
      return;
    }
    try {
      await navigator.share({ text: value });
    } catch {
      /* the share sheet was closed */
    }
  }

  function downloadText(name: string, value: string) {
    if (value === "") {
      flash("Nothing to download yet.", true);
      return;
    }
    saveBlob(name, new Blob([value], { type: "text/plain;charset=utf-8" }));
  }

  async function pasteIn() {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip.trim() === "") {
        flash("The clipboard is empty.", true);
        return;
      }
      putText(text.trim() === "" ? clip : text + "\n" + clip);
      showResult();
    } catch {
      flash("Paste is blocked here. Long-press inside the box and choose Paste.", true);
    }
  }

  async function openFile(file: File, target: string) {
    setReadError("");
    const lower = file.name.toLowerCase();
    const allowed = target === "backup" ? [".json", ".txt"] : [".txt", ".csv", ".md"];
    const okName = allowed.some((ext) => lower.endsWith(ext));
    const okType = file.type.startsWith("text/")
      ? true
      : target === "backup" && file.type === "application/json";
    if (!okName && !okType) {
      setReadError(
        target === "backup"
          ? "That does not look like a backup. Use the .json file from Download backup."
          : "That does not look like a text file. Use a .txt, .csv or .md file."
      );
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setReadError(
        "That file is " +
          formatBytes(file.size) +
          ". The limit here is " +
          formatBytes(MAX_FILE_BYTES) +
          "."
      );
      return;
    }
    try {
      const buffer = await readBuffer(file);
      const decoded = new TextDecoder("utf-8").decode(buffer);
      if (target === "backup") {
        setImportText(decoded);
        flash("Backup file loaded. Choose Merge or Replace.");
      } else {
        putText(decoded);
        flash("File loaded.");
        showResult();
      }
    } catch {
      setReadError(
        "Your phone would not let this page read that file. Tap Refresh page, then pick it again."
      );
    }
  }

  function removeTag(tag: string) {
    putText(parsed.tags.filter((t) => t !== tag).join(" "));
  }

  function sortTags() {
    putText(
      parsed.tags
        .slice()
        .sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()))
        .join(" ")
    );
  }

  function shuffleBox() {
    putText(shuffleTags(parsed.tags, Math.floor(Math.random() * 1000000000) + 1).join(" "));
  }

  function clearAll() {
    putText("");
    setActiveId("");
    setReadError("");
  }

  function saveNew(tags: string[], name: string) {
    if (tags.length === 0) {
      flash("There are no tags to save yet.", true);
      return;
    }
    if (sets.length >= MAX_SETS) {
      flash("You have " + MAX_SETS + " sets. Delete one first.", true);
      return;
    }
    const finalName = uniqueName(name.trim() === "" ? "Set " + (sets.length + 1) : name, sets);
    const item: TagSet = {
      id: makeId(),
      name: finalName,
      tags: tags.slice(0, MAX_TAGS_PER_SET),
      starred: false,
      updated: Date.now(),
    };
    setSets([item].concat(sets));
    setActiveId(item.id);
    setSetName(finalName);
    flash("Saved as " + finalName + ".");
  }

  function updateActive() {
    if (!activeSet) return;
    if (parsed.tags.length === 0) {
      flash("There are no tags to save yet.", true);
      return;
    }
    const tags = parsed.tags.slice(0, MAX_TAGS_PER_SET);
    setSets(
      sets.map((s) => (s.id === activeSet.id ? { ...s, tags: tags, updated: Date.now() } : s))
    );
    flash("Updated " + activeSet.name + ".");
  }

  function loadSet(item: TagSet, add: boolean) {
    const joined = item.tags.join(" ");
    putText(add && text.trim() !== "" ? text + " " + joined : joined);
    if (!add) {
      setActiveId(item.id);
      setSetName(item.name);
    }
    setTab("clean");
    showResult();
    flash(add ? "Added to the box." : "Loaded " + item.name + ".");
  }

  function toggleStar(id: string) {
    setSets(sets.map((s) => (s.id === id ? { ...s, starred: !s.starred } : s)));
  }

  function duplicateSet(item: TagSet) {
    if (sets.length >= MAX_SETS) {
      flash("You have " + MAX_SETS + " sets. Delete one first.", true);
      return;
    }
    const copy: TagSet = {
      id: makeId(),
      name: uniqueName(item.name + " copy", sets),
      tags: item.tags.slice(),
      starred: false,
      updated: Date.now(),
    };
    setSets([copy].concat(sets));
    flash("Duplicated.");
  }

  function deleteSet(item: TagSet) {
    setDeleted([item]);
    setSets(sets.filter((s) => s.id !== item.id));
    setSelected(selected.filter((x) => x !== item.id));
    if (activeId === item.id) setActiveId("");
    flash("Deleted " + item.name + ". You can undo it.");
  }

  function undoDelete() {
    const back = deleted[0];
    if (!back) return;
    setSets(sets.concat([back]));
    setDeleted([]);
    flash("Restored " + back.name + ".");
  }

  function commitRename() {
    const name = renameValue.trim();
    if (name === "") {
      flash("A set needs a name.", true);
      return;
    }
    const others = sets.filter((s) => s.id !== renameId);
    const finalName = uniqueName(name, others);
    setSets(
      sets.map((s) => (s.id === renameId ? { ...s, name: finalName, updated: Date.now() } : s))
    );
    setRenameId("");
  }

  function copySet(item: TagSet) {
    const tags = settings.enforce ? applyLimit(item.tags, limit) : item.tags;
    void copyOut(formatTags(tags, settings.format, settings.spacer), item.name);
  }

  function toggleSelect(id: string) {
    setSelected(
      selected.includes(id) ? selected.filter((x) => x !== id) : selected.concat([id])
    );
  }

  function downloadBackup() {
    if (sets.length === 0) {
      flash("You have no sets to back up yet.", true);
      return;
    }
    const day = new Date().toISOString().slice(0, 10);
    saveBlob(
      "hashtag-sets-" + day + ".json",
      new Blob([buildBackupJson(sets)], { type: "application/json" })
    );
  }

  function doImport(mode: string) {
    const result = parseBackup(importText);
    if (!result.ok) {
      flash(result.message, true);
      return;
    }
    if (mode === "replace") {
      if (armed !== "replace") {
        setArmed("replace");
        flash("Tap Replace again to confirm. Your current sets will be gone.", true);
        return;
      }
      setSets(result.sets);
      setArmed("");
      flash("Replaced with " + result.sets.length + " sets.");
      return;
    }
    const merged = mergeSetLists(sets, result.sets);
    flash("Added " + (merged.length - sets.length) + " sets.");
    setSets(merged);
    setArmed("");
  }

  function deleteAll() {
    if (sets.length === 0) return;
    if (armed !== "delete") {
      setArmed("delete");
      flash("Tap Delete all sets again to confirm. Download a backup first.", true);
      return;
    }
    setSets([]);
    setSelected([]);
    setActiveId("");
    setArmed("");
    flash("All sets deleted.");
  }

  const noteView =
    note.text !== "" ? (
      <div
        role="status"
        aria-live="polite"
        className="rounded-lg border p-3 text-sm"
        style={note.bad ? redStyle : activeStyle}
      >
        {note.text}
      </div>
    ) : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" aria-label="Hashtag manager sections">
        {TABS.map((t) => (
          <Chip
            key={t.id}
            label={t.id === "sets" ? "My sets (" + sets.length + ")" : t.label}
            active={tab === t.id}
            onClick={() => setTab(t.id)}
          />
        ))}
      </div>

      {saveFailed ? (
        <div role="alert" className="rounded-lg border p-3 text-sm" style={amberStyle}>
          This browser is blocking storage, so your sets will not be remembered after you leave. Use
          the Backup tab to download them.
        </div>
      ) : null}

      {readError !== "" ? (
        <div role="alert" className="space-y-2 rounded-lg border p-3 text-sm" style={amberStyle}>
          <div>{readError}</div>
          <Btn label="Refresh page" icon={ICON_REFRESH} onClick={() => window.location.reload()} />
        </div>
      ) : null}

      {tab !== "clean" ? noteView : null}

      {tab === "clean" ? (
        <div className="space-y-4">
          <section className="card space-y-3 p-4">
            <h2 className="text-lg font-semibold">1. Paste your hashtags</h2>
            <textarea
              className="input min-h-40 w-full"
              rows={7}
              dir="auto"
              spellCheck={false}
              aria-label="Hashtags to clean"
              value={text}
              onChange={(event) => setText(event.target.value.slice(0, MAX_INPUT_CHARS))}
              placeholder="#travel #food, street photography, #Karachi ... any messy list works"
            />
            <p className="text-sm opacity-70">
              With or without #, split by spaces, commas or new lines. {countChars(text)} characters
              typed.
            </p>
            <div className="flex flex-wrap gap-2">
              <Btn label="Paste" icon={ICON_PASTE} onClick={() => void pasteIn()} />
              <label className={BTN + " btn-secondary cursor-pointer"}>
                <Svg d={ICON_UP} />
                <span>Open file</span>
                <input
                  key={fileKey}
                  type="file"
                  accept=".txt,.csv,.md,text/plain"
                  className="sr-only"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void openFile(file, "text");
                    setFileKey((k) => k + 1);
                  }}
                />
              </label>
              <Btn
                label="Load example"
                icon={ICON_HASH}
                onClick={() => {
                  putText(EXAMPLE_TEXT);
                  showResult();
                }}
              />
              <Btn
                label="Undo"
                icon={ICON_UNDO}
                kind="ghost"
                disabled={past.length === 0}
                onClick={undo}
              />
              <Btn
                label="Redo"
                icon={ICON_REDO}
                kind="ghost"
                disabled={future.length === 0}
                onClick={redo}
              />
              <Btn label="Clear" icon={ICON_TRASH} kind="ghost" onClick={clearAll} />
            </div>
          </section>

          <section className="card space-y-4 p-4">
            <h2 className="text-lg font-semibold">2. Choose your options</h2>
            <div className="space-y-2">
              <div className="text-sm font-medium">How to split the list</div>
              <div className="flex flex-wrap gap-2">
                <Chip
                  label="Spaces, commas, new lines"
                  active={settings.splitMode === "loose"}
                  onClick={() => update({ splitMode: "loose" })}
                />
                <Chip
                  label="Commas and new lines only"
                  active={settings.splitMode === "commas"}
                  onClick={() => update({ splitMode: "commas" })}
                />
              </div>
              <p className="text-sm opacity-70">
                Use the second one when each tag is a phrase, such as street food, which becomes
                #streetfood.
              </p>
            </div>

            <div className="space-y-2">
              <div className="text-sm font-medium">Letter case</div>
              <div className="flex flex-wrap gap-2">
                <Chip
                  label="Keep as typed"
                  active={settings.caseStyle === "keep"}
                  onClick={() => update({ caseStyle: "keep" })}
                />
                <Chip
                  label="lowercase"
                  active={settings.caseStyle === "lower"}
                  onClick={() => update({ caseStyle: "lower" })}
                />
                <Chip
                  label="Capitalise Words"
                  active={settings.caseStyle === "camel"}
                  onClick={() => update({ caseStyle: "camel" })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-sm font-medium">Tag limit (common guidance)</div>
              <div className="flex flex-wrap gap-2">
                {LIMIT_PRESETS.map((p) => (
                  <Chip
                    key={p.id}
                    label={p.label}
                    active={settings.limitId === p.id}
                    onClick={() => update({ limitId: p.id })}
                  />
                ))}
              </div>
              {settings.limitId === "custom" ? (
                <label className="flex items-center gap-3 text-sm">
                  <input
                    type="range"
                    min={1}
                    max={100}
                    className="w-full"
                    value={settings.customLimit}
                    onChange={(event) => update({ customLimit: Number(event.target.value) })}
                  />
                  <span className="w-10 text-right font-medium">{settings.customLimit}</span>
                </label>
              ) : null}
              <p className="text-sm opacity-70">{preset ? preset.note : ""}</p>
              <Chip
                label={
                  settings.enforce
                    ? "Cut to the limit when copying: on"
                    : "Cut to the limit when copying: off"
                }
                active={settings.enforce}
                onClick={() => update({ enforce: !settings.enforce })}
              />
            </div>

            <div className="space-y-2">
              <div className="text-sm font-medium">Output format</div>
              <div className="flex flex-wrap gap-2">
                <Chip
                  label="One line"
                  active={settings.format === "space"}
                  onClick={() => update({ format: "space" })}
                />
                <Chip
                  label="One per line"
                  active={settings.format === "lines"}
                  onClick={() => update({ format: "lines" })}
                />
                <Chip
                  label="Comma separated"
                  active={settings.format === "commas"}
                  onClick={() => update({ format: "commas" })}
                />
              </div>
              <label className="flex items-center gap-3 text-sm">
                <span className="w-40">Dot lines before the tags</span>
                <input
                  type="range"
                  min={0}
                  max={5}
                  className="w-full"
                  value={settings.spacer}
                  onChange={(event) => update({ spacer: Number(event.target.value) })}
                />
                <span className="w-6 text-right font-medium">{settings.spacer}</span>
              </label>
              <p className="text-sm opacity-70">
                Dot lines are a common caption trick to push tags down. How they look depends on the
                app.
              </p>
            </div>

            <Btn
              label="Reset options"
              icon={ICON_REFRESH}
              kind="ghost"
              onClick={() => setSettings(DEFAULT_SETTINGS)}
            />
          </section>

          <section ref={resultRef} className="card space-y-3 p-4">
            <h2 className="text-lg font-semibold">3. Your clean set</h2>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Stat label="Tags kept" value={String(parsed.tags.length)} />
              <Stat label="Characters copied" value={String(countChars(output))} />
              <Stat label="Duplicates removed" value={String(parsed.duplicates)} />
              <Stat label="Skipped" value={String(parsed.skipped.length)} />
            </div>
            {overLimit && !settings.enforce ? (
              <div role="alert" className="rounded-lg border p-3 text-sm" style={redStyle}>
                You have {parsed.tags.length} tags and the limit is {limit}. Turn the cut on, or
                remove some tags.
              </div>
            ) : null}
            {cut > 0 ? (
              <div className="rounded-lg border p-3 text-sm" style={amberStyle}>
                {cut} tags are cut by the limit and will not be copied. They are the faded ones
                below.
              </div>
            ) : null}
            <textarea
              className="input min-h-24 w-full"
              rows={4}
              dir="auto"
              readOnly
              aria-label="Copy-ready hashtags"
              value={output}
              placeholder="Your clean hashtags appear here."
            />
            {parsed.tags.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {parsed.tags.slice(0, 120).map((tag, index) => (
                  <button
                    key={tag}
                    type="button"
                    className="chip min-h-11"
                    aria-label={"Remove " + tag}
                    onClick={() => removeTag(tag)}
                    style={{
                      ...borderStyle,
                      opacity: settings.enforce && limit > 0 && index >= limit ? 0.4 : 1,
                    }}
                  >
                    {tag} <span aria-hidden="true">&times;</span>
                  </button>
                ))}
              </div>
            ) : null}
            {parsed.tags.length > 120 ? (
              <p className="text-sm opacity-70">
                Showing the first 120 tags. All of them are in the box above.
              </p>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <Btn
                label="Apply to box"
                icon={ICON_REFRESH}
                onClick={() => putText(parsed.tags.join(" "))}
                disabled={parsed.tags.length === 0}
              />
              <Btn
                label="Sort A to Z"
                icon={ICON_HASH}
                onClick={sortTags}
                disabled={parsed.tags.length === 0}
              />
              <Btn
                label="Shuffle"
                icon={ICON_REFRESH}
                onClick={shuffleBox}
                disabled={parsed.tags.length === 0}
              />
            </div>
            {parsed.skipped.length > 0 ? (
              <details className="rounded-lg border p-3 text-sm" style={borderStyle}>
                <summary className="cursor-pointer font-medium">
                  Why were {parsed.skipped.length} items skipped?
                </summary>
                <ul className="mt-2 space-y-1">
                  {parsed.skipped.slice(0, 30).map((item, index) => (
                    <li key={index}>
                      <span className="font-medium">{item.text}</span>: {item.reason}
                    </li>
                  ))}
                </ul>
              </details>
            ) : null}
          </section>

          <section className="card space-y-3 p-4">
            <h2 className="text-lg font-semibold">4. Save it as a set</h2>
            <input
              className="input w-full"
              value={setName}
              maxLength={MAX_NAME_LENGTH}
              onChange={(event) => setSetName(event.target.value)}
              placeholder="Set name, for example Travel posts"
              aria-label="Set name"
            />
            <div className="flex flex-wrap gap-2">
              <Btn
                label="Save as new set"
                icon={ICON_PLUS}
                kind="primary"
                onClick={() => saveNew(parsed.tags, setName)}
              />
              {activeSet ? (
                <Btn
                  label={"Update " + activeSet.name}
                  icon={ICON_REFRESH}
                  onClick={updateActive}
                />
              ) : null}
            </div>
            <p className="text-sm opacity-70">
              Saved sets stay in this browser on this device. They are not uploaded.
            </p>
          </section>

          <div
            className="sticky bottom-0 z-10 space-y-2 rounded-xl border p-2"
            style={{
              background: "rgba(128,128,128,0.2)",
              backdropFilter: "blur(10px)",
              borderColor: "rgba(128,128,128,0.35)",
            }}
          >
            {noteView}
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2 text-sm font-medium">{shown.length} tags</span>
              <Btn
                label="Copy tags"
                icon={ICON_COPY}
                kind="primary"
                onClick={() => void copyOut(output, "Hashtags")}
              />
              <Btn label="Save set" icon={ICON_PLUS} onClick={() => saveNew(parsed.tags, setName)} />
              <Btn
                label=".txt"
                icon={ICON_DOWN}
                onClick={() => downloadText("hashtags.txt", output)}
              />
              {shareOk ? (
                <Btn label="Share" icon={ICON_SHARE} onClick={() => void shareOut(output)} />
              ) : null}
              <Btn label="Clear" icon={ICON_TRASH} kind="ghost" onClick={clearAll} />
            </div>
          </div>
        </div>
      ) : null}

      {tab === "sets" ? (
        <section className="card space-y-3 p-4">
          <h2 className="text-lg font-semibold">My sets</h2>
          <input
            className="input w-full"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by set name or tag"
            aria-label="Search sets"
          />
          {deleted.length > 0 ? (
            <Btn
              label={"Undo delete of " + (deleted[0] ? deleted[0].name : "set")}
              icon={ICON_UNDO}
              onClick={undoDelete}
            />
          ) : null}
          {sets.length === 0 ? (
            <p className="text-sm opacity-80">
              No sets yet. Clean a list on the Clean tab, then tap Save as new set. You can also
              restore a backup on the Backup tab.
            </p>
          ) : null}
          {sets.length > 0 && visibleSets.length === 0 ? (
            <p className="text-sm opacity-80">No set matches that search.</p>
          ) : null}
          <ul className="space-y-3">
            {visibleSets.map((item) => (
              <li
                key={item.id}
                className="space-y-2 rounded-xl border p-3"
                style={borderStyle}
              >
                {renameId === item.id ? (
                  <div className="flex flex-wrap gap-2">
                    <input
                      className="input min-h-11 flex-1"
                      value={renameValue}
                      maxLength={MAX_NAME_LENGTH}
                      onChange={(event) => setRenameValue(event.target.value)}
                      aria-label="New set name"
                    />
                    <Btn label="Save name" kind="primary" onClick={commitRename} />
                    <Btn label="Cancel" kind="ghost" onClick={() => setRenameId("")} />
                  </div>
                ) : (
                  <div className="font-semibold">
                    {item.starred ? "\u2605 " : ""}
                    {item.name}{" "}
                    <span className="text-sm font-normal opacity-70">({item.tags.length} tags)</span>
                  </div>
                )}
                <p className="break-words text-sm opacity-80" dir="auto">
                  {item.tags.slice(0, 8).join(" ")} {item.tags.length > 8 ? " ..." : ""}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Btn label="Copy" icon={ICON_COPY} kind="primary" onClick={() => copySet(item)} />
                  <Btn label="Edit" icon={ICON_REFRESH} onClick={() => loadSet(item, false)} />
                  <Btn label="Add to box" icon={ICON_PLUS} onClick={() => loadSet(item, true)} />
                  <Btn
                    label={item.starred ? "Unstar" : "Star"}
                    icon={ICON_STAR}
                    kind="ghost"
                    onClick={() => toggleStar(item.id)}
                  />
                  <Btn
                    label="Rename"
                    kind="ghost"
                    onClick={() => {
                      setRenameId(item.id);
                      setRenameValue(item.name);
                    }}
                  />
                  <Btn
                    label="Duplicate"
                    icon={ICON_COPY}
                    kind="ghost"
                    onClick={() => duplicateSet(item)}
                  />
                  <Btn
                    label="Delete"
                    icon={ICON_TRASH}
                    kind="ghost"
                    onClick={() => deleteSet(item)}
                  />
                  <Chip
                    label={selected.includes(item.id) ? "Selected for Mix" : "Select for Mix"}
                    active={selected.includes(item.id)}
                    onClick={() => toggleSelect(item.id)}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {tab === "mix" ? (
        <section className="card space-y-3 p-4">
          <h2 className="text-lg font-semibold">Mix sets</h2>
          <p className="text-sm opacity-80">
            Pick two or more sets and build a fresh group from them. Duplicates are removed. Rotating
            the mix helps you avoid pasting the exact same tags every time.
          </p>
          {sets.length === 0 ? (
            <p className="text-sm opacity-80">Save a few sets first, then come back here.</p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            {sets.map((item) => (
              <Chip
                key={item.id}
                label={item.name}
                active={selected.includes(item.id)}
                onClick={() => toggleSelect(item.id)}
              />
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Btn
              label="Select all"
              kind="ghost"
              onClick={() => setSelected(sets.map((s) => s.id))}
              disabled={sets.length === 0}
            />
            <Btn
              label="Select none"
              kind="ghost"
              onClick={() => setSelected([])}
              disabled={selected.length === 0}
            />
          </div>
          <label className="flex items-center gap-3 text-sm">
            <span className="w-28">Tags to pick</span>
            <input
              type="range"
              min={1}
              max={60}
              className="w-full"
              value={mixCount}
              onChange={(event) => setMixCount(Number(event.target.value))}
            />
            <span className="w-8 text-right font-medium">{mixCount}</span>
          </label>
          <div className="flex flex-wrap gap-2">
            <Chip
              label="Pick at random"
              active={mixRandom}
              onClick={() => setMixRandom(true)}
            />
            <Chip
              label="First tags in order"
              active={!mixRandom}
              onClick={() => setMixRandom(false)}
            />
          </div>
          <p className="text-sm opacity-70">
            {chosen.length} sets selected, {poolSize} unique tags available. The platform limit from
            the Clean tab also applies when it is switched on.
          </p>
          {mixShown.length > 0 ? (
            <div className="flex flex-wrap gap-2" dir="auto">
              {mixShown.map((tag) => (
                <span key={tag} className="chip" style={borderStyle}>
                  {tag}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-sm opacity-80">Select at least one set to see the mix.</p>
          )}
          <div className="flex flex-wrap gap-2">
            <Btn
              label="Regenerate"
              icon={ICON_REFRESH}
              disabled={!mixRandom}
              onClick={() => setMixSeed(Math.floor(Math.random() * 1000000000) + 1)}
            />
            <Btn
              label="Copy mix"
              icon={ICON_COPY}
              kind="primary"
              onClick={() => void copyOut(mixOutput, "Mix")}
            />
            <Btn
              label="Load into box"
              icon={ICON_UP}
              onClick={() => {
                putText(mixShown.join(" "));
                setActiveId("");
                setTab("clean");
                showResult();
              }}
              disabled={mixShown.length === 0}
            />
            <Btn
              label="Save as new set"
              icon={ICON_PLUS}
              onClick={() => saveNew(mixShown, "Mix")}
              disabled={mixShown.length === 0}
            />
          </div>
        </section>
      ) : null}

      {tab === "backup" ? (
        <section className="card space-y-4 p-4">
          <h2 className="text-lg font-semibold">Backup and restore</h2>
          <p className="text-sm opacity-80">
            Your sets live only in this browser. Clearing site data, switching browser or changing
            phone removes them, so download a backup now and then.
          </p>
          <div className="flex flex-wrap gap-2">
            <Btn
              label="Download backup (.json)"
              icon={ICON_DOWN}
              kind="primary"
              onClick={downloadBackup}
            />
            <Btn
              label="Download readable (.txt)"
              icon={ICON_DOWN}
              onClick={() =>
                downloadText("hashtag-sets.txt", sets.length > 0 ? buildSetsText(sets) : "")
              }
            />
            <Btn
              label="Copy backup text"
              icon={ICON_COPY}
              onClick={() => void copyOut(sets.length > 0 ? buildBackupJson(sets) : "", "Backup")}
            />
          </div>
          <div className="space-y-2">
            <div className="text-sm font-medium">Restore from a backup</div>
            <textarea
              className="input min-h-32 w-full"
              rows={5}
              spellCheck={false}
              value={importText}
              onChange={(event) => setImportText(event.target.value)}
              placeholder="Paste backup text here, or open a backup file."
              aria-label="Backup text to restore"
            />
            <div className="flex flex-wrap gap-2">
              <label className={BTN + " btn-secondary cursor-pointer"}>
                <Svg d={ICON_UP} />
                <span>Open backup file</span>
                <input
                  key={fileKey}
                  type="file"
                  accept=".json,.txt,application/json,text/plain"
                  className="sr-only"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void openFile(file, "backup");
                    setFileKey((k) => k + 1);
                  }}
                />
              </label>
              <Btn
                label="Merge into my sets"
                icon={ICON_PLUS}
                kind="primary"
                onClick={() => doImport("merge")}
              />
              <Btn
                label={armed === "replace" ? "Tap again to replace" : "Replace all my sets"}
                icon={ICON_REFRESH}
                onClick={() => doImport("replace")}
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Btn
              label={armed === "delete" ? "Tap again to delete" : "Delete all sets"}
              icon={ICON_TRASH}
              kind="ghost"
              onClick={deleteAll}
              disabled={sets.length === 0}
            />
            <Btn
              label="Reset options"
              icon={ICON_REFRESH}
              kind="ghost"
              onClick={() => setSettings(DEFAULT_SETTINGS)}
            />
          </div>
        </section>
      ) : null}

      <section className="card space-y-2 p-4 text-sm">
        <h2 className="text-base font-semibold">What this tool can do, and its limits</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Cleans lists of up to 200,000 characters, or a .txt, .csv or .md file up to 1 MB.</li>
          <li>Keeps up to 200 sets with 500 tags each. A single tag can be 100 characters long.</li>
          <li>
            Sets and options are saved in this browser only and are never uploaded. Pasted text is
            not remembered.
          </li>
          <li>
            Platform limits are common guidance, not official rules. Apps change them, so check the
            app.
          </li>
          <li>It does not post for you, find trending tags or measure reach.</li>
          <li>
            Emoji and punctuation are removed from tags. Letters in any script, such as Urdu or
            Arabic, are kept.
          </li>
        </ul>
      </section>
    </div>
  );
}
