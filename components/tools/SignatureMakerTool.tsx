"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ChangeEvent, CSSProperties, PointerEvent as ReactPointerEvent } from "react";
import {
  DEFAULT_SETTINGS,
  EXPORT_MODES,
  MAX_BACKUP_CHARS,
  MAX_TYPED_CHARS,
  OUTPUT_WIDTHS,
  PAD_H,
  PAD_W,
  PEN_COLORS,
  PEN_SIZES,
  PREVIEW_BGS,
  TABS,
  TRIM_PAD,
  TYPE_STYLES,
  UNDO_LIMIT,
  appendPoint,
  buildBackup,
  buildSvg,
  canAddStroke,
  colorHex,
  computeOutput,
  exampleStrokes,
  fileNameFor,
  finiteOr,
  fitFactor,
  growBox,
  inkBounds,
  mimeForMode,
  normalizeSettings,
  parseStrokes,
  penWidth,
  pushHistory,
  readBackup,
  serializeStrokes,
  typedFont,
} from "@/lib/signature-maker-engine";
import type { Box, Pt, SigSettings, Stroke } from "@/lib/signature-maker-engine";
import { T } from "@/lib/signature-maker-text";

const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 shrink-0 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const RED = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };
const STORE_KEY = "tgp-signature-maker-settings";
const DRAW_KEY = "tgp-signature-maker-drawing";
const GUIDE_Y = 176;

interface RenderInfo {
  empty: boolean;
  failed: boolean;
  w: number;
  h: number;
}

interface ChipItem {
  id: string;
  label: string;
  swatch?: string;
  font?: string;
}

const measureHolder = { cv: null as unknown as HTMLCanvasElement };

function measureContext() {
  if (!measureHolder.cv) measureHolder.cv = document.createElement("canvas");
  return measureHolder.cv.getContext("2d");
}

function sleep(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function nowLabel(): string {
  const d = new Date();
  return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
}

function readerText(file: File): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result ?? ""));
    fr.onerror = () => reject(new Error("reader"));
    fr.readAsText(file);
  });
}

/* Reads a picked file right away, trying three methods and retrying after 0, 300 and 900 ms. */
async function readTextFile(file: File): Promise<string> {
  const delays = [0, 300, 900];
  for (let i = 0; i < delays.length; i += 1) {
    const wait = delays[i] ?? 0;
    if (wait > 0) await sleep(wait);
    try {
      if (typeof file.text === "function") {
        const t = await file.text();
        return t;
      }
    } catch {
      /* try the next method */
    }
    try {
      const buf = await file.arrayBuffer();
      return new TextDecoder().decode(buf);
    } catch {
      /* try the next method */
    }
    try {
      const t2 = await readerText(file);
      return t2;
    } catch {
      /* retry after a short wait */
    }
  }
  throw new Error("read");
}

function canvasBlob(cv: HTMLCanvasElement, mime: string, quality: number): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    cv.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error("blob"));
      },
      mime,
      quality,
    );
  });
}

function saveBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function drawStrokes(ctx: CanvasRenderingContext2D, strokes: Stroke[], color: string, pen: number): void {
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = pen;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const s of strokes) {
    const first = s[0];
    if (!first) continue;
    if (s.length === 1) {
      ctx.beginPath();
      ctx.arc(first.x, first.y, pen / 2, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    ctx.beginPath();
    ctx.moveTo(first.x, first.y);
    for (let i = 1; i < s.length - 1; i += 1) {
      const a = s[i];
      const b = s[i + 1];
      if (!a || !b) continue;
      ctx.quadraticCurveTo(a.x, a.y, (a.x + b.x) / 2, (a.y + b.y) / 2);
    }
    const last = s[s.length - 1];
    if (last) ctx.lineTo(last.x, last.y);
    ctx.stroke();
  }
}

function drawGuide(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.strokeStyle = "rgba(100,116,139,0.55)";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(40, GUIDE_Y);
  ctx.lineTo(PAD_W - 24, GUIDE_Y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "rgba(100,116,139,0.8)";
  ctx.font = "bold 22px sans-serif";
  ctx.fillText("X", 14, GUIDE_Y + 2);
  ctx.restore();
}

/* Measures the typed text and centres it in the 600 x 240 box, scaled to fit. */
function layoutTyped(text: string, styleId: string) {
  const t = text.trim();
  if (t === "") return null;
  const ctx = measureContext();
  if (!ctx) return null;
  const base = 100;
  ctx.font = typedFont(styleId, base);
  const m = ctx.measureText(t);
  const left = finiteOr(m.actualBoundingBoxLeft, 0);
  const right = finiteOr(m.actualBoundingBoxRight, m.width);
  const asc = finiteOr(m.actualBoundingBoxAscent, base * 0.75);
  const desc = finiteOr(m.actualBoundingBoxDescent, base * 0.25);
  const inkW = left + right;
  const inkH = asc + desc;
  const f = fitFactor(inkW, inkH, 520, 150, 2);
  if (f <= 0) return null;
  const w = inkW * f;
  const h = inkH * f;
  const inkLeft = (PAD_W - w) / 2;
  const inkTop = (PAD_H - h) / 2;
  return {
    px: base * f,
    x: inkLeft + left * f,
    y: inkTop + asc * f,
    ink: { x0: inkLeft, y0: inkTop, x1: inkLeft + w, y1: inkTop + h },
  };
}

function renderOutput(canvas: HTMLCanvasElement, s: SigSettings, strokes: Stroke[]): RenderInfo {
  const none: RenderInfo = { empty: true, failed: false, w: 0, h: 0 };
  const color = colorHex(s.colorId);
  const pen = penWidth(s.penId);
  const typed = s.tab === "type";
  const layout = typed ? layoutTyped(s.typedText, s.styleId) : null;
  let box: Box = { x0: 0, y0: 0, x1: PAD_W, y1: PAD_H };
  if (typed) {
    if (layout === null) return none;
    if (s.trim) box = growBox(layout.ink, TRIM_PAD);
  } else {
    const ink = inkBounds(strokes);
    if (!ink.ok) return none;
    if (s.trim) box = growBox(ink.box, pen / 2 + TRIM_PAD);
  }
  const size = computeOutput(box.x1 - box.x0, box.y1 - box.y0, s.widthPx);
  canvas.width = size.w;
  canvas.height = size.h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return { empty: false, failed: true, w: 0, h: 0 };
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, size.w, size.h);
  if (s.exportMode !== "png-transparent") {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, size.w, size.h);
  }
  ctx.setTransform(size.scale, 0, 0, size.scale, -box.x0 * size.scale, -box.y0 * size.scale);
  if (typed && layout !== null) {
    ctx.font = typedFont(s.styleId, layout.px);
    ctx.fillStyle = color;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(s.typedText.trim(), layout.x, layout.y);
  } else {
    drawStrokes(ctx, strokes, color, pen);
  }
  return { empty: false, failed: false, w: size.w, h: size.h };
}

function bgStyle(id: string): CSSProperties {
  if (id === "dark") return { backgroundColor: "#1e293b" };
  if (id === "white") return { backgroundColor: "#ffffff" };
  return {
    backgroundColor: "#ffffff",
    backgroundImage:
      "linear-gradient(45deg,#d4d4d8 25%,transparent 25%,transparent 75%,#d4d4d8 75%),linear-gradient(45deg,#d4d4d8 25%,transparent 25%,transparent 75%,#d4d4d8 75%)",
    backgroundSize: "16px 16px",
    backgroundPosition: "0 0,8px 8px",
  };
}

