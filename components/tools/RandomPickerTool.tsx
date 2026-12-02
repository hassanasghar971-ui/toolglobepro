"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, DragEvent, ReactNode } from "react";
import {
  MAX_COINS,
  MAX_FILE_BYTES,
  MAX_PICK,
  MAX_WHEEL,
  EMPTY_DICE,
  diceText,
  flipCoins,
  generateNumbers,
  listToCsv,
  numberStats,
  parseIntSafe,
  parseList,
  pickItems,
  randomBelow,
  randomFloat,
  removeOnce,
  rollNotation,
  shuffle,
  splitTeams,
  teamsToCsv,
  teamsToText,
} from "../../lib/random-picker-engine";
import type { DiceOutcome } from "../../lib/random-picker-engine";

const STORAGE_KEY = "tgp-random-picker-settings";

const ICON_COPY = "M9 9h11v11H9z M15 5V4H4v11h1";
const ICON_DOWNLOAD = "M12 3v12 M7 10l5 5 5-5 M4 20h16";
const ICON_SHARE = "M4 12v7h16v-7 M12 3v13 M8 7l4-4 4 4";
const ICON_RESET = "M3 12a9 9 0 1 0 3-6.7 M3 4v5h5";
const ICON_PASTE = "M9 4h6v3H9z M7 5H5v16h14V5h-2";
const ICON_UPLOAD = "M12 16V4 M7 9l5-5 5 5 M4 20h16";
const ICON_SHUFFLE = "M3 7h4l10 10h4 M3 17h4l3-3 M14 10l3-3h4 M18 4l3 3-3 3 M18 14l3 3-3 3";
const ICON_SORT = "M4 6h12 M4 12h8 M4 18h4 M18 8v10 M15 15l3 3 3-3";
const ICON_TRASH = "M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13";
const ICON_SPARK = "M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z";
const ICON_DICE = "M4 4h16v16H4z M9 9h.01 M15 9h.01 M9 15h.01 M15 15h.01 M12 12h.01";

const btn = "btn-secondary inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };

const TABS = [
  { id: "picker", label: "Name picker" },
  { id: "wheel", label: "Spin wheel" },
  { id: "teams", label: "Team maker" },
  { id: "numbers", label: "Random numbers" },
  { id: "dice", label: "Dice and coin" },
] as const;

const TAB_IDS: string[] = TABS.map((t) => t.id);
const LIST_TABS: string[] = ["picker", "wheel", "teams"];
const EXAMPLE_LIST = "Ali\nSara\nJohn\nMaria\nChen\nPriya\nOmar\nEmma\nLiam\nFatima";

const TEAM_MODES = [
  { id: "teams", label: "Number of teams" },
  { id: "size", label: "People per team" },
] as const;

const SORTS = [
  { id: "none", label: "As drawn" },
  { id: "asc", label: "Low to high" },
  { id: "desc", label: "High to low" },
] as const;

interface NumberPreset {
  label: string;
  min: string;
  max: string;
  count: string;
  unique: boolean;
  decimals: string;
}

const NUMBER_PRESETS: NumberPreset[] = [
  { label: "1 to 10", min: "1", max: "10", count: "1", unique: false, decimals: "0" },
  { label: "1 to 100", min: "1", max: "100", count: "1", unique: false, decimals: "0" },
  { label: "1 to 1,000", min: "1", max: "1000", count: "1", unique: false, decimals: "0" },
  { label: "Lottery 6 of 49", min: "1", max: "49", count: "6", unique: true, decimals: "0" },
  { label: "0 or 1", min: "0", max: "1", count: "1", unique: false, decimals: "0" },
  { label: "Decimals 0 to 1", min: "0", max: "1", count: "5", unique: false, decimals: "4" },
];

const DICE_QUICK: string[] = ["d4", "d6", "d8", "d10", "d12", "d20", "d100", "2d6", "3d6", "4d6"];

