export type Rgb = { r: number; g: number; b: number };
export type PaletteColor = { r: number; g: number; b: number; share: number };

export const MAX_FILE_BYTES = 50 * 1024 * 1024;
export const MAX_PIXELS = 100000000;
export const WORK_SIDE = 2400;
export const MAX_SAVED = 60;
export const PALETTE_SIZES = [3, 4, 5, 6, 8, 10, 12];
export const SAMPLE_SIZES = [1, 3, 5, 9];
export const EXPORT_FORMATS = ["hex", "css", "tailwind", "json"];
export const FORMAT_LABELS = [
  { key: "hex", label: "HEX list" },
  { key: "css", label: "CSS variables" },
  { key: "tailwind", label: "Tailwind theme" },
  { key: "json", label: "JSON" },
];
export const IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/bmp",
  "image/avif",
];

const NAMED = [
  { name: "Black", hex: "#000000" },
  { name: "White", hex: "#FFFFFF" },
  { name: "Gray", hex: "#808080" },
  { name: "Silver", hex: "#C0C0C0" },
  { name: "Dim Gray", hex: "#696969" },
  { name: "Light Gray", hex: "#D3D3D3" },
  { name: "Slate Gray", hex: "#708090" },
  { name: "Red", hex: "#FF0000" },
  { name: "Dark Red", hex: "#8B0000" },
  { name: "Maroon", hex: "#800000" },
  { name: "Crimson", hex: "#DC143C" },
  { name: "Tomato", hex: "#FF6347" },
  { name: "Coral", hex: "#FF7F50" },
  { name: "Salmon", hex: "#FA8072" },
  { name: "Pink", hex: "#FFC0CB" },
  { name: "Hot Pink", hex: "#FF69B4" },
  { name: "Deep Pink", hex: "#FF1493" },
  { name: "Orange", hex: "#FFA500" },
  { name: "Dark Orange", hex: "#FF8C00" },
  { name: "Gold", hex: "#FFD700" },
  { name: "Yellow", hex: "#FFFF00" },
  { name: "Khaki", hex: "#F0E68C" },
  { name: "Wheat", hex: "#F5DEB3" },
  { name: "Beige", hex: "#F5F5DC" },
  { name: "Ivory", hex: "#FFFFF0" },
  { name: "Tan", hex: "#D2B48C" },
  { name: "Peru", hex: "#CD853F" },
  { name: "Chocolate", hex: "#D2691E" },
  { name: "Sienna", hex: "#A0522D" },
  { name: "Brown", hex: "#A52A2A" },
  { name: "Olive", hex: "#808000" },
  { name: "Lime", hex: "#00FF00" },
  { name: "Lime Green", hex: "#32CD32" },
  { name: "Green", hex: "#008000" },
  { name: "Forest Green", hex: "#228B22" },
  { name: "Sea Green", hex: "#2E8B57" },
  { name: "Teal", hex: "#008080" },
  { name: "Aqua", hex: "#00FFFF" },
  { name: "Turquoise", hex: "#40E0D0" },
  { name: "Sky Blue", hex: "#87CEEB" },
  { name: "Light Blue", hex: "#ADD8E6" },
  { name: "Steel Blue", hex: "#4682B4" },
  { name: "Dodger Blue", hex: "#1E90FF" },
  { name: "Royal Blue", hex: "#4169E1" },
  { name: "Blue", hex: "#0000FF" },
  { name: "Navy", hex: "#000080" },
  { name: "Midnight Blue", hex: "#191970" },
  { name: "Indigo", hex: "#4B0082" },
  { name: "Purple", hex: "#800080" },
  { name: "Orchid", hex: "#DA70D6" },
  { name: "Violet", hex: "#EE82EE" },
  { name: "Magenta", hex: "#FF00FF" },
  { name: "Lavender", hex: "#E6E6FA" },
];

export function clamp255(n: number) {
  return Math.min(255, Math.max(0, Math.round(n)));
}

function hex2(n: number) {
  return clamp255(n).toString(16).padStart(2, "0");
}

export function rgbToHex(r: number, g: number, b: number) {
  return ("#" + hex2(r) + hex2(g) + hex2(b)).toUpperCase();
}

