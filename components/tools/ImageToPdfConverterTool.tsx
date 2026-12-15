"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import {
  DEFAULTS,
  MARGINS,
  MAX_FILES,
  MAX_FILE_BYTES,
  MAX_PIXELS,
  MAX_SIDES,
  MAX_TOTAL_BYTES,
  ORIENTS,
  OUTPUTS,
  QUALITIES,
  SIZES,
  TABS,
  baseName,
  buildPdf,
  buildZip,
  compareNames,
  dosStamp,
  layoutPage,
  safeFileName,
  sanitizeSettings,
  uniqueNames,
} from "../../lib/image-to-pdf-engine";
import type { PdfPage, Settings, TabId } from "../../lib/image-to-pdf-engine";
import { T } from "../../lib/image-to-pdf-text";

const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 shrink-0 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const RED = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };
const KEY = "tgp-image-to-pdf-settings";

interface Item {
  id: number;
  name: string;
  size: number;
  w: number;
  h: number;
  rot: number;
  thumb: string;
}

interface Result {
  url: string;
  name: string;
  size: number;
  pages: number;
  kind: string;
  blob: Blob;
}

interface Rendered {
  name: string;
  bytes: Uint8Array;
  w: number;
  h: number;
}

function pause(): Promise<void> {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, 0);
  });
}

function readWithReader(file: Blob): Promise<ArrayBuffer> {
  return new Promise<ArrayBuffer>((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => {
      if (fr.result instanceof ArrayBuffer) {
        resolve(fr.result);
      } else {
        reject(new Error("read"));
      }
    };
    fr.onerror = () => reject(new Error("read"));
    fr.readAsArrayBuffer(file);
  });
}

async function readBuffer(file: File): Promise<ArrayBuffer> {
  const delays = [0, 300, 900];
  for (const d of delays) {
    if (d > 0) {
      await new Promise<void>((resolve) => {
        window.setTimeout(resolve, d);
      });
    }
    try {
      return await file.arrayBuffer();
    } catch {
      /* try the next way */
    }
    try {
      return await readWithReader(file);
    } catch {
      /* try again after a short wait */
    }
  }
  throw new Error("read");
}

async function decodeBlob(blob: Blob): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(blob, { imageOrientation: "from-image" });
  } catch {
    /* try the plain call */
  }
  return await createImageBitmap(blob);
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) {
          resolve(b);
        } else {
          reject(new Error("encode"));
        }
      },
      type,
      quality,
    );
  });
}

async function makeThumb(bitmap: ImageBitmap): Promise<string> {
  const scale = Math.min(1, 160 / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bitmap, 0, 0, w, h);
  const blob = await canvasToBlob(canvas, "image/jpeg", 0.7);
  return URL.createObjectURL(blob);
}

async function renderJpeg(
  bitmap: ImageBitmap,
  rot: number,
  maxSide: number,
  quality: number,
): Promise<{ bytes: Uint8Array; w: number; h: number }> {
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const dw = Math.max(1, Math.round(bitmap.width * scale));
  const dh = Math.max(1, Math.round(bitmap.height * scale));
  const turned = rot % 2 === 1;
  const cw = turned ? dh : dw;
  const ch = turned ? dw : dh;
  const canvas = document.createElement("canvas");
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, cw, ch);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.translate(cw / 2, ch / 2);
  ctx.rotate((rot * Math.PI) / 2);
  ctx.drawImage(bitmap, -dw / 2, -dh / 2, dw, dh);
  const blob = await canvasToBlob(canvas, "image/jpeg", quality / 100);
  const buf = await blob.arrayBuffer();
  canvas.width = 1;
  canvas.height = 1;
  return { bytes: new Uint8Array(buf), w: cw, h: ch };
}

