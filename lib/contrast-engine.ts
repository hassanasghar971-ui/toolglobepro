export const SETTINGS_KEY = "tgp-contrast-settings";
export const MAX_PALETTE = 200;

export type Rgb = { r: number; g: number; b: number };
export type Hsl = { h: number; s: number; l: number };
export type Parsed = { ok: boolean; rgb: Rgb; error: string };
export type Check = { label: string; need: number; pass: boolean };
export type Evaluation = {
  ratio: number;
  shown: string;
  checks: Check[];
  verdict: string;
};
export type PaletteRow = {
  input: string;
  hex: string;
  ratio: string;
  aa: boolean;
  aaLarge: boolean;
  aaa: boolean;
  error: string;
};
export type ExamplePair = { label: string; fg: string; bg: string };

export const EXAMPLE_PAIRS: ExamplePair[] = [
  { label: "Passes AAA", fg: "#1a1a1a", bg: "#ffffff" },
  { label: "Borderline AA", fg: "#767676", bg: "#ffffff" },
  { label: "Fails", fg: "#999999", bg: "#ffffff" },
  { label: "White on blue", fg: "#ffffff", bg: "#1a73e8" },
  { label: "Dark mode", fg: "#e5e7eb", bg: "#111827" },
];

export const EXAMPLE_PALETTE = [
  "#1a73e8",
  "#767676",
  "#999999",
  "rgb(200, 30, 30)",
  "navy",
].join("\n");

const BLACK: Rgb = { r: 0, g: 0, b: 0 };

const NAMED_LIST: { name: string; hex: string }[] = [
  { name: "black", hex: "#000000" },
  { name: "white", hex: "#ffffff" },
  { name: "red", hex: "#ff0000" },
  { name: "green", hex: "#008000" },
  { name: "blue", hex: "#0000ff" },
  { name: "yellow", hex: "#ffff00" },
  { name: "orange", hex: "#ffa500" },
  { name: "purple", hex: "#800080" },
  { name: "gray", hex: "#808080" },
  { name: "grey", hex: "#808080" },
  { name: "navy", hex: "#000080" },
  { name: "teal", hex: "#008080" },
  { name: "maroon", hex: "#800000" },
  { name: "olive", hex: "#808000" },
  { name: "silver", hex: "#c0c0c0" },
  { name: "aqua", hex: "#00ffff" },
  { name: "fuchsia", hex: "#ff00ff" },
  { name: "lime", hex: "#00ff00" },
  { name: "pink", hex: "#ffc0cb" },
  { name: "brown", hex: "#a52a2a" },
];

function fail(error: string): Parsed {
  return { ok: false, rgb: BLACK, error };
}

function good(rgb: Rgb): Parsed {
  return { ok: true, rgb, error: "" };
}

function clamp255(n: number): number {
  return Math.min(255, Math.max(0, Math.round(n)));
}

export function hslToRgb(h: number, s: number, l: number): Rgb {
  const hue = ((h % 360) + 360) % 360;
  const sat = s / 100;
  const lig = l / 100;
  const k = (n: number) => (n + hue / 30) % 12;
  const a = sat * Math.min(lig, 1 - lig);
  const f = (n: number) =>
    lig - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return {
    r: clamp255(f(0) * 255),
    g: clamp255(f(8) * 255),
    b: clamp255(f(4) * 255),
  };
}

export function rgbToHsl(rgb: Rgb): Hsl {
  const r = rgb.r / 255;
  const g = rgb.g / 255;
  const b = rgb.b / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  let h = 0;
  let s = 0;
  if (d !== 0) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) {
      h = ((g - b) / d) % 6;
    } else if (max === g) {
      h = (b - r) / d + 2;
    } else {
      h = (r - g) / d + 4;
    }
    h = h * 60;
    if (h < 0) {
      h = h + 360;
    }
  }
  return { h, s: s * 100, l: l * 100 };
}

