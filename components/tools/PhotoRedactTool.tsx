"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, DragEvent, PointerEvent as ReactPointerEvent, ReactNode } from "react";
import {
  MAX_REGIONS,
  autoFormat,
  baseName,
  checkFile,
  clamp,
  defaultDefaults,
  detectFaces,
  drawOverlay,
  drawRegions,
  errorCode,
  extForType,
  faceDetectorSupported,
  formatBytes,
  hitHandle,
  hitRegion,
  loadImageFile,
  makePreviewSource,
  makeRegion,
  makeSample,
  moveRegion,
  pause,
  renderOutput,
  resizeRegion,
  supportsBlurFilter,
} from "../../lib/photo-redact-engine";
import type { Region } from "../../lib/photo-redact-engine";

const SETTINGS_KEY = "tgp-photo-redact-settings";

const KINDS = [
  { value: "blur", label: "Blur" },
  { value: "pixelate", label: "Pixelate" },
  { value: "fill", label: "Solid colour" },
] as const;

const SHAPES = [
  { value: "rect", label: "Box" },
  { value: "oval", label: "Oval" },
] as const;

const COLORS = [
  { value: "#000000", label: "Black" },
  { value: "#ffffff", label: "White" },
  { value: "#6b7280", label: "Grey" },
  { value: "#ef4444", label: "Red" },
  { value: "#facc15", label: "Yellow" },
] as const;

const FORMATS = [
  { value: "auto", label: "Same as photo" },
  { value: "jpeg", label: "JPG" },
  { value: "png", label: "PNG" },
  { value: "webp", label: "WebP" },
] as const;

const VIEWS = [
  { value: "edit", label: "Edit" },
  { value: "final", label: "Final look" },
  { value: "original", label: "Original" },
] as const;

const ICON_UPLOAD = "M12 16V4m0 0l-4 4m4-4l4 4M4 20h16";
const ICON_CAMERA = "M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 100-8 4 4 0 000 8z";
const ICON_PASTE = "M9 4h6v3H9zM7 6H5v14h14V6h-2";
const ICON_SPARK = "M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z";
const ICON_DOWNLOAD = "M12 4v12m0 0l-4-4m4 4l4-4M4 20h16";
const ICON_COPY = "M9 9h10v11H9zM5 15V4h10";
const ICON_UNDO = "M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3";
const ICON_REDO = "M15 14l5-5-5-5M20 9H10a6 6 0 000 12h3";
const ICON_TRASH = "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13";
const ICON_SHARE = "M12 3v12M8 7l4-4 4 4M5 13v7h14v-7";
const ICON_PLUS = "M12 5v14M5 12h14";

const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const amberStyle = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const redStyle = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };

const btn =
  "btn-secondary inline-flex min-h-11 items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
const primary =
  "btn-primary inline-flex min-h-11 items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";

const emptyInfo = {
  name: "",
  width: 0,
  height: 0,
  origWidth: 0,
  origHeight: 0,
  scaled: false,
  type: "",
  size: 0,
};

const noProblem = { text: "", level: "" };

const blankRegion: Region = {
  id: 0,
  shape: "rect",
  kind: "blur",
  x: 0,
  y: 0,
  w: 0,
  h: 0,
  strength: 60,
  color: "#000000",
};

const emptyDrag = {
  mode: "",
  id: 0,
  handle: "",
  sx: 0,
  sy: 0,
  moved: false,
  before: [] as Region[],
  start: blankRegion,
};

function Svg(props: { d: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={props.d} />
    </svg>
  );
}

function Chip(props: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      className="chip min-h-11"
      aria-pressed={props.active}
      onClick={props.onClick}
      style={props.active ? activeStyle : borderStyle}
    >
      {props.children}
    </button>
  );
}

function Stat(props: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-3" style={borderStyle}>
      <div className="text-xs opacity-70">{props.label}</div>
      <div className="text-sm font-semibold">{props.value}</div>
    </div>
  );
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

function kindLabel(kind: string): string {
  const found = KINDS.find((k) => k.value === kind);
  return found ? found.label : kind;
}

