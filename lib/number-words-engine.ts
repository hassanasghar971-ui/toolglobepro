export const MAX_LINES = 2000;
export const MAX_CHARS = 100000;
export const MAX_FILE_BYTES = 1024 * 1024;
export const MAX_DIGITS_INTL = 36;
export const MAX_DIGITS_INDIAN = 19;
export const MAX_DECIMALS = 30;
export const CARD_LIMIT = 100;
export const SETTINGS_KEY = "tgp-number-words-settings";
export const EXAMPLE_TEXT = "1250\n21\n1,00,000\n-7.5\n0\n";

export interface Choice {
  key: string;
  label: string;
}

export interface Currency {
  key: string;
  label: string;
  major1: string;
  majorN: string;
  minor1: string;
  minorN: string;
}

export interface WordOptions {
  mode: string;
  system: string;
  currency: string;
  useAnd: boolean;
  hyphen: boolean;
  only: boolean;
  nameFirst: boolean;
  caseStyle: string;
  format: string;
}

export interface LineResult {
  raw: string;
  ok: boolean;
  error: string;
  display: string;
  plain: string;
  words: string;
  note: string;
}

export interface BatchResult {
  lines: LineResult[];
  error: string;
  good: number;
  bad: number;
}

interface Parsed {
  ok: boolean;
  error: string;
  neg: boolean;
  int: string;
  frac: string;
}

export const MODES: Choice[] = [
  { key: "number", label: "Number in words" },
  { key: "money", label: "Money (cheque style)" },
  { key: "ordinal", label: "Ordinal (1st, 2nd)" },
];

export const SYSTEMS: Choice[] = [
  { key: "international", label: "International (million, billion)" },
  { key: "indian", label: "Pakistan and India (lakh, crore)" },
];

export const CASE_STYLES: Choice[] = [
  { key: "lower", label: "lowercase" },
  { key: "sentence", label: "Sentence case" },
  { key: "title", label: "Title Case" },
  { key: "upper", label: "UPPERCASE" },
];

export const FORMATS: Choice[] = [
  { key: "words", label: "Words only" },
  { key: "pair", label: "Number = words" },
  { key: "tab", label: "Number, tab, words" },
];

const USD_CURRENCY: Currency = {
  key: "usd",
  label: "US dollars",
  major1: "dollar",
  majorN: "dollars",
  minor1: "cent",
  minorN: "cents",
};

export const CURRENCIES: Currency[] = [
  { key: "pkr", label: "Pakistani rupees", major1: "rupee", majorN: "rupees", minor1: "paisa", minorN: "paisas" },
  { key: "inr", label: "Indian rupees", major1: "rupee", majorN: "rupees", minor1: "paisa", minorN: "paise" },
  USD_CURRENCY,
  { key: "gbp", label: "British pounds", major1: "pound", majorN: "pounds", minor1: "penny", minorN: "pence" },
  { key: "eur", label: "Euros", major1: "euro", majorN: "euros", minor1: "cent", minorN: "cents" },
  { key: "aed", label: "UAE dirhams", major1: "dirham", majorN: "dirhams", minor1: "fils", minorN: "fils" },
  { key: "sar", label: "Saudi riyals", major1: "riyal", majorN: "riyals", minor1: "halala", minorN: "halalas" },
  { key: "cad", label: "Canadian dollars", major1: "dollar", majorN: "dollars", minor1: "cent", minorN: "cents" },
  { key: "aud", label: "Australian dollars", major1: "dollar", majorN: "dollars", minor1: "cent", minorN: "cents" },
];

export const DEFAULT_OPTIONS: WordOptions = {
  mode: "number",
  system: "international",
  currency: "usd",
  useAnd: true,
  hyphen: true,
  only: true,
  nameFirst: false,
  caseStyle: "lower",
  format: "words",
};

const NOT_NUMBER = "(not a number)";
const SKIP_CHARS = ", _'\t\r\u00a0\u2009$\u00a3\u20ac\u20b9";

const ONES = [
  "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
  "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen",
];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const WESTERN_SCALES = [
  "", "thousand", "million", "billion", "trillion", "quadrillion", "quintillion",
  "sextillion", "septillion", "octillion", "nonillion", "decillion",
];
const INDIAN_SCALES = ["", "thousand", "lakh", "crore", "arab", "kharab", "neel", "padma", "shankh"];
const IRREGULAR_ORDINALS: { [key: string]: string } = {
  one: "first",
  two: "second",
  three: "third",
  five: "fifth",
  eight: "eighth",
  nine: "ninth",
  twelve: "twelfth",
};