export function parseColor(input: string): Parsed {
  const v = input.trim().toLowerCase();
  if (v === "") {
    return fail("Enter a colour, for example #1a73e8.");
  }

  const hit = NAMED_LIST.find((n) => n.name === v);
  if (hit) {
    return parseColor(hit.hex);
  }

  const hexMatch = /^#?([0-9a-f]{3,8})$/.exec(v);
  if (hexMatch) {
    const h = hexMatch[1] ?? "";
    if (h.length === 4 || h.length === 8) {
      return fail("Transparent colours are not supported. Use a solid colour such as #1a73e8.");
    }
    if (h.length === 3) {
      const r = parseInt(h.charAt(0) + h.charAt(0), 16);
      const g = parseInt(h.charAt(1) + h.charAt(1), 16);
      const b = parseInt(h.charAt(2) + h.charAt(2), 16);
      return good({ r, g, b });
    }
    if (h.length === 6) {
      const r = parseInt(h.slice(0, 2), 16);
      const g = parseInt(h.slice(2, 4), 16);
      const b = parseInt(h.slice(4, 6), 16);
      return good({ r, g, b });
    }
    return fail("A hex colour has 3 or 6 digits, for example #1a73e8.");
  }

  if (v.startsWith("rgba(")) {
    return fail("Transparent colours are not supported. Use rgb() with solid values.");
  }
  if (v.startsWith("hsla(")) {
    return fail("Transparent colours are not supported. Use hsl() with solid values.");
  }

  const rgbMatch =
    /^rgb\(\s*(\d{1,3}(?:\.\d+)?)[\s,]+(\d{1,3}(?:\.\d+)?)[\s,]+(\d{1,3}(?:\.\d+)?)\s*\)$/.exec(v);
  if (rgbMatch) {
    const r = Number(rgbMatch[1] ?? "0");
    const g = Number(rgbMatch[2] ?? "0");
    const b = Number(rgbMatch[3] ?? "0");
    if (r > 255 || g > 255 || b > 255) {
      return fail("RGB values must be between 0 and 255.");
    }
    return good({ r: clamp255(r), g: clamp255(g), b: clamp255(b) });
  }

  const hslMatch =
    /^hsl\(\s*(-?\d+(?:\.\d+)?)(?:deg)?[\s,]+(\d+(?:\.\d+)?)%[\s,]+(\d+(?:\.\d+)?)%\s*\)$/.exec(v);
  if (hslMatch) {
    const h = Number(hslMatch[1] ?? "0");
    const s = Number(hslMatch[2] ?? "0");
    const l = Number(hslMatch[3] ?? "0");
    if (s > 100 || l > 100) {
      return fail("Saturation and lightness must be between 0% and 100%.");
    }
    return good(hslToRgb(h, s, l));
  }

  return fail(
    "Not recognised. Use hex like #1a73e8, rgb(26, 115, 232), hsl(217, 80%, 51%) or a basic name like navy.",
  );
}

function h2(n: number): string {
  const s = clamp255(n).toString(16);
  return s.length === 1 ? "0" + s : s;
}

export function toHex(rgb: Rgb): string {
  return "#" + h2(rgb.r) + h2(rgb.g) + h2(rgb.b);
}

export function toRgbString(rgb: Rgb): string {
  return "rgb(" + rgb.r + ", " + rgb.g + ", " + rgb.b + ")";
}

export function toHslString(rgb: Rgb): string {
  const c = rgbToHsl(rgb);
  return "hsl(" + Math.round(c.h) + ", " + Math.round(c.s) + "%, " + Math.round(c.l) + "%)";
}

function channel(v: number): number {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

export function luminance(rgb: Rgb): number {
  return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b);
}

export function contrastRatio(a: Rgb, b: Rgb): number {
  const la = luminance(a);
  const lb = luminance(b);
  const hi = Math.max(la, lb);
  const lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}

export function formatRatio(ratio: number): string {
  const rounded = Math.round(ratio * 100) / 100;
  const marks = [3, 4.5, 7];
  let shown = rounded;
  for (const m of marks) {
    if (rounded >= m && ratio < m) {
      shown = Math.floor(ratio * 100) / 100;
    }
  }
  return shown.toFixed(2);
}

export function evaluate(fg: Rgb, bg: Rgb): Evaluation {
  const ratio = contrastRatio(fg, bg);
  const checks: Check[] = [
    { label: "AA normal text", need: 4.5, pass: ratio >= 4.5 },
    { label: "AA large text", need: 3, pass: ratio >= 3 },
    { label: "AAA normal text", need: 7, pass: ratio >= 7 },
    { label: "AAA large text", need: 4.5, pass: ratio >= 4.5 },
    { label: "UI components and graphics", need: 3, pass: ratio >= 3 },
  ];
  let verdict = "Fails WCAG for text. Try a darker or lighter colour.";
  if (ratio >= 7) {
    verdict = "Excellent. Passes AAA for normal text.";
  } else if (ratio >= 4.5) {
    verdict = "Good. Passes AA for normal text.";
  } else if (ratio >= 3) {
    verdict = "Only large text and UI parts pass.";
  }
  return { ratio, shown: formatRatio(ratio), checks, verdict };
}

