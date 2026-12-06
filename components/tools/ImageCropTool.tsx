"use client";

import { useEffect, useRef, useState } from "react";
import {
  ASPECTS,
  DEFAULT_QUALITY,
  HISTORY_LIMIT,
  MAX_FILE_BYTES,
  MAX_INPUT_PIXELS,
  PRESETS,
  aspectValue,
  baseName,
  extFor,
  fitInside,
  fmtLabel,
  isSupportedImage,
  loadImage,
  moveRect,
  normalizeRect,
  outputProblem,
  parseNum,
  planOutput,
  rectForAspect,
  renderCrop,
  resizeRect,
  resolveFormat,
  sameRect,
  scaleRect,
  transformedSize,
} from "../../lib/image-crop-engine";
import type { CropRect } from "../../lib/image-crop-engine";

const SETTINGS_KEY = "tgp-image-crop-settings";
const FORMAT_IDS: string[] = ["same", "jpeg", "png", "webp"];
const FORMAT_CHOICES = [
  { id: "same", label: "Same as photo" },
  { id: "jpeg", label: "JPG" },
  { id: "png", label: "PNG" },
  { id: "webp", label: "WebP" },
];
const STEPS = [1, 10, 50];
const WIDTH_CHIPS = [512, 1080, 1280, 1920];

const HANDLES = [
  { id: "nw", fx: 0, fy: 0, cursor: "nwse-resize" },
  { id: "n", fx: 0.5, fy: 0, cursor: "ns-resize" },
  { id: "ne", fx: 1, fy: 0, cursor: "nesw-resize" },
  { id: "e", fx: 1, fy: 0.5, cursor: "ew-resize" },
  { id: "se", fx: 1, fy: 1, cursor: "nwse-resize" },
  { id: "s", fx: 0.5, fy: 1, cursor: "ns-resize" },
  { id: "sw", fx: 0, fy: 1, cursor: "nesw-resize" },
  { id: "w", fx: 0, fy: 0.5, cursor: "ew-resize" },
];

const ICON_UPLOAD = "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12";
const ICON_DOWNLOAD = "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3";
const ICON_COPY = "M9 9h11v11H9zM5 15H4V4h11v1";
const ICON_SHARE = "M4 12v8h16v-8M16 6l-4-4-4 4M12 2v13";
const ICON_RESET = "M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5";
const ICON_ROTATE_L = "M1 4v6h6M3.5 15a9 9 0 1 0 2.1-9.4L1 10";
const ICON_ROTATE_R = "M23 4v6h-6M20.5 15a9 9 0 1 1-2.1-9.4L23 10";
const ICON_UNDO = "M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3";
const ICON_REDO = "M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3";
const ICON_CAMERA =
  "M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z";
const ICON_PASTE = "M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M9 2h6v4H9z";
const ICON_TRASH = "M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6";
const ICON_CROP = "M6 2v14a2 2 0 0 0 2 2h14M2 6h14a2 2 0 0 1 2 2v14";
const ICON_FLIP_H = "M12 3v18M8 7L3 12l5 5V7zM16 7l5 5-5 5V7z";
const ICON_FLIP_V = "M3 12h18M7 8l5-5 5 5H7zM7 16l5 5 5-5H7z";
const ICON_PLUS = "M12 5v14M5 12h14";
const ICON_MINUS = "M5 12h14";
const ICON_LEFT = "M15 18l-6-6 6-6";
const ICON_UP = "M18 15l-6-6-6 6";
const ICON_DOWN = "M6 9l6 6 6-6";
const ICON_RIGHT = "M9 18l6-6-6-6";
const ICON_SWAP = "M7 4L3 8l4 4M3 8h18M17 20l4-4-4-4M21 16H3";

const btn =
  "btn-secondary inline-flex min-h-11 items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
const primary =
  "btn-primary inline-flex min-h-11 items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };

type PtrEvent = {
  clientX: number;
  clientY: number;
  pointerId: number;
  currentTarget: Element;
  stopPropagation: () => void;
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

function Chip(props: { on: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      className="chip min-h-10"
      aria-pressed={props.on}
      style={props.on ? activeStyle : borderStyle}
      onClick={props.onClick}
    >
      {props.label}
    </button>
  );
}

function Stat(props: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-2 text-center" style={borderStyle}>
      <div className="text-xs opacity-70">{props.label}</div>
      <div className="break-words text-sm font-semibold">{props.value}</div>
    </div>
  );
}

