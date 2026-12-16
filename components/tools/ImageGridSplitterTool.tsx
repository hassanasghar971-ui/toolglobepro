"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import {
  FORMAT_KEYS,
  MAX_COLS,
  MAX_FILE_BYTES,
  MAX_PIXELS,
  MAX_ROWS,
  MAX_TILES,
  ORDER_KEYS,
  PRESETS,
  SHAPE_KEYS,
  SIZE_KEYS,
  buildZip,
  clampInt,
  computeCrop,
  formatBytes,
  gridProblem,
  safeBase,
  tileFileName,
  tileNumber,
  tilePlans,
  zipFileName,
} from "../../lib/image-grid-engine";
import type { Rect, ZipEntry } from "../../lib/image-grid-engine";
import { T } from "../../lib/image-grid-text";

const KEY = "tgp-image-grid-settings";
const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 shrink-0 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const RED = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };
const ZERO_RECT: Rect = { x: 0, y: 0, w: 0, h: 0 };

interface ImgHandle {
  src: CanvasImageSource;
  w: number;
  h: number;
  close: () => void;
}

interface PicInfo {
  loaded: boolean;
  name: string;
  bytes: number;
  w: number;
  h: number;
}

interface TileOut {
  n: number;
  row: number;
  col: number;
  name: string;
  url: string;
  blob: Blob;
}

const EMPTY_PIC: PicInfo = { loaded: false, name: "", bytes: 0, w: 0, h: 0 };

function pad2(n: number): string {
  return n < 10 ? "0" + n : String(n);
}

function timeNow(): string {
  const d = new Date();
  return pad2(d.getHours()) + ":" + pad2(d.getMinutes());
}

function prefersReduced(): boolean {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

function pause(): Promise<void> {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, 0);
  });
}

function canvasBlob(canvas: HTMLCanvasElement, mime: string, quality: number): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) {
          resolve(b);
        } else {
          reject(new Error("blob"));
        }
      },
      mime,
      quality
    );
  });
}

async function readBytes(file: File): Promise<Uint8Array> {
  const delays = [0, 300, 900];
  let lastErr: unknown = null;
  for (const d of delays) {
    if (d > 0) {
      await new Promise<void>((resolve) => {
        window.setTimeout(resolve, d);
      });
    }
    try {
      if (typeof file.arrayBuffer === "function") {
        return new Uint8Array(await file.arrayBuffer());
      }
    } catch (e) {
      lastErr = e;
    }
    try {
      const buf = await new Promise<ArrayBuffer>((resolve, reject) => {
        const fr = new FileReader();
        fr.onload = () => resolve(fr.result as ArrayBuffer);
        fr.onerror = () => reject(new Error("read"));
        fr.readAsArrayBuffer(file);
      });
      return new Uint8Array(buf);
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error("read");
}

async function decodeImage(blob: Blob): Promise<ImgHandle> {
  if (typeof createImageBitmap === "function") {
    try {
      const bmp = await createImageBitmap(blob, { imageOrientation: "from-image" });
      if (bmp.width > 0 && bmp.height > 0) {
        return { src: bmp, w: bmp.width, h: bmp.height, close: () => bmp.close() };
      }
      bmp.close();
    } catch {
      /* fall back to an image element */
    }
  }
  return new Promise<ImgHandle>((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        resolve({
          src: img,
          w: img.naturalWidth,
          h: img.naturalHeight,
          close: () => URL.revokeObjectURL(url),
        });
      } else {
        URL.revokeObjectURL(url);
        reject(new Error("decode"));
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("decode"));
    };
    img.src = url;
  });
}

function saveBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export default function ImageGridSplitterTool() {
  const [rows, setRows] = useState(3);
  const [cols, setCols] = useState(3);
  const [shape, setShape] = useState("square");
  const [size, setSize] = useState("original");
  const [format, setFormat] = useState("jpg");
  const [order, setOrder] = useState("posting");
  const [pos, setPos] = useState(50);
  const [pic, setPic] = useState(EMPTY_PIC);
  const [imgVer, setImgVer] = useState(0);
  const [tiles, setTiles] = useState([] as TileOut[]);
  const [busy, setBusy] = useState("");
  const [errMsg, setErrMsg] = useState("");
  const [readFail, setReadFail] = useState(false);
  const [notice, setNotice] = useState("");
  const [armed, setArmed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [savedAt, setSavedAt] = useState("");
  const [inputKey, setInputKey] = useState(0);
  const [canShare, setCanShare] = useState(false);

  const handleRef = useRef(null as unknown as ImgHandle);
  const canvasRef = useRef(null as unknown as HTMLCanvasElement);
  const previewRef = useRef(null as unknown as HTMLDivElement);
  const resultRef = useRef(null as unknown as HTMLDivElement);
  const urlsRef = useRef([] as string[]);
  const runRef = useRef(0);
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);

  const say = useCallback((m: string) => {
    setNotice(m);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 4000);
  }, []);

  const focusNode = useCallback((ref: { current: HTMLDivElement }) => {
    window.setTimeout(() => {
      const el = ref.current;
      if (!el) return;
      try {
        el.focus({ preventScroll: true });
        el.scrollIntoView({ behavior: prefersReduced() ? "auto" : "smooth", block: "nearest" });
      } catch {
        /* ignore */
      }
    }, 60);
  }, []);

  const revokeUrls = useCallback(() => {
    for (const u of urlsRef.current) {
      try {
        URL.revokeObjectURL(u);
      } catch {
        /* ignore */
      }
    }
    urlsRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      runRef.current += 1;
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
      for (const u of urlsRef.current) {
        try {
          URL.revokeObjectURL(u);
        } catch {
          /* ignore */
        }
      }
      if (handleRef.current) handleRef.current.close();
    };
  }, []);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) {
        const d = JSON.parse(raw) as {
          rows?: number;
          cols?: number;
          shape?: string;
          size?: string;
          format?: string;
          order?: string;
        };
        if (typeof d.rows === "number" && typeof d.cols === "number") {
          const r = clampInt(d.rows, 1, MAX_ROWS);
          const c = clampInt(d.cols, 1, MAX_COLS);
          if (r * c <= MAX_TILES) {
            setRows(r);
            setCols(c);
          }
        }
        if (typeof d.shape === "string" && SHAPE_KEYS.indexOf(d.shape) >= 0) setShape(d.shape);
        if (typeof d.size === "string" && SIZE_KEYS.indexOf(d.size) >= 0) setSize(d.size);
        if (typeof d.format === "string" && FORMAT_KEYS.indexOf(d.format) >= 0) setFormat(d.format);
        if (typeof d.order === "string" && ORDER_KEYS.indexOf(d.order) >= 0) setOrder(d.order);
      }
    } catch {
      /* ignore */
    }
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    const id = window.setTimeout(() => {
      try {
        window.localStorage.setItem(
          KEY,
          JSON.stringify({ rows: rows, cols: cols, shape: shape, size: size, format: format, order: order })
        );
        setSavedAt(timeNow());
      } catch {
        setSavedAt("");
      }
    }, 300);
    return () => window.clearTimeout(id);
  }, [loaded, rows, cols, shape, size, format, order]);

  useEffect(() => {
    setCanShare(typeof navigator.share === "function");
    return undefined;
  }, []);

  useEffect(() => {
    runRef.current += 1;
    revokeUrls();
    setTiles([]);
    return undefined;
  }, [pic, imgVer, rows, cols, shape, pos, size, format, order, revokeUrls]);

  const crop = useMemo(
    () => (pic.loaded ? computeCrop(pic.w, pic.h, rows, cols, shape, pos) : ZERO_RECT),
    [pic, rows, cols, shape, pos]
  );
  const problem = pic.loaded ? gridProblem(pic.w, pic.h, crop, rows, cols) : "";
  const plans = useMemo(
    () => (pic.loaded && problem === "" ? tilePlans(crop, rows, cols, order, size) : []),
    [pic, problem, crop, rows, cols, order, size]
  );
  const first = plans[0];
  const slackX = pic.loaded && shape !== "free" && pic.w - crop.w >= 4;
  const slackY = pic.loaded && shape !== "free" && pic.h - crop.h >= 4;

  useEffect(() => {
    if (!pic.loaded) return undefined;
    const canvas = canvasRef.current;
    const h = handleRef.current;
    if (!canvas) return undefined;
    if (!h) return undefined;
    if (crop.w < 1) return undefined;
    if (crop.h < 1) return undefined;
    try {
      const pw = Math.min(640, crop.w);
      const ph = Math.max(1, Math.round((pw * crop.h) / crop.w));
      canvas.width = pw;
      canvas.height = ph;
      const ctx = canvas.getContext("2d");
      if (!ctx) return undefined;
      ctx.drawImage(h.src, crop.x, crop.y, crop.w, crop.h, 0, 0, pw, ph);
      const lw = Math.max(1, Math.round(pw / 300));
      const lines: number[][] = [];
      for (let c = 1; c < cols; c += 1) {
        const x = Math.round((pw * c) / cols);
        lines.push([x, 0, x, ph]);
      }
      for (let r = 1; r < rows; r += 1) {
        const y = Math.round((ph * r) / rows);
        lines.push([0, y, pw, y]);
      }
      const passes = [
        { color: "rgba(0,0,0,0.7)", width: lw + 2 },
        { color: "rgba(255,255,255,0.95)", width: lw },
      ];
      for (const pass of passes) {
        ctx.strokeStyle = pass.color;
        ctx.lineWidth = pass.width;
        ctx.beginPath();
        for (const ln of lines) {
          ctx.moveTo(ln[0] ?? 0, ln[1] ?? 0);
          ctx.lineTo(ln[2] ?? 0, ln[3] ?? 0);
        }
        ctx.stroke();
      }
      const fs = Math.max(12, Math.round(Math.min(pw / cols, ph / rows) * 0.3));
      ctx.font = "bold " + fs + "px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineJoin = "round";
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const label = String(tileNumber(r, c, rows, cols, order));
          const cx = (pw * (c + 0.5)) / cols;
          const cy = (ph * (r + 0.5)) / rows;
          ctx.lineWidth = Math.max(3, Math.round(fs / 5));
          ctx.strokeStyle = "rgba(0,0,0,0.75)";
          ctx.strokeText(label, cx, cy);
          ctx.fillStyle = "#ffffff";
          ctx.fillText(label, cx, cy);
        }
      }
    } catch {
      setErrMsg(T.errors.preview);
    }
    return undefined;
  }, [pic.loaded, imgVer, crop, rows, cols, order]);

  const openBlob = async (blob: Blob, name: string): Promise<void> => {
    let handle: ImgHandle;
    try {
      handle = await decodeImage(blob);
    } catch {
      setErrMsg(T.errors.decode);
      return;
    }
    if (handle.w * handle.h > MAX_PIXELS) {
      handle.close();
      setErrMsg(T.errors.tooManyPixels(Math.round(MAX_PIXELS / 1000000)));
      return;
    }
    if (handleRef.current) handleRef.current.close();
    handleRef.current = handle;
    setErrMsg("");
    setReadFail(false);
    setPos(50);
    setPic({ loaded: true, name: name, bytes: blob.size, w: handle.w, h: handle.h });
    setImgVer((v) => v + 1);
    say(T.picture.opened(handle.w, handle.h));
    focusNode(previewRef);
  };

  const onPick = async (e: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const files = e.target.files;
    const f = files ? files.item(0) : null;
    if (!f) return;
    setErrMsg("");
    setReadFail(false);
    if (f.type !== "" && !f.type.startsWith("image/")) {
      setErrMsg(T.errors.notImage);
      setInputKey((k) => k + 1);
      return;
    }
    if (f.size > MAX_FILE_BYTES) {
      setErrMsg(T.errors.tooBigFile(Math.round(MAX_FILE_BYTES / 1000000)));
      setInputKey((k) => k + 1);
      return;
    }
    try {
      const bytes = await readBytes(f);
      const blob = new Blob([bytes as BlobPart], { type: f.type });
      setInputKey((k) => k + 1);
      await openBlob(blob, f.name);
    } catch {
      setReadFail(true);
      setErrMsg(T.errors.read);
      setInputKey((k) => k + 1);
    }
  };

  const loadExample = async (): Promise<void> => {
    setArmed(false);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1200;
      canvas.height = 1200;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("ctx");
      const letters = "ABCDEFGHI";
      ctx.font = "bold 260px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let i = 0; i < 9; i += 1) {
        const r = Math.floor(i / 3);
        const c = i % 3;
        ctx.fillStyle = "hsl(" + i * 40 + ",70%,55%)";
        ctx.fillRect(c * 400, r * 400, 400, 400);
        ctx.fillStyle = "#ffffff";
        ctx.fillText(letters.charAt(i), c * 400 + 200, r * 400 + 210);
      }
      ctx.strokeStyle = "rgba(255,255,255,0.85)";
      ctx.lineWidth = 40;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(1200, 1200);
      ctx.stroke();
      const blob = await canvasBlob(canvas, "image/png", 1);
      await openBlob(blob, "example.png");
    } catch {
      setErrMsg(T.errors.example);
    }
  };

  const doSplit = async (): Promise<void> => {
    if (!pic.loaded) return;
    if (problem !== "") return;
    const h = handleRef.current;
    if (!h) return;
    setErrMsg("");
    revokeUrls();
    setTiles([]);
    runRef.current += 1;
    const runId = runRef.current;
    const made: TileOut[] = [];
    try {
      const mime = format === "png" ? "image/png" : "image/jpeg";
      const ext = format === "png" ? "png" : "jpg";
      const base = safeBase(pic.name);
      for (let i = 0; i < plans.length; i += 1) {
        const p = plans[i];
        if (!p) continue;
        if (runRef.current !== runId) {
          for (const t of made) URL.revokeObjectURL(t.url);
          setBusy("");
          return;
        }
        setBusy(T.working(i + 1, plans.length));
        await pause();
        const canvas = document.createElement("canvas");
        canvas.width = p.outW;
        canvas.height = p.outH;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("ctx");
        if (format === "jpg") {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, p.outW, p.outH);
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(h.src, p.x, p.y, p.w, p.h, 0, 0, p.outW, p.outH);
        const blob = await canvasBlob(canvas, mime, 0.92);
        canvas.width = 1;
        canvas.height = 1;
        const url = URL.createObjectURL(blob);
        urlsRef.current.push(url);
        made.push({
          n: p.number,
          row: p.row,
          col: p.col,
          name: tileFileName(base, p.number, plans.length, p.row, p.col, ext),
          url: url,
          blob: blob,
        });
      }
      if (runRef.current !== runId) {
        for (const t of made) URL.revokeObjectURL(t.url);
        setBusy("");
        return;
      }
      setTiles(made);
      setBusy("");
      say(T.results.ready(made.length));
      focusNode(resultRef);
    } catch {
      for (const t of made) URL.revokeObjectURL(t.url);
      urlsRef.current = [];
      setBusy("");
      setErrMsg(T.errors.make);
    }
  };

  const sortedTiles = () => tiles.slice().sort((a, b) => a.n - b.n);

  const doZip = async (): Promise<void> => {
    if (tiles.length === 0) return;
    setBusy(T.zipping);
    try {
      const entries: ZipEntry[] = [];
      for (const t of sortedTiles()) {
        const buf = await t.blob.arrayBuffer();
        entries.push({ name: t.name, data: new Uint8Array(buf) });
      }
      const zip = buildZip(entries);
      const blob = new Blob([zip as BlobPart], { type: "application/zip" });
      saveBlob(blob, zipFileName(safeBase(pic.name)));
      say(T.results.zipDone(entries.length));
    } catch {
      setErrMsg(T.errors.zip);
    }
    setBusy("");
  };

  const doShare = async (): Promise<void> => {
    if (tiles.length === 0) return;
    try {
      const files = sortedTiles().map((t) => new File([t.blob], t.name, { type: t.blob.type }));
      if (typeof navigator.canShare === "function" && !navigator.canShare({ files: files })) {
        say(T.results.shareNo);
        return;
      }
      await navigator.share({ files: files, title: T.toolName });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      say(T.results.shareFail);
    }
  };

  const onReset = () => {
    if (!armed) {
      setArmed(true);
      armTimer.current = window.setTimeout(() => setArmed(false), 5000);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    runRef.current += 1;
    if (handleRef.current) handleRef.current.close();
    handleRef.current = null as unknown as ImgHandle;
    revokeUrls();
    setTiles([]);
    setPic(EMPTY_PIC);
    setErrMsg("");
    setReadFail(false);
    setBusy("");
    setInputKey((k) => k + 1);
    say(T.cleared);
  };

  const changeCols = (d: number) => {
    const n = clampInt(cols + d, 1, MAX_COLS);
    if (n * rows > MAX_TILES) return;
    setCols(n);
  };

  const changeRows = (d: number) => {
    const n = clampInt(rows + d, 1, MAX_ROWS);
    if (n * cols > MAX_TILES) return;
    setRows(n);
  };

  const canMoreCols = cols < MAX_COLS && (cols + 1) * rows <= MAX_TILES;
  const canMoreRows = rows < MAX_ROWS && (rows + 1) * cols <= MAX_TILES;

  const renderChips = (
    id: string,
    label: string,
    keys: string[],
    labels: string[],
    value: string,
    onSelect: (k: string) => void
  ) => (
    <div>
      <p id={id} className="mb-1 text-sm font-medium">
        {label}
      </p>
      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-labelledby={id}>
        {keys.map((k, i) => (
          <button
            key={k}
            type="button"
            aria-pressed={value === k}
            className={"chip " + BTN}
            style={value === k ? ACTIVE : BORDER}
            onClick={() => onSelect(k)}
          >
            {labels[i] ?? k}
          </button>
        ))}
      </div>
    </div>
  );

  const renderStepper = (
    label: string,
    value: number,
    lessLabel: string,
    moreLabel: string,
    canLess: boolean,
    canMore: boolean,
    onLess: () => void,
    onMore: () => void
  ) => (
    <div className="flex items-center justify-between gap-2">
      <span className="text-sm font-medium">{label}</span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          className={"btn-secondary " + BTN}
          style={{ minWidth: 44 }}
          disabled={!canLess}
          aria-label={lessLabel}
          onClick={onLess}
        >
          -
        </button>
        <span className="min-w-8 text-center font-mono text-lg" aria-live="polite">
          {value}
        </span>
        <button
          type="button"
          className={"btn-secondary " + BTN}
          style={{ minWidth: 44 }}
          disabled={!canMore}
          aria-label={moreLabel}
          onClick={onMore}
        >
          +
        </button>
      </div>
    </div>
  );

  const total = rows * cols;
  const headline =
    busy !== ""
      ? busy
      : tiles.length > 0
        ? T.headlineDone(tiles.length)
        : pic.loaded
          ? T.headlineReady(total)
          : T.headlineNone;

  const upscaled = first ? first.outW > first.w : false;
  const reduced = first ? first.outW < first.w : false;
  const splitDisabled = !pic.loaded || problem !== "" || busy !== "";

  return (
    <div className="flex flex-col gap-4">
      {errMsg !== "" ? (
        <div className="card flex flex-col gap-2 p-3 text-sm" style={RED} role="alert">
          <p className="text-start">{errMsg}</p>
          {readFail ? (
            <div className="flex gap-2 overflow-x-auto pb-1">
              <button type="button" className={"btn-secondary " + BTN} onClick={() => window.location.reload()}>
                {T.refresh}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      <section className="card flex flex-col gap-2 p-3">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="igs-file" className="text-sm font-semibold">
            {T.picture.choose}
          </label>
          <button
            type="button"
            className={"btn-secondary " + BTN}
            onClick={() => {
              void loadExample();
            }}
          >
            {T.loadExample}
          </button>
        </div>
        <input
          key={inputKey}
          id="igs-file"
          type="file"
          accept="image/*"
          className="input w-full"
          onChange={(e) => {
            void onPick(e);
          }}
        />
        <p className="text-xs opacity-80">{T.picture.hint}</p>
        <p className="text-sm text-start" dir="auto">
          {pic.loaded ? T.picture.info(pic.name, pic.w, pic.h, formatBytes(pic.bytes)) : T.picture.none}
        </p>
      </section>

      <section className="card flex flex-col gap-3 p-3" aria-labelledby="igs-grid-title">
        <h2 id="igs-grid-title" className="text-base font-semibold">
          {T.grid.title}
        </h2>
        <div>
          <p id="igs-quick" className="mb-1 text-sm font-medium">
            {T.grid.quick}
          </p>
          <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-labelledby="igs-quick">
            {PRESETS.map((pr) => {
              const pr1 = pr[0] ?? 1;
              const pc1 = pr[1] ?? 1;
              const on = rows === pr1 && cols === pc1;
              return (
                <button
                  key={pr1 + "x" + pc1}
                  type="button"
                  aria-pressed={on}
                  className={"chip " + BTN}
                  style={on ? ACTIVE : BORDER}
                  onClick={() => {
                    setRows(pr1);
                    setCols(pc1);
                  }}
                >
                  {T.grid.presetLabel(pc1, pr1)}
                </button>
              );
            })}
          </div>
        </div>
        {renderStepper(
          T.grid.across,
          cols,
          T.grid.fewerAcross,
          T.grid.moreAcross,
          cols > 1,
          canMoreCols,
          () => changeCols(-1),
          () => changeCols(1)
        )}
        {renderStepper(
          T.grid.down,
          rows,
          T.grid.fewerDown,
          T.grid.moreDown,
          rows > 1,
          canMoreRows,
          () => changeRows(-1),
          () => changeRows(1)
        )}
        <p className="text-xs opacity-80">{T.grid.limit(MAX_TILES)}</p>
        {renderChips("igs-shape", T.grid.shape, SHAPE_KEYS, T.grid.shapes, shape, setShape)}
        <p className="text-xs opacity-80">{T.grid.shapeHint}</p>
        {pic.loaded && (slackX || slackY) ? (
          <div className="flex flex-col gap-1">
            <label htmlFor="igs-pos" className="text-sm font-medium">
              {(slackX ? T.grid.cropX : T.grid.cropY) + ": " + pos + "%"}
            </label>
            <input
              id="igs-pos"
              type="range"
              min={0}
              max={100}
              step={1}
              value={pos}
              className="h-11 w-full"
              onChange={(e) => setPos(clampInt(Number(e.target.value), 0, 100))}
            />
          </div>
        ) : null}
      </section>

      <section className="card flex flex-col gap-3 p-3" aria-labelledby="igs-out-title">
        <h2 id="igs-out-title" className="text-base font-semibold">
          {T.output.title}
        </h2>
        {renderChips("igs-size", T.output.size, SIZE_KEYS, T.output.sizes, size, setSize)}
        {renderChips("igs-format", T.output.format, FORMAT_KEYS, T.output.formats, format, setFormat)}
        {renderChips("igs-order", T.output.order, ORDER_KEYS, T.output.orders, order, setOrder)}
        <p className="text-xs opacity-80">{order === "posting" ? T.output.orderPosting : T.output.orderReading}</p>
      </section>

      {pic.loaded ? (
        <div ref={previewRef} tabIndex={-1} className="card flex flex-col gap-2 p-3 outline-none">
          <h2 className="text-base font-semibold">{T.preview.title}</h2>
          <canvas
            ref={canvasRef}
            className="w-full rounded-lg"
            style={{ height: "auto" }}
            role="img"
            aria-label={T.preview.alt(rows, cols)}
          />
          {problem !== "" ? (
            <p className="card p-3 text-sm" style={AMBER}>
              {T.preview.tiny}
            </p>
          ) : first ? (
            <p className="text-sm text-start">
              {T.preview.summary(plans.length, first.w, first.h, first.outW, first.outH)}
            </p>
          ) : null}
          {upscaled ? <p className="text-xs font-medium">{T.preview.upscaled}</p> : null}
          {reduced ? <p className="text-xs font-medium">{T.preview.reduced}</p> : null}
          <button
            type="button"
            className={"btn-primary " + BTN}
            disabled={splitDisabled}
            onClick={() => {
              void doSplit();
            }}
          >
            {T.split}
          </button>
        </div>
      ) : null}

      {tiles.length > 0 ? (
        <div ref={resultRef} tabIndex={-1} className="card flex flex-col gap-3 p-3 outline-none" style={BORDER}>
          <h2 className="text-base font-semibold">{T.results.title}</h2>
          <div
            className="grid gap-1"
            style={{ gridTemplateColumns: "repeat(" + cols + ", minmax(0, 1fr))" }}
          >
            {tiles.map((t) => (
              <div key={t.n} className="relative overflow-hidden rounded">
                <img
                  src={t.url}
                  alt={T.results.thumbAlt(t.n, t.row + 1, t.col + 1)}
                  className="block h-auto w-full"
                />
                <span
                  className="absolute left-1 top-1 rounded px-1 font-bold"
                  style={{
                    background: "rgba(0,0,0,0.65)",
                    color: "#ffffff",
                    fontSize: cols > 6 ? 9 : 12,
                  }}
                >
                  {t.n}
                </span>
              </div>
            ))}
          </div>
          <div>
            <p className="mb-1 text-sm font-medium">{T.results.saveTitle}</p>
            <div className="flex flex-wrap gap-2">
              {sortedTiles().map((t) => (
                <a
                  key={t.n}
                  href={t.url}
                  download={t.name}
                  className={"btn-secondary " + BTN}
                  style={{ minWidth: 44 }}
                  aria-label={T.results.saveLabel(t.n, t.row + 1, t.col + 1)}
                >
                  {t.n}
                </a>
              ))}
            </div>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              className={"btn-primary " + BTN}
              disabled={busy !== ""}
              onClick={() => {
                void doZip();
              }}
            >
              {T.results.zip}
            </button>
            {canShare ? (
              <button
                type="button"
                className={"btn-secondary " + BTN}
                onClick={() => {
                  void doShare();
                }}
              >
                {T.results.share}
              </button>
            ) : null}
          </div>
          <p className="text-xs opacity-80">{T.results.note}</p>
        </div>
      ) : null}

      <section className="card p-4" aria-labelledby="igs-limits-title">
        <h2 id="igs-limits-title" className="text-base font-semibold">
          {T.limitsTitle}
        </h2>
        <ul className="mt-2 list-disc space-y-1 ps-5 text-sm">
          {T.limits.map((s, i) => (
            <li key={i} className="text-start">
              {s}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs opacity-80">{T.privacyNote}</p>
        <p className="mt-1 text-xs opacity-80">{savedAt !== "" ? T.savedAt(savedAt) : ""}</p>
      </section>

      <div
        className="sticky bottom-0 z-10 flex flex-col gap-1 rounded-xl border p-2"
        style={{
          background: "rgba(128,128,128,0.2)",
          backdropFilter: "blur(10px)",
          borderColor: "rgba(128,128,128,0.35)",
        }}
      >
        <p className="text-sm font-medium">{headline}</p>
        <p className="min-h-5 text-xs" role="status" aria-live="polite">
          {notice}
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            className={"btn-secondary " + BTN}
            onClick={() => {
              void loadExample();
            }}
          >
            {T.loadExample}
          </button>
          <button
            type="button"
            className={"btn-primary " + BTN}
            disabled={splitDisabled}
            onClick={() => {
              void doSplit();
            }}
          >
            {T.split}
          </button>
          {tiles.length > 0 ? (
            <button
              type="button"
              className={"btn-secondary " + BTN}
              disabled={busy !== ""}
              onClick={() => {
                void doZip();
              }}
            >
              {T.results.zip}
            </button>
          ) : null}
          <button type="button" className={"btn-ghost " + BTN} onClick={onReset}>
            {armed ? T.resetArmed : T.reset}
          </button>
        </div>
      </div>
    </div>
  );
}
