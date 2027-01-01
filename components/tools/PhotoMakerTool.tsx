"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ChangeEvent, DragEvent, PointerEvent as ReactPointerEvent, ReactNode } from "react";
import {
  BG_CHOICES,
  COPY_CHOICES,
  DEFAULT_EDIT,
  DPIS,
  GAPS,
  MAX_INPUT_BYTES,
  MM_PER_INCH,
  PAPERS,
  PRESETS,
  SHEET_DPI,
  SHEET_PREVIEW_DPI,
  TARGETS,
  ZOOM_MAX,
  ZOOM_MIN,
  clamp,
  clampDim,
  decodePhoto,
  encodeJpeg,
  ensureFileName,
  fitZoom,
  formatBytes,
  previewDims,
  renderPhoto,
  renderSheet,
  sheetPlan,
  sizeOf,
  toBlobAsync,
  withJpegDpi,
} from "../../lib/photo-engine";
import type { Edit } from "../../lib/photo-engine";

const STORAGE_KEY = "tgp-photo-settings";
const IMAGE_EXTS: string[] = ["jpg", "jpeg", "png", "webp", "gif", "bmp", "avif", "heic", "heif"];

// Values are % of photo height (ry is half the head height).
// Verify each preset against its official rules.
const GUIDES: Record<string, { cy: number; ry: number; eye: number }> = {
  eu: { cy: 48, ry: 36.5, eye: 45 },
  us: { cy: 42, ry: 30, eye: 40 },
  ca: { cy: 46, ry: 24, eye: 44 },
  cn: { cy: 40, ry: 32, eye: 38 },
};

const ICON_COPY = "M9 9h11v11H9z M5 15H4V4h11v1";
const ICON_DOWNLOAD = "M12 3v12 M7 10l5 5 5-5 M4 21h16";
const ICON_SHARE = "M4 12v7h16v-7 M12 16V3 M7 8l5-5 5 5";
const ICON_RESET = "M3 12a9 9 0 1 0 3-6.7 M3 4v5h5";
const ICON_TRASH = "M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13";
const ICON_UPLOAD = "M12 21V9 M7 14l5-5 5 5 M4 3h16";
const ICON_CAMERA = "M4 7h4l2-3h4l2 3h4v12H4z M12 17a4 4 0 1 0 0-8a4 4 0 0 0 0 8z";
const ICON_UNDO = "M9 14L4 9l5-5 M4 9h10a6 6 0 0 1 0 12h-3";
const ICON_REDO = "M15 14l5-5-5-5 M20 9H10a6 6 0 0 0 0 12h3";
const ICON_ROT_L = "M3 12a9 9 0 1 1 3 6.7 M3 20v-5h5";
const ICON_ROT_R = "M21 12a9 9 0 1 0-3 6.7 M21 20v-5h-5";
const ICON_FLIP = "M12 3v18 M8 7L3 12l5 5z M16 7l5 5-5 5z";
const ICON_X = "M6 6l12 12 M18 6L6 18";

const btn =
  "btn-secondary inline-flex min-h-11 items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
const primary =
  "btn-primary inline-flex min-h-11 items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = {
  borderColor: "rgba(34,197,94,0.8)",
  background: "rgba(34,197,94,0.15)",
};

interface Saved {
  presetId: string;
  dpi: number;
  customW: number;
  customH: number;
  customUnit: string;
  target: number;
  guide: boolean;
  paperId: string;
  gap: number;
  copies: number;
  cuts: boolean;
}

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

function Chip(props: { active: boolean; onClick: () => void; children: ReactNode; disabled?: boolean }) {
  return (
    <button
      type="button"
      className="chip min-h-10 disabled:opacity-50 disabled:cursor-not-allowed"
      aria-pressed={props.active}
      disabled={props.disabled}
      style={props.active ? activeStyle : borderStyle}
      onClick={props.onClick}
    >
      {props.children}
    </button>
  );
}

function Stat(props: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-3" style={borderStyle}>
      <div className="text-xs opacity-70">{props.label}</div>
      <div className="text-base font-semibold">{props.value}</div>
    </div>
  );
}

function Slider(props: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (n: number) => void;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1 flex justify-between">
        <span>{props.label}</span>
        <span className="opacity-70">{String(Math.round(props.value * 100) / 100)}</span>
      </span>
      <input
        type="range"
        className="h-8 w-full"
        min={props.min}
        max={props.max}
        step={props.step}
        value={props.value}
        onChange={(e) => props.onChange(Number(e.target.value))}
      />
    </label>
  );
}