export function suggestForeground(fg: Rgb, bg: Rgb, target: number): string {
  const hsl = rgbToHsl(fg);
  let best = "";
  let bestStep = 1000;
  const directions = [-1, 1];
  for (const dir of directions) {
    for (let step = 1; step <= 100; step += 1) {
      const l = hsl.l + dir * step;
      if (l < 0) {
        break;
      }
      if (l > 100) {
        break;
      }
      const candidate = hslToRgb(hsl.h, hsl.s, l);
      if (contrastRatio(candidate, bg) >= target) {
        if (step < bestStep) {
          bestStep = step;
          best = toHex(candidate);
        }
        break;
      }
    }
  }
  return best;
}

export function checkPalette(text: string, bg: Rgb): PaletteRow[] {
  const rows: PaletteRow[] = [];
  for (const line of text.split(/\r?\n/)) {
    const t = line.trim();
    if (t === "") {
      continue;
    }
    if (rows.length >= MAX_PALETTE) {
      break;
    }
    const p = parseColor(t);
    if (!p.ok) {
      rows.push({
        input: t,
        hex: "",
        ratio: "",
        aa: false,
        aaLarge: false,
        aaa: false,
        error: p.error,
      });
      continue;
    }
    const r = contrastRatio(p.rgb, bg);
    rows.push({
      input: t,
      hex: toHex(p.rgb),
      ratio: formatRatio(r),
      aa: r >= 4.5,
      aaLarge: r >= 3,
      aaa: r >= 7,
      error: "",
    });
  }
  return rows;
}

export function toReport(fgHex: string, bgHex: string, ev: Evaluation): string {
  const lines = [
    "WCAG colour contrast report",
    "Text colour: " + fgHex,
    "Background colour: " + bgHex,
    "Contrast ratio: " + ev.shown + ":1",
    "",
  ];
  for (const c of ev.checks) {
    lines.push(c.label + " (needs " + String(c.need) + ":1): " + (c.pass ? "Pass" : "Fail"));
  }
  lines.push("");
  lines.push("Calculated with the WCAG 2.x relative luminance formula.");
  return lines.join("\n");
}

export function toCss(fgHex: string, bgHex: string, ev: Evaluation): string {
  return [
    "/* Contrast ratio " + ev.shown + ":1 */",
    ".element {",
    "  color: " + fgHex + ";",
    "  background-color: " + bgHex + ";",
    "}",
  ].join("\n");
}

export function toJson(fgHex: string, bgHex: string, ev: Evaluation): string {
  return JSON.stringify(
    {
      foreground: fgHex,
      background: bgHex,
      contrastRatio: ev.shown,
      checks: ev.checks.map((c) => ({ label: c.label, minimumRatio: c.need, pass: c.pass })),
    },
    null,
    2,
  );
}

function tsvCell(value: string): string {
  return value.replace(/[\t\r\n]+/g, " ");
}

function csvCell(value: string): string {
  return /[",\r\n]/.test(value) ? '"' + value.replace(/"/g, '""') + '"' : value;
}

function yesNo(v: boolean): string {
  return v ? "Yes" : "No";
}

const PALETTE_HEADER = [
  "Colour",
  "Hex",
  "Background",
  "Contrast ratio",
  "AA normal text",
  "AA large text",
  "AAA normal text",
];

function paletteCells(r: PaletteRow, bgHex: string): string[] {
  return [r.input, r.hex, bgHex, r.ratio, yesNo(r.aa), yesNo(r.aaLarge), yesNo(r.aaa)];
}

export function toPaletteTsv(rows: PaletteRow[], bgHex: string): string {
  const lines = [PALETTE_HEADER.join("\t")];
  for (const r of rows.filter((x) => x.error === "")) {
    lines.push(paletteCells(r, bgHex).map(tsvCell).join("\t"));
  }
  return lines.join("\n");
}

export function toPaletteCsv(rows: PaletteRow[], bgHex: string): string {
  const lines = [PALETTE_HEADER.map(csvCell).join(",")];
  for (const r of rows.filter((x) => x.error === "")) {
    lines.push(paletteCells(r, bgHex).map(csvCell).join(","));
  }
  return lines.join("\r\n");
}
