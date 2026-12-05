"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  DEFAULT_ZONES,
  DURATIONS,
  MAX_TITLE,
  MAX_ZONES,
  PRESETS,
  bestSlot,
  buildIcs,
  buildSummary,
  clockText,
  dateText,
  dateValue,
  dayPart,
  dayPartLabel,
  dayShift,
  dayShiftText,
  deviceZone,
  diffText,
  isValidZone,
  offsetLabel,
  offsetMinutes,
  pad2,
  parseDateValue,
  parseTimeValue,
  partsInZone,
  scanDay,
  searchZones,
  summaryLine,
  timeText,
  wallToUtc,
  zoneLabel,
} from "../../lib/timezone-engine";

const SETTINGS_KEY = "tgp-timezone-settings";

const ICON_COPY = "M8 8h12v12H8z M4 16V4h12";
const ICON_DOWNLOAD = "M12 3v12 M7 10l5 5 5-5 M5 21h14";
const ICON_SHARE = "M4 12v7a1 1 0 001 1h14a1 1 0 001-1v-7 M16 6l-4-4-4 4 M12 2v13";
const ICON_TRASH = "M3 6h18 M8 6V4h8v2 M6 6l1 14h10l1-14";
const ICON_PLUS = "M12 5v14 M5 12h14";
const ICON_CLOCK = "M12 7v5l3 2 M12 3a9 9 0 100 18 9 9 0 000-18";
const ICON_HOME = "M12 3l9 8h-3v9H6v-9H3z";
const ICON_RESET = "M4 4v6h6 M20 20v-6h-6 M5 15a8 8 0 0014 3 M19 9a8 8 0 00-14-3";
const ICON_STAR = "M12 3l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.8 6.1 21l1.2-6.5L2.5 9.9l6.6-.9z";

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

