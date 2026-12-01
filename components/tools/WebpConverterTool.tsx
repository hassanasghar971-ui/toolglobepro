"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  DEFAULT_SETTINGS,
  DIM_PRESETS,
  SETTINGS_KEY,
  buildZip,
  clampNum,
  describeError,
  formatBytes,
  outputName,
  parseSettings,
  savedPercent,
  uniqueName,
  validateFiles,
} from "../../lib/webp-converter-engine";
import type { WebpSettings, WorkerReply, ZipEntry } from "../../lib/webp-converter-engine";

interface WebpItem {
  id: number;
  file: File;
  outName: string;
  status: string;
  outBlob?: Blob;
  outUrl?: string;
  outSize?: number;
  w?: number;
  h?: number;
  ow?: number;
  oh?: number;
  crc?: number;
  q?: number;
  missed?: boolean;
  error?: string;
}

function triggerDownload(url: string, name: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export default function WebpConverterTool() {
  const [items, setItems] = useState<WebpItem[]>([]);
  const [settings, setSettings] = useState<WebpSettings>({ ...DEFAULT_SETTINGS });
  const [support, setSupport] = useState<string>("checking");
  const [notices, setNotices] = useState<string[]>([]);
  const [running, setRunning] = useState(false);
  const [runTotal, setRunTotal] = useState(0);
  const [runDone, setRunDone] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const [fatal, setFatal] = useState("");

  const itemsRef = useRef<WebpItem[]>([]);
  const workersRef = useRef<Worker[]>([]);
  const tokenRef = useRef(0);
  const runningRef = useRef(false);
  const nextId = useRef(0);
  const loadedRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);

  itemsRef.current = items;

  useEffect(() => {
    let s = "ok";
    try {
      const c = document.createElement("canvas");
      c.width = 2;
      c.height = 2;
      const u = c.toDataURL("image/webp");
      if (!u.startsWith("data:image/webp")) s = "no-webp";
    } catch {
      s = "no-webp";
    }
    if (s === "ok" && typeof OffscreenCanvas === "undefined") s = "no-offscreen";
    if (s === "ok" && typeof Worker === "undefined") s = "no-offscreen";
    setSupport(s);
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) setSettings(parseSettings(raw));
    } catch {
      /* storage blocked */
    }
    loadedRef.current = true;
    return undefined;
  }, []);

  useEffect(() => {
    if (!loadedRef.current) return undefined;
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      /* storage blocked */
    }
    return undefined;
  }, [settings]);

  useEffect(() => {
    return () => {
      tokenRef.current += 1;
      workersRef.current.forEach((w) => w.terminate());
      itemsRef.current.forEach((i) => {
        if (i.outUrl) URL.revokeObjectURL(i.outUrl);
      });
    };
  }, []);

  const update = useCallback((id: number, patch: Partial<WebpItem>) => {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));
  }, []);

  function addFiles(list: File[]) {
    if (list.length === 0) return;
    const existing = itemsRef.current;
    const existingBytes = existing.reduce((s, i) => s + i.file.size, 0);
    const res = validateFiles(
      existingBytes,
      existing.length,
      list.map((f) => ({ name: f.name, size: f.size, type: f.type })),
    );
    const used = existing.map((i) => i.outName);
    const fresh: WebpItem[] = [];
    res.accepted.forEach((idx) => {
      const f = list[idx];
      if (!f) return;
      const nm = uniqueName(outputName(f.name), used);
      used.push(nm);
      nextId.current += 1;
      fresh.push({ id: nextId.current, file: f, outName: nm, status: "queued" });
    });
    setNotices(res.messages);
    setFatal("");
    if (fresh.length > 0) {
      itemsRef.current = existing.concat(fresh);
      setItems((prev) => prev.concat(fresh));
    }
  }

  function removeItem(id: number) {
    const it = itemsRef.current.find((x) => x.id === id);
    if (it && it.outUrl) URL.revokeObjectURL(it.outUrl);
    setItems((prev) => prev.filter((x) => x.id !== id));
  }

  function clearAll() {
    itemsRef.current.forEach((i) => {
      if (i.outUrl) URL.revokeObjectURL(i.outUrl);
    });
    itemsRef.current = [];
    setItems([]);
    setNotices([]);
    setFatal("");
    setRunDone(0);
    setRunTotal(0);
  }

  function startRun(resetAll: boolean) {
    if (runningRef.current) return;
    if (support !== "ok") return;
    const all = itemsRef.current;
    const ids: number[] = [];
    all.forEach((i) => {
      const want = resetAll ? true : ["queued", "error"].includes(i.status);
      if (want) ids.push(i.id);
    });
    if (ids.length === 0) return;

    all.forEach((i) => {
      if (ids.includes(i.id) && i.outUrl) URL.revokeObjectURL(i.outUrl);
    });
    setItems((prev) =>
      prev.map((i) =>
        ids.includes(i.id) ? { id: i.id, file: i.file, outName: i.outName, status: "queued" } : i,
      ),
    );

    const quality = clampNum(settings.quality, 1, 100, 80) / 100;
    const targetBytes =
      settings.mode === "target" ? clampNum(settings.targetKB, 10, 50000, 200) * 1024 : 0;
    const maxDim = settings.maxDim;

    const hasBig = ids.some((id) => {
      const it = all.find((x) => x.id === id);
      return it ? it.file.size > 25 * 1024 * 1024 : false;
    });
    const cores = navigator.hardwareConcurrency ?? 2;
    const conc = hasBig ? 1 : Math.max(1, Math.min(2, Math.floor(cores / 2)));
    const n = Math.min(conc, ids.length);

    const workers: Worker[] = [];
    try {
      for (let k = 0; k < n; k++) {
        workers.push(new Worker(new URL("./webp-converter.worker.ts", import.meta.url)));
      }
    } catch {
      workers.forEach((w) => w.terminate());
      setFatal("Could not start the background worker in this browser.");
      return;
    }

    tokenRef.current += 1;
    const token = tokenRef.current;
    workersRef.current = workers;
    runningRef.current = true;
    setRunning(true);
    setFatal("");
    setRunTotal(ids.length);
    setRunDone(0);

    const queue = ids.slice();
    let alive = workers.length;

    const finish = () => {
      if (tokenRef.current !== token) return;
      workers.forEach((w) => w.terminate());
      workersRef.current = [];
      queue.forEach((id) => update(id, { status: "error", error: "Not processed. Press Convert again." }));
      runningRef.current = false;
      setRunning(false);
    };

    const retire = (w: Worker) => {
      w.terminate();
      alive -= 1;
      if (alive <= 0) finish();
    };

    const pump = (w: Worker) => {
      if (tokenRef.current !== token) return;
      const id = queue.shift();
      if (id === undefined) {
        retire(w);
        return;
      }
      const it = itemsRef.current.find((x) => x.id === id);
      if (!it) {
        pump(w);
        return;
      }
      update(id, { status: "working" });

      w.onmessage = (ev: MessageEvent) => {
        if (tokenRef.current !== token) return;
        const d = ev.data as WorkerReply;
        const blob = d.blob;
        if (d.type === "done" && blob) {
          const url = URL.createObjectURL(blob);
          update(id, {
            status: "done",
            outBlob: blob,
            outUrl: url,
            outSize: blob.size,
            w: d.w,
            h: d.h,
            ow: d.ow,
            oh: d.oh,
            crc: d.crc,
            q: d.q,
            missed: d.missed,
          });
        } else {
          update(id, { status: "error", error: describeError(d.code ?? "") });
        }
        setRunDone((x) => x + 1);
        pump(w);
      };

      w.onerror = () => {
        if (tokenRef.current !== token) return;
        update(id, { status: "error", error: describeError("CRASH") });
        setRunDone((x) => x + 1);
        retire(w);
      };

      w.postMessage({
        type: "convert",
        id: id,
        file: it.file,
        quality: quality,
        maxDim: maxDim,
        targetBytes: targetBytes,
      });
    };

    workers.forEach((w) => pump(w));
  }

  function cancelRun() {
    tokenRef.current += 1;
    workersRef.current.forEach((w) => w.terminate());
    workersRef.current = [];
    runningRef.current = false;
    setRunning(false);
    setItems((prev) => prev.map((i) => (i.status === "working" ? { ...i, status: "queued" } : i)));
  }

  function downloadZip() {
    const entries: ZipEntry[] = [];
    items.forEach((i) => {
      if (i.status === "done" && i.outBlob && typeof i.crc === "number") {
        entries.push({ name: i.outName, blob: i.outBlob, crc: i.crc });
      }
    });
    if (entries.length === 0) return;
    const zip = buildZip(entries);
    const url = URL.createObjectURL(zip);
    triggerDownload(url, "toolglobe-webp-images.zip");
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  const pending = items.filter((i) => ["queued", "error"].includes(i.status)).length;
  const doneItems = items.filter((i) => i.status === "done");
  const origTotal = doneItems.reduce((s, i) => s + i.file.size, 0);
  const outTotal = doneItems.reduce((s, i) => s + (i.outSize ?? 0), 0);
  const percent = runTotal > 0 ? Math.min(100, Math.round((runDone / runTotal) * 100)) : 0;

  let startLabel = "Convert to WebP";
  if (pending > 0) {
    startLabel = "Convert " + pending + (pending === 1 ? " image" : " images") + " to WebP";
  } else if (doneItems.length > 0) {
    startLabel = "Convert again with these settings";
  }

  return (
    <div className="space-y-4">
      {support === "no-webp" ? (
        <div className="card text-sm text-amber-700" role="alert">
          This browser cannot create WebP files (older Safari versions cannot). Please open this page in a
          current Chrome, Edge or Firefox.
        </div>
      ) : null}
      {support === "no-offscreen" ? (
        <div className="card text-sm text-amber-700" role="alert">
          This browser does not support background image processing (OffscreenCanvas). Please use a current
          Chrome, Edge or Firefox.
        </div>
      ) : null}

      <div
        className={
          "card cursor-pointer border-2 border-dashed text-center transition " +
          (dragOver ? "border-blue-500 bg-blue-500/5" : "border-black/20 dark:border-white/20")
        }
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          addFiles(Array.from(e.dataTransfer.files));
        }}
      >
        <p className="text-base font-semibold">Drop images here, or tap to choose</p>
        <p className="mt-1 text-sm opacity-70">
          JPG, PNG, GIF, BMP, AVIF and WebP. Up to 100 MB per image and 600 MB per batch. Nothing is uploaded.
        </p>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          onChange={(e) => {
            const fl = e.target.files;
            if (fl) addFiles(Array.from(fl));
            e.target.value = "";
          }}
        />
      </div>

      {notices.length > 0 ? (
        <div className="card text-sm text-amber-700" role="status">
          <ul className="list-disc space-y-1 pl-5">
            {notices.map((m, idx) => (
              <li key={idx}>{m}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {fatal !== "" ? (
        <div className="card text-sm text-red-600" role="alert">
          {fatal}
        </div>
      ) : null}

      <div className="card space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold">Mode</span>
          <button
            type="button"
            className={settings.mode === "quality" ? "chip ring-2 ring-blue-500" : "chip"}
            onClick={() => setSettings((p) => ({ ...p, mode: "quality" }))}
          >
            Quality
          </button>
          <button
            type="button"
            className={settings.mode === "target" ? "chip ring-2 ring-blue-500" : "chip"}
            onClick={() => setSettings((p) => ({ ...p, mode: "target" }))}
          >
            Target file size
          </button>
        </div>

        {settings.mode === "quality" ? (
          <div>
            <label className="mb-1 flex items-center justify-between text-sm font-semibold" htmlFor="webp-q">
              <span>Quality</span>
              <span>{settings.quality}</span>
            </label>
            <input
              id="webp-q"
              type="range"
              min={1}
              max={100}
              step={1}
              value={settings.quality}
              onChange={(e) => setSettings((p) => ({ ...p, quality: Number(e.target.value) }))}
              className="w-full"
            />
            <p className="mt-1 text-xs opacity-70">
              75 to 85 is a good balance for photos. Lower values give smaller files with more visible loss.
            </p>
          </div>
        ) : (
          <div>
            <label className="mb-1 block text-sm font-semibold" htmlFor="webp-t">
              Make each image smaller than (KB)
            </label>
            <input
              id="webp-t"
              type="number"
              min={10}
              max={50000}
              step={10}
              className="input w-40"
              value={settings.targetKB === 0 ? "" : settings.targetKB}
              onChange={(e) => {
                const v = Number(e.target.value);
                setSettings((p) => ({ ...p, targetKB: Number.isFinite(v) ? v : 0 }));
              }}
            />
            <p className="mt-1 text-xs opacity-70">
              The tool tries several quality levels and keeps the best one that fits. If it cannot reach the
              target, choose a smaller max size below.
            </p>
          </div>
        )}

        <div>
          <label className="mb-1 block text-sm font-semibold" htmlFor="webp-d">
            Resize (optional)
          </label>
          <select
            id="webp-d"
            className="input"
            value={settings.maxDim}
            onChange={(e) => setSettings((p) => ({ ...p, maxDim: Number(e.target.value) }))}
          >
            {DIM_PRESETS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs opacity-70">The longest side is shrunk to this size. Aspect ratio is kept.</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn-primary"
          disabled={running || items.length === 0 || support !== "ok"}
          onClick={() => startRun(pending === 0)}
        >
          {startLabel}
        </button>
        {running ? (
          <button type="button" className="btn-secondary" onClick={cancelRun}>
            Cancel
          </button>
        ) : null}
        {doneItems.length >= 2 ? (
          <button type="button" className="btn-secondary" onClick={downloadZip}>
            Download all as ZIP ({doneItems.length})
          </button>
        ) : null}
        {items.length > 0 ? (
          <button type="button" className="btn-ghost" disabled={running} onClick={clearAll}>
            Clear all
          </button>
        ) : null}
      </div>

      {running ? (
        <div>
          <div className="mb-1 flex justify-between text-xs opacity-70">
            <span>
              Converting {runDone} of {runTotal}
            </span>
            <span>{percent}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
            <div className="h-full bg-blue-600 transition-all" style={{ width: percent + "%" }} />
          </div>
        </div>
      ) : null}

      {doneItems.length > 0 ? (
        <div className="card text-sm">
          <strong>{doneItems.length}</strong> converted: {formatBytes(origTotal)} to {formatBytes(outTotal)}
          {origTotal > 0 ? " (" + savedPercent(origTotal, outTotal) + "% saved)" : ""}
        </div>
      ) : null}

      {items.length > 0 ? (
        <ul className="space-y-2">
          {items.map((i) => {
            const bigger = i.status === "done" && (i.outSize ?? 0) >= i.file.size;
            const resized = i.status === "done" && i.ow !== i.w;
            return (
              <li
                key={i.id}
                className="flex items-center gap-3 rounded-lg border border-black/10 p-2 dark:border-white/10"
              >
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded bg-black/5 text-xs opacity-80 dark:bg-white/10">
                  {i.status === "done" && i.outUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={i.outUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span>{i.status === "working" ? "..." : "IMG"}</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{i.file.name}</p>
                  {i.status === "queued" ? (
                    <p className="text-xs opacity-70">Waiting, {formatBytes(i.file.size)}</p>
                  ) : null}
                  {i.status === "working" ? (
                    <p className="animate-pulse text-xs opacity-70">Converting, {formatBytes(i.file.size)}</p>
                  ) : null}
                  {i.status === "error" ? <p className="text-xs text-red-600">{i.error}</p> : null}
                  {i.status === "done" ? (
                    <>
                      <p className="text-xs">
                        {formatBytes(i.file.size)} to {formatBytes(i.outSize ?? 0)} (
                        {savedPercent(i.file.size, i.outSize ?? 0)}% saved)
                        {resized ? ", " + i.ow + "x" + i.oh + " to " + i.w + "x" + i.h : ""}
                      </p>
                      {bigger ? (
                        <p className="text-xs text-amber-700">
                          Larger than the original. Lower the quality or keep the original file.
                        </p>
                      ) : null}
                      {i.missed ? (
                        <p className="text-xs text-amber-700">
                          Could not reach the target size. This is the smallest result at this resolution. Try a
                          smaller max size.
                        </p>
                      ) : null}
                    </>
                  ) : null}
                </div>
                <div className="flex shrink-0 gap-1">
                  {i.status === "done" && i.outUrl ? (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => triggerDownload(i.outUrl ?? "", i.outName)}
                    >
                      Download
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="btn-ghost"
                    disabled={running}
                    aria-label={"Remove " + i.file.name}
                    onClick={() => removeItem(i.id)}
                  >
                    Remove
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}

      <p className="text-xs opacity-70">
        Your images are processed inside your browser and never leave this device.
      </p>
    </div>
  );
}
