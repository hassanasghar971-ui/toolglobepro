export const MAX_TEXT_CHARS = 20000;
export const MAX_MORSE_CHARS = 100000;
export const MAX_FILE_BYTES = 1024 * 1024;
export const MAX_AUDIO_SECONDS = 600;
export const MAX_VIBRATE_TONES = 45;
export const WAV_RATE = 11025;
export const MIN_WPM = 5;
export const MAX_WPM = 40;
export const DEFAULT_WPM = 20;
export const MIN_FREQ = 300;
export const MAX_FREQ = 1000;
export const DEFAULT_FREQ = 600;
export const DEFAULT_VOLUME = 60;
export const FARNSWORTH_CHOICES = [0, 15, 10, 5] as const;
export const EXAMPLE_TEXT = "Hello World! Stay safe.";
export const EXAMPLE_MORSE = ".... . .-.. .-.. --- / .-- --- .-. .-.. -..";

export interface MorseEntry {
  ch: string;
  code: string;
}

export interface ConvertResult {
  output: string;
  error: string;
  skipped: string[];
  letters: number;
  words: number;
}

export interface Tone {
  start: number;
  dur: number;
}

export interface Timeline {
  tones: Tone[];
  total: number;
  tooLong: boolean;
}

export const MORSE_TABLE: MorseEntry[] = [
  { ch: "A", code: ".-" },
  { ch: "B", code: "-..." },
  { ch: "C", code: "-.-." },
  { ch: "D", code: "-.." },
  { ch: "E", code: "." },
  { ch: "F", code: "..-." },
  { ch: "G", code: "--." },
  { ch: "H", code: "...." },
  { ch: "I", code: ".." },
  { ch: "J", code: ".---" },
  { ch: "K", code: "-.-" },
  { ch: "L", code: ".-.." },
  { ch: "M", code: "--" },
  { ch: "N", code: "-." },
  { ch: "O", code: "---" },
  { ch: "P", code: ".--." },
  { ch: "Q", code: "--.-" },
  { ch: "R", code: ".-." },
  { ch: "S", code: "..." },
  { ch: "T", code: "-" },
  { ch: "U", code: "..-" },
  { ch: "V", code: "...-" },
  { ch: "W", code: ".--" },
  { ch: "X", code: "-..-" },
  { ch: "Y", code: "-.--" },
  { ch: "Z", code: "--.." },
  { ch: "0", code: "-----" },
  { ch: "1", code: ".----" },
  { ch: "2", code: "..---" },
  { ch: "3", code: "...--" },
  { ch: "4", code: "....-" },
  { ch: "5", code: "....." },
  { ch: "6", code: "-...." },
  { ch: "7", code: "--..." },
  { ch: "8", code: "---.." },
  { ch: "9", code: "----." },
  { ch: ".", code: ".-.-.-" },
  { ch: ",", code: "--..--" },
  { ch: "?", code: "..--.." },
  { ch: "'", code: ".----." },
  { ch: "!", code: "-.-.--" },
  { ch: "/", code: "-..-." },
  { ch: "(", code: "-.--." },
  { ch: ")", code: "-.--.-" },
  { ch: "&", code: ".-..." },
  { ch: ":", code: "---..." },
  { ch: ";", code: "-.-.-." },
  { ch: "=", code: "-...-" },
  { ch: "+", code: ".-.-." },
  { ch: "-", code: "-....-" },
  { ch: "_", code: "..--.-" },
  { ch: "\"", code: ".-..-." },
  { ch: "$", code: "...-..-" },
  { ch: "@", code: ".--.-." },
  { ch: "\u00c4", code: ".-.-" },
  { ch: "\u00d6", code: "---." },
  { ch: "\u00dc", code: "..--" },
  { ch: "\u00c9", code: "..-.." },
  { ch: "\u00d1", code: "--.--" },
  { ch: "\u00c5", code: ".--.-" },
  { ch: "\u00c7", code: "-.-.." },
];

export const PROSIGNS: MorseEntry[] = [
  { ch: "SOS", code: "...---..." },
  { ch: "SK", code: "...-.-" },
  { ch: "AR", code: ".-.-." },
  { ch: "BT", code: "-...-" },
  { ch: "KN", code: "-.--." },
  { ch: "AS", code: ".-..." },
  { ch: "CT", code: "-.-.-" },
  { ch: "ERR", code: "........" },
];

