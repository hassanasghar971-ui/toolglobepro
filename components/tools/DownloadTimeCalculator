"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import {
  BIT_UNIT_LABELS,
  BITRATE_KBPS,
  COMPARE_SPEEDS,
  DEFAULT_SETTINGS,
  EFFICIENCY_CHIPS,
  EXAMPLE,
  MAX_QUEUE,
  MAX_VALUE,
  SIZE_PRESETS,
  SIZE_UNIT_LABELS,
  SPEED_PRESETS,
  SPEED_UNITS,
  TAB_IDS,
  bestBitSpeed,
  bytesInTime,
  bytesToBest,
  clampEfficiency,
  finishText,
  formatDuration,
  formatNumber,
  isByteUnit,
  loadSettings,
  parseNumber,
  parseSize,
  requiredBps,
  saveSettings,
  sizeToBytes,
  speedTable,
  speedUnitBits,
  speedUnitLabel,
  totalSeconds,
  transferSeconds,
} from "../../lib/transfer-engine";
import type { QueueItem, SpeedRow } from "../../lib/transfer-engine";
import { TRANSFER_TEXT } from "../../lib/transfer-text";

const T = TRANSFER_TEXT;

const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const amberStyle = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const redStyle = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };

const BTN =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";

const ICON_COPY = "M9 9h10v10H9zM5 15V5h10";
const ICON_DOWNLOAD = "M12 3v12m0 0l-4-4m4 4l4-4M5 21h14";
const ICON_SHARE = "M4 12v7h16v-7M12 3v12m0-12L8 7m4-4l4 4";
const ICON_RESET = "M3 12a9 9 0 1 0 3-6.7M3 4v5h5";
const ICON_PLUS = "M12 5v14M5 12h14";
const ICON_FILE = "M6 3h8l4 4v14H6zM14 3v4h4";
const ICON_PASTE = "M9 4h6v3H9zM7 5H5v16h14V5h-2";
const ICON_TRASH = "M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14";
const ICON_CLEAR = "M6 6l12 12M18 6L6 18";
const ICON_SPARK = "M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z";

interface Outcome {
  ok: boolean;
  headline: string;
  sub: string;
  lines: string[];
}

