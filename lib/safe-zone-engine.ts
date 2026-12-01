/* Safe zone engine for vertical short-form video (9:16, 1080x1920).
   The pixel numbers are approximate guides based on common app layouts.
   Apps change their interface, so edit the PLATFORMS array to update them. */

export const REF_W = 1080;
export const REF_H = 1920;
export const SIDE_MARGIN = 48;
export const MAX_BYTES = 600 * 1024 * 1024;
export const TARGET_RATIO = 9 / 16;
export const SHORTS_MAX_SECONDS = 180;

export const VIEWS = [
  { id: "all", label: "Safest (all three)" },
  { id: "tiktok", label: "TikTok" },
  { id: "shorts", label: "YouTube Shorts" },
  { id: "reels", label: "Instagram Reels" },
] as const;

export const PLATFORMS = [
  {
    id: "tiktok",
    name: "TikTok",
    topH: 150,
    bottomH: 480,
    rightW: 140,
    rightFromY: 780,
    topLabel: "TikTok top tabs",
    bottomLabel: "TikTok caption, sound, username",
    rightLabel: "Like, comment, share",
  },
  {
    id: "shorts",
    name: "YouTube Shorts",
    topH: 220,
    bottomH: 400,
    rightW: 130,
    rightFromY: 860,
    topLabel: "Shorts top bar",
    bottomLabel: "Shorts title, channel, subscribe",
    rightLabel: "Like, comment, share, remix",
  },
  {
    id: "reels",
    name: "Instagram Reels",
    topH: 250,
    bottomH: 450,
    rightW: 120,
    rightFromY: 900,
    topLabel: "Reels top bar",
    bottomLabel: "Reels caption and audio",
    rightLabel: "Like, comment, share",
  },
] as const;

export type Zones = {
  topH: number;
  bottomH: number;
  rightW: number;
  rightFromY: number;
  side: number;
  topLabel: string;
  bottomLabel: string;
  rightLabel: string;
};

export type Rect = {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  vertical: boolean;
};

export type Finding = {
  level: string;
  text: string;
};

export type MediaInfo = {
  url: string;
  kind: string;
  name: string;
  width: number;
  height: number;
  duration: number;
  size: number;
};

export const EMPTY_MEDIA: MediaInfo = {
  url: "",
  kind: "none",
  name: "",
  width: 0,
  height: 0,
  duration: 0,
  size: 0,
};

export function combinedZones(): Zones {
  return {
    topH: Math.max(...PLATFORMS.map((p) => p.topH)),
    bottomH: Math.max(...PLATFORMS.map((p) => p.bottomH)),
    rightW: Math.max(...PLATFORMS.map((p) => p.rightW)),
    rightFromY: Math.min(...PLATFORMS.map((p) => p.rightFromY)),
    side: SIDE_MARGIN,
    topLabel: "Avoid: top bar of any app",
    bottomLabel: "Avoid: caption and sound area",
    rightLabel: "Avoid: buttons",
  };
}

export function getZones(view: string): Zones {
  if (view === "all") {
    return combinedZones();
  }
  const p = PLATFORMS.find((x) => x.id === view);
  if (p === undefined) {
    return combinedZones();
  }
  return {
    topH: p.topH,
    bottomH: p.bottomH,
    rightW: p.rightW,
    rightFromY: p.rightFromY,
    side: SIDE_MARGIN,
    topLabel: p.topLabel,
    bottomLabel: p.bottomLabel,
    rightLabel: p.rightLabel,
  };
}

export function unsafeRects(z: Zones): Rect[] {
  return [
    { x: 0, y: 0, w: REF_W, h: z.topH, label: z.topLabel, vertical: false },
    {
      x: 0,
      y: REF_H - z.bottomH,
      w: REF_W,
      h: z.bottomH,
      label: z.bottomLabel,
      vertical: false,
    },
    {
      x: REF_W - z.rightW,
      y: z.rightFromY,
      w: z.rightW,
      h: REF_H - z.bottomH - z.rightFromY,
      label: z.rightLabel,
      vertical: true,
    },
  ];
}

export function safeRect(z: Zones): Rect {
  return {
    x: z.side,
    y: z.topH,
    w: REF_W - z.side - z.rightW,
    h: REF_H - z.topH - z.bottomH,
    label: "Safe area",
    vertical: false,
  };
}