export default function ImageToPdfConverterTool() {
  const [s, setS] = useState({ ...DEFAULTS } as Settings);
  const [tab, setTab] = useState("images" as TabId);
  const [items, setItems] = useState([] as Item[]);
  const [history, setHistory] = useState([] as Item[][]);
  const [results, setResults] = useState([] as Result[]);
  const [skipped, setSkipped] = useState([] as string[]);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState("");
  const [progress, setProgress] = useState("");
  const [notice, setNotice] = useState("");
  const [armed, setArmed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [fileKey, setFileKey] = useState(0);
  const [camKey, setCamKey] = useState(0);

  const blobs = useRef(new Map<number, Blob>());
  const thumbs = useRef(new Map<number, string>());
  const nextId = useRef(1);
  const cancelRef = useRef(false);
  const itemsRef = useRef([] as Item[]);
  const resultUrlRef = useRef("");
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);
  const resRef = useRef(null as unknown as HTMLDivElement);
  const fileRef = useRef(null as unknown as HTMLInputElement);
  const camRef = useRef(null as unknown as HTMLInputElement);

  itemsRef.current = items;
  const locked = busy !== "";
  const result = results[0];

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) {
        setS(sanitizeSettings(JSON.parse(raw)));
      }
    } catch {
      /* ignore broken saved data */
    }
    setCanShare(
      typeof navigator !== "undefined" &&
        typeof navigator.share === "function" &&
        typeof navigator.canShare === "function",
    );
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    const thumbMap = thumbs.current;
    return () => {
      cancelRef.current = true;
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
      thumbMap.forEach((url) => URL.revokeObjectURL(url));
      if (resultUrlRef.current !== "") {
        URL.revokeObjectURL(resultUrlRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    const id = window.setTimeout(() => {
      try {
        window.localStorage.setItem(KEY, JSON.stringify(s));
      } catch {
        /* storage full or blocked */
      }
    }, 300);
    return () => window.clearTimeout(id);
  }, [s, loaded]);

  function flash(msg: string) {
    setNotice(msg);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 6000);
  }

  function scrollToResult() {
    window.setTimeout(() => {
      if (resRef.current) {
        resRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 150);
  }

  function invalidate() {
    if (resultUrlRef.current !== "") {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = "";
    }
    setResults([]);
  }

  function pushHistory() {
    const snapshot = itemsRef.current;
    setHistory((h) => [...h.slice(-9), snapshot]);
  }

  function commit(next: Item[]) {
    pushHistory();
    invalidate();
    setItems(next);
  }

  function patchSetting(p: Partial<Settings>) {
    invalidate();
    setS((prev) => ({ ...prev, ...p }));
  }

  async function makeItem(name: string, size: number, blob: Blob): Promise<Item> {
    const bitmap = await decodeBlob(blob);
    try {
      if (bitmap.width * bitmap.height > MAX_PIXELS) {
        throw new Error("pixels");
      }
      const thumb = await makeThumb(bitmap);
      const id = nextId.current;
      nextId.current += 1;
      blobs.current.set(id, blob);
      thumbs.current.set(id, thumb);
      return { id, name, size, w: bitmap.width, h: bitmap.height, rot: 0, thumb };
    } finally {
      bitmap.close();
    }
  }

  async function addFiles(list: File[]): Promise<void> {
    if (list.length === 0) return;
    setErr("");
    invalidate();
    pushHistory();
    setBusy("adding");
    const skippedNow: string[] = [];
    let total = itemsRef.current.reduce((sum, it) => sum + it.size, 0);
    let count = itemsRef.current.length;
    let added = 0;

    for (let i = 0; i < list.length; i++) {
      const file = list[i];
      if (!file) continue;
      setProgress(T.adding(i + 1, list.length));
      if (count >= MAX_FILES) {
        skippedNow.push(T.skip.limit(file.name, MAX_FILES));
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        skippedNow.push(T.skip.big(file.name, Math.round(MAX_FILE_BYTES / 1048576)));
        continue;
      }
      if (total + file.size > MAX_TOTAL_BYTES) {
        skippedNow.push(T.skip.total(file.name, Math.round(MAX_TOTAL_BYTES / 1048576)));
        continue;
      }
      if (file.type !== "" && !file.type.startsWith("image/")) {
        skippedNow.push(T.skip.notImage(file.name));
        continue;
      }
      try {
        const buf = await readBuffer(file);
        const blob = new Blob([buf as BlobPart], { type: file.type !== "" ? file.type : "image/jpeg" });
        const it = await makeItem(file.name, buf.byteLength, blob);
        itemsRef.current = [...itemsRef.current, it];
        setItems((prev) => [...prev, it]);
        total += buf.byteLength;
        count += 1;
        added += 1;
      } catch (e) {
        const code = e instanceof Error ? e.message : "";
        skippedNow.push(
          code === "pixels"
            ? T.skip.pixels(file.name)
            : code === "read"
              ? T.skip.read(file.name)
              : T.skip.decode(file.name),
        );
      }
      await pause();
    }

    setBusy("");
    setProgress("");
    setSkipped(skippedNow);
    setFileKey((k) => k + 1);
    setCamKey((k) => k + 1);
    setTab("images");
    if (added > 0) {
      flash(T.n.added(added));
    }
  }

  function onPick(e: ChangeEvent<HTMLInputElement>) {
    const files = e.target.files ? Array.from(e.target.files) : [];
    void addFiles(files);
  }

  function move(i: number, d: number) {
    const j = i + d;
    const a = [...items];
    const x = a[i];
    const y = a[j];
    if (!x) return;
    if (!y) return;
    a[i] = y;
    a[j] = x;
    commit(a);
  }

  function rotate(i: number) {
    commit(items.map((it, k) => (k === i ? { ...it, rot: (it.rot + 1) % 4 } : it)));
  }

  function remove(i: number) {
    commit(items.filter((_, k) => k !== i));
  }

  function sortNames() {
    commit([...items].sort((a, b) => compareNames(a.name, b.name)));
    flash(T.n.sorted);
  }

  function removeAll() {
    if (items.length === 0) return;
    commit([]);
    setSkipped([]);
    flash(T.n.removedAll);
  }

  function undo() {
    const last = history[history.length - 1];
    if (!last) return;
    invalidate();
    setItems(last);
    setHistory((h) => h.slice(0, -1));
    flash(T.n.undone);
  }

  function finish(bytes: Uint8Array, name: string, type: string, pages: number, kind: string) {
    const blob = new Blob([bytes as BlobPart], { type });
    const url = URL.createObjectURL(blob);
    resultUrlRef.current = url;
    setResults([{ url, name, size: blob.size, pages, kind, blob }]);
    flash(T.n.ready(name));
    scrollToResult();
  }

  async function runCreate(list: Item[], st: Settings): Promise<void> {
    if (list.length === 0) {
      setErr(T.err.noImages);
      flash(T.err.noImages);
      return;
    }
    invalidate();
    setErr("");
    setBusy("creating");
    cancelRef.current = false;
    let current = "";

    try {
      const rendered: Rendered[] = [];
      for (let i = 0; i < list.length; i++) {
        if (cancelRef.current) {
          flash(T.n.cancelled);
          return;
        }
        const it = list[i];
        if (!it) continue;
        current = it.name;
        setProgress(T.creating(i + 1, list.length));
        const blob = blobs.current.get(it.id);
        if (!blob) throw new Error("missing");
        const bitmap = await decodeBlob(blob);
        try {
          const r = await renderJpeg(bitmap, it.rot, st.maxSide, st.quality);
          rendered.push({ name: it.name, bytes: r.bytes, w: r.w, h: r.h });
        } finally {
          bitmap.close();
        }
        await pause();
      }

      current = "";
      const fname = safeFileName(st.fname);
      const pageOf = (r: Rendered): PdfPage => ({
        jpeg: r.bytes,
        imgW: r.w,
        imgH: r.h,
        layout: layoutPage(r.w, r.h, st.size, st.orient, st.margin),
      });

      if (st.output === "each") {
        const names = uniqueNames(
          rendered.map((r) => baseName(r.name)),
          ".pdf",
        );
        const entries = rendered.map((r, i) => ({
          name: names[i] ?? "image-" + String(i + 1) + ".pdf",
          data: buildPdf([pageOf(r)]),
        }));
        const stamp = dosStamp(new Date());
        finish(buildZip(entries, stamp.time, stamp.date), fname + ".zip", "application/zip", rendered.length, "zip");
      } else {
        finish(buildPdf(rendered.map(pageOf)), fname + ".pdf", "application/pdf", rendered.length, "pdf");
      }
    } catch {
      const msg = T.err.createFail(current !== "" ? current : fnameFallback());
      setErr(msg);
      flash(msg);
    } finally {
      setBusy("");
      setProgress("");
    }
  }

  function fnameFallback(): string {
    return safeFileName(s.fname);
  }

  async function loadExample(): Promise<void> {
    if (locked) return;
    setBusy("adding");
    setErr("");
    setSkipped([]);
    const made: Item[] = [];

    try {
      const dims: number[][] = [
        [800, 1131],
        [1131, 800],
        [800, 1131],
      ];
      const colors = ["#fde68a", "#bfdbfe", "#bbf7d0"];
      for (let i = 0; i < 3; i++) {
        setProgress(T.adding(i + 1, 3));
        const dim = dims[i] ?? [800, 1131];
        const w = dim[0] ?? 800;
        const h = dim[1] ?? 1131;
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("canvas");
        ctx.fillStyle = colors[i] ?? "#ffffff";
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = "#374151";
        ctx.lineWidth = 8;
        ctx.strokeRect(24, 24, w - 48, h - 48);
        ctx.fillStyle = "#1f2937";
        ctx.font = "bold 90px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(T.sample.page(i + 1), w / 2, h / 2);
        const blob = await canvasToBlob(canvas, "image/jpeg", 0.85);
        made.push(await makeItem("sample-" + String(i + 1) + ".jpg", blob.size, blob));
        await pause();
      }
    } catch {
      setErr(T.err.exampleFail);
      setBusy("");
      setProgress("");
      return;
    }

    pushHistory();
    invalidate();
    setItems(made);
    itemsRef.current = made;
    const st: Settings = { ...s, size: "a4", orient: "auto", margin: "small", output: "one" };
    setS(st);
    setTab("images");
    await runCreate(made, st);
  }

  function download() {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.url;
    a.download = result.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    flash(T.n.downloaded);
  }

  async function shareFile(): Promise<void> {
    if (!result) return;
    try {
      const file = new File([result.blob], result.name, { type: result.blob.type });
      if (!navigator.canShare({ files: [file] })) {
        flash(T.n.shareNo);
        return;
      }
      await navigator.share({ files: [file], title: result.name });
    } catch {
      /* share was cancelled */
    }
  }

  function reset() {
    if (!armed) {
      setArmed(true);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => setArmed(false), 5000);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    thumbs.current.forEach((url) => URL.revokeObjectURL(url));
    thumbs.current.clear();
    blobs.current.clear();
    invalidate();
    setItems([]);
    setHistory([]);
    setSkipped([]);
    setErr("");
    setS({ ...DEFAULTS });
    setTab("images");
    flash(T.n.resetDone);
  }

  function renderChips(
    label: string,
    ids: readonly string[],
    names: Record<string, string>,
    current: string,
    pick: (v: string) => void,
  ) {
    return (
      <div role="group" aria-label={label} className="space-y-2">
        <p className="text-sm font-medium">{label}</p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {ids.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={current === id}
              disabled={locked}
              className={"chip " + BTN}
              style={current === id ? ACTIVE : BORDER}
              onClick={() => pick(id)}
            >
              {names[id] ?? id}
            </button>
          ))}
        </div>
      </div>
    );
  }

  const createLabel = s.output === "each" ? T.createZip : T.createPdf;
  const headline = locked
    ? progress
    : result
      ? T.barResult(result.name, T.sizeText(result.size))
      : items.length === 0
        ? T.barNone
        : T.barHeadline(items.length);

  return (
    <div className="space-y-4">
      <p className="text-sm opacity-80">{T.lead}</p>

      <input
        key={"f" + String(fileKey)}
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        tabIndex={-1}
        aria-hidden="true"
        onChange={onPick}
      />
      <input
        key={"c" + String(camKey)}
        ref={camRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        tabIndex={-1}
        aria-hidden="true"
        onChange={onPick}
      />

      <div role="tablist" aria-label={T.tabsLabel} className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={"chip " + BTN}
            style={tab === id ? ACTIVE : BORDER}
            onClick={() => setTab(id)}
          >
            {T.tabs[id]}
          </button>
        ))}
      </div>

      {tab === "images" ? (
        <div className="space-y-4">
          <div className="card space-y-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold">{T.imagesTitle}</h2>
              <button
                type="button"
                className={"btn-secondary " + BTN}
                style={BORDER}
                disabled={locked}
                onClick={() => void loadExample()}
              >
                {T.loadExample}
              </button>
            </div>
            <p className="text-sm opacity-80">{T.imagesHint}</p>
            <div className="flex gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                className={"btn-primary " + BTN}
                disabled={locked}
                onClick={() => fileRef.current.click()}
              >
                {T.addImages}
              </button>
              <button
                type="button"
                className={"btn-secondary " + BTN}
                style={BORDER}
                disabled={locked}
                onClick={() => camRef.current.click()}
              >
                {T.takePhoto}
              </button>
              <button
                type="button"
                className={"btn-secondary " + BTN}
                style={BORDER}
                disabled={locked ? true : items.length < 2}
                onClick={sortNames}
              >
                {T.sortName}
              </button>
              <button
                type="button"
                className={"btn-secondary " + BTN}
                style={BORDER}
                disabled={locked ? true : items.length === 0}
                onClick={removeAll}
              >
                {T.removeAll}
              </button>
            </div>

            {skipped.length > 0 ? (
              <div className="space-y-1 rounded-xl border p-3 text-sm" style={AMBER} role="alert">
                <p className="font-medium">{T.skippedTitle}</p>
                <ul className="list-disc ps-5">
                  {skipped.map((m, i) => (
                    <li key={i} className="text-start">
                      {m}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {items.length === 0 ? (
              <p className="text-sm opacity-80">{T.emptyList}</p>
            ) : (
              <ul className="space-y-2">
                {items.map((it, i) => (
                  <li key={it.id} className="space-y-2 rounded-xl border p-3 text-start" style={BORDER}>
                    <div className="flex items-center gap-3">
                      <div
                        className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border"
                        style={BORDER}
                      >
                        <img
                          src={it.thumb}
                          alt=""
                          className="max-h-full max-w-full object-contain"
                          style={{ transform: "rotate(" + String(it.rot * 90) + "deg)" }}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold">{T.pageTag(i + 1)}</p>
                        <p className="truncate text-sm" dir="auto">
                          {it.name}
                        </p>
                        <p className="text-xs opacity-80" dir="ltr">
                          {T.itemMeta(it.w, it.h, it.size)}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className={"btn-secondary " + BTN}
                        style={BORDER}
                        aria-label={T.aria.up(it.name)}
                        disabled={locked ? true : i === 0}
                        onClick={() => move(i, -1)}
                      >
                        {T.btn.up}
                      </button>
                      <button
                        type="button"
                        className={"btn-secondary " + BTN}
                        style={BORDER}
                        aria-label={T.aria.down(it.name)}
                        disabled={locked ? true : i === items.length - 1}
                        onClick={() => move(i, 1)}
                      >
                        {T.btn.down}
                      </button>
                      <button
                        type="button"
                        className={"btn-secondary " + BTN}
                        style={BORDER}
                        aria-label={T.aria.rotate(it.name)}
                        disabled={locked}
                        onClick={() => rotate(i)}
                      >
                        {T.btn.rotate}
                      </button>
                      <button
                        type="button"
                        className={"btn-secondary " + BTN}
                        style={BORDER}
                        aria-label={T.aria.remove(it.name)}
                        disabled={locked}
                        onClick={() => remove(i)}
                      >
                        {T.btn.remove}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="card space-y-3 p-4">
            <h2 className="text-base font-semibold">{T.outputTitle}</h2>
            {renderChips(T.outputLabel, OUTPUTS, T.outputs, s.output, (v) => patchSetting({ output: v }))}
            <p className="text-sm opacity-80">{s.output === "each" ? T.outputHint.each : T.outputHint.one}</p>
            <div className="space-y-1">
              <label htmlFor="ip-name" className="text-sm font-medium">
                {T.fileNameLabel}
              </label>
              <input
                id="ip-name"
                type="text"
                className="input min-h-11 w-full"
                dir="ltr"
                maxLength={80}
                value={s.fname}
                disabled={locked}
                onChange={(e) => patchSetting({ fname: e.target.value })}
              />
              <p className="text-xs opacity-80">{T.fileNameHint}</p>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {busy === "creating" ? (
                <button
                  type="button"
                  className={"btn-secondary " + BTN}
                  style={BORDER}
                  onClick={() => {
                    cancelRef.current = true;
                  }}
                >
                  {T.cancel}
                </button>
              ) : (
                <button
                  type="button"
                  className={"btn-primary " + BTN}
                  disabled={locked ? true : items.length === 0}
                  onClick={() => void runCreate(items, s)}
                >
                  {createLabel}
                </button>
              )}
            </div>
            {locked ? <p className="text-sm opacity-80">{progress}</p> : null}
            {err !== "" ? (
              <div className="rounded-xl border p-3 text-sm" style={RED} role="alert">
                {err}
              </div>
            ) : null}
          </div>

          <div ref={resRef}>
            {result ? (
              <div className="card space-y-3 p-4">
                <h2 className="text-base font-semibold">{T.resultTitle}</h2>
                <div className="rounded-xl border p-3 text-start" style={ACTIVE}>
                  <p className="text-sm font-semibold" dir="auto">
                    {result.name}
                  </p>
                  <p className="text-sm">{T.resultMeta(result.kind, result.pages, result.size)}</p>
                </div>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  <button type="button" className={"btn-primary " + BTN} onClick={download}>
                    {T.download}
                  </button>
                  {canShare ? (
                    <button type="button" className={"btn-secondary " + BTN} style={BORDER} onClick={() => void shareFile()}>
                      {T.shareFile}
                    </button>
                  ) : null}
                </div>
                <p className="text-sm opacity-80">{T.resultHint}</p>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {tab === "setup" ? (
        <div className="card space-y-4 p-4">
          <h2 className="text-base font-semibold">{T.setupTitle}</h2>
          {renderChips(T.sizeLabel, SIZES, T.sizes, s.size, (v) => patchSetting({ size: v }))}
          <p className="text-sm opacity-80">{T.sizeHint}</p>
          {renderChips(T.orientLabel, ORIENTS, T.orients, s.orient, (v) => patchSetting({ orient: v }))}
          <p className="text-sm opacity-80">{s.size === "fit" ? T.orientFit : T.orientHint}</p>
          {renderChips(T.marginLabel, MARGINS, T.margins, s.margin, (v) => patchSetting({ margin: v }))}
          {renderChips(
            T.sideLabel,
            MAX_SIDES.map((n) => String(n)),
            T.sides,
            String(s.maxSide),
            (v) => patchSetting({ maxSide: Number(v) }),
          )}
          <p className="text-sm opacity-80">{T.sideHint}</p>
          {renderChips(
            T.qualityLabel,
            QUALITIES.map((n) => String(n)),
            T.qualities,
            String(s.quality),
            (v) => patchSetting({ quality: Number(v) }),
          )}
          <p className="text-sm opacity-80">{T.qualityHint}</p>
        </div>
      ) : null}

      <section className="card p-4">
        <h2 className="mb-2 text-base font-semibold">{T.limitsTitle}</h2>
        <ul className="list-disc space-y-1 ps-5 text-sm">
          {T.limits.map((t, i) => (
            <li key={i} className="text-start">
              {t}
            </li>
          ))}
        </ul>
      </section>

      <div
        className="sticky bottom-0 z-10 rounded-xl border p-2"
        style={{
          background: "rgba(128,128,128,0.2)",
          backdropFilter: "blur(10px)",
          borderColor: "rgba(128,128,128,0.35)",
        }}
      >
        <div className="flex flex-col gap-1">
          <p className="truncate text-sm font-medium">{headline}</p>
          <p className="min-h-5 text-xs opacity-80" role="status" aria-live="polite">
            {notice}
          </p>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {busy === "creating" ? (
              <button
                type="button"
                className={"btn-primary " + BTN}
                onClick={() => {
                  cancelRef.current = true;
                }}
              >
                {T.cancel}
              </button>
            ) : (
              <button
                type="button"
                className={"btn-primary " + BTN}
                disabled={locked ? true : items.length === 0}
                onClick={() => void runCreate(items, s)}
              >
                {createLabel}
              </button>
            )}
            <button type="button" className={"btn-secondary " + BTN} style={BORDER} disabled={!result} onClick={download}>
              {T.download}
            </button>
            {canShare && result ? (
              <button type="button" className={"btn-secondary " + BTN} style={BORDER} onClick={() => void shareFile()}>
                {T.shareFile}
              </button>
            ) : null}
            <button
              type="button"
              className={"btn-secondary " + BTN}
              style={BORDER}
              disabled={locked}
              onClick={() => fileRef.current.click()}
            >
              {T.addImages}
            </button>
            <button
              type="button"
              className={"btn-secondary " + BTN}
              style={BORDER}
              disabled={locked}
              onClick={() => void loadExample()}
            >
              {T.loadExample}
            </button>
            <button
              type="button"
              className={"btn-secondary " + BTN}
              style={BORDER}
              disabled={locked ? true : history.length === 0}
              onClick={undo}
            >
              {T.undo}
            </button>
            <button
              type="button"
              className={"btn-secondary " + BTN}
              style={armed ? AMBER : BORDER}
              disabled={locked}
              onClick={reset}
            >
              {armed ? T.resetArmed : T.reset}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
