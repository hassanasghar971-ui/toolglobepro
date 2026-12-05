"use client";

import { useEffect, useRef, useState } from "react";
import {
  ACCEPT,
  DEFAULT_QUALITY,
  MAX_FILES,
  MAX_FILE_BYTES,
  MAX_INPUT_PIXELS,
  MAX_OUT_SIDE,
  MAX_PERCENT,
  MAX_TARGET_KB,
  MAX_TOTAL_BYTES,
  MIN_PERCENT,
  PRESETS,
  PRESET_GROUPS,
  buildZip,
  formatBytes,
  guessMime,
  isSupportedImage,
  planSize,
  readSize,
  resizeOne,
  uniqueName,
} from "../../lib/image-resize-engine";
import type { ResizeOptions } from "../../lib/image-resize-engine";

const SETTINGS_KEY = "tgp-image-resize-settings";

const ICON_PLUS = "M12 5v14 M5 12h14";
const ICON_CAMERA = "M4 8h3l2-3h6l2 3h3v12H4z M12 17a3 3 0 100-6 3 3 0 000 6";
const ICON_PASTE = "M9 4h6v3H9z M7 5H5v16h14V5h-2";
const ICON_DOWNLOAD = "M12 3v12 M7 10l5 5 5-5 M5 21h14";
const ICON_SHARE = "M4 12v7a1 1 0 001 1h14a1 1 0 001-1v-7 M16 6l-4-4-4 4 M12 2v13";
const ICON_TRASH = "M3 6h18 M8 6V4h8v2 M6 6l1 14h10l1-14";
const ICON_COPY = "M8 8h12v12H8z M4 16V4h12";
const ICON_RESIZE = "M15 3h6v6 M9 21H3v-6 M21 3l-7 7 M3 21l7-7";
const ICON_RESET = "M4 4v6h6 M20 20v-6h-6 M5 15a8 8 0 0014 3 M19 9a8 8 0 00-14-3";
const ICON_ROT_R = "M21 12a9 9 0 11-3-6.7 M21 4v5h-5";
const ICON_ROT_L = "M3 12a9 9 0 103-6.7 M3 4v5h5";
const ICON_FLIP_H = "M12 3v18 M8 7L3 12l5 5z M16 7l5 5-5 5z";
const ICON_FLIP_V = "M3 12h18 M7 8L12 3l5 5z M7 16l5 5 5-5z";
const ICON_SWAP = "M7 4L3 8l4 4 M3 8h14 M17 12l4 4-4 4 M21 16H7";
const ICON_EYE = "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M12 15a3 3 0 100-6 3 3 0 000 6";

const MODES = [
  { id: "pixels", label: "Pixels" },
  { id: "percent", label: "Percent" },
  { id: "preset", label: "Presets" },
];
const BASES = [
  { id: "width", label: "Set width" },
  { id: "height", label: "Set height" },
  { id: "exact", label: "Exact size" },
];
const FITS = [
  { id: "cover", label: "Fill and crop" },
  { id: "contain", label: "Fit with padding" },
  { id: "stretch", label: "Stretch" },
];
const FORMATS = [
  { id: "original", label: "Same as original" },
  { id: "jpeg", label: "JPG" },
  { id: "png", label: "PNG" },
  { id: "webp", label: "WebP" },
];
const TARGETS = [0, 20, 50, 100, 200, 500];
const PERCENTS = [25, 50, 75, 150, 200];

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

type ResultInfo = {
  has: boolean;
  blob: Blob;
  url: string;
  width: number;
  height: number;
  name: string;
  bytes: number;
  note: string;
};

type ImageItem = {
  id: number;
  name: string;
  type: string;
  size: number;
  file: File;
  thumb: string;
  width: number;
  height: number;
  status: string;
  error: string;
  result: ResultInfo;
};