function problemFor(code: string, file: File) {
  if (code === "heic") {
    return {
      text: "HEIC photos cannot be opened in the browser. Save or export the photo as JPG or PNG first, then add it again.",
      level: "amber",
    };
  }
  if (code === "svg") {
    return { text: "SVG files are not supported here. Please use a JPG, PNG or WebP photo.", level: "amber" };
  }
  if (code === "pdf") {
    return {
      text: "This tool edits photos, not PDF files. Take a screenshot of the page or export it as an image, then add that.",
      level: "amber",
    };
  }
  if (code === "notimage") {
    return { text: "This does not look like a photo. Please choose a JPG, PNG or WebP image.", level: "amber" };
  }
  if (code === "toobig") {
    return {
      text:
        "This photo is " +
        formatBytes(file.size) +
        ". The limit is 50 MB per photo. Export a smaller copy and add it again.",
      level: "amber",
    };
  }
  if (code === "toolarge") {
    return {
      text: "This photo has more than 100 megapixels, which is too much for a browser to open. Export a smaller copy and add it again.",
      level: "amber",
    };
  }
  if (code === "decode") {
    return {
      text: "We could not open this image. It may be damaged, or in a format your browser cannot show. Try saving it as JPG or PNG.",
      level: "amber",
    };
  }
  if (code === "memory") {
    return {
      text: "Your device ran out of memory while opening this photo. Close other tabs or try a smaller photo.",
      level: "amber",
    };
  }
  if (code === "read") {
    return {
      text: "Your browser could not read this file. On Android this can happen with photos picked from some apps. Tap Refresh page, then pick the photo again, or save it to your Downloads folder first.",
      level: "red",
    };
  }
  return { text: "Something went wrong while opening the photo. Tap Refresh page and try again.", level: "red" };
}

function errorText(code: string): string {
  if (code === "memory") return "Not enough memory to save this photo. Try a smaller photo or close other tabs.";
  if (code === "encode") return "Your browser could not save the image in this format. Try PNG or JPG.";
  return "Something went wrong while saving. Please try again.";
}