export function parseHex(text: string) {
  let t = text.trim().replace(/^#/, "");
  if (t.length === 3) {
    t = t
      .split("")
      .map((c) => c + c)
      .join("");
  }
  if (!/^[0-9a-fA-F]{6}$/.test(t)) return null;
  return {
    r: parseInt(t.slice(0, 2), 16),
    g: parseInt(t.slice(2, 4), 16),
    b: parseInt(t.slice(4, 6), 16),
  };
}

export function rgbToHsl(r: number, g: number, b: number) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  let h = 0;
  let s = 0;
  if (d !== 0) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === rn) {
      h = (gn - bn) / d + (gn < bn ? 6 : 0);
    } else if (max === gn) {
      h = (bn - rn) / d + 2;
    } else {
      h = (rn - gn) / d + 4;
    }
    h = h * 60;
  }
  return {
    h: Math.round(h) % 360,
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export function rgbToCmyk(r: number, g: number, b: number) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const k = 1 - Math.max(rn, gn, bn);
  if (k >= 1) return { c: 0, m: 0, y: 0, k: 100 };
  return {
    c: Math.round(((1 - rn - k) / (1 - k)) * 100),
    m: Math.round(((1 - gn - k) / (1 - k)) * 100),
    y: Math.round(((1 - bn - k) / (1 - k)) * 100),
    k: Math.round(k * 100),
  };
}

export function formatRgb(r: number, g: number, b: number) {
  return "rgb(" + clamp255(r) + ", " + clamp255(g) + ", " + clamp255(b) + ")";
}

export function formatHsl(h: number, s: number, l: number) {
  return "hsl(" + h + ", " + s + "%, " + l + "%)";
}

export function formatCmyk(c: number, m: number, y: number, k: number) {
  return "cmyk(" + c + "%, " + m + "%, " + y + "%, " + k + "%)";
}