function Svg(props: { d: string }) {
  return (
    <svg
      width="18"
      height="18"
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

function partColor(part: string) {
  if (part === "work") return "rgba(34,197,94,0.7)";
  if (part === "edge") return "rgba(234,179,8,0.65)";
  return "rgba(128,128,128,0.25)";
}

export default function TimeZoneTool() {
  const [ready, setReady] = useState(false);
  const [instant, setInstant] = useState(0);
  const [base, setBase] = useState("UTC");
  const [zones, setZones] = useState(DEFAULT_ZONES);
  const [h12, setH12] = useState(true);
  const [live, setLive] = useState(true);
  const [search, setSearch] = useState("");
  const [title, setTitle] = useState("Meeting");
  const [duration, setDuration] = useState(60);
  const [notice, setNotice] = useState({ text: "", bad: false });
  const [canShare, setCanShare] = useState(false);
  const [copiedId, setCopiedId] = useState("");
  const timer = useRef(0);

  useEffect(() => {
    const dev = deviceZone();
    let list = DEFAULT_ZONES.slice();
    let hour12 = true;
    try {
      const raw = window.localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (data && Array.isArray(data.zones)) {
          const valid = data.zones.filter(
            (x: unknown) => typeof x === "string" && isValidZone(x)
          );
          const unique = valid.filter((x: string, i: number) => valid.indexOf(x) === i);
          if (unique.length > 0) list = unique.slice(0, MAX_ZONES);
        }
        if (data && typeof data.h12 === "boolean") hour12 = data.h12;
      }
    } catch {
      /* ignore broken saved settings */
    }
    if (!list.includes(dev)) list = [dev].concat(list).slice(0, MAX_ZONES);
    setBase(dev);
    setZones(list);
    setH12(hour12);
    setInstant(Date.now());
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
    setReady(true);
    return () => {
      window.clearTimeout(timer.current);
    };
  }, []);

  useEffect(() => {
    if (!ready) return undefined;
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ zones: zones, h12: h12 }));
    } catch {
      /* storage may be blocked */
    }
    return undefined;
  }, [ready, zones, h12]);

  useEffect(() => {
    if (!ready) return undefined;
    if (!live) return undefined;
    const id = window.setInterval(() => setInstant(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [ready, live]);

  function flash(message: string, bad?: boolean) {
    setNotice({ text: message, bad: bad === true });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNotice({ text: "", bad: false }), 3500);
  }

  const baseParts = partsInZone(base, instant);
  const baseOffset = offsetMinutes(base, instant);
  const dateStr = dateValue(baseParts);
  const timeStr = pad2(baseParts.hour) + ":" + pad2(baseParts.minute);

  const scan = useMemo(
    () => scanDay(base, zones, baseParts.year, baseParts.month, baseParts.day),
    [base, zones, baseParts.year, baseParts.month, baseParts.day]
  );

  const great = scan.slots.filter((s) => s.level === "great");
  const okSlots = scan.slots.filter((s) => s.level === "ok");
  const goodSlots = great.length > 0 ? great : okSlots;
  const goodLabel =
    great.length > 0
      ? "Everyone is in work hours (9 AM to 6 PM) at these times in " + zoneLabel(base) + ":"
      : okSlots.length > 0
        ? "No time suits everyone's workday, but nobody is asleep (7 AM to 10 PM) at:"
        : "No hour on this date works for everyone. Try removing a city or another date.";

  const results = searchZones(search);

  function minuteFloor() {
    return Math.floor(instant / 60000) * 60000;
  }

  function onDateChange(value: string) {
    const d = parseDateValue(value);
    if (!d) return;
    setInstant(wallToUtc(base, d.year, d.month, d.day, baseParts.hour, baseParts.minute));
    setLive(false);
  }

  function onTimeChange(value: string) {
    const t = parseTimeValue(value);
    if (!t) return;
    setInstant(wallToUtc(base, baseParts.year, baseParts.month, baseParts.day, t.hour, t.minute));
    setLive(false);
  }

  function nudgeMinutes(delta: number) {
    setInstant(minuteFloor() + delta * 60000);
    setLive(false);
  }

  function nudgeDays(delta: number) {
    setInstant(
      wallToUtc(
        base,
        baseParts.year,
        baseParts.month,
        baseParts.day + delta,
        baseParts.hour,
        baseParts.minute
      )
    );
    setLive(false);
  }

  function goNow() {
    setInstant(Date.now());
    setLive(true);
    flash("Showing the current time.");
  }

  function addZone(id: string) {
    if (zones.includes(id)) {
      flash(zoneLabel(id) + " is already in your list.", true);
      return;
    }
    if (zones.length >= MAX_ZONES) {
      flash("You can compare up to " + MAX_ZONES + " cities. Remove one first.", true);
      return;
    }
    setZones(zones.concat([id]));
    setSearch("");
    flash(zoneLabel(id) + " added.");
  }

  function removeZone(id: string) {
    if (id === base) {
      flash("Make another city the base first.", true);
      return;
    }
    setZones(zones.filter((z) => z !== id));
    flash(zoneLabel(id) + " removed.");
  }

  function makeBase(id: string) {
    setBase(id);
    flash(zoneLabel(id) + " is now your base. The time boxes use its clock.");
  }

  function applyPreset(list: string[]) {
    let next = list.slice();
    if (!next.includes(base)) next = [base].concat(next);
    setZones(next.slice(0, MAX_ZONES));
    flash("City list replaced.");
  }

  function findBest() {
    const best = bestSlot(scan.slots, baseParts.hour);
    if (!best) return;
    setInstant(best.ms);
    setLive(false);
    flash(
      "Best slot: " +
        clockText(best.hour, 0, h12) +
        " in " +
        zoneLabel(base) +
        ". " +
        best.work +
        " of " +
        zones.length +
        " cities are in work hours."
    );
  }

  async function copyOne(z: string) {
    const ok = await copyText(summaryLine(z, instant, h12));
    if (ok) {
      setCopiedId(z);
      window.setTimeout(() => setCopiedId(""), 1500);
      flash(zoneLabel(z) + " time copied.");
    } else {
      flash("Copy was blocked. Long-press the time to copy it.", true);
    }
  }

  async function copyAll() {
    const ok = await copyText(buildSummary(zones, instant, h12, title));
    flash(ok ? "All cities copied. Paste into chat or email." : "Copy was blocked by your browser.", !ok);
  }

  async function shareAll() {
    try {
      await navigator.share({ title: title, text: buildSummary(zones, instant, h12, title) });
    } catch {
      /* the person closed the share sheet */
    }
  }

  function downloadIcs() {
    const content = buildIcs(title, minuteFloor(), duration, zones, h12);
    saveBlob("meeting.ics", new Blob([content], { type: "text/calendar;charset=utf-8" }));
    flash("Downloaded meeting.ics. Open it to add the event to your calendar.");
  }

  function resetAll() {
    const dev = deviceZone();
    let list = DEFAULT_ZONES.slice();
    if (!list.includes(dev)) list = [dev].concat(list).slice(0, MAX_ZONES);
    setBase(dev);
    setZones(list);
    setH12(true);
    setSearch("");
    setTitle("Meeting");
    setDuration(60);
    setInstant(Date.now());
    setLive(true);
    flash("Everything reset to your own time zone.");
  }

  if (!ready) {
    return (
      <div className="card text-sm" aria-busy="true">
        Loading your time zone...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="card space-y-3">
        <h2 className="text-base font-semibold">1. Pick the time in your base city</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="block text-sm">
            <span className="mb-1 block font-medium">Base city</span>
            <select
              className="input w-full"
              value={base}
              onChange={(e) => setBase(e.target.value)}
              aria-label="Base city"
            >
              {zones.map((z) => (
                <option key={z} value={z}>
                  {zoneLabel(z)}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium">Date</span>
            <input
              type="date"
              className="input w-full"
              value={dateStr}
              onChange={(e) => onDateChange(e.target.value)}
              aria-label="Date in base city"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium">Time</span>
            <input
              type="time"
              className="input w-full"
              value={timeStr}
              onChange={(e) => onTimeChange(e.target.value)}
              aria-label="Time in base city"
            />
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={primary} onClick={goNow}>
            <Svg d={ICON_CLOCK} />
            Now
          </button>
          <button type="button" className={btn} onClick={() => nudgeMinutes(-60)}>
            -1 hour
          </button>
          <button type="button" className={btn} onClick={() => nudgeMinutes(60)}>
            +1 hour
          </button>
          <button type="button" className={btn} onClick={() => nudgeDays(-1)}>
            -1 day
          </button>
          <button type="button" className={btn} onClick={() => nudgeDays(1)}>
            +1 day
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="chip min-h-10"
            aria-pressed={h12}
            style={h12 ? activeStyle : borderStyle}
            onClick={() => setH12(true)}
          >
            12-hour
          </button>
          <button
            type="button"
            className="chip min-h-10"
            aria-pressed={!h12}
            style={!h12 ? activeStyle : borderStyle}
            onClick={() => setH12(false)}
          >
            24-hour
          </button>
          <button
            type="button"
            className="chip min-h-10"
            aria-pressed={live}
            style={live ? activeStyle : borderStyle}
            onClick={() => setLive(!live)}
          >
            {live ? "Live clock on" : "Live clock off"}
          </button>
        </div>
      </div>

      <div className="card space-y-3">
        <h2 className="text-base font-semibold">2. Your cities</h2>
        <ul className="space-y-3">
          {zones.map((z) => {
            const p = partsInZone(z, instant);
            const off = offsetMinutes(z, instant);
            const shift = dayShift(z, base, instant);
            const part = dayPart(p.hour);
            const isBase = z === base;
            return (
              <li
                key={z}
                className="rounded-xl border p-3"
                style={isBase ? activeStyle : borderStyle}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="truncate font-semibold">
                      {zoneLabel(z)}
                      {isBase ? " (base)" : ""}
                    </div>
                    <div className="text-xs opacity-70">{offsetLabel(off)}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-semibold tabular-nums">{timeText(p, h12)}</div>
                    <div className="text-sm">{dateText(p)}</div>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full border px-2 py-1" style={{ borderColor: partColor(part) }}>
                    {dayPartLabel(part)}
                  </span>
                  <span className="rounded-full border px-2 py-1" style={borderStyle}>
                    {dayShiftText(shift)}
                  </span>
                  <span className="rounded-full border px-2 py-1" style={borderStyle}>
                    {diffText(off - baseOffset)}
                  </span>
                </div>
                <div className="mt-3 flex gap-2">
                  <button type="button" className={btn + " flex-1"} onClick={() => copyOne(z)}>
                    <Svg d={ICON_COPY} />
                    {copiedId === z ? "Copied" : "Copy"}
                  </button>
                  {!isBase ? (
                    <button type="button" className={ghost} onClick={() => makeBase(z)}>
                      <Svg d={ICON_HOME} />
                      Make base
                    </button>
                  ) : null}
                  {!isBase ? (
                    <button
                      type="button"
                      className={ghost + " min-w-11"}
                      aria-label={"Remove " + zoneLabel(z)}
                      onClick={() => removeZone(z)}
                    >
                      <Svg d={ICON_TRASH} />
                    </button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>

        <div>
          <div className="mb-2 text-sm font-medium">Quick lists</div>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((pr) => (
              <button
                key={pr.id}
                type="button"
                className="chip min-h-10"
                style={borderStyle}
                onClick={() => applyPreset(pr.zones)}
              >
                {pr.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium" htmlFor="tz-search">
            Add a city ({zones.length} of {MAX_ZONES})
          </label>
          <input
            id="tz-search"
            type="search"
            className="input w-full"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Try Karachi, Dubai, Sydney or Pacific"
            autoComplete="off"
          />
          <div className="mt-2 flex flex-wrap gap-2">
            {results.map((r) => (
              <button
                key={r.id}
                type="button"
                className={btn}
                onClick={() => addZone(r.id)}
                disabled={zones.includes(r.id) || zones.length >= MAX_ZONES}
              >
                <Svg d={ICON_PLUS} />
                {r.label}
              </button>
            ))}
            {results.length === 0 ? (
              <p className="text-sm opacity-80">
                No match. Search by the city or country name, or pick a nearby city that shares the same clock.
              </p>
            ) : null}
          </div>
        </div>
      </div>

      <div className="card space-y-3">
        <h2 className="text-base font-semibold">3. Find a time that works for everyone</h2>
        <div className="space-y-1">
          {scan.rows.map((row) => (
            <div key={row.zone} className="flex items-center gap-2">
              <div className="w-24 shrink-0 truncate text-xs">{zoneLabel(row.zone)}</div>
              <div
                className="grid flex-1 gap-px"
                style={{ gridTemplateColumns: "repeat(24, minmax(0, 1fr))" }}
              >
                {row.parts.map((part, idx) => (
                  <div
                    key={idx}
                    title={clockText(idx, 0, h12) + " in " + zoneLabel(base)}
                    style={{
                      height: 14,
                      background: partColor(part),
                      boxShadow: idx === baseParts.hour ? "inset 0 0 0 2px #16a34a" : "none",
                    }}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
        <p className="text-xs opacity-80">
          Each box is one hour of the day on {dateStr} in {zoneLabel(base)} time, midnight on the left. Green is 9 AM to 6 PM, yellow is early or late, grey is night. The outlined box is your chosen time.
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={primary} onClick={findBest}>
            <Svg d={ICON_STAR} />
            Find best time
          </button>
        </div>
        <div>
          <div className="mb-2 text-sm">{goodLabel}</div>
          <div className="flex flex-wrap gap-2">
            {goodSlots.map((s) => (
              <button
                key={s.hour}
                type="button"
                className="chip min-h-10"
                style={borderStyle}
                onClick={() => {
                  setInstant(s.ms);
                  setLive(false);
                }}
              >
                {clockText(s.hour, 0, h12)}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="card space-y-3">
        <h2 className="text-base font-semibold">4. Share it or add it to your calendar</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="mb-1 block font-medium">Meeting name</span>
            <input
              className="input w-full"
              value={title}
              maxLength={MAX_TITLE}
              onChange={(e) => setTitle(e.target.value)}
              aria-label="Meeting name"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium">Length</span>
            <select
              className="input w-full"
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
              aria-label="Meeting length"
            >
              {DURATIONS.map((d) => (
                <option key={d} value={d}>
                  {d} minutes
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={primary} onClick={copyAll}>
            <Svg d={ICON_COPY} />
            Copy all cities
          </button>
          <button type="button" className={btn} onClick={downloadIcs}>
            <Svg d={ICON_DOWNLOAD} />
            Download .ics
          </button>
          {canShare ? (
            <button type="button" className={btn} onClick={shareAll}>
              <Svg d={ICON_SHARE} />
              Share
            </button>
          ) : null}
          <button type="button" className={ghost} onClick={resetAll}>
            <Svg d={ICON_RESET} />
            Reset
          </button>
        </div>
      </div>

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
          <button type="button" className={btn + " flex-1"} onClick={goNow}>
            <Svg d={ICON_CLOCK} />
            Now
          </button>
          <button type="button" className={btn + " flex-1"} onClick={findBest}>
            <Svg d={ICON_STAR} />
            Best time
          </button>
          <button type="button" className={primary + " flex-1"} onClick={copyAll}>
            <Svg d={ICON_COPY} />
            Copy all
          </button>
        </div>
      </div>

      <div className="card space-y-2 text-sm">
        <h2 className="text-base font-semibold">What this tool can do, and its limits</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Compares up to {MAX_ZONES} cities at once, from a list of about 70 well-known cities and the UTC clock.</li>
          <li>Daylight saving is handled for the date you pick, so the gap between two cities can change at certain times of the year.</li>
          <li>Times come from your own device's time zone data. A very old phone may not know a recent rule change.</li>
          <li>Work hours are fixed at 9 AM to 6 PM, and early or late means 7 to 9 AM and 6 to 10 PM. They are a guide, not a rule.</li>
          <li>Dates from 1971 to 2100 are supported. If you pick a time that daylight saving skips, the clock may jump to the nearest valid time.</li>
          <li>The .ics file holds the exact moment in UTC, so your calendar shows it correctly in every time zone.</li>
          <li>Nothing is uploaded. Only your city list and the 12 or 24-hour choice are remembered on this device.</li>
        </ul>
      </div>
    </div>
  );
}
