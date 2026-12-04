"use client";
import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, DragEvent, ReactNode } from "react";
import {
  CAPTION_COLORS,
  CAPTION_POSITIONS,
  CAPTION_SIZES,
  COLOR_OPTIONS,
  CROP_OPTIONS,
  DEFAULT_SETTINGS,
  DITHER_OPTIONS,
  END_PAUSE_OPTIONS,
  FPS_OPTIONS,
  LOOP_OPTIONS,
  MAX_CAPTION_CHARS,
  MAX_PENDING_FRAMES,
  MAX_VIDEO_BYTES,
  MIN_CLIP_SECONDS,
  PRESETS,
  SPEED_OPTIONS,
  WIDTH_OPTIONS,
  buildFrameTimes,
  captionColor,
  checkLimits,
  countFrames,
  cropGeometry,
  cropRatio,
  ditherStrength,
  estimateBytes,
  formatBytes,
  formatClock,
  frameDelays,
  parseSettings,
} from "../../lib/video-gif-engine";
import type { GifSettings, WorkerOut } from "../../lib/video-gif-engine";
const SETTINGS_KEY = "tgp-video-gif-settings";
const DEFAULT_CLIP_SECONDS = 5;
const VIDEO_EXTENSIONS = [".mp4", ".webm", ".mov", ".m4v", ".mkv", ".ogv", ".3gp", ".avi"];
const ACCEPT_TYPES = "video/*," + VIDEO_EXTENSIONS.join(",");
const MAX_RETRIES = 3;
const MEMORY_COPY_MAX = 125829120;
const DECODER_RELEASE_FIRST_MS = 250;
const DECODER_RELEASE_AGAIN_MS = 700;
const LOAD_WATCHDOG_MS = 20000;
const URL_RELEASE_MS = 5000;
const PREVIEW_FPS = 8;
const PREVIEW_MAX_STEPS = 600;
const SEEK_GUARD_MS = 1200;
const btn = "btn-secondary inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
const primary = "btn-primary inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = {
  borderColor: "rgba(34,197,94,0.8)",
  background: "rgba(34,197,94,0.15)",
};
const infoBoxStyle = {
  border: "1px solid rgba(128,128,128,0.35)",
  borderRadius: 8,
  padding: 12,
};
const ICON_UPLOAD = "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12";
const ICON_DOWNLOAD = "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3";
const ICON_COPY = "M9 9h11v11H9zM5 15H4V4h11v1";
const ICON_PLAY = "M5 3l14 9-14 9z";
const ICON_STOP = "M6 6h12v12H6z";
const ICON_RESET = "M3 12a9 9 0 1 0 3-6.7M3 4v5h5";
const ICON_TRASH = "M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6";
const ICON_SHARE = "M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13";
const ICON_IMAGE = "M3 3h18v18H3zM21 15l-5-5L5 21";
const ICON_FLAG = "M4 22V4M4 4h13l-2 4 2 4H4";
const ICON_SPARK = "M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z";
const ICON_LIST = "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01";
const ICON_START = "M19 20L9 12l10-8zM5 19V5";
const ICON_END = "M5 4l10 8-10 8zM19 5v14";
const ICON_CLIP = "M4 12h16M4 6h16M4 18h16";
interface ReadResult {
  ok: boolean;
  buf?: ArrayBuffer;
  reason: string;
}
function Svg(props: { d: string }) {
  return (
    <svg
      width="16"
      height="16"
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
function Chip(props: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      className="chip"
      aria-pressed={props.active}
      style={props.active ? activeStyle : borderStyle}
      onClick={props.onClick}
    >
      {props.children}
    </button>
  );
}
function Stat(props: { label: string; value: string }) {
  return (
    <div className="card" style={{ padding: 12 }}>
      <div className="text-xs opacity-70">{props.label}</div>
      <div className="text-lg font-semibold">{props.value}</div>
    </div>
  );
}
async function copyText(text: string) {
  let ok = false;
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      ok = true;
    }
  } catch {
    ok = false;
  }
  if (ok) return true;
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const done = document.execCommand("copy");
    document.body.removeChild(ta);
    return done;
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
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 20000);
}
function wait(ms: number) {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
}
function guessType(f: File) {
  if (f.type.startsWith("video/")) return f.type;
  const lower = f.name.toLowerCase();
  if (lower.endsWith(".webm")) return "video/webm";
  if (lower.endsWith(".mov")) return "video/quicktime";
  if (lower.endsWith(".ogv")) return "video/ogg";
  if (lower.endsWith(".3gp")) return "video/3gpp";
  if (lower.endsWith(".mkv")) return "video/x-matroska";
  return "video/mp4";
}
function brandFromBytes(a: Uint8Array) {
  const tag = String.fromCharCode(a[4] ?? 0, a[5] ?? 0, a[6] ?? 0, a[7] ?? 0);
  const brand = String.fromCharCode(a[8] ?? 0, a[9] ?? 0, a[10] ?? 0, a[11] ?? 0);
  if (tag === "ftyp") return "MP4 or MOV family, brand " + brand;
  if ((a[0] ?? 0) === 0x1a && (a[1] ?? 0) === 0x45 && (a[2] ?? 0) === 0xdf && (a[3] ?? 0) === 0xa3) {
    return "WebM or MKV";
  }
  return "unknown header";
}
async function sniffBrand(f: File) {
  try {
    const buf = await f.slice(0, 16).arrayBuffer();
    return brandFromBytes(new Uint8Array(buf));
  } catch {
    return "the file header could not be read";
  }
}
async function readBytes(f: File): Promise<ReadResult> {
  let reason = "";
  try {
    const buf = await f.arrayBuffer();
    return { ok: true, buf, reason: "" };
  } catch (err) {
    reason = err instanceof Error ? err.name + ": " + err.message : "unknown reason";
  }
  try {
    const buf2 = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error ?? new Error("FileReader failed"));
      reader.readAsArrayBuffer(f);
    });
    return { ok: true, buf: buf2, reason: "" };
  } catch {
    return { ok: false, reason };
  }
}
function support(type: string) {
  try {
    const r = document.createElement("video").canPlayType(type);
    return r === "" ? "no" : r;
  } catch {
    return "unknown";
  }
}
function errorCodeText(code: number) {
  if (code === 1) return "loading was stopped (code 1)";
  if (code === 2) return "a read error happened (code 2)";
  if (code === 3) return "the video could not be decoded (code 3)";
  if (code === 4) return "the format or codec is not supported (code 4)";
  return "no error code was given";
}
function fileLine(f: File) {
  return (
    "File: " +
    f.name +
    " (" +
    (f.type === "" ? "no type" : f.type) +
    ", " +
    formatBytes(f.size) +
    ")"
  );
}
function describeReadBlock(f: File, probe: { read: string; brand: string }) {
  const lines: string[] = [];
  lines.push(
    "Your phone stopped this page from reading the video file. The video itself is probably fine."
  );
  lines.push(fileLine(f));
  lines.push("File check: " + probe.read);
  lines.push("Header: " + probe.brand);
  lines.push(
    "Why this can happen: some Android phones give a web page only a short permission to read a picked file. This is phone and browser behaviour, not a video format problem."
  );
  lines.push("What to try:");
  lines.push("1. Tap Choose file again and pick the video once more.");
  lines.push(
    "2. If it fails again, tap Refresh page, then choose the video. That gives the page a clean start."
  );
  lines.push(
    "3. Pick the file from a different place, for example Files or Downloads instead of Recent or Photos."
  );
  lines.push("4. If it still fails, tap Copy details and send them to the site owner.");
  return lines.join("\n");
}
function describeFailure(
  f: File,
  noPicture: boolean,
  attempts: number,
  probe: { read: string; brand: string },
  v?: HTMLVideoElement
) {
  const h264 = support('video/mp4; codecs="avc1.42E01E"');
  const hevc = support('video/mp4; codecs="hvc1.1.6.L93.B0"');
  const vp9 = support('video/webm; codecs="vp9"');
  const err = v ? v.error : undefined;
  const detail = err && err.message ? ", " + err.message : "";
  const lines: string[] = [];
  lines.push(
    noPicture
      ? "This file has sound, but this browser could not show its picture."
      : "This browser could not play that video."
  );
  lines.push(fileLine(f));
  lines.push("File check: " + (probe.read === "" ? "not done (large file, loaded directly)" : probe.read));
  lines.push("Header: " + (probe.brand === "" ? "not read" : probe.brand));
  lines.push("Browser report: " + errorCodeText(err ? err.code : 0) + detail);
  lines.push("The tool tried to load it " + attempts + " time(s).");
  lines.push(
    "Codec support reported by this browser: H.264 " +
      h264 +
      ", HEVC (H.265) " +
      hevc +
      ", VP9 " +
      vp9 +
      ". The word maybe or probably means the browser is not sure."
  );
  lines.push(
    "If another video worked earlier, or this same file worked before, the file is probably fine. Phones can fail to start a new video while the previous one still holds the video decoder."
  );
  lines.push("What to try:");
  lines.push("1. Tap Try again.");
  lines.push("2. Tap Clear, then Open video and choose the file again.");
  lines.push(
    "3. Send the video to yourself on WhatsApp as a video (not as a document), download that copy and open it here."
  );
  lines.push("4. Or try the same file in Chrome on a computer, or in Safari on an iPhone or Mac.");
  lines.push("5. If it still fails, tap Copy details and send them to the site owner.");
  return lines.join("\n");
}
function seekVideo(video: HTMLVideoElement, time: number) {
  return new Promise<boolean>((resolve) => {
    let settled = false;
    let timer = 0;
    const onSeeked = () => {
      done(true);
    };
    const done = (ok: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      video.removeEventListener("seeked", onSeeked);
      resolve(ok);
    };
    timer = window.setTimeout(() => done(false), 8000);
    video.addEventListener("seeked", onSeeked);
    video.currentTime = time;
  });
}
function drawCaption(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  text: string,
  pos: string,
  sizePct: number,
  colorKey: string
) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean === "") return;
  const fontPx = Math.max(10, Math.round((h * sizePct) / 100));
  ctx.font = "bold " + fontPx + "px Impact, 'Arial Black', Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  const maxW = w * 0.92;
  const words = clean.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const test = line === "" ? word : line + " " + word;
    if (line !== "" && ctx.measureText(test).width > maxW) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line !== "") lines.push(line);
  const lh = Math.round(fontPx * 1.15);
  const blockH = lines.length * lh;
  let y = Math.round(h - blockH - h * 0.03);
  if (pos === "top") y = Math.round(h * 0.03);
  if (pos === "center") y = Math.round((h - blockH) / 2);
  const colors = captionColor(colorKey);
  ctx.lineJoin = "round";
  ctx.lineWidth = Math.max(2, Math.round(fontPx / 7));
  ctx.strokeStyle = colors.stroke;
  ctx.fillStyle = colors.fill;
  for (const l of lines) {
    ctx.strokeText(l, w / 2, y);
    ctx.fillText(l, w / 2, y);
    y += lh;
  }
}
export default function VideoGifTool() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const workers = useRef<Worker[]>([]);
  const wakeHolder = useRef<(() => void)[]>([]);
  const blobRef = useRef<Blob[]>([]);
  const fileRef = useRef<File[]>([]);
  const copyRef = useRef<Blob[]>([]);
  const probeRef = useRef({ read: "", brand: "" });
  const tokenRef = useRef(0);
  const cancelRef = useRef(false);
  const noticeTimer = useRef(0);
  const retryRef = useRef(0);
  const attemptRef = useRef(0);
  const startedAtRef = useRef(0);
  const failRef = useRef<() => void>(() => undefined);
  const urlsRef = useRef({ video: "", result: "" });
  const rangeRef = useRef({ start: 0, end: 0 });
  const seekBusyRef = useRef(false);
  const seekWantRef = useRef(-1);
  const seekTimerRef = useRef(0);
  const [file, setFile] = useState<File>();
  const [videoUrl, setVideoUrl] = useState("");
  const [videoGen, setVideoGen] = useState(0);
  const [inputGen, setInputGen] = useState(0);
  const [opening, setOpening] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [readBlocked, setReadBlocked] = useState(false);
  const [duration, setDuration] = useState(0);
  const [srcW, setSrcW] = useState(0);
  const [srcH, setSrcH] = useState(0);
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(0);
  const [opts, setOpts] = useState<GifSettings>(DEFAULT_SETTINGS);
  const [caption, setCaption] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState({ text: "", bad: false });
  const [previewing, setPreviewing] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [resultUrl, setResultUrl] = useState("");
  const [resultInfo, setResultInfo] = useState({
    frames: 0,
    width: 0,
    height: 0,
    bytes: 0,
    seconds: 0,
    took: 0,
  });
  const [canShare, setCanShare] = useState(false);
  const [canCopyGif, setCanCopyGif] = useState(false);
  const hasVideo = videoUrl !== "" && duration > 0 && srcW > 0;
  const showVideoCard = (videoUrl !== "" || opening) && !loadFailed;
  const steppedPreview = opts.reverse ? true : opts.boomerang;
  const geo = cropGeometry(
    hasVideo ? srcW : 16,
    hasVideo ? srcH : 9,
    cropRatio(opts.crop),
    opts.width
  );
  const frameCount = hasVideo
    ? countFrames(start, end, opts.fps, opts.speed, opts.boomerang)
    : 0;
  const limitProblem = hasVideo ? checkLimits(frameCount, geo.ow, geo.oh) : "";
  const strength = ditherStrength(opts.dither);
  const est = estimateBytes(
    geo.ow,
    geo.oh,
    frameCount,
    opts.colors,
    opts.optimize,
    strength
  );
  const clipSeconds = Math.max(0, end - start);
  const outSeconds = frameCount / opts.fps + opts.endPause;
  const pct = progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0;
  function flash(message: string, bad?: boolean) {
    setNotice({ text: message, bad: bad === true });
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice({ text: "", bad: false }), 3500);
  }
  function freshInput() {
    setInputGen((g) => g + 1);
  }
  function setOpt<K extends keyof GifSettings>(key: K, value: GifSettings[K]) {
    setOpts((o) => {
      const next = { ...o };
      next[key] = value;
      return next;
    });
  }
  useEffect(() => {
    let raw = "";
    try {
      raw = window.localStorage.getItem(SETTINGS_KEY) ?? "";
    } catch {
      raw = "";
    }
    if (raw !== "") setOpts(parseSettings(raw));
    setLoaded(true);
    return undefined;
  }, []);
  useEffect(() => {
    if (!loaded) return undefined;
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(opts));
    } catch {
      return undefined;
    }
    return undefined;
  }, [loaded, opts]);
  useEffect(() => {
    try {
      if (typeof navigator.share === "function" && typeof navigator.canShare === "function") {
        const probe = new File(["x"], "a.gif", { type: "image/gif" });
        setCanShare(navigator.canShare({ files: [probe] }));
      }
      if (typeof ClipboardItem !== "undefined") {
        const holder = ClipboardItem as unknown as { supports?: (t: string) => boolean };
        if (typeof holder.supports === "function" && holder.supports("image/gif")) {
          setCanCopyGif(true);
        }
      }
    } catch {
      return undefined;
    }
    return undefined;
  }, []);
  useEffect(() => {
    failRef.current = onVideoError;
    return undefined;
  });
  useEffect(() => {
    rangeRef.current = { start, end };
    return undefined;
  });
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return undefined;
    v.setAttribute("disablepictureinpicture", "");
    v.setAttribute("disableremoteplayback", "");
    return undefined;
  }, [videoGen]);
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return undefined;
    if (videoUrl === "") return undefined;
    v.src = videoUrl;
    return undefined;
  }, [videoUrl, videoGen]);
  useEffect(() => {
    if (videoUrl === "") return undefined;
    const id = window.setTimeout(() => {
      const v = videoRef.current;
      if (v && v.readyState < 1) failRef.current();
    }, LOAD_WATCHDOG_MS);
    return () => window.clearTimeout(id);
  }, [videoUrl]);
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return undefined;
    if (!previewing) return undefined;
    let alive = true;
    let raf = 0;
    const r0 = rangeRef.current;
    if (opts.reverse ? true : opts.boomerang) {
      v.pause();
      const all = buildFrameTimes(
        r0.start,
        r0.end,
        PREVIEW_FPS,
        opts.speed,
        opts.reverse,
        opts.boomerang
      );
      if (all.length === 0) {
        setPreviewing(false);
        return undefined;
      }
      const stride = Math.max(1, Math.ceil(all.length / PREVIEW_MAX_STEPS));
      const gap = (1000 / PREVIEW_FPS) * stride;
      const run = async () => {
        while (alive) {
          for (let i = 0; i < all.length; i += stride) {
            if (!alive) return;
            const t0 = Date.now();
            const ok = await seekVideo(v, all[i] ?? r0.start);
            if (!alive) return;
            if (!ok) {
              setPreviewing(false);
              return;
            }
            const spent = Date.now() - t0;
            await wait(Math.max(0, gap - spent));
          }
        }
      };
      run();
    } else {
      v.playbackRate = Math.min(4, Math.max(0.25, opts.speed));
      if (v.currentTime < r0.start - 0.05) v.currentTime = r0.start;
      if (v.currentTime >= r0.end - 0.05) v.currentTime = r0.start;
      const first = v.play();
      if (first && typeof first.catch === "function") {
        first.catch(() => setPreviewing(false));
      }
      const tick = () => {
        if (!alive) return;
        const r = rangeRef.current;
        if (!v.seeking) {
          const atEnd = v.ended ? true : v.currentTime >= r.end - 0.03;
          if (atEnd) {
            v.currentTime = r.start;
            if (v.paused) {
              const again = v.play();
              if (again && typeof again.catch === "function") {
                again.catch(() => undefined);
              }
            }
          }
        }
        raf = window.requestAnimationFrame(tick);
      };
      raf = window.requestAnimationFrame(tick);
    }
    return () => {
      alive = false;
      window.cancelAnimationFrame(raf);
      v.pause();
      v.playbackRate = 1;
    };
  }, [previewing, opts.speed, opts.reverse, opts.boomerang]);
  useEffect(() => {
    return () => {
      cancelRef.current = true;
      tokenRef.current += 1;
      for (const w of workers.current) w.terminate();
      workers.current = [];
      if (urlsRef.current.video !== "") URL.revokeObjectURL(urlsRef.current.video);
      if (urlsRef.current.result !== "") URL.revokeObjectURL(urlsRef.current.result);
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(retryRef.current);
      window.clearTimeout(seekTimerRef.current);
    };
  }, []);
  function clearResult() {
    if (urlsRef.current.result !== "") URL.revokeObjectURL(urlsRef.current.result);
    urlsRef.current.result = "";
    blobRef.current = [];
    setResultUrl("");
  }
  function releaseVideo() {
    const v = videoRef.current;
    if (!v) return;
    try {
      v.pause();
      v.removeAttribute("src");
      v.load();
    } catch {
      return;
    }
  }
  function failLoad(text: string) {
    setPreviewing(false);
    setOpening(false);
    setLoadFailed(true);
    setError(text);
    releaseVideo();
  }
  function pickSource(f: File, attempt: number): Blob {
    const typedDirect: Blob = f.type.startsWith("video/")
      ? f
      : new Blob([f], { type: guessType(f) });
    const cached = copyRef.current[0];
    if (attempt === 0) return cached ?? typedDirect;
    if (attempt === 1) return cached ?? typedDirect;
    if (attempt === 2) return new Blob([cached ?? f], { type: "" });
    return cached ?? new Blob([f], { type: "" });
  }
  function loadSource(f: File, attempt: number, token: number) {
    if (token !== tokenRef.current) return;
    const src = pickSource(f, attempt);
    const url = URL.createObjectURL(src);
    const old = urlsRef.current.video;
    urlsRef.current.video = url;
    if (old !== "") {
      window.setTimeout(() => URL.revokeObjectURL(old), URL_RELEASE_MS);
    }
    setOpening(false);
    setVideoUrl(url);
  }
  function scheduleRetry(delay: number, token: number) {
    window.clearTimeout(retryRef.current);
    retryRef.current = window.setTimeout(() => {
      retryRef.current = 0;
      if (token !== tokenRef.current) return;
      const f = fileRef.current[0];
      if (!f) return;
      if (attemptRef.current >= MAX_RETRIES) setVideoGen((g) => g + 1);
      loadSource(f, attemptRef.current, token);
    }, delay);
  }
  async function openFile(f: File, reuse?: boolean) {
    if (busy) return;
    if (f.type.startsWith("image/")) {
      setError("That is an image, not a video. Use one of the image tools for pictures.");
      freshInput();
      return;
    }
    if (f.size === 0) {
      setError("That file is empty (0 bytes). Please choose another video.");
      freshInput();
      return;
    }
    if (f.size > MAX_VIDEO_BYTES) {
      setError("That file is " + formatBytes(f.size) + ". The limit is 600 MB.");
      freshInput();
      return;
    }
    const small = f.size <= MEMORY_COPY_MAX;
    const keep = reuse === true ? copyRef.current[0] : undefined;
    const readPromise = small && !keep ? readBytes(f) : undefined;
    const hadVideo = urlsRef.current.video !== "";
    const token = tokenRef.current + 1;
    tokenRef.current = token;
    window.clearTimeout(retryRef.current);
    retryRef.current = 0;
    attemptRef.current = 0;
    copyRef.current = keep ? [keep] : [];
    if (!keep) probeRef.current = { read: "", brand: "" };
    seekWantRef.current = -1;
    seekBusyRef.current = false;
    setPreviewing(false);
    releaseVideo();
    const oldUrl = urlsRef.current.video;
    urlsRef.current.video = "";
    if (oldUrl !== "") {
      window.setTimeout(() => URL.revokeObjectURL(oldUrl), URL_RELEASE_MS);
    }
    clearResult();
    setError("");
    setLoadFailed(false);
    setReadBlocked(false);
    setFile(f);
    fileRef.current = [f];
    setDuration(0);
    setSrcW(0);
    setSrcH(0);
    setStart(0);
    setEnd(0);
    setVideoUrl("");
    setOpening(true);
    if (readPromise) {
      const res = await readPromise;
      if (token !== tokenRef.current) return;
      freshInput();
      if (res.ok && res.buf) {
        const copy = new Blob([res.buf], { type: guessType(f) });
        copyRef.current = [copy];
        probeRef.current.read =
          "read OK (" + formatBytes(res.buf.byteLength) + " copied into memory)";
        probeRef.current.brand = brandFromBytes(
          new Uint8Array(res.buf, 0, Math.min(16, res.buf.byteLength))
        );
      } else {
        probeRef.current.read =
          "the phone did not let the tool read this file (" + res.reason + ")";
        probeRef.current.brand = "not read (same reason)";
        setReadBlocked(true);
        failLoad(describeReadBlock(f, probeRef.current));
        return;
      }
    } else if (!keep) {
      const brand = await sniffBrand(f);
      if (token !== tokenRef.current) return;
      probeRef.current.brand = brand;
      freshInput();
    }
    await wait(hadVideo ? DECODER_RELEASE_AGAIN_MS : DECODER_RELEASE_FIRST_MS);
    if (token !== tokenRef.current) return;
    loadSource(f, 0, token);
  }
  function onPick(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) openFile(f);
  }
  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) openFile(f);
  }
  function applyMeta(v: HTMLVideoElement) {
    const d = v.duration;
    if (!(Number.isFinite(d) && d > 0)) {
      failLoad("This video has no readable length, so it cannot be trimmed. Try another file.");
      return;
    }
    if (v.videoWidth === 0) {
      const f = fileRef.current[0];
      failLoad(
        f
          ? describeFailure(f, true, attemptRef.current + 1, probeRef.current, v)
          : "No picture was found in this file. It may be audio only."
      );
      return;
    }
    setDuration(d);
    setSrcW(v.videoWidth);
    setSrcH(v.videoHeight);
    setStart(0);
    setEnd(Math.min(d, DEFAULT_CLIP_SECONDS));
  }
  function fixInfiniteDuration(v: HTMLVideoElement) {
    let done = false;
    let timer = 0;
    const onFix = () => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      v.removeEventListener("timeupdate", onFix);
      v.currentTime = 0;
      applyMeta(v);
    };
    v.addEventListener("timeupdate", onFix);
    timer = window.setTimeout(() => {
      if (done) return;
      done = true;
      v.removeEventListener("timeupdate", onFix);
      if (urlsRef.current.video === "") return;
      failLoad("This video does not say how long it is, so it cannot be trimmed. Try another file.");
    }, 6000);
    v.currentTime = 1e101;
  }
  function isCurrentSource(v: HTMLVideoElement) {
    const cur = v.getAttribute("src") ?? "";
    if (cur === "") return false;
    return cur === urlsRef.current.video;
  }
  function onMeta() {
    const v = videoRef.current;
    if (!v) return;
    if (!isCurrentSource(v)) return;
    if (v.duration === Infinity) {
      fixInfiniteDuration(v);
      return;
    }
    applyMeta(v);
  }
  function onVideoError() {
    const v = videoRef.current;
    const f = fileRef.current[0];
    if (!v) return;
    if (!f) return;
    if (!isCurrentSource(v)) return;
    if (retryRef.current !== 0) return;
    if (busy) return;
    if (duration === 0 && attemptRef.current < MAX_RETRIES) {
      attemptRef.current += 1;
      releaseVideo();
      scheduleRetry(attemptRef.current === 1 ? 500 : 900, tokenRef.current);
      return;
    }
    setPreviewing(false);
    const text = describeFailure(f, false, attemptRef.current + 1, probeRef.current, v);
    if (duration > 0) {
      setError(text);
      return;
    }
    failLoad(text);
  }
  function runSeek(t: number) {
    const v = videoRef.current;
    if (!v) return;
    seekBusyRef.current = true;
    window.clearTimeout(seekTimerRef.current);
    seekTimerRef.current = window.setTimeout(() => {
      seekBusyRef.current = false;
      flushSeek();
    }, SEEK_GUARD_MS);
    v.currentTime = t;
  }
  function flushSeek() {
    const want = seekWantRef.current;
    if (want < 0) return;
    seekWantRef.current = -1;
    runSeek(want);
  }
  function onSeeked() {
    window.clearTimeout(seekTimerRef.current);
    seekBusyRef.current = false;
    flushSeek();
  }
  function seekQuick(t: number) {
    const v = videoRef.current;
    if (!v) return;
    if (!v.paused) v.pause();
    const top = duration > 0 ? Math.max(0, duration - 0.04) : t;
    seekWantRef.current = Math.max(0, Math.min(t, top));
    if (!seekBusyRef.current) flushSeek();
  }
  function changeStart(value: number) {
    const s = Math.max(0, Math.min(value, end - MIN_CLIP_SECONDS));
    setPreviewing(false);
    setStart(s);
    seekQuick(s);
  }
  function changeEnd(value: number) {
    const e = Math.min(duration, Math.max(value, start + MIN_CLIP_SECONDS));
    setPreviewing(false);
    setEnd(e);
    seekQuick(e);
  }
  function setStartHere() {
    const v = videoRef.current;
    if (!v) return;
    setPreviewing(false);
    const t = v.currentTime;
    if (t >= end - MIN_CLIP_SECONDS) {
      setEnd(Math.min(duration, t + 1));
      setStart(Math.max(0, Math.min(t, duration - MIN_CLIP_SECONDS)));
    } else {
      setStart(t);
    }
  }
  function setEndHere() {
    const v = videoRef.current;
    if (!v) return;
    setPreviewing(false);
    const t = v.currentTime;
    if (t <= start + MIN_CLIP_SECONDS) {
      setStart(Math.max(0, t - 1));
      setEnd(Math.min(duration, Math.max(t, MIN_CLIP_SECONDS)));
    } else {
      setEnd(Math.min(duration, t));
    }
  }
  function wholeClip() {
    setPreviewing(false);
    setStart(0);
    setEnd(duration);
    seekQuick(0);
  }
  function applyPreset(key: string) {
    for (const p of PRESETS) {
      if (p.key === key) {
        setOpts((o) => ({
          ...o,
          width: p.width,
          fps: p.fps,
          colors: p.colors,
          dither: p.dither,
          optimize: p.optimize,
        }));
      }
    }
  }
  function clearAll() {
    if (busy) return;
    tokenRef.current += 1;
    setPreviewing(false);
    window.clearTimeout(retryRef.current);
    retryRef.current = 0;
    attemptRef.current = 0;
    seekWantRef.current = -1;
    seekBusyRef.current = false;
    releaseVideo();
    const old = urlsRef.current.video;
    if (old !== "") {
      window.setTimeout(() => URL.revokeObjectURL(old), URL_RELEASE_MS);
    }
    urlsRef.current.video = "";
    fileRef.current = [];
    copyRef.current = [];
    probeRef.current = { read: "", brand: "" };
    clearResult();
    freshInput();
    setFile(undefined);
    setVideoUrl("");
    setOpening(false);
    setLoadFailed(false);
    setReadBlocked(false);
    setDuration(0);
    setSrcW(0);
    setSrcH(0);
    setStart(0);
    setEnd(0);
    setCaption("");
    setError("");
  }
  async function copyError() {
    const ok = await copyText(error);
    flash(ok ? "Details copied." : "Could not copy.", !ok);
  }
  function gifName() {
    const raw = file ? file.name : "video";
    let base = raw.replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9_-]+/g, "-");
    base = base.slice(0, 60);
    if (base === "") base = "video";
    return base + "-" + resultInfo.width + "px.gif";
  }
  function saveFrame() {
    const v = videoRef.current;
    if (!v) return;
    if (!hasVideo) return;
    const c = document.createElement("canvas");
    c.width = geo.ow;
    c.height = geo.oh;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(v, geo.sx, geo.sy, geo.sw, geo.sh, 0, 0, geo.ow, geo.oh);
    drawCaption(ctx, geo.ow, geo.oh, caption, opts.capPos, opts.capSize, opts.capColor);
    c.toBlob((blob) => {
      if (blob) {
        saveBlob(
          "frame-" + formatClock(v.currentTime).replace(":", "m") + "s.png",
          blob
        );
      } else {
        flash("Could not save this frame.", true);
      }
    }, "image/png");
  }
  function cancel() {
    cancelRef.current = true;
    for (const w of workers.current) w.terminate();
    workers.current = [];
    for (const f of wakeHolder.current) f();
  }
  async function generate() {
    const video = videoRef.current;
    if (!video) return;
    if (!hasVideo) return;
    if (busy) return;
    if (limitProblem !== "") {
      setError(limitProblem);
      return;
    }
    const o = opts;
    const g = geo;
    const cap = caption;
    const clipStart = start;
    const clipEnd = end;
    setError("");
    clearResult();
    setPreviewing(false);
    video.pause();
    cancelRef.current = false;
    setBusy(true);
    const times = buildFrameTimes(clipStart, clipEnd, o.fps, o.speed, o.reverse, o.boomerang);
    const delays = frameDelays(times.length, o.fps, o.endPause);
    const total = times.length;
    setProgress({ done: 0, total });
    startedAtRef.current = Date.now();
    const canvas = document.createElement("canvas");
    canvas.width = g.ow;
    canvas.height = g.oh;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) {
      setBusy(false);
      setError("Your browser could not create a drawing surface for the frames.");
      return;
    }
    const worker = new Worker(new URL("./video-gif.worker.ts", import.meta.url));
    workers.current.push(worker);
    const parts: ArrayBuffer[] = [];
    const state = { pending: 0, error: "", finished: false, bytes: 0 };
    let wake: () => void = () => undefined;
    let finish: () => void = () => undefined;
    const finishedPromise = new Promise<void>((resolve) => {
      finish = resolve;
    });
    wakeHolder.current = [() => wake(), () => finish()];
    worker.onmessage = (ev: MessageEvent) => {
      const d = ev.data as WorkerOut;
      if (d.type === "part" && d.bytes) {
        parts.push(d.bytes);
        state.bytes += d.bytes.byteLength;
        if ((d.frame ?? -1) >= 0) state.pending -= 1;
        wake();
      } else if (d.type === "done") {
        if (d.bytes) {
          parts.push(d.bytes);
          state.bytes += d.bytes.byteLength;
        }
        state.finished = true;
        finish();
        wake();
      } else if (d.type === "error") {
        state.error = d.message ?? "Encoding failed.";
        finish();
        wake();
      }
    };
    worker.onerror = (e: ErrorEvent) => {
      state.error = e.message ? e.message : "The encoder stopped unexpectedly.";
      finish();
      wake();
    };
    try {
      worker.postMessage({
        type: "init",
        width: g.ow,
        height: g.oh,
        loops: o.loops,
        colors: o.colors,
        strength: ditherStrength(o.dither),
        optimize: o.optimize,
        tolerance: 6,
      });
      for (let i = 0; i < total; i += 1) {
        if (cancelRef.current) break;
        if (state.error !== "") break;
        while (
          state.pending >= MAX_PENDING_FRAMES &&
          state.error === "" &&
          !cancelRef.current
        ) {
          await new Promise<void>((resolve) => {
            wake = resolve;
          });
        }
        if (cancelRef.current) break;
        if (state.error !== "") break;
        const ok = await seekVideo(video, times[i] ?? clipStart);
        if (!ok) {
          state.error =
            "The video did not respond while jumping to a frame. Try a shorter part or another file.";
          break;
        }
        ctx.drawImage(video, g.sx, g.sy, g.sw, g.sh, 0, 0, g.ow, g.oh);
        drawCaption(ctx, g.ow, g.oh, cap, o.capPos, o.capSize, o.capColor);
        const img = ctx.getImageData(0, 0, g.ow, g.oh);
        const buf = img.data.buffer as ArrayBuffer;
        state.pending += 1;
        worker.postMessage(
          { type: "frame", index: i, pixels: buf, delay: delays[i] ?? 10 },
          [buf]
        );
        setProgress({ done: i + 1, total });
      }
      if (cancelRef.current) {
        flash("Cancelled. Nothing was saved.");
        return;
      }
      if (state.error !== "") {
        setError(state.error);
        return;
      }
      worker.postMessage({ type: "finish" });
      await finishedPromise;
      if (cancelRef.current) {
        flash("Cancelled. Nothing was saved.");
        return;
      }
      if (state.error !== "") {
        setError(state.error);
        return;
      }
      if (!state.finished) {
        setError("The GIF could not be finished. Please try again.");
        return;
      }
      const blob = new Blob(parts, { type: "image/gif" });
      parts.length = 0;
      blobRef.current = [blob];
      const url = URL.createObjectURL(blob);
      if (urlsRef.current.result !== "") URL.revokeObjectURL(urlsRef.current.result);
      urlsRef.current.result = url;
      setResultUrl(url);
      setResultInfo({
        frames: total,
        width: g.ow,
        height: g.oh,
        bytes: blob.size,
        seconds: total / o.fps + o.endPause,
        took: (Date.now() - startedAtRef.current) / 1000,
      });
      flash("Your GIF is ready.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong while making the GIF."
      );
    } finally {
      worker.terminate();
      workers.current = workers.current.filter((w) => w !== worker);
      setBusy(false);
    }
  }
  function downloadGif() {
    const blob = blobRef.current[0];
    if (!blob) return;
    saveBlob(gifName(), blob);
  }
  async function copyGif() {
    const blob = blobRef.current[0];
    if (!blob) return;
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/gif": blob })]);
      flash("GIF copied.");
    } catch {
      flash("Your browser could not copy the GIF. Use Download instead.", true);
    }
  }
  async function shareGif() {
    const blob = blobRef.current[0];
    if (!blob) return;
    try {
      const f = new File([blob], gifName(), { type: "image/gif" });
      await navigator.share({ files: [f], title: "GIF" });
    } catch {
      flash("Sharing was cancelled.");
    }
  }
  function summaryText() {
    return [
      "Video to GIF (ToolGlobe Pro)",
      "Source: " + (file ? file.name + " (" + formatBytes(file.size) + ")" : "video"),
      "GIF: " + resultInfo.width + " x " + resultInfo.height + " px, " + resultInfo.frames + " frames",
      "Length: " + resultInfo.seconds.toFixed(1) + " s, " + opts.fps + " fps, " + opts.colors + " colours",
      "File size: " + formatBytes(resultInfo.bytes),
    ].join("\n");
  }
  async function copyInfo() {
    const ok = await copyText(summaryText());
    flash(ok ? "Info copied." : "Could not copy.", !ok);
  }
  function presetActive(p: (typeof PRESETS)[number]) {
    return (
      opts.width === p.width &&
      opts.fps === p.fps &&
      opts.colors === p.colors &&
      opts.dither === p.dither
    );
  }
  const elapsed = busy ? (Date.now() - startedAtRef.current) / 1000 : 0;
  const eta =
    progress.done > 0 ? (elapsed / progress.done) * (progress.total - progress.done) : 0;
  const dropStyle = {
    border: "2px dashed " + (dragOver ? "rgba(34,197,94,0.8)" : "rgba(128,128,128,0.45)"),
    borderRadius: 12,
    padding: 24,
    textAlign: "center" as const,
  };
  return (
    <div className="space-y-4">
      <div
        className="card"
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
      >
        <h2 className="font-semibold mb-3">1. Choose your video</h2>
        <input
          key={inputGen}
          ref={fileInputRef}
          type="file"
          accept={ACCEPT_TYPES}
          className="hidden"
          onChange={onPick}
        />
        <div style={dropStyle}>
          <p className="mb-3 opacity-80">
            {file
              ? file.name + " (" + formatBytes(file.size) + ")"
              : "Drop a video here, or tap the button. Most MP4, WebM and MOV files work. If one does not play, this page tells you why."}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <button
              type="button"
              className={primary}
              disabled={busy}
              onClick={() => fileInputRef.current?.click()}
            >
              <Svg d={ICON_UPLOAD} /> Open video
            </button>
            <button
              type="button"
              className={btn}
              disabled={busy || (videoUrl === "" && resultUrl === "" && !loadFailed && !opening)}
              onClick={clearAll}
            >
              <Svg d={ICON_TRASH} /> Clear
            </button>
          </div>
          {hasVideo ? (
            <p className="mt-3 text-sm opacity-70">
              {formatClock(duration)} long, {srcW} x {srcH} px
            </p>
          ) : null}
        </div>
        <div className="mt-4 text-sm" style={infoBoxStyle}>
          <div className="font-semibold mb-2">{"Supported videos & limits"}</div>
          <ul className="list-disc ml-5 space-y-1 opacity-90">
            <li>
              <strong>Works best:</strong> MP4 (H.264), WebM (VP8 or VP9), and MOV or M4V files
              that your browser can play. Most phone and screen-recording videos are fine.
            </li>
            <li>
              <strong>Why one can fail:</strong> your browser decodes the video, not this site.
              HEVC (H.265), 10-bit or HDR clips, and some old AVI or MKV files do not play in some
              browsers, even when your gallery plays them. Try Chrome on a computer or Safari on an
              iPhone, or re-save the video as an H.264 MP4.
            </li>
            <li>
              <strong>File size:</strong> up to 600 MB. Very large files also need enough free
              memory on your device.
            </li>
            <li>
              <strong>GIF output:</strong> up to 1280 px wide, 900 frames and 400 million pixels
              in total (width x height x frames). You get a warning before you start if you go
              over.
            </li>
            <li>
              <strong>Opening a second video:</strong> on some Android phones the browser loses
              permission to read a file you picked a moment ago. If you see that the file could
              not be read, tap Refresh page and choose the video again.
            </li>
            <li>
              <strong>Good to know:</strong> a GIF has no sound. Your video is never uploaded;
              everything runs in this tab.
            </li>
          </ul>
        </div>
        {notice.text !== "" ? (
          <p
            role="status"
            aria-live="polite"
            className={"mt-3 text-sm " + (notice.bad ? "text-red-600" : "text-green-600")}
          >
            {notice.text}
          </p>
        ) : null}
        {error !== "" ? (
          <p role="alert" className="mt-3 text-sm text-red-600 whitespace-pre-line">
            {error}
          </p>
        ) : null}
        {loadFailed && file ? (
          <div className="flex flex-wrap gap-2 mt-3">
            {readBlocked ? (
              <button
                type="button"
                className={primary}
                disabled={busy}
                onClick={() => fileInputRef.current?.click()}
              >
                <Svg d={ICON_UPLOAD} /> Choose file again
              </button>
            ) : (
              <button
                type="button"
                className={primary}
                disabled={busy}
                onClick={() => {
                  openFile(file, true);
                }}
              >
                <Svg d={ICON_RESET} /> Try again
              </button>
            )}
            {readBlocked ? (
              <button
                type="button"
                className={btn}
                onClick={() => window.location.reload()}
              >
                <Svg d={ICON_RESET} /> Refresh page
              </button>
            ) : null}
            <button type="button" className={btn} onClick={copyError}>
              <Svg d={ICON_COPY} /> Copy details
            </button>
          </div>
        ) : null}
      </div>
      <div className="card" style={showVideoCard ? undefined : { display: "none" }}>
        <h2 className="font-semibold mb-3">2. Pick the part you want</h2>
        <video
          key={videoGen}
          ref={videoRef}
          controls
          muted
          playsInline
          preload="auto"
          onLoadedMetadata={onMeta}
          onError={onVideoError}
          onSeeked={onSeeked}
          style={{
            display: "block",
            width: "100%",
            aspectRatio: hasVideo ? srcW + " / " + srcH : "16 / 9",
            maxHeight: 360,
            objectFit: "contain",
            background: "#000",
            borderRadius: 8,
          }}
        />
        {hasVideo ? (
          <div className="mt-4 space-y-3">
            <div>
              <label className="block text-sm mb-1">Start: {formatClock(start)}</label>
              <input
                type="range"
                aria-label="Start time"
                className="w-full"
                min={0}
                max={duration}
                step={0.05}
                value={start}
                disabled={busy}
                onChange={(e) => changeStart(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="block text-sm mb-1">End: {formatClock(end)}</label>
              <input
                type="range"
                aria-label="End time"
                className="w-full"
                min={0}
                max={duration}
                step={0.05}
                value={end}
                disabled={busy}
                onChange={(e) => changeEnd(Number(e.target.value))}
              />
            </div>
            <p className="text-sm opacity-70">
              Drag the sliders, or scrub the video above and use the buttons to mark the exact
              start and end. Selected: {clipSeconds.toFixed(1)} s.
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={btn} disabled={busy} onClick={setStartHere}>
                <Svg d={ICON_FLAG} /> Set start here
              </button>
              <button type="button" className={btn} disabled={busy} onClick={setEndHere}>
                <Svg d={ICON_FLAG} /> Set end here
              </button>
              <button
                type="button"
                className={btn}
                disabled={busy}
                onClick={() => {
                  setPreviewing(false);
                  seekQuick(start);
                }}
              >
                <Svg d={ICON_START} /> Go to start
              </button>
              <button
                type="button"
                className={btn}
                disabled={busy}
                onClick={() => {
                  setPreviewing(false);
                  seekQuick(Math.max(start, end - 0.05));
                }}
              >
                <Svg d={ICON_END} /> Go to end
              </button>
              <button type="button" className={btn} disabled={busy} onClick={wholeClip}>
                <Svg d={ICON_CLIP} /> Whole clip
              </button>
              <button
                type="button"
                className={btn}
                disabled={busy}
                onClick={() => setPreviewing((p) => !p)}
              >
                <Svg d={previewing ? ICON_STOP : ICON_PLAY} />{" "}
                {previewing ? "Stop preview" : "Preview loop"}
              </button>
              <button type="button" className={btn} disabled={busy} onClick={saveFrame}>
                <Svg d={ICON_IMAGE} /> Save this frame (PNG)
              </button>
            </div>
            {steppedPreview ? (
              <p className="text-sm opacity-70">
                Reverse and Boomerang previews are stepped and approximate. The finished GIF is
                exact.
              </p>
            ) : null}
          </div>
        ) : (
          <p className="mt-3 text-sm opacity-70">
            {opening ? "Preparing your video..." : "Loading your video..."}
          </p>
        )}
      </div>
      {hasVideo ? (
        <div className="card">
          <h2 className="font-semibold mb-3">3. Choose how it looks</h2>
          <fieldset
            disabled={busy}
            style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}
            className="space-y-4"
          >
            <div>
              <div className="text-sm mb-2 opacity-80">Quick presets</div>
              <div className="flex flex-wrap gap-2">
                {PRESETS.map((p) => (
                  <Chip key={p.key} active={presetActive(p)} onClick={() => applyPreset(p.key)}>
                    {p.label}
                  </Chip>
                ))}
              </div>
            </div>
            <div>
              <div className="text-sm mb-2 opacity-80">Width (px)</div>
              <div className="flex flex-wrap gap-2">
                {WIDTH_OPTIONS.map((w) => (
                  <Chip key={w} active={opts.width === w} onClick={() => setOpt("width", w)}>
                    {w}
                  </Chip>
                ))}
              </div>
            </div>
            <div>
              <div className="text-sm mb-2 opacity-80">Frames per second</div>
              <div className="flex flex-wrap gap-2">
                {FPS_OPTIONS.map((f) => (
                  <Chip key={f} active={opts.fps === f} onClick={() => setOpt("fps", f)}>
                    {f}
                  </Chip>
                ))}
              </div>
            </div>
            <div>
              <div className="text-sm mb-2 opacity-80">Speed</div>
              <div className="flex flex-wrap gap-2">
                {SPEED_OPTIONS.map((s) => (
                  <Chip key={s} active={opts.speed === s} onClick={() => setOpt("speed", s)}>
                    {s + "x"}
                  </Chip>
                ))}
              </div>
            </div>
            <div>
              <div className="text-sm mb-2 opacity-80">Crop (from the centre)</div>
              <div className="flex flex-wrap gap-2">
                {CROP_OPTIONS.map((c) => (
                  <Chip key={c.key} active={opts.crop === c.key} onClick={() => setOpt("crop", c.key)}>
                    {c.label}
                  </Chip>
                ))}
              </div>
            </div>
            <div>
              <div className="text-sm mb-2 opacity-80">Colours</div>
              <div className="flex flex-wrap gap-2">
                {COLOR_OPTIONS.map((c) => (
                  <Chip key={c} active={opts.colors === c} onClick={() => setOpt("colors", c)}>
                    {c}
                  </Chip>
                ))}
              </div>
            </div>
            <div>
              <div className="text-sm mb-2 opacity-80">
                Dithering (smoother gradients, bigger file)
              </div>
              <div className="flex flex-wrap gap-2">
                {DITHER_OPTIONS.map((d) => (
                  <Chip
                    key={d.key}
                    active={opts.dither === d.key}
                    onClick={() => setOpt("dither", d.key)}
                  >
                    {d.label}
                  </Chip>
                ))}
              </div>
            </div>
            <div>
              <div className="text-sm mb-2 opacity-80">Play the GIF</div>
              <div className="flex flex-wrap gap-2">
                {LOOP_OPTIONS.map((l) => (
                  <Chip key={l.value} active={opts.loops === l.value} onClick={() => setOpt("loops", l.value)}>
                    {l.label}
                  </Chip>
                ))}
              </div>
            </div>
            <div>
              <div className="text-sm mb-2 opacity-80">Pause on the last frame (seconds)</div>
              <div className="flex flex-wrap gap-2">
                {END_PAUSE_OPTIONS.map((p) => (
                  <Chip
                    key={p}
                    active={opts.endPause === p}
                    onClick={() => setOpt("endPause", p)}
                  >
                    {p === 0 ? "None" : p + " s"}
                  </Chip>
                ))}
              </div>
            </div>
            <div>
              <div className="text-sm mb-2 opacity-80">Extras</div>
              <div className="flex flex-wrap gap-2">
                <Chip
                  active={opts.optimize}
                  onClick={() => setOpt("optimize", !opts.optimize)}
                >
                  Smaller file (skip unchanged areas)
                </Chip>
                <Chip active={opts.reverse} onClick={() => setOpt("reverse", !opts.reverse)}>
                  Reverse
                </Chip>
                <Chip
                  active={opts.boomerang}
                  onClick={() => setOpt("boomerang", !opts.boomerang)}
                >
                  Boomerang
                </Chip>
              </div>
            </div>
            <div>
              <div className="text-sm mb-2 opacity-80">Caption (optional)</div>
              <input
                type="text"
                className="input w-full"
                maxLength={MAX_CAPTION_CHARS}
                value={caption}
                placeholder="For example: When the code finally works"
                onChange={(e) => setCaption(e.target.value)}
              />
              <div className="flex flex-wrap gap-2 mt-2">
                {CAPTION_POSITIONS.map((p) => (
                  <Chip
                    key={p.key}
                    active={opts.capPos === p.key}
                    onClick={() => setOpt("capPos", p.key)}
                  >
                    {p.label}
                  </Chip>
                ))}
                {CAPTION_SIZES.map((s) => (
                  <Chip
                    key={s.value}
                    active={opts.capSize === s.value}
                    onClick={() => setOpt("capSize", s.value)}
                  >
                    {s.label}
                  </Chip>
                ))}
                {CAPTION_COLORS.map((c) => (
                  <Chip
                    key={c.key}
                    active={opts.capColor === c.key}
                    onClick={() => setOpt("capColor", c.key)}
                  >
                    {c.label}
                  </Chip>
                ))}
              </div>
            </div>
            <div>
              <button
                type="button"
                className={btn}
                onClick={() => {
                  setOpts(DEFAULT_SETTINGS);
                  flash("Options reset.");
                }}
              >
                <Svg d={ICON_RESET} /> Reset options
              </button>
            </div>
          </fieldset>
        </div>
      ) : null}
      {hasVideo ? (
        <div className="card">
          <h2 className="font-semibold mb-3">4. Make your GIF</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Size" value={geo.ow + " x " + geo.oh} />
            <Stat label="Frames" value={String(frameCount)} />
            <Stat label="GIF length" value={outSeconds.toFixed(1) + " s"} />
            <Stat
              label="Rough file size"
              value={formatBytes(est.low) + " to " + formatBytes(est.high)}
            />
          </div>
          <p className="mt-2 text-sm opacity-70">
            The size is a rough guess. Busy, detailed video makes bigger GIFs than calm scenes.
          </p>
          {limitProblem !== "" ? (
            <p className="mt-2 text-sm text-red-600">{limitProblem}</p>
          ) : null}
          {est.high > 150000000 && limitProblem === "" ? (
            <p className="mt-2 text-sm text-amber-600">
              This could become a very large GIF. Phones with little memory may struggle.
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2 mt-4">
            <button
              type="button"
              className={primary}
              disabled={busy || limitProblem !== ""}
              onClick={generate}
            >
              <Svg d={ICON_SPARK} /> Make GIF
            </button>
            <button type="button" className={btn} disabled={!busy} onClick={cancel}>
              <Svg d={ICON_STOP} /> Cancel
            </button>
          </div>
          {busy ? (
            <div className="mt-4" aria-live="polite">
              <div
                style={{
                  height: 8,
                  borderRadius: 4,
                  background: "rgba(128,128,128,0.25)",
                }}
              >
                <div
                  style={{
                    height: 8,
                    borderRadius: 4,
                    width: pct + "%",
                    background: "rgba(34,197,94,0.9)",
                  }}
                />
              </div>
              <p className="text-sm mt-2 opacity-80">
                Frame {progress.done} of {progress.total} ({pct}%), about {Math.ceil(eta)} s left
              </p>
            </div>
          ) : null}
          {resultUrl !== "" ? (
            <div className="mt-6 space-y-4">
              <img
                src={resultUrl}
                alt="Your finished GIF"
                style={{ maxWidth: "100%", borderRadius: 8 }}
              />
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                <Stat label="File size" value={formatBytes(resultInfo.bytes)} />
                <Stat label="Frames" value={String(resultInfo.frames)} />
                <Stat
                  label="Dimensions"
                  value={resultInfo.width + " x " + resultInfo.height}
                />
                <Stat label="Length" value={resultInfo.seconds.toFixed(1) + " s"} />
                <Stat label="Made in" value={resultInfo.took.toFixed(1) + " s"} />
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={primary} onClick={downloadGif}>
                  <Svg d={ICON_DOWNLOAD} /> Download GIF
                </button>
                {canCopyGif ? (
                  <button type="button" className={btn} onClick={copyGif}>
                    <Svg d={ICON_COPY} /> Copy GIF
                  </button>
                ) : null}
                {canShare ? (
                  <button type="button" className={btn} onClick={shareGif}>
                    <Svg d={ICON_SHARE} /> Share
                  </button>
                ) : null}
                <button type="button" className={btn} onClick={copyInfo}>
                  <Svg d={ICON_LIST} /> Copy info
                </button>
                <button type="button" className={btn} onClick={clearResult}>
                  <Svg d={ICON_TRASH} /> Remove result
                </button>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
