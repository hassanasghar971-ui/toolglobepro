"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, DragEvent, ReactNode } from "react";
import {
  BG_MAX_SIDE,
  DEFAULT_STYLE,
  FONTS,
  MAX_BG_BYTES,
  MAX_BG_PIXELS,
  MAX_SLIDES,
  MAX_SLIDE_CHARS,
  SIZES,
  THEMES,
  buildZip,
  canvasToBlob,
  contrastOf,
  drawSlide,
  exportName,
  formatBytes,
  mergeStyle,
  ratioWord,
  sizeById,
  splitIntoSlides,
} from "../../lib/carousel-engine";
import type { Doc, PostStyle, ZipEntry } from "../../lib/carousel-engine";

const BTN = "inline-flex min-h-11 items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-50";
const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const amberStyle = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const redStyle = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };
const STORAGE_KEY = "tgp-carousel-settings";
const IMAGE_EXTS: string[] = ["jpg", "jpeg", "png", "webp", "gif", "bmp", "avif"];

const ICON_DOWNLOAD = "M12 3v12m0 0l-4-4m4 4l4-4M4 17v3h16v-3";
const ICON_COPY = "M9 9h11v11H9zM5 15H4V4h11v1";
const ICON_SHARE = "M4 12v7h16v-7M12 3v12M8 7l4-4 4 4";
const ICON_UNDO = "M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3";
const ICON_REDO = "M15 14l5-5-5-5M20 9H10a6 6 0 000 12h3";
const ICON_PLUS = "M12 5v14M5 12h14";
const ICON_TRASH = "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3";
const ICON_LEFT = "M15 5l-7 7 7 7";
const ICON_RIGHT = "M9 5l7 7-7 7";
const ICON_IMAGE = "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4";

const EXAMPLE_SLIDES = [
  "Stop scrolling.\nYour next post can take *60 seconds* to design.",
  "*One idea* per slide.\nShort lines are easier to read on a phone.",
  "Use a big first slide so people want to *swipe*.",
  "Add your handle and page numbers so every slide can *travel alone*.",
  "Download all slides as one ZIP, then post. *No watermark.*",
];

const TABS = [
  { id: "slides", label: "Slides" },
  { id: "look", label: "Look" },
  { id: "text", label: "Text" },
  { id: "extras", label: "Extras" },
  { id: "export", label: "Export" },
] as const;

function Svg(props: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={props.d} />
    </svg>
  );
}

function Chip(props: { on: boolean; onClick: () => void; children: ReactNode; label?: string }) {
  return (
    <button
      type="button"
      className="chip min-h-11"
      aria-pressed={props.on}
      aria-label={props.label}
      style={props.on ? activeStyle : borderStyle}
      onClick={props.onClick}
    >
      {props.children}
    </button>
  );
}

function Slider(props: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  suffix: string;
  disabled?: boolean;
  onChange: (v: number) => void;
}) {
  const id = "sl-" + props.label.replace(/\s+/g, "-");
  return (
    <div className="mt-3">
      <div className="flex items-center justify-between text-sm">
        <label htmlFor={id}>{props.label}</label>
        <span className="opacity-70">
          {props.value}
          {props.suffix}
        </span>
      </div>
      <input
        id={id}
        type="range"
        className="mt-1 h-11 w-full"
        min={props.min}
        max={props.max}
        step={props.step}
        value={props.value}
        disabled={props.disabled === true}
        onChange={(e) => props.onChange(Number(e.target.value))}
      />
    </div>
  );
}

function ColorRow(props: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex min-h-11 items-center gap-2 text-sm">
      <input
        type="color"
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        className="h-11 w-14 cursor-pointer rounded border bg-transparent p-1"
        style={borderStyle}
      />
      <span>{props.label}</span>
      <span className="opacity-60">{props.value}</span>
    </label>
  );
}

function pause(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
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

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    /* fall back to the old way */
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

function readWithReader(file: File): Promise<ArrayBuffer> {
  return new Promise<ArrayBuffer>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => {
      if (r.result instanceof ArrayBuffer) resolve(r.result);
      else reject(new Error("read"));
    };
    r.onerror = () => reject(new Error("read"));
    r.readAsArrayBuffer(file);
  });
}

async function readBuffer(file: File): Promise<ArrayBuffer> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await file.arrayBuffer();
    } catch {
      /* try the reader next */
    }
    try {
      return await readWithReader(file);
    } catch {
      /* wait, then try again */
    }
    await pause(attempt === 0 ? 150 : 600);
  }
  throw new Error("read failed");
}

