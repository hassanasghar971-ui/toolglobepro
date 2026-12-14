export const TAB_TEXT: { [key: string]: string } = {
  number: "Number to Roman",
  roman: "Roman to number",
  many: "Many at once",
  date: "Date",
  table: "Table",
};

export const FORM_TEXT: { [key: string]: string } = {
  standard: "Standard (IV, IX)",
  additive: "Old style (IIII, VIIII)",
};

export const CASE_TEXT: { [key: string]: string } = {
  upper: "CAPITALS",
  lower: "lowercase",
};

export const READ_TEXT: { [key: string]: string } = {
  strict: "Standard forms only",
  loose: "Accept old forms too",
};

export const PARTS_TEXT: { [key: string]: string } = {
  month: "Month only (18.XII.2026)",
  all: "Day, month and year",
};

export const SEP_TEXT: { [key: string]: string } = {
  dot: "Dot .",
  slash: "Slash /",
  dash: "Dash -",
  space: "Space",
};

export const COPY_TEXT: { [key: string]: string } = {
  number: "Copy result",
  roman: "Copy number",
  many: "Copy results",
  date: "Copy date",
  table: "Copy table",
};

export const STATE_TEXT: { [key: string]: string } = {
  ok: "OK",
  blank: "Empty line",
  empty: "Nothing to convert yet",
  bad: "That is not a whole number",
  decimal: "Roman numerals have no decimals, use a whole number",
  negative: "Roman numerals have no negative numbers",
  zero: "There is no Roman numeral for zero",
  tooBig: "Too big: standard Roman numerals stop at 3999",
  tooLong: "Too long to read as one Roman numeral",
  badChar: "Only the letters I, V, X, L, C, D and M are allowed",
  notStandard: "Not standard form",
  okOld: "Old or non-standard form, still read",
  incomplete: "Fill in day, month and year",
  dateBad: "Use whole numbers for day, month and year",
  yearRange: "Year must be from 1 to 3999",
  invalid: "That date does not exist",
  fromBad: "Start must be a whole number from 1 to 3999",
  toBad: "End must be a whole number from 1 to 3999",
  order: "The start must not be bigger than the end",
};

export const ROMAN_TEXT = {
  tabsLabel: "Choose a converter",
  numberTitle: "Number to Roman numeral",
  numberLabel: "Number (1 to 3999)",
  numberPlaceholder: "Type a number, for example 1994",
  examplesLabel: "Try one",
  thisYear: "This year",
  random: "Random",
  romanTitle: "Roman numeral to number",
  romanLabel: "Roman numeral",
  romanPlaceholder: "Type or tap letters, for example MCMXCIV",
  padLabel: "Tap letters",
  deleteLast: "Delete last",
  manyTitle: "Convert a whole list",
  manyLabel: "One number or Roman numeral per line",
  manyPlaceholder: "1994\nMMXXVI\n49\nXLIX",
  dateTitle: "Date in Roman numerals",
  dayLabel: "Day",
  monthLabel: "Month",
  yearLabel: "Year",
  fillToday: "Use today",
  tableTitle: "Roman numeral table",
  fromLabel: "From",
  toLabel: "To",
  quickRanges: "Quick ranges",
  tapToCopy: "Tap a row to copy its Roman numeral.",
  optionsTitle: "Options",
  formLabel: "How to write numbers",
  caseLabel: "Letters",
  readLabel: "When reading Roman numerals",
  partsLabel: "What to write in Roman",
  sepLabel: "Separator",
  resultTitle: "Result",
  resultIdle: "Type something above and the answer appears here.",
  resultRoman: "Roman numeral",
  resultBreakdown: "How it is built",
  otherStandard: "Standard way",
  otherOld: "Old way (no subtraction)",
  resultNumber: "Number",
  resultStandard: "Standard form",
  resultReading: "How it is read",
  resultDate: "Date in Roman numerals",
  resultDay: "Day",
  resultMonth: "Month",
  resultYear: "Year",
  manyCutNote: "Only the first 2,000 lines or 100,000 characters were converted.",
  copy: "Copy",
  copyFailed: "Could not copy. Select the text and copy it by hand.",
  copyPairs: "Copy as list",
  paste: "Paste",
  pasted: "Pasted.",
  pasteFailed: "Could not read the clipboard. Paste into the box by hand.",
  pasteEmpty: "The clipboard is empty.",
  loadExample: "Load example",
  loaded: "Example loaded.",
  share: "Share",
  clear: "Clear",
  cleared: "Cleared.",
  download: "Download CSV",
  resetAll: "Reset all",
  tapAgain: "Tap Reset all again within 5 seconds to confirm.",
  resetDone: "Everything is back to the defaults.",
  headlineIdle: "Type a number or a Roman numeral",
  limitsTitle: "What this tool can do, and its limits",
  limits: [
    "Standard Roman numerals cover 1 to 3999. There is no zero, no negative number and no decimal. Bigger numbers need an overline, which this tool does not write.",
    "Standard form uses IV, IX, XL, XC, CD and CM and repeats a letter at most three times. Old style (IIII, VIIII) is an option, and many clock faces use IIII.",
    "Reading is strict by default, so IIII or VX are flagged. Choose Accept old forms too to read them anyway.",
    "Dates are written day, month, year in the Gregorian calendar, for years 1 to 3999. No other calendar is used.",
    "Many at once reads up to 2,000 lines or 100,000 characters. The screen shows the first 300 rows, while Copy and Download include every row.",
    "It converts and lists numerals. It does not add or subtract Roman numerals.",
    "Nothing is uploaded. Your options and typed values are saved in this browser only.",
  ],
  csvLabels: {
    input: "Input",
    result: "Result",
    status: "Status",
    number: "Number",
    roman: "Roman",
  },
  copiedRow: (label: string): string => "Copied: " + label,
  saved: (name: string): string => "Saved " + name,
  rangeChip: (from: string, to: string): string => from + " to " + to,
  tableInfo: (count: number): string => String(count) + " rows",
  tableMore: (shown: number, total: number): string =>
    "Showing the first " + String(shown) + " of " + String(total) + " rows. Copy and Download include all of them.",
  manySummary: (good: number, bad: number): string =>
    bad === 0 ? String(good) + " converted" : String(good) + " converted, " + String(bad) + " need a look",
  manyShownNote: (shown: number, total: number): string =>
    "Showing the first " + String(shown) + " of " + String(total) + " lines. Copy and Download include all of them.",
  lineLabel: (index: number, input: string): string => "Line " + String(index) + ": " + input,
  headlineNumber: (n: number, roman: string): string => String(n) + " = " + roman,
  headlineRoman: (letters: string, n: number): string => letters + " = " + String(n),
  headlineMany: (good: number, bad: number): string =>
    bad === 0 ? String(good) + " converted" : String(good) + " converted, " + String(bad) + " need a look",
  headlineDate: (text: string): string => "Date: " + text,
  headlineTable: (from: number, to: number, count: number): string =>
    "Table: " + String(from) + " to " + String(to) + " (" + String(count) + " rows)",
};
