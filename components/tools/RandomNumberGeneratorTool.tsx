"use client";

import { useEffect, useRef, useState } from "react";
import {
  EMPTY_COIN,
  EMPTY_DICE,
  EMPTY_LOTTERY,
  EMPTY_NUMBERS,
  MAX_COUNT,
  convertDigits,
  defaultSettings,
  drawLottery,
  flipCoins,
  loadSettings,
  lotteryOdds,
  parseWhole,
  rangeSize,
  rollDice,
  runNumbers,
  saveSettings,
} from "../../lib/random-number-engine";
import type { CoinRun, DiceRun, LotteryRun, NumberRun, RandomSettings } from "../../lib/random-number-engine";
import { RANDOM_TEXT } from "../../lib/random-number-text";

const T = RANDOM_TEXT;
const MAX_HISTORY = 20;
const BTN =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const BONUS = { borderColor: "rgba(59,130,246,0.8)", background: "rgba(59,130,246,0.15)" };
const DROPPED = { borderColor: "rgba(128,128,128,0.35)", opacity: 0.45, textDecoration: "line-through" };
const BAR = { background: "rgba(128,128,128,0.2)", backdropFilter: "blur(10px)" };

interface HistoryItem {
  id: number;
  label: string;
  text: string;
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the older copy method */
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
    document.body.removeChild(area);
    return done;
  } catch {
    return false;
  }
}

function saveText(filename: string, text: string) {
  const blob = new Blob(["\uFEFF" + text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 2000);
}

function percent(part: number, total: number): string {
  const value = total > 0 ? (part / total) * 100 : 0;
  return value.toFixed(1) + "%";
}

function oneLine(text: string): string {
  return text.replace(/\s*\n\s*/g, " / ");
}

function joinWith(items: string[], separator: string): string {
  if (separator === "newline") {
    return items.join("\n");
  }
  if (separator === "space") {
    return items.join(" ");
  }
  return items.join(", ");
}

function numbersText(run: NumberRun, separator: string): string {
  if (!run.ok) {
    return "";
  }
  return joinWith(run.texts, separator);
}

function diceText(run: DiceRun): string {
  if (!run.ok) {
    return "";
  }
  const parts = run.rolls.map((value, index) =>
    run.dropped[index] === true ? "(" + String(value) + ")" : String(value),
  );
  const lines = [T.diceRolled + ": " + run.notation, T.diceRollsLabel + ": " + parts.join(", ")];
  if (run.modifier !== 0) {
    lines.push(T.diceModifierLabel + ": " + (run.modifier > 0 ? "+" : "") + String(run.modifier));
  }
  lines.push(T.diceTotal + ": " + String(run.total));
  return lines.join("\n");
}

function coinMarks(run: CoinRun, first: string, second: string): string {
  const total = run.flips.length;
  const limit = Math.min(total, 300);
  const marks: string[] = [];
  for (let i = 0; i < limit; i += 1) {
    marks.push(run.flips[i] === true ? first.charAt(0) : second.charAt(0));
  }
  return marks.join(" ") + (total > limit ? " ..." : "");
}

function coinText(run: CoinRun, first: string, second: string): string {
  if (!run.ok) {
    return "";
  }
  if (run.flips.length === 1) {
    return run.flips[0] === true ? first : second;
  }
  const total = run.flips.length;
  return [
    first + ": " + String(run.heads) + " (" + percent(run.heads, total) + ")",
    second + ": " + String(run.tails) + " (" + percent(run.tails, total) + ")",
    T.coinStreak + ": " + String(run.streak),
    T.coinSequence + ": " + coinMarks(run, first, second),
  ].join("\n");
}

function lotteryText(run: LotteryRun): string {
  if (!run.ok) {
    return "";
  }
  const lines = run.lines.map(
    (line, index) =>
      T.lineWord +
      " " +
      String(index + 1) +
      ": " +
      line.main.join(" ") +
      (line.bonus.length > 0 ? " + " + line.bonus.join(" ") : ""),
  );
  if (run.odds !== "") {
    lines.push(T.oddsLabel + ": 1 in " + run.odds);
  }
  return lines.join("\n");
}

function Chip(props: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      className="chip min-h-11"
      aria-pressed={props.active}
      style={props.active ? ACTIVE : BORDER}
      onClick={props.onClick}
    >
      {props.label}
    </button>
  );
}

