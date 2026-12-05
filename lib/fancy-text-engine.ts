export const MAX_CHARS = 5000;
export const SAMPLE_TEXT = "Hello World";
export const EXAMPLE_TEXT = "Dream big, work hard, stay humble";

export type FancyStyle = {
  id: string;
  label: string;
  group: string;
  apply: (text: string) => string;
};

export type FancyGroup = {
  id: string;
  label: string;
};

export type FancyWrap = {
  id: string;
  label: string;
  left: string;
  right: string;
};

export const GROUPS: FancyGroup[] = [
  { id: "bold", label: "Bold & italic" },
  { id: "script", label: "Script & gothic" },
  { id: "bubble", label: "Bubbles & boxes" },
  { id: "fun", label: "Fun & flipped" },
  { id: "lines", label: "Lines & marks" },
];

function sym(code: number) {
  return String.fromCodePoint(code);
}

const NO_WRAP: FancyWrap = { id: "none", label: "None", left: "", right: "" };

export const WRAPS: FancyWrap[] = [
  NO_WRAP,
  { id: "sparkles", label: "Sparkles", left: sym(0x2728) + " ", right: " " + sym(0x2728) },
  { id: "hearts", label: "Hearts", left: sym(0x2661) + " ", right: " " + sym(0x2661) },
  { id: "stars", label: "Stars", left: sym(0x2605) + " ", right: " " + sym(0x2605) },
  { id: "flowers", label: "Flowers", left: sym(0x273f) + " ", right: " " + sym(0x273f) },
  { id: "brackets", label: "Brackets", left: sym(0x3010), right: sym(0x3011) },
  { id: "arrows", label: "Arrows", left: sym(0xbb) + " ", right: " " + sym(0xab) },
];

export function getWrap(id: string) {
  return WRAPS.find((w) => w.id === id) ?? NO_WRAP;
}

function mapText(text: string, fn: (cp: number) => number) {
  return Array.from(text)
    .map((ch) => String.fromCodePoint(fn(ch.codePointAt(0) ?? 32)))
    .join("");
}

function mathMap(upper: number, lower: number, digit: number, holes: number[]) {
  return (cp: number) => {
    for (let i = 0; i + 1 < holes.length; i += 2) {
      if (holes[i] === cp) return holes[i + 1] ?? cp;
    }
    if (cp >= 65 && cp <= 90) return upper + (cp - 65);
    if (cp >= 97 && cp <= 122) return lower + (cp - 97);
    if (digit > 0 && cp >= 48 && cp <= 57) return digit + (cp - 48);
    return cp;
  };
}

function makeMath(upper: number, lower: number, digit: number, holes: number[]) {
  const fn = mathMap(upper, lower, digit, holes);
  return (text: string) => mapText(text, fn);
}

function letterOnly(base: number) {
  return (cp: number) => {
    if (cp >= 65 && cp <= 90) return base + (cp - 65);
    if (cp >= 97 && cp <= 122) return base + (cp - 97);
    return cp;
  };
}

function circledCode(cp: number) {
  if (cp >= 65 && cp <= 90) return 0x24b6 + (cp - 65);
  if (cp >= 97 && cp <= 122) return 0x24d0 + (cp - 97);
  if (cp >= 49 && cp <= 57) return 0x2460 + (cp - 49);
  if (cp === 48) return 0x24ea;
  return cp;
}

const blackLetters = letterOnly(0x1f150);

function blackCircledCode(cp: number) {
  if (cp >= 49 && cp <= 57) return 0x2776 + (cp - 49);
  if (cp === 48) return 0x24ff;
  return blackLetters(cp);
}

function fullwidthCode(cp: number) {
  if (cp === 32) return 0x3000;
  if (cp >= 33 && cp <= 126) return cp + 0xfee0;
  return cp;
}