const NO_RESULT: ResultInfo = {
  has: false,
  blob: new Blob([]),
  url: "",
  width: 0,
  height: 0,
  name: "",
  bytes: 0,
  note: "",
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

function pause(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function toInt(text: string) {
  const n = Math.round(Number(text));
  return Number.isFinite(n) ? n : 0;
}

function isHex(v: string) {
  return /^#[0-9a-fA-F]{6}$/.test(v);
}

async function copyFile(f: File) {
  try {
    const buf = await f.arrayBuffer();
    return { ok: true, file: new File([buf], f.name, { type: guessMime(f.name, f.type) }) };
  } catch {
    return { ok: false, file: f };
  }
}

export default function ImageResizeTool() {
  const [items, setItems] = useState([] as ImageItem[]);
  const [mode, setMode] = useState("pixels");
  const [basis, setBasis] = useState("width");
  const [widthText, setWidthText] = useState("1080");
  const [heightText, setHeightText] = useState("1080");
  const [percentText, setPercentText] = useState("50");
  const [presetId, setPresetId] = useState("ig-square");
  const [fit, setFit] = useState("cover");
  const [format, setFormat] = useState("original");
  const [quality, setQuality] = useState(DEFAULT_QUALITY);
  const [targetText, setTargetText] = useState("0");
  const [background, setBackground] = useState("transparent");
  const [rotate, setRotate] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [noEnlarge, setNoEnlarge] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [zipping, setZipping] = useState(false);
  const [adding, setAdding] = useState(false);
  const [progress, setProgress] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [previewId, setPreviewId] = useState(0);
  const [showOriginal, setShowOriginal] = useState(false);
  const [canShareFiles, setCanShareFiles] = useState(false);
  const [readFailed, setReadFailed] = useState(false);
  const [fileKey, setFileKey] = useState(0);
  const [camKey, setCamKey] = useState(0);
  const [notice, setNotice] = useState({ text: "", bad: false });
  const timer = useRef(0);
  const cancelRef = useRef(false);
  const idRef = useRef(1);
  const itemsRef = useRef([] as ImageItem[]);
  const addRef = useRef(addFiles);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (d && typeof d.mode === "string" && MODES.some((m) => m.id === d.mode)) setMode(d.mode);
        if (d && typeof d.basis === "string" && BASES.some((m) => m.id === d.basis)) setBasis(d.basis);
        if (d && typeof d.widthText === "string") setWidthText(d.widthText.slice(0, 6));
        if (d && typeof d.heightText === "string") setHeightText(d.heightText.slice(0, 6));
        if (d && typeof d.percentText === "string") setPercentText(d.percentText.slice(0, 6));
        if (d && typeof d.presetId === "string" && PRESETS.some((p) => p.id === d.presetId)) setPresetId(d.presetId);
        if (d && typeof d.fit === "string" && FITS.some((m) => m.id === d.fit)) setFit(d.fit);
        if (d && typeof d.format === "string" && FORMATS.some((m) => m.id === d.format)) setFormat(d.format);
        if (d && typeof d.quality === "number" && d.quality >= 10 && d.quality <= 100) setQuality(d.quality);
        if (d && typeof d.targetText === "string") setTargetText(d.targetText.slice(0, 6));
        if (d && typeof d.background === "string" && (d.background === "transparent" || isHex(d.background))) {
          setBackground(d.background);
        }
        if (d && typeof d.noEnlarge === "boolean") setNoEnlarge(d.noEnlarge);
      }
    } catch {
      /* ignore broken saved settings */
    }
    try {
      if (typeof navigator.canShare === "function" && typeof navigator.share === "function") {
        const probe = new File(["x"], "a.png", { type: "image/png" });
        setCanShareFiles(navigator.canShare({ files: [probe] }));
      }
    } catch {
      setCanShareFiles(false);
    }
    setLoaded(true);
    return () => {
      cancelRef.current = true;
      window.clearTimeout(timer.current);
      for (const it of itemsRef.current) {
        URL.revokeObjectURL(it.thumb);
        if (it.result.has) URL.revokeObjectURL(it.result.url);
      }
    };
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    try {
      window.localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({
          mode: mode,
          basis: basis,
          widthText: widthText,
          heightText: heightText,
          percentText: percentText,
          presetId: presetId,
          fit: fit,
          format: format,
          quality: quality,
          targetText: targetText,
          background: background,
          noEnlarge: noEnlarge,
        })
      );
    } catch {
      /* storage may be blocked */
    }
    return undefined;
  }, [loaded, mode, basis, widthText, heightText, percentText, presetId, fit, format, quality, targetText, background, noEnlarge]);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    addRef.current = addFiles;
  });

  useEffect(() => {
    function onPaste(e: ClipboardEvent) {
      const files = Array.from(e.clipboardData?.files ?? []);
      const images = files.filter((f) => f.type.startsWith("image/"));
      if (images.length === 0) return;
      e.preventDefault();
      void addRef.current(images);
    }
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);

  function flash(message: string, bad?: boolean) {
    setNotice({ text: message, bad: bad === true });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNotice({ text: "", bad: false }), 4500);
  }

  const options: ResizeOptions = {
    mode: mode,
    basis: basis,
    width: toInt(widthText),
    height: toInt(heightText),
    percent: Number(percentText),
    presetId: presetId,
    fit: fit,
    format: format,
    quality: quality,
    rotate: rotate,
    flipH: flipH,
    flipV: flipV,
    noEnlarge: noEnlarge,
    background: background,
    targetKB: Math.min(MAX_TARGET_KB, Math.max(0, toInt(targetText))),
  };

  const firstItem = items[0];
  const firstPlan = firstItem ? planSize(firstItem.width, firstItem.height, options) : undefined;
  const doneItems = items.filter((x) => x.result.has);
  const totalBefore = doneItems.reduce((s, x) => s + x.size, 0);
  const totalAfter = doneItems.reduce((s, x) => s + x.result.bytes, 0);
  const previewItem = items.find((x) => x.id === previewId);
  const showFit = mode === "preset" || (mode === "pixels" && basis === "exact");
  const lossyOut = format !== "png";

  async function addFiles(list: File[]) {
    if (busy) {
      flash("Wait for the current resize to finish.", true);
      return;
    }
    if (list.length === 0) return;
    setAdding(true);
    const wasEmpty = itemsRef.current.length === 0;
    const room = MAX_FILES - itemsRef.current.length;
    let total = itemsRef.current.reduce((s, it) => s + it.size, 0);
    const added: ImageItem[] = [];
    const problems: string[] = [];
    let failedRead = false;
    for (const f of list) {
      if (added.length >= room) {
        problems.push("Only " + MAX_FILES + " photos fit at a time.");
        break;
      }
      if (!isSupportedImage(f.name, f.type)) {
        problems.push(f.name + " is not a JPG, PNG, WebP, GIF, BMP or AVIF image.");
        continue;
      }
      if (f.size > MAX_FILE_BYTES) {
        problems.push(f.name + " is larger than " + formatBytes(MAX_FILE_BYTES) + ".");
        continue;
      }
      if (total + f.size > MAX_TOTAL_BYTES) {
        problems.push("The total size limit of " + formatBytes(MAX_TOTAL_BYTES) + " was reached.");
        break;
      }
      const copy = await copyFile(f);
      if (!copy.ok) {
        failedRead = true;
        problems.push(f.name + " could not be read.");
        continue;
      }
      const dim = await readSize(copy.file);
      if (dim.error !== "") {
        problems.push(f.name + ": " + dim.error);
        continue;
      }
      total += f.size;
      const id = idRef.current;
      idRef.current += 1;
      added.push({
        id: id,
        name: f.name === "" ? "photo-" + id + ".jpg" : f.name,
        type: copy.file.type,
        size: f.size,
        file: copy.file,
        thumb: URL.createObjectURL(copy.file),
        width: dim.width,
        height: dim.height,
        status: "ready",
        error: "",
        result: NO_RESULT,
      });
    }
    if (added.length > 0) {
      setItems((prev) => prev.concat(added));
      if (wasEmpty) {
        window.setTimeout(() => {
          const el = document.getElementById("rs-size-card");
          if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 150);
      }
    }
    setReadFailed(failedRead);
    setAdding(false);
    if (added.length > 0 && problems.length === 0) {
      flash(added.length + (added.length === 1 ? " photo added." : " photos added."));
    } else if (added.length > 0) {
      flash(added.length + " added. " + problems[0], true);
    } else if (problems.length > 0) {
      flash(problems[0] ?? "Nothing was added.", true);
    }
  }

  function onPick(files: FileList) {
    const list = Array.from(files);
    setFileKey((k) => k + 1);
    setCamKey((k) => k + 1);
    void addFiles(list);
  }

  async function pasteImage() {
    try {
      const clipItems = await navigator.clipboard.read();
      const files: File[] = [];
      for (const ci of clipItems) {
        const type = ci.types.find((t) => t.startsWith("image/"));
        if (type) {
          const blob = await ci.getType(type);
          const ext = type === "image/jpeg" ? "jpg" : type === "image/webp" ? "webp" : "png";
          files.push(new File([blob], "pasted-image-" + (files.length + 1) + "." + ext, { type: type }));
        }
      }
      if (files.length === 0) {
        flash("There is no image on your clipboard.", true);
        return;
      }
      await addFiles(files);
    } catch {
      flash("Your browser blocked clipboard access. Use Add photos instead.", true);
    }
  }

  function openPicker(id: string) {
    const el = document.getElementById(id);
    if (el) el.click();
  }

  function removeItem(id: number) {
    if (busy) return;
    const it = items.find((x) => x.id === id);
    if (it) {
      URL.revokeObjectURL(it.thumb);
      if (it.result.has) URL.revokeObjectURL(it.result.url);
    }
    setItems((prev) => prev.filter((x) => x.id !== id));
    if (previewId === id) setPreviewId(0);
  }

  function clearAll() {
    if (busy) return;
    for (const it of items) {
      URL.revokeObjectURL(it.thumb);
      if (it.result.has) URL.revokeObjectURL(it.result.url);
    }
    setItems([]);
    setPreviewId(0);
    setReadFailed(false);
    flash("All photos cleared.");
  }

  function resetSettings() {
    setMode("pixels");
    setBasis("width");
    setWidthText("1080");
    setHeightText("1080");
    setPercentText("50");
    setPresetId("ig-square");
    setFit("cover");
    setFormat("original");
    setQuality(DEFAULT_QUALITY);
    setTargetText("0");
    setBackground("transparent");
    setRotate(0);
    setFlipH(false);
    setFlipV(false);
    setNoEnlarge(false);
    flash("Settings reset. Your photos are kept.");
  }

  function useFirstSize() {
    if (!firstItem) {
      flash("Add a photo first.", true);
      return;
    }
    setWidthText(String(firstItem.width));
    setHeightText(String(firstItem.height));
    flash("Filled in the size of your first photo.");
  }

  function swapSides() {
    const w = widthText;
    setWidthText(heightText);
    setHeightText(w);
  }

  function rotateBy(delta: number) {
    setRotate((r) => (r + delta + 360) % 360);
  }

  async function runResize() {
    if (busy) return;
    if (items.length === 0) {
      flash("Add at least one photo first.", true);
      return;
    }
    const problem = items
      .map((it) => planSize(it.width, it.height, options).error)
      .find((m) => m !== "");
    if (problem) {
      flash(problem, true);
      return;
    }
    cancelRef.current = false;
    const snapshot = items.slice();
    const opts = options;
    for (const it of snapshot) {
      if (it.result.has) URL.revokeObjectURL(it.result.url);
    }
    setItems((prev) => prev.map((x) => ({ ...x, status: "ready", error: "", result: NO_RESULT })));
    setBusy(true);
    setProgress(0);
    const used: string[] = [];
    let okCount = 0;
    let failCount = 0;
    let cancelled = false;
    for (let i = 0; i < snapshot.length; i++) {
      if (cancelRef.current) {
        cancelled = true;
        break;
      }
      const it = snapshot[i];
      if (!it) continue;
      setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, status: "working" } : x)));
      await pause(30);
      const r = await resizeOne(it.file, it.name, opts);
      if (r.ok) {
        const name = uniqueName(r.name, used);
        used.push(name);
        const info: ResultInfo = {
          has: true,
          blob: r.blob,
          url: URL.createObjectURL(r.blob),
          width: r.width,
          height: r.height,
          name: name,
          bytes: r.blob.size,
          note: r.note,
        };
        okCount += 1;
        setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, status: "done", result: info } : x)));
      } else {
        failCount += 1;
        setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, status: "error", error: r.error } : x)));
      }
      setProgress(i + 1);
    }
    setBusy(false);
    if (cancelled) {
      flash("Stopped. " + okCount + " finished before you cancelled.");
    } else if (failCount > 0) {
      flash(okCount + " resized, " + failCount + " failed. See the red messages below.", true);
    } else {
      flash(okCount + (okCount === 1 ? " photo resized." : " photos resized.") + " Download below.");
      window.setTimeout(() => {
        const el = document.getElementById("rs-results");
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 150);
    }
  }

  function cancelResize() {
    cancelRef.current = true;
    flash("Stopping after the current photo...");
  }

  function downloadOne(it: ImageItem) {
    if (!it.result.has) return;
    saveBlob(it.result.name, it.result.blob);
    flash("Downloaded " + it.result.name);
  }

  async function downloadZip() {
    if (doneItems.length === 0) {
      flash("Resize your photos first.", true);
      return;
    }
    setZipping(true);
    try {
      const blob = await buildZip(doneItems.map((x) => ({ name: x.result.name, blob: x.result.blob })));
      saveBlob("resized-images.zip", blob);
      flash("Downloaded resized-images.zip with " + doneItems.length + " files.");
    } catch {
      flash("The ZIP could not be built. Try Download each file instead.", true);
    }
    setZipping(false);
  }

  async function downloadEach() {
    if (doneItems.length === 0) {
      flash("Resize your photos first.", true);
      return;
    }
    flash("Starting " + doneItems.length + " downloads. Allow multiple downloads if your browser asks.");
    for (const it of doneItems) {
      saveBlob(it.result.name, it.result.blob);
      await pause(450);
    }
  }

  async function shareResults(list: ImageItem[]) {
    const files = list
      .filter((x) => x.result.has)
      .map((x) => new File([x.result.blob], x.result.name, { type: x.result.blob.type }));
    if (files.length === 0) {
      flash("Resize your photos first.", true);
      return;
    }
    try {
      if (typeof navigator.canShare === "function" && !navigator.canShare({ files: files })) {
        flash("Your phone cannot share these files. Use Download instead.", true);
        return;
      }
      await navigator.share({ files: files });
    } catch {
      /* the person closed the share sheet */
    }
  }

  async function copyReport() {
    if (doneItems.length === 0) {
      flash("Resize your photos first.", true);
      return;
    }
    const lines = doneItems.map(
      (x) =>
        x.name +
        " -> " +
        x.result.name +
        ": " +
        x.width +
        "x" +
        x.height +
        " to " +
        x.result.width +
        "x" +
        x.result.height +
        ", " +
        formatBytes(x.size) +
        " to " +
        formatBytes(x.result.bytes)
    );
    const ok = await copyText(lines.join("\n"));
    flash(ok ? "Summary copied." : "Copy was blocked by your browser.", !ok);
  }

  function openPreview(id: number) {
    setPreviewId(id);
    setShowOriginal(false);
    window.setTimeout(() => {
      const el = document.getElementById("rs-preview");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 100);
  }

  function chipClass() {
    return "chip min-h-10";
  }

  return (
    <div className="space-y-4">
      <div
        className="card space-y-3"
        style={dragging ? activeStyle : undefined}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void addFiles(Array.from(e.dataTransfer.files));
        }}
      >
        <h2 className="text-base font-semibold">1. Add your photos</h2>
        <p className="text-sm opacity-80">
          Tap Add photos, take a new one, paste a screenshot, or drop files here. Up to {MAX_FILES} photos.
        </p>
        <input
          key={"f" + fileKey}
          id="rs-file"
          type="file"
          accept={ACCEPT}
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files) onPick(e.target.files);
          }}
        />
        <input
          key={"c" + camKey}
          id="rs-camera"
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            if (e.target.files) onPick(e.target.files);
          }}
        />
        <div className="flex flex-wrap gap-2">
          <button type="button" className={primary} onClick={() => openPicker("rs-file")} disabled={busy}>
            <Svg d={ICON_PLUS} />
            Add photos
          </button>
          <button type="button" className={btn} onClick={() => openPicker("rs-camera")} disabled={busy}>
            <Svg d={ICON_CAMERA} />
            Take photo
          </button>
          <button type="button" className={btn} onClick={pasteImage} disabled={busy}>
            <Svg d={ICON_PASTE} />
            Paste image
          </button>
          <button type="button" className={ghost} onClick={clearAll} disabled={busy ? true : items.length === 0}>
            <Svg d={ICON_TRASH} />
            Clear all
          </button>
        </div>
        {adding ? <p className="text-sm">Reading your photos...</p> : null}
        {readFailed ? (
          <div className="rounded-lg border p-3 text-sm" style={borderStyle}>
            <p>Your phone refused to hand over a file. This sometimes happens with photos from cloud folders.</p>
            <button type="button" className={btn + " mt-2"} onClick={() => window.location.reload()}>
              Refresh page
            </button>
          </div>
        ) : null}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg border p-2" style={borderStyle}>
            <div className="text-lg font-semibold">{items.length}</div>
            <div className="text-xs opacity-70">Photos</div>
          </div>
          <div className="rounded-lg border p-2" style={borderStyle}>
            <div className="text-lg font-semibold">{formatBytes(items.reduce((s, x) => s + x.size, 0))}</div>
            <div className="text-xs opacity-70">Total size</div>
          </div>
          <div className="rounded-lg border p-2" style={borderStyle}>
            <div className="text-lg font-semibold">{doneItems.length}</div>
            <div className="text-xs opacity-70">Resized</div>
          </div>
        </div>
      </div>

      <div id="rs-size-card" className="card space-y-4">
        <h2 className="text-base font-semibold">2. Choose the new size</h2>
        <div className="flex flex-wrap gap-2">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              className={chipClass()}
              aria-pressed={mode === m.id}
              style={mode === m.id ? activeStyle : borderStyle}
              onClick={() => setMode(m.id)}
            >
              {m.label}
            </button>
          ))}
        </div>

        {mode === "pixels" ? (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {BASES.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  className={chipClass()}
                  aria-pressed={basis === b.id}
                  style={basis === b.id ? activeStyle : borderStyle}
                  onClick={() => setBasis(b.id)}
                >
                  {b.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm">
                <span className="mb-1 block font-medium">Width (px)</span>
                <input
                  className="input w-full"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={MAX_OUT_SIDE}
                  value={widthText}
                  disabled={basis === "height"}
                  onChange={(e) => setWidthText(e.target.value)}
                  aria-label="Width in pixels"
                />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block font-medium">Height (px)</span>
                <input
                  className="input w-full"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={MAX_OUT_SIDE}
                  value={heightText}
                  disabled={basis === "width"}
                  onChange={(e) => setHeightText(e.target.value)}
                  aria-label="Height in pixels"
                />
              </label>
            </div>
            <p className="text-xs opacity-80">
              {basis === "exact"
                ? "Exact size gives every photo the same width and height. Pick how to handle the shape below."
                : "The other side follows automatically, so the photo never looks stretched."}
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={btn} onClick={swapSides}>
                <Svg d={ICON_SWAP} />
                Swap sides
              </button>
              <button type="button" className={btn} onClick={useFirstSize}>
                Use first photo size
              </button>
            </div>
          </div>
        ) : null}

        {mode === "percent" ? (
          <div className="space-y-3">
            <label className="block text-sm">
              <span className="mb-1 block font-medium">Scale ({percentText}%)</span>
              <input
                className="input w-full"
                type="number"
                inputMode="decimal"
                min={MIN_PERCENT}
                max={MAX_PERCENT}
                value={percentText}
                onChange={(e) => setPercentText(e.target.value)}
                aria-label="Scale in percent"
              />
            </label>
            <input
              type="range"
              min={MIN_PERCENT}
              max={200}
              value={Math.min(200, Math.max(MIN_PERCENT, Number(percentText) > 0 ? Number(percentText) : 50))}
              onChange={(e) => setPercentText(e.target.value)}
              className="w-full"
              aria-label="Scale slider"
            />
            <div className="flex flex-wrap gap-2">
              {PERCENTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  className={chipClass()}
                  aria-pressed={percentText === String(p)}
                  style={percentText === String(p) ? activeStyle : borderStyle}
                  onClick={() => setPercentText(String(p))}
                >
                  {p}%
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {mode === "preset" ? (
          <div className="space-y-3">
            {PRESET_GROUPS.map((g) => (
              <div key={g}>
                <div className="mb-1 text-xs font-semibold opacity-70">{g}</div>
                <div className="flex flex-wrap gap-2">
                  {PRESETS.filter((p) => p.group === g).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className={chipClass()}
                      aria-pressed={presetId === p.id}
                      style={presetId === p.id ? activeStyle : borderStyle}
                      onClick={() => setPresetId(p.id)}
                    >
                      {p.label + " " + p.width + "x" + p.height}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {showFit ? (
          <div>
            <div className="mb-2 text-sm font-medium">When the shape is different</div>
            <div className="flex flex-wrap gap-2">
              {FITS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={chipClass()}
                  aria-pressed={fit === f.id}
                  style={fit === f.id ? activeStyle : borderStyle}
                  onClick={() => setFit(f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs opacity-80">
              Fill and crop trims the edges so nothing is empty. Fit with padding keeps the whole photo and adds a background. Stretch changes the shape.
            </p>
          </div>
        ) : null}

        {mode === "preset" ? null : (
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={noEnlarge}
              onChange={(e) => setNoEnlarge(e.target.checked)}
              disabled={mode === "pixels" ? basis === "exact" : false}
            />
            <span>Never make a photo bigger than it is (only shrink)</span>
          </label>
        )}

        <div className="rounded-lg border p-3 text-sm" style={borderStyle}>
          {firstItem && firstPlan ? (
            firstPlan.error !== "" ? (
              <span className="text-red-600">{firstPlan.error}</span>
            ) : (
              <span>
                First photo: {firstItem.width}x{firstItem.height} px will become{" "}
                <strong>
                  {firstPlan.outW}x{firstPlan.outH} px
                </strong>
                .
              </span>
            )
          ) : (
            <span className="opacity-80">Add a photo to see the exact output size before you resize.</span>
          )}
        </div>
      </div>

      <div className="card space-y-4">
        <h2 className="text-base font-semibold">3. Output and extras</h2>
        <div>
          <div className="mb-2 text-sm font-medium">File type</div>
          <div className="flex flex-wrap gap-2">
            {FORMATS.map((f) => (
              <button
                key={f.id}
                type="button"
                className={chipClass()}
                aria-pressed={format === f.id}
                style={format === f.id ? activeStyle : borderStyle}
                onClick={() => setFormat(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
        {lossyOut ? (
          <div className="space-y-3">
            <label className="block text-sm">
              <span className="mb-1 block font-medium">Quality ({quality}%)</span>
              <input
                type="range"
                min={10}
                max={100}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="w-full"
                aria-label="Quality"
              />
            </label>
            <div>
              <div className="mb-2 text-sm font-medium">Target file size (JPG and WebP)</div>
              <div className="flex flex-wrap gap-2">
                {TARGETS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    className={chipClass()}
                    aria-pressed={targetText === String(t)}
                    style={targetText === String(t) ? activeStyle : borderStyle}
                    onClick={() => setTargetText(String(t))}
                  >
                    {t === 0 ? "No limit" : "Under " + t + " KB"}
                  </button>
                ))}
              </div>
              <label className="mt-2 block text-sm">
                <span className="mb-1 block">Or type your own limit in KB</span>
                <input
                  className="input w-full"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={MAX_TARGET_KB}
                  value={targetText}
                  onChange={(e) => setTargetText(e.target.value)}
                  aria-label="Target size in KB"
                />
              </label>
            </div>
          </div>
        ) : (
          <p className="text-sm opacity-80">PNG is lossless, so quality and size targets do not apply. Choose JPG or WebP for them.</p>
        )}
        <div>
          <div className="mb-2 text-sm font-medium">Background for padding and JPG</div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className={chipClass()}
              aria-pressed={background === "transparent"}
              style={background === "transparent" ? activeStyle : borderStyle}
              onClick={() => setBackground("transparent")}
            >
              Transparent
            </button>
            <button
              type="button"
              className={chipClass()}
              aria-pressed={background === "#ffffff"}
              style={background === "#ffffff" ? activeStyle : borderStyle}
              onClick={() => setBackground("#ffffff")}
            >
              White
            </button>
            <button
              type="button"
              className={chipClass()}
              aria-pressed={background === "#000000"}
              style={background === "#000000" ? activeStyle : borderStyle}
              onClick={() => setBackground("#000000")}
            >
              Black
            </button>
            <input
              type="color"
              className="h-10 w-12 rounded border"
              style={borderStyle}
              value={isHex(background) ? background : "#ffffff"}
              onChange={(e) => setBackground(e.target.value)}
              aria-label="Custom background colour"
            />
          </div>
          <p className="mt-1 text-xs opacity-80">Transparent only works for PNG and WebP. JPG always gets a white background unless you pick a colour.</p>
        </div>
        <div>
          <div className="mb-2 text-sm font-medium">Rotate and flip (now {rotate} degrees)</div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btn} onClick={() => rotateBy(-90)}>
              <Svg d={ICON_ROT_L} />
              Rotate left
            </button>
            <button type="button" className={btn} onClick={() => rotateBy(90)}>
              <Svg d={ICON_ROT_R} />
              Rotate right
            </button>
            <button
              type="button"
              className={btn}
              aria-pressed={flipH}
              style={flipH ? activeStyle : undefined}
              onClick={() => setFlipH(!flipH)}
            >
              <Svg d={ICON_FLIP_H} />
              Flip horizontal
            </button>
            <button
              type="button"
              className={btn}
              aria-pressed={flipV}
              style={flipV ? activeStyle : undefined}
              onClick={() => setFlipV(!flipV)}
            >
              <Svg d={ICON_FLIP_V} />
              Flip vertical
            </button>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={primary} onClick={runResize} disabled={busy ? true : items.length === 0}>
            <Svg d={ICON_RESIZE} />
            {busy ? "Resizing..." : "Resize " + (items.length > 1 ? "all photos" : "photo")}
          </button>
          {busy ? (
            <button type="button" className={btn} onClick={cancelResize}>
              Cancel
            </button>
          ) : null}
          <button type="button" className={ghost} onClick={resetSettings} disabled={busy}>
            <Svg d={ICON_RESET} />
            Reset settings
          </button>
        </div>
        {busy ? (
          <div>
            <div className="h-2 w-full overflow-hidden rounded-full" style={{ background: "rgba(128,128,128,0.25)" }}>
              <div
                className="h-2 rounded-full"
                style={{
                  width: Math.round((progress / Math.max(1, items.length)) * 100) + "%",
                  background: "rgba(34,197,94,0.9)",
                }}
              />
            </div>
            <p className="mt-1 text-xs opacity-80">
              {progress} of {items.length} done
            </p>
          </div>
        ) : null}
      </div>

      {previewItem ? (
        <div id="rs-preview" className="card space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold">Preview</h2>
            <button
              type="button"
              className={chipClass()}
              aria-pressed={!showOriginal}
              style={!showOriginal ? activeStyle : borderStyle}
              onClick={() => setShowOriginal(false)}
              disabled={!previewItem.result.has}
            >
              Resized
            </button>
            <button
              type="button"
              className={chipClass()}
              aria-pressed={showOriginal}
              style={showOriginal ? activeStyle : borderStyle}
              onClick={() => setShowOriginal(true)}
            >
              Original
            </button>
            <button type="button" className={ghost} onClick={() => setPreviewId(0)}>
              Close
            </button>
          </div>
          <img
            src={previewItem.result.has && !showOriginal ? previewItem.result.url : previewItem.thumb}
            alt={previewItem.name}
            className="mx-auto max-h-96 w-auto max-w-full rounded-lg object-contain"
            style={{ background: "rgba(128,128,128,0.15)" }}
          />
        </div>
      ) : null}

      {items.length > 0 ? (
        <div id="rs-results" className="card space-y-3">
          <h2 className="text-base font-semibold">4. Results</h2>
          {doneItems.length > 0 ? (
            <p className="text-sm">
              {doneItems.length} resized. Total {formatBytes(totalBefore)} became {formatBytes(totalAfter)}
              {totalBefore > 0
                ? totalAfter <= totalBefore
                  ? " (" + Math.round((1 - totalAfter / totalBefore) * 100) + "% smaller)."
                  : " (" + Math.round((totalAfter / totalBefore - 1) * 100) + "% bigger, because you enlarged them)."
                : "."}
            </p>
          ) : null}
          <ul className="space-y-3">
            {items.map((it) => (
              <li key={it.id} className="rounded-xl border p-3" style={borderStyle}>
                <div className="flex gap-3">
                  <img
                    src={it.result.has ? it.result.url : it.thumb}
                    alt=""
                    className="h-16 w-16 shrink-0 rounded-lg object-cover"
                    style={{ background: "rgba(128,128,128,0.15)" }}
                  />
                  <div className="min-w-0 flex-1 text-sm">
                    <div className="truncate font-medium">{it.name}</div>
                    <div className="text-xs opacity-80">
                      {it.width}x{it.height} px, {formatBytes(it.size)}
                    </div>
                    {it.status === "working" ? <div className="text-xs">Resizing...</div> : null}
                    {it.status === "error" ? <div className="text-xs text-red-600">{it.error}</div> : null}
                    {it.result.has ? (
                      <div className="text-xs text-green-600">
                        Now {it.result.width}x{it.result.height} px, {formatBytes(it.result.bytes)}
                      </div>
                    ) : null}
                    {it.result.note !== "" ? <div className="text-xs opacity-80">{it.result.note}</div> : null}
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" className={btn} onClick={() => openPreview(it.id)}>
                    <Svg d={ICON_EYE} />
                    Preview
                  </button>
                  <button type="button" className={btn} onClick={() => downloadOne(it)} disabled={!it.result.has}>
                    <Svg d={ICON_DOWNLOAD} />
                    Download
                  </button>
                  {canShareFiles ? (
                    <button
                      type="button"
                      className={ghost + " min-w-11"}
                      aria-label={"Share " + it.name}
                      onClick={() => shareResults([it])}
                      disabled={!it.result.has}
                    >
                      <Svg d={ICON_SHARE} />
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className={ghost + " min-w-11"}
                    aria-label={"Remove " + it.name}
                    onClick={() => removeItem(it.id)}
                    disabled={busy}
                  >
                    <Svg d={ICON_TRASH} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={primary} onClick={downloadZip} disabled={zipping ? true : doneItems.length === 0}>
              <Svg d={ICON_DOWNLOAD} />
              {zipping ? "Building ZIP..." : "Download all (ZIP)"}
            </button>
            <button type="button" className={btn} onClick={downloadEach} disabled={doneItems.length === 0}>
              <Svg d={ICON_DOWNLOAD} />
              Download each file
            </button>
            {canShareFiles ? (
              <button type="button" className={btn} onClick={() => shareResults(doneItems)} disabled={doneItems.length === 0}>
                <Svg d={ICON_SHARE} />
                Share all
              </button>
            ) : null}
            <button type="button" className={btn} onClick={copyReport} disabled={doneItems.length === 0}>
              <Svg d={ICON_COPY} />
              Copy summary
            </button>
          </div>
        </div>
      ) : null}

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
          <button type="button" className={btn + " flex-1"} onClick={() => openPicker("rs-file")} disabled={busy}>
            <Svg d={ICON_PLUS} />
            Add
          </button>
          {busy ? (
            <button type="button" className={primary + " flex-1"} onClick={cancelResize}>
              Cancel
            </button>
          ) : (
            <button type="button" className={primary + " flex-1"} onClick={runResize} disabled={items.length === 0}>
              <Svg d={ICON_RESIZE} />
              Resize
            </button>
          )}
          <button
            type="button"
            className={btn + " flex-1"}
            onClick={downloadZip}
            disabled={zipping ? true : doneItems.length === 0}
          >
            <Svg d={ICON_DOWNLOAD} />
            ZIP
          </button>
        </div>
      </div>

      <div className="card space-y-2 text-sm">
        <h2 className="text-base font-semibold">What this tool can do, and its limits</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            Resizes up to {MAX_FILES} photos at once. Each can be up to {formatBytes(MAX_FILE_BYTES)}, and the total up to{" "}
            {formatBytes(MAX_TOTAL_BYTES)}.
          </li>
          <li>
            Opens JPG, PNG, WebP, GIF, BMP and AVIF. Animated GIFs keep only the first frame. SVG is not supported, and HEIC only opens in browsers that can read it.
          </li>
          <li>
            Input photos can be up to {MAX_INPUT_PIXELS / 1000000} megapixels, but many phones run out of memory sooner and will show an error instead.
          </li>
          <li>
            The new photo can be up to {MAX_OUT_SIDE} pixels on its longest side.
          </li>
          <li>The size target works with JPG and WebP. It may not be reachable if the pixel size is large, and the page then tells you the closest result.</li>
          <li>Saving as WebP depends on your browser. If it cannot, the tool uses JPG and tells you.</li>
          <li>The ZIP file stores files without extra compression, which is fine because photos are already compressed.</li>
          <li>Photos are never uploaded. Only your size and output settings are remembered on this device.</li>
        </ul>
      </div>
    </div>
  );
}
