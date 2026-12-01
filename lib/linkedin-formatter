/* LinkedIn post formatter engine. Pure functions, no browser APIs.
   LinkedIn posts have no real bold or italic, so styles use Unicode
   Mathematical Alphanumeric letters. Limits below are approximate. */

export const LIMIT = 3000;
export const NEAR_LIMIT = 2700;
export const HOOK_CHARS = 210;
export const HOOK_LINES = 3;
export const FIRST_LINE_WARN = 140;
export const MAX_HASHTAGS = 5;
export const STYLED_SHARE_WARN = 0.3;

export const STYLES = [
  { id: "bold", label: "Bold", upper: 0x1d400, lower: 0x1d41a, digit: 0x1d7ce },
  { id: "italic", label: "Italic", upper: 0x1d434, lower: 0x1d44e, digit: 0 },
  { id: "bolditalic", label: "Bold italic", upper: 0x1d468, lower: 0x1d482, digit: 0 },
  { id: "mono", label: "Monospace", upper: 0x1d670, lower: 0x1d68a, digit: 0x1d7f6 },
] as const;

export const LIST_MARKERS = [
  { id: "dot", label: "Bullets", mark: "\u2022" },
  { id: "arrow", label: "Arrows", mark: "\u2192" },
  { id: "check", label: "Checks", mark: "\u2705" },
  { id: "dash", label: "Dashes", mark: "-" },
  { id: "num", label: "Numbers", mark: "" },
] as const;

export const SAMPLE_POST =
  "I spent three years learning this the hard way.\n\nHere is what changed my career:\n\nBe clear about your goal\nShare one lesson per post\nAsk a question at the end\n\nWhat would you add?\n\n#linkedin #careers";

export type TextStats = {
  chars: number;
  safeChars: number;
  words: number;
  lines: number;
  paragraphs: number;
  hashtags: number;
  styled: number;
  letters: number;
};

export type TextFinding = {
  level: string;
  text: string;
};

export type Hook = {
  shown: string;
  more: boolean;
};

export type LineRange = {
  start: number;
  end: number;
};

const MARK_CLASS = /^\s*[-*\u2022\u25AA\u25BA\u2714\u2705\u2192\u27A1]\s+/;
const NUM_MARK = /^\s*\d+[.)]\s+/;

function buildReverse(): Map<string, string> {
  const map = new Map<string, string>();
  for (const s of STYLES) {
    for (let i = 0; i < 26; i++) {
      map.set(String.fromCodePoint(s.upper + i), String.fromCharCode(65 + i));
      map.set(String.fromCodePoint(s.lower + i), String.fromCharCode(97 + i));
    }
    if (s.digit > 0) {
      for (let d = 0; d < 10; d++) {
        map.set(String.fromCodePoint(s.digit + d), String.fromCharCode(48 + d));
      }
    }
  }
  map.set("\u210e", "h");
  return map;
}

const REVERSE = buildReverse();

export function normalize(text: string): string {
  return text.replace(/\r\n?/g, "\n");
}

/* Turns any styled letters back into plain ASCII letters and digits. */
export function toPlain(text: string): string {
  return Array.from(text)
    .map((ch) => REVERSE.get(ch) ?? ch)
    .join("");
}

function styleChar(
  ch: string,
  upper: number,
  lower: number,
  digit: number,
  italicH: boolean,
): string {
  const c = ch.codePointAt(0) ?? 0;
  if (c >= 65 && c <= 90) {
    return String.fromCodePoint(upper + c - 65);
  }
  if (c >= 97 && c <= 122) {
    if (italicH && c === 104) {
      return "\u210e";
    }
    return String.fromCodePoint(lower + c - 97);
  }
  if (c >= 48 && c <= 57 && digit > 0) {
    return String.fromCodePoint(digit + c - 48);
  }
  return ch;
}

/* styleId is bold, italic, bolditalic, mono or plain. */
export function applyStyle(text: string, styleId: string): string {
  const plain = toPlain(text);
  if (styleId === "plain") {
    return plain;
  }
  const s = STYLES.find((x) => x.id === styleId);
  if (s === undefined) {
    return text;
  }
  const italicH = s.id === "italic";
  return Array.from(plain)
    .map((ch) => styleChar(ch, s.upper, s.lower, s.digit, italicH))
    .join("");
}

export function countStyled(text: string): number {
  return Array.from(text).filter((ch) => REVERSE.has(ch)).length;
}

function stripMarker(line: string): string {
  return line.replace(MARK_CLASS, "").replace(NUM_MARK, "");
}

/* markerId is dot, arrow, check, dash or num. Existing markers are replaced. */
export function makeList(text: string, markerId: string): string {
  const m = LIST_MARKERS.find((x) => x.id === markerId);
  const mark = m === undefined ? "\u2022" : m.mark;
  const numbered = markerId === "num";
  let n = 0;
  return normalize(text)
    .split("\n")
    .map((line) => {
      if (line.trim() === "") {
        return line;
      }
      n += 1;
      const body = stripMarker(line).trim();
      return (numbered ? String(n) + "." : mark) + " " + body;
    })
    .join("\n");
}