const SMALL_CAPS = [
  0x1d00, 0x299, 0x1d04, 0x1d05, 0x1d07, 0xa730, 0x262, 0x29c, 0x26a, 0x1d0a,
  0x1d0b, 0x29f, 0x1d0d, 0x274, 0x1d0f, 0x1d18, 0x1eb, 0x280, 0xa731, 0x1d1b,
  0x1d1c, 0x1d20, 0x1d21, 0x78, 0x28f, 0x1d22,
];

function smallCapCode(cp: number) {
  let code = cp;
  if (code >= 65 && code <= 90) code = code + 32;
  if (code >= 97 && code <= 122) return SMALL_CAPS[code - 97] ?? code;
  return code;
}

const FLIP_LETTERS = [
  0x250, 0x71, 0x254, 0x70, 0x1dd, 0x25f, 0x183, 0x265, 0x1d09, 0x27e,
  0x29e, 0x6c, 0x26f, 0x75, 0x6f, 0x64, 0x62, 0x279, 0x73, 0x287,
  0x6e, 0x28c, 0x28d, 0x78, 0x28e, 0x7a,
];

const FLIP_PAIRS = [
  33, 161, 63, 191, 46, 729, 44, 39, 39, 44, 40, 41, 41, 40, 91, 93, 93, 91,
  123, 125, 125, 123, 60, 62, 62, 60, 38, 0x214b, 95, 0x203e, 49, 0x196,
  50, 0x1105, 51, 0x190, 54, 57, 57, 54, 55, 0x3125,
];

function flipCode(cp: number) {
  let code = cp;
  if (code >= 65 && code <= 90) code = code + 32;
  if (code >= 97 && code <= 122) return FLIP_LETTERS[code - 97] ?? code;
  for (let i = 0; i + 1 < FLIP_PAIRS.length; i += 2) {
    if (FLIP_PAIRS[i] === code) return FLIP_PAIRS[i + 1] ?? code;
  }
  return code;
}

function addMark(mark: number) {
  return (text: string) =>
    Array.from(text)
      .map((ch) => (ch === " " ? ch : ch + String.fromCodePoint(mark)))
      .join("");
}

const ITALIC_HOLES = [104, 0x210e];
const SCRIPT_HOLES = [
  66, 0x212c, 69, 0x2130, 70, 0x2131, 72, 0x210b, 73, 0x2110, 76, 0x2112,
  77, 0x2133, 82, 0x211b, 101, 0x212f, 103, 0x210a, 111, 0x2134,
];
const FRAKTUR_HOLES = [67, 0x212d, 72, 0x210c, 73, 0x2111, 82, 0x211c, 90, 0x2128];
const DOUBLE_HOLES = [
  67, 0x2102, 72, 0x210d, 78, 0x2115, 80, 0x2119, 81, 0x211a, 82, 0x211d, 90, 0x2124,
];
const NO_HOLES: number[] = [];

