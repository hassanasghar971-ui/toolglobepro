"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import {
  CORNER_KEYS,
  FILTER_KEYS,
  MAX_FILE_BYTES,
  MAX_PAGES,
  MAX_SOURCE_PIXELS,
  PAGE_KEYS,
  QUALITY_KEYS,
  SENS_DEFAULT,
  SENS_MAX,
  SENS_MIN,
  applyLevelsBand,
  buildPdf,
  clampNum,
  cornersProblem,
  defaultCorners,
  formatBytes,
  fullCorners,
  integralOf,
  jpgFileName,
  levelsRange,
  mapPoint,
  moveCorner,
  nudgeCorner,
  outputSize,
  pdfFileName,
  qualityJpeg,
  qualitySide,
  quadToCoefficients,
  rotateCornersCcw,
  rotateCornersCw,
  thresholdBand,
  warpBand,
  windowHalf,
  workSize,
} from "../../lib/doc-scanner-engine";
import type { PdfPageInput, Pt } from "../../lib/doc-scanner-engine";
import { T } from "../../lib/doc-scanner-text";

const KEY = "tgp-doc-scanner-settings";
const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 shrink-0 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const RED = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };
const TAB_KEYS = ["corners", "clean", "save"];

interface PageInfo {
  id: number;
  name: string;
  w: number;
  h: number;
  corners: Pt[];
  rev: number;
}
interface Made {
  kind: string;
  url: string;
  name: string;
  size: number;
  blob: Blob;
}
interface Picked {
  name: string;
  type: string;
  bytes: Uint8Array;
}

function pad2(n: number): string {
  return n < 10 ? "0" + n : String(n);
}

function nowHm(): string {
  const d = new Date();
  return pad2(d.getHours()) + ":" + pad2(d.getMinutes());
}

function pause(): Promise<void> {
  return new Promise<void>((resolve) => {
    window.setTimeout(() => resolve(), 0);
  });
}

function wait(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    window.setTimeout(() => resolve(), ms);
  });
}

function baseName(name: string): string {
  const i = name.lastIndexOf(".");
  const b = i > 0 ? name.slice(0, i) : name;
  return b.length > 0 ? b : "photo";
}

function focusNode(node: HTMLElement): void {
  try {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    node.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    node.focus({ preventScroll: true });
  } catch {
    /* ignore */
  }
}

function readWithReader(file: File): Promise<ArrayBuffer> {
  return new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(new Error("read"));
    reader.readAsArrayBuffer(file);
  });
}

async function readBytes(file: File): Promise<Uint8Array> {
  const delays = [0, 300, 900];
  for (let a = 0; a < delays.length; a++) {
    if (a > 0) await wait(delays[a] ?? 300);
    try {
      const buf = await file.arrayBuffer();
      return new Uint8Array(buf);
    } catch {
      /* try the next way */
    }
    try {
      const buf2 = await readWithReader(file);
      return new Uint8Array(buf2);
    } catch {
      /* try again after a pause */
    }
  }
  throw new Error("read");
}

function toWork(source: CanvasImageSource, w: number, h: number): HTMLCanvasElement {
  const size = workSize(w, h);
  const cv = document.createElement("canvas");
  cv.width = size.w;
  cv.height = size.h;
  const ctx = cv.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("canvas");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, size.w, size.h);
  ctx.drawImage(source, 0, 0, size.w, size.h);
  return cv;
}

async function decodeToCanvas(bytes: Uint8Array, type: string): Promise<HTMLCanvasElement> {
  const blob = new Blob([bytes as BlobPart], { type: type !== "" ? type : "image/jpeg" });
  let bmp = null as unknown as ImageBitmap;
  let haveBmp = false;
  try {
    bmp = await createImageBitmap(blob);
    haveBmp = true;
  } catch {
    haveBmp = false;
  }
  if (haveBmp) {
    try {
      if (bmp.width * bmp.height > MAX_SOURCE_PIXELS) throw new Error("pixels");
      return toWork(bmp, bmp.width, bmp.height);
    } finally {
      bmp.close();
    }
  }
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("open"));
      img.src = url;
    });
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    if (w < 1 || h < 1) throw new Error("open");
    if (w * h > MAX_SOURCE_PIXELS) throw new Error("pixels");
    return toWork(img, w, h);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function rotateCanvasCw(src: HTMLCanvasElement): HTMLCanvasElement {
  const out = document.createElement("canvas");
  out.width = src.height;
  out.height = src.width;
  const ctx = out.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("canvas");
  ctx.translate(out.width, 0);
  ctx.rotate(Math.PI / 2);
  ctx.drawImage(src, 0, 0);
  return out;
}

function rotateCanvasCcw(src: HTMLCanvasElement): HTMLCanvasElement {
  const out = document.createElement("canvas");
  out.width = src.height;
  out.height = src.width;
  const ctx = out.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("canvas");
  ctx.translate(0, out.height);
  ctx.rotate(-Math.PI / 2);
  ctx.drawImage(src, 0, 0);
  return out;
}