function Svg(props: { d: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={props.d} />
    </svg>
  );
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (error) {
    void error;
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
  } catch (error) {
    void error;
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

function saveText(filename: string, text: string) {
  saveBlob(filename, new Blob([text], { type: "text/plain;charset=utf-8" }));
}

function saveCsv(filename: string, csv: string) {
  saveBlob(filename, new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
}

function stamp() {
  return new Date().toISOString().slice(0, 10);
}

function reducedMotion() {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function str(value: unknown, fallback: string): string {
  return typeof value === "string" ? value : fallback;
}

function bool(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function polar(cx: number, cy: number, r: number, deg: number) {
  const rad = (deg * Math.PI) / 180;
  return { x: cx + r * Math.sin(rad), y: cy - r * Math.cos(rad) };
}

function slicePath(index: number, total: number) {
  const slice = 360 / total;
  const a = polar(150, 150, 146, index * slice);
  const b = polar(150, 150, 146, (index + 1) * slice);
  const large = slice > 180 ? 1 : 0;
  return "M150 150 L" + a.x.toFixed(2) + " " + a.y.toFixed(2) + " A146 146 0 " + String(large) + " 1 " + b.x.toFixed(2) + " " + b.y.toFixed(2) + " Z";
}

function Field(props: { label: string; children: ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="block mb-1 font-medium">{props.label}</span>
      {props.children}
    </label>
  );
}

function Check(props: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
      <input type="checkbox" checked={props.checked} onChange={(e) => props.onChange(e.target.checked)} />
      {props.label}
    </label>
  );
}

interface ActionsProps {
  text: string;
  csv: string;
  name: string;
  canShare: boolean;
  onFlash: (message: string, bad?: boolean) => void;
}

function ResultActions(props: ActionsProps) {
  const { text, csv, name, canShare, onFlash } = props;
  const empty = text === "";
  async function doCopy() {
    const ok = await copyText(text);
    onFlash(ok ? "Copied to clipboard." : "Copy failed. Select the text and copy it manually.", !ok);
  }
  async function doShare() {
    try {
      await navigator.share({ title: "ToolGlobe Pro", text });
    } catch (error) {
      void error;
    }
  }
  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" className={btn} style={borderStyle} disabled={empty} onClick={doCopy}>
        <Svg d={ICON_COPY} /> Copy
      </button>
      <button type="button" className={btn} style={borderStyle} disabled={empty} onClick={() => saveText(name + "-" + stamp() + ".txt", text)}>
        <Svg d={ICON_DOWNLOAD} /> .txt
      </button>
      <button type="button" className={btn} style={borderStyle} disabled={empty} onClick={() => saveCsv(name + "-" + stamp() + ".csv", csv)}>
        <Svg d={ICON_DOWNLOAD} /> CSV
      </button>
      {canShare ? (
        <button type="button" className={btn} style={borderStyle} disabled={empty} onClick={doShare}>
          <Svg d={ICON_SHARE} /> Share
        </button>
      ) : null}
    </div>
  );
}

export default function RandomPickerTool() {
  const [tab, setTab] = useState("picker");
  const [loaded, setLoaded] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeBad, setNoticeBad] = useState(false);

  const [listText, setListText] = useState("");
  const [commas, setCommas] = useState(false);
  const [dedupe, setDedupe] = useState(false);

  const [pickCount, setPickCount] = useState("1");
  const [noRepeat, setNoRepeat] = useState(true);
  const [removePicked, setRemovePicked] = useState(false);
  const [picks, setPicks] = useState<string[]>([]);
  const [rolling, setRolling] = useState(false);
  const [rollText, setRollText] = useState("");
  const [history, setHistory] = useState<string[]>([]);

  const [wheelRot, setWheelRot] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [instant, setInstant] = useState(false);
  const [winner, setWinner] = useState("");

  const [teamMode, setTeamMode] = useState("teams");
  const [teamN, setTeamN] = useState("2");
  const [teams, setTeams] = useState<string[][]>([]);

  const [nMin, setNMin] = useState("1");
  const [nMax, setNMax] = useState("100");
  const [nCount, setNCount] = useState("1");
  const [nUnique, setNUnique] = useState(false);
  const [nDec, setNDec] = useState("0");
  const [nSort, setNSort] = useState("none");
  const [numResult, setNumResult] = useState<string[]>([]);
  const [numDec, setNumDec] = useState(0);
  const [numError, setNumError] = useState("");

  const [diceNote, setDiceNote] = useState("2d6");
  const [dice, setDice] = useState<DiceOutcome>(EMPTY_DICE);
  const [diceLog, setDiceLog] = useState<string[]>([]);
  const [coinCount, setCoinCount] = useState("1");
  const [coins, setCoins] = useState<string[]>([]);

  const rollInt = useRef(0);
  const rollEnd = useRef(0);
  const spinEnd = useRef(0);
  const noticeTimer = useRef(0);
  const fileRef = useRef<HTMLInputElement>(null);

  const parsed = useMemo(() => parseList(listText, dedupe, commas), [listText, dedupe, commas]);
  const items = parsed.items;
  const wheelItems = useMemo(() => items.slice(0, MAX_WHEEL), [items]);
  const slices = useMemo(
    () =>
      wheelItems.map((label, i) => ({
        path: slicePath(i, wheelItems.length),
        color: "hsl(" + String(Math.round((i * 137.5) % 360)) + ", 65%, 48%)",
        label,
        angle: (i + 0.5) * (360 / wheelItems.length),
      })),
    [wheelItems],
  );
  const stats = useMemo(() => numberStats(numResult, numDec), [numResult, numDec]);

  useEffect(() => {
    setCanShare(typeof navigator !== "undefined" && "share" in navigator);
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw !== null) {
        const s = JSON.parse(raw) as Record<string, unknown>;
        const savedTab = str(s.tab, "picker");
        setTab(TAB_IDS.includes(savedTab) ? savedTab : "picker");
        setCommas(bool(s.commas, false));
        setDedupe(bool(s.dedupe, false));
        setPickCount(str(s.pickCount, "1"));
        setNoRepeat(bool(s.noRepeat, true));
        setRemovePicked(bool(s.removePicked, false));
        const savedMode = str(s.teamMode, "teams");
        setTeamMode(savedMode === "size" ? "size" : "teams");
        setTeamN(str(s.teamN, "2"));
        setNMin(str(s.nMin, "1"));
        setNMax(str(s.nMax, "100"));
        setNCount(str(s.nCount, "1"));
        setNUnique(bool(s.nUnique, false));
        setNDec(str(s.nDec, "0"));
        const savedSort = str(s.nSort, "none");
        setNSort(savedSort === "asc" ? "asc" : savedSort === "desc" ? "desc" : "none");
        setDiceNote(str(s.diceNote, "2d6"));
        setCoinCount(str(s.coinCount, "1"));
      }
    } catch (error) {
      void error;
    }
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ tab, commas, dedupe, pickCount, noRepeat, removePicked, teamMode, teamN, nMin, nMax, nCount, nUnique, nDec, nSort, diceNote, coinCount }),
      );
    } catch (error) {
      void error;
    }
    return undefined;
  }, [loaded, tab, commas, dedupe, pickCount, noRepeat, removePicked, teamMode, teamN, nMin, nMax, nCount, nUnique, nDec, nSort, diceNote, coinCount]);

  useEffect(() => {
    return () => {
      window.clearInterval(rollInt.current);
      window.clearTimeout(rollEnd.current);
      window.clearTimeout(spinEnd.current);
      window.clearTimeout(noticeTimer.current);
    };
  }, []);

  function flash(message: string, bad?: boolean) {
    setNotice(message);
    setNoticeBad(bad === true);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 3500);
  }

  function joinItems(list: string[]) {
    return list.join(commas ? ", " : "\n");
  }

  function pushHistory(entries: string[]) {
    setHistory((prev) => entries.concat(prev).slice(0, 50));
  }

  function stopRolling() {
    window.clearInterval(rollInt.current);
    window.clearTimeout(rollEnd.current);
    setRolling(false);
  }

  async function readListFile(file: File) {
    if (file.size > MAX_FILE_BYTES) {
      flash("That file is larger than 1 MB.", true);
      return;
    }
    try {
      const text = await file.text();
      setListText(text);
      flash("File loaded.");
    } catch (error) {
      void error;
      flash("Could not read that file.", true);
    }
  }

  async function onImport(e: ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const files = input.files;
    const file = files !== null && files.length > 0 ? files.item(0) : null;
    if (file !== null) await readListFile(file);
    input.value = "";
  }

  function onDrop(e: DragEvent<HTMLTextAreaElement>) {
    e.preventDefault();
    const file = e.dataTransfer.files.item(0);
    if (file !== null) void readListFile(file);
  }

  async function pasteList() {
    try {
      const text = await navigator.clipboard.readText();
      setListText(text);
      flash("Pasted from clipboard.");
    } catch (error) {
      void error;
      flash("Paste is blocked here. Long-press the box and paste manually.", true);
    }
  }

  async function copyList() {
    const ok = await copyText(joinItems(items));
    flash(ok ? "List copied." : "Copy failed.", !ok);
  }

  function doPick() {
    if (items.length === 0) {
      flash("Add at least one name first.", true);
      return;
    }
    const n = parseIntSafe(pickCount);
    if (Number.isNaN(n) || n < 1 || n > MAX_PICK) {
      flash("How many to pick must be between 1 and 1,000.", true);
      return;
    }
    if (noRepeat && n > items.length) {
      flash("You asked for " + String(n) + " names but the list has only " + String(items.length) + ".", true);
      return;
    }
    const chosen = pickItems(items, n, noRepeat);
    stopRolling();
    const finish = () => {
      setRolling(false);
      setPicks(chosen);
      pushHistory(chosen);
      if (removePicked) setListText(joinItems(removeOnce(items, chosen)));
    };
    if (reducedMotion()) {
      finish();
      return;
    }
    setRolling(true);
    rollInt.current = window.setInterval(() => {
      setRollText(items[randomBelow(items.length)] ?? "");
    }, 70);
    rollEnd.current = window.setTimeout(() => {
      window.clearInterval(rollInt.current);
      finish();
    }, 900);
  }

  function spin() {
    if (spinning) return;
    if (wheelItems.length < 2) {
      flash("Add at least 2 entries to spin the wheel.", true);
      return;
    }
    const total = wheelItems.length;
    const index = randomBelow(total);
    const slice = 360 / total;
    const offset = (randomFloat() - 0.5) * slice * 0.7;
    const target = 0 - (index * slice + slice / 2 + offset);
    const delta = (((target - wheelRot) % 360) + 360) % 360;
    const extra = 360 * (5 + randomBelow(3));
    const quick = reducedMotion();
    const chosen = wheelItems[index] ?? "";
    window.clearTimeout(spinEnd.current);
    setWinner("");
    setInstant(quick);
    setSpinning(true);
    setWheelRot(wheelRot + extra + delta);
    const finish = () => {
      setSpinning(false);
      setWinner(chosen);
      pushHistory([chosen]);
    };
    if (quick) {
      finish();
      return;
    }
    spinEnd.current = window.setTimeout(finish, 4600);
  }

  function removeWinner() {
    if (winner === "") return;
    setListText(joinItems(removeOnce(items, [winner])));
    setWinner("");
    flash("Removed from the list.");
  }

  function makeTeams() {
    const n = parseIntSafe(teamN);
    if (items.length < 2) {
      flash("Add at least 2 names to make teams.", true);
      return;
    }
    if (teamMode === "teams") {
      if (Number.isNaN(n) || n < 2 || n > items.length) {
        flash("Number of teams must be between 2 and " + String(items.length) + ".", true);
        return;
      }
    } else if (Number.isNaN(n) || n < 1 || n >= items.length) {
      flash("People per team must be between 1 and " + String(items.length - 1) + ".", true);
      return;
    }
    setTeams(splitTeams(items, teamMode, n));
  }

  function makeNumbers() {
    const out = generateNumbers({ min: nMin, max: nMax, count: nCount, unique: nUnique, decimals: nDec, sort: nSort });
    if (out.error !== "") {
      setNumError(out.error);
      setNumResult([]);
      return;
    }
    setNumError("");
    setNumResult(out.values);
    setNumDec(parseIntSafe(nDec));
  }

  function applyPreset(p: NumberPreset) {
    setNMin(p.min);
    setNMax(p.max);
    setNCount(p.count);
    setNUnique(p.unique);
    setNDec(p.decimals);
  }

  function rollDice(note: string) {
    const out = rollNotation(note);
    if (out.error !== "") {
      flash(out.error, true);
      return;
    }
    setDice(out);
    setDiceLog((prev) => [diceText(out)].concat(prev).slice(0, 30));
  }

  function flip() {
    const n = parseIntSafe(coinCount);
    if (Number.isNaN(n) || n < 1 || n > MAX_COINS) {
      flash("Flip between 1 and 1,000 coins.", true);
      return;
    }
    setCoins(flipCoins(n));
  }

  function resetAll() {
    window.clearInterval(rollInt.current);
    window.clearTimeout(rollEnd.current);
    window.clearTimeout(spinEnd.current);
    setListText("");
    setCommas(false);
    setDedupe(false);
    setPickCount("1");
    setNoRepeat(true);
    setRemovePicked(false);
    setPicks([]);
    setRolling(false);
    setHistory([]);
    setWheelRot(0);
    setSpinning(false);
    setWinner("");
    setTeamMode("teams");
    setTeamN("2");
    setTeams([]);
    setNMin("1");
    setNMax("100");
    setNCount("1");
    setNUnique(false);
    setNDec("0");
    setNSort("none");
    setNumResult([]);
    setNumError("");
    setDiceNote("2d6");
    setDice(EMPTY_DICE);
    setDiceLog([]);
    setCoinCount("1");
    setCoins([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      void error;
    }
    flash("Everything was reset.");
  }

  const heads = coins.filter((c) => c === "Heads").length;
  const tails = coins.length - heads;
  const coinText = coins.length > 0 ? "Heads: " + String(heads) + ", Tails: " + String(tails) + "\n" + coins.join(", ") : "";
  const fontSize = wheelItems.length <= 10 ? 15 : wheelItems.length <= 20 ? 12 : 9;
  const maxLabel = wheelItems.length <= 10 ? 20 : wheelItems.length <= 20 ? 16 : 12;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Choose a mode">
        {TABS.map((t) => (
          <button key={t.id} type="button" className="chip" aria-pressed={tab === t.id} style={tab === t.id ? activeStyle : borderStyle} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      <p role="status" aria-live="polite" className={"text-sm min-h-5 " + (noticeBad ? "text-red-600" : "text-green-600")}>
        {notice}
      </p>

      {LIST_TABS.includes(tab) ? (
        <div className="card space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <label htmlFor="rp-list" className="font-semibold">
              Your list
            </label>
            <span className="text-sm opacity-70">{items.length} entries</span>
          </div>
          <textarea
            id="rp-list"
            className="input w-full"
            rows={8}
            spellCheck={false}
            value={listText}
            placeholder="Type or paste names here, one per line. You can also drop a .txt or .csv file on this box."
            onChange={(e) => setListText(e.target.value)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={onDrop}
          />
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btn} style={borderStyle} onClick={() => setListText(EXAMPLE_LIST)}>
              <Svg d={ICON_SPARK} /> Load example
            </button>
            <button type="button" className={btn} style={borderStyle} onClick={pasteList}>
              <Svg d={ICON_PASTE} /> Paste
            </button>
            <button type="button" className={btn} style={borderStyle} onClick={() => fileRef.current?.click()}>
              <Svg d={ICON_UPLOAD} /> Import file
            </button>
            <button type="button" className={btn} style={borderStyle} disabled={items.length < 2} onClick={() => setListText(joinItems(shuffle(items)))}>
              <Svg d={ICON_SHUFFLE} /> Shuffle list
            </button>
            <button type="button" className={btn} style={borderStyle} disabled={items.length < 2} onClick={() => setListText(joinItems(items.slice().sort((a, b) => a.localeCompare(b))))}>
              <Svg d={ICON_SORT} /> Sort A to Z
            </button>
            <button type="button" className={btn} style={borderStyle} disabled={items.length === 0} onClick={copyList}>
              <Svg d={ICON_COPY} /> Copy list
            </button>
            <button type="button" className={btn} style={borderStyle} disabled={items.length === 0} onClick={() => saveText("list-" + stamp() + ".txt", items.join("\n"))}>
              <Svg d={ICON_DOWNLOAD} /> List .txt
            </button>
            <button type="button" className={btn} style={borderStyle} disabled={listText === ""} onClick={() => setListText("")}>
              <Svg d={ICON_TRASH} /> Clear
            </button>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <Check label="Also split on commas and semicolons" checked={commas} onChange={setCommas} />
            <Check label="Remove duplicates (ignore case)" checked={dedupe} onChange={setDedupe} />
          </div>
          {parsed.removed > 0 ? <p className="text-sm opacity-80">{parsed.removed} duplicate entries ignored.</p> : null}
          {parsed.truncated ? <p className="text-sm text-red-600">Only the first 5,000 entries are used.</p> : null}
          {parsed.tooLong ? <p className="text-sm text-red-600">The list is longer than 300,000 characters, so the rest was ignored.</p> : null}
          <input ref={fileRef} type="file" accept=".txt,.csv,text/plain,text/csv" className="hidden" onChange={onImport} />
        </div>
      ) : null}

      {tab === "picker" ? (
        <div className="card space-y-4">
          <div className="flex flex-wrap items-end gap-4">
            <Field label="How many names to pick">
              <input className="input w-32" inputMode="numeric" value={pickCount} onChange={(e) => setPickCount(e.target.value)} />
            </Field>
            <Check label="No repeats" checked={noRepeat} onChange={setNoRepeat} />
            <Check label="Remove picked names from the list" checked={removePicked} onChange={setRemovePicked} />
            <button type="button" className="btn-primary inline-flex items-center gap-2" onClick={doPick} disabled={rolling}>
              <Svg d={ICON_DICE} /> Pick
            </button>
          </div>
          <div className="rounded-xl border p-4 text-center" style={borderStyle} aria-live="polite">
            {rolling ? (
              <p className="text-3xl font-bold break-words">{rollText}</p>
            ) : picks.length === 1 ? (
              <p className="text-3xl font-bold break-words">{picks[0]}</p>
            ) : picks.length > 1 ? (
              <ol className="list-decimal text-left pl-6 space-y-1 overflow-auto" style={{ maxHeight: 260 }}>
                {picks.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ol>
            ) : (
              <p className="opacity-70">Add your list, then press Pick.</p>
            )}
          </div>
          <ResultActions text={picks.join("\n")} csv={listToCsv("Pick", picks)} name="picks" canShare={canShare} onFlash={flash} />
        </div>
      ) : null}

      {tab === "wheel" ? (
        <div className="card space-y-4">
          <div className="relative mx-auto" style={{ width: "100%", maxWidth: 360 }}>
            <svg width="28" height="34" viewBox="0 0 28 34" style={{ position: "absolute", top: -6, left: "50%", marginLeft: -14, zIndex: 2 }} aria-hidden="true">
              <polygon points="0,0 28,0 14,34" fill="#ef4444" stroke="#ffffff" strokeWidth="2" />
            </svg>
            <div style={{ transform: "rotate(" + String(wheelRot) + "deg)", transition: spinning && !instant ? "transform 4.5s cubic-bezier(0.12, 0.7, 0.1, 1)" : "none" }}>
              <svg viewBox="0 0 300 300" width="100%" role="img" aria-label="Spin wheel">
                {wheelItems.length === 0 ? <circle cx="150" cy="150" r="146" fill="rgba(128,128,128,0.25)" /> : null}
                {wheelItems.length === 1 ? <circle cx="150" cy="150" r="146" fill="hsl(150, 65%, 48%)" /> : null}
                {wheelItems.length === 1 ? (
                  <text x="150" y="150" textAnchor="middle" dominantBaseline="central" fontSize="18" fill="#ffffff" style={{ fontWeight: 700 }}>
                    {wheelItems[0]}
                  </text>
                ) : null}
                {wheelItems.length > 1
                  ? slices.map((s, i) => (
                      <g key={i}>
                        <path d={s.path} fill={s.color} stroke="#ffffff" strokeWidth="1" />
                        <g transform={"rotate(" + String(s.angle - 90) + " 150 150)"}>
                          <text x="140" y="150" textAnchor="end" dominantBaseline="central" fontSize={fontSize} fill="#ffffff" stroke="rgba(0,0,0,0.45)" strokeWidth="2" paintOrder="stroke" style={{ fontWeight: 700 }}>
                            {s.label.length > maxLabel ? s.label.slice(0, maxLabel - 1) + "..." : s.label}
                          </text>
                        </g>
                      </g>
                    ))
                  : null}
                <circle cx="150" cy="150" r="12" fill="#ffffff" stroke="rgba(0,0,0,0.3)" />
              </svg>
            </div>
          </div>
          {items.length > MAX_WHEEL ? <p className="text-sm text-center opacity-80">The wheel shows the first 40 entries. Use Name picker for the full list.</p> : null}
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" className="btn-primary inline-flex items-center gap-2" onClick={spin} disabled={spinning}>
              <Svg d={ICON_RESET} /> {spinning ? "Spinning..." : "Spin the wheel"}
            </button>
            <button type="button" className={btn} style={borderStyle} disabled={winner === ""} onClick={removeWinner}>
              <Svg d={ICON_TRASH} /> Remove winner from list
            </button>
          </div>
          <div className="rounded-xl border p-4 text-center" style={borderStyle} aria-live="polite">
            {winner !== "" ? <p className="text-3xl font-bold break-words">{winner}</p> : <p className="opacity-70">{spinning ? "Good luck..." : "The winner appears here."}</p>}
          </div>
          <div className="flex justify-center">
            <ResultActions text={winner} csv={listToCsv("Winner", winner === "" ? [] : [winner])} name="winner" canShare={canShare} onFlash={flash} />
          </div>
        </div>
      ) : null}

      {tab === "picker" || tab === "wheel" ? (
        history.length > 0 ? (
          <div className="card space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="font-semibold">History (newest first)</h2>
              <button type="button" className={btn} style={borderStyle} onClick={() => setHistory([])}>
                <Svg d={ICON_TRASH} /> Clear history
              </button>
            </div>
            <ol className="list-decimal pl-6 space-y-1 overflow-auto text-sm" style={{ maxHeight: 180 }}>
              {history.map((h, i) => (
                <li key={i}>{h}</li>
              ))}
            </ol>
            <ResultActions text={history.join("\n")} csv={listToCsv("Result", history)} name="history" canShare={canShare} onFlash={flash} />
          </div>
        ) : null
      ) : null}

      {tab === "teams" ? (
        <div className="card space-y-4">
          <div className="flex flex-wrap gap-2" role="group" aria-label="How to split">
            {TEAM_MODES.map((m) => (
              <button key={m.id} type="button" className="chip" aria-pressed={teamMode === m.id} style={teamMode === m.id ? activeStyle : borderStyle} onClick={() => setTeamMode(m.id)}>
                {m.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-end gap-4">
            <Field label={teamMode === "teams" ? "Number of teams" : "People per team"}>
              <input className="input w-32" inputMode="numeric" value={teamN} onChange={(e) => setTeamN(e.target.value)} />
            </Field>
            <button type="button" className="btn-primary inline-flex items-center gap-2" onClick={makeTeams}>
              <Svg d={ICON_SHUFFLE} /> Make teams
            </button>
          </div>
          <p className="text-sm opacity-80">Teams are balanced, so their sizes never differ by more than one person.</p>
          {teams.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {teams.map((t, i) => (
                <div key={i} className="rounded-xl border p-3 space-y-2" style={borderStyle}>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold">
                      Team {i + 1} ({t.length})
                    </h3>
                    <button
                      type="button"
                      className="btn-ghost inline-flex items-center gap-1 text-sm"
                      onClick={async () => {
                        const ok = await copyText(t.join("\n"));
                        flash(ok ? "Team " + String(i + 1) + " copied." : "Copy failed.", !ok);
                      }}
                    >
                      <Svg d={ICON_COPY} /> Copy
                    </button>
                  </div>
                  <ul className="list-disc pl-5 text-sm space-y-0.5">
                    {t.map((m, k) => (
                      <li key={k}>{m}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ) : null}
          <ResultActions text={teamsToText(teams)} csv={teamsToCsv(teams)} name="teams" canShare={canShare} onFlash={flash} />
        </div>
      ) : null}

      {tab === "numbers" ? (
        <div className="card space-y-4">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Presets">
            {NUMBER_PRESETS.map((p) => (
              <button key={p.label} type="button" className="chip" style={borderStyle} onClick={() => applyPreset(p)}>
                {p.label}
              </button>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-4">
            <Field label="Minimum">
              <input className="input w-full" inputMode="decimal" value={nMin} onChange={(e) => setNMin(e.target.value)} />
            </Field>
            <Field label="Maximum">
              <input className="input w-full" inputMode="decimal" value={nMax} onChange={(e) => setNMax(e.target.value)} />
            </Field>
            <Field label="How many">
              <input className="input w-full" inputMode="numeric" value={nCount} onChange={(e) => setNCount(e.target.value)} />
            </Field>
            <Field label="Decimal places">
              <input className="input w-full" inputMode="numeric" value={nDec} onChange={(e) => setNDec(e.target.value)} />
            </Field>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Check label="Unique numbers only" checked={nUnique} onChange={setNUnique} />
            {SORTS.map((s) => (
              <button key={s.id} type="button" className="chip" aria-pressed={nSort === s.id} style={nSort === s.id ? activeStyle : borderStyle} onClick={() => setNSort(s.id)}>
                {s.label}
              </button>
            ))}
            <button type="button" className="btn-primary inline-flex items-center gap-2" onClick={makeNumbers}>
              <Svg d={ICON_DICE} /> Generate
            </button>
          </div>
          {numError !== "" ? <p className="text-sm text-red-600">{numError}</p> : null}
          {numResult.length > 0 ? (
            <div className="space-y-3">
              <div className="rounded-xl border p-3 font-mono break-words overflow-auto" style={{ ...borderStyle, maxHeight: 240 }}>
                {numResult.join(", ")}
              </div>
              <p className="text-sm opacity-80">
                Count {stats.count} - Sum {stats.sum} - Average {stats.average} - Min {stats.min} - Max {stats.max}
              </p>
              <div className="flex flex-wrap gap-2">
                <ResultActions text={numResult.join(", ")} csv={listToCsv("Number", numResult, true)} name="numbers" canShare={canShare} onFlash={flash} />
                <button
                  type="button"
                  className={btn}
                  style={borderStyle}
                  onClick={async () => {
                    const ok = await copyText(numResult.join("\n"));
                    flash(ok ? "Copied, one per line." : "Copy failed.", !ok);
                  }}
                >
                  <Svg d={ICON_COPY} /> Copy one per line
                </button>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {tab === "dice" ? (
        <div className="space-y-5">
          <div className="card space-y-4">
            <h2 className="font-semibold">Dice roller</h2>
            <div className="flex flex-wrap items-end gap-3">
              <Field label="Notation (d20, 2d6, 3d8+2)">
                <input
                  className="input w-48"
                  value={diceNote}
                  onChange={(e) => setDiceNote(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") rollDice(diceNote);
                  }}
                />
              </Field>
              <button type="button" className="btn-primary inline-flex items-center gap-2" onClick={() => rollDice(diceNote)}>
                <Svg d={ICON_DICE} /> Roll
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {DICE_QUICK.map((q) => (
                <button
                  key={q}
                  type="button"
                  className="chip"
                  style={borderStyle}
                  onClick={() => {
                    setDiceNote(q);
                    rollDice(q);
                  }}
                >
                  {q}
                </button>
              ))}
            </div>
            <div className="rounded-xl border p-4 text-center" style={borderStyle} aria-live="polite">
              {dice.rolls.length > 0 ? (
                <div className="space-y-1">
                  <p className="text-4xl font-bold">{dice.total}</p>
                  <p className="text-sm opacity-80 break-words">{diceText(dice)}</p>
                </div>
              ) : (
                <p className="opacity-70">Press Roll to throw the dice.</p>
              )}
            </div>
            <ResultActions text={dice.rolls.length > 0 ? diceText(dice) : ""} csv={listToCsv("Roll", dice.rolls.map((r) => String(r)), true)} name="dice" canShare={canShare} onFlash={flash} />
            {diceLog.length > 0 ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="font-medium text-sm">Roll log</h3>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="btn-ghost inline-flex items-center gap-1 text-sm"
                      onClick={async () => {
                        const ok = await copyText(diceLog.join("\n"));
                        flash(ok ? "Log copied." : "Copy failed.", !ok);
                      }}
                    >
                      <Svg d={ICON_COPY} /> Copy log
                    </button>
                    <button type="button" className="btn-ghost inline-flex items-center gap-1 text-sm" onClick={() => setDiceLog([])}>
                      <Svg d={ICON_TRASH} /> Clear
                    </button>
                  </div>
                </div>
                <ol className="list-decimal pl-6 space-y-0.5 text-sm overflow-auto" style={{ maxHeight: 160 }}>
                  {diceLog.map((l, i) => (
                    <li key={i} className="break-words">
                      {l}
                    </li>
                  ))}
                </ol>
              </div>
            ) : null}
          </div>

          <div className="card space-y-4">
            <h2 className="font-semibold">Coin flip</h2>
            <div className="flex flex-wrap items-end gap-3">
              <Field label="How many coins">
                <input className="input w-32" inputMode="numeric" value={coinCount} onChange={(e) => setCoinCount(e.target.value)} />
              </Field>
              <button type="button" className="btn-primary inline-flex items-center gap-2" onClick={flip}>
                <Svg d={ICON_RESET} /> Flip
              </button>
            </div>
            <div className="rounded-xl border p-4 text-center" style={borderStyle} aria-live="polite">
              {coins.length === 1 ? (
                <p className="text-4xl font-bold">{coins[0]}</p>
              ) : coins.length > 1 ? (
                <div className="space-y-1">
                  <p className="text-2xl font-bold">
                    Heads {heads} - Tails {tails}
                  </p>
                  <p className="text-sm opacity-80 break-words">{coins.length <= 40 ? coins.join(", ") : "First 40: " + coins.slice(0, 40).join(", ")}</p>
                </div>
              ) : (
                <p className="opacity-70">Press Flip to toss.</p>
              )}
            </div>
            <ResultActions text={coinText} csv={listToCsv("Result", coins)} name="coin-flips" canShare={canShare} onFlash={flash} />
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs opacity-70">Randomness comes from your browser's crypto.getRandomValues. Lists are not uploaded or saved.</p>
        <button type="button" className={btn} style={borderStyle} onClick={resetAll}>
          <Svg d={ICON_RESET} /> Reset all
        </button>
      </div>
    </div>
  );
}