/* Draws the red unsafe zones and the green safe box on a 1080x1920 canvas. */
export function drawOverlay(
  ctx: CanvasRenderingContext2D,
  z: Zones,
  showLabels: boolean,
  showSafe: boolean,
): void {
  const rects = unsafeRects(z);
  ctx.fillStyle = "rgba(239,68,68,0.38)";
  for (const r of rects) {
    ctx.fillRect(r.x, r.y, r.w, r.h);
  }
  if (showLabels) {
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 34px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const r of rects) {
      if (r.vertical) {
        ctx.save();
        ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
        ctx.rotate(Math.PI / 2);
        ctx.fillText(r.label, 0, 0);
        ctx.restore();
      } else {
        ctx.fillText(r.label, r.x + r.w / 2, r.y + r.h / 2);
      }
    }
  }
  if (showSafe) {
    const s = safeRect(z);
    ctx.strokeStyle = "#34d399";
    ctx.lineWidth = 6;
    ctx.setLineDash([28, 18]);
    ctx.strokeRect(s.x, s.y, s.w, s.h);
    ctx.setLineDash([]);
  }
}

/* Draws an image or video frame into the 1080x1920 canvas. fit is "cover" or "contain". */
export function drawMedia(
  ctx: CanvasRenderingContext2D,
  src: CanvasImageSource,
  sw: number,
  sh: number,
  fit: string,
): void {
  if (sw <= 0) {
    return;
  }
  if (sh <= 0) {
    return;
  }
  const scale =
    fit === "contain" ? Math.min(REF_W / sw, REF_H / sh) : Math.max(REF_W / sw, REF_H / sh);
  const dw = sw * scale;
  const dh = sh * scale;
  ctx.drawImage(src, (REF_W - dw) / 2, (REF_H - dh) / 2, dw, dh);
}

export function formatBytes(n: number): string {
  if (n < 1024) {
    return String(n) + " B";
  }
  if (n < 1024 * 1024) {
    return (n / 1024).toFixed(1) + " KB";
  }
  if (n < 1024 * 1024 * 1024) {
    return (n / (1024 * 1024)).toFixed(1) + " MB";
  }
  return (n / (1024 * 1024 * 1024)).toFixed(2) + " GB";
}

export function formatDuration(sec: number): string {
  const total = Math.round(sec);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return String(m) + ":" + (s < 10 ? "0" : "") + String(s);
}

/* Checks aspect ratio, resolution and (for video) length. Levels: good, warn, bad, info. */
export function analyzeMedia(m: MediaInfo): Finding[] {
  const out: Finding[] = [];
  if (m.kind === "none") {
    return out;
  }
  if (m.width <= 0) {
    return out;
  }
  if (m.height <= 0) {
    return out;
  }

  const ratio = m.width / m.height;
  const diff = Math.abs(ratio - TARGET_RATIO) / TARGET_RATIO;
  const size = String(m.width) + " x " + String(m.height) + " px";

  if (diff < 0.02) {
    out.push({
      level: "good",
      text: "Aspect ratio is 9:16 (" + size + "). It fills the whole vertical screen.",
    });
  } else if (ratio > 1.05) {
    out.push({
      level: "bad",
      text:
        "This is a landscape file (" +
        size +
        "). On Shorts, TikTok and Reels it will show with big black bars or lose most of the picture. Re-export it vertically at 1080 x 1920.",
    });
  } else if (ratio > TARGET_RATIO) {
    const crop = Math.round((1 - TARGET_RATIO / ratio) * 100);
    out.push({
      level: "warn",
      text:
        "Your file (" +
        size +
        ") is wider than 9:16. If the app fills the screen, about " +
        String(crop) +
        "% of the width is cropped. If it fits the file inside, you get bars at the top and bottom.",
    });
  } else {
    const crop = Math.round((1 - ratio / TARGET_RATIO) * 100);
    out.push({
      level: "warn",
      text:
        "Your file (" +
        size +
        ") is taller than 9:16. About " +
        String(crop) +
        "% of the height may be cropped when the app fills the screen.",
    });
  }

  const shortSide = Math.min(m.width, m.height);
  if (shortSide >= 1080) {
    out.push({
      level: "good",
      text: "Resolution is at least 1080 px on the short side, which is the usual recommendation.",
    });
  } else if (shortSide >= 720) {
    out.push({
      level: "warn",
      text: "The short side is under 1080 px. It will upload, but it can look softer than a 1080 x 1920 file.",
    });
  } else {
    out.push({
      level: "bad",
      text: "The short side is under 720 px. Expect a blurry result after the app re-compresses it.",
    });
  }

  if (m.kind === "video") {
    if (Number.isFinite(m.duration)) {
      if (m.duration > 0) {
        if (m.duration <= SHORTS_MAX_SECONDS) {
          out.push({
            level: "good",
            text:
              "Length is " +
              formatDuration(m.duration) +
              ". That is within the 3 minute limit YouTube Shorts currently uses.",
          });
        } else {
          out.push({
            level: "warn",
            text:
              "Length is " +
              formatDuration(m.duration) +
              ". YouTube Shorts currently allows up to 3 minutes, so this may be treated as a normal video. Check the current limit on each app.",
          });
        }
      }
    }
  }

  out.push({
    level: "info",
    text: "Keep faces, captions and logos inside the green box. Background and motion can run under the red zones.",
  });
  return out;
}
