"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  AUDIO_BPS,
  AUDIO_MIME_CANDIDATES,
  FPS_CHOICES,
  LIMITS,
  MAX_RECORD_BYTES,
  MAX_TAKES,
  QUALITIES,
  RESOLUTIONS,
  TIMESLICE_MS,
  VIDEO_MIME_CANDIDATES,
  bitrateFor,
  describeMediaError,
  ensureFileName,
  extensionForMime,
  fileNameFor,
  formatBytes,
  formatDuration,
  levelFromSamples,
  minutesWithinLimit,
  pickMimeType,
  resolutionFor,
} from "../../lib/recorder-engine";

const STORAGE_KEY = "tgp-recorder-settings";

const SOURCES = [
  { id: "screen", label: "Screen" },
  { id: "camera", label: "Camera" },
  { id: "audio", label: "Microphone only" },
] as const;

const ICON_COPY = "M9 9h11v11H9z M5 15H4V4h11v1";
const ICON_DOWNLOAD = "M12 3v12 M7 10l5 5 5-5 M4 21h16";
const ICON_SHARE = "M4 12v7h16v-7 M12 16V3 M7 8l5-5 5 5";
const ICON_RESET = "M3 12a9 9 0 1 0 3-6.7 M3 4v5h5";
const ICON_TRASH = "M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13";
const ICON_STOP = "M6 6h12v12H6z";
const ICON_REC = "M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z";
const ICON_PAUSE = "M8 5v14 M16 5v14";
const ICON_PLAY = "M8 5v14l11-7z";
const ICON_CAMERA = "M4 7h4l2-3h4l2 3h4v12H4z M12 17a4 4 0 1 0 0-8a4 4 0 0 0 0 8z";
const ICON_X = "M6 6l12 12 M18 6L6 18";

const btn = "btn-secondary inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
const primary = "btn-primary inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };

interface Take {
  id: number;
  url: string;
  blob: Blob;
  isVideo: boolean;
  mime: string;
  ext: string;
  size: number;
  ms: number;
  name: string;
}

interface DeviceItem {
  id: string;
  label: string;
}

interface Live {
  stream?: MediaStream;
  recorder?: MediaRecorder;
  wake?: WakeLockSentinel;
  chunks: Blob[];
  bytes: number;
  mime: string;
  isVideo: boolean;
  prefix: string;
  ctxs: AudioContext[];
  tracks: MediaStreamTrack[];
  timer: number;
  meter: number;
  startedAt: number;
  pausedMs: number;
  pauseStart: number;
  cancelled: boolean;
  stopping: boolean;
  active: boolean;
  stopReason: string;
  limitMs: number;
}

interface Saved {
  source: string;
  quality: string;
  fps: number;
  res: string;
  facing: string;
  mic: boolean;
  sysAudio: boolean;
  clean: boolean;
  countdown: boolean;
  limitMin: number;
}

function freshLive(): Live {
  return {
    chunks: [],
    bytes: 0,
    mime: "",
    isVideo: true,
    prefix: "recording",
    ctxs: [],
    tracks: [],
    timer: 0,
    meter: 0,
    startedAt: 0,
    pausedMs: 0,
    pauseStart: 0,
    cancelled: false,
    stopping: false,
    active: false,
    stopReason: "",
    limitMs: 0,
  };
}

function elapsedOf(lv: Live): number {
  const end = lv.pauseStart > 0 ? lv.pauseStart : Date.now();
  return Math.max(0, end - lv.startedAt - lv.pausedMs);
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

function Chip(props: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className="chip disabled:opacity-50 disabled:cursor-not-allowed"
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
      <div className="text-lg font-semibold">{props.value}</div>
    </div>
  );
}