export const STYLES: FancyStyle[] = [
  { id: "bold", label: "Bold", group: "bold", apply: makeMath(0x1d400, 0x1d41a, 0x1d7ce, NO_HOLES) },
  { id: "italic", label: "Italic", group: "bold", apply: makeMath(0x1d434, 0x1d44e, 0, ITALIC_HOLES) },
  { id: "bold-italic", label: "Bold italic", group: "bold", apply: makeMath(0x1d468, 0x1d482, 0, NO_HOLES) },
  { id: "sans", label: "Clean sans", group: "bold", apply: makeMath(0x1d5a0, 0x1d5ba, 0x1d7e2, NO_HOLES) },
  { id: "sans-bold", label: "Sans bold", group: "bold", apply: makeMath(0x1d5d4, 0x1d5ee, 0x1d7ec, NO_HOLES) },
  { id: "sans-italic", label: "Sans italic", group: "bold", apply: makeMath(0x1d608, 0x1d622, 0, NO_HOLES) },
  { id: "sans-bold-italic", label: "Sans bold italic", group: "bold", apply: makeMath(0x1d63c, 0x1d656, 0, NO_HOLES) },
  { id: "monospace", label: "Typewriter", group: "bold", apply: makeMath(0x1d670, 0x1d68a, 0x1d7f6, NO_HOLES) },
  { id: "script", label: "Cursive", group: "script", apply: makeMath(0x1d49c, 0x1d4b6, 0, SCRIPT_HOLES) },
  { id: "bold-script", label: "Bold cursive", group: "script", apply: makeMath(0x1d4d0, 0x1d4ea, 0, NO_HOLES) },
  { id: "fraktur", label: "Gothic", group: "script", apply: makeMath(0x1d504, 0x1d51e, 0, FRAKTUR_HOLES) },
  { id: "bold-fraktur", label: "Bold gothic", group: "script", apply: makeMath(0x1d56c, 0x1d586, 0, NO_HOLES) },
  { id: "double-struck", label: "Double-struck", group: "script", apply: makeMath(0x1d538, 0x1d552, 0x1d7d8, DOUBLE_HOLES) },
  { id: "circled", label: "Bubble", group: "bubble", apply: (text: string) => mapText(text, circledCode) },
  { id: "circled-black", label: "Black bubble", group: "bubble", apply: (text: string) => mapText(text, blackCircledCode) },
  { id: "squared", label: "Squares", group: "bubble", apply: (text: string) => mapText(text, letterOnly(0x1f130)) },
  { id: "squared-black", label: "Black squares", group: "bubble", apply: (text: string) => mapText(text, letterOnly(0x1f170)) },
  { id: "fullwidth", label: "Wide", group: "bubble", apply: (text: string) => mapText(text, fullwidthCode) },
  { id: "small-caps", label: "Small caps", group: "fun", apply: (text: string) => mapText(text, smallCapCode) },
  {
    id: "upside-down",
    label: "Upside down",
    group: "fun",
    apply: (text: string) =>
      Array.from(text)
        .map((ch) => String.fromCodePoint(flipCode(ch.codePointAt(0) ?? 32)))
        .reverse()
        .join(""),
  },
  {
    id: "reversed",
    label: "Reversed",
    group: "fun",
    apply: (text: string) => Array.from(text).reverse().join(""),
  },
  {
    id: "spaced",
    label: "Spaced out",
    group: "fun",
    apply: (text: string) =>
      Array.from(text)
        .map((ch) => (ch === " " ? "  " : ch))
        .join(" "),
  },
  { id: "strike", label: "Strikethrough", group: "lines", apply: addMark(0x336) },
  { id: "underline", label: "Underline", group: "lines", apply: addMark(0x332) },
  { id: "double-underline", label: "Double underline", group: "lines", apply: addMark(0x333) },
  { id: "slashed", label: "Slashed", group: "lines", apply: addMark(0x338) },
  { id: "overline", label: "Overline", group: "lines", apply: addMark(0x305) },
];

export function renderStyle(style: FancyStyle, text: string, wrapId: string) {
  const wrap = getWrap(wrapId);
  return text
    .replace(/\r/g, "")
    .split("\n")
    .map((line) => {
      if (line.trim() === "") return line;
      return wrap.left + style.apply(line) + wrap.right;
    })
    .join("\n");
}

export function buildAllText(
  styles: FancyStyle[],
  text: string,
  wrapId: string,
  withLabels: boolean
) {
  const parts = styles.map((s) => {
    const out = renderStyle(s, text, wrapId);
    return withLabels ? s.label + ":\n" + out : out;
  });
  return parts.join(withLabels ? "\n\n" : "\n");
}

export function longestLength(styles: FancyStyle[], text: string, wrapId: string) {
  let best = 0;
  for (const s of styles) {
    const len = Array.from(renderStyle(s, text, wrapId)).length;
    if (len > best) best = len;
  }
  return best;
}