function Btn(props: { label: string; kind: string; disabled?: boolean; onClick: () => void }) {
  const cls = props.kind === "primary" ? "btn-primary" : props.kind === "ghost" ? "btn-ghost" : "btn-secondary";
  return (
    <button
      type="button"
      className={cls + " " + BTN}
      disabled={props.disabled === true}
      onClick={props.onClick}
    >
      {props.label}
    </button>
  );
}

function Field(props: { label: string; value: string; mode: string; onChange: (value: string) => void }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium">{props.label}</span>
      <input
        className="input min-h-11"
        type="text"
        inputMode={props.mode === "numeric" ? "numeric" : "text"}
        autoComplete="off"
        dir="ltr"
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
      />
    </label>
  );
}

function Stat(props: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-2 text-center" style={BORDER}>
      <div className="text-xs opacity-70">{props.label}</div>
      <div dir="ltr" className="break-all text-sm font-semibold">
        {props.value}
      </div>
    </div>
  );
}

function Amber(props: { text: string }) {
  return (
    <div role="alert" className="rounded-lg border p-3 text-sm" style={AMBER}>
      {props.text}
    </div>
  );
}

export default function RandomNumberGeneratorTool() {
  const [cfg, setCfg] = useState(defaultSettings());
  const [loaded, setLoaded] = useState(false);
  const [numRun, setNumRun] = useState(EMPTY_NUMBERS);
  const [diceRun, setDiceRun] = useState(EMPTY_DICE);
  const [coinRun, setCoinRun] = useState(EMPTY_COIN);
  const [lotRun, setLotRun] = useState(EMPTY_LOTTERY);
  const [history, setHistory] = useState([] as HistoryItem[]);
  const [notice, setNotice] = useState("");
  const [noticeBad, setNoticeBad] = useState(false);
  const [armed, setArmed] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const nextId = useRef(1);
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);

  useEffect(() => {
    const stored = loadSettings();
    setCfg(stored);
    setNumRun(
      runNumbers(stored.minText, stored.maxText, stored.countText, stored.decimalsText, stored.unique, stored.sort),
    );
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (loaded) {
      saveSettings(cfg);
    }
    return undefined;
  }, [cfg, loaded]);

  useEffect(() => {
    return () => {
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
    };
  }, []);

  const mode = T.coinModes.find((item) => item.id === cfg.coinMode) ?? T.coinDefault;
  const show = (text: string): string => convertDigits(text, cfg.digits);

  const update = (patch: Partial<RandomSettings>) => {
    setCfg((prev) => ({ ...prev, ...patch }));
  };

  const flash = (message: string, bad?: boolean) => {
    setNotice(message);
    setNoticeBad(bad === true);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => {
      setNotice("");
    }, 4200);
  };

  const pushHistory = (label: string, text: string) => {
    const id = nextId.current;
    nextId.current += 1;
    setHistory((prev) => [{ id, label, text }, ...prev].slice(0, MAX_HISTORY));
  };

  const generateNumbers = (s: RandomSettings) => {
    const run = runNumbers(s.minText, s.maxText, s.countText, s.decimalsText, s.unique, s.sort);
    setNumRun(run);
    if (run.ok) {
      pushHistory(T.tabLabel("numbers"), show(numbersText(run, s.separator)));
    }
  };

  const rollNow = (s: RandomSettings) => {
    const run = rollDice(s.diceCountText, s.sidesText, s.dropText, s.modText);
    setDiceRun(run);
    if (run.ok) {
      pushHistory(T.tabLabel("dice"), show(diceText(run)));
    }
  };

  const flipNow = (s: RandomSettings) => {
    const run = flipCoins(s.flipsText);
    setCoinRun(run);
    if (run.ok) {
      pushHistory(T.tabLabel("coin"), show(coinText(run, mode.first, mode.second)));
    }
  };

  const drawNow = (s: RandomSettings) => {
    const run = drawLottery(s.mainPickText, s.mainMaxText, s.bonusPickText, s.bonusMaxText, s.linesText);
    setLotRun(run);
    if (run.ok) {
      pushHistory(T.tabLabel("lottery"), show(lotteryText(run)));
    }
  };

  const generateCurrent = () => {
    if (cfg.tab === "dice") {
      rollNow(cfg);
      return;
    }
    if (cfg.tab === "coin") {
      flipNow(cfg);
      return;
    }
    if (cfg.tab === "lottery") {
      drawNow(cfg);
      return;
    }
    generateNumbers(cfg);
  };

  const applyNumberPreset = (min: string, max: string, decimals: string) => {
    const next = { ...cfg, minText: min, maxText: max, decimalsText: decimals };
    setCfg(next);
    generateNumbers(next);
  };

  const applyDiceQuick = (count: string, sides: string, drop: string, mod: string) => {
    const next = { ...cfg, diceCountText: count, sidesText: sides, dropText: drop, modText: mod };
    setCfg(next);
    rollNow(next);
  };

  const applyLotteryPreset = (main: string, max: string, bonus: string, bonusMax: string) => {
    const next = { ...cfg, mainPickText: main, mainMaxText: max, bonusPickText: bonus, bonusMaxText: bonusMax };
    setCfg(next);
    drawNow(next);
  };

  const rawText = (): string => {
    if (cfg.tab === "dice") {
      return diceText(diceRun);
    }
    if (cfg.tab === "coin") {
      return coinText(coinRun, mode.first, mode.second);
    }
    if (cfg.tab === "lottery") {
      return lotteryText(lotRun);
    }
    return numbersText(numRun, cfg.separator);
  };
  const shownText = show(rawText());

  const barSummary = (): string => {
    if (cfg.tab === "dice") {
      return diceRun.ok ? T.barDice(diceRun.notation, diceRun.total) : T.barIdle;
    }
    if (cfg.tab === "coin") {
      if (!coinRun.ok) {
        return T.barIdle;
      }
      if (coinRun.flips.length === 1) {
        return coinRun.flips[0] === true ? mode.first : mode.second;
      }
      return T.barFlips(coinRun.flips.length, mode.first, coinRun.heads, mode.second, coinRun.tails);
    }
    if (cfg.tab === "lottery") {
      return lotRun.ok ? T.barLottery(lotRun.lines.length) : T.barIdle;
    }
    if (!numRun.ok) {
      return T.barIdle;
    }
    return T.barNumbers(numRun.count, numRun.texts.slice(0, 3).join(", "));
  };

  const onCopy = async () => {
    if (shownText === "") {
      flash(T.nothingYet, true);
      return;
    }
    const ok = await copyText(shownText);
    flash(ok ? T.copied : T.copyFailed, !ok);
  };

  const onDownload = () => {
    if (shownText === "") {
      flash(T.nothingYet, true);
      return;
    }
    saveText(T.fileName, shownText);
    flash(T.downloaded);
  };

  const onShare = async () => {
    if (shownText === "") {
      flash(T.nothingYet, true);
      return;
    }
    try {
      await navigator.share({ title: T.shareTitle, text: shownText });
    } catch {
      return;
    }
  };

  const onCopyOne = async (text: string) => {
    const ok = await copyText(text);
    flash(ok ? T.copied : T.copyFailed, !ok);
  };

  const onClearHistory = () => {
    setHistory([]);
    flash(T.historyCleared);
  };

  const onReset = () => {
    if (!armed) {
      setArmed(true);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => {
        setArmed(false);
      }, 5000);
      flash(T.resetArm);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    const fresh = defaultSettings();
    setCfg(fresh);
    setNumRun(runNumbers(fresh.minText, fresh.maxText, fresh.countText, fresh.decimalsText, fresh.unique, fresh.sort));
    setDiceRun(EMPTY_DICE);
    setCoinRun(EMPTY_COIN);
    setLotRun(EMPTY_LOTTERY);
    setHistory([]);
    flash(T.resetDone);
  };

  const size = rangeSize(cfg.minText, cfg.maxText, cfg.decimalsText);
  const sizeOk = Number.isFinite(size);
  const wanted = parseWhole(cfg.countText, 1, MAX_COUNT);
  const uniqueClash = cfg.unique && sizeOk && Number.isFinite(wanted) && wanted > size;
  const odds = lotteryOdds(cfg.mainPickText, cfg.mainMaxText, cfg.bonusPickText, cfg.bonusMaxText);
  const coinTotal = coinRun.flips.length;
  const droppedAny = diceRun.dropped.indexOf(true) >= 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label={T.tabsLabel}>
        {T.tabs.map((item) => (
          <Chip key={item.id} label={item.label} active={cfg.tab === item.id} onClick={() => update({ tab: item.id })} />
        ))}
      </div>

      <section className="card space-y-3 p-4" aria-live="polite">
        <h2 className="text-base font-semibold">{T.resultTitle}</h2>

        {cfg.tab === "numbers" ? (
          <div className="space-y-3">
            {numRun.error !== "" ? <Amber text={T.errorText(numRun.error)} /> : null}
            {!numRun.ok && numRun.error === "" ? <p className="text-sm opacity-80">{T.hintNumbers}</p> : null}
            {numRun.ok && numRun.count === 1 ? (
              <p dir="ltr" className="break-all text-center text-5xl font-bold">
                {show(numRun.texts[0] ?? "")}
              </p>
            ) : null}
            {numRun.ok && numRun.count > 1 ? (
              <div className="space-y-3">
                <div
                  dir="ltr"
                  className="max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-lg border p-3 text-lg font-semibold"
                  style={BORDER}
                >
                  {show(numbersText(numRun, cfg.separator))}
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  <Stat label={T.statCount} value={show(String(numRun.count))} />
                  <Stat label={T.statSum} value={show(numRun.sum)} />
                  <Stat label={T.statAverage} value={show(numRun.average)} />
                  <Stat label={T.statLowest} value={show(numRun.lowest)} />
                  <Stat label={T.statHighest} value={show(numRun.highest)} />
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        {cfg.tab === "dice" ? (
          <div className="space-y-3">
            {diceRun.error !== "" ? <Amber text={T.errorText(diceRun.error)} /> : null}
            {!diceRun.ok && diceRun.error === "" ? <p className="text-sm opacity-80">{T.hintDice}</p> : null}
            {diceRun.ok ? (
              <div className="space-y-3">
                <p dir="ltr" className="text-center text-sm opacity-80">
                  {diceRun.notation}
                </p>
                <div className="flex flex-wrap justify-center gap-2" dir="ltr">
                  {diceRun.rolls.map((value, index) => (
                    <span
                      key={index}
                      className="inline-flex h-12 min-w-12 items-center justify-center rounded-lg border px-2 text-lg font-bold"
                      style={diceRun.dropped[index] === true ? DROPPED : ACTIVE}
                    >
                      {show(String(value))}
                    </span>
                  ))}
                </div>
                <p dir="ltr" className="text-center text-5xl font-bold">
                  {show(String(diceRun.total))}
                </p>
                <p className="text-center text-xs opacity-70">{T.diceTotal}</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <Stat label={T.diceSum} value={show(String(diceRun.sum))} />
                  {diceRun.modifier !== 0 ? (
                    <Stat
                      label={T.diceModifierLabel}
                      value={show((diceRun.modifier > 0 ? "+" : "") + String(diceRun.modifier))}
                    />
                  ) : null}
                  <Stat label={T.diceHighest} value={show(String(diceRun.highest))} />
                  <Stat label={T.diceLowest} value={show(String(diceRun.lowest))} />
                </div>
                {droppedAny ? <p className="text-xs opacity-70">{T.droppedNote}</p> : null}
              </div>
            ) : null}
          </div>
        ) : null}

        {cfg.tab === "coin" ? (
          <div className="space-y-3">
            {coinRun.error !== "" ? <Amber text={T.errorText(coinRun.error)} /> : null}
            {!coinRun.ok && coinRun.error === "" ? <p className="text-sm opacity-80">{T.hintCoin}</p> : null}
            {coinRun.ok && coinTotal === 1 ? (
              <p className="text-center text-5xl font-bold">{coinRun.flips[0] === true ? mode.first : mode.second}</p>
            ) : null}
            {coinRun.ok && coinTotal > 1 ? (
              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <Stat
                    label={mode.first}
                    value={show(String(coinRun.heads) + " (" + percent(coinRun.heads, coinTotal) + ")")}
                  />
                  <Stat
                    label={mode.second}
                    value={show(String(coinRun.tails) + " (" + percent(coinRun.tails, coinTotal) + ")")}
                  />
                  <Stat label={T.coinStreak} value={show(String(coinRun.streak))} />
                </div>
                <div
                  dir="ltr"
                  className="max-h-40 overflow-auto break-words rounded-lg border p-3 text-sm"
                  style={BORDER}
                >
                  {coinMarks(coinRun, mode.first, mode.second)}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        {cfg.tab === "lottery" ? (
          <div className="space-y-3">
            {lotRun.error !== "" ? <Amber text={T.errorText(lotRun.error)} /> : null}
            {!lotRun.ok && lotRun.error === "" ? <p className="text-sm opacity-80">{T.hintLottery}</p> : null}
            {lotRun.ok ? (
              <div className="space-y-3">
                <ol className="space-y-2" dir="ltr">
                  {lotRun.lines.map((line, index) => (
                    <li key={index} className="flex flex-wrap items-center gap-2">
                      <span className="w-16 text-xs opacity-70">
                        {T.lineWord} {show(String(index + 1))}
                      </span>
                      {line.main.map((n) => (
                        <span
                          key={n}
                          className="inline-flex h-10 min-w-10 items-center justify-center rounded-full border px-2 font-bold"
                          style={ACTIVE}
                        >
                          {show(n)}
                        </span>
                      ))}
                      {line.bonus.length > 0 ? <span className="text-sm opacity-70">+</span> : null}
                      {line.bonus.map((n) => (
                        <span
                          key={"b" + n}
                          className="inline-flex h-10 min-w-10 items-center justify-center rounded-full border px-2 font-bold"
                          style={BONUS}
                        >
                          {show(n)}
                        </span>
                      ))}
                    </li>
                  ))}
                </ol>
                {lotRun.odds !== "" ? <p className="text-sm opacity-80">{show(T.oddsLive(lotRun.odds))}</p> : null}
              </div>
            ) : null}
          </div>
        ) : null}
      </section>

      <section className="card space-y-4 p-4">
        <h2 className="text-base font-semibold">{T.settingsTitle}</h2>

        {cfg.tab === "numbers" ? (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {T.numberPresets.map((item) => (
                <Chip
                  key={item.label}
                  label={item.label}
                  active={cfg.minText === item.min && cfg.maxText === item.max && cfg.decimalsText === item.decimals}
                  onClick={() => applyNumberPreset(item.min, item.max, item.decimals)}
                />
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label={T.minLabel} value={cfg.minText} mode="text" onChange={(v) => update({ minText: v })} />
              <Field label={T.maxLabel} value={cfg.maxText} mode="text" onChange={(v) => update({ maxText: v })} />
            </div>
            <div>
              <Btn
                label={T.swapButton}
                kind="ghost"
                onClick={() => update({ minText: cfg.maxText, maxText: cfg.minText })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field
                label={T.countLabel}
                value={cfg.countText}
                mode="numeric"
                onChange={(v) => update({ countText: v })}
              />
              <Field
                label={T.decimalsLabel}
                value={cfg.decimalsText}
                mode="numeric"
                onChange={(v) => update({ decimalsText: v })}
              />
            </div>
            {sizeOk ? <p className="text-sm opacity-80">{show(T.rangeInfo(size.toLocaleString("en-US")))}</p> : null}
            {uniqueClash ? <Amber text={T.errorText("unique")} /> : null}
            <div className="space-y-2">
              <Chip label={T.uniqueLabel} active={cfg.unique} onClick={() => update({ unique: !cfg.unique })} />
              <p className="text-xs opacity-70">{T.uniqueHelp}</p>
            </div>
            <div>
              <p className="mb-2 text-sm font-medium">{T.sortLabel}</p>
              <div className="flex flex-wrap gap-2">
                {T.sortOptions.map((item) => (
                  <Chip
                    key={item.id}
                    label={item.label}
                    active={cfg.sort === item.id}
                    onClick={() => update({ sort: item.id })}
                  />
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-sm font-medium">{T.separatorLabel}</p>
              <div className="flex flex-wrap gap-2">
                {T.separatorOptions.map((item) => (
                  <Chip
                    key={item.id}
                    label={item.label}
                    active={cfg.separator === item.id}
                    onClick={() => update({ separator: item.id })}
                  />
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-sm font-medium">{T.digitsLabel}</p>
              <div className="flex flex-wrap gap-2">
                {T.digitOptions.map((item) => (
                  <Chip
                    key={item.id}
                    label={item.label}
                    active={cfg.digits === item.id}
                    onClick={() => update({ digits: item.id })}
                  />
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {cfg.tab === "dice" ? (
          <div className="space-y-4">
            <div>
              <p className="mb-2 text-sm font-medium">{T.diceQuickLabel}</p>
              <div className="flex flex-wrap gap-2">
                {T.diceQuick.map((item) => (
                  <Chip
                    key={item.label}
                    label={item.label}
                    active={
                      cfg.diceCountText === item.count &&
                      cfg.sidesText === item.sides &&
                      cfg.dropText === item.drop &&
                      cfg.modText === item.mod
                    }
                    onClick={() => applyDiceQuick(item.count, item.sides, item.drop, item.mod)}
                  />
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-sm font-medium">{T.sidesLabel}</p>
              <div className="flex flex-wrap gap-2">
                {T.sidePresets.map((s) => (
                  <Chip key={s} label={"d" + s} active={cfg.sidesText === s} onClick={() => update({ sidesText: s })} />
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field
                label={T.sidesField}
                value={cfg.sidesText}
                mode="numeric"
                onChange={(v) => update({ sidesText: v })}
              />
              <Field
                label={T.diceCountLabel}
                value={cfg.diceCountText}
                mode="numeric"
                onChange={(v) => update({ diceCountText: v })}
              />
              <Field label={T.dropLabel} value={cfg.dropText} mode="numeric" onChange={(v) => update({ dropText: v })} />
              <Field label={T.modifierLabel} value={cfg.modText} mode="text" onChange={(v) => update({ modText: v })} />
            </div>
          </div>
        ) : null}

        {cfg.tab === "coin" ? (
          <div className="space-y-4">
            <div>
              <p className="mb-2 text-sm font-medium">{T.coinModeLabel}</p>
              <div className="flex flex-wrap gap-2">
                {T.coinModes.map((item) => (
                  <Chip
                    key={item.id}
                    label={item.label}
                    active={cfg.coinMode === item.id}
                    onClick={() => {
                      update({ coinMode: item.id });
                      setCoinRun(EMPTY_COIN);
                    }}
                  />
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-sm font-medium">{T.flipsLabel}</p>
              <div className="flex flex-wrap gap-2">
                {T.flipPresets.map((s) => (
                  <Chip key={s} label={s} active={cfg.flipsText === s} onClick={() => update({ flipsText: s })} />
                ))}
              </div>
            </div>
            <Field
              label={T.flipsLabel}
              value={cfg.flipsText}
              mode="numeric"
              onChange={(v) => update({ flipsText: v })}
            />
          </div>
        ) : null}

        {cfg.tab === "lottery" ? (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {T.lotteryPresets.map((item) => (
                <Chip
                  key={item.label}
                  label={item.label}
                  active={
                    cfg.mainPickText === item.main &&
                    cfg.mainMaxText === item.max &&
                    cfg.bonusPickText === item.bonus &&
                    (item.bonus === "0" || cfg.bonusMaxText === item.bonusMax)
                  }
                  onClick={() => applyLotteryPreset(item.main, item.max, item.bonus, item.bonusMax)}
                />
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field
                label={T.mainPickLabel}
                value={cfg.mainPickText}
                mode="numeric"
                onChange={(v) => update({ mainPickText: v })}
              />
              <Field
                label={T.mainMaxLabel}
                value={cfg.mainMaxText}
                mode="numeric"
                onChange={(v) => update({ mainMaxText: v })}
              />
              <Field
                label={T.bonusPickLabel}
                value={cfg.bonusPickText}
                mode="numeric"
                onChange={(v) => update({ bonusPickText: v })}
              />
              <Field
                label={T.bonusMaxLabel}
                value={cfg.bonusMaxText}
                mode="numeric"
                onChange={(v) => update({ bonusMaxText: v })}
              />
              <Field
                label={T.linesLabel}
                value={cfg.linesText}
                mode="numeric"
                onChange={(v) => update({ linesText: v })}
              />
            </div>
            {odds !== "" ? <p className="text-sm opacity-80">{show(T.oddsLive(odds))}</p> : null}
            <p className="text-xs opacity-70">{T.lotteryNote}</p>
          </div>
        ) : null}
      </section>

      {history.length > 0 ? (
        <section className="card space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold">{T.historyTitle}</h2>
            <Btn label={T.clearHistory} kind="ghost" onClick={onClearHistory} />
          </div>
          <ul className="space-y-2">
            {history.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-lg border p-2"
                style={BORDER}
              >
                <div className="min-w-0 text-sm">
                  <span className="me-2 text-xs opacity-70">{item.label}</span>
                  <span dir="auto" className="break-words font-medium">
                    {oneLine(item.text).length > 100 ? oneLine(item.text).slice(0, 100) + "..." : oneLine(item.text)}
                  </span>
                </div>
                <Btn
                  label={T.copyOne}
                  kind="ghost"
                  onClick={() => {
                    void onCopyOne(item.text);
                  }}
                />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="card space-y-2 p-4">
        <h2 className="text-base font-semibold">{T.limitsTitle}</h2>
        <ul className="list-disc space-y-1 ps-5 text-sm">
          {T.limits.map((line) => (
            <li key={line} className="text-start">
              {line}
            </li>
          ))}
        </ul>
      </section>

      <div className="sticky bottom-0 z-10 space-y-2 rounded-xl border p-2" style={BAR}>
        {notice !== "" ? (
          <p role="status" aria-live="polite" className="rounded-lg border px-2 py-1 text-sm" style={noticeBad ? AMBER : ACTIVE}>
            {notice}
          </p>
        ) : null}
        <p dir="auto" className="truncate px-1 text-sm font-semibold">
          {show(barSummary())}
        </p>
        <div className="flex flex-wrap gap-2">
          <Btn label={T.generateLabel(cfg.tab)} kind="primary" onClick={generateCurrent} />
          <Btn
            label={T.copyButton}
            kind="secondary"
            onClick={() => {
              void onCopy();
            }}
          />
          <Btn label={T.downloadButton} kind="secondary" onClick={onDownload} />
          {canShare ? (
            <Btn
              label={T.shareButton}
              kind="secondary"
              onClick={() => {
                void onShare();
              }}
            />
          ) : null}
          <Btn label={armed ? T.resetConfirm : T.resetButton} kind="ghost" onClick={onReset} />
        </div>
      </div>
    </div>
  );
}