function pause(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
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

function makeAudioContext(): AudioContext {
  const w = window as unknown as { webkitAudioContext?: typeof AudioContext };
  const Ctor = window.AudioContext ?? w.webkitAudioContext;
  return new Ctor();
}

function mixTracks(tracks: MediaStreamTrack[]) {
  const ctx = makeAudioContext();
  const dest = ctx.createMediaStreamDestination();
  tracks.forEach((t) => {
    ctx.createMediaStreamSource(new MediaStream([t])).connect(dest);
  });
  void ctx.resume().catch(() => undefined);
  return { ctx, stream: dest.stream };
}

function startMeter(lv: Live, tracks: MediaStreamTrack[], onLevel: (n: number) => void) {
  const ctx = makeAudioContext();
  lv.ctxs.push(ctx);
  void ctx.resume().catch(() => undefined);
  const an = ctx.createAnalyser();
  an.fftSize = 512;
  ctx.createMediaStreamSource(new MediaStream(tracks)).connect(an);
  const buf = new Uint8Array(an.fftSize);
  lv.meter = window.setInterval(() => {
    an.getByteTimeDomainData(buf);
    onLevel(levelFromSamples(buf));
  }, 100);
}

function fixDuration(el: HTMLMediaElement) {
  if (el.duration === Infinity) {
    const restore = () => {
      el.removeEventListener("timeupdate", restore);
      el.currentTime = 0;
    };
    el.addEventListener("timeupdate", restore);
    el.currentTime = 1e101;
  }
}

export default function RecorderTool() {
  const live = useRef<Live>(freshLive());
  const previewRef = useRef<HTMLVideoElement>(null);
  const takesRef = useRef<Take[]>([]);
  const takeId = useRef(0);

  const [source, setSource] = useState<string>("screen");
  const [quality, setQuality] = useState<string>("balanced");
  const [fps, setFps] = useState<number>(30);
  const [res, setRes] = useState<string>("720");
  const [facing, setFacing] = useState<string>("user");
  const [mic, setMic] = useState<boolean>(true);
  const [sysAudio, setSysAudio] = useState<boolean>(true);
  const [clean, setClean] = useState<boolean>(true);
  const [countdown, setCountdown] = useState<boolean>(true);
  const [limitMin, setLimitMin] = useState<number>(0);
  const [loaded, setLoaded] = useState<boolean>(false);

  const [phase, setPhase] = useState<string>("idle");
  const [count, setCount] = useState<number>(0);
  const [elapsed, setElapsed] = useState<number>(0);
  const [size, setSize] = useState<number>(0);
  const [level, setLevel] = useState<number>(0);
  const [hasAudio, setHasAudio] = useState<boolean>(false);
  const [takes, setTakes] = useState<Take[]>([]);

  const [notice, setNotice] = useState<string>("");
  const [noticeBad, setNoticeBad] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  const [caps, setCaps] = useState({ recorder: true, screen: true, camera: true });
  const [cams, setCams] = useState<DeviceItem[]>([]);
  const [mics, setMics] = useState<DeviceItem[]>([]);
  const [camId, setCamId] = useState<string>("");
  const [micId, setMicId] = useState<string>("");
  const [canShareFiles, setCanShareFiles] = useState<boolean>(false);

  const busy = phase !== "idle";
  const isLive = ["recording", "paused"].includes(phase);
  const isVideoSource = source !== "audio";
  const usesMic = source === "audio" ? true : mic;
  const blocked = !caps.recorder ? true : source === "screen" ? !caps.screen : !caps.camera;
  const showPreview = busy && isVideoSource;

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
        if (typeof s.source === "string" && ["screen", "camera", "audio"].includes(s.source)) setSource(s.source);
        if (typeof s.quality === "string" && QUALITIES.some((q) => q.id === s.quality)) setQuality(s.quality);
        if (typeof s.fps === "number" && FPS_CHOICES.some((f) => f === s.fps)) setFps(s.fps);
        if (typeof s.res === "string" && RESOLUTIONS.some((r) => r.id === s.res)) setRes(s.res);
        if (typeof s.facing === "string" && ["user", "environment"].includes(s.facing)) setFacing(s.facing);
        if (typeof s.mic === "boolean") setMic(s.mic);
        if (typeof s.sysAudio === "boolean") setSysAudio(s.sysAudio);
        if (typeof s.clean === "boolean") setClean(s.clean);
        if (typeof s.countdown === "boolean") setCountdown(s.countdown);
        if (typeof s.limitMin === "number" && LIMITS.some((l) => l.min === s.limitMin)) setLimitMin(s.limitMin);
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
      const data: Saved = { source, quality, fps, res, facing, mic, sysAudio, clean, countdown, limitMin };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      return undefined;
    }
    return undefined;
  }, [loaded, source, quality, fps, res, facing, mic, sysAudio, clean, countdown, limitMin]);

  const loadDevices = useCallback(async () => {
    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      const c: DeviceItem[] = [];
      const m: DeviceItem[] = [];
      list.forEach((d) => {
        if (d.deviceId.length === 0) return;
        if (d.kind === "videoinput") {
          c.push({ id: d.deviceId, label: d.label.length > 0 ? d.label : "Camera " + (c.length + 1) });
        }
        if (d.kind === "audioinput") {
          m.push({ id: d.deviceId, label: d.label.length > 0 ? d.label : "Microphone " + (m.length + 1) });
        }
      });
      setCams(c);
      setMics(m);
    } catch {
      setCams([]);
    }
  }, []);

  useEffect(() => {
    const md = navigator.mediaDevices;
    setCaps({
      recorder: typeof MediaRecorder !== "undefined",
      screen: !!md && typeof md.getDisplayMedia === "function",
      camera: !!md && typeof md.getUserMedia === "function",
    });
    if (!md || typeof md.getDisplayMedia !== "function") setSource((prev) => (prev === "screen" ? "camera" : prev));
    setCanShareFiles(typeof navigator.share === "function" && typeof navigator.canShare === "function");
    if (md && typeof md.enumerateDevices === "function") void loadDevices();
    return undefined;
  }, [loadDevices]);

  useEffect(() => {
    takesRef.current = takes;
  }, [takes]);

  const hasWork = busy ? true : takes.length > 0;
  useEffect(() => {
    if (!hasWork) return undefined;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [hasWork]);

  const releaseAll = useCallback(() => {
    const lv = live.current;
    if (lv.timer) {
      window.clearInterval(lv.timer);
      lv.timer = 0;
    }
    if (lv.meter) {
      window.clearInterval(lv.meter);
      lv.meter = 0;
    }
    lv.tracks.forEach((t) => {
      t.onended = null;
      try {
        t.stop();
      } catch {
        lv.active = false;
      }
    });
    lv.tracks = [];
    lv.ctxs.forEach((c) => {
      void c.close().catch(() => undefined);
    });
    lv.ctxs = [];
    if (lv.wake) {
      void lv.wake.release().catch(() => undefined);
      lv.wake = undefined;
    }
    lv.stream = undefined;
    lv.recorder = undefined;
    lv.active = false;
    const v = previewRef.current;
    if (v) v.srcObject = null;
    setLevel(0);
  }, []);

  const finishRecording = useCallback(() => {
    const lv = live.current;
    if (!lv.active) return;
    const cancelled = lv.cancelled;
    const chunks = lv.chunks;
    const mime = lv.mime;
    const isVideo = lv.isVideo;
    const prefix = lv.prefix;
    const reason = lv.stopReason;
    const ms = elapsedOf(lv);
    lv.chunks = [];
    lv.bytes = 0;
    releaseAll();
    setPhase("idle");
    setCount(0);
    if (cancelled) {
      setElapsed(0);
      setSize(0);
      flash("Recording discarded.");
      return;
    }
    const fallbackType = isVideo ? "video/webm" : "audio/webm";
    const base = mime.split(";")[0] ?? "";
    const blob = new Blob(chunks, { type: base.length > 0 ? base : fallbackType });
    if (blob.size === 0) {
      setError("Nothing was recorded. Try again, and keep this page open while recording.");
      return;
    }
    const ext = extensionForMime(mime, isVideo);
    takeId.current += 1;
    const take: Take = {
      id: takeId.current,
      url: URL.createObjectURL(blob),
      blob,
      isVideo,
      mime: base.length > 0 ? base : fallbackType,
      ext,
      size: blob.size,
      ms,
      name: fileNameFor(prefix, ext, new Date()),
    };
    setElapsed(ms);
    setSize(blob.size);
    setTakes((prev) => {
      const next = [take].concat(prev);
      while (next.length > MAX_TAKES) {
        const old = next.pop();
        if (old) URL.revokeObjectURL(old.url);
      }
      return next;
    });
    if (reason === "limit") flash("Reached the size limit. Saved what was recorded.");
    else if (reason === "time") flash("Reached your time limit. Recording saved below.");
    else if (reason === "ended") flash("Sharing stopped. Recording saved below.");
    else flash("Recording saved below.");
  }, [releaseAll, flash]);

  const stopRecording = useCallback(
    (reason: string) => {
      const lv = live.current;
      if (lv.stopping) return;
      lv.stopping = true;
      lv.stopReason = reason;
      const r = lv.recorder;
      if (r && r.state !== "inactive") {
        try {
          r.stop();
        } catch {
          finishRecording();
        }
        return;
      }
      if (lv.active) finishRecording();
    },
    [finishRecording]
  );

  useEffect(() => {
    return () => {
      const lv = live.current;
      lv.cancelled = true;
      lv.stopping = true;
      if (lv.recorder) {
        lv.recorder.onstop = null;
        try {
          if (lv.recorder.state !== "inactive") lv.recorder.stop();
        } catch {
          lv.active = false;
        }
      }
      releaseAll();
      takesRef.current.forEach((t) => URL.revokeObjectURL(t.url));
    };
  }, [releaseAll]);

  async function begin() {
    const lv = live.current;
    if (lv.active) return;
    setError("");
    lv.cancelled = false;
    lv.stopping = false;
    lv.stopReason = "";
    lv.chunks = [];
    lv.bytes = 0;
    lv.pausedMs = 0;
    lv.pauseStart = 0;
    lv.limitMs = limitMin * 60000;
    const isVideo = source !== "audio";
    const wantMic = source === "audio" ? true : mic;
    setPhase("starting");
    setElapsed(0);
    setSize(0);
    const got: MediaStream[] = [];
    let what = source === "screen" ? "screen" : source === "camera" ? "camera" : "microphone";
    try {
      const videoTracks: MediaStreamTrack[] = [];
      const audioTracks: MediaStreamTrack[] = [];
      if (source === "screen") {
        const ds = await navigator.mediaDevices.getDisplayMedia({
          video: { frameRate: { ideal: fps } },
          audio: sysAudio,
        });
        got.push(ds);
        ds.getVideoTracks().forEach((t) => videoTracks.push(t));
        ds.getAudioTracks().forEach((t) => audioTracks.push(t));
      }
      if (source === "camera") {
        const size2 = resolutionFor(res);
        const vc: MediaTrackConstraints = {
          width: { ideal: size2.w },
          height: { ideal: size2.h },
          frameRate: { ideal: fps },
          ...(camId.length > 0 ? { deviceId: { exact: camId } } : { facingMode: { ideal: facing } }),
        };
        const cs = await navigator.mediaDevices.getUserMedia({ video: vc, audio: false });
        got.push(cs);
        cs.getVideoTracks().forEach((t) => videoTracks.push(t));
      }
      let micNote = "";
      if (wantMic) {
        what = "microphone";
        try {
          const ac: MediaTrackConstraints = {
            echoCancellation: clean,
            noiseSuppression: clean,
            autoGainControl: clean,
            ...(micId.length > 0 ? { deviceId: { exact: micId } } : {}),
          };
          const ms = await navigator.mediaDevices.getUserMedia({ audio: ac, video: false });
          got.push(ms);
          ms.getAudioTracks().forEach((t) => audioTracks.push(t));
        } catch (micErr) {
          if (source === "audio") throw micErr;
          micNote = "The microphone was not available, so this recording has no mic sound.";
        }
      }
      let finalAudio: MediaStreamTrack[] = audioTracks;
      if (audioTracks.length > 1) {
        const mixed = mixTracks(audioTracks);
        lv.ctxs.push(mixed.ctx);
        got.push(mixed.stream);
        finalAudio = mixed.stream.getAudioTracks();
      }
      const stream = new MediaStream(videoTracks.concat(finalAudio));
      lv.stream = stream;
      lv.tracks = [];
      got.forEach((s) => s.getTracks().forEach((t) => lv.tracks.push(t)));
      lv.isVideo = isVideo;
      lv.prefix = source === "screen" ? "screen-recording" : source === "camera" ? "camera-recording" : "audio-recording";
      lv.active = true;
      setHasAudio(finalAudio.length > 0);
      const onEnded = () => {
        const l = live.current;
        const r = l.recorder;
        if (r && r.state !== "inactive") {
          stopRecording("ended");
          return;
        }
        if (l.active && !l.stopping) {
          l.cancelled = true;
          stopRecording("cancel");
        }
      };
      const watched = isVideo ? videoTracks : finalAudio;
      watched.forEach((t) => {
        t.onended = onEnded;
      });
      const pv = previewRef.current;
      if (pv && isVideo) {
        pv.srcObject = stream;
        void pv.play().catch(() => undefined);
      }
      if (finalAudio.length > 0) startMeter(lv, finalAudio, setLevel);
      const mime = pickMimeType(
        isVideo ? VIDEO_MIME_CANDIDATES : AUDIO_MIME_CANDIDATES,
        (m) => MediaRecorder.isTypeSupported(m)
      );
      const bps = bitrateFor(quality);
      const base: MediaRecorderOptions = isVideo
        ? { videoBitsPerSecond: bps, audioBitsPerSecond: AUDIO_BPS }
        : { audioBitsPerSecond: AUDIO_BPS };
      const options: MediaRecorderOptions = mime.length > 0 ? { ...base, mimeType: mime } : base;
      const recorder = new MediaRecorder(stream, options);
      if (countdown) {
        setPhase("countdown");
        for (let n = 3; n > 0; n -= 1) {
          setCount(n);
          await pause(1000);
          if (lv.cancelled) return;
          if (!lv.active) return;
        }
        setCount(0);
      }
      lv.recorder = recorder;
      lv.mime = recorder.mimeType.length > 0 ? recorder.mimeType : mime;
      recorder.ondataavailable = (e) => {
        const l = live.current;
        if (e.data && e.data.size > 0) {
          l.chunks.push(e.data);
          l.bytes += e.data.size;
        }
        if (l.bytes >= MAX_RECORD_BYTES) stopRecording("limit");
      };
      recorder.onstop = () => finishRecording();
      recorder.onerror = () => {
        setError("The recorder stopped because of an error. What was recorded so far is kept below.");
        stopRecording("error");
      };
      recorder.start(TIMESLICE_MS);
      lv.startedAt = Date.now();
      setPhase("recording");
      lv.timer = window.setInterval(() => {
        const l = live.current;
        const ms = elapsedOf(l);
        setElapsed(ms);
        setSize(l.bytes);
        if (l.limitMs > 0 && ms >= l.limitMs) stopRecording("time");
      }, 250);
      if (typeof navigator.wakeLock !== "undefined") {
        void navigator.wakeLock
          .request("screen")
          .then((sentinel) => {
            if (live.current.active) live.current.wake = sentinel;
            else void sentinel.release().catch(() => undefined);
          })
          .catch(() => undefined);
      }
      if (micNote.length > 0) flash(micNote, true);
      void loadDevices();
    } catch (err) {
      got.forEach((s) => s.getTracks().forEach((t) => t.stop()));
      releaseAll();
      setPhase("idle");
      const name = (err as { name?: string }).name ?? "";
      setError(describeMediaError(name, what));
    }
  }

  function togglePause() {
    const lv = live.current;
    const r = lv.recorder;
    if (!r) return;
    if (r.state === "recording") {
      r.pause();
      lv.pauseStart = Date.now();
      setPhase("paused");
    } else if (r.state === "paused") {
      r.resume();
      lv.pausedMs += Date.now() - lv.pauseStart;
      lv.pauseStart = 0;
      setPhase("recording");
    }
  }

  function discard() {
    const lv = live.current;
    lv.cancelled = true;
    stopRecording("cancel");
  }

  function snapshot() {
    const v = previewRef.current;
    if (!v || v.videoWidth === 0) {
      flash("No picture to capture yet.", true);
      return;
    }
    const c = document.createElement("canvas");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    const g = c.getContext("2d");
    if (!g) return;
    g.drawImage(v, 0, 0);
    c.toBlob((b) => {
      if (b) saveBlob(fileNameFor("snapshot", "png", new Date()), b);
    }, "image/png");
  }

  function resetOptions() {
    setQuality("balanced");
    setFps(30);
    setRes("720");
    setFacing("user");
    setMic(true);
    setSysAudio(true);
    setClean(true);
    setCountdown(true);
    setLimitMin(0);
    setCamId("");
    setMicId("");
    flash("Options reset.");
  }

  function renameTake(id: number, name: string) {
    setTakes((prev) => prev.map((t) => (t.id === id ? { ...t, name } : t)));
  }

  function downloadTake(t: Take) {
    saveBlob(ensureFileName(t.name, t.ext, "recording"), t.blob);
  }

  async function shareTake(t: Take) {
    try {
      const file = new File([t.blob], ensureFileName(t.name, t.ext, "recording"), { type: t.blob.type });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: "Recording" });
      } else {
        flash("Sharing this file is not supported here. Use Download.", true);
      }
    } catch (err) {
      const name = (err as { name?: string }).name ?? "";
      if (name !== "AbortError") flash("Could not share. Use Download instead.", true);
    }
  }

  async function copyInfo(t: Take) {
    const text =
      "Name: " +
      ensureFileName(t.name, t.ext, "recording") +
      "\nType: " +
      t.mime +
      "\nLength: " +
      formatDuration(t.ms) +
      "\nSize: " +
      formatBytes(t.size);
    const ok = await copyText(text);
    flash(ok ? "Info copied." : "Could not copy.", !ok);
  }

  function deleteTake(id: number) {
    const found = takes.find((t) => t.id === id);
    if (found) URL.revokeObjectURL(found.url);
    setTakes((prev) => prev.filter((t) => t.id !== id));
  }

  function clearTakes() {
    takes.forEach((t) => URL.revokeObjectURL(t.url));
    setTakes([]);
    setElapsed(0);
    setSize(0);
  }

  const sourceHint =
    source === "screen"
      ? "Capture a whole screen, one window or one browser tab. Works on computers. Most phones do not allow it."
      : source === "camera"
      ? "Record from your webcam or phone camera. Works on phones and computers."
      : "Record voice only. Works on phones and computers.";

  const statusText =
    phase === "starting"
      ? "Waiting for you to choose what to share"
      : phase === "countdown"
      ? "Starting in " + count
      : phase === "recording"
      ? "Recording"
      : phase === "paused"
      ? "Paused"
      : takes.length > 0
      ? "Ready"
      : "Ready";

  return (
    <div className="space-y-4">
      <section className="card space-y-4">
        <h2 className="text-lg font-semibold">1. What do you want to record?</h2>
        <div className="flex flex-wrap gap-2">
          {SOURCES.map((s) => (
            <Chip key={s.id} active={source === s.id} disabled={busy} onClick={() => setSource(s.id)}>
              {s.label}
            </Chip>
          ))}
        </div>
        <p className="text-sm opacity-80">{sourceHint}</p>
        {!caps.recorder ? (
          <p className="text-sm text-red-600">This browser cannot record media. Try a recent Chrome, Edge, Firefox or Safari.</p>
        ) : null}
        {source === "screen" && !caps.screen ? (
          <p className="rounded-lg border p-3 text-sm" style={borderStyle}>
            Screen capture is not available in phone browsers, this is a browser limit and not a fault. Use Camera or Microphone only here. To record your phone screen, use the recorder built into your phone, for example Screen recorder in the Quick Settings panel. On a computer, this page can record your screen.
          </p>
        ) : null}
        {source === "screen" ? (
          <label className="inline-flex items-center gap-2 text-sm">
            <input type="checkbox" checked={sysAudio} disabled={busy} onChange={(e) => setSysAudio(e.target.checked)} />
            Include sound from the shared tab or screen (tick Share audio in the picker)
          </label>
        ) : null}
        {source === "camera" ? (
          <div className="space-y-3">
            <div>
              <p className="mb-1 text-sm font-medium">Camera</p>
              <div className="flex flex-wrap gap-2">
                <Chip active={facing === "user"} disabled={busy} onClick={() => setFacing("user")}>
                  Front
                </Chip>
                <Chip active={facing === "environment"} disabled={busy} onClick={() => setFacing("environment")}>
                  Back
                </Chip>
              </div>
            </div>
            <div>
              <p className="mb-1 text-sm font-medium">Resolution</p>
              <div className="flex flex-wrap gap-2">
                {RESOLUTIONS.map((r) => (
                  <Chip key={r.id} active={res === r.id} disabled={busy} onClick={() => setRes(r.id)}>
                    {r.label}
                  </Chip>
                ))}
              </div>
            </div>
            {cams.length > 1 ? (
              <select
                className="input"
                value={camId}
                disabled={busy}
                onChange={(e) => setCamId(e.target.value)}
                aria-label="Choose camera"
              >
                <option value="">Default camera (use Front or Back)</option>
                {cams.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            ) : null}
          </div>
        ) : null}
        {source !== "audio" ? (
          <label className="inline-flex items-center gap-2 text-sm">
            <input type="checkbox" checked={mic} disabled={busy} onChange={(e) => setMic(e.target.checked)} />
            Include my microphone
          </label>
        ) : null}
        {usesMic && mics.length > 1 ? (
          <select
            className="input"
            value={micId}
            disabled={busy}
            onChange={(e) => setMicId(e.target.value)}
            aria-label="Choose microphone"
          >
            <option value="">Default microphone</option>
            {mics.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        ) : null}
        {usesMic ? (
          <label className="inline-flex items-center gap-2 text-sm">
            <input type="checkbox" checked={clean} disabled={busy} onChange={(e) => setClean(e.target.checked)} />
            Clean up my voice (reduce echo and background noise)
          </label>
        ) : null}
      </section>

      <section className="card space-y-4">
        <h2 className="text-lg font-semibold">2. Quality and extras</h2>
        <div>
          <p className="mb-1 text-sm font-medium">Quality</p>
          <div className="flex flex-wrap gap-2">
            {QUALITIES.map((q) => (
              <Chip key={q.id} active={quality === q.id} disabled={busy} onClick={() => setQuality(q.id)}>
                {q.label}
              </Chip>
            ))}
          </div>
          {isVideoSource ? (
            <p className="mt-1 text-xs opacity-70">
              Up to about {minutesWithinLimit(bitrateFor(quality))} minutes fit in one recording at this quality. Screens with little movement use much less.
            </p>
          ) : null}
        </div>
        {isVideoSource ? (
          <div>
            <p className="mb-1 text-sm font-medium">Frames per second</p>
            <div className="flex flex-wrap gap-2">
              {FPS_CHOICES.map((f) => (
                <Chip key={f} active={fps === f} disabled={busy} onClick={() => setFps(f)}>
                  {String(f)}
                </Chip>
              ))}
            </div>
          </div>
        ) : null}
        <div>
          <p className="mb-1 text-sm font-medium">Stop automatically after</p>
          <div className="flex flex-wrap gap-2">
            {LIMITS.map((l) => (
              <Chip key={l.min} active={limitMin === l.min} disabled={busy} onClick={() => setLimitMin(l.min)}>
                {l.label}
              </Chip>
            ))}
          </div>
        </div>
        <label className="inline-flex items-center gap-2 text-sm">
          <input type="checkbox" checked={countdown} disabled={busy} onChange={(e) => setCountdown(e.target.checked)} />
          3-2-1 countdown before recording starts
        </label>
        <div>
          <button type="button" className={btn} disabled={busy} onClick={resetOptions}>
            <Svg d={ICON_RESET} /> Reset options
          </button>
        </div>
      </section>

      <section className="card space-y-4">
        <h2 className="text-lg font-semibold">3. Record</h2>
        <div className="flex flex-wrap gap-2">
          {!busy ? (
            <button type="button" className={primary} disabled={blocked} onClick={() => void begin()}>
              <Svg d={ICON_REC} /> Start recording
            </button>
          ) : null}
          {isLive ? (
            <>
              <button type="button" className={btn} onClick={togglePause}>
                <Svg d={phase === "paused" ? ICON_PLAY : ICON_PAUSE} />
                {phase === "paused" ? "Resume" : "Pause"}
              </button>
              <button type="button" className={primary} onClick={() => stopRecording("user")}>
                <Svg d={ICON_STOP} /> Stop and save
              </button>
              <button type="button" className={btn} onClick={discard}>
                <Svg d={ICON_TRASH} /> Discard
              </button>
            </>
          ) : null}
          {phase === "starting" ? (
            <button type="button" className={btn} onClick={discard}>
              <Svg d={ICON_X} /> Cancel
            </button>
          ) : null}
          {phase === "countdown" ? (
            <button type="button" className={btn} onClick={discard}>
              <Svg d={ICON_X} /> Cancel
            </button>
          ) : null}
          {busy && isVideoSource && phase !== "starting" ? (
            <button type="button" className={btn} onClick={snapshot}>
              <Svg d={ICON_CAMERA} /> Save snapshot (PNG)
            </button>
          ) : null}
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Stat label="Status" value={statusText} />
          <Stat label="Time" value={formatDuration(elapsed)} />
          <Stat label="Size" value={formatBytes(size)} />
        </div>
        {busy && hasAudio ? (
          <div>
            <div className="mb-1 text-xs opacity-70">Sound level</div>
            <div className="h-2 w-full overflow-hidden rounded-full" style={{ background: "rgba(128,128,128,0.25)" }}>
              <div className="h-2 rounded-full" style={{ width: level + "%", background: "rgba(34,197,94,0.85)" }} />
            </div>
          </div>
        ) : null}
        {busy && size > 0 ? (
          <div className="text-xs opacity-70">{Math.round((size / MAX_RECORD_BYTES) * 100)}% of the size limit used</div>
        ) : null}
        <video
          ref={previewRef}
          muted
          playsInline
          autoPlay
          className={showPreview ? "max-h-80 w-full rounded-lg bg-black" : "hidden"}
          style={source === "camera" && facing === "user" && camId.length === 0 ? { transform: "scaleX(-1)" } : undefined}
        />
        {notice.length > 0 ? (
          <p role="status" aria-live="polite" className={noticeBad ? "text-sm text-red-600" : "text-sm text-green-600"}>
            {notice}
          </p>
        ) : null}
        {error.length > 0 ? (
          <div className="rounded-lg border p-3 text-sm" style={{ borderColor: "rgba(220,38,38,0.6)" }}>
            <p className="text-red-600">{error}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className={btn} onClick={() => setError("")}>
                <Svg d={ICON_X} /> Dismiss
              </button>
              <button type="button" className={btn} onClick={() => window.location.reload()}>
                <Svg d={ICON_RESET} /> Refresh page
              </button>
            </div>
          </div>
        ) : null}
      </section>

      {takes.length > 0 ? (
        <section className="card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">4. Your recordings</h2>
            <button type="button" className={btn} onClick={clearTakes}>
              <Svg d={ICON_TRASH} /> Clear all
            </button>
          </div>
          <p className="text-xs opacity-70">
            Recordings live only in this tab. Download the ones you want before you close or refresh the page.
          </p>
          {takes.map((t) => (
            <div key={t.id} className="space-y-3 rounded-lg border p-3" style={borderStyle}>
              {t.isVideo ? (
                <video
                  src={t.url}
                  controls
                  playsInline
                  preload="metadata"
                  onLoadedMetadata={(e) => fixDuration(e.currentTarget)}
                  className="max-h-80 w-full rounded-lg bg-black"
                />
              ) : (
                <audio
                  src={t.url}
                  controls
                  preload="metadata"
                  onLoadedMetadata={(e) => fixDuration(e.currentTarget)}
                  className="w-full"
                />
              )}
              <p className="text-sm opacity-80">
                {formatDuration(t.ms)} · {formatBytes(t.size)} · {t.ext.toUpperCase()}
              </p>
              <input
                className="input"
                value={t.name}
                onChange={(e) => renameTake(t.id, e.target.value)}
                aria-label="File name"
              />
              <div className="flex flex-wrap gap-2">
                <button type="button" className={primary} onClick={() => downloadTake(t)}>
                  <Svg d={ICON_DOWNLOAD} /> Download
                </button>
                {canShareFiles ? (
                  <button type="button" className={btn} onClick={() => void shareTake(t)}>
                    <Svg d={ICON_SHARE} /> Share
                  </button>
                ) : null}
                <button type="button" className={btn} onClick={() => void copyInfo(t)}>
                  <Svg d={ICON_COPY} /> Copy info
                </button>
                <button type="button" className={btn} onClick={() => deleteTake(t.id)}>
                  <Svg d={ICON_TRASH} /> Delete
                </button>
              </div>
            </div>
          ))}
        </section>
      ) : null}

      <section className="card space-y-2 text-sm">
        <h2 className="text-lg font-semibold">What this tool can do, and its limits</h2>
        <ul className="list-disc space-y-1 pl-5 opacity-90">
          <li>Screen recording works on computers (Chrome, Edge, Firefox, Safari). Most phone browsers do not allow it.</li>
          <li>Camera and microphone recording work on phones and computers after you allow access.</li>
          <li>Sound from a tab or screen works mainly in Chrome and Edge. Tick Share audio in the browser picker.</li>
          <li>The file format is chosen by your browser (WebM or MP4) and is not converted.</li>
          <li>Recordings stay in memory until you download them. One recording is capped at about 1.5 GB, and weaker phones may reach their limit sooner.</li>
          <li>On a phone, stay on this page with the screen on. Locking the phone or switching apps usually stops the camera.</li>
          <li>Some editors show a wrong length for browser recordings. Re-exporting in the editor normally fixes it.</li>
          <li>Nothing is uploaded, nothing is watermarked and no account is needed.</li>
        </ul>
      </section>
    </div>
  );
}