export function removeList(text: string): string {
  return normalize(text)
    .split("\n")
    .map((line) => (line.trim() === "" ? line : stripMarker(line)))
    .join("\n");
}

/* One blank line between every line of text. */
export function spaceOut(text: string): string {
  return normalize(text)
    .split("\n")
    .filter((line) => line.trim() !== "")
    .join("\n\n");
}

/* Removes trailing spaces and collapses three or more line breaks into two. */
export function tidy(text: string): string {
  return normalize(text).replace(/[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n");
}

/* Grows a selection so it starts and ends on whole lines. */
export function expandToLines(text: string, start: number, end: number): LineRange {
  const s = start <= 0 ? 0 : text.lastIndexOf("\n", start - 1) + 1;
  const from = end > start && text.charAt(end - 1) === "\n" ? end - 1 : end;
  const e = text.indexOf("\n", from);
  return { start: s, end: e === -1 ? text.length : e };
}

export function getStats(raw: string): TextStats {
  const text = normalize(raw);
  const chars = Array.from(text).length;
  const styled = countStyled(text);
  const trimmed = text.trim();
  const words = trimmed === "" ? 0 : trimmed.split(/\s+/).length;
  const lines = text === "" ? 0 : text.split("\n").length;
  const paragraphs =
    trimmed === ""
      ? 0
      : trimmed.split(/\n\s*\n/).filter((p) => p.trim() !== "").length;
  const tags = text.match(/#[A-Za-z0-9_\u00C0-\uFFFF]+/g);
  const hashtags = tags === null ? 0 : tags.length;
  const plainLetters = (text.match(/[A-Za-z]/g) ?? []).length;
  return {
    chars,
    safeChars: chars + styled,
    words,
    lines,
    paragraphs,
    hashtags,
    styled,
    letters: plainLetters + styled,
  };
}

/* Approximates what is visible before the see more link. */
export function hookPreview(raw: string): Hook {
  const clean = normalize(raw).trim();
  const lines = clean.split("\n");
  const firstLines = lines.slice(0, HOOK_LINES).join("\n");
  const chars = Array.from(firstLines);
  const cut = chars.length > HOOK_CHARS;
  const shown = cut ? chars.slice(0, HOOK_CHARS).join("").trimEnd() : firstLines;
  return { shown, more: cut ? true : lines.length > HOOK_LINES };
}

/* Levels: good, warn, bad, info. */
export function analyzeText(raw: string, s: TextStats): TextFinding[] {
  const out: TextFinding[] = [];
  if (s.chars === 0) {
    return out;
  }
  const text = normalize(raw).trim();

  if (s.safeChars > LIMIT) {
    out.push({
      level: "bad",
      text:
        "The post may be over the " +
        String(LIMIT) +
        " character limit (counting styled letters twice to be safe). Shorten it before posting.",
    });
  } else if (s.chars > NEAR_LIMIT) {
    out.push({
      level: "warn",
      text: "You are close to the " + String(LIMIT) + " character limit. Leave a little room.",
    });
  } else {
    out.push({
      level: "good",
      text: "Length is within the " + String(LIMIT) + " character limit.",
    });
  }

  const firstLine = Array.from(text.split("\n").slice(0, 1).join(""));
  if (firstLine.length > FIRST_LINE_WARN) {
    out.push({
      level: "warn",
      text:
        "Your first line is long (" +
        String(firstLine.length) +
        " characters). On a phone, readers may see only part of it before the see more link. Put the hook in a short first line.",
    });
  } else {
    out.push({
      level: "good",
      text: "Your first line is short enough to be read before the see more cut.",
    });
  }

  if (s.paragraphs <= 1 && s.words > 60) {
    out.push({
      level: "warn",
      text: "The post is one large block of text. Short paragraphs with blank lines are easier to read on a phone.",
    });
  }

  if (s.hashtags > MAX_HASHTAGS) {
    out.push({
      level: "warn",
      text:
        "You have " +
        String(s.hashtags) +
        " hashtags. A few focused ones usually look cleaner than many.",
    });
  } else if (s.hashtags === 0) {
    out.push({
      level: "info",
      text: "No hashtags yet. Add two or three relevant ones at the end if you want.",
    });
  } else {
    out.push({
      level: "good",
      text: String(s.hashtags) + " hashtag(s) found. That is a sensible number.",
    });
  }

  if (s.styled > 0) {
    const share = s.letters > 0 ? s.styled / s.letters : 0;
    if (share > STYLED_SHARE_WARN) {
      out.push({
        level: "warn",
        text: "More than 30% of your letters are styled. Screen readers may read them badly and they are harder to search. Style only a heading or a few key words.",
      });
    } else {
      out.push({
        level: "info",
        text: "Styled letters are special Unicode characters, not real formatting. Use them sparingly, for example for a short heading.",
      });
    }
  }
  return out;
}