function pause(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

async function copyText(text: string): Promise<boolean> {
  let done = false;
  try {
    await navigator.clipboard.writeText(text);
    done = true;
  } catch {
    done = false;
  }
  if (done) return true;
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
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
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export default function PhotoMakerTool() {
  const src = useRef<{ canvas?: HTMLCanvasElement; ref: number[] }>({ ref: [255, 255, 255] });
  const previewRef = useRef<HTMLCanvasElement>(null);
  const sheetCanvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const adjustRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const pickRef = useRef<HTMLInputElement>(null);
  const camRef = useRef<HTMLInputElement>(null);
  const editRef = useRef<Edit>({ ...DEFAULT_EDIT });
  const past = useRef<Edit[]>([]);
  const future = useRef<Edit[]>([]);
  const lastChange = useRef(0);
  const noticeTimer = useRef<number | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const lastDist = useRef(0);
  const openRef = useRef<(f: File) => void>(() => undefined);

  const [presetId, setPresetId] = useState<string>("eu");
  const [dpi, setDpi] = useState<number>(300);
  const [customW, setCustomW] = useState<number>(35);
  const [customH, setCustomH] = useState<number>(45);
  const [customUnit, setCustomUnit] = useState<string>("mm");
  const [target, setTarget] = useState<number>(0);
  const [guide, setGuide] = useState<boolean>(true);
  const [paperId, setPaperId] = useState<string>("4x6");
  const [gap, setGap] = useState<number>(2);
  const [copies, setCopies] = useState<number>(0);
  const [cuts, setCuts] = useState<boolean>(true);
  const [loaded, setLoaded] = useState<boolean>(false);

  const [edit, setEdit] = useState<Edit>({ ...DEFAULT_EDIT });
  const [canUndo, setCanUndo] = useState<boolean>(false);
  const [canRedo, setCanRedo] = useState<boolean>(false);
  const [hasPhoto, setHasPhoto] = useState<boolean>(false);
  const [info, setInfo] = useState({ w: 0, h: 0, name: "" });
  const [tab, setTab] = useState<string>("move");
  const [fileName, setFileName] = useState<string>("passport-photo");
  const [working, setWorking] = useState<string>("");
  const [notice, setNotice] = useState<string>("");
  const [noticeBad, setNoticeBad] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [lastInfo, setLastInfo] = useState<string>("");
  const [dragOver, setDragOver] = useState<boolean>(false);
  const [pickGen, setPickGen] = useState<number>(0);
  const [camGen, setCamGen] = useState<number>(0);
  const [canShareFiles, setCanShareFiles] = useState<boolean>(false);
  const [canCopyImage, setCanCopyImage] = useState<boolean>(false);

  const preset = PRESETS.find((p) => p.id === presetId);
  const isCustom = presetId === "custom";
  const unit = isCustom ? (customUnit === "px" ? "px" : "mm") : preset ? preset.unit : "mm";
  const rawW = isCustom ? (customUnit === "in" ? customW * MM_PER_INCH : customW) : preset ? preset.w : 35;
  const rawH = isCustom ? (customUnit === "in" ? customH * MM_PER_INCH : customH) : preset ? preset.h : 45;
  const sz = sizeOf(clampDim(rawW, unit), clampDim(rawH, unit), unit, dpi);
  const dims = previewDims(sz.pxW, sz.pxH);
  const ratio = sz.pxW / sz.pxH;
  const plan = sheetPlan(paperId, sz.mmW, sz.mmH, gap, copies);
  const sizeLabel =
    unit === "px"
      ? String(sz.pxW) + "x" + String(sz.pxH) + "px"
      : String(Math.round(sz.mmW * 10) / 10) + "x" + String(Math.round(sz.mmH * 10) / 10) + "mm";

  const flash = useCallback((message: string, bad?: boolean) => {
    if (noticeTimer.current !== null) {
      window.clearTimeout(noticeTimer.current);
    }
    setNotice(message);
    setNoticeBad(bad === true);
    noticeTimer.current = window.setTimeout(() => {
      setNotice("");
      noticeTimer.current = null;
    }, 3500);
  }, []);

  useEffect(() => {
    return () => {
      if (noticeTimer.current !== null) {
        window.clearTimeout(noticeTimer.current);
      }
    };
  }, []);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const s = JSON.parse(raw) as Partial<Saved>;
        if (typeof s.presetId === "string" && (s.presetId === "custom" || PRESETS.some((p) => p.id === s.presetId))) setPresetId(s.presetId);
        if (typeof s.dpi === "number" && DPIS.some((d) => d === s.dpi)) setDpi(s.dpi);
        if (typeof s.customW === "number") setCustomW(s.customW);
        if (typeof s.customH === "number") setCustomH(s.customH);
        if (typeof s.customUnit === "string" && ["mm", "in", "px"].includes(s.customUnit)) setCustomUnit(s.customUnit);
        if (typeof s.target === "number" && TARGETS.some((t) => t.kb === s.target)) setTarget(s.target);
        if (typeof s.guide === "boolean") setGuide(s.guide);
        if (typeof s.paperId === "string" && PAPERS.some((p) => p.id === s.paperId)) setPaperId(s.paperId);
        if (typeof s.gap === "number" && GAPS.some((g) => g === s.gap)) setGap(s.gap);
        if (typeof s.copies === "number" && COPY_CHOICES.some((c) => c === s.copies)) setCopies(s.copies);
        if (typeof s.cuts === "boolean") setCuts(s.cuts);
      }
    } catch {
      setLoaded(true);
    }
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    try {
      const data: Saved = { presetId, dpi, customW, customH, customUnit, target, guide, paperId, gap, copies, cuts };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      return undefined;
    }
    return undefined;
  }, [loaded, presetId, dpi, customW, customH, customUnit, target, guide, paperId, gap, copies, cuts]);

  useEffect(() => {
    setCanShareFiles(typeof navigator.share === "function" && typeof navigator.canShare === "function");
    setCanCopyImage(typeof ClipboardItem !== "undefined" && !!navigator.clipboard && typeof navigator.clipboard.write === "function");
    return undefined;
  }, []);

  const syncHistory = useCallback(() => {
    setCanUndo(past.current.length > 0);
    setCanRedo(future.current.length > 0);
  }, []);

  const apply = useCallback(
    (patch: Partial<Edit>) => {
      const now = Date.now();
      const cur = editRef.current;
      if (now - lastChange.current > 700) {
        past.current.push(cur);
        if (past.current.length > 60) past.current.shift();
        future.current = [];
        syncHistory();
      }
      lastChange.current = now;
      const next: Edit = { ...cur, ...patch };
      editRef.current = next;
      setEdit(next);
    },
    [syncHistory]
  );

  const commit = useCallback(
    (patch: Partial<Edit>) => {
      lastChange.current = 0;
      apply(patch);
    },
    [apply]
  );

  function undo() {
    const prev = past.current.pop();
    if (!prev) return;
    future.current.push(editRef.current);
    editRef.current = prev;
    setEdit(prev);
    lastChange.current = 0;
    syncHistory();
  }

  function redo() {
    const next = future.current.pop();
    if (!next) return;
    past.current.push(editRef.current);
    editRef.current = next;
    setEdit(next);
    lastChange.current = 0;
    syncHistory();
  }

  useEffect(() => {
    if (!hasPhoto) return undefined;
    const id = window.requestAnimationFrame(() => {
      const s = src.current.canvas;
      const pc = previewRef.current;
      if (!s) return;
      if (!pc) return;
      renderPhoto(s, edit, dims.w, dims.h, src.current.ref, pc);
      const sc = sheetCanvasRef.current;
      if (sc) {
        const pl = sheetPlan(paperId, sz.mmW, sz.mmH, gap, copies);
        renderSheet(
          { photo: pc, layout: pl.layout, count: pl.count, wMm: sz.mmW, hMm: sz.mmH, gap, cuts, dpi: SHEET_PREVIEW_DPI },
          sc
        );
      }
    });
    return () => window.cancelAnimationFrame(id);
  }, [hasPhoto, edit, dims.w, dims.h, paperId, gap, copies, cuts, sz.mmW, sz.mmH]);

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return undefined;
    const handler = (ev: WheelEvent) => {
      ev.preventDefault();
      const cur = editRef.current;
      apply({ zoom: clamp(cur.zoom * (ev.deltaY < 0 ? 1.06 : 1 / 1.06), ZOOM_MIN, ZOOM_MAX) });
    };
    el.addEventListener("wheel", handler, { passive: false });
    return () => el.removeEventListener("wheel", handler);
  }, [hasPhoto, apply]);

  async function openFile(file: File) {
    setError("");
    const ext = (file.name.split(".").pop() ?? "").toLowerCase();
    const okType = file.type.startsWith("image/") ? true : IMAGE_EXTS.includes(ext);
    if (!okType) {
      setError("That file is not a photo. Choose a JPG, PNG or WebP picture.");
      return;
    }
    if (file.size > MAX_INPUT_BYTES) {
      setError("That photo is bigger than 50 MB. Choose a smaller one.");
      return;
    }
    setWorking("Opening your photo...");
    let buf: ArrayBuffer;
    try {
      buf = await file.arrayBuffer();
    } catch {
      setWorking("");
      setError("This browser could not read that photo. Tap Choose photo again, or refresh the page.");
      return;
    }
    try {
      const res = await decodePhoto(buf, file.type);
      src.current.canvas = res.canvas;
      src.current.ref = res.ref;
      editRef.current = { ...DEFAULT_EDIT };
      past.current = [];
      future.current = [];
      lastChange.current = 0;
      setEdit({ ...DEFAULT_EDIT });
      setCanUndo(false);
      setCanRedo(false);
      setInfo({ w: res.origW, h: res.origH, name: file.name });
      setHasPhoto(true);
      setTab("move");
      setLastInfo("");
      window.setTimeout(() => {
        if (adjustRef.current) adjustRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 150);
      flash("Photo ready. Drag it to position, or pinch to zoom.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      setError(
        msg === "too-large"
          ? "That photo has too many pixels for this browser. Use a smaller version."
          : "This browser could not open that photo. HEIC or HEIF files are not supported everywhere. Take a new photo, or save it as JPG or PNG, then try again."
      );
    }
    setWorking("");
  }

  openRef.current = (f: File) => {
    void openFile(f);
  };

  useEffect(() => {
    const onPaste = (ev: ClipboardEvent) => {
      const files = ev.clipboardData ? ev.clipboardData.files : undefined;
      const f = files && files.length > 0 ? files[0] : undefined;
      if (f && f.type.startsWith("image/")) openRef.current(f);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);

  function onPick(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files ? e.target.files[0] : undefined;
    if (f) void openFile(f);
    setPickGen((g) => g + 1);
  }

  function onCam(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files ? e.target.files[0] : undefined;
    if (f) void openFile(f);
    setCamGen((g) => g + 1);
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files ? e.dataTransfer.files[0] : undefined;
    if (f) void openFile(f);
  }

  function removePhoto() {
    src.current.canvas = undefined;
    setHasPhoto(false);
    setInfo({ w: 0, h: 0, name: "" });
    setLastInfo("");
    editRef.current = { ...DEFAULT_EDIT };
    setEdit({ ...DEFAULT_EDIT });
    past.current = [];
    future.current = [];
    syncHistory();
  }

  function choosePreset(id: string) {
    setPresetId(id);
    if (hasPhoto) commit({ zoom: 1, offX: 0, offY: 0 });
  }

  function pinchDistance(): number {
    const pts = Array.from(pointers.current.values());
    const a = pts[0];
    const b = pts[1];
    if (!a) return 0;
    if (!b) return 0;
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function onDown(e: ReactPointerEvent<HTMLDivElement>) {
    if (!hasPhoto) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      lastDist.current = 0;
    }
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    lastChange.current = 0;
    if (pointers.current.size === 2) lastDist.current = pinchDistance();
  }

  function onMove(e: ReactPointerEvent<HTMLDivElement>) {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const rect = e.currentTarget.getBoundingClientRect();
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const cur = editRef.current;
    if (pointers.current.size === 1) {
      apply({
        offX: clamp(cur.offX + (e.clientX - prev.x) / rect.width, -1.5, 1.5),
        offY: clamp(cur.offY + (e.clientY - prev.y) / rect.height, -1.5, 1.5),
      });
    } else if (pointers.current.size === 2) {
      const dist = pinchDistance();
      if (lastDist.current > 0 && dist > 0) {
        apply({ zoom: clamp((cur.zoom * dist) / lastDist.current, ZOOM_MIN, ZOOM_MAX) });
      }
      lastDist.current = dist;
    }
  }

  function onUp(e: ReactPointerEvent<HTMLDivElement>) {
    pointers.current.delete(e.pointerId);
    lastDist.current = 0;
  }

  function zoomBy(f: number) {
    commit({ zoom: clamp(editRef.current.zoom * f, ZOOM_MIN, ZOOM_MAX) });
  }

  function fitWhole() {
    const s = src.current.canvas;
    if (!s) return;
    commit({ zoom: fitZoom(s.width, s.height, editRef.current.quarter, sz.pxW, sz.pxH), offX: 0, offY: 0 });
  }

  function nudge(dx: number, dy: number) {
    const cur = editRef.current;
    apply({ offX: clamp(cur.offX + dx, -1.5, 1.5), offY: clamp(cur.offY + dy, -1.5, 1.5) });
  }

  function renderFinal(): HTMLCanvasElement {
    const s = src.current.canvas;
    if (!s) return document.createElement("canvas");
    return renderPhoto(s, editRef.current, sz.pxW, sz.pxH, src.current.ref);
  }

  async function downloadJpg() {
    if (!hasPhoto) return;
    if (working.length > 0) return;
    setWorking("Preparing your photo...");
    try {
      await pause(30);
      const res = await encodeJpeg(renderFinal(), target * 1024, sz.dpi, unit !== "px");
      saveBlob(ensureFileName(fileName, "jpg", "passport-photo"), res.blob);
      const line =
        formatBytes(res.blob.size) + ", " + res.w + " × " + res.h + " px, JPG quality " + Math.round(res.quality * 100) + "%";
      setLastInfo(line);
      if (target > 0 && !res.underTarget) {
        flash("Saved, but it could not get under " + target + " KB. Choose a bigger limit or a smaller size.", true);
      } else if (res.scaled) {
        flash("Saved. The picture was made a little smaller to fit the file size limit.");
      } else {
        flash("Saved. " + line);
      }
    } catch {
      setError("Could not create the file. Try a smaller size or lower resolution, then try again.");
    }
    setWorking("");
  }

  async function downloadPng() {
    if (!hasPhoto) return;
    if (working.length > 0) return;
    setWorking("Preparing your photo...");
    try {
      await pause(30);
      const blob = await toBlobAsync(renderFinal(), "image/png", 1);
      saveBlob(ensureFileName(fileName, "png", "passport-photo"), blob);
      setLastInfo(formatBytes(blob.size) + ", " + sz.pxW + " × " + sz.pxH + " px, PNG");
      flash("PNG saved.");
    } catch {
      setError("Could not create the PNG. Try a smaller size, then try again.");
    }
    setWorking("");
  }

  async function copyImage() {
    if (!hasPhoto) return;
    try {
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": toBlobAsync(renderFinal(), "image/png", 1) }),
      ]);
      flash("Photo copied. Paste it into a chat or document.");
    } catch {
      flash("Could not copy the image here. Use Download.", true);
    }
  }

  async function sharePhoto() {
    if (!hasPhoto) return;
    try {
      const res = await encodeJpeg(renderFinal(), target * 1024, sz.dpi, unit !== "px");
      if (target > 0 && !res.underTarget) {
        flash("Could not get under " + target + " KB. Choose a bigger limit or a smaller size.", true);
        return;
      }
      const file = new File([res.blob], ensureFileName(fileName, "jpg", "passport-photo"), { type: "image/jpeg" });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: "Passport photo" });
      } else {
        flash("Sharing this file is not supported here. Use Download.", true);
      }
    } catch (err) {
      const name = (err as { name?: string }).name ?? "";
      if (name !== "AbortError") flash("Could not share. Use Download instead.", true);
    }
  }

  async function copyInfo() {
    const text =
      "Size: " + sizeLabel +
      "\nPixels: " + sz.pxW + " × " + sz.pxH +
      "\nResolution: " + Math.round(sz.dpi) + " dpi" +
      (lastInfo.length > 0 ? "\nLast file: " + lastInfo : "");
    const ok = await copyText(text);
    flash(ok ? "Info copied." : "Could not copy.", !ok);
  }

  async function makeSheetBlob(kind: string): Promise<Blob> {
    const pl = sheetPlan(paperId, sz.mmW, sz.mmH, gap, copies);
    const photo = renderFinal();
    const canvas = renderSheet({
      photo,
      layout: pl.layout,
      count: pl.count,
      wMm: sz.mmW,
      hMm: sz.mmH,
      gap,
      cuts,
      dpi: SHEET_DPI,
    });
    if (kind === "png") return toBlobAsync(canvas, "image/png", 1);
    const blob = await toBlobAsync(canvas, "image/jpeg", 0.95);
    return withJpegDpi(blob, SHEET_DPI);
  }

  async function downloadSheet(kind: string) {
    if (!hasPhoto) return;
    if (working.length > 0) return;
    if (plan.count <= 0) {
      flash("This photo is larger than the paper. Choose bigger paper or a smaller size.", true);
      return;
    }
    setWorking("Building your print sheet...");
    try {
      await pause(30);
      const blob = await makeSheetBlob(kind);
      saveBlob(ensureFileName(fileName + "-sheet-" + plan.paper.id, kind === "png" ? "png" : "jpg", "photo-sheet"), blob);
      flash("Sheet saved. Print it at actual size, not fit to page.");
    } catch {
      setError("Could not create the sheet. Try fewer copies or smaller paper, then try again.");
    }
    setWorking("");
  }

  async function shareSheet() {
    if (!hasPhoto) return;
    if (plan.count <= 0) return;
    try {
      const blob = await makeSheetBlob("jpg");
      const file = new File([blob], ensureFileName(fileName + "-sheet", "jpg", "photo-sheet"), { type: "image/jpeg" });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: "Photo print sheet" });
      } else {
        flash("Sharing this file is not supported here. Use Download.", true);
      }
    } catch (err) {
      const name = (err as { name?: string }).name ?? "";
      if (name !== "AbortError") flash("Could not share. Use Download instead.", true);
    }
  }

  function goSheet() {
    if (sheetRef.current) sheetRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const g = GUIDES[presetId] ?? { cy: 46, ry: 33, eye: 40 };
  const faceRx = clamp((g.ry * 0.67 * sz.pxH) / sz.pxW, 16, 44);
  const busy = working.length > 0;

  return (
    <div className="space-y-4">
      <section className="card space-y-4">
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
          <p className="mb-3 text-sm opacity-80">
            {hasPhoto
              ? "Loaded: " + info.name + " (" + info.w + " × " + info.h + " px)"
              : "Take a new photo, pick one from your phone, drop it here, or paste it."}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" className={primary} disabled={busy} onClick={() => camRef.current?.click()}>
              <Svg d={ICON_CAMERA} /> Take photo
            </button>
            <button type="button" className={btn} disabled={busy} onClick={() => pickRef.current?.click()}>
              <Svg d={ICON_UPLOAD} /> Choose photo
            </button>
            {hasPhoto ? (
              <button type="button" className={btn} disabled={busy} onClick={removePhoto}>
                <Svg d={ICON_TRASH} /> Remove photo
              </button>
            ) : null}
          </div>
          <input key={"pick" + pickGen} ref={pickRef} type="file" accept="image/*" className="hidden" onChange={onPick} />
          <input key={"cam" + camGen} ref={camRef} type="file" accept="image/*" capture="user" className="hidden" onChange={onCam} />
        </div>
        {working.length > 0 ? (
          <p role="status" aria-live="polite" className="text-sm opacity-80">{working}</p>
        ) : null}
        {error.length > 0 ? (
          <div className="rounded-lg border p-3 text-sm" style={{ borderColor: "rgba(220,38,38,0.6)" }}>
            <p className="text-red-600">{error}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className={btn} onClick={() => setError("")}>
                <Svg d={ICON_X} /> Dismiss
              </button>
              <button type="button" className={btn} onClick={() => pickRef.current?.click()}>
                <Svg d={ICON_UPLOAD} /> Choose photo again
              </button>
              <button type="button" className={btn} onClick={() => window.location.reload()}>
                <Svg d={ICON_RESET} /> Refresh page
              </button>
            </div>
          </div>
        ) : null}
      </section>

      <section className="card space-y-4">
        <h2 className="text-lg font-semibold">2. Pick the photo size</h2>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <Chip key={p.id} active={presetId === p.id} onClick={() => choosePreset(p.id)}>
              {p.label}
            </Chip>
          ))}
          <Chip active={isCustom} onClick={() => choosePreset("custom")}>Custom size</Chip>
        </div>
        {isCustom ? (
          <div className="flex flex-wrap items-end gap-3">
            <label className="text-sm">
              Width
              <input
                className="input mt-1 w-28"
                type="number"
                inputMode="decimal"
                min={1}
                value={customW === 0 ? "" : customW}
                onChange={(e) => setCustomW(Number.isFinite(Number(e.target.value)) ? Number(e.target.value) : 0)}
              />
            </label>
            <label className="text-sm">
              Height
              <input
                className="input mt-1 w-28"
                type="number"
                inputMode="decimal"
                min={1}
                value={customH === 0 ? "" : customH}
                onChange={(e) => setCustomH(Number.isFinite(Number(e.target.value)) ? Number(e.target.value) : 0)}
              />
            </label>
            <div className="flex gap-2">
              {["mm", "in", "px"].map((u) => (
                <Chip key={u} active={customUnit === u} onClick={() => setCustomUnit(u)}>{u}</Chip>
              ))}
            </div>
          </div>
        ) : null}
        {unit === "px" ? (
          <p className="text-xs opacity-70">Pixel sizes are exact. The print size assumes 300 dpi.</p>
        ) : (
          <div>
            <p className="mb-1 text-sm font-medium">Print quality</p>
            <div className="flex flex-wrap gap-2">
              {DPIS.map((d) => (
                <Chip key={d} active={dpi === d} onClick={() => setDpi(d)}>{d + " dpi"}</Chip>
              ))}
            </div>
          </div>
        )}
        <div className="grid grid-cols-3 gap-2">
          <Stat label="Pixels" value={sz.pxW + " × " + sz.pxH} />
          <Stat label="Print size" value={sz.mmW.toFixed(1) + " × " + sz.mmH.toFixed(1) + " mm"} />
          <Stat label="Resolution" value={Math.round(sz.dpi) + " dpi"} />
        </div>
        {sz.capped ? (
          <p className="text-xs opacity-70">The resolution was lowered a little so it fits your device memory.</p>
        ) : null}
      </section>

      {hasPhoto ? (
        <section ref={adjustRef} className="card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">3. Position and polish</h2>
            <div className="flex gap-2">
              <button type="button" className={btn} disabled={!canUndo} onClick={undo} aria-label="Undo">
                <Svg d={ICON_UNDO} /> Undo
              </button>
              <button type="button" className={btn} disabled={!canRedo} onClick={redo} aria-label="Redo">
                <Svg d={ICON_REDO} /> Redo
              </button>
            </div>
          </div>

          <div
            ref={frameRef}
            className="relative mx-auto select-none overflow-hidden rounded-lg border"
            style={{
              ...borderStyle,
              aspectRatio: sz.pxW + " / " + sz.pxH,
              width: "min(100%, calc(60vh * " + ratio.toFixed(4) + "))",
              touchAction: "none",
              cursor: "grab",
              background: "#ffffff",
            }}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
          >
            <canvas ref={previewRef} className="block h-full w-full" />
            {guide ? (
              <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
                <ellipse
                  cx="50%"
                  cy={g.cy + "%"}
                  rx={faceRx + "%"}
                  ry={g.ry + "%"}
                  fill="none"
                  stroke="rgba(34,197,94,0.95)"
                  strokeWidth="2"
                  strokeDasharray="6 4"
                />
                <line
                  x1="0"
                  y1={g.eye + "%"}
                  x2="100%"
                  y2={g.eye + "%"}
                  stroke="rgba(59,130,246,0.9)"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                />
                <line x1="50%" y1="0" x2="50%" y2="100%" stroke="rgba(255,255,255,0.7)" strokeWidth="1" strokeDasharray="3 5" />
              </svg>
            ) : null}
          </div>
          <p className="text-center text-xs opacity-70">
            Drag to move, pinch (or use the slider) to zoom. Put the face inside the green oval and the eyes near the blue line. The guide is approximate, so check your country rules.
          </p>

          <div className="flex flex-wrap gap-2">
            <Chip active={tab === "move"} onClick={() => setTab("move")}>Move and size</Chip>
            <Chip active={tab === "look"} onClick={() => setTab("look")}>Light and colour</Chip>
            <Chip active={tab === "bg"} onClick={() => setTab("bg")}>Background</Chip>
          </div>

          {tab === "move" ? (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <button type="button" className={btn} onClick={() => zoomBy(1 / 1.1)}>Zoom out</button>
                <button type="button" className={btn} onClick={() => zoomBy(1.1)}>Zoom in</button>
                <button type="button" className={btn} onClick={fitWhole}>Fit whole photo</button>
                <button type="button" className={btn} onClick={() => commit({ zoom: 1, offX: 0, offY: 0 })}>Fill frame</button>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={btn} aria-label="Move up" onClick={() => nudge(0, -0.01)}>↑ Up</button>
                <button type="button" className={btn} aria-label="Move down" onClick={() => nudge(0, 0.01)}>↓ Down</button>
                <button type="button" className={btn} aria-label="Move left" onClick={() => nudge(-0.01, 0)}>← Left</button>
                <button type="button" className={btn} aria-label="Move right" onClick={() => nudge(0.01, 0)}>→ Right</button>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={btn} onClick={() => commit({ quarter: (editRef.current.quarter + 3) % 4 })}>
                  <Svg d={ICON_ROT_L} /> Rotate left
                </button>
                <button type="button" className={btn} onClick={() => commit({ quarter: (editRef.current.quarter + 1) % 4 })}>
                  <Svg d={ICON_ROT_R} /> Rotate right
                </button>
                <button type="button" className={btn} onClick={() => commit({ flip: !editRef.current.flip })}>
                  <Svg d={ICON_FLIP} /> Flip
                </button>
              </div>
              <Slider label="Zoom" value={edit.zoom} min={ZOOM_MIN} max={ZOOM_MAX} step={0.01} onChange={(n) => apply({ zoom: n })} />
              <Slider label="Straighten (degrees)" value={edit.tilt} min={-15} max={15} step={0.5} onChange={(n) => apply({ tilt: n })} />
              <label className="inline-flex min-h-10 items-center gap-2 text-sm">
                <input type="checkbox" checked={guide} onChange={(e) => setGuide(e.target.checked)} />
                Show face guide
              </label>
            </div>
          ) : null}

          {tab === "look" ? (
            <div className="space-y-4">
              <Slider label="Brightness" value={edit.bright} min={-50} max={50} step={1} onChange={(n) => apply({ bright: n })} />
              <Slider label="Contrast" value={edit.contrast} min={-50} max={50} step={1} onChange={(n) => apply({ contrast: n })} />
              <Slider label="Colour strength" value={edit.sat} min={-100} max={100} step={1} onChange={(n) => apply({ sat: n })} />
              <button type="button" className={btn} onClick={() => commit({ bright: 0, contrast: 0, sat: 0 })}>
                <Svg d={ICON_RESET} /> Reset light and colour
              </button>
            </div>
          ) : null}

          {tab === "bg" ? (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <Chip active={edit.bgMode === "keep"} onClick={() => commit({ bgMode: "keep" })}>Keep my background</Chip>
                {BG_CHOICES.map((c) => (
                  <Chip
                    key={c.id}
                    active={edit.bgMode === "replace" && edit.bgColor === c.hex}
                    onClick={() => commit({ bgMode: "replace", bgColor: c.hex })}
                  >
                    {c.label}
                  </Chip>
                ))}
              </div>
              <label className="inline-flex min-h-10 items-center gap-2 text-sm">
                Custom colour
                <input
                  type="color"
                  value={edit.bgColor}
                  onChange={(e) => apply({ bgMode: "replace", bgColor: e.target.value })}
                  aria-label="Custom background colour"
                />
              </label>
              {edit.bgMode === "replace" ? (
                <Slider label="Background match (lower keeps more of you)" value={edit.tol} min={10} max={120} step={1} onChange={(n) => apply({ tol: n })} />
              ) : null}
              <p className="text-xs opacity-70">
                This swaps a plain wall for a new colour using colour matching, not AI. It works best with an even, plain background. If it eats into hair or a similar-coloured shirt, lower the match slider or retake the photo in front of a plain wall.
              </p>
            </div>
          ) : null}

          <div>
            <button type="button" className={btn} onClick={() => commit({ ...DEFAULT_EDIT })}>
              <Svg d={ICON_RESET} /> Reset everything
            </button>
          </div>
        </section>
      ) : null}

      {hasPhoto ? (
        <section className="card space-y-4">
          <h2 className="text-lg font-semibold">4. Save your photo</h2>
          {edit.bgMode === "replace" || edit.bright || edit.contrast || edit.sat || edit.flip ? (
            <p role="note" className="rounded-lg border border-amber-500 p-3 text-sm">
              You changed the background, light or colour, or mirrored the photo. Some
              passport offices reject digitally altered photos. Check the official rules,
              or retake the photo against a plain wall.
            </p>
          ) : null}
          <div>
            <p className="mb-1 text-sm font-medium">File size for online forms</p>
            <div className="flex flex-wrap gap-2">
              {TARGETS.map((t) => (
                <Chip key={t.kb} active={target === t.kb} onClick={() => setTarget(t.kb)}>{t.label}</Chip>
              ))}
            </div>
            <p className="mt-1 text-xs opacity-70">
              {unit === "px"
                ? "With a limit, only the quality is lowered, so your pixel size stays exact."
                : "With a limit, quality is lowered as little as possible. If that is not enough, the picture is made slightly smaller."}
            </p>
          </div>
          <label className="block text-sm">
            File name
            <input className="input mt-1" value={fileName} onChange={(e) => setFileName(e.target.value)} />
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={primary} disabled={busy} onClick={() => void downloadJpg()}>
              <Svg d={ICON_DOWNLOAD} /> Download JPG
            </button>
            <button type="button" className={btn} disabled={busy} onClick={() => void downloadPng()}>
              <Svg d={ICON_DOWNLOAD} /> Download PNG
            </button>
            {canCopyImage ? (
              <button type="button" className={btn} disabled={busy} onClick={() => void copyImage()}>
                <Svg d={ICON_COPY} /> Copy image
              </button>
            ) : null}
            {canShareFiles ? (
              <button type="button" className={btn} disabled={busy} onClick={() => void sharePhoto()}>
                <Svg d={ICON_SHARE} /> Share
              </button>
            ) : null}
            <button type="button" className={btn} onClick={() => void copyInfo()}>
              <Svg d={ICON_COPY} /> Copy info
            </button>
          </div>
          {lastInfo.length > 0 ? <p className="text-sm opacity-80">Last file: {lastInfo}</p> : null}
        </section>
      ) : null}

      {hasPhoto ? (
        <section ref={sheetRef} className="card space-y-4">
          <h2 className="text-lg font-semibold">5. Print sheet (many copies on one page)</h2>
          <div>
            <p className="mb-1 text-sm font-medium">Paper</p>
            <div className="flex flex-wrap gap-2">
              {PAPERS.map((p) => (
                <Chip key={p.id} active={paperId === p.id} onClick={() => setPaperId(p.id)}>{p.label}</Chip>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-1 text-sm font-medium">Copies</p>
            <div className="flex flex-wrap gap-2">
              {COPY_CHOICES.map((c) => (
                <Chip key={c} active={copies === c} onClick={() => setCopies(c)}>{c === 0 ? "Fill page" : String(c)}</Chip>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-1 text-sm font-medium">Space between photos</p>
            <div className="flex flex-wrap gap-2">
              {GAPS.map((g) => (
                <Chip key={g} active={gap === g} onClick={() => setGap(g)}>{g + " mm"}</Chip>
              ))}
            </div>
          </div>
          <label className="inline-flex min-h-10 items-center gap-2 text-sm">
            <input type="checkbox" checked={cuts} onChange={(e) => setCuts(e.target.checked)} />
            Thin cutting lines
          </label>
          <p className="text-sm opacity-80">
            {plan.layout.total > 0
              ? "This paper holds up to " + plan.layout.total + " photos. Your sheet has " + plan.count + "."
              : "This photo is larger than the paper. Choose bigger paper or a smaller size."}
          </p>
          <canvas
            ref={sheetCanvasRef}
            className="mx-auto block h-auto w-full rounded-lg border"
            style={{ ...borderStyle, maxWidth: 420 }}
          />
          <div className="flex flex-wrap gap-2">
            <button type="button" className={primary} disabled={busy} onClick={() => void downloadSheet("jpg")}>
              <Svg d={ICON_DOWNLOAD} /> Download sheet JPG
            </button>
            <button type="button" className={btn} disabled={busy} onClick={() => void downloadSheet("png")}>
              <Svg d={ICON_DOWNLOAD} /> Download sheet PNG
            </button>
            {canShareFiles ? (
              <button type="button" className={btn} disabled={busy} onClick={() => void shareSheet()}>
                <Svg d={ICON_SHARE} /> Share sheet
              </button>
            ) : null}
          </div>
          <p className="text-xs opacity-70">
            Print at 100% or actual size. Do not choose fit to page, or the photos will change size. Use the JPG
            sheet for printing: the PNG has no DPI setting and may print at the wrong size.
          </p>
        </section>
      ) : null}

      {notice.length > 0 ? (
        <p role="status" aria-live="polite" className={noticeBad ? "text-sm text-red-600" : "text-sm text-green-600"}>
          {notice}
        </p>
      ) : null}

      <section className="card space-y-2 text-sm">
        <h2 className="text-lg font-semibold">What this tool can do, and its limits</h2>
        <ul className="list-disc space-y-1 pl-5 opacity-90">
          <li>It crops and sizes your photo, but it cannot promise that an embassy or office accepts it. Always check the official rules for your country.</li>
          <li>It does not detect faces. Use the guide and the zoom to place your head yourself.</li>
          <li>Background colour change is colour matching, not AI. It works best with a plain, evenly lit wall.</li>
          <li>A file size limit lowers JPG quality first. For mm and inch sizes it may then reduce the picture size; pixel sizes stay exact. Very small limits give softer photos.</li>
          <li>Photos up to 50 MB open. Very large photos are worked on at up to 4096 px on the long side, which is plenty for passport sizes.</li>
          <li>HEIC or HEIF photos may not open in some browsers. Save a JPG or PNG copy if that happens.</li>
          <li>The JPG carries its print resolution. PNG files do not.</li>
          <li>Your photo stays on your device. Nothing is uploaded, nothing is watermarked and no account is needed.</li>
        </ul>
      </section>

      {hasPhoto ? (
        <div
          className="sticky bottom-0 z-10 flex gap-2 rounded-xl border p-2"
          style={{ ...borderStyle, background: "rgba(128,128,128,0.2)", backdropFilter: "blur(10px)" }}
        >
          <button type="button" className={primary + " flex-1"} disabled={busy} onClick={() => void downloadJpg()}>
            <Svg d={ICON_DOWNLOAD} /> Download photo
          </button>
          <button type="button" className={btn + " flex-1"} onClick={goSheet}>
            Print sheet
          </button>
        </div>
      ) : null}
    </div>
  );
}