export default function PhotoRedactTool() {
  const [info, setInfo] = useState(emptyInfo);
  const [photoId, setPhotoId] = useState(0);
  const [regions, setRegions] = useState([] as Region[]);
  const [selectedId, setSelectedId] = useState(0);
  const [defaults, setDefaults] = useState(defaultDefaults);
  const [format, setFormat] = useState("auto");
  const [quality, setQuality] = useState(92);
  const [view, setView] = useState("edit");
  const [busy, setBusy] = useState("");
  const [problem, setProblem] = useState(noProblem);
  const [notice, setNotice] = useState({ text: "", bad: false });
  const [fileKey, setFileKey] = useState(0);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [faceOk, setFaceOk] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [tick, setTick] = useState(0);
  const [lastSize, setLastSize] = useState(0);

  const baseRef = useRef(null as unknown as HTMLCanvasElement);
  const previewRef = useRef(null as unknown as HTMLCanvasElement);
  const canvasRef = useRef(null as unknown as HTMLCanvasElement);
  const editorRef = useRef(null as unknown as HTMLDivElement);
  const fileInputRef = useRef(null as unknown as HTMLInputElement);
  const cameraInputRef = useRef(null as unknown as HTMLInputElement);
  const regionsRef = useRef([] as Region[]);
  const selectedRef = useRef(0);
  const undoRef = useRef([] as Region[][]);
  const redoRef = useRef([] as Region[][]);
  const idRef = useRef(1);
  const genRef = useRef(0);
  const filterRef = useRef(false);
  const tweakRef = useRef(0);
  const noticeTimer = useRef(0);
  const cacheRef = useRef({ key: "", blob: new Blob([]) });
  const dragRef = useRef(emptyDrag);
  const actionsRef = useRef({
    undo: () => {},
    redo: () => {},
    remove: () => {},
    load: (f: File) => {
      void f;
    },
  });

  const hasPhoto = info.width > 0;
  const outFmt = format === "auto" ? autoFormat(info.type) : format;
  const outLabel = outFmt === "jpeg" ? "JPG" : outFmt.toUpperCase();

  function flash(text: string, bad?: boolean) {
    setNotice({ text, bad: bad === true });
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice({ text: "", bad: false }), 4200);
  }

  function newId() {
    const v = idRef.current;
    idRef.current = v + 1;
    return v;
  }

  function selectRegion(id: number) {
    selectedRef.current = id;
    setSelectedId(id);
  }

  function setRegionsBoth(next: Region[]) {
    regionsRef.current = next;
    setRegions(next);
  }

  function pushUndo(before: Region[]) {
    undoRef.current.push(before);
    if (undoRef.current.length > 60) undoRef.current.shift();
    redoRef.current = [];
    setCanUndo(true);
    setCanRedo(false);
  }

  function commit(next: Region[]) {
    pushUndo(regionsRef.current);
    setRegionsBoth(next);
  }

  function undo() {
    const prev = undoRef.current.pop();
    if (!prev) return;
    redoRef.current.push(regionsRef.current);
    setRegionsBoth(prev);
    if (!prev.some((r) => r.id === selectedRef.current)) selectRegion(0);
    setCanUndo(undoRef.current.length > 0);
    setCanRedo(true);
  }

  function redo() {
    const nxt = redoRef.current.pop();
    if (!nxt) return;
    undoRef.current.push(regionsRef.current);
    setRegionsBoth(nxt);
    if (!nxt.some((r) => r.id === selectedRef.current)) selectRegion(0);
    setCanUndo(true);
    setCanRedo(redoRef.current.length > 0);
  }

  function removeSelected() {
    const id = selectedRef.current;
    if (id === 0) return;
    commit(regionsRef.current.filter((r) => r.id !== id));
    selectRegion(0);
  }

  actionsRef.current = { undo, redo, remove: removeSelected, load: loadFile };

  function patchSelected(patch: { kind?: string; shape?: string; strength?: number; color?: string }, grouped: boolean) {
    const id = selectedRef.current;
    if (id === 0) return;
    const before = regionsRef.current;
    const next = before.map((r) =>
      r.id === id
        ? {
            ...r,
            kind: patch.kind ?? r.kind,
            shape: patch.shape ?? r.shape,
            strength: patch.strength ?? r.strength,
            color: patch.color ?? r.color,
          }
        : r,
    );
    if (grouped) {
      const now = Date.now();
      if (now - tweakRef.current > 800) pushUndo(before);
      tweakRef.current = now;
    } else {
      pushUndo(before);
    }
    setRegionsBoth(next);
  }

  function chooseKind(k: string) {
    setDefaults({ ...defaults, kind: k });
    patchSelected({ kind: k }, false);
  }

  function chooseShape(s: string) {
    setDefaults({ ...defaults, shape: s });
    patchSelected({ shape: s }, false);
  }

  function changeStrength(v: number) {
    setDefaults({ ...defaults, strength: v });
    patchSelected({ strength: v }, true);
  }

  function changeColor(c: string) {
    setDefaults({ ...defaults, color: c });
    patchSelected({ color: c }, false);
  }

  function releaseCanvases() {
    const b = baseRef.current;
    const p = previewRef.current;
    if (b) {
      b.width = 1;
      b.height = 1;
    }
    if (p) {
      p.width = 1;
      p.height = 1;
    }
  }

  function installImage(
    canvas: HTMLCanvasElement,
    meta: { name: string; type: string; size: number; origWidth: number; origHeight: number; scaled: boolean },
    start: Region[],
  ) {
    releaseCanvases();
    baseRef.current = canvas;
    previewRef.current = makePreviewSource(canvas);
    undoRef.current = [];
    redoRef.current = [];
    setCanUndo(false);
    setCanRedo(false);
    regionsRef.current = start;
    setRegions(start);
    selectRegion(0);
    setView("edit");
    cacheRef.current = { key: "", blob: new Blob([]) };
    setLastSize(0);
    setInfo({
      name: meta.name,
      width: canvas.width,
      height: canvas.height,
      origWidth: meta.origWidth,
      origHeight: meta.origHeight,
      scaled: meta.scaled,
      type: meta.type,
      size: meta.size,
    });
    setPhotoId((n) => n + 1);
  }

  async function loadFile(file: File) {
    const gen = genRef.current + 1;
    genRef.current = gen;
    setProblem(noProblem);
    const code = checkFile(file);
    if (code !== "") {
      setProblem(problemFor(code, file));
      return;
    }
    setBusy("Opening your photo...");
    try {
      const img = await loadImageFile(file);
      if (genRef.current !== gen) return;
      installImage(
        img.canvas,
        {
          name: file.name,
          type: file.type,
          size: file.size,
          origWidth: img.origWidth,
          origHeight: img.origHeight,
          scaled: img.scaled,
        },
        [],
      );
      flash("Photo ready. Drag on it to cover what you want to hide.");
    } catch (e) {
      if (genRef.current !== gen) return;
      setProblem(problemFor(errorCode(e), file));
    } finally {
      if (genRef.current === gen) setBusy("");
    }
  }

  function loadExample() {
    genRef.current += 1;
    setProblem(noProblem);
    const s = makeSample();
    const list = s.regions.map((r) => ({ ...r, id: newId() }));
    installImage(
      s.canvas,
      {
        name: "sample-id-card.png",
        type: "image/png",
        size: 0,
        origWidth: s.canvas.width,
        origHeight: s.canvas.height,
        scaled: false,
      },
      list,
    );
    flash("Example loaded. Tap a box to edit it, or draw your own.");
  }

  function clearAll() {
    genRef.current += 1;
    releaseCanvases();
    undoRef.current = [];
    redoRef.current = [];
    setCanUndo(false);
    setCanRedo(false);
    regionsRef.current = [];
    setRegions([]);
    selectRegion(0);
    setInfo(emptyInfo);
    setProblem(noProblem);
    setLastSize(0);
    setBusy("");
  }

  function resetOptions() {
    setDefaults(defaultDefaults());
    setFormat("auto");
    setQuality(92);
    flash("Options reset.");
  }

  function onPick(e: ChangeEvent<HTMLInputElement>) {
    const list = e.target.files;
    const f = list ? list.item(0) : null;
    if (f) void loadFile(f);
    setFileKey((k) => k + 1);
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files.item(0);
    if (f) void loadFile(f);
  }

  async function pasteImage() {
    try {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const t = item.types.find((x) => x.startsWith("image/"));
        if (t) {
          const blob = await item.getType(t);
          const file = new File([blob], "pasted-image." + (t === "image/png" ? "png" : "jpg"), { type: t });
          await loadFile(file);
          return;
        }
      }
      flash("No picture found on the clipboard. Copy a picture first.", true);
    } catch {
      flash("Your browser did not allow pasting. Use Choose photo instead.", true);
    }
  }

  function addBox() {
    if (regionsRef.current.length >= MAX_REGIONS) {
      flash("That is the maximum of " + MAX_REGIONS + " boxes. Delete one first.", true);
      return;
    }
    const wide = defaults.shape === "oval" ? 0.25 : 0.3;
    const tall = defaults.shape === "oval" ? 0.35 : 0.2;
    const id = newId();
    const r = makeRegion(id, defaults, 0.5 - wide / 2, 0.5 - tall / 2, 0.5 + wide / 2, 0.5 + tall / 2);
    commit(regionsRef.current.concat([r]));
    selectRegion(id);
  }

  function addWhole() {
    if (regionsRef.current.length >= MAX_REGIONS) {
      flash("That is the maximum of " + MAX_REGIONS + " boxes. Delete one first.", true);
      return;
    }
    const id = newId();
    const r = makeRegion(id, { ...defaults, shape: "rect" }, 0, 0, 1, 1);
    commit(regionsRef.current.concat([r]));
    selectRegion(id);
  }

  function applyToAll() {
    if (regionsRef.current.length === 0) {
      flash("Draw at least one box first.", true);
      return;
    }
    commit(
      regionsRef.current.map((r) => ({
        ...r,
        kind: defaults.kind,
        shape: defaults.shape,
        strength: defaults.strength,
        color: defaults.color,
      })),
    );
    flash("Applied to all boxes.");
  }

  function clearBoxes() {
    if (regionsRef.current.length === 0) return;
    commit([]);
    selectRegion(0);
    flash("All boxes removed. Undo brings them back.");
  }

  async function findFaces() {
    setBusy("Looking for faces...");
    try {
      const rects = await detectFaces(previewRef.current);
      if (rects.length === 0) {
        flash("No faces found. You can still draw boxes by hand.");
        return;
      }
      const room = Math.max(0, MAX_REGIONS - regionsRef.current.length);
      const added = rects.slice(0, room).map((r) => ({
        id: newId(),
        shape: "oval",
        kind: defaults.kind,
        x: r.x,
        y: r.y,
        w: r.w,
        h: r.h,
        strength: defaults.strength,
        color: defaults.color,
      }));
      commit(regionsRef.current.concat(added));
      flash("Added " + added.length + (added.length === 1 ? " oval. " : " ovals. ") + "Check each one before saving.");
    } catch {
      flash("Face finding is not available in this browser. Draw boxes by hand instead.", true);
    } finally {
      setBusy("");
    }
  }

  async function getOutput(): Promise<Blob> {
    const key = JSON.stringify([photoId, outFmt, quality, regionsRef.current]);
    if (cacheRef.current.key === key && cacheRef.current.blob.size > 0) return cacheRef.current.blob;
    const blob = await renderOutput(baseRef.current, regionsRef.current, outFmt, quality, filterRef.current);
    cacheRef.current = { key, blob };
    return blob;
  }

  async function onDownload() {
    if (!hasPhoto) return;
    if (busy !== "") return;
    setBusy("Saving your photo...");
    try {
      await pause(30);
      const blob = await getOutput();
      saveBlob(baseName(info.name) + "-redacted." + extForType(blob.type), blob);
      setLastSize(blob.size);
      flash(
        regionsRef.current.length === 0
          ? "Saved a plain copy (" + formatBytes(blob.size) + "). You have not marked anything yet."
          : "Saved " + formatBytes(blob.size) + ". Check the file in your Downloads.",
      );
    } catch (e) {
      flash(errorText(errorCode(e)), true);
    } finally {
      setBusy("");
    }
  }

  async function onCopyImage() {
    if (!hasPhoto) return;
    if (busy !== "") return;
    try {
      if (typeof ClipboardItem === "undefined") {
        flash("Copying images is not supported here. Use Download instead.", true);
        return;
      }
      const pending = renderOutput(baseRef.current, regionsRef.current, "png", 100, filterRef.current);
      await navigator.clipboard.write([new ClipboardItem({ "image/png": pending })]);
      flash("Image copied. Paste it into a chat or note.");
    } catch {
      flash("Could not copy the image. Use Download instead.", true);
    }
  }

  async function onShare() {
    if (!hasPhoto) return;
    if (busy !== "") return;
    setBusy("Preparing to share...");
    try {
      const blob = await getOutput();
      const file = new File([blob], baseName(info.name) + "-redacted." + extForType(blob.type), { type: blob.type });
      if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file] });
      } else {
        flash("Sharing files is not supported here. Use Download instead.", true);
      }
    } catch (e) {
      const aborted = e instanceof Error && e.name === "AbortError";
      if (!aborted) flash("Could not share. Use Download instead.", true);
    } finally {
      setBusy("");
    }
  }

  function localPoint(e: ReactPointerEvent<HTMLCanvasElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const bw = box.width > 0 ? box.width : 1;
    const bh = box.height > 0 ? box.height : 1;
    const px = e.clientX - box.left;
    const py = e.clientY - box.top;
    return { px, py, w: bw, h: bh, nx: clamp(px / bw, 0, 1), ny: clamp(py / bh, 0, 1) };
  }

  function onPointerDown(e: ReactPointerEvent<HTMLCanvasElement>) {
    if (view !== "edit") return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const p = localPoint(e);
    const list = regionsRef.current;
    const sel = list.find((r) => r.id === selectedRef.current);
    const tol = e.pointerType === "mouse" ? 12 : 24;
    let mode = "";
    let handle = "";
    let target = blankRegion;
    if (sel) {
      const h = hitHandle(sel, p.px, p.py, p.w, p.h, tol);
      if (h !== "") {
        mode = "resize";
        handle = h;
        target = sel;
      }
    }
    if (mode === "") {
      const hit = hitRegion(list, p.nx, p.ny);
      if (hit > 0) {
        const found = list.find((r) => r.id === hit);
        if (found) {
          mode = "move";
          target = found;
          selectRegion(hit);
        }
      }
    }
    if (mode === "") {
      if (list.length >= MAX_REGIONS) {
        flash("That is the maximum of " + MAX_REGIONS + " boxes. Delete one first.", true);
        return;
      }
      mode = "draw";
      selectRegion(0);
    }
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* pointer capture not available */
    }
    dragRef.current = {
      mode,
      id: target.id,
      handle,
      sx: p.nx,
      sy: p.ny,
      moved: false,
      before: list,
      start: target,
    };
  }

  function onPointerMove(e: ReactPointerEvent<HTMLCanvasElement>) {
    const d = dragRef.current;
    if (d.mode === "") return;
    const p = localPoint(e);
    const distX = (p.nx - d.sx) * p.w;
    const distY = (p.ny - d.sy) * p.h;
    if (!d.moved && Math.sqrt(distX * distX + distY * distY) < 5) return;
    d.moved = true;
    const dx = p.nx - d.sx;
    const dy = p.ny - d.sy;
    let next = d.before;
    if (d.mode === "draw") {
      if (d.id === 0) d.id = newId();
      const fresh = makeRegion(d.id, defaults, d.sx, d.sy, p.nx, p.ny);
      next = d.before.concat([fresh]);
      selectRegion(d.id);
    } else if (d.mode === "move") {
      next = d.before.map((r) => (r.id === d.id ? moveRegion(d.start, dx, dy) : r));
    } else if (d.mode === "resize") {
      next = d.before.map((r) => (r.id === d.id ? resizeRegion(d.start, d.handle, dx, dy) : r));
    }
    setRegionsBoth(next);
  }

  function endDrag() {
    const d = dragRef.current;
    if (d.mode === "") return;
    if (d.moved) pushUndo(d.before);
    dragRef.current = emptyDrag;
  }

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const s = JSON.parse(raw) as {
          kind?: string;
          shape?: string;
          strength?: number;
          color?: string;
          format?: string;
          quality?: number;
        };
        const base = defaultDefaults();
        const kindOk = KINDS.some((k) => k.value === s.kind);
        const shapeOk = SHAPES.some((k) => k.value === s.shape);
        const colorOk = typeof s.color === "string" && /^#[0-9a-fA-F]{6}$/.test(s.color);
        setDefaults({
          kind: kindOk && s.kind ? s.kind : base.kind,
          shape: shapeOk && s.shape ? s.shape : base.shape,
          strength: typeof s.strength === "number" ? clamp(s.strength, 1, 100) : base.strength,
          color: colorOk && s.color ? s.color : base.color,
        });
        if (FORMATS.some((k) => k.value === s.format) && s.format) setFormat(s.format);
        if (typeof s.quality === "number") setQuality(clamp(s.quality, 50, 100));
      }
    } catch {
      /* storage unavailable */
    }
    setCanShare(typeof navigator.share === "function");
    setFaceOk(faceDetectorSupported());
    filterRef.current = supportsBlurFilter();
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    try {
      window.localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({
          kind: defaults.kind,
          shape: defaults.shape,
          strength: defaults.strength,
          color: defaults.color,
          format,
          quality,
        }),
      );
    } catch {
      /* storage unavailable */
    }
    return undefined;
  }, [loaded, defaults, format, quality]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const src = previewRef.current;
    if (!canvas || !src || info.width === 0) return undefined;
    if (canvas.width !== src.width) canvas.width = src.width;
    if (canvas.height !== src.height) canvas.height = src.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(src, 0, 0);
    if (view !== "original") drawRegions(ctx, regions, filterRef.current);
    if (view === "edit") {
      const css = canvas.clientWidth > 0 ? canvas.clientWidth : canvas.width;
      drawOverlay(ctx, regions, selectedId, canvas.width / css);
    }
    return undefined;
  }, [regions, selectedId, view, info, tick]);

  useEffect(() => {
    if (photoId === 0) return undefined;
    const timer = window.setTimeout(() => {
      if (editorRef.current) editorRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [photoId]);

  useEffect(() => {
    function onResize() {
      setTick((n) => n + 1);
    }
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    function onKey(ev: KeyboardEvent) {
      const key = ev.key.toLowerCase();
      const mod = ev.ctrlKey ? true : ev.metaKey;
      if (mod && key === "z") {
        ev.preventDefault();
        if (ev.shiftKey) actionsRef.current.redo();
        else actionsRef.current.undo();
        return;
      }
      if (mod && key === "y") {
        ev.preventDefault();
        actionsRef.current.redo();
        return;
      }
      if (key === "delete") actionsRef.current.remove();
      if (key === "backspace") actionsRef.current.remove();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    function onPaste(ev: ClipboardEvent) {
      const files = ev.clipboardData ? ev.clipboardData.files : null;
      const f = files ? files.item(0) : null;
      if (f && f.type.startsWith("image/")) {
        ev.preventDefault();
        actionsRef.current.load(f);
      }
    }
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);

  useEffect(() => {
    return () => {
      genRef.current += 1;
      window.clearTimeout(noticeTimer.current);
    };
  }, []);

  const noticeEl =
    notice.text !== "" ? (
      <p
        role="status"
        aria-live="polite"
        className={"px-1 text-sm " + (notice.bad ? "text-red-600" : "text-green-600")}
      >
        {notice.text}
      </p>
    ) : null;

  return (
    <div className="space-y-4">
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
          onDrop={onDrop}
        >
          <p className="text-sm">Drop a photo here, or use a button below.</p>
          <p className="mt-1 text-xs opacity-80">JPG, PNG or WebP up to 50 MB. Nothing is uploaded.</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              className={primary}
              disabled={busy !== ""}
              onClick={() => fileInputRef.current.click()}
            >
              <Svg d={ICON_UPLOAD} />
              Choose photo
            </button>
            <button
              type="button"
              className={btn}
              disabled={busy !== ""}
              onClick={() => cameraInputRef.current.click()}
            >
              <Svg d={ICON_CAMERA} />
              Take photo
            </button>
            <button type="button" className={btn} disabled={busy !== ""} onClick={() => void pasteImage()}>
              <Svg d={ICON_PASTE} />
              Paste
            </button>
            <button type="button" className={btn} disabled={busy !== ""} onClick={loadExample}>
              <Svg d={ICON_SPARK} />
              Load example
            </button>
          </div>
        </div>
        <input
          key={"f" + fileKey}
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={onPick}
        />
        <input
          key={"c" + fileKey}
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={onPick}
        />
        {busy !== "" ? (
          <p role="status" className="text-sm">
            {busy}
          </p>
        ) : null}
        {problem.text !== "" ? (
          <div
            role="alert"
            className="rounded-lg border p-3 text-sm"
            style={problem.level === "red" ? redStyle : amberStyle}
          >
            <p>{problem.text}</p>
            {problem.level === "red" ? (
              <button type="button" className={btn + " mt-2"} onClick={() => window.location.reload()}>
                Refresh page
              </button>
            ) : null}
          </div>
        ) : null}
        {hasPhoto && info.scaled ? (
          <div role="status" className="rounded-lg border p-3 text-sm" style={amberStyle}>
            This photo is {info.origWidth} by {info.origHeight} pixels. To keep your device stable we opened a
            smaller copy of {info.width} by {info.height} pixels, and the saved photo will have those dimensions.
          </div>
        ) : null}
        {!hasPhoto ? noticeEl : null}
      </div>

      {hasPhoto ? (
        <div ref={editorRef} className="card space-y-3">
          <h2 className="text-lg font-semibold">2. Mark what to hide</h2>
          <p className="text-sm opacity-90">
            Drag on the photo to draw a box. Tap a box to select it, drag it to move, and pull the white squares to
            resize. To scroll the page, touch outside the photo.
          </p>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Preview">
            {VIEWS.map((v) => (
              <Chip key={v.value} active={view === v.value} onClick={() => setView(v.value)}>
                {v.label}
              </Chip>
            ))}
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Effect">
            {KINDS.map((k) => (
              <Chip key={k.value} active={defaults.kind === k.value} onClick={() => chooseKind(k.value)}>
                {k.label}
              </Chip>
            ))}
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Shape">
            {SHAPES.map((s) => (
              <Chip key={s.value} active={defaults.shape === s.value} onClick={() => chooseShape(s.value)}>
                {s.label}
              </Chip>
            ))}
          </div>

          {defaults.kind !== "fill" ? (
            <label className="block text-sm">
              <span className="font-medium">Strength: {defaults.strength}%</span>
              <input
                type="range"
                min={1}
                max={100}
                step={1}
                value={defaults.strength}
                onChange={(e) => changeStrength(Number(e.target.value))}
                className="mt-1 block h-11 w-full"
                aria-label="Effect strength"
              />
            </label>
          ) : (
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Fill colour">
              <span className="text-sm font-medium">Colour:</span>
              {COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  aria-label={c.label}
                  aria-pressed={defaults.color === c.value}
                  onClick={() => changeColor(c.value)}
                  className="h-11 w-11 rounded-full border-2"
                  style={{
                    background: c.value,
                    borderColor: defaults.color === c.value ? "rgba(34,197,94,1)" : "rgba(128,128,128,0.6)",
                  }}
                />
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button type="button" className={btn} onClick={addBox}>
              <Svg d={ICON_PLUS} />
              Add box
            </button>
            <button type="button" className={btn} onClick={addWhole}>
              Whole photo
            </button>
            {faceOk ? (
              <button type="button" className={btn} disabled={busy !== ""} onClick={() => void findFaces()}>
                Find faces
              </button>
            ) : null}
            <button type="button" className={btn} onClick={applyToAll}>
              Apply to all
            </button>
            <button type="button" className={btn} disabled={regions.length === 0} onClick={clearBoxes}>
              Clear boxes
            </button>
          </div>

          <div className="overflow-hidden rounded-lg border" style={borderStyle}>
            <canvas
              ref={canvasRef}
              className="mx-auto block select-none"
              style={{
                touchAction: view === "edit" ? "none" : "auto",
                maxWidth: "100%",
                maxHeight: "70vh",
                width: "auto",
                height: "auto",
              }}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              aria-label="Photo editor. Drag to draw a box over the part you want to hide."
            />
          </div>

          {regions.length > 0 ? (
            <div>
              <p className="mb-2 text-sm font-medium">Boxes ({regions.length})</p>
              <div className="flex flex-wrap gap-2">
                {regions.map((r, i) => (
                  <Chip key={r.id} active={r.id === selectedId} onClick={() => selectRegion(r.id)}>
                    Box {i + 1}: {kindLabel(r.kind)}
                  </Chip>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-sm opacity-80">No boxes yet. Drag on the photo to add one.</p>
          )}
        </div>
      ) : null}

      {hasPhoto ? (
        <div className="card space-y-3">
          <h2 className="text-lg font-semibold">3. Save it</h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat label="Photo" value={info.width + " x " + info.height + " px"} />
            <Stat label="Boxes" value={String(regions.length)} />
            <Stat label="Saves as" value={outLabel} />
            <Stat label="Last saved" value={lastSize > 0 ? formatBytes(lastSize) : "Not yet"} />
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="File format">
            {FORMATS.map((f) => (
              <Chip key={f.value} active={format === f.value} onClick={() => setFormat(f.value)}>
                {f.label}
              </Chip>
            ))}
          </div>
          {outFmt !== "png" ? (
            <label className="block text-sm">
              <span className="font-medium">Quality: {quality}%</span>
              <input
                type="range"
                min={50}
                max={100}
                step={1}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="mt-1 block h-11 w-full"
                aria-label="Image quality"
              />
            </label>
          ) : null}
          <p className="text-sm opacity-90">
            The saved file is a new, flattened picture. The hidden pixels are gone from it, and location data from
            the original photo is not copied.
          </p>
          <div>
            <button type="button" className={btn} onClick={resetOptions}>
              Reset options
            </button>
          </div>
        </div>
      ) : null}

      <div className="card space-y-2">
        <h2 className="text-lg font-semibold">What this tool can do, and its limits</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>One photo at a time, up to 50 MB. JPG, PNG and WebP work everywhere; GIF (first frame), BMP and AVIF open if your browser supports them.</li>
          <li>HEIC, SVG and PDF files are not supported. Photos above 25 megapixels are opened as a smaller copy.</li>
          <li>Up to 200 boxes per photo and 60 undo steps. Settings are remembered, photos are not.</li>
          <li>For text, numbers and plates use Pixelate or Solid colour. A light blur on small text can sometimes be partly guessed.</li>
          <li>Find faces only appears if your browser has a built-in face detector. It is not AI, and it can miss faces, so always check.</li>
          <li>On browsers without canvas blur support, blur is a softer approximation. Very large photos on older phones may run out of memory.</li>
          <li>Free forever, no watermark, no sign-up. Your photo stays on your device.</li>
        </ul>
      </div>

      {hasPhoto ? (
        <div
          className="sticky bottom-0 z-10 space-y-2 rounded-xl border p-2"
          style={{ background: "rgba(128,128,128,0.2)", backdropFilter: "blur(10px)", borderColor: "rgba(128,128,128,0.35)" }}
        >
          {noticeEl}
          <div className="flex flex-wrap gap-2">
            <button type="button" className={primary} disabled={busy !== ""} onClick={() => void onDownload()}>
              <Svg d={ICON_DOWNLOAD} />
              Download
            </button>
            <button type="button" className={btn} disabled={!canUndo} onClick={undo}>
              <Svg d={ICON_UNDO} />
              Undo
            </button>
            <button type="button" className={btn} disabled={!canRedo} onClick={redo}>
              <Svg d={ICON_REDO} />
              Redo
            </button>
            <button type="button" className={btn} disabled={selectedId === 0} onClick={removeSelected}>
              <Svg d={ICON_TRASH} />
              Delete box
            </button>
            <button type="button" className={btn} disabled={busy !== ""} onClick={() => void onCopyImage()}>
              <Svg d={ICON_COPY} />
              Copy image
            </button>
            {canShare ? (
              <button type="button" className={btn} disabled={busy !== ""} onClick={() => void onShare()}>
                <Svg d={ICON_SHARE} />
                Share
              </button>
            ) : null}
            <button type="button" className={btn} onClick={clearAll}>
              New photo
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