async function decodeImage(blob: Blob): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(blob);
  } catch {
    /* fall back to an image element */
  }
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("decode"));
      img.src = url;
    });
    return await createImageBitmap(img);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function CarouselPostMakerTool() {
  const [doc, setDoc] = useState({ slides: ["Your message goes *here*.\nEdit this text, or tap Load example."], style: DEFAULT_STYLE } as Doc);
  const [cur, setCur] = useState(0);
  const [tab, setTab] = useState("slides");
  const [hist, setHist] = useState({ undo: 0, redo: 0 });
  const [loaded, setLoaded] = useState(false);
  const [hasBg, setHasBg] = useState(false);
  const [bgName, setBgName] = useState("");
  const [bgVersion, setBgVersion] = useState(0);
  const [fmt, setFmt] = useState("png");
  const [quality, setQuality] = useState(92);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState({ text: "", bad: false });
  const [notice, setNotice] = useState({ text: "", refresh: false });
  const [canShare, setCanShare] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [pickKey, setPickKey] = useState(0);
  const [camKey, setCamKey] = useState(0);
  const [fitSize, setFitSize] = useState(0);
  const [overflow, setOverflow] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const canvasRef = useRef(null as unknown as HTMLCanvasElement);
  const previewRef = useRef(null as unknown as HTMLDivElement);
  const bgRef = useRef(null as unknown as ImageBitmap);
  const undoRef = useRef([] as Doc[]);
  const redoRef = useRef([] as Doc[]);
  const lastPushAt = useRef(0);
  const timerRef = useRef(0);
  const docRef = useRef(doc);

  const st = doc.style;
  const dim = sizeById(st.sizeId);
  const ext = fmt === "jpg" ? "jpg" : "png";
  const total = doc.slides.length;

  useEffect(() => {
    docRef.current = doc;
    return undefined;
  });

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { style?: unknown; fmt?: unknown; quality?: unknown };
        const merged = mergeStyle(parsed.style);
        const safe = merged.bgMode === "photo" ? { ...merged, bgMode: "gradient" } : merged;
        setDoc((d) => ({ slides: d.slides, style: safe }));
        if (parsed.fmt === "jpg") setFmt("jpg");
        if (typeof parsed.quality === "number") {
          setQuality(Math.min(100, Math.max(50, Math.round(parsed.quality))));
        }
      }
    } catch {
      /* ignore broken saved settings */
    }
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ style: doc.style, fmt, quality }));
    } catch {
      /* storage may be blocked */
    }
    return undefined;
  }, [loaded, doc.style, fmt, quality]);

  useEffect(() => {
    const nav = navigator as unknown as { share?: unknown };
    setCanShare(typeof nav.share === "function");
    return undefined;
  }, []);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return undefined;
    const r = drawSlide(c, doc.style, doc.slides[cur] ?? "", cur, doc.slides.length, bgRef.current, hasBg);
    setFitSize(r.fontSize);
    setOverflow(r.overflow);
    return undefined;
  }, [doc, cur, hasBg, bgVersion]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== 0) window.clearTimeout(timerRef.current);
      const b = bgRef.current;
      if (b) {
        try {
          b.close();
        } catch {
          /* already closed */
        }
      }
    };
  }, []);

  function flash(text: string, bad?: boolean) {
    setMsg({ text, bad: bad === true });
    if (timerRef.current !== 0) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setMsg({ text: "", bad: false }), 3800);
  }

  function scrollToPreview() {
    window.setTimeout(() => {
      const el = previewRef.current;
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  }

  function apply(next: Doc, coalesce: boolean, base?: Doc) {
    const before = base ?? doc;
    const now = Date.now();
    const merge = coalesce && now - lastPushAt.current < 1000;
    if (!merge) {
      undoRef.current = undoRef.current.slice(-59).concat([before]);
      lastPushAt.current = now;
    }
    redoRef.current = [];
    setHist({ undo: undoRef.current.length, redo: 0 });
    setDoc(next);
  }

  function undo() {
    const prev = undoRef.current.pop();
    if (!prev) return;
    redoRef.current = redoRef.current.concat([doc]);
    setHist({ undo: undoRef.current.length, redo: redoRef.current.length });
    setDoc(prev);
    setCur((c) => Math.min(c, prev.slides.length - 1));
    lastPushAt.current = 0;
  }

  function redo() {
    const nxt = redoRef.current.pop();
    if (!nxt) return;
    undoRef.current = undoRef.current.concat([doc]);
    setHist({ undo: undoRef.current.length, redo: redoRef.current.length });
    setDoc(nxt);
    setCur((c) => Math.min(c, nxt.slides.length - 1));
    lastPushAt.current = 0;
  }

  function setText(value: string) {
    const s = doc.slides.slice();
    s[cur] = value.slice(0, MAX_SLIDE_CHARS);
    apply({ slides: s, style: doc.style }, true);
  }

  function setStyle(patch: Partial<PostStyle>) {
    apply({ slides: doc.slides, style: { ...doc.style, ...patch } }, true);
  }

  function addSlide() {
    if (total >= MAX_SLIDES) {
      flash("You can have up to " + MAX_SLIDES + " slides.", true);
      return;
    }
    const s = doc.slides.slice();
    s.splice(cur + 1, 0, "");
    apply({ slides: s, style: doc.style }, false);
    setCur(cur + 1);
    setTab("slides");
  }

  function duplicateSlide() {
    if (total >= MAX_SLIDES) {
      flash("You can have up to " + MAX_SLIDES + " slides.", true);
      return;
    }
    const s = doc.slides.slice();
    s.splice(cur + 1, 0, doc.slides[cur] ?? "");
    apply({ slides: s, style: doc.style }, false);
    setCur(cur + 1);
  }

  function deleteSlide() {
    if (total <= 1) {
      flash("A post needs at least one slide. Use Start over to clear it.", true);
      return;
    }
    const s = doc.slides.slice();
    s.splice(cur, 1);
    apply({ slides: s, style: doc.style }, false);
    setCur(Math.min(cur, s.length - 1));
  }

  function moveSlide(dir: number) {
    const to = cur + dir;
    if (to < 0) return;
    if (to >= total) return;
    const s = doc.slides.slice();
    const a = s[cur] ?? "";
    s[cur] = s[to] ?? "";
    s[to] = a;
    apply({ slides: s, style: doc.style }, false);
    setCur(to);
  }

  function makeSlides(replace: boolean) {
    const parts = splitIntoSlides(pasteText);
    if (parts.length === 0) {
      flash("Paste some text first.", true);
      return;
    }
    let list = replace ? parts : doc.slides.slice(0, cur + 1).concat(parts, doc.slides.slice(cur + 1));
    let cut = false;
    if (list.length > MAX_SLIDES) {
      list = list.slice(0, MAX_SLIDES);
      cut = true;
    }
    list = list.map((t) => t.slice(0, MAX_SLIDE_CHARS));
    apply({ slides: list, style: doc.style }, false);
    setCur(replace ? 0 : Math.min(cur + 1, list.length - 1));
    setPasteText("");
    flash(cut ? "Made slides, but only the first " + MAX_SLIDES + " are kept." : "Made " + parts.length + " slide" + (parts.length === 1 ? "" : "s") + ".", cut);
    scrollToPreview();
  }

  function loadExample() {
    apply({ slides: EXAMPLE_SLIDES.slice(), style: doc.style }, false);
    setCur(0);
    flash("Example loaded. Tap the numbers under the preview to flip through it.");
    scrollToPreview();
  }

  function startOver() {
    apply({ slides: [""], style: DEFAULT_STYLE }, false);
    setCur(0);
    flash("Started over. Undo brings your text back.");
  }

  function resetStyle() {
    apply({ slides: doc.slides, style: DEFAULT_STYLE }, false);
    flash("Style reset to the defaults.");
  }

  async function loadBg(file: File) {
    setNotice({ text: "", refresh: false });
    const lower = file.name.toLowerCase();
    const isHeic = lower.endsWith(".heic") ? true : lower.endsWith(".heif") ? true : file.type.includes("heic");
    const isSvg = file.type.includes("svg") ? true : lower.endsWith(".svg");
    const extOf = lower.split(".").pop() ?? "";
    const looksImage = file.type.startsWith("image/") ? true : IMAGE_EXTS.includes(extOf);
    if (isHeic) {
      setNotice({ text: "HEIC photos do not open here. Take a screenshot of the photo, or save it as JPG first.", refresh: false });
      return;
    }
    if (isSvg) {
      setNotice({ text: "SVG files are not supported as a background. Use a JPG, PNG or WebP photo.", refresh: false });
      return;
    }
    if (!looksImage) {
      setNotice({ text: "That does not look like an image. Use JPG, PNG, WebP, GIF, BMP or AVIF.", refresh: false });
      return;
    }
    if (file.size === 0) {
      setNotice({ text: "That file is empty (0 bytes). If it came from the cloud, wait for it to download and try again.", refresh: false });
      return;
    }
    if (file.size > MAX_BG_BYTES) {
      setNotice({ text: "That photo is " + formatBytes(file.size) + ". The limit for a background is " + formatBytes(MAX_BG_BYTES) + ".", refresh: false });
      return;
    }
    setBusy("Opening photo...");
    let buf: ArrayBuffer;
    try {
      buf = await readBuffer(file);
    } catch {
      setBusy("");
      setNotice({
        text: "Your phone could not read this file. It may still be downloading from the cloud, or the picker lost access. Refresh the page and pick it again.",
        refresh: true,
      });
      return;
    }
    try {
      const type = file.type !== "" ? file.type : "image/" + (extOf === "jpg" ? "jpeg" : extOf);
      const bmp = await decodeImage(new Blob([buf], { type }));
      if (bmp.width * bmp.height > MAX_BG_PIXELS) {
        bmp.close();
        setBusy("");
        setNotice({ text: "That photo is over 100 megapixels. Use a smaller one.", refresh: false });
        return;
      }
      let use = bmp;
      const longSide = Math.max(bmp.width, bmp.height);
      if (longSide > BG_MAX_SIDE) {
        const k = BG_MAX_SIDE / longSide;
        try {
          const small = await createImageBitmap(bmp, {
            resizeWidth: Math.round(bmp.width * k),
            resizeHeight: Math.round(bmp.height * k),
            resizeQuality: "high",
          });
          bmp.close();
          use = small;
        } catch {
          /* keep the full size bitmap */
        }
      }
      const old = bgRef.current;
      bgRef.current = use;
      if (old) {
        try {
          old.close();
        } catch {
          /* already closed */
        }
      }
      setHasBg(true);
      setBgName(file.name);
      setBgVersion((v) => v + 1);
      const d = docRef.current;
      apply({ slides: d.slides, style: { ...d.style, bgMode: "photo" } }, false, d);
      flash("Photo added as the background.");
      setTab("look");
      scrollToPreview();
    } catch {
      setNotice({ text: "This image could not be opened. Try a JPG or PNG version of it.", refresh: false });
    } finally {
      setBusy("");
    }
  }

  function removeBg() {
    const old = bgRef.current;
    bgRef.current = null as unknown as ImageBitmap;
    if (old) {
      try {
        old.close();
      } catch {
        /* already closed */
      }
    }
    setHasBg(false);
    setBgName("");
    setBgVersion((v) => v + 1);
    if (doc.style.bgMode === "photo") {
      apply({ slides: doc.slides, style: { ...doc.style, bgMode: "gradient" } }, false);
    }
    flash("Photo removed.");
  }

  function onPick(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    setPickKey((k) => k + 1);
    setCamKey((k) => k + 1);
    if (f) void loadBg(f);
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) void loadBg(f);
  }

  async function slideBlob(i: number, type: string, q: number): Promise<Blob> {
    const c = document.createElement("canvas");
    drawSlide(c, doc.style, doc.slides[i] ?? "", i, doc.slides.length, bgRef.current, hasBg);
    return await canvasToBlob(c, type, q);
  }

  const mime = fmt === "jpg" ? "image/jpeg" : "image/png";

  async function downloadCurrent() {
    if (busy !== "") return;
    setBusy("Rendering...");
    try {
      const blob = await slideBlob(cur, mime, quality / 100);
      saveBlob(exportName(cur, ext), blob);
      flash("Saved " + exportName(cur, ext) + " (" + formatBytes(blob.size) + ").");
    } catch {
      flash("Could not create the image. Try a smaller size.", true);
    } finally {
      setBusy("");
    }
  }

  async function downloadZip() {
    if (busy !== "") return;
    try {
      const entries: ZipEntry[] = [];
      for (let i = 0; i < doc.slides.length; i++) {
        setBusy("Rendering " + (i + 1) + " of " + doc.slides.length + "...");
        await pause(20);
        const blob = await slideBlob(i, mime, quality / 100);
        const buf = await blob.arrayBuffer();
        entries.push({ name: exportName(i, ext), data: new Uint8Array(buf) });
      }
      setBusy("Building ZIP...");
      await pause(20);
      const zip = buildZip(entries);
      saveBlob("carousel-slides.zip", new Blob([zip as BlobPart], { type: "application/zip" }));
      flash("ZIP saved with " + entries.length + " image" + (entries.length === 1 ? "" : "s") + ".");
    } catch {
      flash("Could not build the ZIP. Try fewer slides or a smaller size.", true);
    } finally {
      setBusy("");
    }
  }

  async function shareSlides(all: boolean) {
    if (busy !== "") return;
    const nav = navigator as unknown as { share?: (d: object) => Promise<void>; canShare?: (d: object) => boolean };
    const doShare = nav.share;
    if (typeof doShare !== "function") {
      flash("Sharing is not available in this browser. Use Download instead.", true);
      return;
    }
    setBusy("Preparing...");
    try {
      const files: File[] = [];
      const idx = all ? doc.slides.map((_, i) => i) : [cur];
      for (const i of idx) {
        const blob = await slideBlob(i, mime, quality / 100);
        files.push(new File([blob], exportName(i, ext), { type: blob.type }));
      }
      if (typeof nav.canShare === "function" && !nav.canShare({ files })) {
        flash("Your browser cannot share these image files. Use Download.", true);
        return;
      }
      await doShare.call(navigator, { files, title: "Carousel slides" });
    } catch (e) {
      if (!(e instanceof Error && e.name === "AbortError")) {
        flash("Sharing failed. Use Download instead.", true);
      }
    } finally {
      setBusy("");
    }
  }

  async function copyImage() {
    if (busy !== "") return;
    try {
      const CI = (window as unknown as { ClipboardItem?: new (items: { [key: string]: Blob }) => object }).ClipboardItem;
      if (typeof CI !== "function") {
        flash("Your browser cannot copy images. Use Download or Share.", true);
        return;
      }
      const blob = await slideBlob(cur, "image/png", 1);
      const item = new CI({ "image/png": blob });
      await navigator.clipboard.write([item as unknown as ClipboardItem]);
      flash("Slide image copied. Paste it into a chat or a note.");
    } catch {
      flash("Your browser blocked copying the image. Use Download or Share.", true);
    }
  }

  async function doCopy(text: string, what: string) {
    const ok = await copyText(text);
    flash(ok ? what + " copied." : "Copy failed. Select the text and copy it by hand.", !ok);
  }

  let contrastText = "";
  if (st.bgMode === "photo") {
    contrastText = "Photo background: if the text is hard to read, raise the dark overlay or turn on the text shadow.";
  } else {
    const a = contrastOf(st.textColor, st.c1);
    const b = st.bgMode === "gradient" ? contrastOf(st.textColor, st.c2) : a;
    const worst = Math.min(a, b);
    contrastText = "Text contrast about " + worst.toFixed(1) + ":1, " + ratioWord(worst) + ".";
  }

  const slideText = doc.slides[cur] ?? "";
  const isBusy = busy !== "";

  return (
    <div className="space-y-4">
      <div
        ref={previewRef}
        className="card p-3"
        style={dragOver ? activeStyle : undefined}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Preview</h2>
          <span className="text-sm opacity-70">
            {dim.label} ({dim.w} x {dim.h})
          </span>
        </div>
        <div
          className="mt-2"
          style={{
            aspectRatio: dim.w + " / " + dim.h,
            width: "min(100%, " + ((60 * dim.w) / dim.h).toFixed(2) + "vh)",
            margin: "0.5rem auto 0",
          }}
        >
          <canvas ref={canvasRef} aria-label="Preview of the current slide" className="block h-full w-full rounded-lg border" style={borderStyle} />
        </div>
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {doc.slides.map((_, i) => (
            <Chip key={i} on={i === cur} onClick={() => setCur(i)} label={"Slide " + (i + 1)}>
              {i + 1}
            </Chip>
          ))}
        </div>
        <p className="mt-2 text-sm opacity-80">
          Slide {cur + 1} of {total}. Text size {fitSize}
          {st.autoFit ? " (auto-fit)" : ""}. {contrastText}
        </p>
        {overflow ? (
          <div role="alert" className="mt-2 rounded-lg border p-3 text-sm" style={amberStyle}>
            This slide has more text than fits at this size. Turn on Auto-fit, shorten the text, or lower the padding.
          </div>
        ) : null}
        {msg.text !== "" ? (
          <p role="status" aria-live="polite" className="mt-2 rounded-lg border p-2 text-sm" style={msg.bad ? redStyle : activeStyle}>
            {msg.text}
          </p>
        ) : null}
        {notice.text !== "" ? (
          <div role="alert" className="mt-2 rounded-lg border p-3 text-sm" style={amberStyle}>
            <p>{notice.text}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {notice.refresh ? (
                <button type="button" className={"btn-primary " + BTN} onClick={() => window.location.reload()}>
                  Refresh page
                </button>
              ) : null}
              <button type="button" className={"btn-secondary " + BTN} onClick={() => setNotice({ text: "", refresh: false })}>
                Dismiss
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <div className="card p-3">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Editor sections">
          {TABS.map((t) => (
            <Chip key={t.id} on={tab === t.id} onClick={() => setTab(t.id)}>
              {t.label}
            </Chip>
          ))}
        </div>

        {tab === "slides" ? (
          <div className="mt-3">
            <label htmlFor="slide-text" className="text-sm font-medium">
              Text for slide {cur + 1}
            </label>
            <textarea
              id="slide-text"
              className="input mt-1 min-h-36 w-full"
              value={slideText}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type here. Wrap a word in stars to highlight it."
            />
            <p className="mt-1 text-xs opacity-70">
              {slideText.length}/{MAX_SLIDE_CHARS} characters. Stars around words, like *this*, colour them with your accent colour.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className={"btn-secondary " + BTN} onClick={addSlide}>
                <Svg d={ICON_PLUS} /> Add slide
              </button>
              <button type="button" className={"btn-secondary " + BTN} onClick={duplicateSlide}>
                <Svg d={ICON_COPY} /> Duplicate
              </button>
              <button type="button" className={"btn-secondary " + BTN} onClick={() => moveSlide(-1)} disabled={cur === 0}>
                <Svg d={ICON_LEFT} /> Move left
              </button>
              <button type="button" className={"btn-secondary " + BTN} onClick={() => moveSlide(1)} disabled={cur >= total - 1}>
                Move right <Svg d={ICON_RIGHT} />
              </button>
              <button type="button" className={"btn-ghost " + BTN} onClick={deleteSlide}>
                <Svg d={ICON_TRASH} /> Delete slide
              </button>
            </div>

            <div className="mt-4 rounded-lg border p-3" style={borderStyle}>
              <label htmlFor="paste-post" className="text-sm font-medium">
                Paste a whole post and split it into slides
              </label>
              <textarea
                id="paste-post"
                className="input mt-1 min-h-28 w-full"
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder="Separate slides with a blank line, or with a line that has three dashes."
              />
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" className={"btn-primary " + BTN} onClick={() => makeSlides(true)}>
                  Replace all slides
                </button>
                <button type="button" className={"btn-secondary " + BTN} onClick={() => makeSlides(false)}>
                  Add after this slide
                </button>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className={"btn-secondary " + BTN} onClick={loadExample}>
                Load example
              </button>
              <button type="button" className={"btn-secondary " + BTN} onClick={() => void doCopy(slideText, "Slide text")}>
                <Svg d={ICON_COPY} /> Copy slide text
              </button>
              <button type="button" className={"btn-secondary " + BTN} onClick={() => void doCopy(doc.slides.join("\n\n---\n\n"), "All slide text")}>
                <Svg d={ICON_COPY} /> Copy all text
              </button>
              <button type="button" className={"btn-ghost " + BTN} onClick={startOver}>
                Start over
              </button>
            </div>
          </div>
        ) : null}

        {tab === "look" ? (
          <div className="mt-3">
            <p className="text-sm font-medium">Size</p>
            <div className="mt-1 flex flex-wrap gap-2">
              {SIZES.map((z) => (
                <Chip key={z.id} on={st.sizeId === z.id} onClick={() => setStyle({ sizeId: z.id })}>
                  {z.label}
                </Chip>
              ))}
            </div>
            <p className="mt-1 text-xs opacity-70">{dim.note}. Platforms change their advice now and then, so check the app if a post gets cropped.</p>

            <p className="mt-4 text-sm font-medium">Themes</p>
            <div className="mt-1 flex flex-wrap gap-2">
              {THEMES.map((t) => (
                <Chip
                  key={t.id}
                  on={st.c1 === t.c1 && st.c2 === t.c2}
                  onClick={() =>
                    setStyle({
                      c1: t.c1,
                      c2: t.c2,
                      textColor: t.text,
                      accent: t.accent,
                      bgMode: st.bgMode === "photo" ? "photo" : "gradient",
                    })
                  }
                >
                  <span
                    className="mr-1 inline-block h-4 w-4 rounded-full border align-middle"
                    style={{ background: "linear-gradient(135deg, " + t.c1 + ", " + t.c2 + ")", borderColor: "rgba(128,128,128,0.5)" }}
                  />
                  {t.name}
                </Chip>
              ))}
            </div>

            <p className="mt-4 text-sm font-medium">Background</p>
            <div className="mt-1 flex flex-wrap gap-2">
              <Chip on={st.bgMode === "gradient"} onClick={() => setStyle({ bgMode: "gradient" })}>
                Gradient
              </Chip>
              <Chip on={st.bgMode === "solid"} onClick={() => setStyle({ bgMode: "solid" })}>
                Solid colour
              </Chip>
              <Chip
                on={st.bgMode === "photo"}
                onClick={() => {
                  if (!hasBg) {
                    flash("Choose or take a photo first.", true);
                    return;
                  }
                  setStyle({ bgMode: "photo" });
                }}
              >
                Photo
              </Chip>
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4">
              <ColorRow label={st.bgMode === "solid" ? "Background" : "Colour 1"} value={st.c1} onChange={(v) => setStyle({ c1: v })} />
              {st.bgMode === "gradient" ? <ColorRow label="Colour 2" value={st.c2} onChange={(v) => setStyle({ c2: v })} /> : null}
            </div>
            {st.bgMode === "gradient" ? (
              <Slider label="Gradient angle" value={st.angle} min={0} max={360} step={5} suffix=" deg" onChange={(v) => setStyle({ angle: v })} />
            ) : null}

            <div className="mt-4 rounded-lg border p-3" style={borderStyle}>
              <p className="text-sm font-medium">Background photo</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <label className={"btn-primary cursor-pointer " + BTN}>
                  <Svg d={ICON_IMAGE} /> Choose photo
                  <input key={pickKey} type="file" accept="image/*" className="sr-only" onChange={onPick} />
                </label>
                <label className={"btn-secondary cursor-pointer " + BTN}>
                  Take photo
                  <input key={camKey} type="file" accept="image/*" capture="environment" className="sr-only" onChange={onPick} />
                </label>
                <button type="button" className={"btn-ghost " + BTN} onClick={removeBg} disabled={!hasBg}>
                  Remove photo
                </button>
              </div>
              <p className="mt-1 text-xs opacity-70">
                {hasBg ? "Using: " + bgName : "You can also drop a photo onto the preview."}
              </p>
              <Slider label="Dark overlay" value={st.overlay} min={0} max={90} step={5} suffix="%" onChange={(v) => setStyle({ overlay: v })} />
              <div className="mt-2">
                <Chip on={st.panorama} onClick={() => setStyle({ panorama: !st.panorama })}>
                  Panorama across slides: {st.panorama ? "on" : "off"}
                </Chip>
              </div>
            </div>
          </div>
        ) : null}

        {tab === "text" ? (
          <div className="mt-3">
            <p className="text-sm font-medium">Font</p>
            <div className="mt-1 flex flex-wrap gap-2">
              {FONTS.map((f) => (
                <Chip key={f.id} on={st.font === f.id} onClick={() => setStyle({ font: f.id })}>
                  {f.name}
                </Chip>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Chip on={st.autoFit} onClick={() => setStyle({ autoFit: !st.autoFit })}>
                Auto-fit: {st.autoFit ? "on" : "off"}
              </Chip>
              <Chip on={st.bold} onClick={() => setStyle({ bold: !st.bold })}>
                Bold
              </Chip>
              <Chip on={st.italic} onClick={() => setStyle({ italic: !st.italic })}>
                Italic
              </Chip>
              <Chip on={st.upper} onClick={() => setStyle({ upper: !st.upper })}>
                UPPERCASE
              </Chip>
              <Chip on={st.shadow} onClick={() => setStyle({ shadow: !st.shadow })}>
                Shadow
              </Chip>
              <Chip on={st.quoteMark} onClick={() => setStyle({ quoteMark: !st.quoteMark })}>
                Quote mark
              </Chip>
            </div>
            <Slider label="Text size" value={st.fontSize} min={24} max={150} step={2} suffix="" disabled={st.autoFit} onChange={(v) => setStyle({ fontSize: v })} />
            <p className="mt-1 text-xs opacity-70">The size slider works when Auto-fit is off.</p>
            <p className="mt-3 text-sm font-medium">Align</p>
            <div className="mt-1 flex flex-wrap gap-2">
              <Chip on={st.align === "left"} onClick={() => setStyle({ align: "left" })}>
                Left
              </Chip>
              <Chip on={st.align === "center"} onClick={() => setStyle({ align: "center" })}>
                Centre
              </Chip>
              <Chip on={st.align === "right"} onClick={() => setStyle({ align: "right" })}>
                Right
              </Chip>
              <Chip on={st.valign === "top"} onClick={() => setStyle({ valign: "top" })}>
                Top
              </Chip>
              <Chip on={st.valign === "middle"} onClick={() => setStyle({ valign: "middle" })}>
                Middle
              </Chip>
              <Chip on={st.valign === "bottom"} onClick={() => setStyle({ valign: "bottom" })}>
                Bottom
              </Chip>
            </div>
            <Slider label="Line height" value={st.lineHeight} min={1} max={2} step={0.05} suffix="" onChange={(v) => setStyle({ lineHeight: Math.round(v * 100) / 100 })} />
            <Slider label="Padding" value={st.padding} min={30} max={160} step={5} suffix="" onChange={(v) => setStyle({ padding: v })} />
            <div className="mt-2 flex flex-wrap gap-x-4">
              <ColorRow label="Text colour" value={st.textColor} onChange={(v) => setStyle({ textColor: v })} />
              <ColorRow label="Highlight colour" value={st.accent} onChange={(v) => setStyle({ accent: v })} />
            </div>
          </div>
        ) : null}

        {tab === "extras" ? (
          <div className="mt-3">
            <label htmlFor="handle" className="text-sm font-medium">
              Your handle or name (shown at the bottom left)
            </label>
            <input
              id="handle"
              type="text"
              className="input mt-1 w-full"
              maxLength={40}
              value={st.handle}
              onChange={(e) => setStyle({ handle: e.target.value })}
              placeholder="@yourname"
            />
            <div className="mt-3 flex flex-wrap gap-2">
              <Chip on={st.pageNum} onClick={() => setStyle({ pageNum: !st.pageNum })}>
                Page numbers: {st.pageNum ? "on" : "off"}
              </Chip>
              <Chip on={st.swipeHint} onClick={() => setStyle({ swipeHint: !st.swipeHint })}>
                Swipe hint: {st.swipeHint ? "on" : "off"}
              </Chip>
            </div>
            <p className="mt-2 text-xs opacity-70">The swipe hint is skipped on the last slide. Your handle, style and export format are remembered on this device.</p>
            <div className="mt-3">
              <button type="button" className={"btn-ghost " + BTN} onClick={resetStyle}>
                Reset style
              </button>
            </div>
          </div>
        ) : null}

        {tab === "export" ? (
          <div className="mt-3">
            <p className="text-sm font-medium">Format</p>
            <div className="mt-1 flex flex-wrap gap-2">
              <Chip on={fmt === "png"} onClick={() => setFmt("png")}>
                PNG (sharpest)
              </Chip>
              <Chip on={fmt === "jpg"} onClick={() => setFmt("jpg")}>
                JPG (smaller)
              </Chip>
            </div>
            {fmt === "jpg" ? (
              <Slider label="JPG quality" value={quality} min={50} max={100} step={1} suffix="%" onChange={(v) => setQuality(v)} />
            ) : null}
            <p className="mt-2 text-sm opacity-80">
              Each slide exports at {dim.w} x {dim.h} pixels. {total} slide{total === 1 ? "" : "s"} in the ZIP.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className={"btn-primary " + BTN} onClick={() => void downloadCurrent()} disabled={isBusy}>
                <Svg d={ICON_DOWNLOAD} /> Download this slide
              </button>
              <button type="button" className={"btn-primary " + BTN} onClick={() => void downloadZip()} disabled={isBusy}>
                <Svg d={ICON_DOWNLOAD} /> Download all as ZIP
              </button>
              {canShare ? (
                <button type="button" className={"btn-secondary " + BTN} onClick={() => void shareSlides(false)} disabled={isBusy}>
                  <Svg d={ICON_SHARE} /> Share this slide
                </button>
              ) : null}
              {canShare ? (
                <button type="button" className={"btn-secondary " + BTN} onClick={() => void shareSlides(true)} disabled={isBusy}>
                  <Svg d={ICON_SHARE} /> Share all slides
                </button>
              ) : null}
              <button type="button" className={"btn-secondary " + BTN} onClick={() => void copyImage()} disabled={isBusy}>
                <Svg d={ICON_COPY} /> Copy image
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <div className="card p-4">
        <h2 className="text-base font-semibold">What this tool can do, and its limits</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm opacity-90">
          <li>Up to {MAX_SLIDES} slides, {MAX_SLIDE_CHARS} characters each. Style is shared by all slides so the set looks consistent.</li>
          <li>Five sizes, 12 themes, gradient, solid or photo backgrounds. No watermark is added, ever.</li>
          <li>One background photo at a time: JPG, PNG, WebP, GIF (first frame), BMP or AVIF, up to 25 MB. It is scaled to 4096 pixels on the long side. HEIC and SVG do not open.</li>
          <li>Panorama needs a wide photo and at least two slides. Photos are not part of Undo.</li>
          <li>Fonts are the ones on your device, so the look can differ between phones. The exported picture is fixed once saved.</li>
          <li>Urdu and Arabic are shaped by your browser and flow right to left. Check one slide before making many.</li>
          <li>Everything is drawn in your browser and nothing is uploaded. Your text and photo are not remembered after you close the page, so download first.</li>
          <li>Very large exports on an old phone can run out of memory. If that happens, use a smaller size or fewer slides.</li>
        </ul>
      </div>

      <div className="sticky bottom-0 z-10 rounded-xl border p-2" style={{ ...borderStyle, background: "rgba(128,128,128,0.2)", backdropFilter: "blur(10px)" }}>
        {isBusy ? (
          <p role="status" className="px-1 pb-2 text-sm">
            {busy}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={"btn-secondary px-3 " + BTN} aria-label="Previous slide" onClick={() => setCur(Math.max(0, cur - 1))} disabled={cur === 0}>
            <Svg d={ICON_LEFT} />
          </button>
          <span className="min-w-12 text-center text-sm">
            {cur + 1}/{total}
          </span>
          <button type="button" className={"btn-secondary px-3 " + BTN} aria-label="Next slide" onClick={() => setCur(Math.min(total - 1, cur + 1))} disabled={cur >= total - 1}>
            <Svg d={ICON_RIGHT} />
          </button>
          <button type="button" className={"btn-secondary px-3 " + BTN} onClick={undo} disabled={hist.undo === 0}>
            <Svg d={ICON_UNDO} /> Undo
          </button>
          <button type="button" className={"btn-secondary px-3 " + BTN} onClick={redo} disabled={hist.redo === 0}>
            <Svg d={ICON_REDO} /> Redo
          </button>
          <button type="button" className={"btn-primary px-3 " + BTN} onClick={() => void downloadCurrent()} disabled={isBusy}>
            <Svg d={ICON_DOWNLOAD} /> Slide
          </button>
          <button type="button" className={"btn-primary px-3 " + BTN} onClick={() => void downloadZip()} disabled={isBusy}>
            <Svg d={ICON_DOWNLOAD} /> ZIP
          </button>
        </div>
      </div>
    </div>
  );
}
