"use client";

import { useEffect, useRef, useState } from "react";
import {
  EMPTY_MEDIA,
  MAX_BYTES,
  REF_H,
  REF_W,
  VIEWS,
  analyzeMedia,
  drawMedia,
  drawOverlay,
  formatBytes,
  formatDuration,
  getZones,
  safeRect,
  unsafeRects,
} from "@/lib/safe-zone-engine";
import type { MediaInfo } from "@/lib/safe-zone-engine";

function pct(v: number, total: number): string {
  return String((v / total) * 100) + "%";
}

function levelClass(level: string): string {
  if (level === "good") {
    return "border-emerald-500/40 bg-emerald-500/10";
  }
  if (level === "bad") {
    return "border-red-500/40 bg-red-500/10";
  }
  if (level === "warn") {
    return "border-amber-500/40 bg-amber-500/10";
  }
  return "border-black/10 dark:border-white/10";
}

function levelMark(level: string): string {
  if (level === "good") {
    return "OK";
  }
  if (level === "bad") {
    return "Fix";
  }
  if (level === "warn") {
    return "Check";
  }
  return "Tip";
}

export default function ShortsSafeZoneCheckerTool() {
  const [view, setView] = useState("all");
  const [fit, setFit] = useState("cover");
  const [showLabels, setShowLabels] = useState(true);
  const [showSafe, setShowSafe] = useState(true);
  const [media, setMedia] = useState<MediaInfo>(EMPTY_MEDIA);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);

  const urlRef = useRef("");
  const inputRef = useRef<HTMLInputElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const vidRef = useRef<HTMLVideoElement>(null);

  const zones = getZones(view);
  const rects = unsafeRects(zones);
  const safe = safeRect(zones);
  const findings = analyzeMedia(media);

  function revokeCurrent() {
    if (urlRef.current !== "") {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = "";
    }
  }

  useEffect(() => {
    return () => {
      if (urlRef.current !== "") {
        URL.revokeObjectURL(urlRef.current);
      }
    };
  }, []);

  function loadFile(file: File) {
    setError("");
    const isVideo = file.type.startsWith("video/");
    const isImage = file.type.startsWith("image/");
    if (!isVideo && !isImage) {
      setError("Please choose an image (JPG, PNG, WebP) or a video (MP4, MOV, WebM).");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("This file is larger than 600 MB. Please choose a smaller file.");
      return;
    }

    revokeCurrent();
    setMedia(EMPTY_MEDIA);
    const url = URL.createObjectURL(file);
    urlRef.current = url;

    const fail = (msg: string) => {
      if (urlRef.current === url) {
        revokeCurrent();
        setError(msg);
      }
    };

    if (isImage) {
      const img = new Image();
      img.onload = () => {
        if (urlRef.current !== url) {
          return;
        }
        setMedia({
          url,
          kind: "image",
          name: file.name,
          width: img.naturalWidth,
          height: img.naturalHeight,
          duration: 0,
          size: file.size,
        });
      };
      img.onerror = () => {
        fail("Your browser could not read this image. Try a JPG or PNG screenshot.");
      };
      img.src = url;
      return;
    }

    const probe = document.createElement("video");
    probe.preload = "metadata";
    probe.muted = true;
    probe.onloadedmetadata = () => {
      if (urlRef.current !== url) {
        return;
      }
      setMedia({
        url,
        kind: "video",
        name: file.name,
        width: probe.videoWidth,
        height: probe.videoHeight,
        duration: probe.duration,
        size: file.size,
      });
      probe.onerror = null;
      probe.removeAttribute("src");
      probe.load();
    };
    probe.onerror = () => {
      fail("Your browser could not read this video. Try an MP4 (H.264) file.");
    };
    probe.src = url;
  }

  function clearAll() {
    revokeCurrent();
    setMedia(EMPTY_MEDIA);
    setError("");
    if (inputRef.current !== null) {
      inputRef.current.value = "";
    }
  }

  function saveCanvas(canvas: HTMLCanvasElement, filename: string) {
    canvas.toBlob((blob) => {
      if (blob === null) {
        setError("The image could not be created. Try again.");
        return;
      }
      const href = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = href;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(href), 2000);
    }, "image/png");
  }

  function exportPng(withMedia: boolean) {
    setError("");
    const canvas = document.createElement("canvas");
    canvas.width = REF_W;
    canvas.height = REF_H;
    const ctx = canvas.getContext("2d");
    if (ctx === null) {
      setError("Your browser does not support canvas drawing.");
      return;
    }
    if (withMedia) {
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, REF_W, REF_H);
      const el = media.kind === "video" ? vidRef.current : imgRef.current;
      if (el !== null) {
        drawMedia(ctx, el, media.width, media.height, fit);
      }
    }
    drawOverlay(ctx, zones, showLabels, showSafe);
    saveCanvas(canvas, "safe-zone-" + view + (withMedia ? "-preview" : "-guide") + ".png");
  }

  function onDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files.item(0);
    if (f !== null) {
      loadFile(f);
    }
  }

  function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const list = e.target.files;
    if (list !== null) {
      if (list.length > 0) {
        const f = list.item(0);
        if (f !== null) {
          loadFile(f);
        }
      }
    }
  }

  const fitStyle = fit === "contain" ? "contain" : "cover";

  return (
    <div
      className="space-y-6"
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
    >
      <div className="card p-5">
        <div className="grid gap-6 lg:grid-cols-2">
          <div>
            <div className="relative mx-auto aspect-[9/16] w-full max-w-[320px] overflow-hidden rounded-2xl bg-black">
              {media.kind === "none" && (
                <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-b from-slate-700 to-slate-900 p-6 text-center text-sm text-white/80">
                  Drop an image or video here to see it under the guides
                </div>
              )}
              {media.kind === "image" && (
                <img
                  ref={imgRef}
                  src={media.url}
                  alt="Preview of your uploaded image"
                  className="absolute inset-0 h-full w-full"
                  style={{ objectFit: fitStyle }}
                />
              )}
              {media.kind === "video" && (
                <video
                  ref={vidRef}
                  src={media.url}
                  controls
                  playsInline
                  className="absolute inset-0 h-full w-full"
                  style={{ objectFit: fitStyle }}
                />
              )}
              <div className="pointer-events-none absolute inset-0">
                {rects.map((r) => (
                  <div
                    key={r.label}
                    className="absolute flex items-center justify-center bg-red-500/40 p-1"
                    style={{
                      left: pct(r.x, REF_W),
                      top: pct(r.y, REF_H),
                      width: pct(r.w, REF_W),
                      height: pct(r.h, REF_H),
                    }}
                  >
                    {showLabels && (
                      <span
                        className="text-center text-[9px] font-bold uppercase leading-tight text-white"
                        style={r.vertical ? { writingMode: "vertical-rl" } : undefined}
                      >
                        {r.label}
                      </span>
                    )}
                  </div>
                ))}
                {showSafe && (
                  <div
                    className="absolute border-2 border-dashed border-emerald-400"
                    style={{
                      left: pct(safe.x, REF_W),
                      top: pct(safe.y, REF_H),
                      width: pct(safe.w, REF_W),
                      height: pct(safe.h, REF_H),
                    }}
                  />
                )}
              </div>
            </div>
            <p className="mt-2 text-center text-xs opacity-70">
              Preview of a 1080 x 1920 screen. Zone sizes are approximate.
            </p>
          </div>

          <div className="space-y-5">
            <div
              className={
                "rounded-xl border-2 border-dashed p-4 text-center " +
                (dragging ? "border-indigo-500 bg-indigo-500/10" : "border-black/15 dark:border-white/15")
              }
            >
              <input
                ref={inputRef}
                type="file"
                accept="image/*,video/*"
                className="hidden"
                onChange={onPick}
              />
              <p className="text-sm">Drop a screenshot or video, or</p>
              <div className="mt-2 flex flex-wrap justify-center gap-2">
                <button type="button" className="btn-primary" onClick={() => inputRef.current?.click()}>
                  Choose file
                </button>
                {media.kind !== "none" && (
                  <button type="button" className="btn-ghost" onClick={clearAll}>
                    Clear
                  </button>
                )}
              </div>
              <p className="mt-2 text-xs opacity-70">
                Stays on your device. Nothing is uploaded. Up to 600 MB.
              </p>
            </div>

            {error !== "" && (
              <p role="alert" className="text-sm text-red-600 dark:text-red-400">
                {error}
              </p>
            )}

            <div>
              <p className="mb-2 text-sm font-medium">Guide for</p>
              <div className="flex flex-wrap gap-2">
                {VIEWS.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    aria-pressed={view === v.id}
                    className={"chip" + (view === v.id ? " ring-2 ring-indigo-500" : "")}
                    onClick={() => setView(v.id)}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-sm font-medium">How your file fits the frame</p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  aria-pressed={fit === "cover"}
                  className={"chip" + (fit === "cover" ? " ring-2 ring-indigo-500" : "")}
                  onClick={() => setFit("cover")}
                >
                  Fill (crop edges)
                </button>
                <button
                  type="button"
                  aria-pressed={fit === "contain"}
                  className={"chip" + (fit === "contain" ? " ring-2 ring-indigo-500" : "")}
                  onClick={() => setFit("contain")}
                >
                  Fit inside (bars)
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 text-sm">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={showLabels}
                  onChange={(e) => setShowLabels(e.target.checked)}
                />
                Zone labels
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={showSafe}
                  onChange={(e) => setShowSafe(e.target.checked)}
                />
                Green safe box
              </label>
            </div>

            <div className="rounded-xl border border-black/10 p-3 text-sm dark:border-white/10">
              <p className="font-semibold">Margins on a 1080 x 1920 canvas</p>
              <ul className="mt-1 grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                <li>Top: {zones.topH} px</li>
                <li>Bottom: {zones.bottomH} px</li>
                <li>Right buttons: {zones.rightW} px</li>
                <li>Left and right edge: {zones.side} px</li>
              </ul>
            </div>

            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn-secondary" onClick={() => exportPng(false)}>
                Download blank guide (PNG)
              </button>
              <button
                type="button"
                className="btn-secondary"
                disabled={media.kind === "none"}
                onClick={() => exportPng(true)}
              >
                Download preview with my file
              </button>
            </div>
            <p className="text-xs opacity-70">
              The blank guide is a transparent 1080 x 1920 PNG. Place it as the top layer in your video
              editor, then hide it before exporting. For a video, pause on the frame you want before
              downloading the preview.
            </p>
          </div>
        </div>
      </div>

      {media.kind !== "none" && (
        <div className="card space-y-3 p-5">
          <h2 className="text-lg font-semibold">Check results</h2>
          <p className="text-sm opacity-80">
            {media.name} - {media.width} x {media.height} px - {formatBytes(media.size)}
            {media.kind === "video" && Number.isFinite(media.duration)
              ? " - " + formatDuration(media.duration)
              : ""}
          </p>
          <ul className="space-y-2">
            {findings.map((f) => (
              <li
                key={f.text}
                className={"rounded-xl border p-3 text-sm " + levelClass(f.level)}
              >
                <strong className="mr-2">{levelMark(f.level)}</strong>
                {f.text}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
