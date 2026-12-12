const BASE_NAMES = {
  "2": "Binary",
  "8": "Octal",
  "10": "Decimal",
  "16": "Hexadecimal",
} as { [key: string]: string };

function nameOfBase(b: number): string {
  return BASE_NAMES[String(b)] ?? "Base " + String(b);
}

function digitsText(n: number): string {
  return n === 1 ? "1 digit" : String(n) + " digits";
}

export const BASE_TEXT = {
  tabConvert: "Convert",
  tabList: "Convert a list",
  tabBits: "Bits and two's complement",

  inputLabel: "Your number",
  inputPlaceholder: "Type 255, 0xFF, 0b1010 or 1,000,000",
  btnExample: "Try an example",
  btnPaste: "Paste",
  btnClear: "Clear",
  readAsLabel: "Read my number as",
  inputBaseLabel: "Input base",
  chipAuto: "Auto-detect",
  chipBinary: "Binary (2)",
  chipOctal: "Octal (8)",
  chipDecimal: "Decimal (10)",
  chipHex: "Hex (16)",
  chipOther: "Other base",
  optGroup: "Group digits",
  optUpper: "Uppercase letters",
  optPrefix: "Add 0b, 0o, 0x",
  alsoShowIn: "Also show in",
  emptyHint: "Type a whole number above, or tap Try an example. Binary, octal, decimal and hex appear together.",
  resultsTitle: "Results",
  btnCopy: "Copy",
  btnUse: "Use as input",
  usedAsInput: "Moved to the input box",
  exampleLoaded: "Example loaded",

  listLabel: "One number per line",
  listPlaceholder: "10\n255\n0xFF\n0b1010",
  btnLoadList: "Load example list",
  convertToLabel: "Convert to",
  outputBaseLabel: "Output base",
  listEmptyHint: "Paste or type numbers, one per line. Blank lines are skipped and each line is checked on its own.",
  listResultsTitle: "Converted list",
  statConverted: "Converted",
  statProblems: "Problems",
  statBlank: "Blank lines",

  bitsTitle: "Bit grid",
  widthLabel: "Bit width",
  bitsInputLabel: "Set a value (decimal, or with 0x or 0b)",
  bitsPlaceholder: "Type -1, 129 or 0xFF",
  bitsHint: "Tap any bit to flip it. Negative numbers are stored as two's complement.",
  readoutsTitle: "Readout",
  btnInvert: "Invert (NOT)",
  btnNegate: "Negate",
  btnShiftLeft: "Shift left",
  btnShiftRight: "Shift right",
  btnZero: "All zeros",
  btnAllOnes: "All ones",
  rowUnsigned: "Unsigned value",
  rowSigned: "Signed value (two's complement)",
  rowBinary: "Binary",
  rowHex: "Hexadecimal",
  rowOctal: "Octal",

  btnCopyResult: "Copy result",
  btnDownload: "Download .txt",
  btnShare: "Share",
  btnReset: "Reset all",
  btnResetSure: "Tap again to reset",
  resetArm: "Tap Reset all again within 5 seconds to clear everything.",
  resetDone: "Everything was reset",
  copied: "Copied",
  copyFailed: "Could not copy. Select the text and copy it by hand.",
  pasted: "Pasted",
  pasteBlocked: "Your browser blocked paste. Press and hold in the box and choose Paste.",
  pasteEmpty: "The clipboard is empty",
  noResult: "There is no result to use yet",
  shareTitle: "Number base conversion",
  reportTitle: "Number base conversion",
  reportInput: "Input:",
  headlineIdle: "Type a number to convert it",
  headlineBad: "That number could not be read",

  limitsTitle: "What this converter can do, and its limits",
  limits: [
    "Whole numbers only. Decimal points and fractions are not converted.",
    "A number can have up to 2,000 digits. Large values are handled exactly, with no rounding.",
    "Bases 2 to 36 are supported, using the digits 0 to 9 and the letters a to z.",
    "The prefixes 0x, 0b and 0o are understood, and so are spaces, commas, apostrophes and underscores as separators. Arabic-Indic and Persian digits are converted too.",
    "A list can hold 2,000 numbers or 200,000 characters. Only the first 300 results are shown on screen, but Copy and Download include all of them.",
    "The bits view uses 8, 16, 32 or 64 bits and two's complement for signed values. A value that does not fit is cut to the chosen width, and you are told.",
    "Copy copies exactly what you see, so turn off Group digits if you want plain digits.",
    "This tool converts numbers, not text. To turn words into binary, use the text to binary converter.",
    "Everything runs in your browser and nothing is uploaded. Your numbers are not saved, only your option choices.",
    "English labels only for now.",
  ],

  baseTitle: (b: number): string => {
    return nameOfBase(b);
  },
  baseOption: (b: number): string => {
    const named = BASE_NAMES[String(b)];
    return named === undefined ? "Base " + String(b) : "Base " + String(b) + " (" + named.toLowerCase() + ")";
  },
  readAs: (base: number, digits: number): string => {
    return "Read as " + nameOfBase(base).toLowerCase() + ", " + digitsText(digits) + ".";
  },
  sizeLine: (bits: number): string => {
    const bytes = Math.ceil(bits / 8);
    return "Needs " + String(bits) + (bits === 1 ? " bit" : " bits") + " (" + String(bytes) + (bytes === 1 ? " byte" : " bytes") + ").";
  },
  errorText: (error: string, bad: string, base: number): string => {
    if (error === "empty") return "Add some digits first. A sign or a prefix on its own is not a number.";
    if (error === "tooLong") return "That number has more than 2,000 digits, which is the limit.";
    if (error === "badDigit" && bad === ".") return "Only whole numbers are supported, so a decimal point can not be read.";
    if (error === "badDigit") {
      return '"' + bad + '" is not a valid digit in base ' + String(base) + ". Fix that character or pick another base above.";
    }
    return "That could not be read as a number.";
  },
  lineLabel: (n: number): string => {
    return "Line " + String(n);
  },
  skippedBeyond: (n: number): string => {
    return String(n) + " more lines were skipped because the list is limited to 2,000 numbers.";
  },
  showingFirst: (n: number): string => {
    return "Showing the first " + String(n) + " results. Copy and Download include all of them.";
  },
  widthChip: (w: number): string => {
    return String(w) + "-bit";
  },
  bitsTrunc: (w: number): string => {
    return "That value does not fit in " + String(w) + " bits, so it was cut to the lowest " + String(w) + " bits.";
  },
  byteRange: (high: number, low: number): string => {
    return "Bits " + String(high) + " to " + String(low);
  },
  bitLabel: (k: number): string => {
    return "Bit " + String(k);
  },
  onesLine: (ones: number, width: number): string => {
    return String(ones) + " of " + String(width) + " bits are 1.";
  },
  headlineConvert: (base: number, digits: number): string => {
    return "Read as " + nameOfBase(base).toLowerCase() + ", " + digitsText(digits);
  },
  headlineList: (ok: number, bad: number): string => {
    return String(ok) + " converted" + (bad > 0 ? ", " + String(bad) + " with problems" : "");
  },
  headlineBits: (width: number, unsigned: string, signed: string): string => {
    return String(width) + "-bit: unsigned " + unsigned + ", signed " + signed;
  },
  fileName: (tab: string): string => {
    return "number-base-" + tab + ".txt";
  },
};