function ChipRow(props: { label: string; items: ChipItem[]; value: string; onPick: (id: string) => void }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-sm font-medium">{props.label}</span>
      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={props.label}>
        {props.items.map((it) => (
          <button
            key={it.id}
            type="button"
            aria-pressed={props.value === it.id}
            onClick={() => props.onPick(it.id)}
            className={"chip " + BTN}
            style={props.value === it.id ? ACTIVE : BORDER}
          >
            {it.swatch ? (
              <span
                aria-hidden="true"
                className="inline-block h-4 w-4 rounded-full border"
                style={{ background: it.swatch, borderColor: "rgba(128,128,128,0.5)" }}
              />
            ) : null}
            <span style={it.font ? { font: it.font } : undefined}>{it.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export default function SignatureMakerTool() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [strokes, setStrokes] = useState([] as Stroke[]);
  const [past, setPast] = useState([] as Stroke[][]);
  const [future, setFuture] = useState([] as Stroke[][]);
  const [loaded, setLoaded] = useState(false);
  const [savedAt, setSavedAt] = useState("");
  const [saveFailed, setSaveFailed] = useState(false);
  const [notice, setNotice] = useState({ text: "", level: "info" });
  const [info, setInfo] = useState({ empty: true, failed: false, w: 0, h: 0 } as RenderInfo);
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [readFail, setReadFail] = useState(false);
  const [fileKey, setFileKey] = useState(0);
  const [canShare, setCanShare] = useState(false);
  const [canCopyImg, setCanCopyImg] = useState(false);

  const padRef = useRef(null as unknown as HTMLCanvasElement);
  const outRef = useRef(null as unknown as HTMLCanvasElement);
  const resultRef = useRef(null as unknown as HTMLElement);
  const fileRef = useRef(null as unknown as HTMLInputElement);
  const liveRef = useRef([] as Pt[]);
  const drawing = useRef(false);
  const pointerId = useRef(-1);
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);

  const update = (patch: Partial<SigSettings>) => {
    setSettings((s) => ({ ...s, ...patch }));
  };

  const say = (text: string, level: string) => {
    setNotice({ text: text, level: level });
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice({ text: "", level: "info" }), 6000);
  };

  /* Load saved options (and the drawing only if the user opted in earlier). */
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORE_KEY);
      if (raw) {
        const s = normalizeSettings(JSON.parse(raw));
        setSettings(s);
        if (s.keepDrawing) {
          const d = window.localStorage.getItem(DRAW_KEY);
          if (d) setStrokes(parseStrokes(JSON.parse(d)));
        }
      }
    } catch {
      /* ignore damaged storage */
    }
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    const id = window.setTimeout(() => {
      try {
        window.localStorage.setItem(STORE_KEY, JSON.stringify(settings));
        if (settings.keepDrawing) {
          window.localStorage.setItem(DRAW_KEY, JSON.stringify(serializeStrokes(strokes)));
        } else {
          window.localStorage.removeItem(DRAW_KEY);
        }
        setSavedAt(nowLabel());
        setSaveFailed(false);
      } catch {
        setSaveFailed(true);
      }
    }, 300);
    return () => window.clearTimeout(id);
  }, [settings, strokes, loaded]);

  useEffect(() => {
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
    setCanCopyImg(
      typeof ClipboardItem !== "undefined" &&
        typeof navigator !== "undefined" &&
        typeof navigator.clipboard !== "undefined" &&
        typeof navigator.clipboard.write === "function",
    );
    return undefined;
  }, []);

  useEffect(() => {
    return () => {
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
    };
  }, []);

  const redrawPad = useCallback(
    (live: Pt[]) => {
      const cv = padRef.current;
      if (!cv) return;
      const ctx = cv.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      const k = cv.width / PAD_W;
      ctx.setTransform(k, 0, 0, k, 0, 0);
      drawGuide(ctx);
      const color = colorHex(settings.colorId);
      const pen = penWidth(settings.penId);
      drawStrokes(ctx, strokes, color, pen);
      if (live.length > 0) drawStrokes(ctx, [live], color, pen);
    },
    [settings.colorId, settings.penId, strokes],
  );

  useEffect(() => {
    redrawPad([] as Pt[]);
    return undefined;
  }, [redrawPad]);

  /* Rebuild the finished image whenever anything that affects it changes. */
  useEffect(() => {
    const cv = outRef.current;
    if (!cv) return undefined;
    try {
      setInfo(renderOutput(cv, settings, strokes));
    } catch {
      setInfo({ empty: false, failed: true, w: 0, h: 0 });
    }
    return undefined;
  }, [settings, strokes]);

  const commit = (next: Stroke[]) => {
    setPast(pushHistory(past, strokes));
    setFuture([] as Stroke[][]);
    setStrokes(next);
  };

  const toPt = (ev: { clientX: number; clientY: number }): Pt => {
    const r = padRef.current.getBoundingClientRect();
    const k = PAD_W / (r.width > 0 ? r.width : PAD_W);
    return { x: (ev.clientX - r.left) * k, y: (ev.clientY - r.top) * k };
  };

  const onDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (!canAddStroke(strokes)) {
      say(T.limitReached, "amber");
      return;
    }
    e.preventDefault();
    try {
      padRef.current.setPointerCapture(e.pointerId);
    } catch {
      /* capture is optional */
    }
    drawing.current = true;
    pointerId.current = e.pointerId;
    liveRef.current = appendPoint([] as Pt[], toPt(e), 0);
    redrawPad(liveRef.current);
  };

  const onMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current || e.pointerId !== pointerId.current) return;
    const native = e.nativeEvent;
    const list = typeof native.getCoalescedEvents === "function" ? native.getCoalescedEvents() : [];
    const evs = list.length > 0 ? list : [native];
    let cur = liveRef.current;
    for (const ev of evs) {
      cur = appendPoint(cur, toPt(ev), 0.8);
    }
    liveRef.current = cur;
    redrawPad(cur);
  };

  const onUp = () => {
    if (!drawing.current) return;
    drawing.current = false;
    const s = liveRef.current;
    liveRef.current = [] as Pt[];
    if (s.length === 0) {
      redrawPad([] as Pt[]);
      return;
    }
    commit(strokes.concat([s]));
  };

  const undo = () => {
    const prev = past[past.length - 1];
    if (!prev) return;
    setFuture([strokes].concat(future).slice(0, UNDO_LIMIT));
    setPast(past.slice(0, past.length - 1));
    setStrokes(prev);
  };

  const redo = () => {
    const next = future[0];
    if (!next) return;
    setPast(pushHistory(past, strokes));
    setFuture(future.slice(1));
    setStrokes(next);
  };

  const clearDrawing = () => {
    if (strokes.length === 0) return;
    commit([] as Stroke[]);
    say(T.cleared, "info");
  };

  const scrollToResult = () => {
    window.setTimeout(() => {
      const el = resultRef.current;
      if (!el) return;
      const reduce =
        typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      el.focus({ preventScroll: true });
    }, 80);
  };

  const loadExample = () => {
    if (settings.tab === "type") {
      update({ typedText: "Alex Morgan", styleId: "script", colorId: "navy" });
    } else {
      commit(exampleStrokes());
      update({ colorId: "navy" });
    }
    say(T.exampleLoaded, "info");
    scrollToResult();
  };

  const downloadImage = async (): Promise<void> => {
    if (info.empty || info.failed) {
      say(T.nothingToExport, "amber");
      return;
    }
    try {
      const name = fileNameFor(settings.exportMode);
      const blob = await canvasBlob(outRef.current, mimeForMode(settings.exportMode), 0.92);
      saveBlob(blob, name);
      say(T.downloaded(name), "info");
    } catch {
      say(T.errDownload, "red");
    }
  };

  const downloadSvg = () => {
    try {
      const svg = buildSvg(strokes, {
        colorId: settings.colorId,
        penId: settings.penId,
        widthPx: settings.widthPx,
        trim: settings.trim,
        white: settings.exportMode !== "png-transparent",
      });
      if (svg === "") {
        say(T.nothingToExport, "amber");
        return;
      }
      saveBlob(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }), "signature.svg");
      say(T.downloaded("signature.svg"), "info");
    } catch {
      say(T.errDownload, "red");
    }
  };

  const copyImage = async (): Promise<void> => {
    if (info.empty || info.failed) {
      say(T.nothingToExport, "amber");
      return;
    }
    try {
      const blob = await canvasBlob(outRef.current, "image/png", 1);
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      say(T.copied, "info");
    } catch {
      say(T.errCopyImage, "amber");
    }
  };

  const shareImage = async (): Promise<void> => {
    if (info.empty || info.failed) {
      say(T.nothingToExport, "amber");
      return;
    }
    try {
      const mime = mimeForMode(settings.exportMode);
      const blob = await canvasBlob(outRef.current, mime, 0.92);
      const file = new File([blob], fileNameFor(settings.exportMode), { type: mime });
      const data = { files: [file] };
      if (typeof navigator.canShare === "function" && !navigator.canShare(data)) {
        say(T.errShare, "amber");
        return;
      }
      await navigator.share(data);
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      say(T.errShare, "amber");
    }
  };

  const downloadBackup = () => {
    try {
      const text = buildBackup(settings, strokes);
      saveBlob(new Blob([text], { type: "application/json" }), "signature-backup.json");
      say(T.backupSaved, "info");
    } catch {
      say(T.errBackup, "red");
    }
  };

  const onRestoreFile = async (e: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const f = e.target.files?.[0];
    if (!f) return;
    setBusy(true);
    setReadFail(false);
    try {
      if (f.size > MAX_BACKUP_CHARS * 2) {
        say(T.restoreErrors["tooBig"] ?? T.errRestore, "amber");
      } else {
        const text = await readTextFile(f);
        const r = readBackup(text);
        if (!r.ok) {
          say(T.restoreErrors[r.error] ?? T.errRestore, "amber");
        } else {
          setPast(pushHistory(past, strokes));
          setFuture([] as Stroke[][]);
          setSettings(r.settings);
          setStrokes(r.strokes);
          say(T.restored, "info");
        }
      }
    } catch {
      setReadFail(true);
      say(T.errRead, "red");
    } finally {
      setBusy(false);
      setFileKey((k) => k + 1);
    }
  };

  const resetAll = () => {
    if (!armed) {
      setArmed(true);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => setArmed(false), 5000);
      say(T.tapAgain, "amber");
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    setSettings({ ...DEFAULT_SETTINGS });
    setStrokes([] as Stroke[]);
    setPast([] as Stroke[][]);
    setFuture([] as Stroke[][]);
    setReadFail(false);
    try {
      window.localStorage.removeItem(STORE_KEY);
      window.localStorage.removeItem(DRAW_KEY);
    } catch {
      /* storage may be blocked */
    }
    say(T.resetDone, "info");
  };

  const hasInk = !info.empty && !info.failed;
  const modeLabel = T.modeNames[settings.exportMode] ?? "";
  const barHead = info.failed ? T.barFailed : info.empty ? T.barEmpty : T.barReady(info.w, info.h, modeLabel);
  const noticeStyle = notice.level === "red" ? RED : notice.level === "amber" ? AMBER : undefined;
  const saveLine = saveFailed ? T.saveFailed : savedAt === "" ? T.notSavedYet : T.savedAt(savedAt);
  const onDraw = settings.tab === "draw";

  const colorItems: ChipItem[] = PEN_COLORS.map((c) => ({
    id: c.id,
    label: T.colorNames[c.id] ?? c.id,
    swatch: c.hex,
  }));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label={T.tabsLabel}>
        {TABS.map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={settings.tab === id}
            onClick={() => update({ tab: id })}
            className={"chip " + BTN}
            style={settings.tab === id ? ACTIVE : BORDER}
          >
            {T.tabNames[id] ?? id}
          </button>
        ))}
      </div>

      <div className={onDraw ? "" : "hidden"}>
        <section className="card flex flex-col gap-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">{T.drawTitle}</h2>
            <button type="button" className={"btn-secondary " + BTN} onClick={loadExample}>
              {T.loadExample}
            </button>
          </div>
          <canvas
            ref={padRef}
            width={PAD_W * 2}
            height={PAD_H * 2}
            role="img"
            aria-label={T.padAria}
            className="block w-full rounded-lg border"
            style={{
              aspectRatio: "5 / 2",
              background: "#ffffff",
              touchAction: "none",
              cursor: "crosshair",
              borderColor: "rgba(128,128,128,0.35)",
            }}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onLostPointerCapture={onUp}
            onContextMenu={(e) => e.preventDefault()}
          />
          <p className="text-sm opacity-80">{T.padHint}</p>
          <div className="flex gap-2 overflow-x-auto pb-1">
            <button type="button" className={"btn-secondary " + BTN} disabled={past.length === 0} onClick={undo}>
              {T.undo}
            </button>
            <button type="button" className={"btn-secondary " + BTN} disabled={future.length === 0} onClick={redo}>
              {T.redo}
            </button>
            <button type="button" className={"btn-secondary " + BTN} disabled={strokes.length === 0} onClick={clearDrawing}>
              {T.clearDrawing}
            </button>
          </div>
          <ChipRow label={T.colorLabel} items={colorItems} value={settings.colorId} onPick={(id) => update({ colorId: id })} />
          <ChipRow
            label={T.penLabel}
            items={PEN_SIZES.map((p) => ({ id: p.id, label: T.penNames[p.id] ?? p.id }))}
            value={settings.penId}
            onPick={(id) => update({ penId: id })}
          />
        </section>
      </div>

      <div className={onDraw ? "hidden" : ""}>
        <section className="card flex flex-col gap-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">{T.typeTitle}</h2>
            <button type="button" className={"btn-secondary " + BTN} onClick={loadExample}>
              {T.loadExample}
            </button>
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="sig-typed" className="text-sm font-medium">
              {T.typeLabel}
            </label>
            <input
              id="sig-typed"
              type="text"
              dir="auto"
              className="input min-h-11"
              value={settings.typedText}
              maxLength={MAX_TYPED_CHARS}
              placeholder={T.typePlaceholder}
              autoComplete="off"
              autoCapitalize="words"
              spellCheck={false}
              onChange={(e) => update({ typedText: e.target.value.slice(0, MAX_TYPED_CHARS) })}
            />
          </div>
          <ChipRow
            label={T.styleLabel}
            items={TYPE_STYLES.map((s) => ({
              id: s.id,
              label: T.styleNames[s.id] ?? s.id,
              font: typedFont(s.id, 18),
            }))}
            value={settings.styleId}
            onPick={(id) => update({ styleId: id })}
          />
          <p className="text-sm opacity-80">{T.styleNote}</p>
          <ChipRow label={T.colorLabel} items={colorItems} value={settings.colorId} onPick={(id) => update({ colorId: id })} />
        </section>
      </div>

      <section
        ref={resultRef}
        tabIndex={-1}
        aria-labelledby="sig-result-title"
        className="card flex flex-col gap-3 p-4 outline-none"
      >
        <h2 id="sig-result-title" className="text-lg font-semibold">
          {T.resultTitle}
        </h2>
        <div className="overflow-hidden rounded-lg border p-3" style={{ ...BORDER, ...bgStyle(settings.previewBg) }}>
          {hasInk ? null : (
            <p
              className="px-2 py-8 text-center text-sm"
              style={{ color: settings.previewBg === "dark" ? "#e2e8f0" : "#334155" }}
            >
              {info.failed ? T.barFailed : onDraw ? T.emptyDraw : T.emptyType}
            </p>
          )}
          <canvas
            ref={outRef}
            aria-label={T.previewAria}
            className={"mx-auto block h-auto max-w-full" + (hasInk ? "" : " hidden")}
            style={{ width: hasInk ? Math.min(info.w, 640) + "px" : "auto" }}
          />
        </div>
        {hasInk ? <p className="text-sm font-medium">{T.sizeLine(info.w, info.h, modeLabel)}</p> : null}
        <ChipRow
          label={T.previewLabel}
          items={PREVIEW_BGS.map((id) => ({ id: id, label: T.bgNames[id] ?? id }))}
          value={settings.previewBg}
          onPick={(id) => update({ previewBg: id })}
        />
        {onDraw ? (
          <div className="flex flex-col gap-2">
            <div className="flex gap-2 overflow-x-auto pb-1">
              <button type="button" className={"btn-secondary " + BTN} disabled={strokes.length === 0} onClick={downloadSvg}>
                {T.downloadSvg}
              </button>
            </div>
            <p className="text-sm opacity-80">{T.svgNote}</p>
          </div>
        ) : null}
      </section>

      <section className="card flex flex-col gap-3 p-4">
        <h2 className="text-lg font-semibold">{T.optionsTitle}</h2>
        <ChipRow
          label={T.formatLabel}
          items={EXPORT_MODES.map((id) => ({ id: id, label: T.modeNames[id] ?? id }))}
          value={settings.exportMode}
          onPick={(id) => update({ exportMode: id })}
        />
        <ChipRow
          label={T.widthLabel}
          items={OUTPUT_WIDTHS.map((w) => ({ id: String(w), label: T.widthName(w) }))}
          value={String(settings.widthPx)}
          onPick={(id) => update({ widthPx: Number(id) })}
        />
        <label className="flex min-h-11 items-center gap-3">
          <input
            type="checkbox"
            className="h-5 w-5 shrink-0"
            checked={settings.trim}
            onChange={(e) => update({ trim: e.target.checked })}
          />
          <span className="text-start text-sm">{T.trimLabel}</span>
        </label>
        <p className="text-sm opacity-80">{T.trimHint}</p>
      </section>

      <section className="card flex flex-col gap-3 p-4">
        <h2 className="text-lg font-semibold">{T.backupTitle}</h2>
        <label className="flex min-h-11 items-center gap-3">
          <input
            type="checkbox"
            className="h-5 w-5 shrink-0"
            checked={settings.keepDrawing}
            onChange={(e) => update({ keepDrawing: e.target.checked })}
          />
          <span className="text-start text-sm">{T.keepLabel}</span>
        </label>
        <p className="text-sm opacity-80">{T.keepHint}</p>
        <p className="text-sm font-medium" role="status">
          {saveLine}
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button type="button" className={"btn-secondary " + BTN} onClick={downloadBackup}>
            {T.backupBtn}
          </button>
          <button type="button" className={"btn-secondary " + BTN} disabled={busy} onClick={() => fileRef.current.click()}>
            {busy ? T.reading : T.restoreBtn}
          </button>
        </div>
        <input
          key={fileKey}
          ref={fileRef}
          type="file"
          accept=".json,application/json,text/plain"
          className="hidden"
          onChange={(e) => {
            void onRestoreFile(e);
          }}
        />
        <p className="text-sm opacity-80">{T.backupHint}</p>
        {readFail ? (
          <div className="flex flex-col gap-2 rounded-lg border p-3 text-sm" style={RED}>
            <p>{T.errReadHelp}</p>
            <div className="flex gap-2">
              <button type="button" className={"btn-secondary " + BTN} onClick={() => window.location.reload()}>
                {T.refresh}
              </button>
            </div>
          </div>
        ) : null}
      </section>

      <section className="card flex flex-col gap-2 p-4">
        <h2 className="text-lg font-semibold">{T.howTitle}</h2>
        <ol className="list-decimal ps-5 text-start text-sm">
          {T.howSteps.map((s) => (
            <li key={s} className="py-0.5">
              {s}
            </li>
          ))}
        </ol>
      </section>

      <section className="card flex flex-col gap-2 p-4">
        <h2 className="text-lg font-semibold">{T.limitsTitle}</h2>
        <ul className="list-disc ps-5 text-start text-sm">
          {T.limits.map((s) => (
            <li key={s} className="py-0.5">
              {s}
            </li>
          ))}
        </ul>
        <p className="text-sm font-medium">{T.privacy}</p>
      </section>

      <div
        className="sticky bottom-0 z-10 flex flex-col gap-1 rounded-xl border p-2"
        style={{
          background: "rgba(128,128,128,0.2)",
          backdropFilter: "blur(10px)",
          borderColor: "rgba(128,128,128,0.35)",
        }}
      >
        <p className="truncate text-sm font-semibold">{barHead}</p>
        <p
          role="status"
          aria-live="polite"
          className="min-h-5 rounded px-1 text-sm"
          style={noticeStyle}
        >
          {notice.text}
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            className={"btn-primary " + BTN}
            disabled={!hasInk}
            onClick={() => {
              void downloadImage();
            }}
          >
            {T.download}
          </button>
          {canCopyImg ? (
            <button
              type="button"
              className={"btn-secondary " + BTN}
              disabled={!hasInk}
              onClick={() => {
                void copyImage();
              }}
            >
              {T.copyImage}
            </button>
          ) : null}
          {canShare ? (
            <button
              type="button"
              className={"btn-secondary " + BTN}
              disabled={!hasInk}
              onClick={() => {
                void shareImage();
              }}
            >
              {T.share}
            </button>
          ) : null}
          <button type="button" className={"btn-secondary " + BTN} onClick={loadExample}>
            {T.loadExample}
          </button>
          {onDraw ? (
            <button type="button" className={"btn-secondary " + BTN} disabled={past.length === 0} onClick={undo}>
              {T.undo}
            </button>
          ) : null}
          <button type="button" className={"btn-ghost " + BTN} onClick={resetAll} style={armed ? AMBER : undefined}>
            {armed ? T.resetArmed : T.reset}
          </button>
        </div>
      </div>
    </div>
  );
}
