"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ChangeEvent, DragEvent, ReactNode } from "react";
import Link from "next/link";
import {
  ASPECTS,
  COLOR_CHOICES,
  DELAYS,
  FADES,
  HOLDS,
  MAX_FRAMES,
  MAX_IMAGES,
  MAX_IMAGE_BYTES,
  MAX_TOTAL_BYTES,
  MAX_TOTAL_PIXELS,
  PRESETS,
  SIDES,
  buildGif,
  ensureGifName,
  formatBytes,
  makeThumb,
  outputSize,
  planFrames,
} from "../../lib/images-gif-engine";
import type { GifOptions } from "../../lib/images-gif-engine";

const STORAGE_KEY = "tgp-images-gif-settings";
const IMAGE_EXTS: string[] = ["jpg", "jpeg", "png", "webp", "gif", "bmp", "avif", "heic", "heif"];
const ICON_COPY = "M9 9h11v11H9z M5 15H4V4h11v1";
const ICON_DOWNLOAD = "M12 3v12 M7 10l5 5 5-5 M4 21h16";
const ICON_SHARE = "M4 12v7h16v-7 M12 16V3 M7 8l5-5 5 5";
const ICON_RESET = "M3 12a9 9 0 1 0 3-6.7 M3 4v5h5";
const ICON_TRASH = "M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13";
const ICON_UPLOAD = "M12 21V9 M7 14l5-5 5 5 M4 3h16";
const ICON_CAMERA = "M4 7h4l2-3h4l2 3h4v12H4z M12 17a4 4 0 1 0 0-8a4 4 0 0 0 0 8z";
const ICON_UNDO = "M9 14L4 9l5-5 M4 9h10a6 6 0 0 1 0 12h-3";
const ICON_REDO = "M15 14l5-5-5-5 M20 9H10a6 6 0 0 0 0 12h3";
const ICON_X = "M6 6l12 12 M18 6L6 18";
const ICON_PLAY = "M7 4l13 8-13 8z";
const ICON_STOP = "M6 6h12v12H6z";
const ICON_SPARK = "M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z";

const btn =
  "btn-secondary inline-flex min-h-11 items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
const primary =
  "btn-primary inline-flex min-h-11 items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
const tiny =
  "btn-secondary inline-flex min-h-10 flex-1 items-center justify-center px-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed";
const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = {
  borderColor: "rgba(34,197,94,0.8)",
  background: "rgba(34,197,94,0.15)",
};

interface Item {
  id: number;
  name: string;
  blob: Blob;
  w: number;
  h: number;
  thumb: string;
  hold: number;
}

interface Result {
  url: string;
  blob: Blob;
  frames: number;
  w: number;
  h: number;
  sec: number;
}

