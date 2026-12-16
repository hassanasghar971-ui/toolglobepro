"use client";

import { useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { T } from "../../lib/screen-test-text";
import {
  CELL_KEYS,
  CELL_SIZES,
  DEFAULT_SETTINGS,
  EMPTY_REFRESH,
  MEASURE_MS,
  TAB_KEYS,
  cellsOnSegment,
  colourScreens,
  estimateRefresh,
  greyHex,
  greyScreens,
  isBackTap,
  makeGrid,
  mergeSettings,
  pad2,
  percentOf,
  stepIndex,
} from "../../lib/screen-test-engine";
import type {
  Grid,
  RefreshResult,
  ScreenDef,
  Settings,
} from "../../lib/screen-test-engine";

const KEY = "tgp-screen-test-settings";
const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 shrink-0 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = {
  borderColor: "rgba(34,197,94,0.8)",
  background: "rgba(34,197,94,0.15)",
};
const AMBER = {
  borderColor: "rgba(245,158,11,0.7)",
  background: "rgba(245,158,11,0.12)",
};
const RED = {
  borderColor: "rgba(239,68,68,0.7)",
  background: "rgba(239,68,68,0.1)",
};
const OVERLAY_BTN = {
  background: "rgba(0,0,0,0.85)",
  color: "#ffffff",
  borderColor: "rgba(255,255,255,0.7)",
};

interface LastTouch {
  touched: number;
  total: number;
  max: number;
  cols: number;
  rows: number;
}

function prefersReduced(): boolean {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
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
    const ta = document.createElement("textarea");
    ta.value = text;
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

function paintCell(
  ctx: CanvasRenderingContext2D,
  g: Grid,
  i: number,
  on: boolean,
) {
  const x = (i % g.cols) * g.cw;
  const y = Math.floor(i / g.cols) * g.ch;
  ctx.fillStyle = on ? "#16a34a" : "#0b1220";
  ctx.fillRect(x, y, g.cw, g.ch);
  ctx.strokeStyle = "rgba(255,255,255,0.3)";
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, g.cw - 1, g.ch - 1);
}

function paintAll(ctx: CanvasRenderingContext2D, g: Grid, touched: number[]) {
  for (let i = 0; i < g.total; i++) {
    paintCell(ctx, g, i, (touched[i] ?? 0) === 1);
  }
}

function Row(props: {
  label: string;
  value: string;
  copyLabel: string;
  onCopy: (v: string) => void;
}) {
  return (
    <div
      className="flex items-center justify-between gap-2 rounded-lg border p-2"
      style={BORDER}
    >
      <div className="min-w-0">
        <p className="text-xs opacity-70">{props.label}</p>
        <p className="break-words text-base font-semibold">{props.value}</p>
      </div>
      <button
        type="button"
        className={BTN + " btn-secondary rounded-lg px-3"}
        onClick={() => props.onCopy(props.value)}
        aria-label={props.copyLabel + ": " + props.label}
      >
        {props.copyLabel}
      </button>
    </div>
  );
}

export default function ScreenTestTool() {
  const [st, setSt] = useState<Settings>({ ...DEFAULT_SETTINGS });
  const [loaded, setLoaded] = useState(false);
  const [savedAt, setSavedAt] = useState("");
  const [mode, setMode] = useState("");
  const [index, setIndex] = useState(0);
  const [showBar, setShowBar] = useState(true);
  const [touchCount, setTouchCount] = useState(0);
  const [touchTotal, setTouchTotal] = useState(0);
  const [fingers, setFingers] = useState(0);
  const [fingersMax, setFingersMax] = useState(0);
  const [lastTouch, setLastTouch] = useState<LastTouch>({
    touched: 0,
    total: 0,
    max: 0,
    cols: 0,
    rows: 0,
  });
  const [refresh, setRefresh] = useState<RefreshResult>({ ...EMPTY_REFRESH });
  const [running, setRunning] = useState(false);
  const [refreshMsg, setRefreshMsg] = useState("");
  const [fullNote, setFullNote] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [armed, setArmed] = useState(false);

  const overlayRef = useRef(null as unknown as HTMLDivElement);
  const wrapRef = useRef(null as unknown as HTMLDivElement);
  const canvasRef = useRef(null as unknown as HTMLCanvasElement);
  const resultRef = useRef(null as unknown as HTMLDivElement);
  const trackRef = useRef(null as unknown as HTMLDivElement);
  const dotRef = useRef(null as unknown as HTMLDivElement);
  const openerRef = useRef(null as unknown as HTMLElement);
  const modeRef = useRef("");
  const gridRef = useRef(makeGrid(1, 1, 64));
  const touchedRef = useRef([] as number[]);
  const countRef = useRef(0);
  const maxRef = useRef(0);
  const doneRef = useRef(false);
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const pressTimer = useRef(0);
  const longFired = useRef(false);
  const fsActive = useRef(false);
  const armTimer = useRef(0);
  const rafRef = useRef(0);

  function say(m: string) {
    setNotice(m);
  }

  function clock(): string {
    const d = new Date();
    return pad2(d.getHours()) + ":" + pad2(d.getMinutes());
  }

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) setSt(mergeSettings(JSON.parse(raw)));
    } catch {
      /* nothing saved yet */
    }
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    const id = window.setTimeout(() => {
      try {
        window.localStorage.setItem(KEY, JSON.stringify(st));
        setSavedAt(clock());
      } catch {
        setSavedAt("");
      }
    }, 300);
    return () => window.clearTimeout(id);
  }, [st, loaded]);

  useEffect(() => {
    modeRef.current = mode;
    return undefined;
  }, [mode]);

  useEffect(() => {
    return () => {
      window.cancelAnimationFrame(rafRef.current);
      window.clearTimeout(armTimer.current);
      window.clearTimeout(pressTimer.current);
      try {
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => undefined);
        }
      } catch {
        /* nothing */
      }
    };
  }, []);

  function focusResult() {
    window.setTimeout(() => {
      const el = resultRef.current;
      if (!el) return;
      try {
        el.focus();
        el.scrollIntoView({
          block: "center",
          behavior: prefersReduced() ? "auto" : "smooth",
        });
      } catch {
        /* nothing */
      }
    }, 80);
  }

  function finishClose() {
    const wasTouch = modeRef.current === "touch";
    const hadTouches = countRef.current > 0;
    if (wasTouch && hadTouches) {
      const g = gridRef.current;
      setLastTouch({
        touched: countRef.current,
        total: g.total,
        max: maxRef.current,
        cols: g.cols,
        rows: g.rows,
      });
    }
    pointersRef.current.clear();
    setFingers(0);
    setMode("");
    if (wasTouch && hadTouches) {
      focusResult();
      return;
    }
    const el = openerRef.current;
    if (el) {
      window.setTimeout(() => {
        try {
          el.focus();
        } catch {
          /* nothing */
        }
      }, 50);
    }
  }

  function closeTest() {
    fsActive.current = false;
    try {
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => undefined);
      }
    } catch {
      /* nothing */
    }
    finishClose();
  }

  useEffect(() => {
    const onFs = () => {
      if (document.fullscreenElement) return;
      if (!fsActive.current) return;
      fsActive.current = false;
      finishClose();
    };
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  useEffect(() => {
    if (mode === "") return undefined;
    const el = overlayRef.current;
    if (el) {
      try {
        el.focus();
      } catch {
        /* nothing */
      }
    }
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (st.full && el && typeof el.requestFullscreen === "function") {
      el.requestFullscreen()
        .then(() => {
          fsActive.current = true;
        })
        .catch(() => {
          fsActive.current = false;
          setFullNote(T.fullDenied);
        });
    }
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mode]);

  useEffect(() => {
    if (mode === "") return undefined;
    if (mode === "touch") return undefined;
    if (!showBar) return undefined;
    const id = window.setTimeout(() => setShowBar(false), 3500);
    return () => window.clearTimeout(id);
  }, [mode, showBar]);

  const screens: ScreenDef[] =
    mode === "colours"
      ? colourScreens(st.extra)
      : mode === "greys"
        ? greyScreens()
        : [];

  function step(dir: number) {
    const n = screens.length;
    setIndex((p) => stepIndex(p, dir, n));
  }

  useEffect(() => {
    if (mode === "") return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeTest();
        return;
      }
      if (mode === "touch") return;
      if (e.key === "ArrowRight") step(1);
      if (e.key === "PageDown") step(1);
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "PageUp") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode, st.extra]);

  function setupTouch(force: boolean) {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap) return;
    if (!canvas) return;
    try {
      const rect = wrap.getBoundingClientRect();
      const w = Math.floor(rect.width);
      const h = Math.floor(rect.height);
      if (w < 40) return;
      if (h < 40) return;
      const old = gridRef.current;
      if (!force) {
        if (old.w === w) {
          if (old.h === h) return;
        }
      }
      const hadTouches = countRef.current > 0;
      const dpr = Math.min(
        2,
        window.devicePixelRatio > 0 ? window.devicePixelRatio : 1,
      );
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = w + "px";
      canvas.style.height = h + "px";
      const g = makeGrid(w, h, CELL_SIZES[st.cell] ?? 64);
      gridRef.current = g;
      touchedRef.current = new Array<number>(g.total).fill(0);
      countRef.current = 0;
      maxRef.current = 0;
      doneRef.current = false;
      pointersRef.current.clear();
      setTouchTotal(g.total);
      setTouchCount(0);
      setFingers(0);
      setFingersMax(0);
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        paintAll(ctx, g, touchedRef.current);
      }
      if (hadTouches) {
        if (!force) say(T.touchResized);
      }
    } catch {
      setError(T.startFail);
    }
  }

  useEffect(() => {
    if (mode !== "touch") return undefined;
    setupTouch(true);
    const onResize = () => setupTouch(false);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
    };
  }, [mode, st.cell]);

  function localPoint(e: ReactPointerEvent<HTMLCanvasElement>) {
    const c = canvasRef.current;
    if (!c) return { x: 0, y: 0 };
    const r = c.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  function markCells(list: number[]) {
    const c = canvasRef.current;
    const ctx = c ? c.getContext("2d") : null;
    const g = gridRef.current;
    let changed = false;
    for (const idx of list) {
      if ((touchedRef.current[idx] ?? 0) === 0) {
        touchedRef.current[idx] = 1;
        countRef.current = countRef.current + 1;
        changed = true;
        if (ctx) paintCell(ctx, g, idx, true);
      }
    }
    if (changed) {
      setTouchCount(countRef.current);
      if (countRef.current >= g.total) {
        if (!doneRef.current) {
          doneRef.current = true;
          say(T.touchDone);
        }
      }
    }
  }

  function syncFingers() {
    const n = pointersRef.current.size;
    if (n > maxRef.current) maxRef.current = n;
    setFingers(n);
    setFingersMax(maxRef.current);
  }

  function touchDown(e: ReactPointerEvent<HTMLCanvasElement>) {
    const p = localPoint(e);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* mouse or old browser */
    }
    pointersRef.current.set(e.pointerId, p);
    markCells(cellsOnSegment(p.x, p.y, p.x, p.y, gridRef.current));
    syncFingers();
  }

  function touchMove(e: ReactPointerEvent<HTMLCanvasElement>) {
    const prev = pointersRef.current.get(e.pointerId);
    if (!prev) return;
    const p = localPoint(e);
    pointersRef.current.set(e.pointerId, p);
    markCells(cellsOnSegment(prev.x, prev.y, p.x, p.y, gridRef.current));
  }

  function touchEnd(e: ReactPointerEvent<HTMLCanvasElement>) {
    pointersRef.current.delete(e.pointerId);
    syncFingers();
  }

  function fillDown() {
    longFired.current = false;
    window.clearTimeout(pressTimer.current);
    pressTimer.current = window.setTimeout(() => {
      longFired.current = true;
      setShowBar(true);
    }, 600);
  }

  function fillUp(e: ReactPointerEvent<HTMLDivElement>) {
    window.clearTimeout(pressTimer.current);
    if (longFired.current) {
      longFired.current = false;
      return;
    }
    const r = e.currentTarget.getBoundingClientRect();
    step(isBackTap(e.clientX - r.left, r.width) ? -1 : 1);
  }

  function fillCancel() {
    window.clearTimeout(pressTimer.current);
    longFired.current = false;
  }

  function openTest(m: string) {
    try {
      setError("");
      setFullNote("");
      setNotice("");
      if (document.activeElement instanceof HTMLElement) {
        openerRef.current = document.activeElement;
      }
      setIndex(0);
      setShowBar(true);
      setMode(m);
    } catch {
      setError(T.startFail);
    }
  }

  function moveDot(t: number, reduce: boolean) {
    if (reduce) return;
    const d = dotRef.current;
    const track = trackRef.current;
    if (!d) return;
    if (!track) return;
    const room = Math.max(0, track.clientWidth - 40);
    const p = (t % 2000) / 2000;
    const tri = p < 0.5 ? p * 2 : 2 - p * 2;
    d.style.transform = "translateX(" + Math.round(tri * room) + "px)";
  }

  function measure() {
    if (running) return;
    setError("");
    setRefreshMsg("");
    setRefresh({ ...EMPTY_REFRESH });
    setRunning(true);
    say(T.measuring);
    const stamps: number[] = [];
    let cancelled = false;
    const onVis = () => {
      if (document.hidden) cancelled = true;
    };
    document.addEventListener("visibilitychange", onVis);
    const done = () => {
      document.removeEventListener("visibilitychange", onVis);
    };
    const reduce = prefersReduced();
    try {
      const tick = (t: number) => {
        try {
          stamps.push(t);
          moveDot(t, reduce);
          if (cancelled) {
            done();
            setRunning(false);
            setRefreshMsg(T.refreshHidden);
            say(T.refreshHidden);
            return;
          }
          const first = stamps[0] ?? t;
          if (t - first >= MEASURE_MS) {
            done();
            setRunning(false);
            const r = estimateRefresh(stamps);
            if (!r.ok) {
              setRefreshMsg(T.refreshFew);
              say(T.refreshFew);
              return;
            }
            setRefresh(r);
            say(T.refreshDone(r.shown));
            focusResult();
            return;
          }
          rafRef.current = window.requestAnimationFrame(tick);
        } catch {
          done();
          setRunning(false);
          setError(T.measureFail);
        }
      };
      rafRef.current = window.requestAnimationFrame(tick);
    } catch {
      done();
      setRunning(false);
      setError(T.measureFail);
    }
  }

  function startCurrent() {
    if (st.tab === "refresh") {
      measure();
      return;
    }
    openTest(st.tab);
  }

  function loadExample() {
    setSt({ ...st, tab: "colours", extra: true });
    openTest("colours");
    say(T.exampleStarted);
  }

  function doReset() {
    if (!armed) {
      setArmed(true);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => setArmed(false), 5000);
      say(T.tapAgain);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    setSt({ ...DEFAULT_SETTINGS });
    setRefresh({ ...EMPTY_REFRESH });
    setLastTouch({ touched: 0, total: 0, max: 0, cols: 0, rows: 0 });
    setRefreshMsg("");
    setFullNote("");
    setError("");
    say(T.resetDone);
  }

  async function copyOne(v: string) {
    const ok = await copyText(v);
    say(ok ? T.copied : T.copyFail);
  }

  const refreshLines: string[] = refresh.ok
    ? [
        T.rowRate + ": " + T.refreshValue(refresh.shown),
        T.rowFrames + ": " + T.framesValue(refresh.frames),
        T.rowGap + ": " + T.msValue(refresh.medianMs),
        T.rowSlow + ": " + T.msValue(refresh.slowestMs),
      ]
    : [];

  const touchLines: string[] =
    lastTouch.total > 0
      ? [
          T.rowTouched +
            ": " +
            T.rowTouchedValue(
              lastTouch.touched,
              lastTouch.total,
              percentOf(lastTouch.touched, lastTouch.total),
            ),
          T.rowFingers + ": " + lastTouch.max,
          T.rowGrid + ": " + T.gridInfo(lastTouch.cols, lastTouch.rows),
        ]
      : [];

  const guideList: ScreenDef[] =
    st.tab === "colours"
      ? colourScreens(st.extra)
      : st.tab === "greys"
        ? greyScreens()
        : [];

  let headline = T.headReady[st.tab] ?? "";
  if (st.tab === "refresh") {
    if (refresh.ok) headline = T.headRefresh(refresh.shown);
  }
  if (st.tab === "touch") {
    if (lastTouch.total > 0) {
      headline = T.headTouch(lastTouch.touched, lastTouch.total);
    }
  }
  if (running) headline = T.measuring;

  const fullBox = (
    <label className="flex min-h-11 items-center gap-3 text-sm">
      <input
        type="checkbox"
        className="h-5 w-5"
        checked={st.full}
        onChange={(e) => setSt({ ...st, full: e.target.checked })}
      />
      {T.fullLabel}
    </label>
  );

  const atEnd = mode === "colours" || mode === "greys" ? index >= screens.length : false;
  const cur = screens[index];
  const curName = cur ? (T.screenNames[cur.id] ?? cur.id) : "";
  const overlayLabel = atEnd
    ? T.finishedTitle
    : T.position(index + 1, screens.length, curName);
  const barOn = showBar ? true : atEnd;

  function renderFill(def: ScreenDef) {
    if (def.kind === "bars") {
      return (
        <div className="flex h-full w-full">
          {def.values.map((v, i) => (
            <div
              key={i}
              className="h-full flex-1"
              style={{ background: greyHex(v) }}
            />
          ))}
        </div>
      );
    }
    if (def.kind === "ramp") {
      return (
        <div
          className="h-full w-full"
          style={{ background: "linear-gradient(to right, #000000, #ffffff)" }}
        />
      );
    }
    return <div className="h-full w-full" style={{ background: def.color }} />;
  }

  const colourOverlay = (
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-label={T.overlayLabel}
      tabIndex={-1}
      className="fixed inset-0 z-[100] outline-none"
      style={{ background: "#000000", overscrollBehavior: "contain" }}
    >
      <p className="sr-only" role="status" aria-live="polite">
        {overlayLabel}
      </p>
      {atEnd ? (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center"
          style={{ background: "#111827", color: "#ffffff" }}
        >
          <p className="text-xl font-semibold">{T.finishedTitle}</p>
          <p className="text-sm">{T.finishedHelp}</p>
        </div>
      ) : (
        <div
          className="absolute inset-0"
          aria-hidden="true"
          style={{ touchAction: "none" }}
          onPointerDown={fillDown}
          onPointerUp={fillUp}
          onPointerCancel={fillCancel}
          onContextMenu={(e) => e.preventDefault()}
        >
          {cur ? renderFill(cur) : null}
        </div>
      )}
      <div
        className="absolute inset-x-0 bottom-0 flex flex-col gap-1 p-2"
        style={{
          background: "rgba(0,0,0,0.82)",
          color: "#ffffff",
          opacity: barOn ? 1 : 0,
          pointerEvents: barOn ? "auto" : "none",
        }}
        onFocusCapture={() => setShowBar(true)}
      >
        <p className="text-sm font-semibold">{overlayLabel}</p>
        <p className="text-xs">{atEnd ? T.finishedHelp : T.barHint}</p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            className={BTN + " rounded-lg border px-4"}
            style={OVERLAY_BTN}
            disabled={index <= 0}
            onClick={() => step(-1)}
          >
            {T.back}
          </button>
          {atEnd ? (
            <button
              type="button"
              className={BTN + " rounded-lg border px-4"}
              style={OVERLAY_BTN}
              onClick={() => setIndex(0)}
            >
              {T.startAgain}
            </button>
          ) : (
            <button
              type="button"
              className={BTN + " rounded-lg border px-4"}
              style={OVERLAY_BTN}
              onClick={() => step(1)}
            >
              {T.next}
            </button>
          )}
          <button
            type="button"
            className={BTN + " rounded-lg border px-4"}
            style={OVERLAY_BTN}
            onClick={closeTest}
          >
            {T.close}
          </button>
        </div>
      </div>
    </div>
  );

  const touchOverlay = (
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-label={T.overlayLabel}
      tabIndex={-1}
      className="fixed inset-0 z-[100] flex flex-col outline-none"
      style={{ background: "#0b1220", color: "#ffffff", overscrollBehavior: "contain" }}
    >
      <div
        className="flex flex-none flex-col gap-1 p-2"
        style={{ background: "#111827" }}
      >
        <p className="text-sm font-semibold" role="status" aria-live="off">
          {T.touchBar(touchCount, touchTotal, percentOf(touchCount, touchTotal))}
        </p>
        <p className="text-xs">{T.fingers(fingers, fingersMax)}</p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            className={BTN + " rounded-lg border px-4"}
            style={OVERLAY_BTN}
            onClick={closeTest}
          >
            {T.close}
          </button>
          <button
            type="button"
            className={BTN + " rounded-lg border px-4"}
            style={OVERLAY_BTN}
            onClick={() => setupTouch(true)}
          >
            {T.startAgain}
          </button>
        </div>
        <p className="text-xs opacity-80">{T.touchNoteBar}</p>
      </div>
      <div ref={wrapRef} className="relative min-h-0 flex-1 overflow-hidden">
        <canvas
          ref={canvasRef}
          className="block"
          style={{ touchAction: "none" }}
          onPointerDown={touchDown}
          onPointerMove={touchMove}
          onPointerUp={touchEnd}
          onPointerCancel={touchEnd}
          onContextMenu={(e) => e.preventDefault()}
        />
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      <p className="text-xs opacity-70" role="status">
        {savedAt ? T.savedAt(savedAt) : T.savedNone}
      </p>

      <div
        role="tablist"
        aria-label={T.tabsAria}
        className="flex gap-2 overflow-x-auto pb-1"
      >
        {TAB_KEYS.map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={st.tab === k}
            className={"chip " + BTN}
            style={st.tab === k ? ACTIVE : BORDER}
            onClick={() => {
              setSt({ ...st, tab: k });
              setNotice("");
            }}
          >
            {T.tabNames[k] ?? k}
          </button>
        ))}
      </div>

      {error ? (
        <div
          className="flex flex-col gap-2 rounded-xl border p-3 text-sm"
          style={RED}
          role="alert"
        >
          <p>{error}</p>
          <button
            type="button"
            className={BTN + " btn-secondary rounded-lg px-4"}
            onClick={() => window.location.reload()}
          >
            {T.refreshPage}
          </button>
        </div>
      ) : null}

      {fullNote ? (
        <div className="rounded-xl border p-3 text-sm" style={AMBER}>
          {fullNote}
        </div>
      ) : null}

      {st.tab === "colours" ? (
        <section className="card flex flex-col gap-3 p-4" aria-labelledby="st-colours">
          <div className="flex items-center justify-between gap-2">
            <h2 id="st-colours" className="text-lg font-semibold">
              {T.coloursTitle}
            </h2>
            <button
              type="button"
              className={BTN + " btn-ghost rounded-lg px-3"}
              onClick={loadExample}
            >
              {T.loadExample}
            </button>
          </div>
          <p className="text-sm opacity-80">{T.coloursHelp}</p>
          <label className="flex min-h-11 items-center gap-3 text-sm">
            <input
              type="checkbox"
              className="h-5 w-5"
              checked={st.extra}
              onChange={(e) => setSt({ ...st, extra: e.target.checked })}
            />
            {T.extraLabel}
          </label>
          {fullBox}
          <button
            type="button"
            className={BTN + " btn-primary rounded-lg px-4"}
            onClick={startCurrent}
          >
            {T.startLabel.colours}
          </button>
          <p className="text-xs opacity-70">{T.exampleHint}</p>
        </section>
      ) : null}

      {st.tab === "greys" ? (
        <section className="card flex flex-col gap-3 p-4" aria-labelledby="st-greys">
          <div className="flex items-center justify-between gap-2">
            <h2 id="st-greys" className="text-lg font-semibold">
              {T.greysTitle}
            </h2>
            <button
              type="button"
              className={BTN + " btn-ghost rounded-lg px-3"}
              onClick={loadExample}
            >
              {T.loadExample}
            </button>
          </div>
          <p className="text-sm opacity-80">{T.greysHelp}</p>
          {fullBox}
          <button
            type="button"
            className={BTN + " btn-primary rounded-lg px-4"}
            onClick={startCurrent}
          >
            {T.startLabel.greys}
          </button>
          <p className="text-xs opacity-70">{T.exampleHint}</p>
        </section>
      ) : null}

      {st.tab === "touch" ? (
        <section className="card flex flex-col gap-3 p-4" aria-labelledby="st-touch">
          <div className="flex items-center justify-between gap-2">
            <h2 id="st-touch" className="text-lg font-semibold">
              {T.touchTitle}
            </h2>
            <button
              type="button"
              className={BTN + " btn-ghost rounded-lg px-3"}
              onClick={loadExample}
            >
              {T.loadExample}
            </button>
          </div>
          <p className="text-sm opacity-80">{T.touchHelp}</p>
          <label className="flex flex-col gap-1 text-sm">
            <span>{T.cellLabel}</span>
            <select
              className="input min-h-11"
              value={st.cell}
              onChange={(e) => setSt({ ...st, cell: e.target.value })}
            >
              {CELL_KEYS.map((k) => (
                <option key={k} value={k}>
                  {T.cellNames[k] ?? k}
                </option>
              ))}
            </select>
          </label>
          {fullBox}
          <button
            type="button"
            className={BTN + " btn-primary rounded-lg px-4"}
            onClick={startCurrent}
          >
            {T.startLabel.touch}
          </button>
          <p className="text-xs opacity-70">{T.exampleHint}</p>
        </section>
      ) : null}

      {st.tab === "refresh" ? (
        <section className="card flex flex-col gap-3 p-4" aria-labelledby="st-refresh">
          <div className="flex items-center justify-between gap-2">
            <h2 id="st-refresh" className="text-lg font-semibold">
              {T.refreshTitle}
            </h2>
            <button
              type="button"
              className={BTN + " btn-ghost rounded-lg px-3"}
              onClick={loadExample}
            >
              {T.loadExample}
            </button>
          </div>
          <p className="text-sm opacity-80">{T.refreshHelp}</p>
          <div
            ref={trackRef}
            className="relative h-8 w-full overflow-hidden rounded-lg border"
            style={BORDER}
            aria-hidden="true"
          >
            <div
              ref={dotRef}
              className="absolute left-0 top-1 h-6 w-10 rounded-md"
              style={{ background: "rgba(34,197,94,0.8)" }}
            />
          </div>
          <button
            type="button"
            className={BTN + " btn-primary rounded-lg px-4"}
            disabled={running}
            onClick={startCurrent}
          >
            {running ? T.measuring : T.startLabel.refresh}
          </button>
          <p className="text-xs opacity-70">{T.exampleHint}</p>
        </section>
      ) : null}

      {refreshMsg ? (
        <div className="rounded-xl border p-3 text-sm" style={AMBER}>
          {refreshMsg}
        </div>
      ) : null}

      {st.tab === "touch" ? (
        <section className="card flex flex-col gap-2 p-4" aria-labelledby="st-touch-res">
          <h2 id="st-touch-res" className="text-lg font-semibold">
            {T.resultTitle}
          </h2>
          <div
            ref={resultRef}
            tabIndex={-1}
            className="flex flex-col gap-2 outline-none"
          >
            {lastTouch.total > 0 ? (
              <>
                <Row
                  label={T.rowTouched}
                  value={T.rowTouchedValue(
                    lastTouch.touched,
                    lastTouch.total,
                    percentOf(lastTouch.touched, lastTouch.total),
                  )}
                  copyLabel={T.copy}
                  onCopy={copyOne}
                />
                <Row
                  label={T.rowFingers}
                  value={String(lastTouch.max)}
                  copyLabel={T.copy}
                  onCopy={copyOne}
                />
                <Row
                  label={T.rowGrid}
                  value={T.gridInfo(lastTouch.cols, lastTouch.rows)}
                  copyLabel={T.copy}
                  onCopy={copyOne}
                />
                <button
                  type="button"
                  className={BTN + " btn-secondary rounded-lg px-4"}
                  onClick={() => copyOne(touchLines.join("\n"))}
                >
                  {T.copyAll}
                </button>
              </>
            ) : (
              <p className="text-sm opacity-80">{T.resultNone}</p>
            )}
          </div>
          <ul className="ps-5 text-sm opacity-80" style={{ listStyle: "disc" }}>
            {T.touchGuide.map((line, i) => (
              <li key={i} className="text-start">
                {line}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {st.tab === "refresh" ? (
        <section className="card flex flex-col gap-2 p-4" aria-labelledby="st-refresh-res">
          <h2 id="st-refresh-res" className="text-lg font-semibold">
            {T.resultTitle}
          </h2>
          <div
            ref={resultRef}
            tabIndex={-1}
            className="flex flex-col gap-2 outline-none"
          >
            {refresh.ok ? (
              <>
                <Row
                  label={T.rowRate}
                  value={T.refreshValue(refresh.shown)}
                  copyLabel={T.copy}
                  onCopy={copyOne}
                />
                <Row
                  label={T.rowFrames}
                  value={T.framesValue(refresh.frames)}
                  copyLabel={T.copy}
                  onCopy={copyOne}
                />
                <Row
                  label={T.rowGap}
                  value={T.msValue(refresh.medianMs)}
                  copyLabel={T.copy}
                  onCopy={copyOne}
                />
                <Row
                  label={T.rowSlow}
                  value={T.msValue(refresh.slowestMs)}
                  copyLabel={T.copy}
                  onCopy={copyOne}
                />
                <p className="text-xs opacity-70">
                  {refresh.snapped ? T.refreshSnappedNote : T.refreshRawNote}
                </p>
                <button
                  type="button"
                  className={BTN + " btn-secondary rounded-lg px-4"}
                  onClick={() => copyOne(refreshLines.join("\n"))}
                >
                  {T.copyAll}
                </button>
              </>
            ) : (
              <p className="text-sm opacity-80">{T.resultNone}</p>
            )}
          </div>
        </section>
      ) : null}

      {guideList.length > 0 ? (
        <section className="card flex flex-col gap-2 p-4" aria-labelledby="st-guide">
          <h2 id="st-guide" className="text-lg font-semibold">
            {T.guideTitle}
          </h2>
          <ul className="flex flex-col gap-2">
            {guideList.map((d) => (
              <li
                key={d.id}
                className="rounded-lg border p-2 text-start text-sm"
                style={BORDER}
              >
                <span className="font-semibold">
                  {T.screenNames[d.id] ?? d.id}
                </span>
                {": "}
                {T.screenHelp[d.id] ?? ""}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="card flex flex-col gap-2 p-4" aria-labelledby="st-limits">
        <h2 id="st-limits" className="text-lg font-semibold">
          {T.limitsTitle}
        </h2>
        <ul className="ps-5 text-sm" style={{ listStyle: "disc" }}>
          {T.limits.map((line, i) => (
            <li key={i} className="mb-1 text-start">
              {line}
            </li>
          ))}
        </ul>
        <p className="text-xs opacity-70">{T.privacy}</p>
      </section>

      <div
        className="sticky bottom-0 z-10 flex flex-col gap-1 rounded-xl border p-2"
        style={{
          background: "rgba(128,128,128,0.2)",
          backdropFilter: "blur(10px)",
          borderColor: "rgba(128,128,128,0.35)",
        }}
      >
        <p className="text-sm font-semibold">{headline}</p>
        <p className="min-h-5 text-xs" role="status" aria-live="polite">
          {notice}
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            className={BTN + " btn-primary rounded-lg px-4"}
            disabled={running}
            onClick={startCurrent}
          >
            {T.startLabel[st.tab] ?? T.startLabel.colours}
          </button>
          <button
            type="button"
            className={BTN + " btn-secondary rounded-lg px-4"}
            onClick={loadExample}
          >
            {T.loadExample}
          </button>
          <button
            type="button"
            className={BTN + " btn-ghost rounded-lg px-4"}
            onClick={doReset}
          >
            {armed ? T.resetSure : T.reset}
          </button>
        </div>
      </div>

      {mode === "touch" ? touchOverlay : null}
      {mode === "colours" ? colourOverlay : null}
      {mode === "greys" ? colourOverlay : null}
    </div>
  );
}