export function formatNumber(value: number): string {
  return value.toLocaleString("en-US");
}

function hasKey(table: { [key: string]: string }, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(table, key);
}

function readBool(v: unknown, fallback: boolean): boolean {
  return typeof v === "boolean" ? v : fallback;
}

function readChoice(v: unknown, choices: Choice[], fallback: string): string {
  if (typeof v !== "string") return fallback;
  return choices.some((c) => c.key === v) ? v : fallback;
}

export function mergeOptions(raw: unknown): WordOptions {
  const d = DEFAULT_OPTIONS;
  if (typeof raw !== "object") return { ...d };
  if (raw === null) return { ...d };
  const r = raw as { [key: string]: unknown };
  const currencyChoices = CURRENCIES.map((c) => ({ key: c.key, label: c.label }));
  return {
    mode: readChoice(r["mode"], MODES, d.mode),
    system: readChoice(r["system"], SYSTEMS, d.system),
    currency: readChoice(r["currency"], currencyChoices, d.currency),
    useAnd: readBool(r["useAnd"], d.useAnd),
    hyphen: readBool(r["hyphen"], d.hyphen),
    only: readBool(r["only"], d.only),
    nameFirst: readBool(r["nameFirst"], d.nameFirst),
    caseStyle: readChoice(r["caseStyle"], CASE_STYLES, d.caseStyle),
    format: readChoice(r["format"], FORMATS, d.format),
  };
}

function currencyFor(key: string): Currency {
  const found = CURRENCIES.find((c) => c.key === key);
  return found ? found : USD_CURRENCY;
}

function stripZeros(s: string): string {
  const t = s.replace(/^0+/, "");
  return t === "" ? "0" : t;
}

function isAllZero(s: string): boolean {
  return /^0*$/.test(s);
}

function incrementString(s: string): string {
  const digits = s.split("");
  let i = digits.length - 1;
  while (i >= 0) {
    if (digits[i] === "9") {
      digits[i] = "0";
      i -= 1;
    } else {
      digits[i] = String(parseInt(digits[i] ?? "0", 10) + 1);
      return digits.join("");
    }
  }
  return "1" + digits.join("");
}

function groupDigits(int: string, indian: boolean): string {
  if (int.length <= 3) return int;
  let out = int.slice(-3);
  let rest = int.slice(0, int.length - 3);
  const size = indian ? 2 : 3;
  while (rest.length > size) {
    out = rest.slice(-size) + "," + out;
    rest = rest.slice(0, rest.length - size);
  }
  return rest + "," + out;
}

function mapChar(ch: string): string {
  const code = ch.charCodeAt(0);
  if (code >= 0x0660 && code <= 0x0669) return String(code - 0x0660);
  if (code >= 0x06f0 && code <= 0x06f9) return String(code - 0x06f0);
  if (code === 0x066b) return ".";
  if (code === 0x066c) return ",";
  if (code === 0x2212) return "-";
  return ch;
}

function parseNumber(raw: string): Parsed {
  const fail = (message: string): Parsed => ({ ok: false, error: message, neg: false, int: "", frac: "" });
  const chars = Array.from(raw).map(mapChar);
  let neg = false;
  let int = "";
  let frac = "";
  let seenDot = false;
  let seenDigit = false;
  let seenSign = false;
  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i] ?? "";
    if (ch.length === 1 && ch >= "0" && ch <= "9") {
      seenDigit = true;
      if (seenDot) {
        frac += ch;
      } else {
        int += ch;
      }
    } else if (ch === ".") {
      if (seenDot) return fail("This has more than one decimal point.");
      seenDot = true;
    } else if (ch === "-" || ch === "+") {
      if (seenDigit || seenDot || seenSign) return fail("The sign must come first, and only once.");
      seenSign = true;
      neg = ch === "-";
    } else if (ch !== "" && SKIP_CHARS.includes(ch)) {
      /* spaces, commas and currency signs are ignored */
    } else {
      return fail("\"" + ch + "\" is not a digit.");
    }
  }
  if (!seenDigit) return fail("There are no digits here.");
  return { ok: true, error: "", neg: neg, int: stripZeros(int), frac: frac };
}

function underHundred(n: number, hyphen: boolean): string {
  if (n < 20) return ONES[n] ?? "";
  const t = TENS[Math.floor(n / 10)] ?? "";
  const o = n % 10;
  if (o === 0) return t;
  return t + (hyphen ? "-" : " ") + (ONES[o] ?? "");
}

