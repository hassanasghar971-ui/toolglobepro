// File path: components/tools/PhotoCollageMakerTool.tsx (verify exact path in your repo)
"use client";
import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, CSSProperties, MouseEvent as ReactMouseEvent } from "react";
import { T } from "../../lib/photo-collage-text";
import {
  ASPECTS,
  DEFAULT_LOOK,
  LAYOUTS,
  MAX_FILE_BYTES,
  MAX_PHOTOS,
  MAX_SIDE,
  SWATCHES,
  cellRects,
  cleanLook,
  layoutById,
  moveItem,
  outputSize,
  shortName,
  sourceRect,
  suggestLayout,
} from "../../lib/photo-collage-engine";
import type { Look, Photo } from "../../lib/photo-collage-engine";
const KEY = "tgp-photo-collage-settings";
const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 shrink-0 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER: CSSProperties = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE: CSSProperties = {
  borderColor: "rgba(34,197,94,0.8)",
  background: "rgba(34,197,94,0.15)",
};
const AMBER: CSSProperties = {
  borderColor: "rgba(245,158,11,0.7)",
  background: "rgba(245,158,11,0.12)",
};
const RED: CSSProperties = {
  borderColor: "rgba(239,68,68,0.7)",
  background: "rgba(239,68,68,0.1)",
};
const BAR: CSSProperties = {
  background: "rgba(128,128,128,0.2)",
  backdropFilter: "blur(10px)",
  borderColor: "rgba(128,128,128,0.35)",
};
interface Loaded {
  src: CanvasImageSource;
  w: number;
  h: number;
}
interface Snap {
  photos: Photo[];
  look: Look;
  sel: number;
}
function clock(): string {
  const d = new Date();
  return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
}
function wait(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
}
async function readOnce(file: File): Promise<ArrayBuffer> {
  try {
    if (typeof file.arrayBuffer === "function") {
      return await file.arrayBuffer();
    }
  } catch {
    /* fall through to FileReader */
  }
  return await new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve(reader.result as ArrayBuffer);
    };
    reader.onerror = () => {
      reject(new Error("read"));
    };
    reader.readAsArrayBuffer(file);
  });
}
async function readBytes(file: File): Promise<ArrayBuffer> {
  const delays = [0, 300, 900];
  let last: unknown = null;
  for (const d of delays) {
    if (d > 0) await wait(d);
    try {
      return await readOnce(file);
    } catch (err) {
      last = err;
    }
  }
  throw last instanceof Error ? last : new Error("read");
}
async function decodeBytes(bytes: ArrayBuffer, type: string): Promise<Loaded> {
  const blob = new Blob([bytes as BlobPart], { type: type.length > 0 ? type : "image/jpeg" });
  let source = null as unknown as CanvasImageSource;
  let w = 0;
  let h = 0;
  let done = false;
  const toClose: ImageBitmap[] = [];
  if (typeof createImageBitmap === "function") {
    try {
      const bmp = await createImageBitmap(blob);
      toClose.push(bmp);
      source = bmp;
      w = bmp.width;
      h = bmp.height;
      done = true;
    } catch {
      done = false;
    }
  }
  if (!done) {
    const url = URL.createObjectURL(blob);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => {
          resolve(el);
        };
        el.onerror = () => {
          reject(new Error("decode"));
        };
        el.src = url;
      });
      source = img;
      w = img.naturalWidth;
      h = img.naturalHeight;
      const canvasNow = document.createElement("canvas");
      canvasNow.width = Math.max(1, w);
      canvasNow.height = Math.max(1, h);
      const c2 = canvasNow.getContext("2d");
      if (!c2) throw new Error("canvas");
      c2.drawImage(img, 0, 0);
      source = canvasNow;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  if (w < 1 || h < 1) throw new Error("size");
  const k = Math.min(1, MAX_SIDE / Math.max(w, h));
  const cw = Math.max(1, Math.round(w * k));
  const ch = Math.max(1, Math.round(h * k));
  const canvas = document.createElement("canvas");
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, cw, ch);
  for (const b of toClose) b.close();
  return { src: canvas, w: cw, h: ch };
}
function makeExample(index: number): Loaded {
  const sizes = [
    [800, 600],
    [600, 800],
    [800, 800],
    [900, 600],
  ];
  const hues = [210, 140, 25, 280];
  const size = sizes[index % 4] ?? [800, 600];
  const w = size[0] ?? 800;
  const h = size[1] ?? 600;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const hue = hues[index % 4] ?? 200;
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "hsl(" + hue + ", 70%, 62%)");
    grad.addColorStop(1, "hsl(" + ((hue + 50) % 360) + ", 70%, 35%)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ctx.beginPath();
    ctx.arc(w * 0.7, h * 0.3, Math.min(w, h) * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold " + Math.round(Math.min(w, h) * 0.5) + "px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(index + 1), w / 2, h / 2);
  }
  return { src: canvas, w, h };
}
function roundedPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  if (rr <= 0) {
    ctx.rect(x, y, w, h);
    return;
  }
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.arcTo(x + w, y, x + w, y + rr, rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
  ctx.lineTo(x + rr, y + h);
  ctx.arcTo(x, y + h, x, y + h - rr, rr);
  ctx.lineTo(x, y + rr);
  ctx.arcTo(x, y, x + rr, y, rr);
  ctx.closePath();
}
function drawCollage(
  canvas: HTMLCanvasElement,
  look: Look,
  photos: Photo[],
  images: Map<number, Loaded>,
  factor: number,
  preview: boolean,
  selected: number,
): boolean {
  const size = outputSize(look.aspect, look.big);
  const W = Math.max(1, Math.round(size.w * factor));
  const H = Math.max(1, Math.round(size.h * factor));
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;
  const unit = (look.big ? 2 : 1) * factor;
  ctx.fillStyle = look.bg;
  ctx.fillRect(0, 0, W, H);
  const rects = cellRects(look.layout, W, H, look.gap * unit, look.pad * unit);
  const radius = look.radius * unit;
  ctx.imageSmoothingQuality = "high";
  rects.forEach((r, i) => {
    const photo = photos[i];
    const img = photo ? images.get(photo.id) : undefined;
    if (!photo || !img) {
      if (preview) {
        roundedPath(ctx, r.x, r.y, r.w, r.h, radius);
        ctx.fillStyle = "rgba(128,128,128,0.25)";
        ctx.fill();
        ctx.fillStyle = "rgba(128,128,128,0.9)";
        ctx.font = "bold " + Math.round(Math.min(r.w, r.h) * 0.3) + "px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("+", r.x + r.w / 2, r.y + r.h / 2);
      }
      return;
    }
    const turn = ((photo.rot % 4) + 4) % 4;
    const odd = turn % 2 === 1;
    const dw = odd ? r.h : r.w;
    const dh = odd ? r.w : r.h;
    const s = sourceRect(img.w, img.h, r.w, r.h, photo.zoom, photo.sx, photo.sy, turn);
    ctx.save();
    roundedPath(ctx, r.x, r.y, r.w, r.h, radius);
    ctx.clip();
    ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
    ctx.rotate((turn * Math.PI) / 2);
    ctx.drawImage(img.src, s.sx, s.sy, s.sw, s.sh, -dw / 2, -dh / 2, dw, dh);
    ctx.restore();
  });
  if (preview && selected >= 0) {
    const r = rects[selected];
    if (r) {
      ctx.lineWidth = Math.max(2, 4 * factor);
      ctx.strokeStyle = "#22c55e";
      roundedPath(ctx, r.x, r.y, r.w, r.h, radius);
      ctx.stroke();
    }
  }
  return true;
}
function canvasBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error("blob"));
      },
      type,
      quality,
    );
  });
}
function LayoutIcon(props: { cells: number[][] }) {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
      {props.cells.map((c, i) => (
        <rect
          key={i}
          x={1 + (c[0] ?? 0) * 26 + 0.8}
          y={1 + (c[1] ?? 0) * 26 + 0.8}
          width={Math.max(1, (c[2] ?? 1) * 26 - 1.6)}
          height={Math.max(1, (c[3] ?? 1) * 26 - 1.6)}
          rx="1.5"
          fill="currentColor"
          opacity="0.7"
        />
      ))}
    </svg>
  );
}
function Slider(props: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  shown: string;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between gap-2 text-sm">
        <label htmlFor={props.id} className="font-medium">
          {props.label}
        </label>
        <span className="tabular-nums opacity-80">{props.shown}</span>
      </div>
      <input
        id={props.id}
        type="range"
        dir="ltr"
        className="min-h-11 w-full"
        min={props.min}
        max={props.max}
        step={props.step}
        value={props.value}
        onChange={(e) => {
          props.onChange(Number(e.target.value));
        }}
      />
    </div>
  );
}
export default function PhotoCollageMakerTool() {
  const [photos, setPhotos] = useState([] as Photo[]);
  const [look, setLook] = useState(DEFAULT_LOOK);
  const [sel, setSel] = useState(0);
  const [undo, setUndo] = useState([] as Snap[]);
  const [notice, setNotice] = useState("");
  const [noticeKind, setNoticeKind] = useState("info");
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [savedAt, setSavedAt] = useState("");
  const [armed, setArmed] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [inputKey, setInputKey] = useState(0);
  const [ver, setVer] = useState(0);
  const [showRefresh, setShowRefresh] = useState(false);
  const images = useRef(new Map<number, Loaded>());
  const nextId = useRef(1);
  const lastKey = useRef("");
  const lastAt = useRef(0);
  const layoutTouched = useRef(false);
  const canvasRef = useRef(null as unknown as HTMLCanvasElement);
  const resultRef = useRef(null as unknown as HTMLElement);
  const fileRef = useRef(null as unknown as HTMLInputElement);
  const camRef = useRef(null as unknown as HTMLInputElement);
  const layout = layoutById(look.layout);
  const slots = layout.count;
  const size = outputSize(look.aspect, look.big);
  const used = Math.min(photos.length, slots);
  const fmtName = look.fmt === "jpg" ? "JPG" : "PNG";
  function say(kind: string, text: string): void {
    setNoticeKind(kind);
    setNotice(text);
  }
  function snap(): Snap {
    return { photos: photos.map((p) => ({ ...p })), look: { ...look }, sel };
  }
  function record(key: string): void {
    const now = Date.now();
    const continuous = /^(zoom|movex|movey|gap|pad|radius|bgown)/.test(key);
    const merge = continuous && key === lastKey.current && now - lastAt.current < 1500;
    lastKey.current = key;
    lastAt.current = now;
    if (merge) return;
    const s = snap();
    setUndo((prev) => prev.concat([s]).slice(-10));
  }
  function updateLook(patch: Partial<Look>, key: string): void {
    record(key);
    setLook({ ...look, ...patch });
  }
  function updatePhoto(index: number, patch: Partial<Photo>, key: string): void {
    record(key + index);
    setPhotos(photos.map((p, i) => (i === index ? { ...p, ...patch } : p)));
  }
  function focusResult(): void {
    window.setTimeout(() => {
      const el = resultRef.current;
      if (!el) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      el.focus({ preventScroll: true });
    }, 120);
  }
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<Look> & { picked?: boolean };
        setLook(cleanLook(parsed));
        layoutTouched.current = parsed.picked === true;
      }
    } catch {
      /* ignore broken saved data */
    }
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
    setLoaded(true);
    return undefined;
  }, []);
  useEffect(() => {
    if (!loaded) return undefined;
    const t = window.setTimeout(() => {
      try {
        window.localStorage.setItem(KEY, JSON.stringify({ ...look, picked: layoutTouched.current }));
        setSavedAt(clock());
      } catch {
        setSavedAt("");
      }
    }, 300);
    return () => {
      window.clearTimeout(t);
    };
  }, [look, loaded]);
  useEffect(() => {
    if (!armed) return undefined;
    const t = window.setTimeout(() => {
      setArmed(false);
    }, 5000);
    return () => {
      window.clearTimeout(t);
    };
  }, [armed]);
  useEffect(() => {
    const keep = new Set<number>();
    photos.forEach((p) => {
      keep.add(p.id);
    });
    undo.forEach((s) => {
      s.photos.forEach((p) => {
        keep.add(p.id);
      });
    });
    images.current.forEach((_v, id) => {
      if (!keep.has(id)) images.current.delete(id);
    });
    return undefined;
  }, [undo, photos]);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const t = window.setTimeout(() => {
      const sz = outputSize(look.aspect, look.big);
      const factor = Math.min(1, 720 / Math.max(sz.w, sz.h));
      let ok = false;
      try {
        ok = drawCollage(canvas, look, photos, images.current, factor, true, sel);
      } catch {
        ok = false;
      }
      if (!ok) say("error", T.renderFail);
    }, 60);
    return () => {
      window.clearTimeout(t);
    };
  }, [look, photos, sel, ver]);
  async function addFiles(files: File[]): Promise<void> {
    if (files.length === 0) return;
    setBusy(true);
    setShowRefresh(false);
    const room = Math.max(0, MAX_PHOTOS - photos.length);
    const take = files.slice(0, room);
    const full = files.length - take.length;
    const added: Photo[] = [];
    let bad = 0;
    let big = 0;
    for (const f of take) {
      if (f.size > MAX_FILE_BYTES) {
        big += 1;
        continue;
      }
      try {
        const bytes = await readBytes(f);
        const img = await decodeBytes(bytes, f.type);
        const id = nextId.current;
        nextId.current += 1;
        images.current.set(id, img);
        added.push({ id, name: shortName(f.name), zoom: 1, sx: 0, sy: 0, rot: 0 });
      } catch {
        bad += 1;
      }
    }
    if (added.length > 0) {
      record("add");
      const all = photos.concat(added);
      setPhotos(all);
      setSel(photos.length);
      if (!layoutTouched.current) {
        const suggested = suggestLayout(all.length);
        setLook((l) => ({ ...l, layout: suggested }));
      }
      setVer((v) => v + 1);
      focusResult();
    }
    const note = T.addNote(added.length, full, big, bad);
    if (bad > 0) setShowRefresh(true);
    say(full + big + bad > 0 ? "warn" : "info", note);
    setBusy(false);
  }
  function onPick(e: ChangeEvent<HTMLInputElement>): void {
    const list = e.target.files ? Array.from(e.target.files) : [];
    setInputKey((k) => k + 1);
    void addFiles(list);
  }
  function loadExample(): void {
    record("example");
    const list: Photo[] = [];
    for (let i = 0; i < 4; i++) {
      const id = nextId.current;
      nextId.current += 1;
      images.current.set(id, makeExample(i));
      list.push({ id, name: T.exampleName(i + 1), zoom: 1, sx: 0, sy: 0, rot: 0 });
    }
    setPhotos(list);
    setSel(0);
    setLook({ ...look, layout: "four-grid" });
    setVer((v) => v + 1);
    say("info", T.exampleLoaded);
    focusResult();
  }
  function removePhoto(i: number): void {
    record("remove");
    setPhotos(photos.filter((_p, idx) => idx !== i));
    setSel(Math.max(0, Math.min(i, photos.length - 2)));
  }
  function movePhoto(i: number, dir: number): void {
    const j = i + dir;
    if (j < 0 || j >= photos.length) return;
    record("move");
    setPhotos(moveItem(photos, i, j));
    setSel(j);
  }
  function doUndo(): void {
    const last = undo[undo.length - 1];
    if (!last) {
      say("info", T.nothingUndo);
      return;
    }
    setUndo(undo.slice(0, undo.length - 1));
    setPhotos(last.photos);
    setLook(last.look);
    setSel(last.sel);
    lastKey.current = "";
    say("info", T.undone);
  }
  function doReset(): void {
    if (!armed) {
      setArmed(true);
      return;
    }
    record("reset");
    setPhotos([]);
    setLook(DEFAULT_LOOK);
    setSel(0);
    layoutTouched.current = false;
    setArmed(false);
    say("info", T.resetDone);
  }
  function fileName(): string {
    return look.fmt === "jpg" ? "collage.jpg" : "collage.png";
  }
  async function makeBlob(): Promise<Blob> {
    const c = document.createElement("canvas");
    const ok = drawCollage(c, look, photos, images.current, 1, false, -1);
    if (!ok) throw new Error("canvas");
    const jpg = look.fmt === "jpg";
    return await canvasBlob(c, jpg ? "image/jpeg" : "image/png", 0.92);
  }
  async function download(): Promise<void> {
    if (photos.length === 0) {
      say("warn", T.needPhoto);
      return;
    }
    setBusy(true);
    try {
      const blob = await makeBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName();
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 4000);
      say("info", T.saved(fileName(), size.w, size.h));
    } catch {
      say("error", T.exportFail);
    } finally {
      setBusy(false);
    }
  }
  async function share(): Promise<void> {
    if (photos.length === 0) {
      say("warn", T.needPhoto);
      return;
    }
    setBusy(true);
    try {
      const blob = await makeBlob();
      const file = new File([blob], fileName(), { type: blob.type });
      const nav = navigator;
      if (typeof nav.canShare === "function" && !nav.canShare({ files: [file] })) {
        say("warn", T.shareNo);
      } else {
        await nav.share({ files: [file] });
        say("info", T.shared);
      }
    } catch (err) {
      const aborted = err instanceof Error && err.name === "AbortError";
      if (!aborted) say("error", T.shareNo);
    } finally {
      setBusy(false);
    }
  }
  function onCanvasClick(e: ReactMouseEvent<HTMLCanvasElement>): void {
    const box = e.currentTarget.getBoundingClientRect();
    if (box.width <= 0 || box.height <= 0) return;
    const px = ((e.clientX - box.left) / box.width) * size.w;
    const py = ((e.clientY - box.top) / box.height) * size.h;
    const rects = cellRects(look.layout, size.w, size.h, 0, 0);
    for (let i = 0; i < rects.length; i++) {
      const r = rects[i];
      if (r && px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h) {
        setSel(i);
        break;
      }
    }
  }
  const cur = photos[sel];
  const names = T.layoutNames as Record<string, string>;
  const aspectNames = T.aspectNames as Record<string, string>;
  const headline =
    photos.length === 0 ? T.headEmpty : T.headline(photos.length, used, size.w, size.h, fmtName);
  const unusedCount = Math.max(0, photos.length - slots);
  const emptyCount = photos.length > 0 ? Math.max(0, slots - photos.length) : 0;
  return (
    <fieldset disabled={busy} aria-busy={busy} className="m-0 flex min-w-0 flex-col gap-4 border-0 p-0 pb-4">
      <section className="card flex flex-col gap-3 p-4" aria-labelledby="pc-photos">
        <div className="flex items-center justify-between gap-2">
          <h2 id="pc-photos" className="text-base font-semibold">
            {T.photosTitle}
          </h2>
          <button type="button" className={"btn-secondary " + BTN} onClick={loadExample} disabled={busy}>
            {T.loadExample}
          </button>
        </div>
        <p className="text-sm opacity-80">{T.photosHint}</p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            className={"btn-primary " + BTN}
            disabled={busy}
            onClick={() => {
              fileRef.current.click();
            }}
          >
            {T.addPhotos}
          </button>
          <button
            type="button"
            className={"btn-secondary " + BTN}
            disabled={busy}
            onClick={() => {
              camRef.current.click();
            }}
          >
            {T.takePhoto}
          </button>
        </div>
        <input
          key={"f" + inputKey}
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={onPick}
        />
        <input
          key={"c" + inputKey}
          ref={camRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={onPick}
        />
        {photos.length === 0 ? (
          <p className="text-sm opacity-80">{T.noPhotos}</p>
        ) : (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {photos.map((p, i) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={i === sel}
                className={"chip " + BTN}
                style={i === sel ? ACTIVE : i >= slots ? AMBER : BORDER}
                onClick={() => {
                  setSel(i);
                }}
              >
                {i >= slots ? T.chipUnused(i + 1) : T.chipPhoto(i + 1)}
              </button>
            ))}
          </div>
        )}
      </section>
      <section
        ref={resultRef}
        tabIndex={-1}
        aria-labelledby="pc-result"
        className="card flex flex-col gap-3 p-4 outline-none"
      >
        <h2 id="pc-result" className="text-base font-semibold">
          {T.resultTitle}
        </h2>
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={T.previewLabel(size.w, size.h)}
          onClick={onCanvasClick}
          className="mx-auto block h-auto max-w-full rounded-lg border"
          style={{ ...BORDER, maxHeight: "70vh" }}
        />
        <p className="text-sm opacity-80">{T.tapHint}</p>
        {unusedCount > 0 ? (
          <div className="rounded-lg border p-3 text-sm" style={AMBER}>
            {T.unusedWarn(unusedCount)}
          </div>
        ) : null}
        {emptyCount > 0 ? (
          <div className="flex flex-col gap-2 rounded-lg border p-3 text-sm" style={AMBER}>
            <span>{T.emptyWarn(emptyCount)}</span>
            {suggestLayout(photos.length) !== look.layout ? (
              <div className="flex gap-2 overflow-x-auto pb-1">
                <button
                  type="button"
                  className={"btn-secondary " + BTN}
                  onClick={() => {
                    layoutTouched.current = true;
                    updateLook({ layout: suggestLayout(photos.length) }, "layout");
                  }}
                >
                  {T.bestLayout}
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
        {notice.length > 0 && noticeKind !== "info" ? (
          <div
            className="rounded-lg border p-3 text-sm"
            style={noticeKind === "error" ? RED : AMBER}
          >
            {notice}
          </div>
        ) : null}
        {showRefresh ? (
          <div className="flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              className={"btn-secondary " + BTN}
              onClick={() => {
                window.location.reload();
              }}
            >
              {T.refresh}
            </button>
          </div>
        ) : null}
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            className={"btn-primary " + BTN}
            disabled={busy || photos.length === 0}
            onClick={() => {
              void download();
            }}
          >
            {busy ? T.busy : T.download + " " + fmtName}
          </button>
          {canShare ? (
            <button
              type="button"
              className={"btn-secondary " + BTN}
              disabled={busy || photos.length === 0}
              onClick={() => {
                void share();
              }}
            >
              {T.share}
            </button>
          ) : null}
        </div>
      </section>
      <section className="card flex flex-col gap-3 p-4" aria-labelledby="pc-adjust">
        <h2 id="pc-adjust" className="text-base font-semibold">
          {T.adjustTitle(sel + 1)}
        </h2>
        {cur ? (
          <div className="flex flex-col gap-3">
            <p className="text-sm opacity-80" dir="auto">
              {cur.name}
              {". "}
              {sel < slots ? T.inSpace(sel + 1) : T.notInLayout}
            </p>
            <Slider
              id="pc-zoom"
              label={T.zoom}
              value={Math.round(cur.zoom * 100)}
              min={100}
              max={300}
              step={5}
              shown={T.pct(Math.round(cur.zoom * 100))}
              onChange={(v) => {
                updatePhoto(sel, { zoom: v / 100 }, "zoom");
              }}
            />
            <Slider
              id="pc-movex"
              label={T.moveX}
              value={cur.sx}
              min={-100}
              max={100}
              step={5}
              shown={T.num(cur.sx)}
              onChange={(v) => {
                updatePhoto(sel, { sx: v }, "movex");
              }}
            />
            <Slider
              id="pc-movey"
              label={T.moveY}
              value={cur.sy}
              min={-100}
              max={100}
              step={5}
              shown={T.num(cur.sy)}
              onChange={(v) => {
                updatePhoto(sel, { sy: v }, "movey");
              }}
            />
            <p className="text-sm opacity-80">{T.moveHint}</p>
            <div className="flex gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                className={"btn-secondary " + BTN}
                onClick={() => {
                  updatePhoto(sel, { rot: (cur.rot + 1) % 4 }, "turn" + Date.now());
                }}
              >
                {T.turn}
              </button>
              <button
                type="button"
                className={"btn-secondary " + BTN}
                disabled={sel === 0}
                onClick={() => {
                  movePhoto(sel, -1);
                }}
              >
                {T.earlier}
              </button>
              <button
                type="button"
                className={"btn-secondary " + BTN}
                disabled={sel >= photos.length - 1}
                onClick={() => {
                  movePhoto(sel, 1);
                }}
              >
                {T.later}
              </button>
              <button
                type="button"
                className={"btn-ghost " + BTN}
                onClick={() => {
                  updatePhoto(sel, { zoom: 1, sx: 0, sy: 0, rot: 0 }, "resetphoto" + Date.now());
                }}
              >
                {T.resetPhoto}
              </button>
              <button
                type="button"
                className={"btn-ghost " + BTN}
                onClick={() => {
                  removePhoto(sel);
                }}
              >
                {T.removePhoto}
              </button>
            </div>
          </div>
        ) : (
          <p className="text-sm opacity-80">{photos.length === 0 ? T.noPhotos : T.emptySpace(sel + 1)}</p>
        )}
      </section>
      <section className="card flex flex-col gap-3 p-4" aria-labelledby="pc-layout">
        <h2 id="pc-layout" className="text-base font-semibold">
          {T.layoutTitle}
        </h2>
        <p className="text-sm opacity-80">{T.layoutHint}</p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {LAYOUTS.map((l) => (
            <button
              key={l.id}
              type="button"
              aria-pressed={look.layout === l.id}
              aria-label={names[l.id] ?? l.id}
              title={names[l.id] ?? l.id}
              className={"chip " + BTN}
              style={look.layout === l.id ? ACTIVE : BORDER}
              onClick={() => {
                layoutTouched.current = true;
                updateLook({ layout: l.id }, "layout" + Date.now());
              }}
            >
              <LayoutIcon cells={l.cells} />
              <span className="tabular-nums">{l.count}</span>
            </button>
          ))}
        </div>
        <p className="text-sm font-medium">{names[look.layout] ?? look.layout}</p>
      </section>
      <section className="card flex flex-col gap-4 p-4" aria-labelledby="pc-style">
        <h2 id="pc-style" className="text-base font-semibold">
          {T.styleTitle}
        </h2>
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium">{T.aspectLabel}</span>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {ASPECTS.map((a) => (
              <button
                key={a.id}
                type="button"
                aria-pressed={look.aspect === a.id}
                className={"chip " + BTN}
                style={look.aspect === a.id ? ACTIVE : BORDER}
                onClick={() => {
                  updateLook({ aspect: a.id }, "aspect" + Date.now());
                }}
              >
                {aspectNames[a.id] ?? a.id}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium">{T.sizeLabel}</span>
          <div className="flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              aria-pressed={!look.big}
              className={"chip " + BTN}
              style={!look.big ? ACTIVE : BORDER}
              onClick={() => {
                updateLook({ big: false }, "size" + Date.now());
              }}
            >
              {T.sizeStd}
            </button>
            <button
              type="button"
              aria-pressed={look.big}
              className={"chip " + BTN}
              style={look.big ? ACTIVE : BORDER}
              onClick={() => {
                updateLook({ big: true }, "size" + Date.now());
              }}
            >
              {T.sizeBig}
            </button>
          </div>
        </div>
        <Slider
          id="pc-gap"
          label={T.gapLabel}
          value={look.gap}
          min={0}
          max={60}
          step={2}
          shown={T.px(look.gap)}
          onChange={(v) => {
            updateLook({ gap: v }, "gap");
          }}
        />
        <Slider
          id="pc-pad"
          label={T.padLabel}
          value={look.pad}
          min={0}
          max={60}
          step={2}
          shown={T.px(look.pad)}
          onChange={(v) => {
            updateLook({ pad: v }, "pad");
          }}
        />
        <Slider
          id="pc-radius"
          label={T.radiusLabel}
          value={look.radius}
          min={0}
          max={80}
          step={2}
          shown={T.px(look.radius)}
          onChange={(v) => {
            updateLook({ radius: v }, "radius");
          }}
        />
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium">{T.bgLabel}</span>
          <div className="flex items-center gap-2 overflow-x-auto p-1">
            {SWATCHES.map((c, i) => (
              <button
                key={c}
                type="button"
                aria-label={T.swatches[i] ?? c}
                aria-pressed={look.bg === c}
                className="h-11 w-11 shrink-0 rounded-lg border"
                style={{
                  background: c,
                  borderColor: look.bg === c ? "rgba(34,197,94,0.8)" : "rgba(128,128,128,0.35)",
                  boxShadow: look.bg === c ? "0 0 0 3px rgba(34,197,94,0.8)" : "none",
                }}
                onClick={() => {
                  updateLook({ bg: c }, "bg" + Date.now());
                }}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="pc-own" className="text-sm">
              {T.ownColour}
            </label>
            <input
              id="pc-own"
              type="color"
              dir="ltr"
              className="h-11 w-16"
              value={look.bg}
              onChange={(e) => {
                updateLook({ bg: e.target.value.toLowerCase() }, "bgown");
              }}
            />
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium">{T.fmtLabel}</span>
          <div className="flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              aria-pressed={look.fmt === "png"}
              className={"chip " + BTN}
              style={look.fmt === "png" ? ACTIVE : BORDER}
              onClick={() => {
                updateLook({ fmt: "png" }, "fmt" + Date.now());
              }}
            >
              {T.fmtPng}
            </button>
            <button
              type="button"
              aria-pressed={look.fmt === "jpg"}
              className={"chip " + BTN}
              style={look.fmt === "jpg" ? ACTIVE : BORDER}
              onClick={() => {
                updateLook({ fmt: "jpg" }, "fmt" + Date.now());
              }}
            >
              {T.fmtJpg}
            </button>
          </div>
        </div>
        <p className="text-sm opacity-80">{savedAt.length > 0 ? T.savedAt(savedAt) : T.savedNone}</p>
      </section>
      <section className="card flex flex-col gap-2 p-4" aria-labelledby="pc-limits">
        <h2 id="pc-limits" className="text-base font-semibold">
          {T.limitsTitle}
        </h2>
        <ul className="list-disc ps-5 text-sm">
          {T.limits.map((s) => (
            <li key={s} className="text-start">
              {s}
            </li>
          ))}
        </ul>
        <p className="text-sm font-medium">{T.privacy}</p>
      </section>
      <div className="sticky bottom-0 z-10 flex flex-col gap-1 rounded-xl border p-2" style={BAR}>
        <p className="break-words text-sm font-medium">{headline}</p>
        <p className="min-h-5 break-words text-xs opacity-90" role="status" aria-live="polite">
          {notice}
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button type="button" className={"btn-secondary " + BTN} onClick={loadExample} disabled={busy}>
            {T.loadExample}
          </button>
          <button
            type="button"
            className={"btn-secondary " + BTN}
            disabled={busy}
            onClick={() => {
              fileRef.current.click();
            }}
          >
            {T.addPhotos}
          </button>
          <button
            type="button"
            className={"btn-primary " + BTN}
            disabled={busy || photos.length === 0}
            onClick={() => {
              void download();
            }}
          >
            {T.download}
          </button>
          <button type="button" className={"btn-ghost " + BTN} disabled={undo.length === 0} onClick={doUndo}>
            {T.undo}
          </button>
          <button type="button" className={"btn-ghost " + BTN} onClick={doReset}>
            {armed ? T.tapAgain : T.reset}
          </button>
        </div>
      </div>
    </fieldset>
  );
}
