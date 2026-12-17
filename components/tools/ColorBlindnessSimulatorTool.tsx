"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { T } from "../../lib/color-blindness-simulator-text";
import {
  DEFAULT_STRENGTH,
  MAX_COLORS,
  MAX_COLOR_CHARS,
  MAX_FILE_MB,
  MAX_PIXELS,
  MAX_PREVIEW_SIDE,
  MAX_WORK_SIDE,
  STRENGTH_CHOICES,
  TAB_KEYS,
  TYPE_KEYS,
  clampStrength,
  findConfusions,
  fitSize,
  mixMatrix,
  parseColors,
  simulateInto,
  simulateRgb,
  toHex,
} from "../../lib/color-blindness-simulator-engine";

const SETTINGS_KEY = "tgp-color-blindness-settings";
const EXAMPLE_COLORS = "#7caa3f, #da7948, #000000, #ffffff";

const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 shrink-0 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const RED = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };

interface Saved {
  tab: string;
  strength: number;
  wide: boolean;
  colors: string;
}

interface Decoded {
  src: CanvasImageSource;
  w: number;
  h: number;
  close: () => void;
}

function pause(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function readWithReader(file: File): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => {
      if (fr.result instanceof ArrayBuffer) resolve(fr.result);
      else reject(new Error("type"));
    };
    fr.onerror = () => reject(new Error("reader"));
    fr.readAsArrayBuffer(file);
  });
}

async function readBytes(file: File): Promise<ArrayBuffer> {
  const waits = [0, 300, 900];
  for (const wait of waits) {
    if (wait > 0) await pause(wait);
    try {
      const buf = await file.arrayBuffer();
      if (buf.byteLength > 0) return buf;
    } catch {
      /* try the next way */
    }
    try {
      const buf2 = await readWithReader(file);
      if (buf2.byteLength > 0) return buf2;
    } catch {
      /* try again after a pause */
    }
  }
  throw new Error("read");
}

async function decodeImage(buf: ArrayBuffer, type: string): Promise<Decoded> {
  const blob = new Blob([buf as BlobPart], { type });
  if (typeof createImageBitmap === "function") {
    try {
      const bmp = await createImageBitmap(blob);
      return { src: bmp, w: bmp.width, h: bmp.height, close: () => bmp.close() };
    } catch {
      /* fall back to an image element */
    }
  }
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("decode"));
      el.src = url;
    });
    return { src: img, w: img.naturalWidth, h: img.naturalHeight, close: () => undefined };
  } catch {
    throw new Error("decode");
  } finally {
    URL.revokeObjectURL(url);
  }
}

function canvasToBlob(cv: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    cv.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error("blob"));
    }, "image/png");
  });
}

