export const SETTINGS_KEY = "tgp-text-encode-settings";
export const MAX_CHARS = 200000;
export const MAX_FILE_BYTES = 1000000;
export const MAX_PLAY_CHARS = 600;
export const EXAMPLE_TEXT = "Hello World";
export const SPEEDS = [10, 15, 20];

export type FormatInfo = { id: string; label: string };
export type SeparatorInfo = { id: string; label: string };
export type Options = {
  format: string;
  decode: boolean;
  separator: string;
  prefix: boolean;
  upper: boolean;
};
export type Result = { output: string; error: string; warning: string; count: number };
export type Beep = { start: number; length: number };
export type Schedule = { beeps: Beep[]; total: number };

export const FORMATS: FormatInfo[] = [
  { id: "binary", label: "Binary" },
  { id: "hex", label: "Hex" },
  { id: "decimal", label: "Decimal" },
  { id: "octal", label: "Octal" },
  { id: "morse", label: "Morse code" },
];

export const SEPARATORS: SeparatorInfo[] = [
  { id: "space", label: "Space" },
  { id: "comma", label: "Comma" },
  { id: "newline", label: "New line" },
  { id: "none", label: "None" },
];

export const EMPTY_RESULT: Result = { output: "", error: "", warning: "", count: 0 };

export function formatLabel(id: string): string {
  const hit = FORMATS.find((f) => f.id === id);
  return hit ? hit.label : id;
}

function fail(error: string): Result {
  return { output: "", error, warning: "", count: 0 };
}

function separatorText(id: string): string {
  if (id === "comma") {
    return ", ";
  }
  if (id === "newline") {
    return "\n";
  }
  if (id === "none") {
    return "";
  }
  return " ";
}

function byteText(b: number, o: Options): string {
  if (o.format === "binary") {
    return b.toString(2).padStart(8, "0");
  }
  if (o.format === "hex") {
    const h = b.toString(16).padStart(2, "0");
    return (o.prefix ? "0x" : "") + (o.upper ? h.toUpperCase() : h);
  }
  if (o.format === "octal") {
    return b.toString(8).padStart(3, "0");
  }
  return String(b);
}

function bytesEncode(text: string, o: Options): Result {
  const bytes = Array.from(new TextEncoder().encode(text));
  const parts = bytes.map((b) => byteText(b, o));
  return {
    output: parts.join(separatorText(o.separator)),
    error: "",
    warning: "",
    count: bytes.length,
  };
}

function widthFor(format: string): number {
  if (format === "binary") {
    return 8;
  }
  if (format === "hex") {
    return 2;
  }
  if (format === "octal") {
    return 3;
  }
  return 0;
}

function rangeHint(format: string): string {
  if (format === "binary") {
    return "Use 1 to 8 digits made of 0 and 1.";
  }
  if (format === "hex") {
    return "Use 1 or 2 hex digits (0-9 and a-f).";
  }
  if (format === "octal") {
    return "Use 1 to 3 digits from 0 to 7, up to 377.";
  }
  return "Use a number from 0 to 255.";
}

function chunkText(t: string, width: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < t.length; i += width) {
    out.push(t.slice(i, i + width));
  }
  return out;
}

function parseToken(tok: string, format: string): number {
  if (format === "binary") {
    return /^[01]{1,8}$/.test(tok) ? parseInt(tok, 2) : -1;
  }
  if (format === "hex") {
    return /^[0-9a-fA-F]{1,2}$/.test(tok) ? parseInt(tok, 16) : -1;
  }
  if (format === "octal") {
    if (!/^[0-7]{1,3}$/.test(tok)) {
      return -1;
    }
    const oct = parseInt(tok, 8);
    return oct > 255 ? -1 : oct;
  }
  if (!/^\d{1,3}$/.test(tok)) {
    return -1;
  }
  const dec = Number(tok);
  return dec > 255 ? -1 : dec;
}

function bytesDecode(text: string, format: string): Result {
  let t = text.trim();
  if (format === "hex") {
    t = t.replace(/\\x/gi, " ").replace(/0x/gi, "");
  }
  if (format === "binary") {
    t = t.replace(/0b/gi, "");
  }
  t = t.trim();
  if (t === "") {
    return fail("There is nothing to decode after removing the prefixes.");
  }
  const label = formatLabel(format).toLowerCase();
  let tokens: string[] = [];
  if (/[\s,;]/.test(t)) {
    tokens = t.split(/[\s,;]+/).filter((x) => x !== "");
  } else if (format === "decimal") {
    tokens = [t];
  } else {
    const width = widthFor(format);
    if (t.length % width !== 0) {
      return fail(
        "The " +
          label +
          " text has " +
          t.length +
          " digits, which does not fit whole bytes (groups of " +
          width +
          "). Add spaces between bytes or check for a missing digit.",
      );
    }
    tokens = chunkText(t, width);
  }
  const bytes: number[] = [];
  for (const tok of tokens) {
    const n = parseToken(tok, format);
    if (n < 0) {
      const shown = tok.length > 20 ? tok.slice(0, 20) + "..." : tok;
      return fail('"' + shown + '" is not a valid ' + label + " byte. " + rangeHint(format));
    }
    bytes.push(n);
  }
  const arr = new Uint8Array(bytes);
  let out = "";
  let warning = "";
  try {
    out = new TextDecoder("utf-8", { fatal: true }).decode(arr);
  } catch {
    out = new TextDecoder("utf-8").decode(arr);
    warning =
      "Some bytes are not valid UTF-8 text, so they were replaced with the \uFFFD symbol. Check the format you selected.";
  }
  return { output: out, error: "", warning, count: bytes.length };
}

