"use client";

import { useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent, ReactNode } from "react";
import { DEVICE_TEXT as T } from "../../lib/device-test-text";
import {
  ALL_KEY_CODES,
  CLIP_SECONDS,
  DEFAULT_SETTINGS,
  KEY_GROUPS,
  RESOLUTION_IDS,
  SCREEN_COLORS,
  SWEEP_FROM,
  SWEEP_SECONDS,
  SWEEP_TO,
  TAB_IDS,
  TONE_FREQUENCIES,
  TOTAL_KEYS,
  averageLuma,
  brightnessWord,
  clamp,
  clipExtension,
  colorAt,
  colorNumber,
  dbToPercent,
  formatBytes,
  hzText,
  labelForCode,
  levelToDb,
  levelWord,
  loadSettings,
  measureLevel,
  missingCodes,
  pressedTotal,
  resolutionSize,
  saveSettings,
  sweepFrequency,
} from "../../lib/device-test-engine";
import type { DeviceSettings, KeySpec } from "../../lib/device-test-engine";

interface DeviceItem {
  id: string;
  label: string;
}

interface TouchDot {
  id: number;
  x: number;
  y: number;
}

interface LastKey {
  key: string;
  code: string;
  keyCode: number;
  location: number;
}

interface ScreenInfo {
  screen: string;
  viewport: string;
  ratio: string;
  depth: string;
  orientation: string;
  touch: string;
}

interface CamOptions {
  facing?: string;
  resolution?: string;
  deviceId?: string;
}

interface MicOptions {
  deviceId?: string;
  raw?: boolean;
}

const BTN =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const amberStyle = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const redStyle = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };
const blueStyle = { borderColor: "rgba(59,130,246,0.9)", background: "rgba(59,130,246,0.4)" };
const barStyle = { background: "rgba(128,128,128,0.2)", backdropFilter: "blur(10px)" };

function ignore(): void {
  return;
}

function Btn(props: { label: string; kind?: string; disabled?: boolean; full?: boolean; onClick: () => void }) {
  const kind = props.kind ?? "secondary";
  const cls = kind === "primary" ? "btn-primary" : kind === "ghost" ? "btn-ghost" : "btn-secondary";
  return (
    <button
      type="button"
      className={BTN + " " + cls + (props.full === true ? " w-full" : "")}
      disabled={props.disabled === true}
      onClick={props.onClick}
    >
      {props.label}
    </button>
  );
}

function Chip(props: { label: string; on: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={props.on}
      className="chip min-h-11"
      style={props.on ? activeStyle : borderStyle}
      onClick={props.onClick}
    >
      {props.label}
    </button>
  );
}

function Card(props: { title: string; children: ReactNode }) {
  return (
    <section className="card space-y-3 p-4">
      <h3 className="text-base font-semibold">{props.title}</h3>
      {props.children}
    </section>
  );
}

function Stat(props: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-2 text-center" style={borderStyle}>
      <div className="text-xs opacity-70">{props.label}</div>
      <div className="break-words text-sm font-semibold">{props.value}</div>
    </div>
  );
}

function fallbackCopy(text: string): boolean {
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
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

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard !== undefined) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    return fallbackCopy(text);
  } catch {
    return fallbackCopy(text);
  }
}