/* Straighten one page and apply the look. Throws "cancelled" if alive() turns false. */
async function renderPage(
  src: HTMLCanvasElement,
  corners: Pt[],
  longSide: number,
  filter: string,
  sens: number,
  alive: () => boolean,
): Promise<HTMLCanvasElement> {
  const sw = src.width;
  const sh = src.height;
  const sctx = src.getContext("2d", { willReadFrequently: true });
  if (!sctx) throw new Error("canvas");
  const img = sctx.getImageData(0, 0, sw, sh);
  const size = outputSize(corners, sw, sh, longSide);
  const coef = quadToCoefficients(corners.map((p) => ({ x: p.x * sw, y: p.y * sh })));
  if (coef.length !== 8) throw new Error("shape");
  const out = document.createElement("canvas");
  out.width = size.w;
  out.height = size.h;
  const octx = out.getContext("2d");
  if (!octx) throw new Error("canvas");
  const dst = octx.createImageData(size.w, size.h);
  const BAND = 64;
  for (let y = 0; y < size.h; y += BAND) {
    if (!alive()) throw new Error("cancelled");
    warpBand(img.data, sw, sh, coef, dst.data, size.w, size.h, y, Math.min(size.h, y + BAND));
    await pause();
  }
  if (["boost", "grey"].indexOf(filter) >= 0) {
    const r = levelsRange(dst.data, size.w, size.h);
    for (let y = 0; y < size.h; y += BAND) {
      if (!alive()) throw new Error("cancelled");
      applyLevelsBand(dst.data, size.w, r[0] ?? 0, r[1] ?? 255, filter === "grey", y, Math.min(size.h, y + BAND));
      await pause();
    }
  } else if (filter === "bw") {
    const ig = integralOf(dst.data, size.w, size.h);
    await pause();
    const half = windowHalf(size.w, size.h);
    for (let y = 0; y < size.h; y += BAND) {
      if (!alive()) throw new Error("cancelled");
      thresholdBand(dst.data, size.w, size.h, ig, half, sens, y, Math.min(size.h, y + BAND));
      await pause();
    }
  }
  if (!alive()) throw new Error("cancelled");
  octx.putImageData(dst, 0, 0);
  return out;
}

function canvasToJpegBlob(c: HTMLCanvasElement, q: number): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    c.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error("jpeg"));
      },
      "image/jpeg",
      q,
    );
  });
}

function drawQuad(ctx: CanvasRenderingContext2D, coef: number[], u0: number, v0: number, u1: number, v1: number, color: string): void {
  const a = mapPoint(coef, u0, v0);
  const b = mapPoint(coef, u1, v0);
  const c = mapPoint(coef, u1, v1);
  const d = mapPoint(coef, u0, v1);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.lineTo(c.x, c.y);
  ctx.lineTo(d.x, d.y);
  ctx.closePath();
  ctx.fill();
}

/* A made-up photo of a tilted page on a brown desk, with a shadow on the left. */
function drawExample(): { canvas: HTMLCanvasElement; corners: Pt[] } {
  const w = 1000;
  const h = 1200;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const quad: Pt[] = [
    { x: 170, y: 110 },
    { x: 800, y: 150 },
    { x: 860, y: 1060 },
    { x: 120, y: 1010 },
  ];
  const corners = quad.map((p) => ({ x: p.x / w, y: p.y / h }));
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return { canvas, corners };
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#7c5a3c");
  bg.addColorStop(1, "#4b3524");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  const coef = quadToCoefficients(quad);
  drawQuad(ctx, coef, 0, 0, 1, 1, "#f3efe4");
  drawQuad(ctx, coef, 0.1, 0.07, 0.62, 0.11, "#222222");
  drawQuad(ctx, coef, 0.1, 0.125, 0.4, 0.14, "#555555");
  for (let i = 0; i < 22; i++) {
    if (i % 8 === 7) continue;
    const v = 0.2 + i * 0.033;
    const len = 0.55 + ((i * 37) % 30) / 100;
    drawQuad(ctx, coef, 0.1, v, Math.min(0.9, 0.1 + len), v + 0.012, "#2a2a2a");
  }
  drawQuad(ctx, coef, 0.64, 0.84, 0.88, 0.92, "#b91c1c");
  ctx.save();
  ctx.beginPath();
  const q0 = quad[0] ?? { x: 0, y: 0 };
  ctx.moveTo(q0.x, q0.y);
  for (let i = 1; i < quad.length; i++) {
    const p = quad[i] ?? q0;
    ctx.lineTo(p.x, p.y);
  }
  ctx.closePath();
  ctx.clip();
  const sh = ctx.createLinearGradient(100, 0, 900, 0);
  sh.addColorStop(0, "rgba(0,0,0,0.35)");
  sh.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = sh;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
  return { canvas, corners };
}

