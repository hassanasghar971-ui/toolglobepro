"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  DEFAULT_SETTINGS,
  MAX_FILES,
  MAX_FILE_BYTES,
  MAX_LOGO_BYTES,
  MAX_TOTAL_BYTES,
  PRESETS,
  PREVIEW_SIDE,
  baseName,
  buildMark,
  buildZip,
  clamp,
  drawWatermarked,
  fmtLabel,
  isSupportedImage,
  loadImage,
  planOutput,
  readFileBytes,
  renderBlob,
  sanitizeSettings,
  uniqueName,
} from "../../lib/watermark-engine";

const STORAGE_KEY = "tgp-watermark-settings";

const COLORS = ["#ffffff", "#000000", "#facc15", "#ef4444", "#3b82f6"] as const;

const SPOTS = [
  { code: "tl", arrow: "\u2196", label: "Top left" },
  { code: "tc", arrow: "\u2191", label: "Top centre" },
  { code: "tr", arrow: "\u2197", label: "Top right" },
  { code: "ml", arrow: "\u2190", label: "Middle left" },
  { code: "mc", arrow: "\u2022", label: "Centre" },
  { code: "mr", arrow: "\u2192", label: "Middle right" },
  { code: "bl", arrow: "\u2199", label: "Bottom left" },
  { code: "bc", arrow: "\u2193", label: "Bottom centre" },
  { code: "br", arrow: "\u2198", label: "Bottom right" },
] as const;

const FONT_OPTIONS = [
  { id: "sans", label: "Clean" },
  { id: "serif", label: "Serif" },
  { id: "mono", label: "Typewriter" },
  { id: "hand", label: "Handwriting" },
] as const;

const FORMATS = [
  { id: "same", label: "Same as photo" },
  { id: "jpg", label: "JPG" },
  { id: "png", label: "PNG" },
  { id: "webp", label: "WebP" },
] as const;

const ICON_UPLOAD = "M12 16V4m0 0l-4 4m4-4l4 4M4 20h16";
const ICON_DOWNLOAD = "M12 4v12m0 0l-4-4m4 4l4-4M4 20h16";
const ICON_COPY = "M9 9h10v10H9zM5 15V5h10";
const ICON_SHARE = "M4 12v7h16v-7M12 3v12m0-12l-4 4m4-4l4 4";
const ICON_RESET = "M4 4v6h6M20 20v-6h-6M5 14a8 8 0 0 0 14 3M19 10A8 8 0 0 0 5 7";
const ICON_CAMERA = "M4 8h3l2-3h6l2 3h3v11H4zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z";
const ICON_PASTE = "M9 4h6v3H9zM7 6H5v14h14V6h-2";
const ICON_TRASH = "M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13";
const ICON_STAMP = "M12 3l2.5 5 5.5.8-4 3.9.9 5.5L12 15.6 7.1 18.2 8 12.7 4 8.8 9.5 8z";
const ICON_STOP = "M6 6h12v12H6z";

const btn = "btn-secondary inline-flex min-h-11 items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
const primary = "btn-primary inline-flex min-h-11 items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
const ghost = "btn-ghost inline-flex min-h-11 items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };

type Item = {
  id: number;
  file: File;
  name: string;
  size: number;
  status: string;
  outBlob?: Blob;
  outName?: string;
  outSize?: number;
  outW?: number;
  outH?: number;
  error?: string;
};

type PtrEvent = {
  clientX: number;
  clientY: number;
  pointerId: number;
  currentTarget: Element;
};

function Svg(props: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={props.d} />
    </svg>
  );
}

function Chip(props: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className="chip min-h-11" aria-pressed={props.on} onClick={props.onClick} style={props.on ? activeStyle : borderStyle}>
      {props.children}
    </button>
  );
}

function Slider(props: { label: string; value: number; min: number; max: number; step: number; suffix: string; disabled?: boolean; onChange: (v: number) => void }) {
  return (
    <label className="block text-sm">
      <span className="flex items-center justify-between">
        <span>{props.label}</span>
        <span className="font-medium">
          {props.value}
          {props.suffix}
        </span>
      </span>
      <input
        type="range"
        className="mt-1 h-8 w-full"
        min={props.min}
        max={props.max}
        step={props.step}
        value={props.value}
        disabled={props.disabled}
        aria-label={props.label}
        onChange={(e) => props.onChange(Number(e.target.value))}
      />
    </label>
  );
}

