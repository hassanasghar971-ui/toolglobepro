export const MAX_RECORD_BYTES = 1610612736;
export const MAX_TAKES = 6;
export const AUDIO_BPS = 128000;
export const TIMESLICE_MS = 1000;

export const QUALITIES = [
  { id: "small", label: "Small file", bps: 1500000 },
  { id: "balanced", label: "Balanced", bps: 4000000 },
  { id: "high", label: "High quality", bps: 8000000 },
] as const;

export const RESOLUTIONS = [
  { id: "480", label: "480p", w: 854, h: 480 },
  { id: "720", label: "720p", w: 1280, h: 720 },
  { id: "1080", label: "1080p", w: 1920, h: 1080 },
] as const;

export const FPS_CHOICES = [15, 24, 30, 60] as const;

export const LIMITS = [
  { min: 0, label: "No limit" },
  { min: 5, label: "5 min" },
  { min: 15, label: "15 min" },
  { min: 30, label: "30 min" },
  { min: 60, label: "60 min" },
] as const;

export const VIDEO_MIME_CANDIDATES = [
  "video/webm;codecs=vp8,opus",
  "video/webm;codecs=vp9,opus",
  "video/webm;codecs=h264,opus",
  "video/webm",
  "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
  "video/mp4",
] as const;

export const AUDIO_MIME_CANDIDATES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4",
  "audio/ogg;codecs=opus",
  "audio/ogg",
] as const;

export function bitrateFor(id: string): number {
  const found = QUALITIES.find((q) => q.id === id);
  return found ? found.bps : 4000000;
}

export function resolutionFor(id: string) {
  const found = RESOLUTIONS.find((r) => r.id === id);
  return found ? found : RESOLUTIONS[1];
}

export function minutesWithinLimit(bps: number): number {
  const perMinute = ((bps + AUDIO_BPS) / 8) * 60;
  return Math.max(1, Math.floor(MAX_RECORD_BYTES / perMinute));
}

export function pickMimeType(
  candidates: readonly string[],
  supported: (mime: string) => boolean
): string {
  for (let i = 0; i < candidates.length; i += 1) {
    const m = candidates[i] ?? "";
    if (m.length > 0 && supported(m)) return m;
  }
  return "";
}

export function extensionForMime(mime: string, isVideo: boolean): string {
  const lower = mime.toLowerCase();
  if (lower.includes("mp4")) return isVideo ? "mp4" : "m4a";
  if (lower.includes("ogg")) return isVideo ? "ogv" : "ogg";
  if (lower.includes("matroska")) return "mkv";
  if (lower.includes("mpeg")) return isVideo ? "mpg" : "mp3";
  return "webm";
}

export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const two = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? h + ":" + two(m) + ":" + two(s) : two(m) + ":" + two(s);
}

export function formatBytes(bytes: number): string {
  if (!(bytes > 0)) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let i = 0;
  while (value >= 1024 && i < units.length - 1) {
    value /= 1024;
    i += 1;
  }
  const digits = i === 0 ? 0 : value >= 100 ? 0 : value >= 10 ? 1 : 2;
  return value.toFixed(digits) + " " + (units[i] ?? "B");
}

export function fileNameFor(prefix: string, ext: string, d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return (
    prefix +
    "-" +
    d.getFullYear() +
    p(d.getMonth() + 1) +
    p(d.getDate()) +
    "-" +
    p(d.getHours()) +
    p(d.getMinutes()) +
    p(d.getSeconds()) +
    "." +
    ext
  );
}

export function ensureFileName(name: string, ext: string, fallback: string): string {
  const cleaned = name.replace(/[\\\/:*?"<>]/g, "-").trim();
  const base = cleaned.length > 0 ? cleaned : fallback;
  return base.toLowerCase().endsWith("." + ext) ? base : base + "." + ext;
}

export function levelFromSamples(data: Uint8Array): number {
  let peak = 0;
  for (let i = 0; i < data.length; i += 1) {
    const v = Math.abs((data[i] ?? 128) - 128);
    if (v > peak) peak = v;
  }
  return Math.min(100, Math.round((peak / 128) * 150));
}

export function describeMediaError(name: string, what: string): string {
  switch (name) {
    case "NotAllowedError":
    case "SecurityError":
      return (
        "Nothing started. Either the " +
        what +
        " picker was closed, or permission is blocked. If you closed it, just press Start again. Otherwise allow the " +
        what +
        " for this site (padlock icon in the address bar) and retry."
      );
    case "NotFoundError":
    case "DevicesNotFoundError":
      return "No " + what + " was found on this device. Plug one in or pick another source.";
    case "NotReadableError":
    case "TrackStartError":
      return "The " + what + " is busy. Another app or browser tab may be using it. Close it and try again.";
    case "OverconstrainedError":
      return "That device or setting is not available. Choose the default device or a lower resolution.";
    case "AbortError":
      return "The browser stopped before recording began. Please try again.";
    case "NotSupportedError":
    case "TypeError":
      return "This browser cannot record that source. Try another source or a different browser.";
    default:
      return "Could not start recording" + (name.length > 0 ? " (" + name + ")" : "") + ". Please try again.";
  }
}