function underThousand(n: number, hyphen: boolean, useAnd: boolean): string {
  const h = Math.floor(n / 100);
  const r = n % 100;
  if (h === 0) return underHundred(r, hyphen);
  let s = (ONES[h] ?? "") + " hundred";
  if (r > 0) s += (useAnd ? " and " : " ") + underHundred(r, hyphen);
  return s;
}

function toWords(digits: string, indian: boolean, hyphen: boolean, useAnd: boolean): string {
  const d = stripZeros(digits);
  if (d === "0") return "zero";
  const groups = [] as number[];
  let rest = d;
  groups.push(parseInt(rest.slice(-3), 10));
  rest = rest.length > 3 ? rest.slice(0, rest.length - 3) : "";
  const size = indian ? 2 : 3;
  while (rest !== "") {
    groups.push(parseInt(rest.slice(-size), 10));
    rest = rest.length > size ? rest.slice(0, rest.length - size) : "";
  }
  const scales = indian ? INDIAN_SCALES : WESTERN_SCALES;
  const parts = [] as string[];
  for (let i = groups.length - 1; i >= 0; i -= 1) {
    const v = groups[i] ?? 0;
    if (v === 0) continue;
    let w = underThousand(v, hyphen, useAnd);
    if (i > 0) {
      w += " " + (scales[i] ?? "");
    } else if (useAnd && v < 100 && groups.length > 1) {
      w = "and " + w;
    }
    parts.push(w);
  }
  return parts.join(" ");
}

function digitWords(frac: string): string {
  return frac
    .split("")
    .map((c) => ONES[parseInt(c, 10)] ?? "")
    .join(" ");
}

function ordinalWords(words: string): string {
  const cut = Math.max(words.lastIndexOf(" "), words.lastIndexOf("-"));
  const head = words.slice(0, cut + 1);
  const last = words.slice(cut + 1);
  if (hasKey(IRREGULAR_ORDINALS, last)) return head + (IRREGULAR_ORDINALS[last] ?? last);
  if (last === "zero") return head + "zeroth";
  if (last.endsWith("y")) return head + last.slice(0, last.length - 1) + "ieth";
  return head + last + "th";
}

function ordinalSuffix(int: string): string {
  const last2 = parseInt(int.length >= 2 ? int.slice(-2) : int, 10);
  if (last2 >= 11 && last2 <= 13) return "th";
  const d = last2 % 10;
  if (d === 1) return "st";
  if (d === 2) return "nd";
  if (d === 3) return "rd";
  return "th";
}

function applyCase(text: string, style: string): string {
  if (style === "upper") return text.toUpperCase();
  if (style === "sentence") return text.charAt(0).toUpperCase() + text.slice(1);
  if (style === "title") {
    let out = "";
    let up = true;
    Array.from(text).forEach((ch) => {
      out += up ? ch.toUpperCase() : ch;
      up = ch === " " || ch === "-";
    });
    return out.split(" And ").join(" and ");
  }
  return text;
}

function moneyWords(int: string, minor: string, o: WordOptions, indian: boolean): string {
  const cur = currencyFor(o.currency);
  const minorValue = parseInt(minor, 10);
  const hasMajor = int !== "0";
  const majorNum = hasMajor ? toWords(int, indian, o.hyphen, o.useAnd) : "";
  const minorNum = minorValue > 0 ? toWords(String(minorValue), false, o.hyphen, o.useAnd) : "";
  const majorName = int === "1" ? cur.major1 : cur.majorN;
  const minorName = minorValue === 1 ? cur.minor1 : cur.minorN;
  let text = "";
  if (!hasMajor && minorValue === 0) {
    text = o.nameFirst ? cur.majorN + " zero" : "zero " + cur.majorN;
  } else {
    const a = hasMajor ? (o.nameFirst ? cur.majorN + " " + majorNum : majorNum + " " + majorName) : "";
    const b = minorValue > 0 ? (o.nameFirst ? cur.minorN + " " + minorNum : minorNum + " " + minorName) : "";
    text = a !== "" && b !== "" ? a + " and " + b : a + b;
  }
  return o.only ? text + " only" : text;
}

