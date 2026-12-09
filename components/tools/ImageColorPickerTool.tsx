"use client";

import { useEffect, useRef, useState } from "react";
import {
  EXPORT_FORMATS,
  FORMAT_LABELS,
  MAX_FILE_BYTES,
  MAX_PIXELS,
  MAX_SAVED,
  PALETTE_SIZES,
  SAMPLE_SIZES,
  WORK_SIDE,
  contrastLabel,
  contrastRatio,
  exportExtension,
  extractPalette,
  formatBytes,
  formatCmyk,
  formatHsl,
  formatPalette,
  formatRgb,
  guessImageType,
  nearestName,
  parseHex,
  ratioLabel,
  readableText,
  rgbToCmyk,
  rgbToHex,
  rgbToHsl,
} from "../../lib/color-picker-engine";
import type { PaletteColor, Rgb } from "../../lib/color-picker-engine";

type Swatch = { id: number; r: number; g: number; b: number };
type Store = { picks: Swatch[]; undo: Swatch[][]; redo: Swatch[][] };

const SETTINGS_KEY = "tgp-color-picker-settings";
const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-50";
const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = {
  borderColor: "rgba(34,197,94,0.8)",
  background: "rgba(34,197,94,0.15)",
};
const amberStyle = {
  borderColor: "rgba(245,158,11,0.7)",
  background: "rgba(245,158,11,0.12)",
};
const WHITE = { r: 255, g: 255, b: 255 };
const BLACK = { r: 0, g: 0, b: 0 };

const ICON_COPY = "M9 9h10v10H9z M5 15V5h10";
const ICON_DOWNLOAD = "M12 4v11 M7 11l5 5 5-5 M5 20h14";
const ICON_SHARE = "M12 4v11 M8 8l4-4 4 4 M5 14v6h14v-6";
const ICON_CAMERA = "M4 8h3l2-3h6l2 3h3v11H4z M12 9a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7";
const ICON_IMAGE = "M4 5h16v14H4z M4 16l5-5 4 4 3-3 4 4 M9 9h.01";
const ICON_PASTE = "M9 4h6v3H9z M9 5H6v15h12V5h-3";
const ICON_UNDO = "M9 7L4 12l5 5 M4 12h11a5 5 0 0 1 0 10h-3";
const ICON_REDO = "M15 7l5 5-5 5 M20 12H9a5 5 0 0 0 0 10h3";
const ICON_TRASH = "M5 7h14 M9 7V4h6v3 M7 7l1 13h8l1-13";
const ICON_RESET = "M20 12a8 8 0 1 1-3-6.2 M20 4v5h-5";
const ICON_PLUS = "M12 5v14 M5 12h14";
const ICON_UP = "M12 19V5 M6 11l6-6 6 6";
const ICON_DOWN = "M12 5v14 M6 13l6 6 6-6";
const ICON_LEFT = "M19 12H5 M11 6l-6 6 6 6";
const ICON_RIGHT = "M5 12h14 M13 6l6 6-6 6";

function Svg(props: { d: string }) {
  return (
    <svg
      aria-hidden="true"
      width={18}
      height={18}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={props.d} />
    </svg>
  );
}

function Chip(props: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={props.active}
      onClick={props.onClick}
      className="chip min-h-11"
      style={props.active ? activeStyle : borderStyle}
    >
      {props.children}
    </button>
  );
}

function ValueRow(props: { label: string; value: string; onCopy: () => void }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border p-2" style={borderStyle}>
      <div className="min-w-0 flex-1">
        <p className="text-xs opacity-70">{props.label}</p>
        <p className="truncate font-mono text-sm font-bold">{props.value}</p>
      </div>
      <button type="button" className={"btn-secondary " + BTN} onClick={props.onCopy}>
        <Svg d={ICON_COPY} /> Copy
      </button>
    </div>
  );
}

function pause(ms: number) {
  return new Promise<void>((resolve) => {
    window.setTimeout(() => resolve(), ms);
  });
}

async function copyText(text: string) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* try the fallback below */
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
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

function saveBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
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
  try {
    return await file.arrayBuffer();
  } catch {
    /* try FileReader next */
  }
  try {
    return await readWithReader(file);
  } catch {
    /* short pause, then one last try */
  }
  await pause(150);
  return await file.arrayBuffer();
}

async function decode(blob: Blob) {
  if (typeof createImageBitmap === "function") {
    try {
      const bmp = await createImageBitmap(blob);
      return {
        source: bmp as CanvasImageSource,
        width: bmp.width,
        height: bmp.height,
        release: () => bmp.close(),
      };
    } catch {
      /* fall back to an image element */
    }
  }
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("decode failed"));
      el.src = url;
    });
    return {
      source: img as CanvasImageSource,
      width: img.naturalWidth,
      height: img.naturalHeight,
      release: () => URL.revokeObjectURL(url),
    };
  } catch (err) {
    URL.revokeObjectURL(url);
    throw err;
  }
}

