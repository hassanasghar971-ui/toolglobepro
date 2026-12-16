"use client";

import { useEffect, useRef, useState } from "react";
import {
  FIELD_MAX,
  RANGE_DEG,
  SLOPE_MODES,
  TAB_KEYS,
  TOL_KEYS,
  UNIT_KEYS,
  clamp,
  convertAngle,
  decodeShare,
  defaultSettings,
  demoReading,
  edgeAngle,
  encodeShare,
  exampleSlope,
  flatAngles,
  fmtNum,
  mergeSettings,
  slopeFrom,
  smoothVec,
  toScreen,
  upVector,
} from "../../lib/bubble-level-engine";
import type { Reading, Settings, Vec3 } from "../../lib/bubble-level-engine";
import { T } from "../../lib/bubble-level-text";

const KEY = "tgp-bubble-level-settings";
const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 shrink-0 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const RED = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };

function nowHHMM(): string {
  const d = new Date();
  return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
}

async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    /* fall back below */
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = value;
    ta.setAttribute("readonly", "");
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

export default function BubbleLevelTool() {
  const [s, setS] = useState(defaultSettings());
  const [loaded, setLoaded] = useState(false);
  const [live, setLive] = useState({ x: 0, y: 0, z: 1, ang: 0 } as Reading);
  const [held, setHeld] = useState({ x: 0, y: 0, z: 1, ang: 0 } as Reading);
  const [holding, setHolding] = useState(false);
  const [demo, setDemo] = useState(false);
  const [sensor, setSensor] = useState("wait");
  const [needPerm, setNeedPerm] = useState(false);
  const [permTick, setPermTick] = useState(0);
  const [failed, setFailed] = useState(false);
  const [notice, setNotice] = useState("");
  const [savedAt, setSavedAt] = useState("");
  const [armed, setArmed] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [copiedKey, setCopiedKey] = useState("");
  const undoRef = useRef({ s: defaultSettings() });
  const smoothRef = useRef({ v: { x: 0, y: 0, z: 1 } as Vec3, ang: 0, has: false });
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);
  const copyTimer = useRef(0);
  const resultRef = useRef(null as unknown as HTMLDivElement);

  /* ---------- load and save ---------- */
  useEffect(() => {
    let next = defaultSettings();
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw !== null) next = mergeSettings(JSON.parse(raw));
    } catch {
      /* ignore broken saved data */
    }
    try {
      const h = window.location.hash;
      if (h.indexOf("#s=") === 0) {
        const d = decodeShare(decodeURIComponent(h.slice(3)));
        if (d.ok) next = { ...next, tab: "slope", slopeMode: d.mode, slopeA: d.a, slopeB: d.b };
      }
    } catch {
      /* ignore a broken link */
    }
    setS(next);
    setCanShare(typeof navigator.share === "function");
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    const id = window.setTimeout(() => {
      try {
        window.localStorage.setItem(KEY, JSON.stringify(s));
        setSavedAt(nowHHMM());
      } catch {
        setSavedAt("");
      }
    }, 300);
    return () => window.clearTimeout(id);
  }, [s, loaded]);

  useEffect(() => {
    const w = window as unknown as {
      DeviceOrientationEvent?: { requestPermission?: () => Promise<string> };
    };
    const doe = w.DeviceOrientationEvent;
    setNeedPerm(doe !== undefined && typeof doe.requestPermission === "function");
    return undefined;
  }, []);

  useEffect(() => {
    return () => {
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
      window.clearTimeout(copyTimer.current);
    };
  }, []);

  /* ---------- motion sensor ---------- */
  useEffect(() => {
    if (!loaded) return undefined;
    if (s.tab === "slope") return undefined;
    let got = false;
    const sm = smoothRef.current;
    sm.has = false;
    setSensor("wait");
    setFailed(false);

    const onOri = (e: DeviceOrientationEvent): void => {
      if (e.beta === null) return;
      if (e.gamma === null) return;
      const raw = upVector(e.beta, e.gamma);
      const so = window.screen.orientation;
      sm.ang = so ? so.angle : 0;
      sm.v = sm.has ? smoothVec(sm.v, raw, 0.25) : raw;
      sm.has = true;
      if (!got) {
        got = true;
        setSensor("ok");
      }
    };

    try {
      window.addEventListener("deviceorientation", onOri);
    } catch {
      setFailed(true);
    }

    const tick = window.setInterval(() => {
      if (!sm.has) return;
      const r = toScreen(sm.v, sm.ang);
      setLive((p) =>
        Math.abs(p.x - r.x) < 0.0005 &&
        Math.abs(p.y - r.y) < 0.0005 &&
        Math.abs(p.z - r.z) < 0.0005 &&
        p.ang === r.ang
          ? p
          : r
      );
    }, 80);

    const none = window.setTimeout(() => {
      if (!got) setSensor("none");
    }, 2000);

    return () => {
      window.removeEventListener("deviceorientation", onOri);
      window.clearInterval(tick);
      window.clearTimeout(none);
    };
  }, [loaded, s.tab, permTick]);

  /* ---------- derived values ---------- */
  const active = demo ? true : sensor === "ok";
  const r: Reading = demo ? demoReading(s.tab) : holding ? held : live;
  const tol = Number(s.tol);

  function fmtVal(deg: number): string {
    return fmtNum(convertAngle(Math.abs(deg), s.unit), 1) + (T.unitSuffix[s.unit] ?? "");
  }

  const fl = flatAngles(r);
  const flatZeroSet = s.offX !== 0 ? true : s.offY !== 0;
  const flatZeroUsable = flatZeroSet && s.offFlatAng === r.ang;
  const ax = fl.x - (flatZeroUsable ? s.offX : 0);
  const ay = fl.y - (flatZeroUsable ? s.offY : 0);
  const off = Math.hypot(ax, ay);
  const flatLevel = off <= tol;

  const ed = edgeAngle(r);
  const edgeZeroSet = s.offEdge !== 0;
  const edgeZeroUsable = edgeZeroSet && s.offEdgeAng === r.ang;
  const edgeCal = ed.angle - (edgeZeroUsable ? s.offEdge : 0);
  const edgeLevel = Math.abs(edgeCal) <= tol;

  let sr = slopeFrom("deg", "", "");
  let slopeFail = false;
  try {
    sr = slopeFrom(s.slopeMode, s.slopeA, s.slopeB);
  } catch {
    slopeFail = true;
  }

  let head = T.headNoSensor;
  if (s.tab === "slope") {
    head = sr.ok ? T.headSlope(fmtNum(sr.out.deg, 2), fmtNum(sr.out.pct, 2)) : T.headSlopeNone;
  } else if (active) {
    if (s.tab === "level") {
      head = !fl.ok ? T.headFlatHint : flatLevel ? T.headLevel : T.headOff(fmtVal(off));
    } else {
      head = !ed.ok ? T.headStand : edgeLevel ? T.headLevel : T.headEdge(fmtVal(edgeCal), edgeCal > 0);
    }
  }

  /* ---------- helpers ---------- */
  function patch(p: Partial<Settings>): void {
    setS((prev) => ({ ...prev, ...p }));
  }

  function flash(msg: string): void {
    setNotice(msg);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 4000);
  }

  function goResult(): void {
    window.setTimeout(() => {
      const el = resultRef.current;
      if (!el) return;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      el.focus({ preventScroll: true });
    }, 80);
  }

  function snapshot(): void {
    undoRef.current = { s };
    setCanUndo(true);
  }

  function switchTab(k: string): void {
    patch({ tab: k });
    setHolding(false);
  }

  function loadExample(): void {
    snapshot();
    if (s.tab === "slope") {
      patch(exampleSlope());
    } else {
      setDemo(true);
      setHolding(false);
      flash(T.noticeDemoOn);
      goResult();
      return;
    }
    flash(T.noticeLoaded);
    goResult();
  }

  function stopDemo(): void {
    setDemo(false);
    flash(T.noticeDemoOff);
  }

  function holdTap(): void {
    if (holding) {
      setHolding(false);
      flash(T.noticeResumed);
      return;
    }
    setHeld(r);
    setHolding(true);
    flash(T.noticeHeld(head));
  }

  function zeroTap(): void {
    if (demo) {
      flash(T.noticeDemoNoZero);
      return;
    }
    if (!active) {
      flash(T.noticeNoSensor);
      return;
    }
    if (s.tab === "level") {
      if (!fl.ok) {
        flash(T.noticeLayFlat);
        return;
      }
      snapshot();
      patch({ offX: fl.x, offY: fl.y, offFlatAng: r.ang });
    } else {
      if (!ed.ok) {
        flash(T.noticeStandUp);
        return;
      }
      snapshot();
      patch({ offEdge: ed.angle, offEdgeAng: r.ang });
    }
    flash(T.noticeZeroSet);
  }

  function clearZeroTap(): void {
    snapshot();
    if (s.tab === "level") patch({ offX: 0, offY: 0, offFlatAng: 0 });
    else patch({ offEdge: 0, offEdgeAng: 0 });
    flash(T.noticeZeroCleared);
  }

  async function askPerm(): Promise<void> {
    try {
      const w = window as unknown as {
        DeviceOrientationEvent?: { requestPermission?: () => Promise<string> };
      };
      const doe = w.DeviceOrientationEvent;
      const fn = doe ? doe.requestPermission : undefined;
      if (typeof fn !== "function") return;
      const res = await fn.call(doe);
      if (res === "granted") {
        setPermTick((n) => n + 1);
        flash(T.noticePermOk);
      } else {
        flash(T.noticePermNo);
      }
    } catch {
      flash(T.noticePermNo);
    }
  }

  function resetTap(): void {
    if (!armed) {
      setArmed(true);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => setArmed(false), 5000);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    snapshot();
    setS(defaultSettings());
    setDemo(false);
    setHolding(false);
    flash(T.noticeReset);
  }

  function undoTap(): void {
    if (!canUndo) {
      flash(T.noticeNoUndo);
      return;
    }
    setS(undoRef.current.s);
    setCanUndo(false);
    flash(T.noticeUndo);
  }

  const rows = sr.ok
    ? [
        { k: "deg", label: T.rowDeg, value: fmtNum(sr.out.deg, 2) + "\u00b0" },
        { k: "pct", label: T.rowPct, value: fmtNum(sr.out.pct, 2) + " %" },
        {
          k: "ratio",
          label: T.rowRatio,
          value: sr.out.flat ? T.flatRatio : T.ratioValue(fmtNum(sr.out.ratio, 2)),
        },
        { k: "mmm", label: T.rowMmm, value: fmtNum(sr.out.mmm, 1) + " mm per m" },
      ]
    : [];

  async function copyRow(k: string, value: string): Promise<void> {
    const ok = await copyText(value);
    if (ok) {
      setCopiedKey(k);
      window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopiedKey(""), 1500);
      flash(T.noticeRowCopied);
    } else {
      flash(T.copyFail);
    }
  }

  async function copyAll(): Promise<void> {
    if (rows.length === 0) {
      flash(T.noticeNothing);
      return;
    }
    const ok = await copyText(rows.map((x) => x.label + ": " + x.value).join("\n"));
    flash(ok ? T.noticeCopied : T.copyFail);
  }

  function linkNow(): string {
    return (
      window.location.origin +
      window.location.pathname +
      "#s=" +
      encodeURIComponent(encodeShare(s.slopeMode, s.slopeA, s.slopeB))
    );
  }

  async function copyLinkTap(): Promise<void> {
    if (!sr.ok) {
      flash(T.noticeNothing);
      return;
    }
    const ok = await copyText(linkNow());
    flash(ok ? T.noticeLinkCopied : T.copyFail);
  }

  async function shareTap(): Promise<void> {
    if (!sr.ok) {
      flash(T.noticeNothing);
      return;
    }
    try {
      await navigator.share({ url: linkNow() });
    } catch {
      /* cancelled by the user */
    }
  }

  /* ---------- bubble geometry ---------- */
  let nx = ax / RANGE_DEG;
  let ny = ay / RANGE_DEG;
  const nm = Math.hypot(nx, ny);
  if (nm > 1) {
    nx = nx / nm;
    ny = ny / nm;
  }
  const cx = 100 + nx * 70;
  const cy = 100 - ny * 70;
  const tolR = Math.max(5, (tol / RANGE_DEG) * 70);
  const bx = 150 + clamp(edgeCal / RANGE_DEG, -1, 1) * 110;
  const tolW = Math.max(4, (tol / RANGE_DEG) * 110);

  const modeLabelA = T.slopeFieldLabel[s.slopeMode] ?? "";
  const modeHelpA = T.slopeFieldHelp[s.slopeMode] ?? "";
  let slopeMsg = "";
  if (!sr.ok) {
    slopeMsg =
      sr.reason === "range"
        ? T.rangeMsg[s.slopeMode] ?? ""
        : sr.reason === "rangeB"
          ? T.rangeB
          : T.slopeErr[sr.reason] ?? "";
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={T.tabLabel}>
        {TAB_KEYS.map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={s.tab === k}
            onClick={() => switchTab(k)}
            className="chip min-h-11 shrink-0 whitespace-nowrap"
            style={s.tab === k ? ACTIVE : BORDER}
          >
            {T.tabs[k] ?? k}
          </button>
        ))}
      </div>

      {s.tab !== "slope" ? (
        <div className="card flex flex-col gap-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold">{T.settingsTitle}</h2>
            <button type="button" onClick={loadExample} className={"btn-secondary " + BTN}>
              {T.loadExample}
            </button>
          </div>

          <div className="flex flex-col gap-1">
            <p className="text-sm font-medium">{T.unitLabel}</p>
            <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={T.unitLabel}>
              {UNIT_KEYS.map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={s.unit === k}
                  onClick={() => patch({ unit: k })}
                  className="chip min-h-11 shrink-0 whitespace-nowrap"
                  style={s.unit === k ? ACTIVE : BORDER}
                >
                  {T.units[k] ?? k}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <p className="text-sm font-medium">{T.tolLabel}</p>
            <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={T.tolLabel}>
              {TOL_KEYS.map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={s.tol === k}
                  onClick={() => patch({ tol: k })}
                  className="chip min-h-11 shrink-0 whitespace-nowrap"
                  style={s.tol === k ? ACTIVE : BORDER}
                >
                  {T.tolChip(k)}
                </button>
              ))}
            </div>
          </div>

          <p className="text-xs opacity-80">
            {s.tab === "level"
              ? flatZeroUsable
                ? T.zeroOnFlat(fmtVal(s.offX), fmtVal(s.offY))
                : T.zeroOff
              : edgeZeroUsable
                ? T.zeroOnEdge(fmtVal(s.offEdge))
                : T.zeroOff}
          </p>
          {(s.tab === "level" && flatZeroSet && !flatZeroUsable && active) ||
          (s.tab === "edge" && edgeZeroSet && !edgeZeroUsable && active) ? (
            <p className="rounded-xl border p-2 text-xs" style={AMBER}>
              {T.zeroStale}
            </p>
          ) : null}
          <p className="text-xs opacity-80">
            {(savedAt !== "" ? T.savedAt(savedAt) + ". " : "") + T.savedNote}
          </p>
        </div>
      ) : null}

      <div ref={resultRef} tabIndex={-1} className="card flex flex-col gap-3 p-4 outline-none">
        <h2 className="text-base font-semibold">{s.tab === "slope" ? T.slopeTitle : T.resultTitle}</h2>

        {s.tab !== "slope" ? (
          <>
            {failed ? (
              <div className="flex flex-col gap-2 rounded-xl border p-3" style={RED} role="alert">
                <p className="text-sm">{T.sensorFail}</p>
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className={"btn-secondary " + BTN}
                >
                  {T.refreshPage}
                </button>
              </div>
            ) : null}

            {demo ? (
              <div className="flex flex-col gap-2 rounded-xl border p-3" style={AMBER}>
                <p className="text-sm">{T.demoBanner}</p>
                <button type="button" onClick={stopDemo} className={"btn-secondary " + BTN}>
                  {T.demoStop}
                </button>
              </div>
            ) : null}

            {!demo && sensor === "wait" ? <p className="text-sm opacity-80">{T.waiting}</p> : null}

            {!demo && sensor === "none" ? (
              <div className="flex flex-col gap-2 rounded-xl border p-3" style={AMBER}>
                <p className="text-sm">{T.noSensor}</p>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {needPerm ? (
                    <button type="button" onClick={askPerm} className={"btn-primary " + BTN}>
                      {T.allowSensor}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className={"btn-secondary " + BTN}
                  >
                    {T.refreshPage}
                  </button>
                </div>
              </div>
            ) : null}

            {holding && !demo ? (
              <p className="rounded-xl border p-2 text-xs" style={AMBER}>
                {T.holdingBanner}
              </p>
            ) : null}

            {active && s.tab === "level" && !fl.ok ? (
              <p className="rounded-xl border p-3 text-sm" style={AMBER}>
                {fl.faceDown ? T.faceDown : T.layFlat}
              </p>
            ) : null}

            {active && s.tab === "level" && fl.ok ? (
              <>
                <svg
                  viewBox="0 0 200 200"
                  role="img"
                  aria-label={T.bubbleAlt(head)}
                  className="mx-auto h-auto w-full max-w-xs"
                >
                  <circle cx="100" cy="100" r="92" fill="none" stroke="rgba(128,128,128,0.6)" strokeWidth="3" />
                  <line x1="8" y1="100" x2="192" y2="100" stroke="rgba(128,128,128,0.35)" strokeWidth="1" />
                  <line x1="100" y1="8" x2="100" y2="192" stroke="rgba(128,128,128,0.35)" strokeWidth="1" />
                  <circle
                    cx="100"
                    cy="100"
                    r={tolR}
                    fill="none"
                    stroke="rgba(128,128,128,0.8)"
                    strokeWidth="2"
                    strokeDasharray="4 3"
                  />
                  <circle
                    cx={cx}
                    cy={cy}
                    r="14"
                    fill={flatLevel ? "rgba(34,197,94,0.6)" : "rgba(245,158,11,0.6)"}
                    stroke={flatLevel ? "rgba(34,197,94,1)" : "rgba(245,158,11,1)"}
                    strokeWidth="2"
                  />
                </svg>
                <p className="text-center text-2xl font-semibold">{head}</p>
                <div className="flex flex-col gap-1 text-sm">
                  <p>
                    {Math.abs(ax) < 0.05
                      ? T.evenLR
                      : ax > 0
                        ? T.dirRight(fmtVal(ax))
                        : T.dirLeft(fmtVal(ax))}
                  </p>
                  <p>
                    {Math.abs(ay) < 0.05
                      ? T.evenTB
                      : ay > 0
                        ? T.dirTop(fmtVal(ay))
                        : T.dirBottom(fmtVal(ay))}
                  </p>
                  <p>{T.offTotal(fmtVal(off))}</p>
                </div>
                <p className="text-xs opacity-80">{T.rangeNote}</p>
              </>
            ) : null}

            {active && s.tab === "edge" && !ed.ok ? (
              <p className="rounded-xl border p-3 text-sm" style={AMBER}>
                {T.standUp}
              </p>
            ) : null}

            {active && s.tab === "edge" && ed.ok ? (
              <>
                <svg
                  viewBox="0 0 300 90"
                  role="img"
                  aria-label={T.bubbleAlt(head)}
                  className="mx-auto h-auto w-full max-w-md"
                >
                  <rect
                    x="10"
                    y="20"
                    width="280"
                    height="50"
                    rx="25"
                    fill="none"
                    stroke="rgba(128,128,128,0.6)"
                    strokeWidth="3"
                  />
                  <line
                    x1={150 - tolW}
                    y1="20"
                    x2={150 - tolW}
                    y2="70"
                    stroke="rgba(128,128,128,0.8)"
                    strokeWidth="2"
                    strokeDasharray="4 3"
                  />
                  <line
                    x1={150 + tolW}
                    y1="20"
                    x2={150 + tolW}
                    y2="70"
                    stroke="rgba(128,128,128,0.8)"
                    strokeWidth="2"
                    strokeDasharray="4 3"
                  />
                  <circle
                    cx={bx}
                    cy="45"
                    r="18"
                    fill={edgeLevel ? "rgba(34,197,94,0.6)" : "rgba(245,158,11,0.6)"}
                    stroke={edgeLevel ? "rgba(34,197,94,1)" : "rgba(245,158,11,1)"}
                    strokeWidth="2"
                  />
                </svg>
                <p className="text-center text-2xl font-semibold">{head}</p>
                <p className="text-sm">
                  {Math.abs(edgeCal) < 0.05 ? T.edgeEven : T.edgeLine(fmtVal(edgeCal), edgeCal > 0)}
                </p>
                <p className="text-xs opacity-80">{T.rangeNote}</p>
              </>
            ) : null}
          </>
        ) : (
          <>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs opacity-80">{T.slopeHelp}</p>
              <button type="button" onClick={loadExample} className={"btn-secondary " + BTN}>
                {T.loadExample}
              </button>
            </div>

            <div className="flex flex-col gap-1">
              <p className="text-sm font-medium">{T.slopeModeLabel}</p>
              <div
                className="flex gap-2 overflow-x-auto pb-1"
                role="group"
                aria-label={T.slopeModeLabel}
              >
                {SLOPE_MODES.map((k) => (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={s.slopeMode === k}
                    onClick={() => patch({ slopeMode: k })}
                    className="chip min-h-11 shrink-0 whitespace-nowrap"
                    style={s.slopeMode === k ? ACTIVE : BORDER}
                  >
                    {T.slopeModes[k] ?? k}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="bl-a" className="text-sm font-medium">
                {modeLabelA}
              </label>
              <input
                id="bl-a"
                type="text"
                inputMode="decimal"
                dir="ltr"
                autoComplete="off"
                maxLength={FIELD_MAX}
                value={s.slopeA}
                onChange={(e) => patch({ slopeA: e.target.value.slice(0, FIELD_MAX) })}
                className="input w-full min-h-11"
              />
              <p className="text-xs opacity-80">{modeHelpA}</p>
            </div>

            {s.slopeMode === "riserun" ? (
              <div className="flex flex-col gap-1">
                <label htmlFor="bl-b" className="text-sm font-medium">
                  {T.runLabel}
                </label>
                <input
                  id="bl-b"
                  type="text"
                  inputMode="decimal"
                  dir="ltr"
                  autoComplete="off"
                  maxLength={FIELD_MAX}
                  value={s.slopeB}
                  onChange={(e) => patch({ slopeB: e.target.value.slice(0, FIELD_MAX) })}
                  className="input w-full min-h-11"
                />
              </div>
            ) : null}

            {slopeFail ? (
              <p className="rounded-xl border p-3 text-sm" style={RED} role="alert">
                {T.slopeFail}
              </p>
            ) : null}

            {!slopeFail && !sr.ok ? (
              <p
                className="rounded-xl border p-3 text-sm"
                style={sr.reason === "empty" ? BORDER : AMBER}
              >
                {slopeMsg}
              </p>
            ) : null}

            {sr.ok ? (
              <ul className="flex list-none flex-col gap-2 p-0">
                {rows.map((x) => (
                  <li
                    key={x.k}
                    className="flex items-center justify-between gap-2 rounded-xl border p-3"
                    style={BORDER}
                  >
                    <div className="min-w-0">
                      <p className="text-xs opacity-80">{x.label}</p>
                      <p className="break-all text-lg font-semibold">{x.value}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyRow(x.k, x.value)}
                      className={"btn-secondary " + BTN}
                    >
                      {copiedKey === x.k ? T.copied : T.copy}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}

            {sr.ok ? <p className="text-xs opacity-80">{T.linkWarn}</p> : null}
            <p className="text-xs opacity-80">
              {(savedAt !== "" ? T.savedAt(savedAt) + ". " : "") + T.savedNote}
            </p>
          </>
        )}
      </div>

      <div className="card p-4">
        <h2 className="text-base font-semibold">{T.limitsTitle}</h2>
        <ul className="mt-2 list-disc space-y-1 ps-5 text-sm">
          {T.limits.map((line, i) => (
            <li key={i} className="text-start">
              {line}
            </li>
          ))}
        </ul>
      </div>

      <p className="text-xs opacity-80">{T.privacy}</p>

      <div
        className="sticky bottom-0 z-10 flex flex-col gap-1 rounded-xl border p-2"
        style={{
          background: "rgba(128,128,128,0.2)",
          backdropFilter: "blur(10px)",
          borderColor: "rgba(128,128,128,0.35)",
        }}
      >
        <p className="text-sm font-semibold">{head}</p>
        <p className="min-h-5 text-xs" role="status" aria-live="polite">
          {notice}
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {s.tab === "slope" ? (
            <>
              <button type="button" onClick={copyAll} className={"btn-primary " + BTN}>
                {T.copyResults}
              </button>
              <button type="button" onClick={copyLinkTap} className={"btn-secondary " + BTN}>
                {T.copyLink}
              </button>
              {canShare ? (
                <button type="button" onClick={shareTap} className={"btn-secondary " + BTN}>
                  {T.shareLink}
                </button>
              ) : null}
            </>
          ) : (
            <>
              <button type="button" onClick={holdTap} className={"btn-primary " + BTN}>
                {holding ? T.resume : T.hold}
              </button>
              <button type="button" onClick={zeroTap} className={"btn-secondary " + BTN}>
                {T.setZero}
              </button>
              <button type="button" onClick={clearZeroTap} className={"btn-ghost " + BTN}>
                {T.clearZero}
              </button>
            </>
          )}
          <button type="button" onClick={loadExample} className={"btn-secondary " + BTN}>
            {T.loadExample}
          </button>
          <button type="button" onClick={undoTap} disabled={!canUndo} className={"btn-ghost " + BTN}>
            {T.undo}
          </button>
          <button type="button" onClick={resetTap} className={"btn-ghost " + BTN}>
            {armed ? T.resetArmed : T.reset}
          </button>
        </div>
      </div>
    </div>
  );
}