function downloadUrl(name: string, url: string): void {
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

function saveText(name: string, text: string): void {
  const blob = new Blob(["\uFEFF" + text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  downloadUrl(name, url);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 4000);
}

function mediaReady(): boolean {
  if (typeof navigator === "undefined") {
    return false;
  }
  if (navigator.mediaDevices === undefined) {
    return false;
  }
  return typeof navigator.mediaDevices.getUserMedia === "function";
}

function makeAudioContext(): AudioContext {
  const w = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  const Ctor = w.AudioContext ?? w.webkitAudioContext;
  if (Ctor === undefined) {
    throw new Error("no audio");
  }
  return new Ctor();
}

async function tryPlay(el: HTMLMediaElement): Promise<void> {
  try {
    await el.play();
  } catch {
    return;
  }
}

async function tryResume(ctx: AudioContext): Promise<void> {
  try {
    await ctx.resume();
  } catch {
    return;
  }
}

function safeStop(rec: MediaRecorder): void {
  try {
    rec.stop();
  } catch {
    return;
  }
}

function errorText(err: unknown, mic: boolean): string {
  let name = "";
  if (typeof err === "object" && err !== null && "name" in err) {
    name = String((err as { name: unknown }).name);
  }
  if (["NotAllowedError", "PermissionDeniedError"].includes(name)) {
    return mic ? T.errDeniedMic : T.errDeniedCam;
  }
  if (["NotFoundError", "DevicesNotFoundError"].includes(name)) {
    return mic ? T.errNoMic : T.errNoCam;
  }
  if (["NotReadableError", "TrackStartError", "AbortError"].includes(name)) {
    return T.errBusy;
  }
  if (["OverconstrainedError", "ConstraintNotSatisfiedError"].includes(name)) {
    return T.errOver;
  }
  if (name === "SecurityError") {
    return T.errSecurity;
  }
  return T.errOther;
}

async function listDevices(kind: string): Promise<DeviceItem[]> {
  try {
    const list = await navigator.mediaDevices.enumerateDevices();
    const out: DeviceItem[] = [];
    let n = 0;
    for (const d of list) {
      if (d.kind === kind) {
        n += 1;
        const fallback = kind === "videoinput" ? T.cameraN(n) : T.micN(n);
        out.push({ id: d.deviceId, label: d.label !== "" ? d.label : fallback });
      }
    }
    return out;
  } catch {
    return [];
  }
}

function drawWave(cv: HTMLCanvasElement, buf: Float32Array): void {
  const cx = cv.getContext("2d");
  if (!cx) {
    return;
  }
  const w = cv.width;
  const h = cv.height;
  cx.clearRect(0, 0, w, h);
  cx.strokeStyle = "#22c55e";
  cx.lineWidth = 2;
  cx.beginPath();
  const step = Math.max(1, Math.floor(buf.length / w));
  for (let x = 0; x < w; x++) {
    const v = buf[x * step] ?? 0;
    const y = h / 2 - clamp(v * 3, -1, 1) * (h / 2 - 2);
    if (x === 0) {
      cx.moveTo(x, y);
    } else {
      cx.lineTo(x, y);
    }
  }
  cx.stroke();
}

function meterColor(word: string): string {
  if (word === "clipping") {
    return "#ef4444";
  }
  if (word === "loud") {
    return "#f59e0b";
  }
  if (word === "good") {
    return "#22c55e";
  }
  if (word === "quiet") {
    return "#3b82f6";
  }
  return "#6b7280";
}

function readInfo(): ScreenInfo {
  const s = window.screen;
  const orient = s.orientation !== undefined ? s.orientation.type : "";
  return {
    screen: String(s.width) + " x " + String(s.height),
    viewport: String(window.innerWidth) + " x " + String(window.innerHeight),
    ratio: String(Math.round(window.devicePixelRatio * 100) / 100),
    depth: String(s.colorDepth) + " bit",
    orientation: orient !== "" ? orient : T.unknown,
    touch: String(navigator.maxTouchPoints),
  };
}

export default function WebcamMicrophoneTestTool() {
  const [settings, setSettings] = useState({ ...DEFAULT_SETTINGS } as DeviceSettings);
  const [loaded, setLoaded] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeBad, setNoticeBad] = useState(false);
  const [armed, setArmed] = useState(false);

  const [camState, setCamState] = useState("idle");
  const [camError, setCamError] = useState("");
  const [camDevices, setCamDevices] = useState([] as DeviceItem[]);
  const [camDeviceId, setCamDeviceId] = useState("");
  const [camW, setCamW] = useState(0);
  const [camH, setCamH] = useState(0);
  const [camFps, setCamFps] = useState(0);
  const [camAsked, setCamAsked] = useState(0);
  const [camLabel, setCamLabel] = useState("");
  const [camBright, setCamBright] = useState(-1);
  const [snapUrl, setSnapUrl] = useState("");

  const [micState, setMicState] = useState("idle");
  const [micError, setMicError] = useState("");
  const [micDevices, setMicDevices] = useState([] as DeviceItem[]);
  const [micDeviceId, setMicDeviceId] = useState("");
  const [micDb, setMicDb] = useState(-100);
  const [micPeakDb, setMicPeakDb] = useState(-100);
  const [micWord, setMicWord] = useState("silent");
  const [micSilent, setMicSilent] = useState(false);
  const [recLeft, setRecLeft] = useState(0);
  const [clipUrl, setClipUrl] = useState("");
  const [clipType, setClipType] = useState("");
  const [clipSize, setClipSize] = useState(0);

  const [playing, setPlaying] = useState("");
  const [sweepHz, setSweepHz] = useState(SWEEP_FROM);

  const [overlayOpen, setOverlayOpen] = useState(false);
  const [colorIdx, setColorIdx] = useState(0);
  const [hintOn, setHintOn] = useState(false);
  const [refreshHz, setRefreshHz] = useState(0);
  const [measuring, setMeasuring] = useState(false);
  const [info, setInfo] = useState(null as unknown as ScreenInfo);
  const [touchPoints, setTouchPoints] = useState([] as TouchDot[]);
  const [touchMax, setTouchMax] = useState(0);

  const [listening, setListening] = useState(true);
  const [pressed, setPressed] = useState({} as { [key: string]: boolean });
  const [down, setDown] = useState([] as string[]);
  const [maxDown, setMaxDown] = useState(0);
  const [last, setLast] = useState({ key: "", code: "", keyCode: 0, location: 0 } as LastKey);
  const [extras, setExtras] = useState([] as string[]);

  const aliveRef = useRef(true);
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);
  const hintTimer = useRef(0);
  const rafRef = useRef(0);

  const videoRef = useRef(null as unknown as HTMLVideoElement);
  const probeRef = useRef(null as unknown as HTMLCanvasElement);
  const camStream = useRef(null as unknown as MediaStream);
  const camTimer = useRef(0);
  const camRun = useRef(0);
  const lastFrames = useRef(-1);
  const lastStamp = useRef(0);
  const snapUrlRef = useRef("");

  const waveRef = useRef(null as unknown as HTMLCanvasElement);
  const micStream = useRef(null as unknown as MediaStream);
  const micCtx = useRef(null as unknown as AudioContext);
  const micTimer = useRef(0);
  const micRun = useRef(0);
  const peakHold = useRef(0);
  const maxAmp = useRef(0);
  const startedAt = useRef(0);
  const recorder = useRef(null as unknown as MediaRecorder);
  const chunks = useRef([] as Blob[]);
  const recTimer = useRef(0);
  const recLeftRef = useRef(0);
  const clipUrlRef = useRef("");

  const toneCtx = useRef(null as unknown as AudioContext);
  const toneRun = useRef(0);
  const toneTimer = useRef(0);
  const sweepTimer = useRef(0);

  const overlayRef = useRef(null as unknown as HTMLDivElement);
  const fsSeen = useRef(false);
  const touchMap = useRef(new Map<number, { x: number; y: number }>());
  const downRef = useRef([] as string[]);

  function flash(message: string, bad?: boolean): void {
    setNotice(message);
    setNoticeBad(bad === true);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => {
      setNotice("");
    }, 4200);
  }

  function patch(p: Partial<DeviceSettings>): void {
    setSettings((s) => ({ ...s, ...p }));
  }

  function stopCamera(): void {
    camRun.current += 1;
    if (camTimer.current !== 0) {
      window.clearInterval(camTimer.current);
      camTimer.current = 0;
    }
    const s = camStream.current;
    if (s) {
      s.getTracks().forEach((tr) => {
        tr.stop();
      });
    }
    camStream.current = null as unknown as MediaStream;
    const el = videoRef.current;
    if (el) {
      el.srcObject = null;
    }
    if (aliveRef.current) {
      setCamState("idle");
      setCamBright(-1);
      setCamFps(0);
    }
  }

  function beginCamWatch(run: number): void {
    lastFrames.current = -1;
    lastStamp.current = 0;
    camTimer.current = window.setInterval(() => {
      if (run !== camRun.current) {
        return;
      }
      const el = videoRef.current;
      if (!el) {
        return;
      }
      setCamW(el.videoWidth);
      setCamH(el.videoHeight);
      const now = performance.now();
      if (typeof el.getVideoPlaybackQuality === "function") {
        const total = el.getVideoPlaybackQuality().totalVideoFrames;
        if (lastFrames.current >= 0 && now > lastStamp.current) {
          setCamFps(((total - lastFrames.current) * 1000) / (now - lastStamp.current));
        }
        lastFrames.current = total;
        lastStamp.current = now;
      }
      if (el.videoWidth > 0) {
        try {
          let cv = probeRef.current;
          if (!cv) {
            cv = document.createElement("canvas");
            cv.width = 32;
            cv.height = 24;
            probeRef.current = cv;
          }
          const cx = cv.getContext("2d", { willReadFrequently: true });
          if (cx) {
            cx.drawImage(el, 0, 0, 32, 24);
            const d = cx.getImageData(0, 0, 32, 24);
            setCamBright(averageLuma(d.data));
          }
        } catch {
          return;
        }
      }
    }, 1000);
  }

  async function startCamera(over?: CamOptions): Promise<void> {
    stopCamera();
    if (!mediaReady()) {
      setCamError(T.errUnsupported);
      return;
    }
    const run = camRun.current;
    setCamState("starting");
    setCamError("");
    const facing = over?.facing ?? settings.facing;
    const resolution = over?.resolution ?? settings.resolution;
    const deviceId = over?.deviceId ?? camDeviceId;
    const video: MediaTrackConstraints = {};
    if (deviceId !== "") {
      video.deviceId = { exact: deviceId };
    } else {
      video.facingMode = facing;
    }
    const size = resolutionSize(resolution);
    const sw = size[0] ?? 0;
    const sh = size[1] ?? 0;
    if (sw > 0) {
      video.width = { ideal: sw };
      video.height = { ideal: sh };
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: video, audio: false });
      if (run !== camRun.current) {
        stream.getTracks().forEach((tr) => {
          tr.stop();
        });
        return;
      }
      if (!aliveRef.current) {
        stream.getTracks().forEach((tr) => {
          tr.stop();
        });
        return;
      }
      camStream.current = stream;
      const el = videoRef.current;
      if (el) {
        el.srcObject = stream;
        await tryPlay(el);
      }
      const tr = stream.getVideoTracks()[0];
      if (tr !== undefined) {
        const st = tr.getSettings();
        setCamLabel(tr.label);
        setCamAsked(st.frameRate ?? 0);
        tr.addEventListener("ended", () => {
          if (run === camRun.current && aliveRef.current) {
            stopCamera();
            setCamError(T.errEnded);
          }
        });
      }
      setCamState("live");
      beginCamWatch(run);
      const list = await listDevices("videoinput");
      if (run === camRun.current && aliveRef.current) {
        setCamDevices(list);
      }
    } catch (err) {
      if (run === camRun.current && aliveRef.current) {
        setCamError(errorText(err, false));
        setCamState("idle");
      }
    }
  }

  function onStopCamera(): void {
    stopCamera();
    setCamError("");
  }

  function takeSnapshot(): void {
    const el = videoRef.current;
    if (!el) {
      flash(T.needCamera, true);
      return;
    }
    if (camState !== "live") {
      flash(T.needCamera, true);
      return;
    }
    if (el.videoWidth === 0) {
      flash(T.needCamera, true);
      return;
    }
    const cv = document.createElement("canvas");
    cv.width = el.videoWidth;
    cv.height = el.videoHeight;
    const cx = cv.getContext("2d");
    if (!cx) {
      flash(T.snapFailed, true);
      return;
    }
    if (settings.mirror) {
      cx.translate(cv.width, 0);
      cx.scale(-1, 1);
    }
    cx.drawImage(el, 0, 0);
    cv.toBlob((blob) => {
      if (blob === null) {
        flash(T.snapFailed, true);
        return;
      }
      if (!aliveRef.current) {
        return;
      }
      if (snapUrlRef.current !== "") {
        URL.revokeObjectURL(snapUrlRef.current);
      }
      const u = URL.createObjectURL(blob);
      snapUrlRef.current = u;
      setSnapUrl(u);
      flash(T.snapDone);
    }, "image/png");
  }

  function removeSnapshot(): void {
    if (snapUrlRef.current !== "") {
      URL.revokeObjectURL(snapUrlRef.current);
      snapUrlRef.current = "";
    }
    setSnapUrl("");
  }

  function onFacing(v: string): void {
    patch({ facing: v });
    setCamDeviceId("");
    if (camState === "live") {
      void startCamera({ facing: v, deviceId: "" });
    }
  }

  function onResolution(v: string): void {
    patch({ resolution: v });
    if (camState === "live") {
      void startCamera({ resolution: v });
    }
  }

  function onCamDevice(v: string): void {
    setCamDeviceId(v);
    if (camState === "live") {
      void startCamera({ deviceId: v });
    }
  }

  function clearWave(): void {
    const cv = waveRef.current;
    if (cv) {
      const cx = cv.getContext("2d");
      if (cx) {
        cx.clearRect(0, 0, cv.width, cv.height);
      }
    }
  }

  function stopMic(): void {
    micRun.current += 1;
    if (micTimer.current !== 0) {
      window.clearInterval(micTimer.current);
      micTimer.current = 0;
    }
    const rec = recorder.current;
    if (rec) {
      if (rec.state === "recording") {
        safeStop(rec);
      }
    }
    if (recTimer.current !== 0) {
      window.clearInterval(recTimer.current);
      recTimer.current = 0;
    }
    const c = micCtx.current;
    if (c) {
      c.close().catch(ignore);
    }
    micCtx.current = null as unknown as AudioContext;
    const s = micStream.current;
    if (s) {
      s.getTracks().forEach((tr) => {
        tr.stop();
      });
    }
    micStream.current = null as unknown as MediaStream;
    clearWave();
    if (aliveRef.current) {
      setMicState("idle");
      setMicDb(-100);
      setMicPeakDb(-100);
      setMicWord("silent");
    }
  }

  async function startMic(over?: MicOptions): Promise<void> {
    stopMic();
    if (!mediaReady()) {
      setMicError(T.errUnsupported);
      return;
    }
    const run = micRun.current;
    setMicState("starting");
    setMicError("");
    setMicSilent(false);
    const raw = over?.raw ?? settings.raw;
    const deviceId = over?.deviceId ?? micDeviceId;
    const audio: MediaTrackConstraints = {
      echoCancellation: !raw,
      noiseSuppression: !raw,
      autoGainControl: !raw,
    };
    if (deviceId !== "") {
      audio.deviceId = { exact: deviceId };
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: audio, video: false });
      if (run !== micRun.current) {
        stream.getTracks().forEach((tr) => {
          tr.stop();
        });
        return;
      }
      if (!aliveRef.current) {
        stream.getTracks().forEach((tr) => {
          tr.stop();
        });
        return;
      }
      const ctx = makeAudioContext();
      micCtx.current = ctx;
      micStream.current = stream;
      await tryResume(ctx);
      const src = ctx.createMediaStreamSource(stream);
      const an = ctx.createAnalyser();
      an.fftSize = 2048;
      src.connect(an);
      const buf = new Float32Array(an.fftSize);
      peakHold.current = 0;
      maxAmp.current = 0;
      startedAt.current = performance.now();
      micTimer.current = window.setInterval(() => {
        if (run !== micRun.current) {
          return;
        }
        an.getFloatTimeDomainData(buf);
        const m = measureLevel(buf);
        const db = levelToDb(m.rms);
        peakHold.current = Math.max(m.peak, peakHold.current * 0.93);
        if (m.peak > maxAmp.current) {
          maxAmp.current = m.peak;
        }
        setMicDb(db);
        setMicPeakDb(levelToDb(peakHold.current));
        setMicWord(levelWord(db, m.peak));
        const cv = waveRef.current;
        if (cv) {
          drawWave(cv, buf);
        }
        if (performance.now() - startedAt.current > 4000) {
          setMicSilent(maxAmp.current < 0.002);
        }
      }, 80);
      const tr = stream.getAudioTracks()[0];
      if (tr !== undefined) {
        tr.addEventListener("ended", () => {
          if (run === micRun.current && aliveRef.current) {
            stopMic();
            setMicError(T.errEndedMic);
          }
        });
      }
      setMicState("live");
      const list = await listDevices("audioinput");
      if (run === micRun.current && aliveRef.current) {
        setMicDevices(list);
      }
    } catch (err) {
      if (run === micRun.current && aliveRef.current) {
        setMicError(errorText(err, true));
        setMicState("idle");
      }
    }
  }

  function onStopMic(): void {
    stopMic();
    setMicError("");
    setMicSilent(false);
  }

  function onMicDevice(v: string): void {
    setMicDeviceId(v);
    if (micState === "live") {
      void startMic({ deviceId: v });
    }
  }

  function onRaw(): void {
    const next = !settings.raw;
    patch({ raw: next });
    if (micState === "live") {
      void startMic({ raw: next });
    }
  }

  function clearClip(): void {
    if (clipUrlRef.current !== "") {
      URL.revokeObjectURL(clipUrlRef.current);
      clipUrlRef.current = "";
    }
    if (aliveRef.current) {
      setClipUrl("");
      setClipSize(0);
      setClipType("");
    }
  }

  function finishClip(type: string): void {
    if (recTimer.current !== 0) {
      window.clearInterval(recTimer.current);
      recTimer.current = 0;
    }
    recorder.current = null as unknown as MediaRecorder;
    if (!aliveRef.current) {
      chunks.current = [];
      return;
    }
    setRecLeft(0);
    const blob = new Blob(chunks.current, { type: type !== "" ? type : "audio/webm" });
    chunks.current = [];
    if (blob.size === 0) {
      flash(T.clipEmpty, true);
      return;
    }
    const u = URL.createObjectURL(blob);
    clipUrlRef.current = u;
    setClipUrl(u);
    setClipType(blob.type);
    setClipSize(blob.size);
    flash(T.clipReady);
  }

  function stopClip(): void {
    if (recTimer.current !== 0) {
      window.clearInterval(recTimer.current);
      recTimer.current = 0;
    }
    const rec = recorder.current;
    if (rec) {
      if (rec.state === "recording") {
        safeStop(rec);
      }
    }
  }

  function startClip(): void {
    const stream = micStream.current;
    if (micState !== "live") {
      flash(T.needMic, true);
      return;
    }
    if (!stream) {
      flash(T.needMic, true);
      return;
    }
    if (typeof MediaRecorder === "undefined") {
      flash(T.recUnsupported, true);
      return;
    }
    clearClip();
    let mime = "";
    const tries = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"];
    for (const m of tries) {
      if (mime === "" && MediaRecorder.isTypeSupported(m)) {
        mime = m;
      }
    }
    try {
      const rec = mime !== "" ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      chunks.current = [];
      rec.ondataavailable = (ev: BlobEvent) => {
        if (ev.data.size > 0) {
          chunks.current.push(ev.data);
        }
      };
      rec.onstop = () => {
        finishClip(rec.mimeType);
      };
      recorder.current = rec;
      rec.start();
      recLeftRef.current = settings.clipSeconds;
      setRecLeft(settings.clipSeconds);
      recTimer.current = window.setInterval(() => {
        recLeftRef.current -= 1;
        if (aliveRef.current) {
          setRecLeft(Math.max(0, recLeftRef.current));
        }
        if (recLeftRef.current <= 0) {
          stopClip();
        }
      }, 1000);
    } catch {
      flash(T.recUnsupported, true);
    }
  }

  function stopTone(): void {
    toneRun.current += 1;
    if (toneTimer.current !== 0) {
      window.clearTimeout(toneTimer.current);
      toneTimer.current = 0;
    }
    if (sweepTimer.current !== 0) {
      window.clearInterval(sweepTimer.current);
      sweepTimer.current = 0;
    }
    const c = toneCtx.current;
    if (c) {
      c.close().catch(ignore);
    }
    toneCtx.current = null as unknown as AudioContext;
    if (aliveRef.current) {
      setPlaying("");
    }
  }

  function playTone(kind: string): void {
    stopTone();
    let ctx: AudioContext;
    try {
      ctx = makeAudioContext();
    } catch {
      flash(T.errAudio, true);
      return;
    }
    const run = toneRun.current;
    toneCtx.current = ctx;
    void tryResume(ctx);
    const t0 = ctx.currentTime + 0.05;
    const vol = clamp(settings.volume, 0.05, 1);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const pan = ctx.createStereoPanner();
    osc.type = "sine";
    let dur = 2;
    if (kind === "sweep") {
      dur = SWEEP_SECONDS;
      osc.frequency.setValueAtTime(SWEEP_FROM, t0);
      osc.frequency.exponentialRampToValueAtTime(SWEEP_TO, t0 + dur);
    } else {
      osc.frequency.setValueAtTime(settings.freq, t0);
    }
    if (kind === "left") {
      pan.pan.setValueAtTime(-1, t0);
    } else if (kind === "right") {
      pan.pan.setValueAtTime(1, t0);
    } else if (kind === "lr") {
      dur = 4;
      pan.pan.setValueAtTime(-1, t0);
      pan.pan.setValueAtTime(1, t0 + 2);
    } else {
      pan.pan.setValueAtTime(0, t0);
    }
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.04);
    if (kind === "lr") {
      gain.gain.setValueAtTime(vol, t0 + 1.85);
      gain.gain.linearRampToValueAtTime(0, t0 + 1.95);
      gain.gain.setValueAtTime(0, t0 + 2.0);
      gain.gain.linearRampToValueAtTime(vol, t0 + 2.05);
    }
    gain.gain.setValueAtTime(vol, t0 + dur - 0.06);
    gain.gain.linearRampToValueAtTime(0, t0 + dur);
    osc.connect(gain);
    gain.connect(pan);
    pan.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
    setPlaying(kind);
    setSweepHz(SWEEP_FROM);
    if (kind === "sweep") {
      sweepTimer.current = window.setInterval(() => {
        if (run !== toneRun.current) {
          return;
        }
        setSweepHz(sweepFrequency(ctx.currentTime - t0));
      }, 100);
    }
    toneTimer.current = window.setTimeout(() => {
      if (run === toneRun.current) {
        stopTone();
      }
    }, (dur + 0.25) * 1000);
  }

  function bumpHint(): void {
    setHintOn(true);
    window.clearTimeout(hintTimer.current);
    hintTimer.current = window.setTimeout(() => {
      setHintOn(false);
    }, 2500);
  }

  function stepColor(d: number): void {
    setColorIdx((i) => i + d);
    bumpHint();
  }

  function openOverlay(): void {
    fsSeen.current = false;
    setColorIdx(0);
    setOverlayOpen(true);
  }

  function closeOverlay(): void {
    fsSeen.current = false;
    if (aliveRef.current) {
      setOverlayOpen(false);
    }
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(ignore);
    }
  }

  function measureRefresh(): void {
    if (measuring) {
      return;
    }
    setMeasuring(true);
    let frames = 0;
    let first = 0;
    const step = (now: number): void => {
      frames += 1;
      if (frames === 1) {
        first = now;
      }
      if (now - first >= 1000) {
        rafRef.current = 0;
        if (aliveRef.current) {
          setRefreshHz(Math.round(((frames - 1) * 1000) / (now - first)));
          setMeasuring(false);
        }
        return;
      }
      rafRef.current = window.requestAnimationFrame(step);
    };
    rafRef.current = window.requestAnimationFrame(step);
  }

  function touchSync(): void {
    const list: TouchDot[] = [];
    touchMap.current.forEach((p, id) => {
      list.push({ id: id, x: p.x, y: p.y });
    });
    setTouchPoints(list);
    setTouchMax((m) => Math.max(m, list.length));
  }

  function touchDown(e: ReactPointerEvent<HTMLDivElement>): void {
    const r = e.currentTarget.getBoundingClientRect();
    touchMap.current.set(e.pointerId, { x: e.clientX - r.left, y: e.clientY - r.top });
    touchSync();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      return;
    }
  }

  function touchMove(e: ReactPointerEvent<HTMLDivElement>): void {
    if (!touchMap.current.has(e.pointerId)) {
      return;
    }
    const r = e.currentTarget.getBoundingClientRect();
    touchMap.current.set(e.pointerId, { x: e.clientX - r.left, y: e.clientY - r.top });
    touchSync();
  }

  function touchUp(e: ReactPointerEvent<HTMLDivElement>): void {
    touchMap.current.delete(e.pointerId);
    touchSync();
  }

  function touchClear(): void {
    touchMap.current.clear();
    setTouchPoints([]);
    setTouchMax(0);
  }

  function clearKeys(): void {
    downRef.current = [];
    setPressed({});
    setDown([]);
    setMaxDown(0);
    setLast({ key: "", code: "", keyCode: 0, location: 0 });
    setExtras([]);
  }

  function stopEverything(): void {
    stopCamera();
    stopMic();
    stopTone();
    closeOverlay();
    if (rafRef.current !== 0) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    if (aliveRef.current) {
      setMeasuring(false);
    }
  }

  function selectTab(id: string): void {
    if (id === settings.tab) {
      return;
    }
    stopEverything();
    patch({ tab: id });
  }

  function keyboardReport(): string {
    const lines: string[] = [];
    const miss = missingCodes(pressed);
    lines.push(T.reportKeyboardCount(pressedTotal(pressed), TOTAL_KEYS));
    lines.push(T.reportMaxHeld(maxDown));
    if (miss.length === 0) {
      lines.push(T.reportNoneMissing);
    } else {
      lines.push(T.reportMissing);
      miss.forEach((c) => {
        lines.push("- " + labelForCode(c) + " (" + c + ")");
      });
    }
    if (extras.length > 0) {
      lines.push(T.reportExtra + extras.join(", "));
    }
    return lines.join("\n");
  }

  function reportText(): string {
    const name = T.tabs[settings.tab] ?? settings.tab;
    const lines: string[] = [T.reportHeading(name), new Date().toISOString(), ""];
    if (settings.tab === "webcam") {
      lines.push(T.statDevice + ": " + (camLabel !== "" ? camLabel : T.unknown));
      lines.push(T.statSize + ": " + (camW > 0 ? String(camW) + " x " + String(camH) : T.unknown));
      lines.push(T.statFps + ": " + (camFps > 0 ? String(Math.round(camFps)) : T.unknown));
      lines.push(T.statAsked + ": " + (camAsked > 0 ? String(Math.round(camAsked)) : T.unknown));
      lines.push(T.statBright + ": " + (camBright >= 0 ? (T.brightWords[brightnessWord(camBright)] ?? "") : T.unknown));
    } else if (settings.tab === "mic") {
      lines.push(T.levelLabel + ": " + (T.levelWords[micWord] ?? micWord));
      lines.push(T.dbLabel + ": " + micDb.toFixed(0));
      lines.push(T.peakLabel + ": " + micPeakDb.toFixed(0) + " dB");
      if (micSilent) {
        lines.push(T.micSilentTip);
      }
    } else if (settings.tab === "speakers") {
      lines.push(T.reportSpeakers);
    } else if (settings.tab === "screen") {
      if (info) {
        lines.push(T.infoScreen + ": " + info.screen);
        lines.push(T.infoViewport + ": " + info.viewport);
        lines.push(T.infoRatio + ": " + info.ratio);
        lines.push(T.infoDepth + ": " + info.depth);
        lines.push(T.infoOrientation + ": " + info.orientation);
        lines.push(T.infoTouch + ": " + info.touch);
      }
      lines.push(T.refreshLabel + ": " + (refreshHz > 0 ? T.refreshResult(refreshHz) : T.unknown));
      lines.push(T.touchMax + ": " + String(touchMax));
    } else {
      lines.push(keyboardReport());
    }
    return lines.join("\n");
  }

  function onCopyReport(): void {
    void copyText(reportText()).then((ok) => {
      if (aliveRef.current) {
        flash(ok ? T.copied : T.copyFailed, !ok);
      }
    });
  }

  function onDownloadReport(): void {
    saveText("device-test-" + settings.tab + ".txt", reportText());
    flash(T.saved);
  }

  function onResetAll(): void {
    if (!armed) {
      setArmed(true);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => {
        setArmed(false);
      }, 5000);
      flash(T.resetArm);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    stopEverything();
    clearClip();
    removeSnapshot();
    clearKeys();
    touchClear();
    setCamError("");
    setCamDeviceId("");
    setMicError("");
    setMicDeviceId("");
    setMicSilent(false);
    setRefreshHz(0);
    setSettings({ ...DEFAULT_SETTINGS });
    flash(T.resetDone);
  }

  useEffect(() => {
    aliveRef.current = true;
    setSettings(loadSettings());
    setLoaded(true);
    setInfo(readInfo());
    const onResize = (): void => {
      setInfo(readInfo());
    };
    window.addEventListener("resize", onResize);
    return () => {
      aliveRef.current = false;
      window.removeEventListener("resize", onResize);
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
      window.clearTimeout(hintTimer.current);
      stopEverything();
      if (snapUrlRef.current !== "") {
        URL.revokeObjectURL(snapUrlRef.current);
        snapUrlRef.current = "";
      }
      if (clipUrlRef.current !== "") {
        URL.revokeObjectURL(clipUrlRef.current);
        clipUrlRef.current = "";
      }
    };
  }, []);

  useEffect(() => {
    if (loaded) {
      saveSettings(settings);
    }
    return undefined;
  }, [settings, loaded]);

  useEffect(() => {
    if (!overlayOpen) {
      return undefined;
    }
    const el = overlayRef.current;
    if (el && typeof el.requestFullscreen === "function") {
      el.requestFullscreen().catch(ignore);
    }
    bumpHint();
    function onKey(e: KeyboardEvent): void {
      if (e.key === "Escape") {
        e.preventDefault();
        closeOverlay();
        return;
      }
      if ([" ", "ArrowRight", "Enter"].includes(e.key)) {
        e.preventDefault();
        stepColor(1);
        return;
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepColor(-1);
      }
    }
    function onFs(): void {
      if (document.fullscreenElement) {
        fsSeen.current = true;
      } else if (fsSeen.current) {
        closeOverlay();
      }
    }
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onFs);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFs);
    };
  }, [overlayOpen]);

  useEffect(() => {
    if (settings.tab !== "keyboard") {
      return undefined;
    }
    if (!listening) {
      return undefined;
    }
    function onDown(e: KeyboardEvent): void {
      e.preventDefault();
      if (e.repeat) {
        return;
      }
      const code = e.code !== "" ? e.code : "Unidentified";
      if (!downRef.current.includes(code)) {
        downRef.current = downRef.current.concat([code]);
      }
      setDown(downRef.current);
      setMaxDown((m) => Math.max(m, downRef.current.length));
      setPressed((prev) => (prev[code] === true ? prev : { ...prev, [code]: true }));
      setLast({ key: e.key === " " ? "Space" : e.key, code: code, keyCode: e.keyCode, location: e.location });
      setExtras((prev) => {
        if (ALL_KEY_CODES.includes(code)) {
          return prev;
        }
        return prev.includes(code) ? prev : prev.concat([code]);
      });
    }
    function onUp(e: KeyboardEvent): void {
      e.preventDefault();
      const code = e.code !== "" ? e.code : "Unidentified";
      downRef.current = downRef.current.filter((c) => c !== code);
      setDown(downRef.current);
    }
    function onBlur(): void {
      downRef.current = [];
      setDown([]);
    }
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [settings.tab, listening]);

  const camToggle =
    camState === "live" ? (
      <Btn label={T.stopCamera} onClick={onStopCamera} />
    ) : (
      <Btn
        label={camState === "starting" ? T.camStartingBtn : T.startCamera}
        kind="primary"
        disabled={camState === "starting"}
        onClick={() => {
          void startCamera();
        }}
      />
    );

  const micToggle =
    micState === "live" ? (
      <Btn label={T.stopMic} onClick={onStopMic} />
    ) : (
      <Btn
        label={micState === "starting" ? T.startingBtn : T.startMic}
        kind="primary"
        disabled={micState === "starting"}
        onClick={() => {
          void startMic();
        }}
      />
    );

  const clipBtn =
    recLeft > 0 ? (
      <Btn label={T.stopRecording} onClick={stopClip} />
    ) : (
      <Btn label={T.recordClip} disabled={micState !== "live"} onClick={startClip} />
    );

  const keyToggle = listening ? (
    <Btn label={T.stopKeys} onClick={() => setListening(false)} />
  ) : (
    <Btn label={T.startKeys} kind="primary" onClick={() => setListening(true)} />
  );

  function webcamBody(): ReactNode {
    const live = camState === "live";
    const bw = brightnessWord(camBright);
    return (
      <div className="space-y-4">
        <Card title={T.camStep1}>
          <div className="relative overflow-hidden rounded-lg bg-black">
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className={live ? "block max-h-[60vh] w-full" : "hidden"}
              style={{ transform: settings.mirror ? "scaleX(-1)" : "none" }}
            />
            {live ? null : (
              <div
                className="flex min-h-40 items-center justify-center p-4 text-center text-sm"
                style={{ color: "#d1d5db" }}
              >
                {camState === "starting" ? T.camStarting : T.camIdle}
              </div>
            )}
          </div>
          {camError !== "" ? (
            <div role="alert" className="rounded-lg border p-3 text-sm" style={redStyle}>
              {camError}
            </div>
          ) : null}
          {live && camBright >= 0 ? (
            <p className="rounded-lg border p-3 text-sm" style={bw === "good" ? activeStyle : amberStyle}>
              {T.brightTips[bw] ?? ""}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            {camToggle}
            <Btn label={T.snapshot} disabled={!live} onClick={takeSnapshot} />
          </div>
        </Card>
        <Card title={T.camStep2}>
          <div>
            <p className="mb-2 text-sm font-medium">{T.facingLabel}</p>
            <div className="flex flex-wrap gap-2">
              <Chip label={T.facingUser} on={settings.facing === "user"} onClick={() => onFacing("user")} />
              <Chip label={T.facingEnv} on={settings.facing === "environment"} onClick={() => onFacing("environment")} />
              <Chip label={T.mirrorLabel} on={settings.mirror} onClick={() => patch({ mirror: !settings.mirror })} />
            </div>
          </div>
          <div>
            <p className="mb-2 text-sm font-medium">{T.resolutionLabel}</p>
            <div className="flex flex-wrap gap-2">
              {RESOLUTION_IDS.map((id) => (
                <Chip
                  key={id}
                  label={T.resolutionNames[id] ?? id}
                  on={settings.resolution === id}
                  onClick={() => onResolution(id)}
                />
              ))}
            </div>
          </div>
          {camDevices.length > 1 ? (
            <label className="block text-sm">
              <span className="mb-1 block font-medium">{T.deviceLabel}</span>
              <select
                className="input min-h-11 w-full"
                value={camDeviceId}
                onChange={(e) => onCamDevice(e.target.value)}
              >
                <option value="">{T.deviceDefault}</option>
                {camDevices.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
        </Card>
        {live ? (
          <Card title={T.camStats}>
            <div className="grid grid-cols-2 gap-2">
              <Stat label={T.statSize} value={camW > 0 ? String(camW) + " x " + String(camH) : "-"} />
              <Stat label={T.statFps} value={camFps > 0 ? String(Math.round(camFps)) : "-"} />
              <Stat label={T.statAsked} value={camAsked > 0 ? String(Math.round(camAsked)) : T.unknown} />
              <Stat label={T.statBright} value={camBright >= 0 ? (T.brightWords[bw] ?? "") : "-"} />
            </div>
            <Stat label={T.statDevice} value={camLabel !== "" ? camLabel : T.unknown} />
          </Card>
        ) : null}
        {snapUrl !== "" ? (
          <Card title={T.snapTitle}>
            <img src={snapUrl} alt={T.snapTitle} className="w-full rounded-lg" />
            <div className="flex flex-wrap gap-2">
              <Btn
                label={T.downloadSnapshot}
                kind="primary"
                onClick={() => downloadUrl("webcam-snapshot.png", snapUrl)}
              />
              <Btn label={T.removeSnapshot} kind="ghost" onClick={removeSnapshot} />
            </div>
          </Card>
        ) : null}
      </div>
    );
  }

  function micBody(): ReactNode {
    const live = micState === "live";
    return (
      <div className="space-y-4">
        <Card title={T.micStep1}>
          <p className="text-sm opacity-80">{live ? T.micHint : T.micIdle}</p>
          <div className="relative h-6 w-full overflow-hidden rounded-full border" style={borderStyle}>
            <div
              style={{
                width: String(dbToPercent(live ? micDb : -100)) + "%",
                height: "100%",
                background: meterColor(micWord),
              }}
            />
            <div
              style={{
                position: "absolute",
                top: 0,
                bottom: 0,
                width: 3,
                left: String(dbToPercent(live ? micPeakDb : -100)) + "%",
                background: "#ffffff",
              }}
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Stat label={T.levelLabel} value={live ? (T.levelWords[micWord] ?? micWord) : "-"} />
            <Stat label={T.dbLabel} value={live ? micDb.toFixed(0) : "-"} />
            <Stat label={T.peakLabel} value={live ? micPeakDb.toFixed(0) + " dB" : "-"} />
          </div>
          <canvas
            ref={waveRef}
            width={600}
            height={80}
            className="w-full rounded-lg border"
            style={borderStyle}
          />
          {micError !== "" ? (
            <div role="alert" className="rounded-lg border p-3 text-sm" style={redStyle}>
              {micError}
            </div>
          ) : null}
          {live && micSilent ? (
            <div role="status" className="rounded-lg border p-3 text-sm" style={amberStyle}>
              {T.micSilentTip}
            </div>
          ) : null}
          {recLeft > 0 ? (
            <p className="text-sm font-medium" role="status">
              {T.recordingLeft(recLeft)}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            {micToggle}
            {clipBtn}
          </div>
        </Card>
        <Card title={T.micStep2}>
          <div>
            <p className="mb-2 text-sm font-medium">{T.clipLengthLabel}</p>
            <div className="flex flex-wrap gap-2">
              {CLIP_SECONDS.map((s) => (
                <Chip
                  key={s}
                  label={T.secondsShort(s)}
                  on={settings.clipSeconds === s}
                  onClick={() => patch({ clipSeconds: s })}
                />
              ))}
              <Chip label={T.rawLabel} on={settings.raw} onClick={onRaw} />
            </div>
          </div>
          {micDevices.length > 1 ? (
            <label className="block text-sm">
              <span className="mb-1 block font-medium">{T.micDeviceLabel}</span>
              <select
                className="input min-h-11 w-full"
                value={micDeviceId}
                onChange={(e) => onMicDevice(e.target.value)}
              >
                <option value="">{T.micDeviceDefault}</option>
                {micDevices.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
        </Card>
        {clipUrl !== "" ? (
          <Card title={T.clipTitle}>
            <audio controls src={clipUrl} className="w-full" />
            <p className="text-sm opacity-80">{T.clipInfo(clipType, formatBytes(clipSize))}</p>
            <div className="flex flex-wrap gap-2">
              <Btn
                label={T.downloadClip}
                kind="primary"
                onClick={() => downloadUrl("mic-test." + clipExtension(clipType), clipUrl)}
              />
              <Btn label={T.removeClip} kind="ghost" onClick={clearClip} />
            </div>
          </Card>
        ) : null}
      </div>
    );
  }

  function speakersBody(): ReactNode {
    return (
      <div className="space-y-4">
        <Card title={T.spStep1}>
          <div role="note" className="rounded-lg border p-3 text-sm" style={amberStyle}>
            {T.volumeWarn}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Btn label={T.toneLR} kind="primary" full onClick={() => playTone("lr")} />
            <Btn label={T.toneBoth} full onClick={() => playTone("both")} />
            <Btn label={T.toneLeft} full onClick={() => playTone("left")} />
            <Btn label={T.toneRight} full onClick={() => playTone("right")} />
            <Btn label={T.toneSweep} full onClick={() => playTone("sweep")} />
            <Btn label={T.stopSound} kind="ghost" full disabled={playing === ""} onClick={stopTone} />
          </div>
          <p className="text-sm font-medium" role="status" aria-live="polite">
            {playing === "" ? T.spIdle : (T.playingNames[playing] ?? "")}
          </p>
          {playing === "sweep" ? <p className="text-sm">{T.sweepNow(hzText(sweepHz))}</p> : null}
          <p className="text-sm opacity-80">{T.speakerNote}</p>
        </Card>
        <Card title={T.spStep2}>
          <div>
            <p className="mb-2 text-sm font-medium">{T.pitchLabel}</p>
            <div className="flex flex-wrap gap-2">
              {TONE_FREQUENCIES.map((f) => (
                <Chip key={f} label={hzText(f)} on={settings.freq === f} onClick={() => patch({ freq: f })} />
              ))}
            </div>
          </div>
          <label className="block text-sm">
            <span className="mb-1 block font-medium">
              {T.volumeLabel + ": " + String(Math.round(settings.volume * 100)) + "%"}
            </span>
            <input
              type="range"
              min={5}
              max={100}
              step={5}
              className="min-h-11 w-full"
              value={Math.round(settings.volume * 100)}
              onChange={(e) => patch({ volume: Number(e.target.value) / 100 })}
            />
          </label>
        </Card>
      </div>
    );
  }

  function screenBody(): ReactNode {
    return (
      <div className="space-y-4">
        <Card title={T.scStep1}>
          <p className="text-sm opacity-80">{T.colorHelp}</p>
          <div className="flex flex-wrap gap-2">
            {SCREEN_COLORS.map((c) => (
              <span
                key={c.id}
                title={T.colorNames[c.id] ?? c.id}
                className="inline-block h-8 w-8 rounded border"
                style={{ background: c.hex, borderColor: "rgba(128,128,128,0.6)" }}
              />
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Btn label={T.startColors} kind="primary" onClick={openOverlay} />
          </div>
        </Card>
        <Card title={T.scStep2}>
          {info ? (
            <div className="grid grid-cols-2 gap-2">
              <Stat label={T.infoScreen} value={info.screen} />
              <Stat label={T.infoViewport} value={info.viewport} />
              <Stat label={T.infoRatio} value={info.ratio} />
              <Stat label={T.infoDepth} value={info.depth} />
              <Stat label={T.infoOrientation} value={info.orientation} />
              <Stat label={T.infoTouch} value={info.touch} />
            </div>
          ) : null}
          <Stat label={T.refreshLabel} value={refreshHz > 0 ? T.refreshResult(refreshHz) : "-"} />
          <p className="text-sm opacity-80">{T.refreshNote}</p>
          <div className="flex flex-wrap gap-2">
            <Btn
              label={measuring ? T.measuring : T.measureRefresh}
              disabled={measuring}
              onClick={measureRefresh}
            />
          </div>
        </Card>
        <Card title={T.scStep3}>
          <p className="text-sm opacity-80">{T.touchHelp}</p>
          <div
            className="relative h-56 w-full touch-none select-none overflow-hidden rounded-lg border"
            style={{ ...borderStyle, background: "rgba(128,128,128,0.12)" }}
            onPointerDown={touchDown}
            onPointerMove={touchMove}
            onPointerUp={touchUp}
            onPointerCancel={touchUp}
          >
            {touchPoints.map((p) => (
              <div
                key={p.id}
                className="pointer-events-none absolute h-14 w-14 rounded-full border-2"
                style={{
                  left: p.x - 28,
                  top: p.y - 28,
                  borderColor: "rgba(34,197,94,0.9)",
                  background: "rgba(34,197,94,0.3)",
                }}
              />
            ))}
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Stat label={T.touchNow} value={String(touchPoints.length)} />
            <Stat label={T.touchMax} value={String(touchMax)} />
            <Stat label={T.touchDevice} value={info ? info.touch : "-"} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Btn label={T.touchClear} kind="ghost" onClick={touchClear} />
          </div>
        </Card>
      </div>
    );
  }

  function keyCell(ks: KeySpec, id: string): ReactNode {
    if (ks.code === "") {
      return <div key={id} style={{ flexGrow: ks.w, flexBasis: 0 }} />;
    }
    const isDown = down.includes(ks.code);
    const isHit = pressed[ks.code] === true;
    const st = isDown ? blueStyle : isHit ? activeStyle : borderStyle;
    return (
      <div
        key={id}
        title={ks.code}
        className="flex h-9 min-w-0 items-center justify-center rounded border text-[11px]"
        style={{ flexGrow: ks.w, flexBasis: 0, ...st }}
      >
        {ks.label}
      </div>
    );
  }

  function keyboardBody(): ReactNode {
    const miss = missingCodes(pressed);
    const hasLast = last.code !== "";
    return (
      <div className="space-y-4">
        <Card title={T.kbStep1}>
          <p className="text-sm opacity-80" role="status">
            {listening ? T.listeningNow : T.notListening}
          </p>
          <p className="text-sm font-semibold">{T.pressedCount(pressedTotal(pressed), TOTAL_KEYS)}</p>
          <div className="space-y-3">
            {KEY_GROUPS.map((g) => (
              <div key={g.id}>
                <p className="mb-1 text-xs font-semibold opacity-70">{T.groupNames[g.id] ?? g.id}</p>
                <div className="overflow-x-auto">
                  <div className="space-y-1" style={{ minWidth: g.id === "main" ? 640 : 220 }}>
                    {g.rows.map((row, ri) => (
                      <div key={ri} className="flex gap-1">
                        {row.map((ks, ci) => keyCell(ks, String(ri) + "-" + String(ci)))}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs opacity-70">{T.layoutNote}</p>
          <p className="text-sm opacity-80">{T.phoneNote}</p>
          <div className="flex flex-wrap gap-2">
            {keyToggle}
            <Btn label={T.clearKeys} kind="ghost" onClick={clearKeys} />
          </div>
        </Card>
        <Card title={T.kbStep2}>
          {hasLast ? (
            <div className="grid grid-cols-2 gap-2">
              <Stat label={T.lblKey} value={last.key} />
              <Stat label={T.lblCode} value={last.code} />
              <Stat label={T.lblLegacy} value={String(last.keyCode)} />
              <Stat label={T.lblLocation} value={T.locations[last.location] ?? "-"} />
            </div>
          ) : (
            <p className="text-sm opacity-80">{T.noKeyYet}</p>
          )}
          <div className="grid grid-cols-2 gap-2">
            <Stat label={T.heldNow} value={down.length > 0 ? down.map((c) => labelForCode(c)).join(" + ") : "-"} />
            <Stat label={T.maxHeld} value={String(maxDown)} />
          </div>
          <div>
            <p className="mb-1 text-sm font-medium">
              {miss.length === 0 ? T.nothingMissing : T.missingTitle(miss.length)}
            </p>
            {miss.length > 0 ? (
              <p className="break-words text-xs opacity-80">
                {miss
                  .slice(0, 80)
                  .map((c) => labelForCode(c))
                  .join(", ")}
              </p>
            ) : null}
          </div>
          {extras.length > 0 ? (
            <div>
              <p className="mb-1 text-sm font-medium">{T.extraTitle}</p>
              <p className="break-words text-xs opacity-80">{extras.join(", ")}</p>
            </div>
          ) : null}
        </Card>
      </div>
    );
  }

  const body =
    settings.tab === "mic"
      ? micBody()
      : settings.tab === "speakers"
        ? speakersBody()
        : settings.tab === "screen"
          ? screenBody()
          : settings.tab === "keyboard"
            ? keyboardBody()
            : webcamBody();

  const cur = colorAt(colorIdx);

  return (
    <div className="space-y-4">
      <p className="text-sm opacity-80">{T.intro}</p>
      <div role="tablist" aria-label={T.tabsLabel} className="flex gap-2 overflow-x-auto pb-1">
        {TAB_IDS.map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={settings.tab === id}
            className="chip min-h-11 shrink-0 whitespace-nowrap"
            style={settings.tab === id ? activeStyle : borderStyle}
            onClick={() => selectTab(id)}
          >
            {T.tabs[id] ?? id}
          </button>
        ))}
      </div>
      <p className="text-sm opacity-80">{T.tabHints[settings.tab] ?? ""}</p>

      {body}

      <section className="card space-y-2 p-4">
        <h3 className="text-base font-semibold">{T.limitsTitle}</h3>
        <ul className="list-disc space-y-1 ps-5 text-sm opacity-80">
          {T.limits.map((line, i) => (
            <li key={i} className="text-start">
              {line}
            </li>
          ))}
        </ul>
      </section>

      <div className="sticky bottom-0 z-10 space-y-2 rounded-xl border p-2" style={{ ...borderStyle, ...barStyle }}>
        {notice !== "" ? (
          <div
            role="status"
            aria-live="polite"
            className="rounded-lg border p-2 text-sm"
            style={noticeBad ? amberStyle : activeStyle}
          >
            {notice}
          </div>
        ) : null}
        <div className="flex gap-2 overflow-x-auto">
          {settings.tab === "webcam" ? (
            <>
              {camToggle}
              <Btn label={T.snapshot} disabled={camState !== "live"} onClick={takeSnapshot} />
            </>
          ) : null}
          {settings.tab === "mic" ? (
            <>
              {micToggle}
              {clipBtn}
            </>
          ) : null}
          {settings.tab === "speakers" ? (
            <>
              <Btn label={T.toneLR} kind="primary" onClick={() => playTone("lr")} />
              <Btn label={T.stopSound} disabled={playing === ""} onClick={stopTone} />
            </>
          ) : null}
          {settings.tab === "screen" ? (
            <>
              <Btn label={T.startColors} kind="primary" onClick={openOverlay} />
              <Btn
                label={measuring ? T.measuring : T.measureRefresh}
                disabled={measuring}
                onClick={measureRefresh}
              />
            </>
          ) : null}
          {settings.tab === "keyboard" ? (
            <>
              {keyToggle}
              <Btn label={T.clearKeys} onClick={clearKeys} />
            </>
          ) : null}
          <Btn label={T.copyReport} kind="ghost" onClick={onCopyReport} />
          <Btn label={T.downloadReport} kind="ghost" onClick={onDownloadReport} />
          <Btn label={armed ? T.resetConfirm : T.resetAll} kind="ghost" onClick={onResetAll} />
        </div>
      </div>

      {overlayOpen ? (
        <div
          ref={overlayRef}
          role="dialog"
          aria-label={T.overlayLabel}
          className="fixed inset-0 z-[100] select-none"
          style={{ background: cur.hex, cursor: "pointer" }}
          onClick={() => stepColor(1)}
        >
          <button
            type="button"
            className="absolute right-3 top-3 min-h-11 rounded-full border px-4 text-sm"
            style={{ background: "rgba(0,0,0,0.55)", color: "#ffffff", borderColor: "rgba(255,255,255,0.6)" }}
            onClick={(e) => {
              e.stopPropagation();
              closeOverlay();
            }}
          >
            {T.closeScreen}
          </button>
          {hintOn ? (
            <div className="pointer-events-none absolute inset-x-0 bottom-6 flex justify-center px-3">
              <span
                className="rounded-full px-4 py-2 text-center text-sm"
                style={{ background: "rgba(0,0,0,0.6)", color: "#ffffff" }}
              >
                {T.overlayHint(T.colorNames[cur.id] ?? cur.id, colorNumber(colorIdx), SCREEN_COLORS.length)}
              </span>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