function NumField(props: { label: string; value: number; onApply: (text: string) => void }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block text-xs opacity-70">{props.label}</span>
      <input
        key={String(props.value)}
        className="input min-h-11 w-full"
        type="number"
        inputMode="numeric"
        defaultValue={props.value}
        onBlur={(e) => props.onApply(e.currentTarget.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
      />
    </label>
  );
}

function formatBytes(n: number) {
  if (n < 1024) return String(n) + " B";
  if (n < 1048576) return (n / 1024).toFixed(0) + " KB";
  return (n / 1048576).toFixed(1) + " MB";
}

function pause(ms: number) {
  return new Promise<void>((resolve) => {
    window.setTimeout(() => resolve(), ms);
  });
}

async function copyText(text: string) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    return false;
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
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export default function ImageCropTool() {
  const [src, setSrc] = useState({ url: "", name: "", w: 0, h: 0, bytes: 0, type: "" });
  const [rot, setRot] = useState(0);
  const [flipX, setFlipX] = useState(false);
  const [flipY, setFlipY] = useState(false);
  const [crop, setCrop] = useState({ x: 0, y: 0, w: 0, h: 0 });
  const [undo, setUndo] = useState([] as CropRect[]);
  const [redo, setRedo] = useState([] as CropRect[]);
  const [aspectId, setAspectId] = useState("free");
  const [presetId, setPresetId] = useState("");
  const [customW, setCustomW] = useState("4");
  const [customH, setCustomH] = useState("3");
  const [shape, setShape] = useState("rect");
  const [fmt, setFmt] = useState("same");
  const [quality, setQuality] = useState(DEFAULT_QUALITY);
  const [bg, setBg] = useState("#ffffff");
  const [grid, setGrid] = useState(true);
  const [step, setStep] = useState(10);
  const [outWidthText, setOutWidthText] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [notice, setNotice] = useState({ text: "", bad: false });
  const [result, setResult] = useState({ url: "", name: "", bytes: 0, w: 0, h: 0, mime: "" });
  const [loaded, setLoaded] = useState(false);
  const [canPaste, setCanPaste] = useState(false);
  const [canShareFiles, setCanShareFiles] = useState(false);
  const [availW, setAvailW] = useState(320);
  const [viewH, setViewH] = useState(800);
  const [inputKey, setInputKey] = useState(0);

  const cropRef = useRef({ x: 0, y: 0, w: 0, h: 0 });
  const committedRef = useRef({ x: 0, y: 0, w: 0, h: 0 });
  const dragRef = useRef({ active: false, mode: "", sx: 0, sy: 0, id: 0, start: { x: 0, y: 0, w: 0, h: 0 } });
  const urlRef = useRef("");
  const resultUrlRef = useRef("");
  const resultBlobRef = useRef(new Blob([]));
  const timerRef = useRef(0);
  const wrapRef = useRef(null as unknown as HTMLDivElement);
  const editorRef = useRef(null as unknown as HTMLDivElement);
  const resultRef = useRef(null as unknown as HTMLDivElement);

  const hasImage = src.url !== "";
  const t = transformedSize(Math.max(1, src.w), Math.max(1, src.h), rot);

  function flash(text: string, bad?: boolean) {
    setNotice({ text: text, bad: bad === true });
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setNotice({ text: "", bad: false }), 4500);
  }

  function currentAspect(tw: number, th: number) {
    const p = PRESETS.find((x) => x.id === presetId);
    if (p) return p.w / p.h;
    return aspectValue(aspectId, parseNum(customW, 0), parseNum(customH, 0), tw, th);
  }

  function commit(next: CropRect) {
    const prev = committedRef.current;
    cropRef.current = next;
    setCrop(next);
    if (sameRect(prev, next)) return;
    setUndo((u) => [...u.slice(-(HISTORY_LIMIT - 1)), prev]);
    setRedo([] as CropRect[]);
    committedRef.current = next;
  }

  function resetHistory(next: CropRect) {
    committedRef.current = next;
    cropRef.current = next;
    setCrop(next);
    setUndo([] as CropRect[]);
    setRedo([] as CropRect[]);
  }

  function clearResult() {
    if (resultUrlRef.current !== "") URL.revokeObjectURL(resultUrlRef.current);
    resultUrlRef.current = "";
    resultBlobRef.current = new Blob([]);
    setResult({ url: "", name: "", bytes: 0, w: 0, h: 0, mime: "" });
  }

  function scrollTo(which: string) {
    window.setTimeout(() => {
      const el = which === "result" ? resultRef.current : editorRef.current;
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 120);
  }

  async function loadFile(file: File) {
    if (!isSupportedImage(file.type, file.name)) {
      flash("That file type is not supported. Use JPG, PNG, WebP, GIF, BMP or AVIF.", true);
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      flash("That photo is " + formatBytes(file.size) + ". The limit is 50 MB.", true);
      return;
    }
    setLoading(true);
    setLoadFailed(false);
    let blob = new Blob([]);
    try {
      const buf = await file.arrayBuffer();
      blob = new Blob([buf as BlobPart], { type: file.type });
    } catch {
      setLoading(false);
      setLoadFailed(true);
      flash("Your phone would not let the page read that file. Tap Refresh page, then pick the photo again.", true);
      return;
    }
    const url = URL.createObjectURL(blob);
    let w = 0;
    let h = 0;
    try {
      const img = await loadImage(url);
      w = img.naturalWidth;
      h = img.naturalHeight;
    } catch {
      w = 0;
    }
    setLoading(false);
    if (Math.min(w, h) < 1) {
      URL.revokeObjectURL(url);
      flash("This browser could not open that image. Try a JPG or PNG version.", true);
      return;
    }
    if (w * h > MAX_INPUT_PIXELS) {
      URL.revokeObjectURL(url);
      flash("That photo is over 100 megapixels, which is too large for a browser to crop safely.", true);
      return;
    }
    if (urlRef.current !== "") URL.revokeObjectURL(urlRef.current);
    urlRef.current = url;
    clearResult();
    setSrc({ url: url, name: file.name, w: w, h: h, bytes: file.size, type: file.type });
    setRot(0);
    setFlipX(false);
    setFlipY(false);
    resetHistory(rectForAspect(w, h, currentAspect(w, h)));
    flash("Photo loaded. Drag the box to choose the crop.");
    scrollTo("editor");
  }

  const loadRef = useRef(loadFile);
  loadRef.current = loadFile;

  async function pasteImage() {
    try {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const type = item.types.find((x) => x.startsWith("image/"));
        if (type) {
          const blob = await item.getType(type);
          const ext = type === "image/jpeg" ? "jpg" : type.slice(6);
          loadFile(new File([blob], "pasted-image." + ext, { type: type }));
          return;
        }
      }
      flash("No image found on the clipboard.", true);
    } catch {
      flash("Could not read the clipboard. Allow paste when asked, or use Add photo.", true);
    }
  }

  function clearPhoto() {
    if (urlRef.current !== "") URL.revokeObjectURL(urlRef.current);
    urlRef.current = "";
    clearResult();
    setSrc({ url: "", name: "", w: 0, h: 0, bytes: 0, type: "" });
    setRot(0);
    setFlipX(false);
    setFlipY(false);
    resetHistory({ x: 0, y: 0, w: 0, h: 0 });
    setLoadFailed(false);
    setInputKey((k) => k + 1);
  }

  function transform(kind: string) {
    let r = rot;
    let fx = flipX;
    let fy = flipY;
    if (kind === "left") r = (rot + 3) % 4;
    if (kind === "right") r = (rot + 1) % 4;
    if (kind === "flipH") {
      if (rot % 2 === 1) fy = !flipY;
      else fx = !flipX;
    }
    if (kind === "flipV") {
      if (rot % 2 === 1) fx = !flipX;
      else fy = !flipY;
    }
    setRot(r);
    setFlipX(fx);
    setFlipY(fy);
    const nt = transformedSize(src.w, src.h, r);
    resetHistory(rectForAspect(nt.w, nt.h, currentAspect(nt.w, nt.h)));
    clearResult();
  }

  function selectAspect(id: string) {
    if (presetId !== "") setOutWidthText("");
    setPresetId("");
    setAspectId(id);
    const asp = id === "original" ? 0 : aspectValue(id, parseNum(customW, 0), parseNum(customH, 0), t.w, t.h);
    commit(rectForAspect(t.w, t.h, asp));
  }

  function selectPreset(id: string) {
    const p = PRESETS.find((x) => x.id === id);
    if (!p) return;
    setPresetId(id);
    setOutWidthText("");
    commit(rectForAspect(t.w, t.h, p.w / p.h));
  }

  function applyCustom() {
    const a = parseNum(customW, 0);
    const b = parseNum(customH, 0);
    if (!(a > 0 && b > 0)) {
      flash("Enter both numbers, for example 4 and 3.", true);
      return;
    }
    setPresetId("");
    setAspectId("custom");
    commit(rectForAspect(t.w, t.h, a / b));
  }

  function swapRatio() {
    let aw = 0;
    let ah = 0;
    const p = PRESETS.find((x) => x.id === presetId);
    if (p) {
      aw = p.w;
      ah = p.h;
    } else if (aspectId === "original") {
      aw = t.w;
      ah = t.h;
    } else if (aspectId === "custom") {
      aw = parseNum(customW, 0);
      ah = parseNum(customH, 0);
    } else {
      const a = ASPECTS.find((x) => x.id === aspectId);
      if (a) {
        aw = a.w;
        ah = a.h;
      }
    }
    if (!(aw > 0 && ah > 0)) {
      flash("Pick a fixed ratio first, then flip it.", true);
      return;
    }
    setPresetId("");
    setOutWidthText("");
    setCustomW(String(ah));
    setCustomH(String(aw));
    setAspectId("custom");
    commit(rectForAspect(t.w, t.h, ah / aw));
  }

  function applyField(field: string, text: string) {
    const cur = cropRef.current;
    const asp = currentAspect(t.w, t.h);
    const fallback = field === "x" ? cur.x : field === "y" ? cur.y : field === "w" ? cur.w : cur.h;
    const v = Math.round(parseNum(text, fallback));
    const next = { x: cur.x, y: cur.y, w: cur.w, h: cur.h };
    if (field === "x") next.x = v;
    if (field === "y") next.y = v;
    if (field === "w") {
      next.w = Math.max(1, v);
      if (asp > 0) next.h = next.w / asp;
    }
    if (field === "h") {
      next.h = Math.max(1, v);
      if (asp > 0) next.w = next.h * asp;
    }
    commit(fitInside(next, asp, t.w, t.h));
  }

  function nudge(dx: number, dy: number) {
    commit(moveRect(cropRef.current, dx, dy, t.w, t.h));
  }

  function doUndo() {
    if (undo.length === 0) return;
    const prev = undo[undo.length - 1];
    if (!prev) return;
    setRedo((r) => [...r, committedRef.current]);
    setUndo((u) => u.slice(0, -1));
    committedRef.current = prev;
    cropRef.current = prev;
    setCrop(prev);
  }

  function doRedo() {
    if (redo.length === 0) return;
    const next = redo[redo.length - 1];
    if (!next) return;
    setUndo((u) => [...u, committedRef.current]);
    setRedo((r) => r.slice(0, -1));
    committedRef.current = next;
    cropRef.current = next;
    setCrop(next);
  }

  function resetOptions() {
    setFmt("same");
    setQuality(DEFAULT_QUALITY);
    setShape("rect");
    setBg("#ffffff");
    setGrid(true);
    setStep(10);
    setOutWidthText("");
    setPresetId("");
    setAspectId("free");
    if (hasImage) commit(rectForAspect(t.w, t.h, 0));
    flash("Options reset.");
  }

  function beginDrag(e: PtrEvent, mode: string) {
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      dragRef.current.active = false;
    }
    dragRef.current = {
      active: true,
      mode: mode,
      sx: e.clientX,
      sy: e.clientY,
      id: e.pointerId,
      start: cropRef.current,
    };
  }

  function moveDrag(e: PtrEvent, scaleNow: number) {
    const d = dragRef.current;
    if (!d.active) return;
    if (e.pointerId !== d.id) return;
    const dx = (e.clientX - d.sx) / scaleNow;
    const dy = (e.clientY - d.sy) / scaleNow;
    const asp = currentAspect(t.w, t.h);
    const next =
      d.mode === "move"
        ? moveRect(d.start, dx, dy, t.w, t.h)
        : resizeRect(d.start, d.mode, dx, dy, asp, t.w, t.h);
    cropRef.current = next;
    setCrop(next);
  }

  function endDrag(e: PtrEvent) {
    const d = dragRef.current;
    if (!d.active) return;
    if (e.pointerId !== d.id) return;
    d.active = false;
    commit(normalizeRect(cropRef.current, t.w, t.h));
  }

  function onBoxKey(e: { key: string; preventDefault: () => void }) {
    if (e.key === "ArrowLeft") nudge(-step, 0);
    else if (e.key === "ArrowRight") nudge(step, 0);
    else if (e.key === "ArrowUp") nudge(0, -step);
    else if (e.key === "ArrowDown") nudge(0, step);
    else return;
    e.preventDefault();
  }

  const preset = PRESETS.find((x) => x.id === presetId);
  const presetW = preset ? preset.w : 0;
  const presetH = preset ? preset.h : 0;
  const aspectVal = currentAspect(t.w, t.h);
  const outWidthNum = Math.max(0, Math.round(parseNum(outWidthText, 0)));
  const plan = planOutput(crop, outWidthNum, presetW, presetH);
  const problem = hasImage ? outputProblem(plan.w, plan.h) : "";
  const effFmt = resolveFormat(fmt, src.type);
  const enlarging = hasImage && plan.w > crop.w * 1.001;
  const coverage = hasImage ? Math.round(((crop.w * crop.h) / (t.w * t.h)) * 100) : 0;

  async function doCrop() {
    if (busy) return;
    if (!hasImage) return;
    if (problem !== "") return;
    setBusy(true);
    try {
      await pause(30);
      const img = await loadImage(src.url);
      const out = await renderCrop(img, {
        crop: cropRef.current,
        rot: rot,
        flipX: flipX,
        flipY: flipY,
        outW: plan.w,
        outH: plan.h,
        shape: shape,
        fmt: effFmt,
        quality: quality,
        bg: bg,
      });
      clearResult();
      const url = URL.createObjectURL(out.blob);
      resultUrlRef.current = url;
      resultBlobRef.current = out.blob;
      setResult({
        url: url,
        name: baseName(src.name) + "-cropped." + extFor(out.mime),
        bytes: out.blob.size,
        w: plan.w,
        h: plan.h,
        mime: out.mime,
      });
      if (out.fellBack) {
        flash("This browser cannot save WebP, so the photo was saved as " + (out.mime === "image/png" ? "PNG" : "JPG") + " instead.");
      } else {
        flash("Cropped. Your photo is ready below.");
      }
      scrollTo("result");
    } catch {
      flash("Could not crop this photo. Try a smaller output width, or refresh the page.", true);
    } finally {
      setBusy(false);
    }
  }

  function downloadResult() {
    if (result.url === "") return;
    saveBlob(result.name, resultBlobRef.current);
  }

  async function shareResult() {
    if (result.url === "") return;
    try {
      const file = new File([resultBlobRef.current], result.name, { type: result.mime });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: "Cropped photo" });
      } else {
        flash("Sharing this file is not supported here. Use Download.", true);
      }
    } catch {
      return;
    }
  }

  async function copySummary() {
    if (result.url === "") return;
    const text =
      result.name +
      ": " +
      String(result.w) +
      " x " +
      String(result.h) +
      " px, " +
      formatBytes(result.bytes) +
      ". Cropped from " +
      String(src.w) +
      " x " +
      String(src.h) +
      " px.";
    const ok = await copyText(text);
    flash(ok ? "Summary copied." : "Could not copy. Select the text and copy it.", !ok);
  }

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const s = JSON.parse(raw);
        if (typeof s.fmt === "string" && FORMAT_IDS.includes(s.fmt)) setFmt(s.fmt);
        if (typeof s.quality === "number") setQuality(Math.min(100, Math.max(40, Math.round(s.quality))));
        if (s.shape === "rect" || s.shape === "circle") setShape(s.shape);
        if (typeof s.bg === "string" && /^#[0-9a-fA-F]{6}$/.test(s.bg)) setBg(s.bg);
        if (typeof s.grid === "boolean") setGrid(s.grid);
        if (typeof s.step === "number" && STEPS.includes(s.step)) setStep(s.step);
      }
    } catch {
      setFmt("same");
    }
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    try {
      window.localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({ fmt: fmt, quality: quality, shape: shape, bg: bg, grid: grid, step: step })
      );
    } catch {
      return undefined;
    }
    return undefined;
  }, [loaded, fmt, quality, shape, bg, grid, step]);

  useEffect(() => {
    setCanPaste(
      typeof navigator !== "undefined" &&
        !!navigator.clipboard &&
        typeof navigator.clipboard.read === "function"
    );
    let files = false;
    try {
      if ("canShare" in navigator && "share" in navigator) {
        const probe = new File(["x"], "a.png", { type: "image/png" });
        files = navigator.canShare({ files: [probe] });
      }
    } catch {
      files = false;
    }
    setCanShareFiles(files);
    return undefined;
  }, []);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    function measure() {
      setAvailW(Math.max(120, el.clientWidth - 24));
      setViewH(window.innerHeight);
    }
    measure();
    window.addEventListener("resize", measure);
    const ro = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(measure);
    if (ro) ro.observe(el);
    return () => {
      window.removeEventListener("resize", measure);
      if (ro) ro.disconnect();
    };
  }, [hasImage]);

  useEffect(() => {
    function onPaste(e: ClipboardEvent) {
      const items = e.clipboardData ? e.clipboardData.items : undefined;
      if (!items) return;
      for (let i = 0; i < items.length; i += 1) {
        const item = items[i];
        if (item && item.kind === "file" && item.type.startsWith("image/")) {
          const f = item.getAsFile();
          if (f) {
            loadRef.current(f);
            e.preventDefault();
            return;
          }
        }
      }
    }
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);

  useEffect(() => {
    return () => {
      if (urlRef.current !== "") URL.revokeObjectURL(urlRef.current);
      if (resultUrlRef.current !== "") URL.revokeObjectURL(resultUrlRef.current);
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const scale = Math.min(availW / t.w, (viewH * 0.6) / t.h, 3);
  const dw = Math.max(1, Math.round(t.w * scale));
  const dh = Math.max(1, Math.round(t.h * scale));
  const imgW = src.w * scale;
  const imgH = src.h * scale;
  const boxL = crop.x * scale;
  const boxT = crop.y * scale;
  const boxW = crop.w * scale;
  const boxH = crop.h * scale;
  const round = shape === "circle";

  const dragProps = {
    onPointerMove: (e: PtrEvent) => moveDrag(e, scale),
    onPointerUp: (e: PtrEvent) => endDrag(e),
    onPointerCancel: (e: PtrEvent) => endDrag(e),
  };

  return (
    <div className="space-y-4">
      <div role="status" aria-live="polite" className="min-h-6 text-sm">
        {notice.text !== "" ? (
          <span className={notice.bad ? "text-red-600" : "text-green-600"}>{notice.text}</span>
        ) : null}
      </div>

      <div className="card space-y-3">
        <h2 className="text-lg font-semibold">1. Add your photo</h2>
        <div
          className="rounded-xl border-2 border-dashed p-4 text-center"
          style={dragOver ? activeStyle : borderStyle}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const f = e.dataTransfer.files.item(0);
            if (f) loadFile(f);
          }}
        >
          <p className="mb-3 text-sm opacity-80">
            {loading
              ? "Opening your photo..."
              : "Tap Add photo, take one with the camera, or drop an image here. Nothing is uploaded."}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <label className={primary + " cursor-pointer"}>
              <Svg d={ICON_UPLOAD} />
              Add photo
              <input
                key={"a" + String(inputKey)}
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  const f = e.currentTarget.files ? e.currentTarget.files.item(0) : undefined;
                  if (f) loadFile(f);
                  setInputKey((k) => k + 1);
                }}
              />
            </label>
            <label className={btn + " cursor-pointer"}>
              <Svg d={ICON_CAMERA} />
              Take photo
              <input
                key={"c" + String(inputKey)}
                type="file"
                accept="image/*"
                capture="environment"
                className="sr-only"
                onChange={(e) => {
                  const f = e.currentTarget.files ? e.currentTarget.files.item(0) : undefined;
                  if (f) loadFile(f);
                  setInputKey((k) => k + 1);
                }}
              />
            </label>
            {canPaste ? (
              <button type="button" className={btn} onClick={() => pasteImage()}>
                <Svg d={ICON_PASTE} />
                Paste image
              </button>
            ) : null}
            {hasImage ? (
              <button type="button" className={btn} onClick={() => clearPhoto()}>
                <Svg d={ICON_TRASH} />
                Remove photo
              </button>
            ) : null}
            {loadFailed ? (
              <button type="button" className={btn} onClick={() => window.location.reload()}>
                <Svg d={ICON_RESET} />
                Refresh page
              </button>
            ) : null}
          </div>
        </div>
        {hasImage ? (
          <div className="grid grid-cols-3 gap-2">
            <Stat label="Photo" value={String(src.w) + " x " + String(src.h)} />
            <Stat label="File size" value={formatBytes(src.bytes)} />
            <Stat label="Name" value={src.name} />
          </div>
        ) : null}
      </div>

      {hasImage ? (
        <div ref={editorRef} className="space-y-4">
          <div className="card space-y-3">
            <h2 className="text-lg font-semibold">2. Choose a shape or preset</h2>
            <div>
              <p className="mb-2 text-sm font-medium">Ratio</p>
              <div className="flex flex-wrap gap-2">
                {ASPECTS.filter((a) => a.id !== "custom").map((a) => (
                  <Chip
                    key={a.id}
                    label={a.label}
                    on={presetId === "" && aspectId === a.id}
                    onClick={() => selectAspect(a.id)}
                  />
                ))}
                <Chip
                  label="Custom"
                  on={presetId === "" && aspectId === "custom"}
                  onClick={() => selectAspect("custom")}
                />
              </div>
            </div>
            {aspectId === "custom" && presetId === "" ? (
              <div className="flex flex-wrap items-end gap-2">
                <label className="block text-sm">
                  <span className="mb-1 block text-xs opacity-70">Width part</span>
                  <input
                    className="input min-h-11 w-24"
                    type="number"
                    inputMode="decimal"
                    value={customW}
                    onChange={(e) => setCustomW(e.currentTarget.value)}
                  />
                </label>
                <label className="block text-sm">
                  <span className="mb-1 block text-xs opacity-70">Height part</span>
                  <input
                    className="input min-h-11 w-24"
                    type="number"
                    inputMode="decimal"
                    value={customH}
                    onChange={(e) => setCustomH(e.currentTarget.value)}
                  />
                </label>
                <button type="button" className={btn} onClick={() => applyCustom()}>
                  Apply ratio
                </button>
              </div>
            ) : null}
            {["Social media", "Web and video"].map((group) => (
              <div key={group}>
                <p className="mb-2 text-sm font-medium">{group} presets (exact pixel size)</p>
                <div className="flex flex-wrap gap-2">
                  {PRESETS.filter((p) => p.group === group).map((p) => (
                    <Chip key={p.id} label={p.label} on={presetId === p.id} onClick={() => selectPreset(p.id)} />
                  ))}
                </div>
              </div>
            ))}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium">Shape</span>
              <Chip label="Rectangle" on={shape === "rect"} onClick={() => setShape("rect")} />
              <Chip label="Circle" on={shape === "circle"} onClick={() => setShape("circle")} />
              <Chip label={grid ? "Grid on" : "Grid off"} on={grid} onClick={() => setGrid(!grid)} />
              <button type="button" className={btn} onClick={() => swapRatio()}>
                <Svg d={ICON_SWAP} />
                Flip ratio
              </button>
            </div>
          </div>

          <div className="card space-y-3">
            <h2 className="text-lg font-semibold">3. Adjust the crop</h2>
            <p className="text-sm opacity-80">
              Drag the box to move it. Drag a corner or edge to resize. Swipe on the dark area to scroll the page.
            </p>
            <div ref={wrapRef} style={{ width: "100%" }}>
              <div style={{ padding: 12 }}>
                <div style={{ position: "relative", width: dw, height: dh, margin: "0 auto" }}>
                  <div
                    style={{
                      position: "absolute",
                      left: 0,
                      top: 0,
                      right: 0,
                      bottom: 0,
                      overflow: "hidden",
                      background: "rgba(128,128,128,0.15)",
                    }}
                  >
                    <img
                      src={src.url}
                      alt="Photo being cropped"
                      draggable={false}
                      style={{
                        position: "absolute",
                        left: (dw - imgW) / 2,
                        top: (dh - imgH) / 2,
                        width: imgW,
                        height: imgH,
                        maxWidth: "none",
                        userSelect: "none",
                        transform:
                          "rotate(" +
                          String(rot * 90) +
                          "deg) scale(" +
                          String(flipX ? -1 : 1) +
                          ", " +
                          String(flipY ? -1 : 1) +
                          ")",
                      }}
                    />
                    <div
                      style={{
                        position: "absolute",
                        left: boxL,
                        top: boxT,
                        width: boxW,
                        height: boxH,
                        boxShadow: "0 0 0 9999px rgba(0,0,0,0.55)",
                        borderRadius: round ? "50%" : 0,
                        pointerEvents: "none",
                      }}
                    />
                  </div>
                  <div
                    tabIndex={0}
                    aria-label="Crop area. Use arrow keys to move."
                    onPointerDown={(e) => beginDrag(e, "move")}
                    {...dragProps}
                    onKeyDown={(e) => onBoxKey(e)}
                    style={{
                      position: "absolute",
                      left: boxL,
                      top: boxT,
                      width: boxW,
                      height: boxH,
                      border: "2px solid #ffffff",
                      outline: "1px solid rgba(0,0,0,0.5)",
                      touchAction: "none",
                      cursor: "move",
                      borderRadius: round ? "50%" : 0,
                    }}
                  >
                    {grid ? (
                      <div style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, pointerEvents: "none" }}>
                        <div style={{ position: "absolute", left: "33.33%", top: 0, bottom: 0, width: 1, background: "rgba(255,255,255,0.5)" }} />
                        <div style={{ position: "absolute", left: "66.66%", top: 0, bottom: 0, width: 1, background: "rgba(255,255,255,0.5)" }} />
                        <div style={{ position: "absolute", top: "33.33%", left: 0, right: 0, height: 1, background: "rgba(255,255,255,0.5)" }} />
                        <div style={{ position: "absolute", top: "66.66%", left: 0, right: 0, height: 1, background: "rgba(255,255,255,0.5)" }} />
                      </div>
                    ) : null}
                    {HANDLES.map((hd) => {
                      if ((hd.id === "n" || hd.id === "s") && boxW < 150) return null;
                      if ((hd.id === "e" || hd.id === "w") && boxH < 150) return null;
                      return (
                        <div
                          key={hd.id}
                          onPointerDown={(e) => beginDrag(e, hd.id)}
                          {...dragProps}
                          style={{
                            position: "absolute",
                            left: String(hd.fx * 100) + "%",
                            top: String(hd.fy * 100) + "%",
                            width: 44,
                            height: 44,
                            marginLeft: -22,
                            marginTop: -22,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            touchAction: "none",
                            cursor: hd.cursor,
                          }}
                        >
                          <span
                            style={{
                              display: "block",
                              width: 16,
                              height: 16,
                              borderRadius: 4,
                              background: "#ffffff",
                              border: "2px solid #16a34a",
                            }}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button type="button" className={btn} disabled={undo.length === 0} onClick={() => doUndo()}>
                <Svg d={ICON_UNDO} />
                Undo
              </button>
              <button type="button" className={btn} disabled={redo.length === 0} onClick={() => doRedo()}>
                <Svg d={ICON_REDO} />
                Redo
              </button>
              <button type="button" className={btn} onClick={() => commit(scaleRect(cropRef.current, 0.9, aspectVal, t.w, t.h))}>
                <Svg d={ICON_MINUS} />
                Smaller
              </button>
              <button type="button" className={btn} onClick={() => commit(scaleRect(cropRef.current, 1.1, aspectVal, t.w, t.h))}>
                <Svg d={ICON_PLUS} />
                Bigger
              </button>
              <button type="button" className={btn} onClick={() => commit(rectForAspect(t.w, t.h, aspectVal))}>
                <Svg d={ICON_RESET} />
                Reset crop
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={btn} onClick={() => transform("left")}>
                <Svg d={ICON_ROTATE_L} />
                Rotate left
              </button>
              <button type="button" className={btn} onClick={() => transform("right")}>
                <Svg d={ICON_ROTATE_R} />
                Rotate right
              </button>
              <button type="button" className={btn} onClick={() => transform("flipH")}>
                <Svg d={ICON_FLIP_H} />
                Flip horizontal
              </button>
              <button type="button" className={btn} onClick={() => transform("flipV")}>
                <Svg d={ICON_FLIP_V} />
                Flip vertical
              </button>
            </div>
            <p className="text-xs opacity-70">Rotating or flipping puts the crop box back to the largest area.</p>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <NumField label="Left (x)" value={crop.x} onApply={(v) => applyField("x", v)} />
              <NumField label="Top (y)" value={crop.y} onApply={(v) => applyField("y", v)} />
              <NumField label="Width" value={crop.w} onApply={(v) => applyField("w", v)} />
              <NumField label="Height" value={crop.h} onApply={(v) => applyField("h", v)} />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium">Move by</span>
              {STEPS.map((s) => (
                <Chip key={s} label={String(s) + " px"} on={step === s} onClick={() => setStep(s)} />
              ))}
              <button type="button" className={btn} aria-label="Move left" onClick={() => nudge(-step, 0)}>
                <Svg d={ICON_LEFT} />
              </button>
              <button type="button" className={btn} aria-label="Move up" onClick={() => nudge(0, -step)}>
                <Svg d={ICON_UP} />
              </button>
              <button type="button" className={btn} aria-label="Move down" onClick={() => nudge(0, step)}>
                <Svg d={ICON_DOWN} />
              </button>
              <button type="button" className={btn} aria-label="Move right" onClick={() => nudge(step, 0)}>
                <Svg d={ICON_RIGHT} />
              </button>
            </div>
          </div>

          <div className="card space-y-3">
            <h2 className="text-lg font-semibold">4. Output</h2>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium">Format</span>
              {FORMAT_CHOICES.map((f) => (
                <Chip key={f.id} label={f.label} on={fmt === f.id} onClick={() => setFmt(f.id)} />
              ))}
            </div>
            {effFmt !== "png" ? (
              <label className="block text-sm">
                <span className="mb-1 block font-medium">Quality: {quality}%</span>
                <input
                  type="range"
                  min={40}
                  max={100}
                  value={quality}
                  className="w-full"
                  onChange={(e) => setQuality(parseInt(e.currentTarget.value, 10))}
                />
              </label>
            ) : null}
            {effFmt === "jpeg" ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium">Background (JPG has no transparency)</span>
                <Chip label="White" on={bg === "#ffffff"} onClick={() => setBg("#ffffff")} />
                <Chip label="Black" on={bg === "#000000"} onClick={() => setBg("#000000")} />
                <input
                  type="color"
                  aria-label="Pick a background colour"
                  className="h-11 w-14"
                  value={bg}
                  onChange={(e) => setBg(e.currentTarget.value)}
                />
              </div>
            ) : null}
            <div className="flex flex-wrap items-end gap-2">
              <label className="block text-sm">
                <span className="mb-1 block font-medium">Output width in px (optional)</span>
                <input
                  className="input min-h-11 w-40"
                  type="number"
                  inputMode="numeric"
                  placeholder="Original size"
                  value={outWidthText}
                  disabled={preset !== undefined}
                  onChange={(e) => setOutWidthText(e.currentTarget.value)}
                />
              </label>
              {WIDTH_CHIPS.map((w) => (
                <Chip
                  key={w}
                  label={String(w)}
                  on={preset === undefined && outWidthNum === w}
                  onClick={() => {
                    if (preset === undefined) setOutWidthText(String(w));
                  }}
                />
              ))}
              <Chip
                label="Original"
                on={preset === undefined && outWidthNum === 0}
                onClick={() => {
                  if (preset === undefined) setOutWidthText("");
                }}
              />
            </div>
            {preset !== undefined ? (
              <p className="text-xs opacity-70">The preset sets the exact size. Pick another ratio to choose your own width.</p>
            ) : null}
            <div className="space-y-1 rounded-lg border p-3 text-sm" style={borderStyle}>
              <p>
                <strong>Selection:</strong> {crop.w} x {crop.h} px at ({crop.x}, {crop.y}), about {coverage}% of the photo.
              </p>
              <p>
                <strong>Output:</strong> {plan.w} x {plan.h} px, {fmtLabel(effFmt)}
                {round ? ", round" : ""}.
              </p>
              {enlarging ? (
                <p className="text-amber-600">This enlarges the crop, so it may look a little soft.</p>
              ) : null}
              {round && effFmt === "jpeg" ? (
                <p className="text-amber-600">JPG cannot be see-through, so the corners get your background colour. Choose PNG or WebP for transparent corners.</p>
              ) : null}
              {problem !== "" ? <p className="text-red-600">{problem}</p> : null}
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={btn} onClick={() => resetOptions()}>
                <Svg d={ICON_RESET} />
                Reset options
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {hasImage ? (
        <div
          className="sticky bottom-0 z-10 rounded-xl border p-2"
          style={{ background: "rgba(128,128,128,0.2)", backdropFilter: "blur(10px)", borderColor: "rgba(128,128,128,0.35)" }}
        >
          <div className="flex flex-wrap gap-2">
            <button type="button" className={primary + " flex-1"} disabled={busy || problem !== ""} onClick={() => doCrop()}>
              <Svg d={ICON_CROP} />
              {busy ? "Cropping..." : "Crop image"}
            </button>
            {result.url !== "" ? (
              <button type="button" className={btn + " flex-1"} onClick={() => downloadResult()}>
                <Svg d={ICON_DOWNLOAD} />
                Download
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {result.url !== "" ? (
        <div ref={resultRef} className="card space-y-3">
          <h2 className="text-lg font-semibold">Your cropped photo</h2>
          <div className="flex justify-center rounded-lg p-2" style={{ background: "rgba(128,128,128,0.2)" }}>
            <img
              src={result.url}
              alt="Cropped result"
              style={{ maxWidth: "100%", maxHeight: "60vh", height: "auto" }}
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Stat label="Size" value={String(result.w) + " x " + String(result.h)} />
            <Stat label="File" value={formatBytes(result.bytes)} />
            <Stat label="Type" value={extFor(result.mime).toUpperCase()} />
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={primary} onClick={() => downloadResult()}>
              <Svg d={ICON_DOWNLOAD} />
              Download
            </button>
            {canShareFiles ? (
              <button type="button" className={btn} onClick={() => shareResult()}>
                <Svg d={ICON_SHARE} />
                Share
              </button>
            ) : null}
            <button type="button" className={btn} onClick={() => copySummary()}>
              <Svg d={ICON_COPY} />
              Copy summary
            </button>
            <button type="button" className={btn} onClick={() => scrollTo("editor")}>
              <Svg d={ICON_CROP} />
              Crop again
            </button>
          </div>
        </div>
      ) : null}

      <div className="card space-y-2 text-sm">
        <h2 className="text-lg font-semibold">What this tool can do, and its limits</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>One photo at a time, up to 50 MB and 100 megapixels. Big photos need free phone memory; if one will not open, try a smaller copy.</li>
          <li>Opens JPG, PNG, WebP, GIF (first frame only), BMP and AVIF. HEIC opens only if your browser supports it. SVG is not supported.</li>
          <li>Output can be up to 8192 px on a side and 50 megapixels.</li>
          <li>The crop box snaps to whole pixels, so a ratio can be off by one pixel. Presets save at the exact preset size.</li>
          <li>Circle crops keep see-through corners in PNG and WebP. JPG fills the corners with your background colour.</li>
          <li>Details such as GPS location are not copied into the cropped file.</li>
          <li>Your photo is processed on your device and never uploaded. Only your options are remembered, not the photo.</li>
        </ul>
      </div>
    </div>
  );
}