export default function ImageColorPickerTool() {
  const canvasRef = useRef(null as unknown as HTMLCanvasElement);
  const zoomRef = useRef(null as unknown as HTMLCanvasElement);
  const editorRef = useRef(null as unknown as HTMLDivElement);
  const loadRef = useRef(null as unknown as (file: File) => Promise<void>);
  const posRef = useRef({ x: 0, y: 0 });
  const idRef = useRef(1);
  const flashTimer = useRef(0);
  const draggingRef = useRef(false);
  const busyRef = useRef(false);

  const [inputKey, setInputKey] = useState(0);
  const [cameraKey, setCameraKey] = useState(0);
  const [ready, setReady] = useState(false);
  const [version, setVersion] = useState(0);
  const [info, setInfo] = useState({ name: "", width: 0, height: 0, bytes: 0, shownW: 0, shownH: 0 });
  const [busy, setBusy] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [problem, setProblem] = useState("");
  const [readFail, setReadFail] = useState(false);
  const [current, setCurrent] = useState({ r: 99, g: 102, b: 241 });
  const [marker, setMarker] = useState({ x: 50, y: 50, show: false });
  const [sample, setSample] = useState(1);
  const [dragPick, setDragPick] = useState(true);
  const [paletteSize, setPaletteSize] = useState(6);
  const [palette, setPalette] = useState([] as PaletteColor[]);
  const [store, setStore] = useState({ picks: [], undo: [], redo: [] } as Store);
  const [format, setFormat] = useState("hex");
  const [source, setSource] = useState("palette");
  const [message, setMessage] = useState({ text: "", bad: false });
  const [hexInput, setHexInput] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [canShare, setCanShare] = useState(false);

  function flash(text: string, bad?: boolean) {
    setMessage({ text: text, bad: bad === true });
    window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setMessage({ text: "", bad: false }), 3500);
  }

  async function copy(text: string, label: string) {
    const ok = await copyText(text);
    flash(ok ? "Copied " + label : "Copy failed. Select the text and copy it by hand.", !ok);
  }

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const s = JSON.parse(raw);
        if (PALETTE_SIZES.includes(s.paletteSize)) setPaletteSize(s.paletteSize);
        if (SAMPLE_SIZES.includes(s.sample)) setSample(s.sample);
        if (typeof s.dragPick === "boolean") setDragPick(s.dragPick);
        if (typeof s.format === "string" && EXPORT_FORMATS.includes(s.format)) setFormat(s.format);
      }
    } catch {
      /* settings are optional */
    }
    setCanShare(typeof navigator.share === "function");
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    try {
      window.localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({ paletteSize: paletteSize, sample: sample, dragPick: dragPick, format: format }),
      );
    } catch {
      /* settings are optional */
    }
    return undefined;
  }, [loaded, paletteSize, sample, dragPick, format]);

  useEffect(() => {
    loadRef.current = ingestFile;
    return undefined;
  });

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement;
      const tag = target && target.tagName ? target.tagName : "";
      if (["INPUT", "TEXTAREA", "SELECT"].includes(tag)) return;
      if (target && target.isContentEditable) return;
      const items = e.clipboardData ? e.clipboardData.items : undefined;
      if (!items) return;
      for (let i = 0; i < items.length; i += 1) {
        const it = items[i];
        if (it && it.type.startsWith("image/")) {
          const f = it.getAsFile();
          if (f) {
            e.preventDefault();
            void loadRef.current(f);
            return;
          }
        }
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);

  useEffect(() => {
    if (ready) buildPalette(paletteSize);
    return undefined;
  }, [ready, paletteSize, version]);

  useEffect(() => {
    if (version === 0) return undefined;
    const t = window.setTimeout(() => {
      if (editorRef.current) editorRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 120);
    return () => window.clearTimeout(t);
  }, [version]);

  useEffect(() => {
    return () => {
      window.clearTimeout(flashTimer.current);
      const canvas = canvasRef.current;
      if (canvas) {
        canvas.width = 1;
        canvas.height = 1;
      }
    };
  }, []);

  function buildPalette(count: number) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const k = Math.min(1, 200 / Math.max(canvas.width, canvas.height));
    const sw = Math.max(1, Math.round(canvas.width * k));
    const sh = Math.max(1, Math.round(canvas.height * k));
    const small = document.createElement("canvas");
    small.width = sw;
    small.height = sh;
    const sctx = small.getContext("2d");
    if (!sctx) return;
    sctx.drawImage(canvas, 0, 0, sw, sh);
    const data = sctx.getImageData(0, 0, sw, sh).data;
    setPalette(extractPalette(data, count));
  }

  function drawZoom(canvas: HTMLCanvasElement, x: number, y: number) {
    const zoom = zoomRef.current;
    if (!zoom) return;
    const zctx = zoom.getContext("2d");
    if (!zctx) return;
    const cells = 9;
    const half = 4;
    zctx.imageSmoothingEnabled = false;
    zctx.fillStyle = "#ffffff";
    zctx.fillRect(0, 0, zoom.width, zoom.height);
    zctx.drawImage(canvas, x - half, y - half, cells, cells, 0, 0, zoom.width, zoom.height);
    const cs = zoom.width / cells;
    zctx.lineWidth = 2;
    zctx.strokeStyle = "#000000";
    zctx.strokeRect(half * cs, half * cs, cs, cs);
    zctx.lineWidth = 1;
    zctx.strokeStyle = "#ffffff";
    zctx.strokeRect(half * cs + 2, half * cs + 2, cs - 4, cs - 4);
  }

  function pickAt(px: number, py: number) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    const x = Math.min(canvas.width - 1, Math.max(0, Math.floor(px)));
    const y = Math.min(canvas.height - 1, Math.max(0, Math.floor(py)));
    const half = Math.floor(sample / 2);
    const x0 = Math.max(0, x - half);
    const y0 = Math.max(0, y - half);
    const x1 = Math.min(canvas.width - 1, x + half);
    const y1 = Math.min(canvas.height - 1, y + half);
    const data = ctx.getImageData(x0, y0, x1 - x0 + 1, y1 - y0 + 1).data;
    let sr = 0;
    let sg = 0;
    let sb = 0;
    let n = 0;
    for (let i = 0; i + 3 < data.length; i += 4) {
      sr += data[i] ?? 0;
      sg += data[i + 1] ?? 0;
      sb += data[i + 2] ?? 0;
      n += 1;
    }
    if (n === 0) return;
    posRef.current = { x: x, y: y };
    setCurrent({ r: Math.round(sr / n), g: Math.round(sg / n), b: Math.round(sb / n) });
    setMarker({
      x: ((x + 0.5) / canvas.width) * 100,
      y: ((y + 0.5) / canvas.height) * 100,
      show: true,
    });
    drawZoom(canvas, x, y);
  }

  function pickFromPoint(clientX: number, clientY: number) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width * rect.height === 0) return;
    pickAt(
      ((clientX - rect.left) / rect.width) * canvas.width,
      ((clientY - rect.top) / rect.height) * canvas.height,
    );
  }

  function nudge(dx: number, dy: number) {
    pickAt(posRef.current.x + dx, posRef.current.y + dy);
  }

  function paintCanvas(source: CanvasImageSource, w: number, h: number, name: string, bytes: number) {
    const canvas = canvasRef.current;
    if (!canvas) return false;
    const scale = Math.min(1, WORK_SIDE / Math.max(w, h));
    const cw = Math.max(1, Math.round(w * scale));
    const ch = Math.max(1, Math.round(h * scale));
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return false;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, cw, ch);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(source, 0, 0, cw, ch);
    setInfo({ name: name, width: w, height: h, bytes: bytes, shownW: cw, shownH: ch });
    setReady(true);
    setVersion((v) => v + 1);
    pickAt(Math.floor(cw / 2), Math.floor(ch / 2));
    return true;
  }

  async function runIngest(file: File) {
    const type = guessImageType(file.name, file.type);
    if (type === "") {
      setProblem(
        "This file type is not supported. Use a JPG, PNG, WebP, GIF, BMP or AVIF image. HEIC, SVG and RAW photos cannot be opened here.",
      );
      return;
    }
    if (file.size === 0) {
      setProblem("This file is empty (0 bytes). Pick a different photo.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setProblem(
        "This photo is " + formatBytes(file.size) + ", which is over the 50 MB limit. Shrink it with the Image Compressor first, then try again.",
      );
      return;
    }
    let buffer = null as unknown as ArrayBuffer;
    try {
      buffer = await readBuffer(file);
    } catch {
      setReadFail(true);
      setProblem(
        "Your phone did not let this page read the photo. This can happen with some cloud or gallery apps. Tap Refresh page and pick the photo again, or save it to your phone first.",
      );
      return;
    }
    try {
      const d = await decode(new Blob([buffer as BlobPart], { type: type }));
      try {
        if (d.width * d.height === 0) {
          setProblem("This image has no readable size. Try a JPG or PNG copy.");
          return;
        }
        if (d.width * d.height > MAX_PIXELS) {
          setProblem("This photo is over 100 megapixels, which is more than this tool opens. Resize it first.");
          return;
        }
        if (!paintCanvas(d.source, d.width, d.height, file.name, file.size)) {
          setProblem("Your browser could not create a drawing area for this photo. Try a smaller one.");
        }
      } finally {
        d.release();
      }
    } catch {
      setProblem(
        "This image could not be opened. It may be damaged, or in a format this browser cannot decode. Try a JPG or PNG copy.",
      );
    }
  }

  async function ingestFile(file: File) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setProblem("");
    setReadFail(false);
    try {
      await runIngest(file);
    } finally {
      busyRef.current = false;
      setBusy(false);
      setInputKey((k) => k + 1);
      setCameraKey((k) => k + 1);
    }
  }

  async function pasteImage() {
    setProblem("");
    try {
      if (!navigator.clipboard || typeof navigator.clipboard.read !== "function") {
        setProblem("This browser cannot paste images with a button. Use Choose photo instead.");
        return;
      }
      const items = await navigator.clipboard.read();
      for (const entry of items) {
        const t = entry.types.find((x) => x.startsWith("image/"));
        if (t) {
          const blob = await entry.getType(t);
          const ext = t.split("/")[1] ?? "png";
          await ingestFile(new File([blob], "pasted-image." + ext, { type: t }));
          return;
        }
      }
      setProblem("There is no image on the clipboard. Copy an image first, then tap Paste.");
    } catch {
      setProblem("The browser blocked clipboard access. Allow it for this site, or use Choose photo instead.");
    }
  }

  function loadExample() {
    setProblem("");
    setReadFail(false);
    const c = document.createElement("canvas");
    c.width = 900;
    c.height = 600;
    const g = c.getContext("2d");
    if (!g) return;
    const sky = g.createLinearGradient(0, 0, 0, 600);
    sky.addColorStop(0, "#1e3a8a");
    sky.addColorStop(0.55, "#f97316");
    sky.addColorStop(1, "#fde68a");
    g.fillStyle = sky;
    g.fillRect(0, 0, 900, 600);
    g.fillStyle = "#fef3c7";
    g.beginPath();
    g.arc(640, 300, 70, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#065f46";
    g.beginPath();
    g.moveTo(0, 600);
    g.lineTo(0, 430);
    g.quadraticCurveTo(220, 330, 450, 450);
    g.quadraticCurveTo(700, 560, 900, 420);
    g.lineTo(900, 600);
    g.closePath();
    g.fill();
    g.fillStyle = "#7c2d12";
    g.fillRect(0, 540, 900, 60);
    const dots = ["#ec4899", "#a855f7", "#facc15", "#f43f5e"];
    for (let i = 0; i < 12; i += 1) {
      g.fillStyle = dots[i % dots.length] ?? "#ec4899";
      g.beginPath();
      g.arc(60 + i * 72, 500 + (i % 3) * 14, 16, 0, Math.PI * 2);
      g.fill();
    }
    paintCanvas(c, 900, 600, "example-sunset.png", 0);
  }

  function clearPhoto() {
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.width = 1;
      canvas.height = 1;
    }
    setReady(false);
    setMarker({ x: 50, y: 50, show: false });
    setPalette([]);
    setInfo({ name: "", width: 0, height: 0, bytes: 0, shownW: 0, shownH: 0 });
    setProblem("");
    setReadFail(false);
    setInputKey((k) => k + 1);
    setCameraKey((k) => k + 1);
  }

  function resetSettings() {
    setPaletteSize(6);
    setSample(1);
    setDragPick(true);
    setFormat("hex");
    setSource("palette");
    flash("Settings are back to the defaults.");
  }

  function applyPicks(fn: (list: Swatch[]) => Swatch[]) {
    setStore((s) => ({ picks: fn(s.picks), undo: [...s.undo.slice(-59), s.picks], redo: [] }));
  }

  function undo() {
    setStore((s) => {
      const prev = s.undo[s.undo.length - 1];
      if (prev === undefined) return s;
      return { picks: prev, undo: s.undo.slice(0, -1), redo: [...s.redo, s.picks] };
    });
  }

  function redo() {
    setStore((s) => {
      const next = s.redo[s.redo.length - 1];
      if (next === undefined) return s;
      return { picks: next, undo: [...s.undo, s.picks], redo: s.redo.slice(0, -1) };
    });
  }

  function saveMany(colors: Rgb[]) {
    const have = store.picks.map((s) => rgbToHex(s.r, s.g, s.b));
    const add = [] as Swatch[];
    for (const c of colors) {
      const hx = rgbToHex(c.r, c.g, c.b);
      if (have.includes(hx)) continue;
      if (store.picks.length + add.length >= MAX_SAVED) break;
      have.push(hx);
      add.push({ id: idRef.current, r: c.r, g: c.g, b: c.b });
      idRef.current += 1;
    }
    if (add.length === 0) {
      if (store.picks.length >= MAX_SAVED) {
        flash("My colours is full (" + MAX_SAVED + "). Remove one first.", true);
      } else {
        flash("Already in My colours.");
      }
      return;
    }
    applyPicks((list) => [...list, ...add]);
    const first = add[0];
    flash(
      add.length === 1 && first
        ? "Saved " + rgbToHex(first.r, first.g, first.b)
        : "Added " + add.length + " colours to My colours.",
    );
  }

  function selectColour(c: Rgb) {
    setCurrent({ r: c.r, g: c.g, b: c.b });
    setMarker((m) => ({ x: m.x, y: m.y, show: false }));
  }

  function addHex() {
    const rgb = parseHex(hexInput);
    if (!rgb) {
      flash("Type a HEX code such as #FF8800.", true);
      return;
    }
    selectColour(rgb);
    saveMany([rgb]);
    setHexInput("");
  }

  const hex = rgbToHex(current.r, current.g, current.b);
  const hsl = rgbToHsl(current.r, current.g, current.b);
  const cmyk = rgbToCmyk(current.r, current.g, current.b);
  const rgbText = formatRgb(current.r, current.g, current.b);
  const hslText = formatHsl(hsl.h, hsl.s, hsl.l);
  const cmykText = formatCmyk(cmyk.c, cmyk.m, cmyk.y, cmyk.k);
  const colourName = nearestName(current.r, current.g, current.b);
  const onWhite = contrastRatio(current, WHITE);
  const onBlack = contrastRatio(current, BLACK);

  const exportColors = [] as Rgb[];
  if (source === "saved") {
    for (const s of store.picks) exportColors.push({ r: s.r, g: s.g, b: s.b });
  } else {
    for (const p of palette) exportColors.push({ r: p.r, g: p.g, b: p.b });
  }
  const exportText = exportColors.length > 0 ? formatPalette(exportColors, format) : "";
  const hexList = exportColors.map((c) => rgbToHex(c.r, c.g, c.b)).join("\n");

  function downloadCode() {
    if (exportText === "") {
      flash("Nothing to export yet.", true);
      return;
    }
    saveBlob("palette." + exportExtension(format), new Blob([exportText], { type: "text/plain" }));
  }

  function downloadPng() {
    if (exportColors.length === 0) {
      flash("Nothing to draw yet.", true);
      return;
    }
    const cols = Math.min(exportColors.length, 6);
    const rows = Math.ceil(exportColors.length / 6);
    const cw = 180;
    const chh = 240;
    const cv = document.createElement("canvas");
    cv.width = cols * cw;
    cv.height = rows * chh;
    const g = cv.getContext("2d");
    if (!g) return;
    exportColors.forEach((c, i) => {
      const x = (i % 6) * cw;
      const y = Math.floor(i / 6) * chh;
      const hx = rgbToHex(c.r, c.g, c.b);
      g.fillStyle = hx;
      g.fillRect(x, y, cw, chh);
      g.fillStyle = readableText(c.r, c.g, c.b);
      g.font = "bold 24px sans-serif";
      g.textAlign = "center";
      g.fillText(hx, x + cw / 2, y + chh - 28);
    });
    cv.toBlob((blob) => {
      if (blob) {
        saveBlob("palette.png", blob);
      } else {
        flash("Could not create the image.", true);
      }
    }, "image/png");
  }

  async function shareColours() {
    if (exportColors.length === 0) {
      flash("Nothing to share yet.", true);
      return;
    }
    try {
      await navigator.share({
        title: "Colour palette",
        text: exportColors.map((c) => rgbToHex(c.r, c.g, c.b)).join(", "),
      });
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
      flash("Sharing is not available here.", true);
    }
  }

  const flashBox =
    message.text !== "" ? (
      <p
        role="status"
        aria-live="polite"
        className="rounded-lg border p-2 text-sm"
        style={message.bad ? amberStyle : activeStyle}
      >
        {message.text}
      </p>
    ) : null;

  const chooseBtn = (
    <label className={"btn-primary cursor-pointer " + BTN}>
      <Svg d={ICON_IMAGE} /> Choose photo
      <input
        key={inputKey}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files ? e.target.files[0] : undefined;
          if (f) void ingestFile(f);
        }}
      />
    </label>
  );

  const cameraBtn = (
    <label className={"btn-secondary cursor-pointer " + BTN}>
      <Svg d={ICON_CAMERA} /> Take photo
      <input
        key={cameraKey}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files ? e.target.files[0] : undefined;
          if (f) void ingestFile(f);
        }}
      />
    </label>
  );

  const pasteBtn = (
    <button type="button" className={"btn-secondary " + BTN} onClick={() => void pasteImage()}>
      <Svg d={ICON_PASTE} /> Paste
    </button>
  );

  return (
    <div className="space-y-5">
      {ready ? null : flashBox}

      {ready ? null : (
        <section className="card p-4 sm:p-5">
          <h2 className="text-lg font-bold">1. Load a photo</h2>
          <p className="mt-1 text-sm opacity-80">
            Pick, take or paste one image. It is read on this device and never uploaded.
          </p>
          <div
            className="mt-3 rounded-xl border-2 border-dashed p-4 text-center"
            style={dragOver ? activeStyle : borderStyle}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              const f = e.dataTransfer.files[0];
              if (f) void ingestFile(f);
            }}
          >
            <p className="text-sm">Drop an image here, or use a button below.</p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              {chooseBtn}
              {cameraBtn}
              {pasteBtn}
              <button type="button" className={"btn-ghost " + BTN} onClick={loadExample}>
                Try an example
              </button>
            </div>
            <p className="mt-3 text-xs opacity-70">
              JPG, PNG, WebP, GIF, BMP or AVIF. Up to 50 MB and 100 megapixels.
            </p>
          </div>
          {busy ? (
            <p role="status" className="mt-3 text-sm">
              Reading photo...
            </p>
          ) : null}
          {problem !== "" ? (
            <div role="alert" className="mt-3 rounded-lg border p-3 text-sm" style={amberStyle}>
              <p>{problem}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {readFail ? (
                  <button type="button" className={"btn-secondary " + BTN} onClick={() => window.location.reload()}>
                    Refresh page
                  </button>
                ) : null}
                <button
                  type="button"
                  className={"btn-ghost " + BTN}
                  onClick={() => {
                    setProblem("");
                    setReadFail(false);
                  }}
                >
                  Dismiss
                </button>
              </div>
            </div>
          ) : null}
        </section>
      )}

      <div ref={editorRef} className={ready ? "card scroll-mt-20 p-4 sm:p-5" : "hidden"}>
        <h2 className="text-lg font-bold">2. Tap or drag on the photo</h2>
        <p className="mt-1 text-sm opacity-80">
          {info.name} · {info.width} × {info.height} px
          {info.bytes > 0 ? " · " + formatBytes(info.bytes) : ""}
          {info.shownW !== info.width ? " · picking from a copy scaled to " + info.shownW + " × " + info.shownH + " px" : ""}
        </p>
        <div className="relative mt-3 overflow-hidden rounded-lg border" style={borderStyle}>
          <canvas
            ref={canvasRef}
            aria-label="Your photo. Tap or drag to pick a colour."
            style={{
              display: "block",
              width: "100%",
              height: "auto",
              cursor: "crosshair",
              touchAction: dragPick ? "none" : "auto",
            }}
            onPointerDown={(e) => {
              if (!dragPick) return;
              draggingRef.current = true;
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                /* capture is optional */
              }
              pickFromPoint(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (dragPick && draggingRef.current) pickFromPoint(e.clientX, e.clientY);
            }}
            onPointerUp={() => {
              draggingRef.current = false;
            }}
            onPointerCancel={() => {
              draggingRef.current = false;
            }}
            onClick={(e) => {
              if (!dragPick) pickFromPoint(e.clientX, e.clientY);
            }}
          />
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              left: marker.x + "%",
              top: marker.y + "%",
              width: 26,
              height: 26,
              transform: "translate(-50%, -50%)",
              borderRadius: 999,
              border: "3px solid #ffffff",
              boxShadow: "0 0 0 2px #000000",
              pointerEvents: "none",
              display: marker.show ? "block" : "none",
            }}
          />
        </div>

        <p className="mt-4 text-sm font-semibold">Sample size</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {SAMPLE_SIZES.map((n) => (
            <Chip key={n} active={sample === n} onClick={() => setSample(n)}>
              {n === 1 ? "Exact pixel" : n + " × " + n + " average"}
            </Chip>
          ))}
        </div>

        <p className="mt-4 text-sm font-semibold">Touch mode</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Chip active={dragPick} onClick={() => setDragPick(true)}>
            Drag to pick
          </Chip>
          <Chip active={!dragPick} onClick={() => setDragPick(false)}>
            Tap only (page can scroll)
          </Chip>
        </div>

        <p className="mt-4 text-sm font-semibold">Move one pixel</p>
        <div className="mt-2 grid w-48 grid-cols-3 gap-2">
          <span />
          <button type="button" aria-label="Move up" className={"btn-secondary " + BTN} onClick={() => nudge(0, -1)}>
            <Svg d={ICON_UP} />
          </button>
          <span />
          <button type="button" aria-label="Move left" className={"btn-secondary " + BTN} onClick={() => nudge(-1, 0)}>
            <Svg d={ICON_LEFT} />
          </button>
          <button type="button" aria-label="Move down" className={"btn-secondary " + BTN} onClick={() => nudge(0, 1)}>
            <Svg d={ICON_DOWN} />
          </button>
          <button type="button" aria-label="Move right" className={"btn-secondary " + BTN} onClick={() => nudge(1, 0)}>
            <Svg d={ICON_RIGHT} />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {chooseBtn}
          {cameraBtn}
          {pasteBtn}
          <button type="button" className={"btn-ghost " + BTN} onClick={clearPhoto}>
            <Svg d={ICON_TRASH} /> Clear photo
          </button>
          <button type="button" className={"btn-ghost " + BTN} onClick={resetSettings}>
            <Svg d={ICON_RESET} /> Reset settings
          </button>
        </div>
        {busy ? (
          <p role="status" className="mt-3 text-sm">
            Reading photo...
          </p>
        ) : null}
        {problem !== "" ? (
          <div role="alert" className="mt-3 rounded-lg border p-3 text-sm" style={amberStyle}>
            <p>{problem}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {readFail ? (
                <button type="button" className={"btn-secondary " + BTN} onClick={() => window.location.reload()}>
                  Refresh page
                </button>
              ) : null}
              <button
                type="button"
                className={"btn-ghost " + BTN}
                onClick={() => {
                  setProblem("");
                  setReadFail(false);
                }}
              >
                Dismiss
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {ready ? (
        <section className="card p-4 sm:p-5">
          <h2 className="text-lg font-bold">3. Colour details</h2>
          <div
            className="mt-3 flex h-24 items-center justify-center rounded-xl border"
            style={{ background: hex, borderColor: "rgba(128,128,128,0.35)", color: readableText(current.r, current.g, current.b) }}
          >
            <span className="font-mono text-2xl font-extrabold">{hex}</span>
          </div>
          <p className="mt-2 text-sm">
            Nearest common name: <strong>{colourName}</strong>
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <ValueRow label="HEX" value={hex} onCopy={() => void copy(hex, hex)} />
            <ValueRow label="RGB" value={rgbText} onCopy={() => void copy(rgbText, rgbText)} />
            <ValueRow label="HSL" value={hslText} onCopy={() => void copy(hslText, hslText)} />
            <ValueRow label="CMYK (simple estimate)" value={cmykText} onCopy={() => void copy(cmykText, cmykText)} />
          </div>
          <p className="mt-4 text-sm font-semibold">Text contrast (WCAG 2.x)</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <div className="rounded-lg border p-3 text-center" style={{ background: "#ffffff", borderColor: "rgba(128,128,128,0.35)" }}>
              <p className="text-2xl font-bold" style={{ color: hex }}>
                Aa
              </p>
              <p className="text-xs" style={{ color: "#334155" }}>
                On white: {ratioLabel(onWhite)}
              </p>
              <p className="text-xs font-semibold" style={{ color: "#334155" }}>
                {contrastLabel(onWhite)}
              </p>
            </div>
            <div className="rounded-lg border p-3 text-center" style={{ background: "#000000", borderColor: "rgba(128,128,128,0.35)" }}>
              <p className="text-2xl font-bold" style={{ color: hex }}>
                Aa
              </p>
              <p className="text-xs" style={{ color: "#e2e8f0" }}>
                On black: {ratioLabel(onBlack)}
              </p>
              <p className="text-xs font-semibold" style={{ color: "#e2e8f0" }}>
                {contrastLabel(onBlack)}
              </p>
            </div>
          </div>
        </section>
      ) : null}

      {ready ? (
        <section className="card p-4 sm:p-5">
          <h2 className="text-lg font-bold">4. Palette from the photo</h2>
          <p className="mt-1 text-sm opacity-80">The main colours of the whole picture, biggest area first.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {PALETTE_SIZES.map((n) => (
              <Chip key={n} active={paletteSize === n} onClick={() => setPaletteSize(n)}>
                {n} colours
              </Chip>
            ))}
          </div>
          {palette.length > 0 ? (
            <div className="mt-3 flex h-16 overflow-hidden rounded-lg border" style={borderStyle}>
              {palette.map((p, i) => (
                <div
                  key={rgbToHex(p.r, p.g, p.b) + i}
                  title={rgbToHex(p.r, p.g, p.b)}
                  style={{ flex: Math.max(3, Math.round(p.share * 100)) + " 1 0%", background: rgbToHex(p.r, p.g, p.b) }}
                />
              ))}
            </div>
          ) : null}
          <ul className="mt-3 space-y-2">
            {palette.map((p, i) => {
              const px = rgbToHex(p.r, p.g, p.b);
              const pct = Math.round(p.share * 100);
              return (
                <li key={px + i} className="flex items-center gap-2 rounded-lg border p-2" style={borderStyle}>
                  <button
                    type="button"
                    aria-label={"Use " + px + " as the current colour"}
                    className="h-11 w-11 shrink-0 rounded-lg border"
                    style={{ background: px, borderColor: "rgba(128,128,128,0.35)" }}
                    onClick={() => selectColour(p)}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-sm font-bold">{px}</p>
                    <p className="truncate text-xs opacity-70">
                      {pct < 1 ? "under 1%" : pct + "%"} of the photo · {nearestName(p.r, p.g, p.b)}
                    </p>
                  </div>
                  <button type="button" className={"btn-secondary " + BTN} onClick={() => void copy(px, px)}>
                    <Svg d={ICON_COPY} /> Copy
                  </button>
                  <button type="button" aria-label={"Save " + px} className={"btn-ghost min-w-11 " + BTN} onClick={() => saveMany([p])}>
                    <Svg d={ICON_PLUS} />
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              className={"btn-secondary " + BTN}
              disabled={palette.length === 0}
              onClick={() => saveMany(palette)}
            >
              <Svg d={ICON_PLUS} /> Add all to My colours
            </button>
          </div>
        </section>
      ) : null}

      <section className="card p-4 sm:p-5">
        <h2 className="text-lg font-bold">5. My colours</h2>
        <p className="mt-1 text-sm opacity-80">
          Up to {MAX_SAVED} colours, kept while this page is open. Photos are never stored.
        </p>
        <div className="mt-3 flex gap-2">
          <input
            className="input min-h-11 flex-1"
            value={hexInput}
            onChange={(e) => setHexInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") addHex();
            }}
            placeholder="#FF8800"
            aria-label="Add a colour by HEX code"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
          />
          <button type="button" className={"btn-secondary " + BTN} onClick={addHex}>
            <Svg d={ICON_PLUS} /> Add HEX
          </button>
        </div>
        {store.picks.length === 0 ? (
          <p className="mt-3 text-sm opacity-70">Nothing saved yet. Tap Save in the bar at the bottom, or add a HEX code above.</p>
        ) : (
          <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {store.picks.map((s) => {
              const sx = rgbToHex(s.r, s.g, s.b);
              return (
                <li key={s.id} className="rounded-xl border p-2" style={borderStyle}>
                  <button
                    type="button"
                    aria-label={"Use " + sx + " as the current colour"}
                    className="block h-14 w-full rounded-lg border"
                    style={{ background: sx, borderColor: "rgba(128,128,128,0.35)" }}
                    onClick={() => selectColour(s)}
                  />
                  <p className="mt-1 font-mono text-sm font-bold">{sx}</p>
                  <div className="mt-1 flex gap-2">
                    <button type="button" className={"btn-secondary flex-1 " + BTN} onClick={() => void copy(sx, sx)}>
                      Copy
                    </button>
                    <button
                      type="button"
                      aria-label={"Remove " + sx}
                      className={"btn-ghost min-w-11 " + BTN}
                      onClick={() => applyPicks((list) => list.filter((x) => x.id !== s.id))}
                    >
                      <Svg d={ICON_TRASH} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className={"btn-secondary " + BTN} onClick={undo} disabled={store.undo.length === 0}>
            <Svg d={ICON_UNDO} /> Undo
          </button>
          <button type="button" className={"btn-secondary " + BTN} onClick={redo} disabled={store.redo.length === 0}>
            <Svg d={ICON_REDO} /> Redo
          </button>
          <button
            type="button"
            className={"btn-ghost " + BTN}
            disabled={store.picks.length === 0}
            onClick={() => applyPicks(() => [])}
          >
            <Svg d={ICON_TRASH} /> Clear all
          </button>
        </div>
      </section>

      <section className="card p-4 sm:p-5">
        <h2 className="text-lg font-bold">6. Export</h2>
        <p className="mt-3 text-sm font-semibold">What to export</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Chip active={source === "palette"} onClick={() => setSource("palette")}>
            Palette from photo ({palette.length})
          </Chip>
          <Chip active={source === "saved"} onClick={() => setSource("saved")}>
            My colours ({store.picks.length})
          </Chip>
        </div>
        <p className="mt-3 text-sm font-semibold">Format</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {FORMAT_LABELS.map((f) => (
            <Chip key={f.key} active={format === f.key} onClick={() => setFormat(f.key)}>
              {f.label}
            </Chip>
          ))}
        </div>
        <textarea
          readOnly
          rows={6}
          className="input mt-3 font-mono text-xs"
          aria-label="Exported colours"
          value={exportText === "" ? "Nothing to export yet. Load a photo or save some colours first." : exportText}
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            className={"btn-primary " + BTN}
            disabled={exportText === ""}
            onClick={() => void copy(exportText, "the code")}
          >
            <Svg d={ICON_COPY} /> Copy code
          </button>
          <button
            type="button"
            className={"btn-secondary " + BTN}
            disabled={exportText === ""}
            onClick={() => void copy(hexList, "all HEX codes")}
          >
            <Svg d={ICON_COPY} /> Copy all HEX
          </button>
          <button type="button" className={"btn-secondary " + BTN} disabled={exportText === ""} onClick={downloadCode}>
            <Svg d={ICON_DOWNLOAD} /> Download file
          </button>
          <button type="button" className={"btn-secondary " + BTN} disabled={exportText === ""} onClick={downloadPng}>
            <Svg d={ICON_DOWNLOAD} /> Palette PNG
          </button>
          {canShare ? (
            <button type="button" className={"btn-secondary " + BTN} disabled={exportText === ""} onClick={() => void shareColours()}>
              <Svg d={ICON_SHARE} /> Share
            </button>
          ) : null}
        </div>
      </section>

      <section className="card p-4 sm:p-5">
        <h2 className="text-lg font-bold">What this tool can do, and its limits</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
          <li>One photo at a time: JPG, PNG, WebP, GIF, BMP or AVIF, up to 50 MB and 100 megapixels. HEIC, SVG and RAW files do not open.</li>
          <li>Colours are read from a copy scaled to 2400 px on the long side, so very large photos are read to within a few original pixels.</li>
          <li>You get the colour your browser shows (sRGB). Camera white balance, screen brightness and print profiles can make the same colour look different elsewhere.</li>
          <li>JPEG compression adds tiny colour noise. Use a 3 × 3 or 5 × 5 average for a steadier value.</li>
          <li>Transparent areas read as white. Animated GIFs use the first frame.</li>
          <li>The palette holds 3 to 12 colours and is built from a shrunken copy. A flat picture can give fewer colours than you asked for.</li>
          <li>CMYK is a simple maths estimate, not a print profile.</li>
          <li>Everything runs in your browser on the main thread. Nothing is uploaded. Your sample size, palette size, touch mode and export format are remembered on this device.</li>
        </ul>
      </section>

      <div
        className={ready ? "sticky bottom-0 z-10 rounded-xl border p-2" : "hidden"}
        style={{
          borderColor: "rgba(128,128,128,0.35)",
          background: "rgba(128,128,128,0.2)",
          backdropFilter: "blur(10px)",
        }}
      >
        {flashBox}
        <div className="flex items-center gap-3">
          <canvas
            ref={zoomRef}
            width={72}
            height={72}
            aria-label="Magnified view around the picked pixel"
            className="shrink-0 rounded-lg border"
            style={{ width: 72, height: 72, imageRendering: "pixelated", borderColor: "rgba(128,128,128,0.35)" }}
          />
          <div className="min-w-0 flex-1">
            <div className="h-6 rounded-md border" style={{ background: hex, borderColor: "rgba(128,128,128,0.35)" }} />
            <p className="mt-1 font-mono text-base font-bold">{hex}</p>
            <p className="truncate text-xs opacity-70">
              {rgbText} · {colourName}
            </p>
          </div>
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" className={"btn-primary flex-1 " + BTN} onClick={() => void copy(hex, hex)}>
            <Svg d={ICON_COPY} /> Copy HEX
          </button>
          <button type="button" className={"btn-secondary " + BTN} onClick={() => saveMany([current])}>
            <Svg d={ICON_PLUS} /> Save
          </button>
          <button type="button" aria-label="Undo" className={"btn-secondary min-w-11 " + BTN} onClick={undo} disabled={store.undo.length === 0}>
            <Svg d={ICON_UNDO} />
          </button>
          <button type="button" aria-label="Redo" className={"btn-secondary min-w-11 " + BTN} onClick={redo} disabled={store.redo.length === 0}>
            <Svg d={ICON_REDO} />
          </button>
        </div>
      </div>
    </div>
  );
}