const DOT_LIKE = "\u2022\u00b7\u2219\u25cf\u2024";
const DASH_LIKE = "\u2212\u2013\u2014\u2012\u2015\u2010\u2011_";

const ENCODE: { [key: string]: string } = {};
const DECODE: { [key: string]: string } = {};
const PROSIGN_CODES: { [key: string]: string } = {};

MORSE_TABLE.forEach((entry) => {
  ENCODE[entry.ch] = entry.code;
  DECODE[entry.code] = entry.ch;
});
PROSIGNS.forEach((entry) => {
  PROSIGN_CODES[entry.ch] = entry.code;
});
DECODE["...---..."] = "<SOS>";
DECODE["...-.-"] = "<SK>";
DECODE["-.-.-"] = "<CT>";
DECODE["........"] = "<ERR>";

function has(table: { [key: string]: string }, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(table, key);
}

export function formatNumber(value: number): string {
  return value.toLocaleString("en-US");
}

export function clampNumber(value: number, low: number, high: number): number {
  return Math.min(Math.max(value, low), high);
}

export function formatDuration(seconds: number): string {
  if (seconds < 60) return seconds.toFixed(2) + " s";
  const whole = Math.round(seconds);
  const minutes = Math.floor(whole / 60);
  return minutes + " min " + (whole % 60) + " s";
}

export function emptyConvert(): ConvertResult {
  return { output: "", error: "", skipped: [], letters: 0, words: 0 };
}

function addSkipped(list: string[], value: string) {
  if (list.length < 30 && !list.includes(value)) list.push(value);
}

function styleCode(code: string, style: string): string {
  if (style === "bullet") return code.split(".").join("\u2022").split("-").join("\u2212");
  if (style === "underscore") return code.split("-").join("_");
  return code;
}

function encodeLine(line: string, skipped: string[]): string[][] {
  const chars = Array.from(line.toUpperCase());
  const words = [] as string[][];
  let cur = [] as string[];
  const flush = () => {
    if (cur.length > 0) {
      words.push(cur);
      cur = [];
    }
  };
  let i = 0;
  while (i < chars.length) {
    const ch = chars[i] ?? "";
    if (ch === " " || ch === "\t" || ch === "\u00a0") {
      flush();
      i += 1;
      continue;
    }
    if (ch === "<") {
      let close = -1;
      for (let k = i + 1; k < chars.length && k <= i + 5; k += 1) {
        if (chars[k] === ">") {
          close = k;
          break;
        }
      }
      if (close !== -1) {
        const name = chars.slice(i + 1, close).join("");
        if (has(PROSIGN_CODES, name)) {
          cur.push(PROSIGN_CODES[name] ?? "");
          i = close + 1;
          continue;
        }
      }
    }
    if (has(ENCODE, ch)) {
      cur.push(ENCODE[ch] ?? "");
    } else {
      addSkipped(skipped, ch);
    }
    i += 1;
  }
  flush();
  return words;
}

export function textToMorse(text: string, style: string, wordSep: string): ConvertResult {
  const result = emptyConvert();
  if (text.length > MAX_TEXT_CHARS) {
    result.error = "The text is longer than " + formatNumber(MAX_TEXT_CHARS) + " characters.";
    return result;
  }
  const joiner = wordSep === "spaces" ? "   " : " / ";
  const outLines = [] as string[];
  text.split("\n").forEach((rawLine) => {
    const line = rawLine.endsWith("\r") ? rawLine.slice(0, -1) : rawLine;
    const words = encodeLine(line, result.skipped);
    result.words += words.length;
    const parts = words.map((word) => {
      result.letters += word.length;
      return word.map((code) => styleCode(code, style)).join(" ");
    });
    outLines.push(parts.join(joiner));
  });
  result.output = result.letters === 0 ? "" : outLines.join("\n");
  return result;
}

export function normaliseMorse(input: string): string {
  let out = "";
  Array.from(input).forEach((ch) => {
    if (DOT_LIKE.includes(ch)) {
      out += ".";
    } else if (DASH_LIKE.includes(ch)) {
      out += "-";
    } else if (ch === "\t" || ch === "\u00a0") {
      out += " ";
    } else if (ch === "\r") {
      out += "";
    } else if (ch === "\u007c") {
      out += "/";
    } else {
      out += ch;
    }
  });
  return out;
}

export function isMorseCode(code: string): boolean {
  return /^[.\-]+$/.test(code);
}