function none(message: string): Outcome {
  return { ok: false, headline: "", sub: message, lines: [] };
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

function Btn(props: { label: string; icon: string; kind: string; disabled?: boolean; onClick: () => void }) {
  const cls = props.kind === "primary" ? "btn-primary" : props.kind === "ghost" ? "btn-ghost" : "btn-secondary";
  return (
    <button
      type="button"
      className={BTN + " " + cls}
      disabled={props.disabled === true}
      onClick={props.onClick}
    >
      <Svg d={props.icon} />
      {props.label}
    </button>
  );
}

function Chip(props: { label: string; on: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      className="chip min-h-11 shrink-0 whitespace-nowrap"
      aria-pressed={props.on}
      style={props.on ? activeStyle : undefined}
      onClick={props.onClick}
    >
      {props.label}
    </button>
  );
}

async function copyText(text: string): Promise<boolean> {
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
    area.remove();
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
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function sizeLabelOf(bytes: number, base: number): string {
  const best = bytesToBest(bytes, base);
  return formatNumber(best.value) + " " + (SIZE_UNIT_LABELS[best.unitIndex] ?? "");
}

function byteRateOf(bps: number): string {
  const byte = bytesToBest(bps / 8, 1000);
  return formatNumber(byte.value) + " " + (SIZE_UNIT_LABELS[byte.unitIndex] ?? "") + "/s";
}

function speedLabelOf(bps: number): string {
  const bit = bestBitSpeed(bps);
  return formatNumber(bit.value) + " " + (BIT_UNIT_LABELS[bit.unitIndex] ?? "") + " (" + byteRateOf(bps) + ")";
}

export default function DownloadTimeCalculatorTool() {
  const [loaded, setLoaded] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [tab, setTab] = useState(DEFAULT_SETTINGS.tab);
  const [base, setBase] = useState(DEFAULT_SETTINGS.sizeBase);
  const [sizeUnit, setSizeUnit] = useState(DEFAULT_SETTINGS.sizeUnit);
  const [speedUnit, setSpeedUnit] = useState(DEFAULT_SETTINGS.speedUnit);
  const [effText, setEffText] = useState(DEFAULT_SETTINGS.efficiency);
  const [sizeText, setSizeText] = useState(EXAMPLE.size);
  const [speedText, setSpeedText] = useState(EXAMPLE.speed);
  const [hoursText, setHoursText] = useState(EXAMPLE.hours);
  const [minutesText, setMinutesText] = useState("");
  const [secondsText, setSecondsText] = useState("");
  const [queue, setQueue] = useState([] as QueueItem[]);
  const [note, setNote] = useState("");
  const [noteBad, setNoteBad] = useState(false);
  const [armed, setArmed] = useState(false);
  const [fileKey, setFileKey] = useState(0);
  const nextId = useRef(1);
  const noteTimer = useRef(0);
  const armTimer = useRef(0);
  const fileRef = useRef(null as unknown as HTMLInputElement);

  useEffect(() => {
    const s = loadSettings();
    setTab(s.tab);
    setBase(s.sizeBase);
    setSizeUnit(s.sizeUnit);
    setSpeedUnit(s.speedUnit);
    setEffText(s.efficiency);
    setCanShare(typeof navigator.share === "function");
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    saveSettings({ tab: tab, sizeBase: base, sizeUnit: sizeUnit, speedUnit: speedUnit, efficiency: effText });
    return undefined;
  }, [loaded, tab, base, sizeUnit, speedUnit, effText]);

  useEffect(() => {
    return () => {
      window.clearTimeout(noteTimer.current);
      window.clearTimeout(armTimer.current);
    };
  }, []);

  const eff = clampEfficiency(effText);
  const effOk = Number.isFinite(eff);
  const sizeVal = parseNumber(sizeText);
  const sizeOk = Number.isFinite(sizeVal) && sizeVal > 0 && sizeVal <= MAX_VALUE;
  const speedVal = parseNumber(speedText);
  const speedOk = Number.isFinite(speedVal) && speedVal > 0 && speedVal <= MAX_VALUE;
  const secs = totalSeconds(hoursText, minutesText, secondsText);
  const timeOk = Number.isFinite(secs);
  const bytes = sizeOk ? sizeToBytes(sizeVal, sizeUnit, base) : 0;
  const bps = speedOk ? speedVal * speedUnitBits(speedUnit) : 0;
  const nowMs = loaded ? Date.now() : 0;

  const showSize = ["time", "needed"].includes(tab);
  const showSpeed = ["time", "data", "units"].includes(tab);
  const showTimeFields = ["needed", "data"].includes(tab);
  const showEff = tab !== "units";

  const baseNote = base === 1024 ? " (" + T.baseBinaryShort + ")" : "";
  const sizeShown = formatNumber(sizeVal) + " " + (SIZE_UNIT_LABELS[sizeUnit] ?? "") + baseNote;
  const speedShown = formatNumber(speedVal) + " " + speedUnitLabel(speedUnit);

  let out: Outcome = none(T.msgSize);
  let table: SpeedRow[] = [];

  if (tab === "units") {
    if (speedOk) {
      table = speedTable(bps);
      const other = isByteUnit(speedUnit)
        ? formatNumber(bps / 1000000) + " Mbps"
        : formatNumber(bps / 8000000) + " MB/s";
      out = {
        ok: true,
        headline: speedShown + " = " + other,
        sub: T.unitsSub,
        lines: [T.sumUnitsTitle].concat(table.map((row) => row.label + ": " + formatNumber(row.value))),
      };
    } else {
      out = none(T.msgSpeed);
    }
  } else if (!effOk) {
    out = none(T.msgEff);
  } else if (tab === "time") {
    if (!sizeOk) {
      out = none(T.msgSize);
    } else if (!speedOk) {
      out = none(T.msgSpeed);
    } else {
      const seconds = transferSeconds(bytes, bps, eff);
      const real = bps * (eff / 100);
      const finish = loaded ? finishText(seconds, nowMs) : "";
      const duration = formatDuration(seconds, T.durationWords);
      out = {
        ok: true,
        headline: duration,
        sub: T.timeSub(speedLabelOf(real), finish),
        lines: [
          T.sumTimeTitle,
          T.sumSize + ": " + sizeShown,
          T.sumSpeed + ": " + speedShown,
          T.sumEff + ": " + formatNumber(eff) + "%",
          T.sumReal + ": " + speedLabelOf(real),
          T.sumTime + ": " + duration,
        ],
      };
    }
  } else if (tab === "needed") {
    if (!sizeOk) {
      out = none(T.msgSize);
    } else if (!timeOk) {
      out = none(T.msgTime);
    } else {
      const need = requiredBps(bytes, secs, eff);
      const best = bestBitSpeed(need);
      const headline = formatNumber(best.value) + " " + (BIT_UNIT_LABELS[best.unitIndex] ?? "");
      out = {
        ok: true,
        headline: headline,
        sub: T.neededSub(byteRateOf(need), formatNumber(eff)),
        lines: [
          T.sumNeededTitle,
          T.sumSize + ": " + sizeShown,
          T.sumTarget + ": " + formatDuration(secs, T.durationWords),
          T.sumEff + ": " + formatNumber(eff) + "%",
          T.sumNeeded + ": " + headline + " (" + byteRateOf(need) + ")",
        ],
      };
    }
  } else if (tab === "data") {
    if (!speedOk) {
      out = none(T.msgSpeed);
    } else if (!timeOk) {
      out = none(T.msgTime);
    } else {
      const data = bytesInTime(bps, secs, eff);
      const headline = sizeLabelOf(data, base);
      const timeShown = formatDuration(secs, T.durationWords);
      out = {
        ok: true,
        headline: headline,
        sub: T.dataSub(timeShown, speedShown, formatNumber(eff)),
        lines: [
          T.sumDataTitle,
          T.sumSpeed + ": " + speedShown,
          T.sumTarget + ": " + timeShown,
          T.sumEff + ": " + formatNumber(eff) + "%",
          T.sumData + ": " + headline + baseNote,
        ],
      };
    }
  }

  const canTime = speedOk && effOk;
  const queueBytes = queue.reduce((sum, item) => sum + item.bytes, 0);
  const queueSeconds = canTime ? transferSeconds(queueBytes, bps, eff) : Number.NaN;

  function flash(message: string, bad?: boolean) {
    setNote(message);
    setNoteBad(bad === true);
    window.clearTimeout(noteTimer.current);
    noteTimer.current = window.setTimeout(() => setNote(""), 4200);
  }

  function showSizeTab() {
    if (tab !== "time" && tab !== "needed") setTab("time");
  }

  function setSizeFromBytes(total: number) {
    const best = bytesToBest(total, base);
    setSizeText(String(Number(best.value.toFixed(3))));
    setSizeUnit(best.unitIndex);
  }

  function loadExample() {
    setSizeText(EXAMPLE.size);
    setSizeUnit(DEFAULT_SETTINGS.sizeUnit);
    setSpeedText(EXAMPLE.speed);
    setSpeedUnit(DEFAULT_SETTINGS.speedUnit);
    setHoursText(EXAMPLE.hours);
    setMinutesText("");
    setSecondsText("");
    flash(T.exampleLoaded);
  }

  function clearFields() {
    setSizeText("");
    setSpeedText("");
    setHoursText("");
    setMinutesText("");
    setSecondsText("");
    flash(T.fieldsCleared);
  }

  function resetAll() {
    setTab(DEFAULT_SETTINGS.tab);
    setBase(DEFAULT_SETTINGS.sizeBase);
    setEffText(DEFAULT_SETTINGS.efficiency);
    setSizeText(EXAMPLE.size);
    setSizeUnit(DEFAULT_SETTINGS.sizeUnit);
    setSpeedText(EXAMPLE.speed);
    setSpeedUnit(DEFAULT_SETTINGS.speedUnit);
    setHoursText(EXAMPLE.hours);
    setMinutesText("");
    setSecondsText("");
    flash(T.resetDone);
  }

  function onPickFiles(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    setFileKey((k) => k + 1);
    if (files.length === 0) return;
    let total = 0;
    for (const f of files) {
      total += f.size;
    }
    if (total <= 0) {
      flash(T.fileEmpty, true);
      return;
    }
    showSizeTab();
    setSizeFromBytes(total);
    if (files.length > 1) {
      const additions: QueueItem[] = [];
      let id = nextId.current;
      for (const f of files) {
        if (f.size > 0) {
          additions.push({ id: id, bytes: f.size });
          id += 1;
        }
      }
      nextId.current = id;
      setQueue((q) => q.concat(additions).slice(0, MAX_QUEUE));
    }
    flash(T.fileSizeRead(files.length, sizeLabelOf(total, base)));
  }

  async function pasteSize() {
    try {
      const text = await navigator.clipboard.readText();
      const parsed = parseSize(text, sizeUnit);
      if (!parsed.ok || parsed.value <= 0 || parsed.value > MAX_VALUE) {
        flash(T.pasteNoSize, true);
        return;
      }
      showSizeTab();
      setSizeText(String(parsed.value));
      setSizeUnit(parsed.unitIndex);
      flash(T.pasted(formatNumber(parsed.value) + " " + (SIZE_UNIT_LABELS[parsed.unitIndex] ?? "")));
    } catch {
      flash(T.pasteBlocked, true);
    }
  }

  function addToQueue() {
    if (!sizeOk) {
      flash(T.msgSize, true);
      return;
    }
    if (queue.length >= MAX_QUEUE) {
      flash(T.listFull, true);
      return;
    }
    const item: QueueItem = { id: nextId.current, bytes: bytes };
    nextId.current += 1;
    setQueue((q) => q.concat([item]));
    flash(T.listAdded);
  }

  function removeItem(id: number) {
    setQueue((q) => q.filter((item) => item.id !== id));
  }

  function clearQueue() {
    if (queue.length === 0) return;
    if (!armed) {
      setArmed(true);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => setArmed(false), 5000);
      flash(T.tapAgain);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    setQueue([]);
    flash(T.listCleared);
  }

  function buildListText(): string {
    const rows = queue.map((item, i) => {
      const time = canTime ? " - " + formatDuration(transferSeconds(item.bytes, bps, eff), T.durationWords) : "";
      return i + 1 + ". " + sizeLabelOf(item.bytes, base) + time;
    });
    const totalTime = canTime ? " - " + formatDuration(queueSeconds, T.durationWords) : "";
    return [T.listHeading]
      .concat(rows)
      .concat([T.queueTotal + ": " + sizeLabelOf(queueBytes, base) + totalTime])
      .join("\n");
  }

  async function copyList() {
    if (queue.length === 0) return;
    const ok = await copyText(buildListText());
    flash(ok ? T.listCopied : T.copyFailed, !ok);
  }

  async function copyResult() {
    if (!out.ok) return;
    const ok = await copyText(out.lines.join("\n"));
    flash(ok ? T.copied : T.copyFailed, !ok);
  }

  function downloadResult() {
    if (!out.ok) return;
    saveBlob(T.fileName, new Blob(["\uFEFF" + out.lines.join("\n") + "\n"], { type: "text/plain;charset=utf-8" }));
    flash(T.downloaded);
  }

  async function shareResult() {
    if (!out.ok) return;
    try {
      await navigator.share({ title: T.shareTitle, text: out.lines.join("\n") });
    } catch {
      /* the person closed the share sheet */
    }
  }

  function pickBitrate(kbps: number) {
    if (kbps >= 1000) {
      setSpeedText(String(kbps / 1000));
      setSpeedUnit("mbit");
    } else {
      setSpeedText(String(kbps));
      setSpeedUnit("kbit");
    }
    setEffText("100");
    flash(T.bitrateNote);
  }

  return (
    <div className="space-y-4">
      <input key={fileKey} ref={fileRef} type="file" multiple className="hidden" onChange={onPickFiles} />

      <section className="card space-y-3 p-4">
        <h2 className="text-lg font-semibold">{T.introTitle}</h2>
        <p className="text-sm opacity-80">{T.introBody}</p>
        <div className="flex flex-wrap gap-2">
          <Btn label={T.loadExample} icon={ICON_SPARK} kind="primary" onClick={loadExample} />
          <Btn label={T.useFileSize} icon={ICON_FILE} kind="secondary" onClick={() => fileRef.current.click()} />
          <Btn label={T.pasteSize} icon={ICON_PASTE} kind="secondary" onClick={pasteSize} />
          <Btn label={T.clearFields} icon={ICON_CLEAR} kind="ghost" onClick={clearFields} />
        </div>
      </section>

      <div className="flex flex-wrap gap-2" role="group" aria-label={T.tabsLabel}>
        {TAB_IDS.map((id, i) => (
          <Chip key={id} label={T.tabs[i] ?? id} on={tab === id} onClick={() => setTab(id)} />
        ))}
      </div>

      <section className="card space-y-4 p-4">
        {showSize ? (
          <div className="space-y-2">
            <label htmlFor="tg-size" className="text-sm font-medium">
              {T.sizeLabel}
            </label>
            <div className="flex gap-2">
              <div className="min-w-0 flex-1">
                <input
                  id="tg-size"
                  className="input min-h-11"
                  inputMode="decimal"
                  autoComplete="off"
                  dir="ltr"
                  value={sizeText}
                  onChange={(e) => setSizeText(e.target.value)}
                />
              </div>
              <div className="w-28 shrink-0">
                <select
                  aria-label={T.sizeUnitLabel}
                  className="input min-h-11"
                  value={sizeUnit}
                  onChange={(e) => setSizeUnit(Number(e.target.value))}
                >
                  {SIZE_UNIT_LABELS.map((label, i) => (
                    <option key={label} value={i}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <p className="text-xs opacity-70">{T.sizePresetsLabel}</p>
            <div className="flex flex-wrap gap-2">
              {SIZE_PRESETS.map((p, i) => (
                <Chip
                  key={i}
                  label={(T.sizePresetNames[i] ?? "") + " " + p.value + " " + (SIZE_UNIT_LABELS[p.unit] ?? "")}
                  on={false}
                  onClick={() => {
                    setSizeText(String(p.value));
                    setSizeUnit(p.unit);
                  }}
                />
              ))}
            </div>
          </div>
        ) : null}

        {showSpeed ? (
          <div className="space-y-2">
            <label htmlFor="tg-speed" className="text-sm font-medium">
              {T.speedLabel}
            </label>
            <div className="flex gap-2">
              <div className="min-w-0 flex-1">
                <input
                  id="tg-speed"
                  className="input min-h-11"
                  inputMode="decimal"
                  autoComplete="off"
                  dir="ltr"
                  value={speedText}
                  onChange={(e) => setSpeedText(e.target.value)}
                />
              </div>
              <div className="w-28 shrink-0">
                <select
                  aria-label={T.speedUnitLabel}
                  className="input min-h-11"
                  value={speedUnit}
                  onChange={(e) => setSpeedUnit(e.target.value)}
                >
                  {SPEED_UNITS.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <p className="text-xs opacity-70">{T.speedPresetsLabel}</p>
            <div className="flex flex-wrap gap-2">
              {SPEED_PRESETS.map((v) => (
                <Chip
                  key={v}
                  label={String(v)}
                  on={false}
                  onClick={() => {
                    setSpeedText(String(v));
                    setSpeedUnit("mbit");
                  }}
                />
              ))}
            </div>
            {tab === "data" ? (
              <div className="space-y-2">
                <p className="text-xs opacity-70">{T.bitratePresetsLabel}</p>
                <div className="flex flex-wrap gap-2">
                  {BITRATE_KBPS.map((kbps, i) => (
                    <Chip
                      key={kbps}
                      label={(T.bitratePresetNames[i] ?? "") + " " + (kbps >= 1000 ? kbps / 1000 + " Mbps" : kbps + " Kbps")}
                      on={false}
                      onClick={() => pickBitrate(kbps)}
                    />
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        {showTimeFields ? (
          <div className="space-y-2">
            <p className="text-sm font-medium">{T.timeLabel}</p>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <label htmlFor="tg-h" className="text-xs opacity-70">
                  {T.hoursLabel}
                </label>
                <input
                  id="tg-h"
                  className="input min-h-11"
                  inputMode="decimal"
                  autoComplete="off"
                  dir="ltr"
                  value={hoursText}
                  onChange={(e) => setHoursText(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="tg-m" className="text-xs opacity-70">
                  {T.minutesLabel}
                </label>
                <input
                  id="tg-m"
                  className="input min-h-11"
                  inputMode="decimal"
                  autoComplete="off"
                  dir="ltr"
                  value={minutesText}
                  onChange={(e) => setMinutesText(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="tg-s" className="text-xs opacity-70">
                  {T.secondsLabel}
                </label>
                <input
                  id="tg-s"
                  className="input min-h-11"
                  inputMode="decimal"
                  autoComplete="off"
                  dir="ltr"
                  value={secondsText}
                  onChange={(e) => setSecondsText(e.target.value)}
                />
              </div>
            </div>
          </div>
        ) : null}

        {showEff ? (
          <div className="space-y-2">
            <label htmlFor="tg-eff" className="text-sm font-medium">
              {T.effLabel}
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {EFFICIENCY_CHIPS.map((v) => (
                <Chip key={v} label={v + "%"} on={effOk && eff === v} onClick={() => setEffText(String(v))} />
              ))}
              <div className="w-24 shrink-0">
                <input
                  id="tg-eff"
                  aria-label={T.effInputLabel}
                  className="input min-h-11"
                  inputMode="decimal"
                  autoComplete="off"
                  dir="ltr"
                  value={effText}
                  onChange={(e) => setEffText(e.target.value)}
                />
              </div>
            </div>
            <p className="text-xs opacity-70">{T.effHelp}</p>
          </div>
        ) : null}

        {showSize || tab === "data" ? (
          <div className="space-y-2">
            <p className="text-sm font-medium">{T.baseLabel}</p>
            <div className="flex flex-wrap gap-2">
              <Chip label={T.baseDecimal} on={base === 1000} onClick={() => setBase(1000)} />
              <Chip label={T.baseBinary} on={base === 1024} onClick={() => setBase(1024)} />
            </div>
          </div>
        ) : null}
      </section>

      <section className="card space-y-2 p-4" aria-live="polite">
        <p className="text-sm opacity-70">{T.resultLabel}</p>
        {out.ok ? (
          <p className="break-words text-3xl font-bold" dir="auto">
            {out.headline}
          </p>
        ) : null}
        <div
          className={out.ok ? "text-sm opacity-80" : "rounded-lg border p-3 text-sm"}
          style={out.ok ? undefined : amberStyle}
        >
          {out.sub}
        </div>
      </section>

      {tab === "time" && out.ok ? (
        <section className="card space-y-2 p-4">
          <h2 className="text-lg font-semibold">{T.compareTitle}</h2>
          <p className="text-sm opacity-80">{T.compareBody(sizeLabelOf(bytes, base), formatNumber(eff))}</p>
          <ul>
            {COMPARE_SPEEDS.map((mbps) => (
              <li
                key={mbps}
                className="flex items-center justify-between gap-3 border-b py-2 text-sm"
                style={borderStyle}
              >
                <span>{formatNumber(mbps) + " Mbps"}</span>
                <span className="font-semibold">
                  {formatDuration(transferSeconds(bytes, mbps * 1000000, eff), T.durationWords)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {tab === "time" ? (
        <section className="card space-y-3 p-4">
          <h2 className="text-lg font-semibold">{T.queueTitle}</h2>
          <p className="text-sm opacity-80">{T.queueBody}</p>
          <div className="flex flex-wrap gap-2">
            <Btn label={T.addToList} icon={ICON_PLUS} kind="primary" disabled={!sizeOk} onClick={addToQueue} />
            <Btn label={T.copyList} icon={ICON_COPY} kind="secondary" disabled={queue.length === 0} onClick={copyList} />
            <Btn
              label={armed ? T.tapAgain : T.clearList}
              icon={ICON_TRASH}
              kind="ghost"
              disabled={queue.length === 0}
              onClick={clearQueue}
            />
          </div>
          {queue.length === 0 ? (
            <p className="text-sm opacity-70">{T.queueEmpty}</p>
          ) : (
            <div>
              <ul>
                {queue.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-2 border-b py-2 text-sm"
                    style={borderStyle}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="font-medium">{sizeLabelOf(item.bytes, base)}</span>
                      {canTime ? (
                        <span className="opacity-70">
                          {" - " + formatDuration(transferSeconds(item.bytes, bps, eff), T.durationWords)}
                        </span>
                      ) : null}
                    </span>
                    <button type="button" className={BTN + " btn-ghost"} onClick={() => removeItem(item.id)}>
                      {T.removeItem}
                    </button>
                  </li>
                ))}
              </ul>
              <p className="pt-3 text-sm font-semibold">
                {T.queueTotal + ": " + sizeLabelOf(queueBytes, base)}
                {canTime ? " - " + formatDuration(queueSeconds, T.durationWords) : ""}
              </p>
            </div>
          )}
        </section>
      ) : null}

      {tab === "units" && out.ok ? (
        <section className="card space-y-2 p-4">
          <h2 className="text-lg font-semibold">{T.unitsTitle}</h2>
          <p className="text-sm opacity-80">{T.unitsBody}</p>
          <ul>
            {table.map((row) => (
              <li
                key={row.label}
                className="flex items-center justify-between gap-3 border-b py-2 text-sm"
                style={borderStyle}
              >
                <span>{row.label}</span>
                <span className="font-semibold">{formatNumber(row.value)}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="card space-y-2 p-4">
        <h2 className="text-lg font-semibold">{T.limitsTitle}</h2>
        <ul className="list-disc space-y-1 ps-5 text-sm opacity-80">
          {T.limits.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </section>

      <div
        className="sticky bottom-0 z-10 space-y-2 rounded-xl border p-2"
        style={{ ...borderStyle, background: "rgba(128,128,128,0.2)", backdropFilter: "blur(10px)" }}
      >
        {note !== "" ? (
          <div
            role="status"
            aria-live="polite"
            className="rounded-lg border p-2 text-sm"
            style={noteBad ? redStyle : activeStyle}
          >
            {note}
          </div>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Btn label={T.copy} icon={ICON_COPY} kind="primary" disabled={!out.ok} onClick={copyResult} />
          <Btn label={T.download} icon={ICON_DOWNLOAD} kind="secondary" disabled={!out.ok} onClick={downloadResult} />
          {canShare ? (
            <Btn label={T.share} icon={ICON_SHARE} kind="secondary" disabled={!out.ok} onClick={shareResult} />
          ) : null}
          <Btn label={T.reset} icon={ICON_RESET} kind="ghost" onClick={resetAll} />
        </div>
      </div>
    </div>
  );
}