function formatBytes(n: number) {
  if (n < 1024) return n + " B";
  if (n < 1024 * 1024) return (n / 1024).toFixed(0) + " KB";
  if (n < 1024 * 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + " MB";
  return (n / (1024 * 1024 * 1024)).toFixed(2) + " GB";
}

function pause(ms: number) {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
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

function saveBlob(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}

function messageFor(code: string) {
  if (code === "pixels") return "This photo is over 100 megapixels, too big for a phone to open safely.";
  if (code === "decode") return "This browser could not open the photo. HEIC and unusual files may need converting first.";
  if (code === "encode") return "The browser could not save this photo. Try JPG or PNG as the output.";
  return "Something went wrong with this photo. Try again or pick another output format.";
}

export default function WatermarkTool() {
  const [s, setS] = useState(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);
  const [items, setItems] = useState([] as Item[]);
  const [previewId, setPreviewId] = useState(0);
  const [previewDims, setPreviewDims] = useState({ w: 0, h: 0 });
  const [previewTick, setPreviewTick] = useState(0);
  const [previewBad, setPreviewBad] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const [dragMode, setDragMode] = useState(false);
  const [working, setWorking] = useState(false);
  const [reading, setReading] = useState(false);
  const [doneCount, setDoneCount] = useState(0);
  const [ranSig, setRanSig] = useState("");
  const [logoName, setLogoName] = useState("");
  const [note, setNote] = useState("");
  const [noteBad, setNoteBad] = useState(false);
  const [readFail, setReadFail] = useState(false);
  const [inputKey, setInputKey] = useState(0);
  const [canPaste, setCanPaste] = useState(false);
  const [canShareFiles, setCanShareFiles] = useState(false);
  const [zipBusy, setZipBusy] = useState(false);
  const [dropping, setDropping] = useState(false);

  const canvasRef = useRef(null as unknown as HTMLCanvasElement);
  const editorRef = useRef(null as unknown as HTMLDivElement);
  const previewImgRef = useRef(null as unknown as HTMLImageElement);
  const logoRef = useRef(null as unknown as HTMLImageElement);
  const photoRef = useRef(null as unknown as HTMLInputElement);
  const cameraRef = useRef(null as unknown as HTMLInputElement);
  const logoInputRef = useRef(null as unknown as HTMLInputElement);
  const cancelRef = useRef(false);
  const idRef = useRef(0);
  const itemsRef = useRef([] as Item[]);
  const draggingRef = useRef(false);
  const noteTimer = useRef(0);
  const addRef = useRef(null as unknown as (list: File[]) => void);

  itemsRef.current = items;

  const hasLogo = logoName !== "";
  const sig = JSON.stringify(s) + "#" + logoName;
  const stale = ranSig !== "" && ranSig !== sig;
  const doneItems = items.filter((it) => it.status === "done" && it.outBlob !== undefined);

  function flash(msg: string, bad?: boolean) {
    setNote(msg);
    setNoteBad(bad === true);
    window.clearTimeout(noteTimer.current);
    noteTimer.current = window.setTimeout(() => setNote(""), 4500);
  }

  useEffect(() => {
    setCanPaste(typeof navigator.clipboard !== "undefined" && typeof navigator.clipboard.read === "function");
    setCanShareFiles(typeof navigator.share === "function" && typeof navigator.canShare === "function");
    return undefined;
  }, []);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setS(sanitizeSettings(JSON.parse(raw)));
    } catch {
    }
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
    } catch {
    }
    return undefined;
  }, [s, loaded]);

  useEffect(() => {
    function onPaste(e: ClipboardEvent) {
      const cd = e.clipboardData;
      if (!cd) return;
      const files = [] as File[];
      for (let i = 0; i < cd.files.length; i++) {
        const f = cd.files[i];
        if (f) files.push(f);
      }
      if (files.length > 0) addRef.current(files);
    }
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);

  useEffect(() => {
    return () => {
      cancelRef.current = true;
      window.clearTimeout(noteTimer.current);
    };
  }, []);

  useEffect(() => {
    const exists = items.some((i) => i.id === previewId);
    if (exists) return undefined;
    const first = items[0];
    setPreviewId(first ? first.id : 0);
    return undefined;
  }, [items, previewId]);

  const previewFile = useMemo(() => {
    const it = items.find((i) => i.id === previewId);
    return it ? it.file : undefined;
  }, [items, previewId]);

  useEffect(() => {
    if (!previewFile) {
      previewImgRef.current = null as unknown as HTMLImageElement;
      setPreviewDims({ w: 0, h: 0 });
      return undefined;
    }
    let dead = false;
    loadImage(previewFile)
      .then((img) => {
        if (dead) return;
        previewImgRef.current = img;
        setPreviewBad(false);
        setPreviewDims({ w: img.naturalWidth, h: img.naturalHeight });
        setPreviewTick((t) => t + 1);
      })
      .catch(() => {
        if (dead) return;
        previewImgRef.current = null as unknown as HTMLImageElement;
        setPreviewBad(true);
        setPreviewDims({ w: 0, h: 0 });
      });
    return () => {
      dead = true;
    };
  }, [previewFile]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const img = previewImgRef.current;
    if (!canvas) return undefined;
    if (!img) return undefined;
    const w = previewDims.w;
    const h = previewDims.h;
    if (w < 1) return undefined;
    const k = Math.min(1, PREVIEW_SIDE / Math.max(w, h));
    const pw = Math.max(1, Math.round(w * k));
    const ph = Math.max(1, Math.round(h * k));
    try {
      drawWatermarked(canvas, img, pw, ph, s, false, hasLogo ? logoRef.current : undefined, showOriginal);
    } catch {
    }
    return undefined;
  }, [s, previewTick, previewDims, showOriginal, logoName, hasLogo]);

  const info = useMemo(() => {
    const lines = [] as string[];
    const warns = [] as string[];
    let blocking = false;
    if (s.kind === "text") {
      if (s.text.trim() === "") {
        warns.push("Type the text you want on your photos.");
        blocking = true;
      }
    } else if (!hasLogo) {
      warns.push("Add a logo image to use as the watermark.");
      blocking = true;
    }
    if (items.length === 0) {
      lines.push("Add one or more photos to begin.");
    } else {
      const total = items.reduce((a, it) => a + it.size, 0);
      lines.push("Photos: " + items.length + " (" + formatBytes(total) + " in total). Output: " + fmtLabel(s.fmt) + ".");
    }
    if (previewDims.w > 0) {
      const plan = planOutput(previewDims.w, previewDims.h);
      lines.push("Preview photo: " + previewDims.w + " x " + previewDims.h + " px, saved at " + plan.w + " x " + plan.h + " px.");
      if (plan.scaled) warns.push("This photo is over 50 megapixels, so it will be scaled down a little when saved.");
      const mark = buildMark(s, plan.w, plan.h, hasLogo ? logoRef.current : undefined);
      if (mark) {
        lines.push("Mark size on the saved photo: " + mark.width + " x " + mark.height + " px, " + s.opacity + "% opacity.");
        if (s.placement !== "tile" && mark.width > plan.w) warns.push("The mark is wider than the photo and will be cut off. Lower Size.");
        if (mark.height < 14) warns.push("The mark will be very small on this photo. Raise Size.");
      }
      if (s.opacity < 15) warns.push("At this opacity the mark may be hard to see.");
    }
    return { lines, warns, blocking };
  }, [s, items, previewDims, hasLogo]);

  function applyPreset(id: string) {
    const p = PRESETS.find((x) => x.id === id);
    if (!p) return;
    setS((prev) => ({
      ...prev,
      placement: p.placement,
      size: prev.kind === "logo" ? Math.min(100, p.size * 3) : p.size,
      opacity: p.opacity,
      rotation: p.rotation,
      margin: p.margin,
      gap: p.gap,
      shadow: p.shadow,
    }));
    setShowOriginal(false);
  }

  function pickKind(k: string) {
    setS((prev) => ({ ...prev, kind: k, size: prev.kind === k ? prev.size : k === "logo" ? 20 : 5 }));
  }

  function resetOptions() {
    setS(DEFAULT_SETTINGS);
    setDragMode(false);
    flash("Options reset.");
  }

  async function addFiles(list: File[]) {
    if (working) {
      flash("Wait for the current run to finish, or tap Cancel.", true);
      return;
    }
    setReadFail(false);
    const okFiles = [] as File[];
    let skipped = 0;
    let bytes = itemsRef.current.reduce((a, it) => a + it.size, 0);
    for (let i = 0; i < list.length; i++) {
      const f = list[i];
      if (!f) continue;
      if (itemsRef.current.length + okFiles.length >= MAX_FILES) {
        skipped++;
        continue;
      }
      if (!isSupportedImage(f.name, f.type)) {
        skipped++;
        continue;
      }
      if (f.size > MAX_FILE_BYTES) {
        skipped++;
        continue;
      }
      if (bytes + f.size > MAX_TOTAL_BYTES) {
        skipped++;
        continue;
      }
      bytes += f.size;
      okFiles.push(f);
    }
    if (okFiles.length === 0) {
      flash(skipped > 0 ? "Nothing added. Photos must be images up to 50 MB each, 50 photos and 300 MB in total." : "No photos found.", true);
      return;
    }
    setReading(true);
    const results = await Promise.all(
      okFiles.map(async (f) => {
        try {
          const buf = await readFileBytes(f);
          return { f: f, buf: buf, good: true };
        } catch {
          return { f: f, buf: new ArrayBuffer(0), good: false };
        }
      })
    );
    const accepted = [] as Item[];
    results.forEach((r) => {
      if (!r.good) {
        skipped++;
        setReadFail(true);
        return;
      }
      const nm = r.f.name === "" ? "photo.jpg" : r.f.name;
      const copy = new File([r.buf], nm, { type: r.f.type });
      idRef.current += 1;
      accepted.push({ id: idRef.current, file: copy, name: nm, size: copy.size, status: "ready" });
    });
    setReading(false);
    if (accepted.length === 0) {
      flash("Your phone would not let the page read those files. Tap Refresh page, then pick them again.", true);
      return;
    }
    setItems((prev) => prev.concat(accepted));
    flash("Added " + accepted.length + (accepted.length === 1 ? " photo." : " photos.") + (skipped > 0 ? " Skipped " + skipped + " (wrong type, too big, or over the limit)." : ""), skipped > 0);
    window.setTimeout(() => {
      if (editorRef.current) editorRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 200);
  }

  addRef.current = addFiles;

  function filesFrom(fl: FileList | null) {
    const list = [] as File[];
    if (fl) {
      for (let i = 0; i < fl.length; i++) {
        const f = fl[i];
        if (f) list.push(f);
      }
    }
    return list;
  }

  function onPhotoChange(e: { target: HTMLInputElement }) {
    const list = filesFrom(e.target.files);
    setInputKey((k) => k + 1);
    if (list.length > 0) addFiles(list);
  }

  async function onLogoChange(e: { target: HTMLInputElement }) {
    const list = filesFrom(e.target.files);
    setInputKey((k) => k + 1);
    const f = list[0];
    if (!f) return;
    const isImg = f.type.indexOf("image/") === 0 || f.name.toLowerCase().endsWith(".svg");
    if (!isImg) {
      flash("Pick an image file for the logo (PNG with a transparent background works best).", true);
      return;
    }
    if (f.size > MAX_LOGO_BYTES) {
      flash("That logo is over 10 MB. Pick a smaller file.", true);
      return;
    }
    try {
      const buf = await readFileBytes(f);
      const copy = new File([buf], f.name === "" ? "logo.png" : f.name, { type: f.type === "" ? "image/png" : f.type });
      const img = await loadImage(copy);
      if (img.naturalWidth < 1) {
        flash("This logo has no size. If it is an SVG, give it a width and height, or use a PNG.", true);
        return;
      }
      logoRef.current = img;
      setLogoName(copy.name);
      setS((prev) => ({ ...prev, kind: "logo", size: prev.kind === "logo" ? prev.size : 20 }));
      flash("Logo added.");
    } catch {
      flash("Could not open that logo. Try a PNG or JPG.", true);
    }
  }

  function removeLogo() {
    logoRef.current = null as unknown as HTMLImageElement;
    setLogoName("");
    flash("Logo removed.");
  }

  async function pasteClipboard() {
    try {
      const clip = await navigator.clipboard.read();
      const files = [] as File[];
      for (let i = 0; i < clip.length; i++) {
        const item = clip[i];
        if (!item) continue;
        for (let j = 0; j < item.types.length; j++) {
          const t = item.types[j];
          if (!t) continue;
          if (t.indexOf("image/") === 0) {
            const blob = await item.getType(t);
            files.push(new File([blob], "pasted-" + Date.now() + "-" + i + ".png", { type: blob.type }));
            break;
          }
        }
      }
      if (files.length === 0) {
        flash("No image on the clipboard. Copy a photo first, then tap Paste image.", true);
        return;
      }
      addFiles(files);
    } catch {
      flash("The browser did not allow clipboard access. Use Add photos instead.", true);
    }
  }

  function removeItem(id: number) {
    if (working) return;
    setItems((prev) => prev.filter((i) => i.id !== id));
  }

  function clearAll() {
    if (working) return;
    setItems([]);
    setRanSig("");
    setDoneCount(0);
    flash("All photos cleared.");
  }

  async function runAll() {
    if (working) return;
    const list = itemsRef.current;
    if (list.length === 0) return;
    if (info.blocking) {
      flash(info.warns[0] ?? "Check your watermark settings.", true);
      return;
    }
    const snapshot = s;
    const logo = hasLogo ? logoRef.current : undefined;
    const sigNow = sig;
    cancelRef.current = false;
    setWorking(true);
    setDoneCount(0);
    setItems((prev) => prev.map((it) => ({ id: it.id, file: it.file, name: it.name, size: it.size, status: "ready" })));
    let okCount = 0;
    let failCount = 0;
    for (let i = 0; i < list.length; i++) {
      if (cancelRef.current) break;
      const it = list[i];
      if (!it) continue;
      setItems((prev) => prev.map((p) => (p.id === it.id ? { ...p, status: "working" } : p)));
      await pause(20);
      try {
        const img = await loadImage(it.file);
        const out = await renderBlob(img, snapshot, it.file.type, logo);
        const outName = baseName(it.name) + "-watermarked." + out.ext;
        setItems((prev) =>
          prev.map((p) => (p.id === it.id ? { ...p, status: "done", outBlob: out.blob, outName: outName, outSize: out.blob.size, outW: out.w, outH: out.h } : p))
        );
        okCount++;
      } catch (err) {
        const code = err instanceof Error ? err.message : "";
        setItems((prev) => prev.map((p) => (p.id === it.id ? { ...p, status: "error", error: messageFor(code) } : p)));
        failCount++;
      }
      setDoneCount(i + 1);
    }
    setWorking(false);
    setRanSig(sigNow);
    if (cancelRef.current) flash("Stopped. " + okCount + " photo(s) finished.");
    else if (failCount > 0) flash(okCount + " finished, " + failCount + " could not be saved. See the list below.", true);
    else flash("Done. " + okCount + (okCount === 1 ? " photo is" : " photos are") + " ready to download.");
  }

  function cancelRun() {
    cancelRef.current = true;
    flash("Stopping after the current photo...");
  }

  function downloadItem(it: Item) {
    if (it.outBlob) saveBlob(it.outName ?? "photo-watermarked.jpg", it.outBlob);
  }

  async function downloadAll() {
    if (doneItems.length === 0) return;
    setZipBusy(true);
    try {
      const used = [] as string[];
      const entries = [] as { name: string; bytes: Uint8Array }[];
      for (let i = 0; i < doneItems.length; i++) {
        const it = doneItems[i];
        if (!it) continue;
        if (!it.outBlob) continue;
        const buf = await it.outBlob.arrayBuffer();
        const nm = uniqueName(it.outName ?? it.name, used);
        used.push(nm);
        entries.push({ name: nm, bytes: new Uint8Array(buf) });
      }
      saveBlob("watermarked-photos.zip", buildZip(entries));
    } catch {
      flash("Could not build the ZIP. Download the photos one by one instead.", true);
    }
    setZipBusy(false);
  }

  async function shareFiles(files: File[]) {
    try {
      if (!navigator.canShare({ files: files })) {
        flash("This browser cannot share these files. Use Download instead.", true);
        return;
      }
      await navigator.share({ files: files, title: "Watermarked photos" });
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
      flash("Sharing did not work here. Use Download instead.", true);
    }
  }

  function shareItem(it: Item) {
    if (!it.outBlob) return;
    shareFiles([new File([it.outBlob], it.outName ?? "photo.jpg", { type: it.outBlob.type })]);
  }

  function shareAll() {
    const files = [] as File[];
    doneItems.forEach((it) => {
      if (it.outBlob) files.push(new File([it.outBlob], it.outName ?? "photo.jpg", { type: it.outBlob.type }));
    });
    if (files.length > 0) shareFiles(files);
  }

  async function copySummary() {
    const lines = [] as string[];
    lines.push("Watermarked photos (ToolGlobe Pro)");
    lines.push("Mark: " + (s.kind === "logo" ? "logo " + logoName : "text " + s.text.replace(/\n/g, " ")) + ", " + s.placement + ", size " + s.size + ", opacity " + s.opacity + "%");
    doneItems.forEach((it) => {
      lines.push(it.name + " -> " + (it.outName ?? "") + " (" + (it.outW ?? 0) + " x " + (it.outH ?? 0) + ", " + formatBytes(it.outSize ?? 0) + ")");
    });
    const ok = await copyText(lines.join("\n"));
    flash(ok ? "Summary copied." : "Could not copy. Select the text manually.", !ok);
  }

  function movePointer(e: PtrEvent) {
    const c = canvasRef.current;
    if (!c) return;
    const r = c.getBoundingClientRect();
    if (r.width < 1) return;
    if (r.height < 1) return;
    const x = clamp(((e.clientX - r.left) / r.width) * 100, 0, 100);
    const y = clamp(((e.clientY - r.top) / r.height) * 100, 0, 100);
    setS((prev) => ({ ...prev, placement: "custom", posX: Math.round(x), posY: Math.round(y) }));
  }

  function onPtrDown(e: PtrEvent) {
    if (!dragMode) return;
    draggingRef.current = true;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
    }
    movePointer(e);
  }

  function onPtrMove(e: PtrEvent) {
    if (!draggingRef.current) return;
    movePointer(e);
  }

  function onPtrUp() {
    draggingRef.current = false;
  }

  function statusLabel(it: Item) {
    if (it.status === "working") return "Working...";
    if (it.status === "done") return "Done: " + (it.outW ?? 0) + " x " + (it.outH ?? 0) + " px, " + formatBytes(it.outSize ?? 0);
    if (it.status === "error") return it.error ?? "Could not be saved.";
    return "Ready";
  }

  return (
    <div className="space-y-4">
      <section className="card space-y-3" aria-labelledby="wm-step1">
        <h2 id="wm-step1" className="text-lg font-semibold">
          1. Add your photos
        </h2>
        <div
          className="rounded-xl border-2 border-dashed p-4 text-center"
          style={dropping ? activeStyle : borderStyle}
          onDragOver={(e) => {
            e.preventDefault();
            setDropping(true);
          }}
          onDragLeave={() => setDropping(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDropping(false);
            addFiles(filesFrom(e.dataTransfer.files));
          }}
        >
          <p className="text-sm opacity-80">Add up to 50 photos, take one with the camera, or drop images here. Nothing is uploaded.</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <button type="button" className={primary} disabled={working} onClick={() => photoRef.current.click()}>
              <Svg d={ICON_UPLOAD} />
              Add photos
            </button>
            <button type="button" className={btn} disabled={working} onClick={() => cameraRef.current.click()}>
              <Svg d={ICON_CAMERA} />
              Take photo
            </button>
            {canPaste ? (
              <button type="button" className={btn} disabled={working} onClick={pasteClipboard}>
                <Svg d={ICON_PASTE} />
                Paste image
              </button>
            ) : null}
            {items.length > 0 ? (
              <button type="button" className={ghost} disabled={working} onClick={clearAll}>
                <Svg d={ICON_TRASH} />
                Clear all
              </button>
            ) : null}
          </div>
          {reading ? <p className="mt-2 text-sm">Reading your photos...</p> : null}
          {readFail ? (
            <div className="mt-3">
              <p className="text-sm text-red-600">Your phone would not let the page read some files. Tap Refresh page, then pick them again.</p>
              <button type="button" className={btn + " mt-2"} onClick={() => window.location.reload()}>
                <Svg d={ICON_RESET} />
                Refresh page
              </button>
            </div>
          ) : null}
        </div>
        <input key={"photo" + inputKey} ref={photoRef} type="file" accept="image/*" multiple className="hidden" onChange={onPhotoChange} />
        <input key={"camera" + inputKey} ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={onPhotoChange} />
        {items.length > 0 ? (
          <ul className="space-y-2">
            {items.map((it) => (
              <li key={it.id} className="rounded-xl border p-3" style={it.id === previewId ? activeStyle : borderStyle}>
                <p className="break-all text-sm font-medium">{it.name}</p>
                <p className={"text-xs " + (it.status === "error" ? "text-red-600" : "opacity-80")}>
                  {formatBytes(it.size)}. {statusLabel(it)}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" className={btn} disabled={it.id === previewId} onClick={() => setPreviewId(it.id)}>
                    {it.id === previewId ? "Previewing" : "Preview"}
                  </button>
                  {it.status === "done" ? (
                    <button type="button" className={btn} onClick={() => downloadItem(it)}>
                      <Svg d={ICON_DOWNLOAD} />
                      Download
                    </button>
                  ) : null}
                  {it.status === "done" && canShareFiles ? (
                    <button type="button" className={btn} onClick={() => shareItem(it)}>
                      <Svg d={ICON_SHARE} />
                      Share
                    </button>
                  ) : null}
                  <button type="button" className={ghost} disabled={working} onClick={() => removeItem(it.id)}>
                    <Svg d={ICON_TRASH} />
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <section ref={editorRef} className="card space-y-4" aria-labelledby="wm-step2">
        <h2 id="wm-step2" className="text-lg font-semibold">
          2. Design your watermark
        </h2>
        <div className="flex flex-wrap gap-2">
          <Chip on={s.kind === "text"} onClick={() => pickKind("text")}>
            Text
          </Chip>
          <Chip on={s.kind === "logo"} onClick={() => pickKind("logo")}>
            Logo
          </Chip>
        </div>

        {s.kind === "text" ? (
          <div className="space-y-3">
            <label className="block text-sm">
              <span className="font-medium">Watermark text</span>
              <textarea
                className="input mt-1 w-full"
                rows={2}
                maxLength={200}
                value={s.text}
                placeholder="Your name or brand"
                onChange={(e) => {
                  const v = e.target.value;
                  setS((prev) => ({ ...prev, text: v }));
                }}
              />
            </label>
            <p className="text-xs opacity-80">
              Tip: type {"{year}"} or {"{date}"} and it fills in automatically. Up to 4 lines.
            </p>
            <div className="flex flex-wrap gap-2">
              {FONT_OPTIONS.map((f) => (
                <Chip key={f.id} on={s.font === f.id} onClick={() => setS((prev) => ({ ...prev, font: f.id }))}>
                  {f.label}
                </Chip>
              ))}
              <Chip on={s.bold} onClick={() => setS((prev) => ({ ...prev, bold: !prev.bold }))}>
                Bold
              </Chip>
              <Chip on={s.italic} onClick={() => setS((prev) => ({ ...prev, italic: !prev.italic }))}>
                Italic
              </Chip>
              <Chip on={s.shadow} onClick={() => setS((prev) => ({ ...prev, shadow: !prev.shadow }))}>
                Shadow
              </Chip>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium">Colour</span>
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={"Use colour " + c}
                  aria-pressed={s.color === c}
                  className="h-11 w-11 rounded-full border-2"
                  style={{ background: c, borderColor: s.color === c ? "rgba(34,197,94,0.9)" : "rgba(128,128,128,0.5)" }}
                  onClick={() => setS((prev) => ({ ...prev, color: c }))}
                />
              ))}
              <input
                type="color"
                aria-label="Pick any colour"
                className="h-11 w-14 rounded-lg border"
                style={borderStyle}
                value={s.color}
                onChange={(e) => {
                  const v = e.target.value;
                  setS((prev) => ({ ...prev, color: v }));
                }}
              />
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-sm opacity-80">A PNG with a transparent background looks best. JPG, WebP and SVG (with a size) also work. Your logo stays on your device.</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={primary} onClick={() => logoInputRef.current.click()}>
                <Svg d={ICON_UPLOAD} />
                {hasLogo ? "Change logo" : "Add logo"}
              </button>
              {hasLogo ? (
                <button type="button" className={ghost} onClick={removeLogo}>
                  <Svg d={ICON_TRASH} />
                  Remove logo
                </button>
              ) : null}
            </div>
            {hasLogo ? <p className="break-all text-sm">Logo: {logoName}</p> : null}
            <input key={"logo" + inputKey} ref={logoInputRef} type="file" accept="image/*,.svg" className="hidden" onChange={onLogoChange} />
          </div>
        )}

        <div>
          <p className="mb-2 text-sm font-medium">Quick styles</p>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <Chip key={p.id} on={false} onClick={() => applyPreset(p.id)}>
                {p.label}
              </Chip>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 text-sm font-medium">Position</p>
          <div className="grid grid-cols-3 gap-2" style={{ maxWidth: 220 }}>
            {SPOTS.map((sp) => (
              <button
                key={sp.code}
                type="button"
                aria-label={sp.label}
                aria-pressed={s.placement === sp.code}
                className="chip min-h-11 justify-center"
                style={s.placement === sp.code ? activeStyle : borderStyle}
                onClick={() => setS((prev) => ({ ...prev, placement: sp.code }))}
              >
                {sp.arrow}
              </button>
            ))}
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            <Chip on={s.placement === "tile"} onClick={() => setS((prev) => ({ ...prev, placement: "tile" }))}>
              Repeat across photo
            </Chip>
            <Chip
              on={s.placement === "custom"}
              onClick={() => {
                setDragMode(true);
                setS((prev) => ({ ...prev, placement: "custom" }));
                flash("Drag on the photo preview to place the mark.");
              }}
            >
              Free position
            </Chip>
          </div>
        </div>

        <div className="space-y-3">
          <Slider label={s.kind === "logo" ? "Logo width (% of photo)" : "Text size"} value={s.size} min={1} max={s.kind === "logo" ? 100 : 40} step={1} suffix="%" onChange={(v) => setS((prev) => ({ ...prev, size: v }))} />
          <Slider label="Opacity" value={s.opacity} min={5} max={100} step={1} suffix="%" onChange={(v) => setS((prev) => ({ ...prev, opacity: v }))} />
          <Slider label="Rotation" value={s.rotation} min={-90} max={90} step={5} suffix=" deg" onChange={(v) => setS((prev) => ({ ...prev, rotation: v }))} />
          <Slider label="Distance from the edge" value={s.margin} min={0} max={20} step={1} suffix="%" disabled={s.placement === "tile" || s.placement === "custom"} onChange={(v) => setS((prev) => ({ ...prev, margin: v }))} />
          <Slider label="Space between repeats" value={s.gap} min={0} max={200} step={5} suffix="%" disabled={s.placement !== "tile"} onChange={(v) => setS((prev) => ({ ...prev, gap: v }))} />
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={ghost} onClick={resetOptions}>
            <Svg d={ICON_RESET} />
            Reset options
          </button>
        </div>
      </section>

      <section className="card space-y-3" aria-labelledby="wm-step3">
        <h2 id="wm-step3" className="text-lg font-semibold">
          3. Preview
        </h2>
        {previewDims.w > 0 ? (
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
              <Chip on={!showOriginal} onClick={() => setShowOriginal(false)}>
                With watermark
              </Chip>
              <Chip on={showOriginal} onClick={() => setShowOriginal(true)}>
                Original
              </Chip>
              <Chip on={dragMode} onClick={() => setDragMode(!dragMode)}>
                {dragMode ? "Drag mark: On" : "Drag mark: Off"}
              </Chip>
            </div>
            <p className="text-xs opacity-80">{dragMode ? "Drag on the photo to move the mark. Turn Drag mark off to scroll the page again." : "Turn Drag mark on, then drag the mark anywhere on the photo."}</p>
            <canvas
              ref={canvasRef}
              className="mx-auto block w-full rounded-lg border"
              style={{ ...borderStyle, height: "auto", touchAction: dragMode ? "none" : "auto", cursor: dragMode ? "move" : "default" }}
              onPointerDown={onPtrDown}
              onPointerMove={onPtrMove}
              onPointerUp={onPtrUp}
              onPointerCancel={onPtrUp}
              aria-label="Preview of the watermarked photo"
            />
          </div>
        ) : (
          <p className="text-sm opacity-80">{previewBad ? "This photo could not be opened for preview. Try another photo." : "Add a photo to see a live preview. The preview matches the file you save."}</p>
        )}
      </section>

      <section className="card space-y-3" aria-labelledby="wm-step4">
        <h2 id="wm-step4" className="text-lg font-semibold">
          4. Output
        </h2>
        <div className="flex flex-wrap gap-2">
          {FORMATS.map((f) => (
            <Chip key={f.id} on={s.fmt === f.id} onClick={() => setS((prev) => ({ ...prev, fmt: f.id }))}>
              {f.label}
            </Chip>
          ))}
        </div>
        <Slider label="Quality (JPG and WebP)" value={s.quality} min={40} max={100} step={1} suffix="%" disabled={s.fmt === "png"} onChange={(v) => setS((prev) => ({ ...prev, quality: v }))} />
        <div className="rounded-xl border p-3 text-sm" style={borderStyle} aria-live="polite">
          {info.lines.map((l, i) => (
            <p key={"l" + i}>{l}</p>
          ))}
          {info.warns.map((w, i) => (
            <p key={"w" + i} className="font-medium text-red-600">
              {w}
            </p>
          ))}
          {stale ? <p className="font-medium text-amber-600">Settings changed since the last run. Tap Apply new settings to update your results.</p> : null}
        </div>
      </section>

      <div className="sticky bottom-0 z-10 space-y-2 rounded-xl border p-2" style={{ ...borderStyle, background: "rgba(128,128,128,0.2)", backdropFilter: "blur(10px)" }}>
        {note !== "" ? (
          <p role="status" aria-live="polite" className={"text-sm font-medium " + (noteBad ? "text-red-600" : "text-green-600")}>
            {note}
          </p>
        ) : null}
        {working ? (
          <p className="text-sm">
            Working on photo {Math.min(doneCount + 1, items.length)} of {items.length}...
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          {working ? (
            <button type="button" className={btn} onClick={cancelRun}>
              <Svg d={ICON_STOP} />
              Cancel
            </button>
          ) : (
            <button type="button" className={primary} disabled={reading || items.length === 0 || info.blocking} onClick={runAll}>
              <Svg d={ICON_STAMP} />
              {stale ? "Apply new settings" : doneItems.length > 0 ? "Run again" : "Add watermark"}
            </button>
          )}
          {doneItems.length > 1 ? (
            <button type="button" className={btn} disabled={zipBusy || working} onClick={downloadAll}>
              <Svg d={ICON_DOWNLOAD} />
              {zipBusy ? "Building ZIP..." : "Download all (ZIP)"}
            </button>
          ) : null}
          {doneItems.length === 1 ? (
            <button
              type="button"
              className={btn}
              disabled={working}
              onClick={() => {
                const only = doneItems[0];
                if (only) downloadItem(only);
              }}
            >
              <Svg d={ICON_DOWNLOAD} />
              Download
            </button>
          ) : null}
          {doneItems.length > 0 && canShareFiles ? (
            <button type="button" className={btn} disabled={working} onClick={shareAll}>
              <Svg d={ICON_SHARE} />
              Share all
            </button>
          ) : null}
          {doneItems.length > 0 ? (
            <button type="button" className={btn} disabled={working} onClick={copySummary}>
              <Svg d={ICON_COPY} />
              Copy summary
            </button>
          ) : null}
        </div>
      </div>

      <section className="card space-y-2" aria-labelledby="wm-limits">
        <h2 id="wm-limits" className="text-lg font-semibold">
          What this tool can do, and its limits
        </h2>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>Up to 50 photos per run, 50 MB and 100 megapixels each, 300 MB in total. Phones may run out of memory sooner with very large photos, so try fewer at a time.</li>
          <li>Photos are saved at their original size. Anything over 50 megapixels is scaled down a little.</li>
          <li>Works with JPG, PNG, WebP, GIF, BMP and AVIF. Animated GIFs keep their first frame only. SVG photos are not supported, and HEIC only opens if your browser can read it.</li>
          <li>Location and camera details are not copied into the saved photo. The photo is turned the right way up.</li>
          <li>JPG and WebP are saved again at the quality you choose, so file sizes can change. WebP falls back to JPG if your browser cannot save WebP.</li>
          <li>A visible watermark discourages casual copying. It does not stop someone who crops or edits it out, so it is not copy protection.</li>
          <li>Text uses fonts from your device, so the look can vary slightly between phones and computers.</li>
          <li>The repeating pattern is limited to about 2,500 copies per photo.</li>
          <li>Photos are never saved or uploaded. Only your options, including the watermark text, are remembered on this device.</li>
        </ul>
      </section>
    </div>
  );
}