interface Saved {
  side: number;
  aspectId: string;
  fit: string;
  bg: string;
  colors: number;
  dither: boolean;
  delay: number;
  fade: number;
  loopForever: boolean;
  pingPong: boolean;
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

export default function ImagesGifTool() {
  const [items, setItems] = useState<Item[]>([]);
  const itemsRef = useRef<Item[]>([]);
  const past = useRef<Item[][]>([]);
  const future = useRef<Item[][]>([]);
  const idRef = useRef(1);
  const cancelRef = useRef(false);
  const urlRef = useRef("");
  const pickRef = useRef<HTMLInputElement>(null);
  const camRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const addRef = useRef<(files: File[]) => void>(() => undefined);

  const [side, setSide] = useState<number>(480);
  const [aspectId, setAspectId] = useState<string>("first");
  const [fit, setFit] = useState<string>("fit");
  const [bg, setBg] = useState<string>("white");
  const [colors, setColors] = useState<number>(128);
  const [dither, setDither] = useState<boolean>(true);
  const [delay, setDelay] = useState<number>(1);
  const [fade, setFade] = useState<number>(0);
  const [loopForever, setLoopForever] = useState<boolean>(true);
  const [pingPong, setPingPong] = useState<boolean>(false);
  const [loaded, setLoaded] = useState<boolean>(false);
  const [tab, setTab] = useState<string>("size");
  const [canUndo, setCanUndo] = useState<boolean>(false);
  const [canRedo, setCanRedo] = useState<boolean>(false);
  const [adding, setAdding] = useState<string>("");
  const [busy, setBusy] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [notice, setNotice] = useState<string>("");
  const [noticeBad, setNoticeBad] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [dragOver, setDragOver] = useState<boolean>(false);
  const [pickGen, setPickGen] = useState<number>(0);
  const [camGen, setCamGen] = useState<number>(0);
  const [fileName, setFileName] = useState<string>("images-slideshow");
  const [result, setResult] = useState<Result>({ url: "", blob: new Blob([]), frames: 0, w: 0, h: 0, sec: 0 });
  const [hasResult, setHasResult] = useState<boolean>(false);
  const [previewing, setPreviewing] = useState<boolean>(false);
  const [pIdx, setPIdx] = useState<number>(0);
  const [canShareFiles, setCanShareFiles] = useState<boolean>(false);
  const [canCopyGif, setCanCopyGif] = useState<boolean>(false);

  const flash = useCallback((message: string, bad?: boolean) => {
    setNotice(message);
    setNoticeBad(bad === true);
    window.setTimeout(() => setNotice(""), 3500);
  }, []);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const s = JSON.parse(raw) as Partial<Saved>;
        if (typeof s.side === "number" && SIDES.some((d) => d === s.side)) setSide(s.side);
        if (typeof s.aspectId === "string" && ASPECTS.some((a) => a.id === s.aspectId)) setAspectId(s.aspectId);
        if (typeof s.fit === "string" && ["fit", "fill"].includes(s.fit)) setFit(s.fit);
        if (typeof s.bg === "string" && ["white", "black", "transparent"].includes(s.bg)) setBg(s.bg);
        if (typeof s.colors === "number" && COLOR_CHOICES.some((c) => c === s.colors)) setColors(s.colors);
        if (typeof s.dither === "boolean") setDither(s.dither);
        if (typeof s.delay === "number" && DELAYS.some((d) => d === s.delay)) setDelay(s.delay);
        if (typeof s.fade === "number" && FADES.some((f) => f.n === s.fade)) setFade(s.fade);
        if (typeof s.loopForever === "boolean") setLoopForever(s.loopForever);
        if (typeof s.pingPong === "boolean") setPingPong(s.pingPong);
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
      const data: Saved = { side, aspectId, fit, bg, colors, dither, delay, fade, loopForever, pingPong };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      return undefined;
    }
    return undefined;
  }, [loaded, side, aspectId, fit, bg, colors, dither, delay, fade, loopForever, pingPong]);

  useEffect(() => {
    setCanShareFiles(typeof navigator.share === "function" && typeof navigator.canShare === "function");
    const ci = (window as unknown as { ClipboardItem?: { supports?: (t: string) => boolean } }).ClipboardItem;
    let ok = false;
    if (ci && typeof ci.supports === "function") {
      try {
        ok = ci.supports("image/gif") === true;
      } catch {
        ok = false;
      }
    }
    setCanCopyGif(ok && !!navigator.clipboard && typeof navigator.clipboard.write === "function");
    return undefined;
  }, []);

  useEffect(() => {
    return () => {
      if (urlRef.current.length > 0) URL.revokeObjectURL(urlRef.current);
    };
  }, []);

  useEffect(() => {
    if (!previewing) return undefined;
    if (items.length < 1) return undefined;
    const cur = items[pIdx % items.length];
    const sec = cur ? (cur.hold > 0 ? cur.hold : delay) : delay;
    const id = window.setTimeout(() => setPIdx((p) => p + 1), Math.max(100, sec * 1000));
    return () => window.clearTimeout(id);
  }, [previewing, pIdx, items, delay]);

  useEffect(() => {
    const onPaste = (ev: ClipboardEvent) => {
      const files = ev.clipboardData ? Array.from(ev.clipboardData.files) : [];
      const imgs = files.filter((f) => f.type.startsWith("image/"));
      if (imgs.length > 0) addRef.current(imgs);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);

  const commitList = useCallback((next: Item[], record: boolean) => {
    if (record) {
      past.current.push(itemsRef.current);
      if (past.current.length > 40) past.current.shift();
      future.current = [];
    }
    itemsRef.current = next;
    setItems(next);
    setCanUndo(past.current.length > 0);
    setCanRedo(future.current.length > 0);
  }, []);

  function undo() {
    const prev = past.current.pop();
    if (!prev) return;
    future.current.push(itemsRef.current);
    itemsRef.current = prev;
    setItems(prev);
    setCanUndo(past.current.length > 0);
    setCanRedo(future.current.length > 0);
  }

  function redo() {
    const nxt = future.current.pop();
    if (!nxt) return;
    past.current.push(itemsRef.current);
    itemsRef.current = nxt;
    setItems(nxt);
    setCanUndo(past.current.length > 0);
    setCanRedo(future.current.length > 0);
  }

  function dropResult() {
    if (urlRef.current.length > 0) URL.revokeObjectURL(urlRef.current);
    urlRef.current = "";
    setHasResult(false);
    setResult({ url: "", blob: new Blob([]), frames: 0, w: 0, h: 0, sec: 0 });
  }

  async function addFiles(files: File[]) {
    if (files.length === 0) return;
    if (busy) return;
    setError("");
    const base = itemsRef.current;
    let total = 0;
    for (const it of base) total += it.blob.size;
    const added: Item[] = [];
    const problems: string[] = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      if (!f) continue;
      if (base.length + added.length >= MAX_IMAGES) {
        problems.push("Stopped at " + MAX_IMAGES + " photos, which is the limit.");
        break;
      }
      const ext = (f.name.split(".").pop() ?? "").toLowerCase();
      if (ext === "svg") {
        problems.push(f.name + " is an SVG. Convert it to PNG first with the SVG to PNG tool.");
        continue;
      }
      const okType = f.type.startsWith("image/") ? true : IMAGE_EXTS.includes(ext);
      if (!okType) {
        problems.push(f.name + " is not a photo.");
        continue;
      }
      if (f.size > MAX_IMAGE_BYTES) {
        problems.push(f.name + " is bigger than 50 MB.");
        continue;
      }
      if (total + f.size > MAX_TOTAL_BYTES) {
        problems.push("Stopped because the photos together would pass 300 MB. Make the GIF first, then start a new one.");
        break;
      }
      setAdding("Adding photo " + (i + 1) + " of " + files.length + "...");
      let buf: ArrayBuffer;
      try {
        buf = await f.arrayBuffer();
      } catch {
        problems.push("Your phone stopped this page from reading " + f.name + ". Tap Add photos again, or Refresh page.");
        break;
      }
      const blob = new Blob([buf], { type: f.type });
      try {
        const th = await makeThumb(blob, 240);
        total += f.size;
        const id = idRef.current;
        idRef.current = id + 1;
        added.push({ id, name: f.name, blob, w: th.w, h: th.h, thumb: th.url, hold: 0 });
      } catch (err) {
        const msg = err instanceof Error ? err.message : "";
        problems.push(
          msg === "too-large"
            ? f.name + " has too many pixels for this browser."
            : f.name + " could not be opened. HEIC or HEIF photos are not supported everywhere, so save a JPG or PNG copy."
        );
      }
    }
    setAdding("");
    if (added.length > 0) {
      commitList(base.concat(added), true);
      dropResult();
      flash(added.length === 1 ? "1 photo added." : added.length + " photos added.");
    }
    if (problems.length > 0) {
      setError(problems.slice(0, 4).join(" ") + (problems.length > 4 ? " And " + (problems.length - 4) + " more." : ""));
    }
  }

  addRef.current = (files: File[]) => {
    void addFiles(files);
  };

  function onPick(e: ChangeEvent<HTMLInputElement>) {
    const list = e.target.files ? Array.from(e.target.files) : [];
    if (list.length > 0) void addFiles(list);
    setPickGen((g) => g + 1);
  }

  function onCam(e: ChangeEvent<HTMLInputElement>) {
    const list = e.target.files ? Array.from(e.target.files) : [];
    if (list.length > 0) void addFiles(list);
    setCamGen((g) => g + 1);
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragOver(false);
    const list = e.dataTransfer.files ? Array.from(e.dataTransfer.files) : [];
    if (list.length > 0) void addFiles(list);
  }

  function move(index: number, dir: number) {
    const list = itemsRef.current.slice();
    const to = index + dir;
    if (to < 0) return;
    if (to >= list.length) return;
    const a = list[index];
    const b = list[to];
    if (!a) return;
    if (!b) return;
    list[index] = b;
    list[to] = a;
    commitList(list, true);
    dropResult();
  }

  function duplicate(index: number) {
    const list = itemsRef.current.slice();
    const src = list[index];
    if (!src) return;
    if (list.length >= MAX_IMAGES) {
      flash("You reached the limit of " + MAX_IMAGES + " photos.", true);
      return;
    }
    const id = idRef.current;
    idRef.current = id + 1;
    list.splice(index + 1, 0, { ...src, id });
    commitList(list, true);
    dropResult();
  }

  function removeAt(index: number) {
    const list = itemsRef.current.slice();
    list.splice(index, 1);
    commitList(list, true);
    dropResult();
  }

  function setHold(index: number, value: number) {
    const list = itemsRef.current.slice();
    const src = list[index];
    if (!src) return;
    list[index] = { ...src, hold: value };
    commitList(list, true);
    dropResult();
  }

  function sortByName() {
    const list = itemsRef.current.slice();
    list.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    commitList(list, true);
    dropResult();
  }

  function reverseList() {
    commitList(itemsRef.current.slice().reverse(), true);
    dropResult();
  }

  function shuffleList() {
    const list = itemsRef.current.slice();
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const a = list[i];
      const b = list[j];
      if (a && b) {
        list[i] = b;
        list[j] = a;
      }
    }
    commitList(list, true);
    dropResult();
  }

  function clearAll() {
    commitList([], true);
    dropResult();
    setPreviewing(false);
    setError("");
  }

  function applyPreset(id: string) {
    const p = PRESETS.find((x) => x.id === id);
    if (!p) return;
    setSide(p.side);
    setColors(p.colors);
    setDither(p.dither);
  }

  function resetOptions() {
    setSide(480);
    setAspectId("first");
    setFit("fit");
    setBg("white");
    setColors(128);
    setDither(true);
    setDelay(1);
    setFade(0);
    setLoopForever(true);
    setPingPong(false);
    flash("Options reset.");
  }

  const first = items[0];
  const fw = first ? first.w : 0;
  const fh = first ? first.h : 0;
  const dims = outputSize(aspectId, side, fw, fh);
  const opts: GifOptions = {
    width: dims.w,
    height: dims.h,
    fit,
    bg,
    colors,
    dither,
    delay,
    fade,
    loopForever,
    pingPong,
  };
  const plan = planFrames(
    items.map((it) => it.hold),
    opts
  );
  const frames = plan.length;
  let totalCs = 0;
  for (const p of plan) totalCs += p.cs;
  const seconds = totalCs / 100;
  const tooMany = frames > MAX_FRAMES;
  const tooBig = frames * dims.w * dims.h > MAX_TOTAL_PIXELS;
  let totalBytes = 0;
  for (const it of items) totalBytes += it.blob.size;
  const transparent = bg === "transparent";
  const canMake = items.length >= 2 && !tooMany && !tooBig && !busy && adding.length === 0;
  const showIdx = items.length > 0 ? pIdx % items.length : 0;
  const showItem = items[showIdx];
  const previewBg = bg === "black" ? "#000000" : bg === "transparent" ? "rgba(128,128,128,0.25)" : "#ffffff";

  async function makeGif() {
    if (busy) return;
    if (items.length < 2) {
      flash("Add at least 2 photos first.", true);
      return;
    }
    if (tooMany) {
      flash("That is more than " + MAX_FRAMES + " frames. Use fewer photos or turn fades down.", true);
      return;
    }
    if (tooBig) {
      flash("The GIF would be too heavy for this browser. Pick a smaller size.", true);
      return;
    }
    setError("");
    dropResult();
    setPreviewing(false);
    cancelRef.current = false;
    setProgress(0);
    setBusy(true);
    try {
      const res = await buildGif(
        items.map((it) => ({ blob: it.blob, hold: it.hold })),
        opts,
        (d, t) => setProgress(t > 0 ? Math.round((d / t) * 100) : 0),
        () => cancelRef.current
      );
      const url = URL.createObjectURL(res.blob);
      urlRef.current = url;
      setResult({
        url,
        blob: res.blob,
        frames: res.frames,
        w: res.width,
        h: res.height,
        sec: res.durationMs / 1000,
      });
      setHasResult(true);
      flash("GIF ready: " + formatBytes(res.blob.size) + ".");
      window.setTimeout(() => {
        if (resultRef.current) resultRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 150);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (msg === "cancelled") {
        flash("Cancelled.");
      } else {
        setError(
          "Could not make the GIF. Try a smaller size, fewer photos or fewer colours. If your phone is low on memory, tap Refresh page and try again."
        );
      }
    }
    setBusy(false);
  }

  function cancelMake() {
    cancelRef.current = true;
  }

  function downloadGif() {
    if (!hasResult) return;
    saveBlob(ensureGifName(fileName), result.blob);
    flash("GIF saved.");
  }

  async function copyGif() {
    if (!hasResult) return;
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/gif": result.blob })]);
      flash("GIF copied. Paste it into a chat.");
    } catch {
      flash("Could not copy the GIF here. Use Download.", true);
    }
  }

  async function shareGif() {
    if (!hasResult) return;
    try {
      const file = new File([result.blob], ensureGifName(fileName), { type: "image/gif" });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: "My GIF" });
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
      "Photos: " + items.length +
      "\nFrames: " + (hasResult ? result.frames : frames) +
      "\nSize: " + (hasResult ? result.w + " x " + result.h : dims.w + " x " + dims.h) + " px" +
      "\nLength: " + (hasResult ? result.sec : seconds).toFixed(1) + " s" +
      (hasResult ? "\nFile: " + formatBytes(result.blob.size) : "");
    const ok = await copyText(text);
    flash(ok ? "Info copied." : "Could not copy.", !ok);
  }

  const working = adding.length > 0;

  return (
    <div className="space-y-4">
      <section className="card space-y-4">
        <h2 className="text-lg font-semibold">1. Add your photos</h2>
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
            {items.length > 0
              ? items.length + " photos added (" + formatBytes(totalBytes) + "). Add more, or scroll down to arrange them."
              : "Pick two or more photos from your phone, take new ones, drop them here, or paste them."}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" className={primary} disabled={busy || working} onClick={() => pickRef.current?.click()}>
              <Svg d={ICON_UPLOAD} /> Add photos
            </button>
            <button type="button" className={btn} disabled={busy || working} onClick={() => camRef.current?.click()}>
              <Svg d={ICON_CAMERA} /> Take photo
            </button>
            {items.length > 0 ? (
              <button type="button" className={btn} disabled={busy || working} onClick={clearAll}>
                <Svg d={ICON_TRASH} /> Clear all
              </button>
            ) : null}
          </div>
          <input key={"pick" + pickGen} ref={pickRef} type="file" accept="image/*" multiple className="hidden" onChange={onPick} />
          <input key={"cam" + camGen} ref={camRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={onCam} />
        </div>
        {working ? (
          <p role="status" aria-live="polite" className="text-sm opacity-80">{adding}</p>
        ) : null}
        {error.length > 0 ? (
          <div className="rounded-lg border p-3 text-sm" style={{ borderColor: "rgba(220,38,38,0.6)" }}>
            <p className="text-red-600">{error}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className={btn} onClick={() => setError("")}>
                <Svg d={ICON_X} /> Dismiss
              </button>
              <button type="button" className={btn} onClick={() => pickRef.current?.click()}>
                <Svg d={ICON_UPLOAD} /> Add photos again
              </button>
              <button type="button" className={btn} onClick={() => window.location.reload()}>
                <Svg d={ICON_RESET} /> Refresh page
              </button>
            </div>
          </div>
        ) : null}
      </section>

      {items.length > 0 ? (
        <section className="card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">2. Arrange the order</h2>
            <div className="flex gap-2">
              <button type="button" className={btn} disabled={!canUndo || busy} onClick={undo} aria-label="Undo">
                <Svg d={ICON_UNDO} /> Undo
              </button>
              <button type="button" className={btn} disabled={!canRedo || busy} onClick={redo} aria-label="Redo">
                <Svg d={ICON_REDO} /> Redo
              </button>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btn} disabled={busy || items.length < 2} onClick={sortByName}>Sort A to Z</button>
            <button type="button" className={btn} disabled={busy || items.length < 2} onClick={reverseList}>Reverse order</button>
            <button type="button" className={btn} disabled={busy || items.length < 2} onClick={shuffleList}>Shuffle</button>
          </div>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {items.map((it, i) => (
              <li key={it.id} className="rounded-lg border p-2" style={borderStyle}>
                <div className="relative">
                  <img src={it.thumb} alt={"Photo " + (i + 1)} className="h-28 w-full rounded object-cover" />
                  <span className="absolute left-1 top-1 rounded bg-black/60 px-1.5 text-xs text-white">{i + 1}</span>
                </div>
                <p className="mt-1 truncate text-xs opacity-70">{it.name}</p>
                <label className="mt-1 block text-xs">
                  Show for
                  <select
                    className="input mt-1 min-h-10"
                    value={it.hold}
                    disabled={busy}
                    onChange={(e) => setHold(i, Number(e.target.value))}
                  >
                    {HOLDS.map((hv) => (
                      <option key={hv} value={hv}>
                        {hv === 0 ? "Default (" + delay + " s)" : hv + " s"}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="mt-2 flex gap-1">
                  <button type="button" className={tiny} disabled={busy || i === 0} aria-label="Move earlier" onClick={() => move(i, -1)}>←</button>
                  <button type="button" className={tiny} disabled={busy || i === items.length - 1} aria-label="Move later" onClick={() => move(i, 1)}>→</button>
                  <button type="button" className={tiny} disabled={busy} aria-label="Duplicate photo" onClick={() => duplicate(i)}>Copy</button>
                  <button type="button" className={tiny} disabled={busy} aria-label="Remove photo" onClick={() => removeAt(i)}>✕</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {items.length > 0 ? (
        <section className="card space-y-4">
          <h2 className="text-lg font-semibold">3. Choose size and speed</h2>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <Chip
                key={p.id}
                active={side === p.side && colors === p.colors && dither === p.dither}
                onClick={() => applyPreset(p.id)}
              >
                {p.label}
              </Chip>
            ))}
          </div>
          <div className="mx-auto w-full" style={{ maxWidth: 420 }}>
            <div
              className="relative mx-auto overflow-hidden rounded-lg border"
              style={{
                ...borderStyle,
                aspectRatio: dims.w + " / " + dims.h,
                width: "min(100%, calc(40vh * " + (dims.w / dims.h).toFixed(4) + "))",
                background: previewBg,
              }}
            >
              {showItem ? (
                <img
                  src={showItem.thumb}
                  alt="Preview of the GIF frame"
                  className="h-full w-full"
                  style={{ objectFit: fit === "fill" ? "cover" : "contain" }}
                />
              ) : null}
            </div>
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                className={btn}
                disabled={items.length < 2 || busy}
                onClick={() => setPreviewing((v) => !v)}
              >
                <Svg d={previewing ? ICON_STOP : ICON_PLAY} /> {previewing ? "Stop preview" : "Preview slideshow"}
              </button>
            </div>
            <p className="mt-1 text-center text-xs opacity-70">
              The preview shows framing and timing only. Fades and colours appear in the finished GIF.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Chip active={tab === "size"} onClick={() => setTab("size")}>Size and shape</Chip>
            <Chip active={tab === "motion"} onClick={() => setTab("motion")}>Timing and motion</Chip>
            <Chip active={tab === "quality"} onClick={() => setTab("quality")}>Colours and file size</Chip>
          </div>
          {tab === "size" ? (
            <div className="space-y-4">
              <div>
                <p className="mb-1 text-sm font-medium">Longest side (pixels)</p>
                <div className="flex flex-wrap gap-2">
                  {SIDES.map((s) => (
                    <Chip key={s} active={side === s} onClick={() => setSide(s)}>{String(s)}</Chip>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-1 text-sm font-medium">Shape</p>
                <div className="flex flex-wrap gap-2">
                  {ASPECTS.map((a) => (
                    <Chip key={a.id} active={aspectId === a.id} onClick={() => setAspectId(a.id)}>{a.label}</Chip>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-1 text-sm font-medium">How photos fill the frame</p>
                <div className="flex flex-wrap gap-2">
                  <Chip active={fit === "fit"} onClick={() => setFit("fit")}>Show whole photo</Chip>
                  <Chip active={fit === "fill"} onClick={() => setFit("fill")}>Fill frame (crop)</Chip>
                </div>
              </div>
              <div>
                <p className="mb-1 text-sm font-medium">Background (around photos)</p>
                <div className="flex flex-wrap gap-2">
                  <Chip active={bg === "white"} onClick={() => setBg("white")}>White</Chip>
                  <Chip active={bg === "black"} onClick={() => setBg("black")}>Black</Chip>
                  <Chip active={bg === "transparent"} onClick={() => setBg("transparent")}>See-through</Chip>
                </div>
              </div>
            </div>
          ) : null}
          {tab === "motion" ? (
            <div className="space-y-4">
              <div>
                <p className="mb-1 text-sm font-medium">Seconds per photo</p>
                <div className="flex flex-wrap gap-2">
                  {DELAYS.map((d) => (
                    <Chip key={d} active={delay === d} onClick={() => setDelay(d)}>{d + " s"}</Chip>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-1 text-sm font-medium">Fade between photos</p>
                <div className="flex flex-wrap gap-2">
                  {FADES.map((f) => (
                    <Chip key={f.n} active={fade === f.n} disabled={transparent} onClick={() => setFade(f.n)}>{f.label}</Chip>
                  ))}
                </div>
                {transparent ? (
                  <p className="mt-1 text-xs opacity-70">Fades are off while the background is see-through.</p>
                ) : (
                  <p className="mt-1 text-xs opacity-70">Fades add extra frames, so the file gets bigger and takes longer.</p>
                )}
              </div>
              <div>
                <p className="mb-1 text-sm font-medium">Playback</p>
                <div className="flex flex-wrap gap-2">
                  <Chip active={loopForever} onClick={() => setLoopForever(true)}>Loop forever</Chip>
                  <Chip active={!loopForever} onClick={() => setLoopForever(false)}>Play once</Chip>
                  <Chip active={pingPong} onClick={() => setPingPong((v) => !v)}>Forward and back</Chip>
                </div>
              </div>
            </div>
          ) : null}
          {tab === "quality" ? (
            <div className="space-y-4">
              <div>
                <p className="mb-1 text-sm font-medium">Colours (GIF allows up to 256)</p>
                <div className="flex flex-wrap gap-2">
                  {COLOR_CHOICES.map((c) => (
                    <Chip key={c} active={colors === c} onClick={() => setColors(c)}>{String(c)}</Chip>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-1 text-sm font-medium">Smoother gradients (dither)</p>
                <div className="flex flex-wrap gap-2">
                  <Chip active={dither} onClick={() => setDither(true)}>On (nicer, bigger file)</Chip>
                  <Chip active={!dither} onClick={() => setDither(false)}>Off (smaller file)</Chip>
                </div>
              </div>
              <p className="text-xs opacity-70">
                Every photo gets its own colour set, so each one keeps its look. For chat apps choose Small for chat. For the best quality choose High quality.
              </p>
            </div>
          ) : null}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat label="Photos" value={String(items.length)} />
            <Stat label="Frames" value={String(frames)} />
            <Stat label="Length" value={seconds.toFixed(1) + " s"} />
            <Stat label="GIF size" value={dims.w + " × " + dims.h} />
          </div>
          {tooMany ? (
            <p className="text-sm text-red-600">That is more than {MAX_FRAMES} frames. Use fewer photos, or turn the fade down.</p>
          ) : null}
          {tooBig ? (
            <p className="text-sm text-red-600">This is too much for one GIF. Choose a smaller size or fewer photos.</p>
          ) : null}
          {items.length === 1 ? (
            <p className="text-sm opacity-80">Add at least one more photo to make an animation.</p>
          ) : null}
          <div>
            <button type="button" className={btn} disabled={busy} onClick={resetOptions}>
              <Svg d={ICON_RESET} /> Reset options
            </button>
          </div>
        </section>
      ) : null}

      {items.length > 0 ? (
        <section ref={resultRef} className="card space-y-4">
          <h2 className="text-lg font-semibold">4. Make and save your GIF</h2>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={primary} disabled={!canMake} onClick={() => void makeGif()}>
              <Svg d={ICON_SPARK} /> Make GIF
            </button>
            {busy ? (
              <button type="button" className={btn} onClick={cancelMake}>
                <Svg d={ICON_X} /> Cancel
              </button>
            ) : null}
          </div>
          {busy ? (
            <div>
              <div className="h-3 w-full overflow-hidden rounded-full" style={{ background: "rgba(128,128,128,0.25)" }}>
                <div className="h-full" style={{ width: progress + "%", background: "rgba(34,197,94,0.9)" }} />
              </div>
              <p role="status" aria-live="polite" className="mt-1 text-sm opacity-80">
                Making your GIF... {progress}%
              </p>
            </div>
          ) : null}
          {hasResult ? (
            <div className="space-y-3">
              <img
                src={result.url}
                alt="Your finished GIF"
                className="mx-auto block h-auto w-full rounded-lg border"
                style={{ ...borderStyle, maxWidth: 480 }}
              />
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <Stat label="File size" value={formatBytes(result.blob.size)} />
                <Stat label="Frames" value={String(result.frames)} />
                <Stat label="Length" value={result.sec.toFixed(1) + " s"} />
                <Stat label="Pixels" value={result.w + " × " + result.h} />
              </div>
              <label className="block text-sm">
                File name
                <input className="input mt-1" value={fileName} onChange={(e) => setFileName(e.target.value)} />
              </label>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={primary} onClick={downloadGif}>
                  <Svg d={ICON_DOWNLOAD} /> Download GIF
                </button>
                {canCopyGif ? (
                  <button type="button" className={btn} onClick={() => void copyGif()}>
                    <Svg d={ICON_COPY} /> Copy GIF
                  </button>
                ) : null}
                {canShareFiles ? (
                  <button type="button" className={btn} onClick={() => void shareGif()}>
                    <Svg d={ICON_SHARE} /> Share
                  </button>
                ) : null}
                <button type="button" className={btn} onClick={() => void copyInfo()}>
                  <Svg d={ICON_COPY} /> Copy info
                </button>
                <button type="button" className={btn} onClick={dropResult}>
                  <Svg d={ICON_TRASH} /> Clear result
                </button>
              </div>
            </div>
          ) : null}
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
          <li>Up to {MAX_IMAGES} photos, each up to 50 MB, and about 300 MB in total. Phones with little memory may manage fewer.</li>
          <li>The GIF is up to 1280 px on its longest side and up to {MAX_FRAMES} frames, including fade frames.</li>
          <li>GIF files hold 256 colours per frame, so photos look a little flatter than the originals. This is how the GIF format works.</li>
          <li>Animated GIF files you add keep only their first picture. For a moving clip, use the <Link href="/tools/video-to-gif-maker" className="underline">Video to GIF maker</Link>.</li>
          <li>SVG files are not accepted here. Turn them into PNG first. HEIC or HEIF photos may not open in some browsers.</li>
          <li>Fades are not available with a see-through background.</li>
          <li>Big, slow GIFs get heavy quickly. Use Small for chat if a messaging app refuses your file.</li>
          <li>Your photos stay on your device. Nothing is uploaded, nothing is watermarked and no account is needed.</li>
        </ul>
      </section>

      {items.length > 0 ? (
        <div
          className="sticky bottom-0 z-10 flex gap-2 rounded-xl border p-2"
          style={{ ...borderStyle, background: "rgba(128,128,128,0.2)", backdropFilter: "blur(10px)" }}
        >
          {busy ? (
            <button type="button" className={btn + " flex-1"} onClick={cancelMake}>
              <Svg d={ICON_X} /> Cancel ({progress}%)
            </button>
          ) : (
            <button type="button" className={primary + " flex-1"} disabled={!canMake} onClick={() => void makeGif()}>
              <Svg d={ICON_SPARK} /> Make GIF
            </button>
          )}
          {hasResult && !busy ? (
            <button type="button" className={btn + " flex-1"} onClick={downloadGif}>
              <Svg d={ICON_DOWNLOAD} /> Download GIF
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