const MORSE_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,?'!/()&:;=+-_\"$@";

const MORSE_CODES = [
  ".-",
  "-...",
  "-.-.",
  "-..",
  ".",
  "..-.",
  "--.",
  "....",
  "..",
  ".---",
  "-.-",
  ".-..",
  "--",
  "-.",
  "---",
  ".--.",
  "--.-",
  ".-.",
  "...",
  "-",
  "..-",
  "...-",
  ".--",
  "-..-",
  "-.--",
  "--..",
  "-----",
  ".----",
  "..---",
  "...--",
  "....-",
  ".....",
  "-....",
  "--...",
  "---..",
  "----.",
  ".-.-.-",
  "--..--",
  "..--..",
  ".----.",
  "-.-.--",
  "-..-.",
  "-.--.",
  "-.--.-",
  ".-...",
  "---...",
  "-.-.-.",
  "-...-",
  ".-.-.",
  "-....-",
  "..--.-",
  ".-..-.",
  "...-..-",
  ".--.-.",
];

const ENCODE_MAP = new Map<string, string>();
const DECODE_MAP = new Map<string, string>();

for (let i = 0; i < MORSE_CHARS.length; i += 1) {
  const ch = MORSE_CHARS.charAt(i);
  const code = MORSE_CODES[i] ?? "";
  if (code !== "") {
    ENCODE_MAP.set(ch, code);
    DECODE_MAP.set(code, ch);
  }
}

function morseEncode(text: string): Result {
  const clean = text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase();
  const words = clean.split(/\s+/).filter((w) => w !== "");
  const skipped: string[] = [];
  const outWords: string[] = [];
  let count = 0;
  for (const w of words) {
    const letters: string[] = [];
    for (const ch of Array.from(w)) {
      const code = ENCODE_MAP.get(ch);
      if (code === undefined) {
        if (!skipped.includes(ch)) {
          skipped.push(ch);
        }
      } else {
        letters.push(code);
        count += 1;
      }
    }
    if (letters.length > 0) {
      outWords.push(letters.join(" "));
    }
  }
  if (outWords.length === 0) {
    return fail("None of these characters can be written in Morse code. Use letters, numbers or common punctuation.");
  }
  const warning =
    skipped.length > 0
      ? "Skipped characters that Morse code cannot show: " + skipped.slice(0, 10).join(" ")
      : "";
  return { output: outWords.join(" / "), error: "", warning, count };
}

function morseDecode(text: string): Result {
  let t = text.trim();
  t = t.replace(/[\u00b7\u2022\u2219]/g, ".");
  t = t.replace(/[\u2212\u2013\u2014\u2012_]/g, "-");
  t = t.replace(/\s{3,}/g, " / ");
  const words = t.split(/\s*[\/\u007c]\s*/);
  const unknown: string[] = [];
  const outWords: string[] = [];
  let count = 0;
  let found = 0;
  for (const w of words) {
    const codes = w.split(/\s+/).filter((c) => c !== "");
    if (codes.length === 0) {
      continue;
    }
    let word = "";
    for (const c of codes) {
      const ch = /^[.-]+$/.test(c) ? DECODE_MAP.get(c) : undefined;
      if (ch === undefined) {
        word += "?";
        if (!unknown.includes(c)) {
          unknown.push(c);
        }
      } else {
        word += ch;
        found += 1;
      }
      count += 1;
    }
    outWords.push(word);
  }
  if (found === 0) {
    return fail(
      "No Morse code found. Use dots and dashes, with a space between letters and a slash between words.",
    );
  }
  const warning =
    unknown.length > 0
      ? "Some groups are not valid Morse and show as ?: " + unknown.slice(0, 8).join(" ")
      : "";
  return { output: outWords.join(" "), error: "", warning, count };
}

export function convert(text: string, o: Options): Result {
  if (text === "") {
    return EMPTY_RESULT;
  }
  if (o.format === "morse") {
    return o.decode ? morseDecode(text) : morseEncode(text);
  }
  return o.decode ? bytesDecode(text, o.format) : bytesEncode(text, o);
}

export function morseSchedule(code: string, unit: number): Schedule {
  const beeps: Beep[] = [];
  let t = 0;
  for (const ch of Array.from(code.slice(0, MAX_PLAY_CHARS))) {
    if (ch === ".") {
      beeps.push({ start: t, length: unit });
      t += unit * 2;
    } else if (ch === "-") {
      beeps.push({ start: t, length: unit * 3 });
      t += unit * 4;
    } else if (ch === " ") {
      t += unit * 2;
    } else if (ch === "/") {
      t += unit * 2;
    }
  }
  return { beeps, total: t };
}

export function toJson(input: string, output: string, o: Options): string {
  return JSON.stringify(
    {
      format: o.format,
      direction: o.decode ? "decode" : "encode",
      input,
      output,
    },
    null,
    2,
  );
}