function splitLineWords(line: string): string[] {
  return line
    .replace(/ {3,}/g, " / ")
    .split("/")
    .map((w) => w.trim())
    .filter((w) => w !== "");
}

export function morseToText(morse: string, lower: boolean): ConvertResult {
  const result = emptyConvert();
  if (morse.length > MAX_MORSE_CHARS) {
    result.error = "The Morse text is longer than " + formatNumber(MAX_MORSE_CHARS) + " characters.";
    return result;
  }
  const clean = normaliseMorse(morse);
  const outLines = clean.split("\n").map((line) => {
    const decodedWords = [] as string[];
    splitLineWords(line).forEach((word) => {
      let out = "";
      word.split(" ").forEach((code) => {
        if (code === "") return;
        result.letters += 1;
        if (isMorseCode(code) && has(DECODE, code)) {
          out += DECODE[code] ?? "";
        } else {
          out += "?";
          addSkipped(result.skipped, code);
        }
      });
      if (out !== "") {
        decodedWords.push(out);
        result.words += 1;
      }
    });
    return decodedWords.join(" ");
  });
  const joined = outLines.join("\n");
  result.output = result.letters === 0 ? "" : lower ? joined.toLowerCase() : joined;
  return result;
}

export function parseMorseWords(morse: string): string[][] {
  const clean = normaliseMorse(morse);
  const words = [] as string[][];
  clean.split("\n").forEach((line) => {
    splitLineWords(line).forEach((word) => {
      const codes = word.split(" ").filter((c) => isMorseCode(c));
      if (codes.length > 0) words.push(codes);
    });
  });
  return words;
}

export function buildTimeline(words: string[][], wpm: number, farns: number): Timeline {
  const speed = clampNumber(wpm, MIN_WPM, MAX_WPM);
  const unit = 1.2 / speed;
  let letterGap = unit * 3;
  let wordGap = unit * 7;
  if (farns > 0 && farns < speed) {
    const ta = (60 * speed - 37.2 * farns) / (19 * speed * farns);
    letterGap = ta * 3;
    wordGap = ta * 7;
  }
  const tones = [] as Tone[];
  let t = 0;
  let end = 0;
  words.forEach((word, wi) => {
    word.forEach((code, li) => {
      for (let s = 0; s < code.length; s += 1) {
        const dur = code.charAt(s) === "-" ? unit * 3 : unit;
        tones.push({ start: t, dur });
        t += dur;
        end = t;
        if (s < code.length - 1) t += unit;
      }
      if (li < word.length - 1) t += letterGap;
    });
    if (wi < words.length - 1) t += wordGap;
  });
  return { tones, total: end, tooLong: end > MAX_AUDIO_SECONDS };
}

function writeAscii(view: DataView, offset: number, value: string) {
  for (let k = 0; k < value.length; k += 1) {
    view.setUint8(offset + k, value.charCodeAt(k));
  }
}

export function makeWav(tones: Tone[], total: number, freq: number, volume: number): Uint8Array {
  const rate = WAV_RATE;
  const pad = 0.15;
  const count = Math.ceil((total + pad * 2) * rate);
  const buffer = new ArrayBuffer(44 + count * 2);
  const view = new DataView(buffer);
  writeAscii(view, 0, "RIFF");
  view.setUint32(4, 36 + count * 2, true);
  writeAscii(view, 8, "WAVE");
  writeAscii(view, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(view, 36, "data");
  view.setUint32(40, count * 2, true);
  const amp = 32767 * clampNumber(volume, 0.05, 1);
  const ramp = Math.max(1, Math.floor(0.005 * rate));
  tones.forEach((tone) => {
    const first = Math.floor((tone.start + pad) * rate);
    const len = Math.floor(tone.dur * rate);
    for (let k = 0; k < len; k += 1) {
      const idx = first + k;
      if (idx >= count) break;
      let env = 1;
      if (k < ramp) {
        env = k / ramp;
      } else if (len - k < ramp) {
        env = (len - k) / ramp;
      }
      const sample = Math.round(Math.sin((2 * Math.PI * freq * k) / rate) * amp * env);
      view.setInt16(44 + idx * 2, sample, true);
    }
  });
  return new Uint8Array(buffer);
}

export function chartText(): string {
  return MORSE_TABLE.map((entry) => entry.ch + "  " + entry.code).join("\n");
}
