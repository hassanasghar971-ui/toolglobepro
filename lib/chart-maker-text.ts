/* All user-facing strings for the chart maker. */

const rowsWord = (n: number): string => (n === 1 ? "1 row" : String(n) + " rows");

export const T = {
  seriesWord: "Series",
  otherWord: "Other",
  kindTitle: "Chart type",
  kinds: { column: "Column", bar: "Bar", line: "Line", pie: "Pie", donut: "Donut" },
  inputLabel: "Your data, one row per line",
  inputHelp:
    "Write a label, then a number, like: Jan, 120. Add more numbers after it to draw more series. A first line with names (Month, Sales, Costs) becomes the legend.",
  placeholder: "Jan, 120\nFeb, 150\nMar, 90",
  loadExample: "Load example",
  exampleTitle: "Sales and costs",
  paste: "Paste",
  pickFile: "Pick a CSV or text file",
  clear: "Clear",
  reading: "Reading file...",
  optionsTitle: "Look of the chart",
  titleLabel: "Chart title (optional)",
  prefixLabel: "Before numbers (like $ or Rs)",
  suffixLabel: "After numbers (like %)",
  paletteTitle: "Colours",
  palettes: { fresh: "Fresh", ocean: "Ocean", warm: "Warm", safe: "Colour-blind safe" },
  sizeTitle: "Picture size",
  sizes: { wide: "Wide 1200\u00d7675", square: "Square 1080\u00d71080", tall: "Tall 1080\u00d71350" },
  bgTitle: "Background",
  bgs: { white: "White", dark: "Dark", clear: "Transparent" },
  bgClearNote: "Transparent shows the page colour here. The saved PNG or SVG has no background.",
  sortTitle: "Order of rows",
  sorts: { off: "As typed", desc: "Largest first", asc: "Smallest first" },
  sortNote: "Order is not used for line charts.",
  showValues: "Show numbers",
  grid: "Grid lines",
  saved: (t: string): string => "Saved in this browser at " + t + " (your data and options stay on this phone).",
  notSaved: "Data could not be saved in this browser. The tool still works.",
  resultTitle: "Your chart",
  emptyHint: "Type or paste your numbers above. Tap Load example to see a chart at once.",
  previewAlt: (kind: string, rows: number, series: number, title: string): string =>
    (title === "" ? "" : title + ". ") + kind + " chart with " + rowsWord(rows) + (series > 1 ? " and " + String(series) + " series" : "") + ".",
  downloadPng: "Download PNG",
  downloadSvg: "Download SVG",
  copySvg: "Copy SVG code",
  pngSaved: "PNG saved.",
  svgSaved: "SVG saved.",
  copied: "Copied.",
  copyFail: "Copy was blocked. Use Download SVG instead.",
  pngFail: "The picture could not be made. Try Download SVG, or choose a smaller size.",
  backupTitle: "Backup and restore",
  backupHelp:
    "Your data is kept only in this browser. Download a backup file to keep a copy or to move it to another phone.",
  backup: "Download backup",
  restore: "Restore from backup",
  backupSaved: "Backup saved.",
  restoreOk: "Backup restored.",
  restoreBad: "That file is not a ToolGlobe chart backup. Pick the .json file you downloaded here.",
  noteSkipped: (n: number): string =>
    n === 1
      ? "1 row had no readable number and was left out."
      : String(n) + " rows had no readable number and were left out.",
  noteBad: (n: number): string =>
    n === 1
      ? "1 cell could not be read as a number and was counted as 0."
      : String(n) + " cells could not be read as numbers and were counted as 0.",
  noteIgnored: (n: number): string =>
    n === 1
      ? "1 value of zero or less was left out of the pie."
      : String(n) + " values of zero or less were left out of the pie.",
  noteGrouped: (n: number): string => String(n) + " small slices were joined into Other.",
  noteRowsCut: (n: number): string => rowsWord(n) + " past the limit of 200 were left out.",
  noteSeriesCut: (n: number): string =>
    n === 1
      ? "1 extra number column past the limit of 6 was left out."
      : String(n) + " extra number columns past the limit of 6 were left out.",
  noteFirstOnly: "Pie and donut charts use only the first column of numbers.",
  noteCrowded: "There are many rows, so some labels may be hidden or small. Fewer rows read better.",
  reasons: {
    toolong: "This data is longer than 50,000 characters. Use fewer rows.",
    nodata: "No usable rows were found. Each row needs a label and a number, like: Jan, 120.",
    nopositive:
      "A pie or donut needs at least one number above zero. Try a Column or Bar chart for zero or negative numbers.",
  },
  crash:
    "Something went wrong while drawing. Your data is still there. Tap Reset, or reload the page and try again.",
  tooBig: (name: string): string => name + " is bigger than 1 MB, so it is not a normal data file.",
  readFail: (name: string): string => "Could not read " + name + ". Tap Refresh, then pick the file again.",
  fileLoaded: (name: string): string => name + " loaded.",
  pasteEmpty: "The clipboard is empty.",
  pasteFail: "Paste was blocked. Press and hold in the box, then choose Paste.",
  exampleLoaded: "Example loaded.",
  resetDone: "Everything was reset.",
  undone: "Undone.",
  undo: "Undo",
  reset: "Reset",
  tapAgain: "Tap again to reset",
  refresh: "Refresh page",
  headIdle: "Add numbers to draw a chart",
  head: (kind: string, rows: number, series: number): string =>
    kind + " chart, " + rowsWord(rows) + (series > 1 ? ", " + String(series) + " series" : ""),
  headError: "Something went wrong",
  limitsTitle: "What this tool can do, and its limits",
  limits: [
    "It draws column, bar, line, pie and donut charts from numbers you type or paste, and saves them as PNG or SVG.",
    "Each row is a label followed by one or more numbers. Commas, semicolons and tabs all work, so you can paste straight from a spreadsheet.",
    "Pie and donut charts use the first column of numbers and need values above zero. More than 12 slices are joined into Other.",
    "Axes always start at zero and use round steps. You cannot set your own axis range yet.",
    "There are no axis titles. Put what the numbers mean in the chart title.",
    "It does not read .xlsx files, draw stacked or combined charts, or fit trend lines.",
    "Labels are clipped or hidden when there is not enough room, so keep labels short and rows few.",
    "Letters are drawn with your device's fonts. Some scripts may look different in the SVG on another device.",
    "Limits: 50,000 characters, 200 rows and 6 number columns per chart.",
  ],
  privacy: "Your numbers are turned into a chart on this device. Nothing is uploaded.",
};