export function convertLine(raw: string, o: WordOptions): LineResult {
  const res: LineResult = { raw: raw, ok: false, error: "", display: "", plain: "", words: "", note: "" };
  const p = parseNumber(raw);
  if (!p.ok) {
    res.error = p.error;
    return res;
  }
  const mode = o.mode;
  const indian = mode !== "ordinal" && o.system === "indian";
  const maxDigits = indian ? MAX_DIGITS_INDIAN : MAX_DIGITS_INTL;
  let int = p.int;
  let frac = p.frac;
  let minor = "00";
  if (frac.length > MAX_DECIMALS) {
    res.error = "Too many decimal places. Up to " + MAX_DECIMALS + " are read.";
    return res;
  }
  if (mode === "money") {
    minor = (frac + "00").slice(0, 2);
    const third = frac.charAt(2);
    const dropped = frac.slice(2);
    if (dropped !== "" && !isAllZero(dropped)) res.note = "Rounded to two decimal places.";
    if (third !== "" && third >= "5") {
      const bumped = parseInt(minor, 10) + 1;
      if (bumped >= 100) {
        minor = "00";
        int = incrementString(int);
      } else {
        minor = bumped < 10 ? "0" + bumped : String(bumped);
      }
    }
  }
  if (mode === "ordinal") {
    if (!isAllZero(frac)) {
      res.error = "Ordinals need a whole number.";
      return res;
    }
    frac = "";
  }
  if (int.length > maxDigits) {
    res.error = indian
      ? "Too many digits for lakh and crore (up to 19). The international system goes up to 36."
      : "Too many digits. Up to 36 are read, which is up to decillions.";
    return res;
  }
  const isZero = int === "0" && (mode === "money" ? minor === "00" : isAllZero(frac));
  const neg = p.neg && !isZero;
  if (mode === "ordinal" && neg) {
    res.error = "An ordinal needs a number that is zero or higher.";
    return res;
  }
  let words = "";
  let decimals = "";
  if (mode === "money") {
    words = moneyWords(int, minor, o, indian);
    decimals = "." + minor;
  } else if (mode === "ordinal") {
    words = ordinalWords(toWords(int, false, o.hyphen, o.useAnd));
  } else {
    words = toWords(int, indian, o.hyphen, o.useAnd);
    if (frac !== "") {
      words += " point " + digitWords(frac);
      decimals = "." + frac;
    }
  }
  if (neg) words = "minus " + words;
  const sign = neg ? "-" : "";
  res.plain = sign + int + decimals;
  res.display =
    sign + groupDigits(int, indian) + decimals + (mode === "ordinal" ? ordinalSuffix(int) : "");
  res.words = applyCase(words, o.caseStyle);
  res.ok = true;
  return res;
}

export function convertAll(text: string, o: WordOptions): BatchResult {
  const out: BatchResult = { lines: [], error: "", good: 0, bad: 0 };
  if (text.length > MAX_CHARS) {
    out.error = "This text has " + formatNumber(text.length) + " characters and the limit is " + formatNumber(MAX_CHARS) + ". Use a shorter list.";
    return out;
  }
  const rawLines = text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l !== "");
  if (rawLines.length > MAX_LINES) {
    out.error = "This list has " + formatNumber(rawLines.length) + " numbers and the limit is " + formatNumber(MAX_LINES) + " at a time. Split it into parts.";
    return out;
  }
  rawLines.forEach((line) => {
    const r = convertLine(line, o);
    if (r.ok) {
      out.good += 1;
    } else {
      out.bad += 1;
    }
    out.lines.push(r);
  });
  return out;
}

export function joinOutput(lines: LineResult[], format: string): string {
  return lines
    .map((l) => {
      const label = l.raw.trim();
      if (format === "pair") return (l.ok ? l.display : label) + " = " + (l.ok ? l.words : NOT_NUMBER);
      if (format === "tab") return (l.ok ? l.display : label) + "\t" + (l.ok ? l.words : NOT_NUMBER);
      return l.ok ? l.words : "(not a number: " + label + ")";
    })
    .join("\n");
}

function csvCell(value: string): string {
  let s = value;
  const c = s.charAt(0);
  const risky = c === "=" || c === "@" || c === "+" || (c === "-" && !/^-[0-9]/.test(s));
  if (risky) s = "'" + s;
  return "\"" + s.split("\"").join("\"\"") + "\"";
}

export function buildCsv(lines: LineResult[]): string {
  const rows = ["number,words"];
  lines.forEach((l) => {
    rows.push(csvCell(l.ok ? l.plain : l.raw.trim()) + "," + csvCell(l.ok ? l.words : NOT_NUMBER));
  });
  return "\ufeff" + rows.join("\r\n") + "\r\n";
}