function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (typeof navigator.clipboard !== "undefined" && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* try the fallback */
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

function nowHm() {
  const d = new Date();
  const h = d.getHours();
  const m = d.getMinutes();
  return (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m;
}

function makeSampleCanvas() {
  const cv = document.createElement("canvas");
  cv.width = 800;
  cv.height = 520;
  const ctx = cv.getContext("2d");
  if (!ctx) return cv;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 800, 520);
  for (let x = 0; x < 800; x += 4) {
    const hue = Math.round((x / 800) * 300);
    ctx.fillStyle = "hsl(" + hue + ",85%,50%)";
    ctx.fillRect(x, 0, 4, 110);
  }
  const bars = ["#d62728", "#2ca02c", "#ff7f0e", "#1f77b4", "#9467bd", "#8c564b"];
  const heights = [200, 150, 230, 120, 180, 90];
  for (let i = 0; i < bars.length; i++) {
    const h = heights[i] ?? 100;
    ctx.fillStyle = bars[i] ?? "#000000";
    ctx.fillRect(30 + i * 125, 400 - h, 95, h);
  }
  ctx.fillStyle = "#333333";
  ctx.fillRect(20, 400, 760, 3);
  const lights = ["#e03131", "#f5b400", "#2f9e44"];
  for (let i = 0; i < lights.length; i++) {
    ctx.fillStyle = lights[i] ?? "#000000";
    ctx.beginPath();
    ctx.arc(70 + i * 90, 465, 38, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#7caa3f";
  ctx.fillRect(520, 420, 110, 90);
  ctx.fillStyle = "#da7948";
  ctx.fillRect(640, 420, 110, 90);
  return cv;
}

function paintSim(target: HTMLCanvasElement, base: HTMLCanvasElement, m: number[]) {
  const bctx = base.getContext("2d");
  const tctx = target.getContext("2d");
  if (!bctx || !tctx) throw new Error("ctx");
  const w = base.width;
  const h = base.height;
  const src = bctx.getImageData(0, 0, w, h);
  target.width = w;
  target.height = h;
  const out = tctx.createImageData(w, h);
  simulateInto(src.data, out.data, 0, w * h, m);
  tctx.putImageData(out, 0, 0);
}

export default function ColorBlindnessSimulatorTool() {
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState("photo");
  const [strength, setStrength] = useState(DEFAULT_STRENGTH);
  const [wide, setWide] = useState(false);
  const [colorsText, setColorsText] = useState("");
  const [undo, setUndo] = useState({ has: false, text: "" });
  const [hasImage, setHasImage] = useState(false);
  const [imgVersion, setImgVersion] = useState(0);
  const [imgName, setImgName] = useState("");
  const [imgInfo, setImgInfo] = useState("");
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState({ level: "", text: "" });
  const [needRefresh, setNeedRefresh] = useState(false);
  const [notice, setNotice] = useState("");
  const [savedAt, setSavedAt] = useState("");
  const [resetArmed, setResetArmed] = useState(false);
  const [fileKey, setFileKey] = useState(0);

  const workRef = useRef(null as unknown as HTMLCanvasElement);
  const prevRef = useRef(null as unknown as HTMLCanvasElement);
  const origRef = useRef(null as unknown as HTMLCanvasElement);
  const resultRef = useRef(null as unknown as HTMLDivElement);
  const pickRef = useRef(null as unknown as HTMLInputElement);
  const camRef = useRef(null as unknown as HTMLInputElement);
  const canvasMap = useRef(new Map<string, HTMLCanvasElement>());
  const noticeTimer = useRef(0);
  const resetTimer = useRef(0);

  const deferredStrength = useDeferredValue(strength);
  const deferredText = useDeferredValue(colorsText);

  /* ---------- load saved settings ---------- */
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const s = JSON.parse(raw) as Partial<Saved>;
        if (typeof s.tab === "string" && TAB_KEYS.includes(s.tab)) setTab(s.tab);
        if (typeof s.strength === "number") setStrength(clampStrength(s.strength));
        if (typeof s.wide === "boolean") setWide(s.wide);
        if (typeof s.colors === "string") setColorsText(s.colors.slice(0, MAX_COLOR_CHARS));
      }
    } catch {
      /* storage may be blocked */
    }
    setLoaded(true);
    return undefined;
  }, []);

  /* ---------- save settings ---------- */
  useEffect(() => {
    if (!loaded) return undefined;
    const id = window.setTimeout(() => {
      try {
        const data: Saved = { tab, strength, wide, colors: colorsText };
        window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(data));
        setSavedAt(nowHm());
      } catch {
        /* storage may be blocked */
      }
    }, 300);
    return () => window.clearTimeout(id);
  }, [loaded, tab, strength, wide, colorsText]);

  /* ---------- clear timers on unmount ---------- */
  useEffect(() => {
    return () => {
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(resetTimer.current);
    };
  }, []);

  /* ---------- draw the four views ---------- */
  useEffect(() => {
    if (tab !== "photo" || !hasImage) return undefined;
    try {
      const base = prevRef.current;
      if (!base) return undefined;
      const oc = origRef.current;
      if (oc) {
        oc.width = base.width;
        oc.height = base.height;
        const octx = oc.getContext("2d");
        if (octx) octx.drawImage(base, 0, 0);
      }
      for (const type of TYPE_KEYS) {
        const cv = canvasMap.current.get(type);
        if (cv) paintSim(cv, base, mixMatrix(type, deferredStrength));
      }
    } catch {
      setMsg({ level: "red", text: T.drawFail });
    }
    return undefined;
  }, [tab, hasImage, imgVersion, deferredStrength]);

  /* ---------- colors tab data ---------- */
  const parsed = useMemo(() => parseColors(deferredText), [deferredText]);
  const rows = useMemo(() => {
    const mats = TYPE_KEYS.map((t) => mixMatrix(t, deferredStrength));
    return parsed.items.map((c) => {
      const sims = mats.map((m) => {
        const s = simulateRgb(c.r, c.g, c.b, m);
        return toHex(s[0], s[1], s[2]);
      });
      return { item: c, sims };
    });
  }, [parsed, deferredStrength]);
  const confusions = useMemo(() => findConfusions(parsed.items, deferredStrength), [parsed, deferredStrength]);

  /* ---------- helpers ---------- */
  function flash(text: string) {
    setNotice(text);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 3500);
  }

  function soft(text: string) {
    setMsg({ level: "amber", text });
  }

  function fail(text: string) {
    setMsg({ level: "red", text });
  }

  const focusResult = useCallback(() => {
    window.setTimeout(() => {
      const el = resultRef.current;
      if (!el) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      el.focus({ preventScroll: true });
    }, 80);
  }, []);

  function installCanvas(source: HTMLCanvasElement, name: string, origW: number, origH: number) {
    const ps = fitSize(source.width, source.height, MAX_PREVIEW_SIDE);
    const prev = document.createElement("canvas");
    prev.width = ps.w;
    prev.height = ps.h;
    const pctx = prev.getContext("2d");
    if (!pctx) throw new Error("draw");
    pctx.imageSmoothingQuality = "high";
    pctx.drawImage(source, 0, 0, ps.w, ps.h);
    workRef.current = source;
    prevRef.current = prev;
    setImgName(name);
    setImgInfo(T.sizeNote(origW, origH, source.width, source.height));
    setHasImage(true);
    setImgVersion((v) => v + 1);
    setMsg({ level: "", text: "" });
    setNeedRefresh(false);
  }

  function loadSample() {
    try {
      const cv = makeSampleCanvas();
      installCanvas(cv, T.sampleName, cv.width, cv.height);
      flash(T.sampleLoaded);
      focusResult();
    } catch {
      fail(T.drawFail);
    }
  }

  async function onPick(files: FileList | null) {
    const file = files ? files.item(0) : null;
    if (!file) return;
    setMsg({ level: "", text: "" });
    setNeedRefresh(false);
    if (file.size > MAX_FILE_MB * 1048576) {
      soft(T.tooBig(MAX_FILE_MB));
      setFileKey((k) => k + 1);
      return;
    }
    if (file.type.length > 0 && !file.type.startsWith("image/")) {
      soft(T.notImage);
      setFileKey((k) => k + 1);
      return;
    }
    setBusy(T.busyReading);
    try {
      const buf = await readBytes(file);
      const dec = await decodeImage(buf, file.type);
      if (dec.w * dec.h > MAX_PIXELS) {
        dec.close();
        soft(T.tooManyPixels);
        return;
      }
      const size = fitSize(dec.w, dec.h, MAX_WORK_SIDE);
      const cv = document.createElement("canvas");
      cv.width = size.w;
      cv.height = size.h;
      const ctx = cv.getContext("2d");
      if (!ctx) {
        dec.close();
        throw new Error("draw");
      }
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, size.w, size.h);
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(dec.src, 0, 0, size.w, size.h);
      dec.close();
      installCanvas(cv, file.name, dec.w, dec.h);
      flash(T.pictureLoaded);
      focusResult();
    } catch (err) {
      const code = err instanceof Error ? err.message : "";
      if (code === "read") {
        fail(T.readFail);
        setNeedRefresh(true);
      } else if (code === "decode") {
        fail(T.decodeFail);
      } else {
        fail(T.drawFail);
      }
    } finally {
      setBusy("");
      setFileKey((k) => k + 1);
    }
  }

  async function renderFull(type: string): Promise<HTMLCanvasElement> {
    const work = workRef.current;
    const wctx = work.getContext("2d");
    if (!wctx) throw new Error("ctx");
    const w = work.width;
    const h = work.height;
    const src = wctx.getImageData(0, 0, w, h);
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    const ctx = cv.getContext("2d");
    if (!ctx) throw new Error("ctx");
    const out = ctx.createImageData(w, h);
    const m = mixMatrix(type, strength);
    const total = w * h;
    const band = 250000;
    for (let from = 0; from < total; from += band) {
      simulateInto(src.data, out.data, from, Math.min(total, from + band), m);
      await pause(0);
    }
    ctx.putImageData(out, 0, 0);
    return cv;
  }

  async function downloadOne(type: string) {
    if (!hasImage || busy.length > 0) return;
    setBusy(T.busyWorking);
    try {
      const cv = await renderFull(type);
      const blob = await canvasToBlob(cv);
      const name = "color-blindness-" + type + ".png";
      saveBlob(blob, name);
      flash(T.downloaded(name));
    } catch {
      fail(T.exportFail);
    } finally {
      setBusy("");
    }
  }

  async function downloadSheet() {
    if (!hasImage || busy.length > 0) return;
    setBusy(T.busyWorking);
    try {
      const base = prevRef.current;
      const cw = base.width;
      const ch = base.height;
      const pad = 16;
      const labelH = 34;
      const sheet = document.createElement("canvas");
      sheet.width = cw * 2 + pad * 3;
      sheet.height = (ch + labelH) * 3 + pad * 4;
      const ctx = sheet.getContext("2d");
      if (!ctx) throw new Error("ctx");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, sheet.width, sheet.height);
      ctx.fillStyle = "#111111";
      ctx.font = "bold 22px sans-serif";
      const keys = ["orig"].concat(TYPE_KEYS);
      for (let i = 0; i < keys.length; i++) {
        const key = keys[i] ?? "orig";
        const x = pad + (i % 2) * (cw + pad);
        const y = pad + Math.floor(i / 2) * (ch + labelH + pad);
        const label = key === "orig" ? T.original : T.sheetLabel(T.typeShort[key] ?? key, strength);
        ctx.fillStyle = "#111111";
        ctx.fillText(label, x, y + 24);
        if (key === "orig") {
          ctx.drawImage(base, x, y + labelH);
        } else {
          const tmp = document.createElement("canvas");
          paintSim(tmp, base, mixMatrix(key, strength));
          ctx.drawImage(tmp, x, y + labelH);
        }
      }
      const nx = pad + cw + pad;
      const ny = pad + 2 * (ch + labelH + pad);
      ctx.fillStyle = "#111111";
      ctx.font = "20px sans-serif";
      ctx.fillText(T.sheetStrength(strength), nx, ny + 24);
      ctx.fillText(T.sheetNote, nx, ny + 54);
      const blob = await canvasToBlob(sheet);
      saveBlob(blob, "color-blindness-comparison.png");
      flash(T.downloaded("color-blindness-comparison.png"));
    } catch {
      fail(T.exportFail);
    } finally {
      setBusy("");
    }
  }

  function hexOf(i: number) {
    const row = rows[i];
    return row ? row.item.hex : "";
  }

  function rowText(i: number) {
    const row = rows[i];
    if (!row) return "";
    const parts = TYPE_KEYS.map((t, k) => (T.typeShort[t] ?? t) + " " + (row.sims[k] ?? ""));
    return T.reportRow(i + 1, row.item.hex, parts);
  }

  function buildReport() {
    const lines: string[] = [T.reportTitle(strength)];
    for (let i = 0; i < rows.length; i++) lines.push(rowText(i));
    lines.push("");
    if (confusions.length === 0) {
      lines.push(rows.length < 2 ? T.needTwo : T.noneAlike);
    } else {
      for (const c of confusions) {
        lines.push(T.confLine(T.typeShort[c.type] ?? c.type, c.a + 1, c.b + 1, hexOf(c.a), hexOf(c.b)));
      }
    }
    lines.push(T.roughGuide);
    return lines.join("\n");
  }

  async function doCopy(text: string) {
    const ok = await copyText(text);
    if (ok) flash(T.copied);
    else soft(T.copyFailed);
  }

  function downloadTxt() {
    const blob = new Blob([buildReport()], { type: "text/plain;charset=utf-8" });
    saveBlob(blob, "color-blindness-report.txt");
    flash(T.downloaded("color-blindness-report.txt"));
  }

  function loadExampleColors() {
    setUndo({ has: true, text: colorsText });
    setColorsText(EXAMPLE_COLORS);
    setMsg({ level: "", text: "" });
    focusResult();
  }

  async function pasteColors() {
    try {
      if (typeof navigator.clipboard === "undefined" || typeof navigator.clipboard.readText !== "function") {
        soft(T.pasteUnsupported);
        return;
      }
      const text = await navigator.clipboard.readText();
      if (text.trim().length === 0) {
        soft(T.pasteEmpty);
        return;
      }
      setUndo({ has: true, text: colorsText });
      setColorsText(text.slice(0, MAX_COLOR_CHARS));
      setMsg({ level: "", text: "" });
      focusResult();
    } catch {
      soft(T.pasteBlocked);
    }
  }

  function clearColors() {
    setUndo({ has: colorsText.length > 0, text: colorsText });
    setColorsText("");
    flash(T.cleared);
  }

  function doUndo() {
    if (!undo.has) return;
    setColorsText(undo.text);
    setUndo({ has: false, text: "" });
    flash(T.undone);
  }

  function doReset() {
    setUndo({ has: colorsText.length > 0, text: colorsText });
    setStrength(DEFAULT_STRENGTH);
    setWide(false);
    setColorsText("");
    workRef.current = null as unknown as HTMLCanvasElement;
    prevRef.current = null as unknown as HTMLCanvasElement;
    setHasImage(false);
    setImgName("");
    setImgInfo("");
    setMsg({ level: "", text: "" });
    setNeedRefresh(false);
    flash(T.resetDone);
  }

  function onResetTap() {
    if (!resetArmed) {
      setResetArmed(true);
      window.clearTimeout(resetTimer.current);
      resetTimer.current = window.setTimeout(() => setResetArmed(false), 5000);
      return;
    }
    window.clearTimeout(resetTimer.current);
    setResetArmed(false);
    doReset();
  }

  const headline =
    tab === "photo"
      ? hasImage
        ? T.headPhoto(imgName, imgInfo)
        : T.headNoImage
      : T.headColors(rows.length, confusions.length);

  const shownConf = confusions.slice(0, 20);

  /* ---------- render ---------- */
  return (
    <div className="flex flex-col gap-4">
      <div role="tablist" aria-label={T.tabsLabel} className="flex gap-2 overflow-x-auto pb-1">
        {TAB_KEYS.map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={"chip " + BTN}
            style={tab === k ? ACTIVE : BORDER}
          >
            {k === "photo" ? T.tabPhoto : T.tabColors}
          </button>
        ))}
      </div>

      <div className="card flex flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="cbs-strength" className="text-base font-semibold">
            {T.strengthLabel}
          </label>
          <span className="text-sm font-medium">{strength + "%"}</span>
        </div>
        <input
          id="cbs-strength"
          type="range"
          min={0}
          max={100}
          step={5}
          value={strength}
          onChange={(e) => setStrength(clampStrength(Number(e.target.value)))}
          aria-valuetext={strength + " percent"}
          className="w-full"
        />
        <div className="flex gap-2 overflow-x-auto pb-1">
          {STRENGTH_CHOICES.map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={strength === n}
              onClick={() => setStrength(n)}
              className={"chip " + BTN}
              style={strength === n ? ACTIVE : BORDER}
            >
              {T.strengthChip(n)}
            </button>
          ))}
        </div>
        <p className="text-xs opacity-80">{T.strengthHint}</p>
        {tab === "photo" ? (
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium">{T.layoutLabel}</span>
            <div className="flex gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                aria-pressed={!wide}
                onClick={() => setWide(false)}
                className={"chip " + BTN}
                style={!wide ? ACTIVE : BORDER}
              >
                {T.layoutTwo}
              </button>
              <button
                type="button"
                aria-pressed={wide}
                onClick={() => setWide(true)}
                className={"chip " + BTN}
                style={wide ? ACTIVE : BORDER}
              >
                {T.layoutOne}
              </button>
            </div>
          </div>
        ) : null}
        <p className="text-xs opacity-80">{savedAt.length > 0 ? T.savedAt(savedAt) : T.notSavedYet}</p>
      </div>

      {tab === "photo" ? (
        <>
          <div className="card flex flex-col gap-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold">{T.photoTitle}</h2>
              <button type="button" className={"btn-secondary " + BTN} onClick={loadSample}>
                {T.loadExample}
              </button>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                className={"btn-primary " + BTN}
                disabled={busy.length > 0}
                onClick={() => pickRef.current.click()}
              >
                {T.choosePicture}
              </button>
              <button
                type="button"
                className={"btn-secondary " + BTN}
                disabled={busy.length > 0}
                onClick={() => camRef.current.click()}
              >
                {T.takePhoto}
              </button>
            </div>
            <input
              key={"pick" + fileKey}
              ref={pickRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                void onPick(e.target.files);
              }}
            />
            <input
              key={"cam" + fileKey}
              ref={camRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => {
                void onPick(e.target.files);
              }}
            />
            <p className="text-xs opacity-80">{T.privacyNote}</p>
            {busy.length > 0 ? (
              <p className="text-sm" role="status">
                {busy}
              </p>
            ) : null}
            {msg.text.length > 0 ? (
              <div
                className="flex flex-col gap-2 rounded-lg border p-3 text-sm"
                style={msg.level === "red" ? RED : AMBER}
                role={msg.level === "red" ? "alert" : "status"}
              >
                <p>{msg.text}</p>
                {needRefresh ? (
                  <button type="button" className={"btn-secondary " + BTN} onClick={() => window.location.reload()}>
                    {T.refreshPage}
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>

          <div ref={resultRef} tabIndex={-1} aria-label={T.resultsLabel} className="flex flex-col gap-3 outline-none">
            {hasImage ? (
              <>
                <div className="card flex min-w-0 flex-col gap-2 p-3">
                  <h3 className="text-sm font-semibold">{T.original}</h3>
                  <canvas
                    ref={origRef}
                    role="img"
                    aria-label={T.originalLabel}
                    className="block h-auto w-full rounded-lg border"
                    style={BORDER}
                  />
                </div>
                <div className={wide ? "grid grid-cols-1 gap-3" : "grid grid-cols-2 gap-3"}>
                  {TYPE_KEYS.map((type) => (
                    <div key={type} className="card flex min-w-0 flex-col gap-2 p-3">
                      <h3 className="text-sm font-semibold">{T.typeShort[type] ?? type}</h3>
                      <canvas
                        ref={(el) => {
                          if (el) canvasMap.current.set(type, el);
                        }}
                        role="img"
                        aria-label={T.canvasLabel(T.typeNames[type] ?? type)}
                        className="block h-auto w-full rounded-lg border"
                        style={BORDER}
                      />
                      <p className="text-xs opacity-80">{T.typeHints[type] ?? ""}</p>
                      <button
                        type="button"
                        className={"btn-secondary " + BTN}
                        disabled={busy.length > 0}
                        onClick={() => {
                          void downloadOne(type);
                        }}
                      >
                        {T.downloadPng}
                      </button>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="card p-4 text-sm">{T.noImage}</div>
            )}
          </div>
        </>
      ) : (
        <>
          <div className="card flex flex-col gap-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="cbs-colors" className="text-base font-semibold">
                {T.colorsLabel}
              </label>
              <button type="button" className={"btn-secondary " + BTN} onClick={loadExampleColors}>
                {T.loadExample}
              </button>
            </div>
            <textarea
              id="cbs-colors"
              dir="ltr"
              rows={5}
              value={colorsText}
              maxLength={MAX_COLOR_CHARS}
              placeholder={T.colorsPlaceholder}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              onChange={(e) => setColorsText(e.target.value.slice(0, MAX_COLOR_CHARS))}
              className="input font-mono text-sm"
            />
            <p className="text-xs opacity-80">{T.colorsHelp(MAX_COLORS)}</p>
            {msg.text.length > 0 ? (
              <div className="rounded-lg border p-3 text-sm" style={msg.level === "red" ? RED : AMBER} role="status">
                {msg.text}
              </div>
            ) : null}
            {parsed.bad.length > 0 ? (
              <div className="rounded-lg border p-3 text-sm" style={AMBER} role="status">
                {T.badColors(parsed.bad)}
              </div>
            ) : null}
            {parsed.dups > 0 ? <p className="text-xs opacity-80">{T.dupNote(parsed.dups)}</p> : null}
            {parsed.tooMany > 0 ? <p className="text-xs opacity-80">{T.tooManyNote(MAX_COLORS, parsed.tooMany)}</p> : null}
            {parsed.capped ? <p className="text-xs opacity-80">{T.cappedNote}</p> : null}
          </div>

          <div ref={resultRef} tabIndex={-1} aria-label={T.resultsLabel} className="flex flex-col gap-3 outline-none">
            {rows.length === 0 ? (
              <div className="card p-4 text-sm">{T.noColors}</div>
            ) : (
              <>
                {rows.map((row, i) => {
                  const tiles = [{ key: "orig", label: T.original, hex: row.item.hex }].concat(
                    TYPE_KEYS.map((t, k) => ({ key: t, label: T.typeShort[t] ?? t, hex: row.sims[k] ?? "#000000" }))
                  );
                  return (
                    <div key={row.item.hex} className="card flex flex-col gap-2 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold">{T.colorN(i + 1)}</h3>
                        <button
                          type="button"
                          className={"btn-secondary " + BTN}
                          onClick={() => {
                            void doCopy(rowText(i));
                          }}
                        >
                          {T.copyRow}
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                        {tiles.map((tile) => (
                          <div key={tile.key} className="flex min-w-0 flex-col gap-1">
                            <div
                              className="h-12 w-full rounded-lg border"
                              style={{ background: tile.hex, borderColor: "rgba(128,128,128,0.35)" }}
                              role="img"
                              aria-label={tile.label + " " + tile.hex}
                            />
                            <span className="truncate text-xs font-medium">{tile.label}</span>
                            <span className="font-mono text-xs" dir="ltr">
                              {tile.hex}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
                <div
                  className="card flex flex-col gap-2 p-4"
                  style={rows.length >= 2 ? (confusions.length > 0 ? AMBER : ACTIVE) : BORDER}
                >
                  <h3 className="text-base font-semibold">{T.confTitle}</h3>
                  {rows.length < 2 ? (
                    <p className="text-sm">{T.needTwo}</p>
                  ) : confusions.length === 0 ? (
                    <p className="text-sm">{T.noneAlike}</p>
                  ) : (
                    <>
                      <p className="text-sm font-medium">{T.confHead(confusions.length)}</p>
                      {TYPE_KEYS.map((t) => {
                        const list = shownConf.filter((c) => c.type === t);
                        if (list.length === 0) return null;
                        return (
                          <div key={t} className="flex flex-col gap-1">
                            <h4 className="text-sm font-semibold">{T.typeShort[t] ?? t}</h4>
                            <ul className="list-disc ps-5 text-start text-sm">
                              {list.map((c) => (
                                <li key={t + c.a + "-" + c.b}>{T.pairText(c.a + 1, c.b + 1, hexOf(c.a), hexOf(c.b))}</li>
                              ))}
                            </ul>
                          </div>
                        );
                      })}
                      {confusions.length > shownConf.length ? (
                        <p className="text-xs">{T.moreLines(confusions.length - shownConf.length)}</p>
                      ) : null}
                    </>
                  )}
                  <p className="text-xs opacity-80">{T.roughGuide}</p>
                </div>
              </>
            )}
          </div>
        </>
      )}

      <div className="card flex flex-col gap-2 p-4">
        <h2 className="text-base font-semibold">{T.limitsTitle}</h2>
        <ul className="list-disc ps-5 text-start text-sm">
          {T.limits.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </div>

      <div
        className="sticky bottom-0 z-10 flex flex-col gap-1 rounded-xl border p-2"
        style={{
          background: "rgba(128,128,128,0.2)",
          backdropFilter: "blur(10px)",
          borderColor: "rgba(128,128,128,0.35)",
        }}
      >
        <p className="truncate text-sm font-medium">{headline}</p>
        <p className="min-h-5 text-xs" role="status" aria-live="polite">
          {notice}
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {tab === "photo" ? (
            <>
              <button
                type="button"
                className={"btn-primary " + BTN}
                disabled={busy.length > 0}
                onClick={() => pickRef.current.click()}
              >
                {T.choosePicture}
              </button>
              <button
                type="button"
                className={"btn-secondary " + BTN}
                disabled={busy.length > 0}
                onClick={() => camRef.current.click()}
              >
                {T.takePhoto}
              </button>
              <button type="button" className={"btn-secondary " + BTN} onClick={loadSample}>
                {T.loadExample}
              </button>
              <button
                type="button"
                className={"btn-secondary " + BTN}
                disabled={!hasImage || busy.length > 0}
                onClick={() => {
                  void downloadSheet();
                }}
              >
                {T.downloadSheet}
              </button>
              <button type="button" className={"btn-ghost " + BTN} onClick={onResetTap}>
                {resetArmed ? T.tapAgain : T.reset}
              </button>
            </>
          ) : (
            <>
              <button type="button" className={"btn-secondary " + BTN} onClick={loadExampleColors}>
                {T.loadExample}
              </button>
              <button
                type="button"
                className={"btn-secondary " + BTN}
                onClick={() => {
                  void pasteColors();
                }}
              >
                {T.paste}
              </button>
              <button
                type="button"
                className={"btn-primary " + BTN}
                disabled={rows.length === 0}
                onClick={() => {
                  void doCopy(buildReport());
                }}
              >
                {T.copyAll}
              </button>
              <button type="button" className={"btn-secondary " + BTN} disabled={rows.length === 0} onClick={downloadTxt}>
                {T.downloadTxt}
              </button>
              <button type="button" className={"btn-ghost " + BTN} disabled={!undo.has} onClick={doUndo}>
                {T.undo}
              </button>
              <button
                type="button"
                className={"btn-ghost " + BTN}
                disabled={colorsText.length === 0}
                onClick={clearColors}
              >
                {T.clear}
              </button>
              <button type="button" className={"btn-ghost " + BTN} onClick={onResetTap}>
                {resetArmed ? T.tapAgain : T.reset}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