function lin(c: number) {
  const v = c / 255;
  return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

export function luminance(r: number, g: number, b: number) {
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export function contrastRatio(a: Rgb, b: Rgb) {
  const la = luminance(a.r, a.g, a.b);
  const lb = luminance(b.r, b.g, b.b);
  const hi = Math.max(la, lb);
  const lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}

export function readableText(r: number, g: number, b: number) {
  const c = { r: r, g: g, b: b };
  const onBlack = contrastRatio(c, { r: 0, g: 0, b: 0 });
  const onWhite = contrastRatio(c, { r: 255, g: 255, b: 255 });
  return onBlack >= onWhite ? "#000000" : "#FFFFFF";
}

export function ratioLabel(n: number) {
  return (Math.round(n * 100) / 100).toFixed(2) + ":1";
}

export function contrastLabel(n: number) {
  if (n >= 7) return "AAA, passes";
  if (n >= 4.5) return "AA, passes";
  if (n >= 3) return "Large text only";
  return "Fails";
}

export function nearestName(r: number, g: number, b: number) {
  let best = "Gray";
  let bestDist = Number.MAX_VALUE;
  for (const n of NAMED) {
    const rgb = parseHex(n.hex);
    if (!rgb) continue;
    const rm = (r + rgb.r) / 2;
    const dr = r - rgb.r;
    const dg = g - rgb.g;
    const db = b - rgb.b;
    const dist =
      (2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db;
    if (dist < bestDist) {
      bestDist = dist;
      best = n.name;
    }
  }
  return best;
}

export function guessImageType(name: string, type: string) {
  if (type === "image/jpg") return "image/jpeg";
  if (IMAGE_TYPES.includes(type)) return type;
  const ext = (name.toLowerCase().split(".").pop() ?? "").trim();
  if (ext === "jpg") return "image/jpeg";
  if (ext === "jpeg") return "image/jpeg";
  if (ext === "png") return "image/png";
  if (ext === "webp") return "image/webp";
  if (ext === "gif") return "image/gif";
  if (ext === "bmp") return "image/bmp";
  if (ext === "avif") return "image/avif";
  return "";
}

export function formatBytes(n: number) {
  if (n < 1024) return n + " B";
  if (n < 1024 * 1024) return (n / 1024).toFixed(0) + " KB";
  return (n / (1024 * 1024)).toFixed(2) + " MB";
}

function at(list: number[], i: number) {
  return list[i] ?? 0;
}

function boxRange(box: number[], R: number[], G: number[], B: number[]) {
  let rMin = 255;
  let rMax = 0;
  let gMin = 255;
  let gMax = 0;
  let bMin = 255;
  let bMax = 0;
  for (const i of box) {
    const r = at(R, i);
    const g = at(G, i);
    const b = at(B, i);
    if (r < rMin) rMin = r;
    if (r > rMax) rMax = r;
    if (g < gMin) gMin = g;
    if (g > gMax) gMax = g;
    if (b < bMin) bMin = b;
    if (b > bMax) bMax = b;
  }
  const rr = rMax - rMin;
  const gr = gMax - gMin;
  const br = bMax - bMin;
  const max = Math.max(rr, gr, br);
  const channel = max === rr ? 0 : max === gr ? 1 : 2;
  return { max: max, channel: channel };
}

export function extractPalette(data: Uint8ClampedArray, count: number) {
  const R = [] as number[];
  const G = [] as number[];
  const B = [] as number[];
  for (let i = 0; i + 3 < data.length; i += 4) {
    const a = data[i + 3] ?? 255;
    if (a < 128) continue;
    R.push(data[i] ?? 0);
    G.push(data[i + 1] ?? 0);
    B.push(data[i + 2] ?? 0);
  }
  const total = R.length;
  if (total === 0) return [] as PaletteColor[];
  const want = Math.max(1, Math.min(count, 16));
  const all = [] as number[];
  for (let i = 0; i < total; i += 1) all.push(i);
  const boxes = [all];
  while (boxes.length < want) {
    let pick = -1;
    let best = 0;
    for (let k = 0; k < boxes.length; k += 1) {
      const box = boxes[k] ?? [];
      if (box.length < 2) continue;
      const range = boxRange(box, R, G, B);
      const score = range.max * box.length;
      if (range.max > 0 && score > best) {
        best = score;
        pick = k;
      }
    }
    if (pick < 0) break;
    const target = boxes[pick] ?? [];
    const range = boxRange(target, R, G, B);
    const list = range.channel === 0 ? R : range.channel === 1 ? G : B;
    target.sort((x, y) => at(list, x) - at(list, y));
    const mid = Math.floor(target.length / 2);
    boxes.splice(pick, 1, target.slice(0, mid), target.slice(mid));
  }
  const out = [] as PaletteColor[];
  for (const box of boxes) {
    if (box.length === 0) continue;
    let sr = 0;
    let sg = 0;
    let sb = 0;
    for (const i of box) {
      sr += at(R, i);
      sg += at(G, i);
      sb += at(B, i);
    }
    out.push({
      r: clamp255(sr / box.length),
      g: clamp255(sg / box.length),
      b: clamp255(sb / box.length),
      share: box.length / total,
    });
  }
  out.sort((x, y) => y.share - x.share);
  return out;
}

export function formatPalette(colors: Rgb[], format: string) {
  const hexes = colors.map((c) => rgbToHex(c.r, c.g, c.b));
  if (format === "css") {
    return (
      ":root {\n" +
      hexes
        .map((h, i) => "  --color-" + (i + 1) + ": " + h.toLowerCase() + ";")
        .join("\n") +
      "\n}"
    );
  }
  if (format === "tailwind") {
    return (
      "@theme {\n" +
      hexes
        .map(
          (h, i) => "  --color-palette-" + (i + 1) + ": " + h.toLowerCase() + ";",
        )
        .join("\n") +
      "\n}"
    );
  }
  if (format === "json") {
    return JSON.stringify(
      colors.map((c) => {
        const hsl = rgbToHsl(c.r, c.g, c.b);
        return {
          hex: rgbToHex(c.r, c.g, c.b),
          rgb: formatRgb(c.r, c.g, c.b),
          hsl: formatHsl(hsl.h, hsl.s, hsl.l),
        };
      }),
      null,
      2,
    );
  }
  return hexes.join("\n");
}

export function exportExtension(format: string) {
  if (format === "css") return "css";
  if (format === "tailwind") return "css";
  if (format === "json") return "json";
  return "txt";
}