export default function DocumentScannerTool() {
  const [pages, setPages] = useState([] as PageInfo[]);
  const [sel, setSel] = useState(0);
  const [tab, setTab] = useState("corners");
  const [corner, setCorner] = useState(0);
  const [coarse, setCoarse] = useState(false);
  const [filter, setFilter] = useState("boost");
  const [sens, setSens] = useState(SENS_DEFAULT);
  const [pageKey, setPageKey] = useState("a4");
  const [quality, setQuality] = useState("normal");
  const [busy, setBusy] = useState("");
  const [progress, setProgress] = useState("");
  const [notice, setNotice] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [previewNote, setPreviewNote] = useState("");
  const [made, setMade] = useState([] as Made[]);
  const [savedAt, setSavedAt] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [armed, setArmed] = useState("");
  const [canShare, setCanShare] = useState(false);
  const [fileKey, setFileKey] = useState(0);
  const [viewTick, setViewTick] = useState(0);

  const canvasesRef = useRef(new Map<number, HTMLCanvasElement>());
  const nextId = useRef(1);
  const cornerRef = useRef(null as unknown as HTMLCanvasElement);
  const previewRef = useRef(null as unknown as HTMLCanvasElement);
  const wrapRef = useRef(null as unknown as HTMLDivElement);
  const editRef = useRef(null as unknown as HTMLDivElement);
  const resultRef = useRef(null as unknown as HTMLDivElement);
  const pickRef = useRef(null as unknown as HTMLInputElement);
  const camRef = useRef(null as unknown as HTMLInputElement);
  const dragRef = useRef({ i: -1, ox: 0, oy: 0 });
  const renderRef = useRef(0);
  const madeRef = useRef([] as Made[]);
  const busyRef = useRef(false);
  const armTimer = useRef(0);

  const locked = busy !== "";
  const page = pages[sel];
  const problem = page ? cornersProblem(page.corners, page.w, page.h) : "";
  const badIndex = pages.findIndex((p) => cornersProblem(p.corners, p.w, p.h) !== "");

  const clearMade = useCallback(() => {
    if (madeRef.current.length === 0) return;
    madeRef.current.forEach((m) => URL.revokeObjectURL(m.url));
    madeRef.current = [];
    setMade([]);
  }, []);

  /* Load saved options once. */
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) {
        const s = JSON.parse(raw) as Partial<{ filter: string; sens: number; pageKey: string; quality: string }>;
        if (typeof s.filter === "string" && FILTER_KEYS.indexOf(s.filter) >= 0) setFilter(s.filter);
        if (typeof s.sens === "number") setSens(clampNum(Math.round(s.sens), SENS_MIN, SENS_MAX));
        if (typeof s.pageKey === "string" && PAGE_KEYS.indexOf(s.pageKey) >= 0) setPageKey(s.pageKey);
        if (typeof s.quality === "string" && QUALITY_KEYS.indexOf(s.quality) >= 0) setQuality(s.quality);
      }
    } catch {
      /* ignore broken saved data */
    }
    setCanShare(typeof navigator.share === "function");
    setLoaded(true);
    return undefined;
  }, []);

  /* Save options, 300 ms after the last change. */
  useEffect(() => {
    if (!loaded) return undefined;
    const id = window.setTimeout(() => {
      try {
        window.localStorage.setItem(KEY, JSON.stringify({ filter, sens, pageKey, quality }));
        setSavedAt(nowHm());
      } catch {
        /* storage may be blocked */
      }
    }, 300);
    return () => window.clearTimeout(id);
  }, [loaded, filter, sens, pageKey, quality]);

  useEffect(() => {
    const onResize = () => setViewTick((t) => t + 1);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    return () => {
      madeRef.current.forEach((m) => URL.revokeObjectURL(m.url));
      window.clearTimeout(armTimer.current);
    };
  }, []);

  /* Draw the photo with the corner outline. */
  useEffect(() => {
    if (tab !== "corners") return undefined;
    const pg = pages[sel];
    const cv = cornerRef.current;
    const wrap = wrapRef.current;
    if (!pg || !cv || !wrap) return undefined;
    const src = canvasesRef.current.get(pg.id);
    if (!src) return undefined;
    const maxW = Math.max(160, Math.floor(wrap.clientWidth));
    const maxH = Math.max(220, Math.floor(window.innerHeight * 0.6));
    const scale = Math.min(maxW / src.width, maxH / src.height);
    const cw = Math.max(80, Math.round(src.width * scale));
    const ch = Math.max(80, Math.round(src.height * scale));
    cv.width = cw;
    cv.height = ch;
    cv.style.width = cw + "px";
    cv.style.height = ch + "px";
    const ctx = cv.getContext("2d");
    if (!ctx) return undefined;
    ctx.drawImage(src, 0, 0, cw, ch);
    const pts = pg.corners.map((p) => ({ x: p.x * cw, y: p.y * ch }));
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.beginPath();
    ctx.rect(0, 0, cw, ch);
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i] ?? { x: 0, y: 0 };
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.closePath();
    ctx.fill("evenodd");
    ctx.strokeStyle = "#22c55e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i] ?? { x: 0, y: 0 };
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.closePath();
    ctx.stroke();
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i] ?? { x: 0, y: 0 };
      ctx.beginPath();
      ctx.arc(p.x, p.y, 12, 0, Math.PI * 2);
      ctx.fillStyle = i === corner ? "#22c55e" : "#ffffff";
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#16a34a";
      ctx.stroke();
    }
    return undefined;
  }, [pages, sel, tab, corner, viewTick]);

  /* Preview of the straightened page. */
  useEffect(() => {
    if (tab !== "clean") return undefined;
    const target = pages[sel];
    if (!target) return undefined;
    const src = canvasesRef.current.get(target.id);
    if (!src) return undefined;
    if (cornersProblem(target.corners, target.w, target.h) !== "") {
      setPreviewNote(T.previewBlocked);
      return undefined;
    }
    const token = renderRef.current + 1;
    renderRef.current = token;
    setPreviewNote(T.previewWorking);
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const out = await renderPage(src, target.corners, 640, filter, sens, () => renderRef.current === token);
          if (renderRef.current !== token) return;
          const pc = previewRef.current;
          if (!pc) return;
          pc.width = out.width;
          pc.height = out.height;
          const pctx = pc.getContext("2d");
          if (pctx) pctx.drawImage(out, 0, 0);
          setPreviewNote("");
        } catch (e) {
          const m = e instanceof Error ? e.message : "";
          if (m !== "cancelled") setPreviewNote(T.previewFail);
        }
      })();
    }, 250);
    return () => {
      window.clearTimeout(timer);
      renderRef.current = renderRef.current + 1;
    };
  }, [tab, pages, sel, filter, sens]);

  /* Move focus to the files after making them. */
  useEffect(() => {
    if (made.length === 0) return undefined;
    const id = window.setTimeout(() => {
      const el = resultRef.current;
      if (el) focusNode(el);
    }, 80);
    return () => window.clearTimeout(id);
  }, [made]);

  const arm = (what: string) => {
    setArmed(what);
    window.clearTimeout(armTimer.current);
    armTimer.current = window.setTimeout(() => setArmed(""), 5000);
  };

  const setCorners = (id: number, fn: (c: Pt[]) => Pt[]) => {
    setPages((prev) => prev.map((p) => (p.id === id ? { ...p, corners: fn(p.corners) } : p)));
    clearMade();
  };

  const addFiles = async (files: File[]) => {
    if (busyRef.current || files.length === 0) return;
    busyRef.current = true;
    setBusy("adding");
    setErrorMsg("");
    setNotice("");
    const notes: string[] = [];
    try {
      const room = Math.max(0, MAX_PAGES - pages.length);
      const take = files.slice(0, room);
      if (files.length > take.length) notes.push(T.skipped(files.length - take.length));
      const picked: Picked[] = [];
      for (const f of take) {
        if (f.size > MAX_FILE_BYTES) {
          notes.push(T.tooBig(f.name));
          continue;
        }
        try {
          const bytes = await readBytes(f);
          picked.push({ name: f.name, type: f.type, bytes });
        } catch {
          notes.push(T.fileFail(f.name, "open"));
        }
      }
      const added: PageInfo[] = [];
      for (const p of picked) {
        setProgress(T.opening(p.name));
        try {
          const cv = await decodeToCanvas(p.bytes, p.type);
          const id = nextId.current;
          nextId.current = id + 1;
          canvasesRef.current.set(id, cv);
          added.push({ id, name: baseName(p.name), w: cv.width, h: cv.height, corners: defaultCorners(), rev: 0 });
        } catch (e) {
          const code = e instanceof Error ? e.message : "open";
          notes.push(T.fileFail(p.name, code));
        }
        await pause();
      }
      if (added.length > 0) {
        const first = pages.length;
        setPages((prev) => prev.concat(added));
        setSel(first);
        setTab("corners");
        setCorner(0);
        clearMade();
        notes.unshift(T.addedNotice(added.length));
        window.setTimeout(() => {
          const n = editRef.current;
          if (n) focusNode(n);
        }, 150);
      }
      setNotice(notes.join(" "));
    } catch {
      setErrorMsg(T.errAdd);
    } finally {
      busyRef.current = false;
      setBusy("");
      setProgress("");
    }
  };

  const takeFiles = async (input: HTMLInputElement) => {
    const list: File[] = [];
    const fl = input.files;
    if (fl) {
      for (let i = 0; i < fl.length; i++) {
        const f = fl.item(i);
        if (f) list.push(f);
      }
    }
    setFileKey((k) => k + 1);
    await addFiles(list);
  };

  const loadExample = () => {
    if (locked) return;
    if (pages.length >= MAX_PAGES) {
      setNotice(T.noRoom);
      return;
    }
    try {
      const ex = drawExample();
      const id = nextId.current;
      nextId.current = id + 1;
      canvasesRef.current.set(id, ex.canvas);
      const info: PageInfo = { id, name: T.exampleName, w: ex.canvas.width, h: ex.canvas.height, corners: ex.corners, rev: 0 };
      setPages((prev) => prev.concat([info]));
      setSel(pages.length);
      setTab("corners");
      setCorner(0);
      setErrorMsg("");
      setNotice(T.exampleAdded);
      clearMade();
      window.setTimeout(() => {
        const n = editRef.current;
        if (n) focusNode(n);
      }, 150);
    } catch {
      setErrorMsg(T.errAdd);
    }
  };

  const movePage = (dir: number) => {
    const to = sel + dir;
    if (to < 0 || to >= pages.length) return;
    setPages((prev) => {
      const next = prev.slice();
      const a = next[sel];
      const b = next[to];
      if (!a || !b) return prev;
      next[sel] = b;
      next[to] = a;
      return next;
    });
    setSel(to);
    clearMade();
  };

  const rotatePage = (cw: boolean) => {
    if (!page || locked) return;
    const src = canvasesRef.current.get(page.id);
    if (!src) return;
    try {
      const out = cw ? rotateCanvasCw(src) : rotateCanvasCcw(src);
      canvasesRef.current.set(page.id, out);
      setPages((prev) =>
        prev.map((p) =>
          p.id === page.id
            ? { ...p, w: out.width, h: out.height, corners: cw ? rotateCornersCw(p.corners) : rotateCornersCcw(p.corners), rev: p.rev + 1 }
            : p,
        ),
      );
      clearMade();
    } catch {
      setErrorMsg(T.errAdd);
    }
  };

  const removePage = () => {
    if (!page || locked) return;
    if (armed !== "remove") {
      arm("remove");
      return;
    }
    setArmed("");
    canvasesRef.current.delete(page.id);
    const remaining = pages.length - 1;
    setPages((prev) => prev.filter((p) => p.id !== page.id));
    setSel(Math.max(0, Math.min(sel, remaining - 1)));
    clearMade();
    setNotice(T.removed);
  };

  const resetAll = () => {
    if (locked) return;
    if (armed !== "reset") {
      arm("reset");
      return;
    }
    setArmed("");
    canvasesRef.current.clear();
    setPages([]);
    setSel(0);
    setTab("corners");
    clearMade();
    setErrorMsg("");
    setNotice(T.resetDone);
  };

  const onDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!page || locked) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    let best = -1;
    let bestD = 56;
    for (let i = 0; i < page.corners.length; i++) {
      const c = page.corners[i];
      if (!c) continue;
      const d = Math.hypot(c.x * rect.width - px, c.y * rect.height - py);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    if (best < 0) return;
    const c = page.corners[best] ?? { x: 0, y: 0 };
    dragRef.current = { i: best, ox: c.x * rect.width - px, oy: c.y * rect.height - py };
    setCorner(best);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    e.preventDefault();
  };

  const onMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current;
    if (d.i < 0 || !page) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;
    const x = (e.clientX - rect.left + d.ox) / rect.width;
    const y = (e.clientY - rect.top + d.oy) / rect.height;
    const idx = d.i;
    setCorners(page.id, (c) => moveCorner(c, idx, x, y));
  };

  const onUp = () => {
    dragRef.current = { i: -1, ox: 0, oy: 0 };
  };

  const nudge = (dx: number, dy: number) => {
    if (!page || locked) return;
    const step = coarse ? 0.03 : 0.005;
    setCorners(page.id, (c) => nudgeCorner(c, corner, dx * step, dy * step));
  };

  const finishMade = (items: Made[], message: string) => {
    madeRef.current = items;
    setMade(items);
    setNotice(message);
    setTab("save");
  };

  const makePdf = async () => {
    if (busyRef.current || pages.length === 0) return;
    if (badIndex >= 0) {
      setSel(badIndex);
      setTab("corners");
      setNotice(T.fixCorners(badIndex + 1));
      return;
    }
    busyRef.current = true;
    setBusy("pdf");
    setErrorMsg("");
    setNotice("");
    clearMade();
    try {
      const inputs: PdfPageInput[] = [];
      for (let i = 0; i < pages.length; i++) {
        const pg = pages[i];
        if (!pg) continue;
        setProgress(T.working(i + 1, pages.length));
        const src = canvasesRef.current.get(pg.id);
        if (!src) throw new Error("missing");
        const out = await renderPage(src, pg.corners, qualitySide(quality), filter, sens, () => true);
        const blob = await canvasToJpegBlob(out, qualityJpeg(quality));
        const jpeg = new Uint8Array(await blob.arrayBuffer());
        inputs.push({ jpeg, wPx: out.width, hPx: out.height });
        await pause();
      }
      const bytes = buildPdf(inputs, pageKey);
      const blob = new Blob([bytes as BlobPart], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      finishMade([{ kind: "pdf", url, name: pdfFileName(), size: blob.size, blob }], T.pdfDone(inputs.length, formatBytes(blob.size)));
    } catch {
      setErrorMsg(T.errMake);
    } finally {
      busyRef.current = false;
      setBusy("");
      setProgress("");
    }
  };

  const makeJpg = async () => {
    if (busyRef.current || !page) return;
    if (problem !== "") {
      setTab("corners");
      setNotice(T.fixCorners(sel + 1));
      return;
    }
    busyRef.current = true;
    setBusy("jpg");
    setErrorMsg("");
    setNotice("");
    clearMade();
    try {
      const src = canvasesRef.current.get(page.id);
      if (!src) throw new Error("missing");
      setProgress(T.working(sel + 1, pages.length));
      const out = await renderPage(src, page.corners, qualitySide(quality), filter, sens, () => true);
      const blob = await canvasToJpegBlob(out, qualityJpeg(quality));
      const url = URL.createObjectURL(blob);
      finishMade([{ kind: "jpg", url, name: jpgFileName(sel + 1), size: blob.size, blob }], T.jpgDone(formatBytes(blob.size)));
    } catch {
      setErrorMsg(T.errMake);
    } finally {
      busyRef.current = false;
      setBusy("");
      setProgress("");
    }
  };

  const share = async (m: Made) => {
    try {
      const file = new File([m.blob], m.name, { type: m.kind === "pdf" ? "application/pdf" : "image/jpeg" });
      if (typeof navigator.canShare === "function" && !navigator.canShare({ files: [file] })) {
        setNotice(T.shareNo);
        return;
      }
      await navigator.share({ files: [file], title: m.name });
    } catch (e) {
      const nm = e instanceof Error ? e.name : "";
      if (nm !== "AbortError") setNotice(T.shareNo);
    }
  };

  const chooseFilter = (k: string) => {
    setFilter(k);
    clearMade();
  };

  const headline =
    pages.length === 0
      ? T.headlineEmpty
      : made.length > 0
        ? T.headlineMade
        : T.headlinePages(pages.length, sel + 1);
  const outInfo = page && problem === "" ? outputSize(page.corners, page.w, page.h, qualitySide(quality)) : null;

  return (
    <div className="flex flex-col gap-4">
      <input
        key={"p" + fileKey}
        ref={pickRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          void takeFiles(e.target);
        }}
      />
      <input
        key={"c" + fileKey}
        ref={camRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          void takeFiles(e.target);
        }}
      />

      <section className="card flex flex-col gap-3 p-3" style={BORDER} aria-labelledby="ds-photos">
        <div className="flex items-center justify-between gap-2">
          <h2 id="ds-photos" className="text-base font-semibold">
            {T.photosTitle}
          </h2>
          <button type="button" className={"btn-ghost " + BTN} onClick={loadExample} disabled={locked}>
            {T.loadExample}
          </button>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button type="button" className={"btn-primary " + BTN} disabled={locked || pages.length >= MAX_PAGES} onClick={() => pickRef.current.click()}>
            {T.addPhotos}
          </button>
          <button type="button" className={"btn-secondary " + BTN} disabled={locked || pages.length >= MAX_PAGES} onClick={() => camRef.current.click()}>
            {T.takePhoto}
          </button>
        </div>
        {pages.length === 0 ? (
          <p className="text-sm opacity-80">{T.emptyHint}</p>
        ) : (
          <>
            <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={T.pagesLabel}>
              {pages.map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  className={"chip " + BTN}
                  style={i === sel ? ACTIVE : BORDER}
                  aria-pressed={i === sel}
                  disabled={locked}
                  onClick={() => setSel(i)}
                >
                  {T.pageChip(i + 1, p.name)}
                </button>
              ))}
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              <button type="button" className={"btn-secondary " + BTN} disabled={locked || sel === 0} onClick={() => movePage(-1)}>
                {T.moveEarlier}
              </button>
              <button type="button" className={"btn-secondary " + BTN} disabled={locked || sel >= pages.length - 1} onClick={() => movePage(1)}>
                {T.moveLater}
              </button>
              <button type="button" className={"btn-secondary " + BTN} disabled={locked} onClick={() => rotatePage(false)}>
                {T.rotateLeft}
              </button>
              <button type="button" className={"btn-secondary " + BTN} disabled={locked} onClick={() => rotatePage(true)}>
                {T.rotateRight}
              </button>
              <button type="button" className={"btn-ghost " + BTN} style={armed === "remove" ? AMBER : undefined} disabled={locked} onClick={removePage}>
                {armed === "remove" ? T.tapAgain : T.removePage}
              </button>
            </div>
          </>
        )}
        <p className="text-xs opacity-70">{T.privacy}</p>
      </section>

      {errorMsg !== "" && (
        <div className="card flex flex-col gap-2 p-3 text-sm" style={RED} role="alert">
          <p>{errorMsg}</p>
          <div>
            <button type="button" className={"btn-secondary " + BTN} onClick={() => window.location.reload()}>
              {T.refresh}
            </button>
          </div>
        </div>
      )}

      {page && (
        <section ref={editRef} tabIndex={-1} className="card flex flex-col gap-3 p-3 outline-none" style={BORDER} aria-label={T.editTitle(sel + 1, pages.length)}>
          <h2 className="text-base font-semibold">{T.editTitle(sel + 1, pages.length)}</h2>
          <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={T.tabsLabel}>
            {TAB_KEYS.map((k) => (
              <button
                key={k}
                type="button"
                className={"chip " + BTN}
                style={tab === k ? ACTIVE : BORDER}
                aria-pressed={tab === k}
                onClick={() => setTab(k)}
              >
                {T.tabs[k] ?? k}
              </button>
            ))}
          </div>

          {tab === "corners" && (
            <div className="flex flex-col gap-3">
              <p className="text-sm opacity-80">{T.cornersHelp}</p>
              <div ref={wrapRef} className="flex w-full justify-center">
                <canvas
                  ref={cornerRef}
                  role="img"
                  aria-label={T.cornerCanvasLabel}
                  style={{ touchAction: "none", maxWidth: "100%" }}
                  onPointerDown={onDown}
                  onPointerMove={onMove}
                  onPointerUp={onUp}
                  onPointerCancel={onUp}
                />
              </div>
              {problem !== "" && (
                <p className="card p-2 text-sm" style={AMBER} role="status">
                  {T.cornerProblem(problem)}
                </p>
              )}
              {outInfo && <p className="text-sm opacity-80">{T.outInfo(outInfo.w, outInfo.h, outInfo.scaled)}</p>}
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium">{T.pickCorner}</span>
                <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={T.pickCorner}>
                  {CORNER_KEYS.map((k, i) => (
                    <button
                      key={k}
                      type="button"
                      className={"chip " + BTN}
                      style={corner === i ? ACTIVE : BORDER}
                      aria-pressed={corner === i}
                      onClick={() => setCorner(i)}
                    >
                      {T.cornerNames[k] ?? k}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium">{T.nudgeTitle}</span>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  <button type="button" className={"btn-secondary " + BTN} disabled={locked} onClick={() => nudge(-1, 0)}>
                    {T.left}
                  </button>
                  <button type="button" className={"btn-secondary " + BTN} disabled={locked} onClick={() => nudge(1, 0)}>
                    {T.right}
                  </button>
                  <button type="button" className={"btn-secondary " + BTN} disabled={locked} onClick={() => nudge(0, -1)}>
                    {T.up}
                  </button>
                  <button type="button" className={"btn-secondary " + BTN} disabled={locked} onClick={() => nudge(0, 1)}>
                    {T.down}
                  </button>
                  <button type="button" className={"chip " + BTN} style={coarse ? ACTIVE : BORDER} aria-pressed={coarse} onClick={() => setCoarse(!coarse)}>
                    {coarse ? T.coarse : T.fine}
                  </button>
                </div>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1">
                <button type="button" className={"btn-secondary " + BTN} disabled={locked} onClick={() => setCorners(page.id, () => defaultCorners())}>
                  {T.resetCorners}
                </button>
                <button type="button" className={"btn-secondary " + BTN} disabled={locked} onClick={() => setCorners(page.id, () => fullCorners())}>
                  {T.wholePhoto}
                </button>
              </div>
            </div>
          )}

          {tab === "clean" && (
            <div className="flex flex-col gap-3">
              <p className="text-sm opacity-80">{T.cleanHelp}</p>
              <span className="text-sm font-medium">{T.filtersTitle}</span>
              <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={T.filtersTitle}>
                {FILTER_KEYS.map((k) => (
                  <button key={k} type="button" className={"chip " + BTN} style={filter === k ? ACTIVE : BORDER} aria-pressed={filter === k} onClick={() => chooseFilter(k)}>
                    {(T.filters[k] ?? { label: k, hint: "" }).label}
                  </button>
                ))}
              </div>
              <p className="text-sm opacity-80">{(T.filters[filter] ?? { label: filter, hint: "" }).hint}</p>
              {filter === "bw" && (
                <div className="flex flex-col gap-1">
                  <label htmlFor="ds-sens" className="text-sm font-medium">
                    {T.sensLabel(sens)}
                  </label>
                  <input
                    id="ds-sens"
                    type="range"
                    dir="ltr"
                    min={SENS_MIN}
                    max={SENS_MAX}
                    value={sens}
                    className="min-h-11 w-full"
                    onChange={(e) => {
                      setSens(clampNum(Number(e.target.value), SENS_MIN, SENS_MAX));
                      clearMade();
                    }}
                  />
                  <p className="text-xs opacity-70">{T.sensHint}</p>
                </div>
              )}
              <h3 className="text-sm font-medium">{T.previewTitle}</h3>
              <div className="flex w-full justify-center">
                <canvas ref={previewRef} className="rounded-lg border" style={{ ...BORDER, maxWidth: "100%", height: "auto", background: "#ffffff" }} />
              </div>
              <p className="min-h-5 text-xs opacity-80" role="status" aria-live="polite">
                {previewNote}
              </p>
            </div>
          )}

          {tab === "save" && (
            <div className="flex flex-col gap-3">
              <h3 className="text-sm font-medium">{T.saveTitle}</h3>
              <span className="text-sm font-medium">{T.pageSizeTitle}</span>
              <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={T.pageSizeTitle}>
                {PAGE_KEYS.map((k) => (
                  <button
                    key={k}
                    type="button"
                    className={"chip " + BTN}
                    style={pageKey === k ? ACTIVE : BORDER}
                    aria-pressed={pageKey === k}
                    onClick={() => {
                      setPageKey(k);
                      clearMade();
                    }}
                  >
                    {(T.pageSizes[k] ?? { label: k, hint: "" }).label}
                  </button>
                ))}
              </div>
              <p className="text-xs opacity-70">{(T.pageSizes[pageKey] ?? { label: pageKey, hint: "" }).hint}</p>
              <span className="text-sm font-medium">{T.qualityTitle}</span>
              <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={T.qualityTitle}>
                {QUALITY_KEYS.map((k) => (
                  <button
                    key={k}
                    type="button"
                    className={"chip " + BTN}
                    style={quality === k ? ACTIVE : BORDER}
                    aria-pressed={quality === k}
                    onClick={() => {
                      setQuality(k);
                      clearMade();
                    }}
                  >
                    {(T.qualities[k] ?? { label: k, hint: "" }).label}
                  </button>
                ))}
              </div>
              <p className="text-xs opacity-70">{(T.qualities[quality] ?? { label: quality, hint: "" }).hint}</p>
              <span className="text-sm font-medium">{T.summaryTitle}</span>
              <ul className="ps-5 text-sm">
                {pages.map((p, i) => {
                  const ok = cornersProblem(p.corners, p.w, p.h) === "";
                  const sz = ok ? outputSize(p.corners, p.w, p.h, qualitySide(quality)) : null;
                  return (
                    <li key={p.id} className="text-start">
                      {sz ? T.summaryLine(i + 1, sz.w, sz.h) : T.fixCorners(i + 1)}
                    </li>
                  );
                })}
              </ul>
              <div className="flex gap-2 overflow-x-auto pb-1">
                <button type="button" className={"btn-primary " + BTN} disabled={locked} onClick={() => void makePdf()}>
                  {T.makePdf(pages.length)}
                </button>
                <button type="button" className={"btn-secondary " + BTN} disabled={locked} onClick={() => void makeJpg()}>
                  {T.makeJpg}
                </button>
              </div>
              {made.length > 0 && (
                <div ref={resultRef} tabIndex={-1} className="card flex flex-col gap-2 p-3 outline-none" style={ACTIVE} aria-label={T.resultTitle}>
                  <h3 className="text-base font-semibold">{T.resultTitle}</h3>
                  {made.map((m) => (
                    <div key={m.url} className="flex flex-wrap items-center gap-2">
                      <a href={m.url} download={m.name} className={"btn-primary " + BTN}>
                        {m.kind === "pdf" ? T.savePdf(formatBytes(m.size)) : T.saveJpg(formatBytes(m.size))}
                      </a>
                      {canShare && (
                        <button type="button" className={"btn-secondary " + BTN} onClick={() => void share(m)}>
                          {T.share}
                        </button>
                      )}
                      <span className="text-sm opacity-80">{m.name}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      <section className="card flex flex-col gap-2 p-3" style={BORDER} aria-labelledby="ds-limits">
        <h2 id="ds-limits" className="text-base font-semibold">
          {T.limitsTitle}
        </h2>
        <ul className="ps-5 text-sm">
          {T.limits.map((line) => (
            <li key={line} className="text-start">
              {line}
            </li>
          ))}
        </ul>
        {savedAt !== "" && <p className="text-xs opacity-70">{T.savedAt(savedAt)}</p>}
      </section>

      <div
        className="sticky bottom-0 z-10 flex flex-col gap-1 rounded-xl border p-2"
        style={{ background: "rgba(128,128,128,0.2)", backdropFilter: "blur(10px)", borderColor: "rgba(128,128,128,0.35)" }}
      >
        <p className="text-sm font-medium">{progress !== "" ? progress : headline}</p>
        <p className="min-h-5 text-xs" role="status" aria-live="polite">
          {notice}
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button type="button" className={"btn-primary " + BTN} disabled={locked || pages.length === 0} onClick={() => void makePdf()}>
            {T.makePdf(pages.length)}
          </button>
          <button type="button" className={"btn-secondary " + BTN} disabled={locked || pages.length >= MAX_PAGES} onClick={() => pickRef.current.click()}>
            {T.addPhotos}
          </button>
          <button type="button" className={"btn-ghost " + BTN} disabled={locked} onClick={loadExample}>
            {T.loadExample}
          </button>
          <button type="button" className={"btn-ghost " + BTN} style={armed === "reset" ? AMBER : undefined} disabled={locked || pages.length === 0} onClick={resetAll}>
            {armed === "reset" ? T.tapAgain : T.reset}
          </button>
        </div>
      </div>
    </div>
  );
}
