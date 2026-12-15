/* Every user-facing string for the Markdown table tool lives here. */

const P = "\u007c";
const BS = "\\";
const TICK = "\u0060";

function mdRow(cells: string[]): string {
  return P + " " + cells.join(" " + P + " ") + " " + P;
}

function plural(n: number, one: string, many: string): string {
  return String(n) + " " + (n === 1 ? one : many);
}

export const T = {
  lead: "Type into the grid or paste from a spreadsheet. The table is written for you as you go.",
  tabsLabel: "Tool sections",
  tabs: { build: "Build table", paste: "Paste data", guide: "Syntax guide" },

  gridTitle: "Your table",
  gridHint: "The first row is the header. Use the menu above each column to set its alignment.",
  loadExample: "Load example",
  addRow: "Add row",
  addCol: "Add column",
  swap: "Swap rows and columns",
  clearCells: "Clear cells",
  headerTag: "Header",
  align: {
    label: (n: number): string => "Alignment of column " + String(n),
    none: "Default",
    left: "Left",
    center: "Center",
    right: "Right",
  },
  delCol: (n: number): string => "Delete column " + String(n),
  delRow: (n: number): string => "Delete row " + String(n),
  cell: (r: number, c: number): string =>
    r === 0 ? "Header, column " + String(c) : "Row " + String(r) + ", column " + String(c),
  headerPh: (n: number): string => "Header " + String(n),

  outTitle: "Result",
  formatLabel: "Output format",
  formats: { markdown: "Markdown", html: "HTML" },
  pretty: "Align the columns in the text (easier to read)",
  copy: "Copy",
  outLabel: "Generated table",
  stats: (rows: number, cols: number): string =>
    plural(cols, "column", "columns") + ", " + plural(rows, "row", "rows") + " (header row included)",

  pasteTitle: "Paste your data",
  pasteHint: "Copy cells from a spreadsheet, or paste CSV text or an existing Markdown table.",
  pastePlaceholder: "Name, Role\nAsha, Designer\nBilal, Developer",
  modeLabel: "Separator",
  modes: {
    auto: "Auto-detect",
    tab: "Tab",
    comma: "Comma",
    semicolon: "Semicolon",
    markdown: "Markdown table",
  },
  makeTable: "Make table",
  clearBox: "Clear box",
  replaceNote: "Making a table replaces the current one. Undo brings it back.",

  barHeadline: (rows: number, cols: number): string => "Table: " + String(cols) + " by " + String(rows),
  copyFmt: { markdown: "Copy Markdown", html: "Copy HTML" },
  download: { markdown: "Download .md", html: "Download .html" },
  share: "Share",
  paste: "Paste",
  undo: "Undo",
  redo: "Redo",
  reset: "Reset",
  resetArmed: "Tap again to reset",

  kinds: {
    markdown: "Markdown table",
    tab: "tab-separated",
    comma: "comma-separated",
    semicolon: "semicolon-separated",
    single: "one-column",
  },

  n: {
    copied: "Copied to clipboard.",
    copyFail: "Copy was blocked by your browser. Long-press the result box and choose Copy.",
    downloaded: "File downloaded.",
    undone: "Undone.",
    redone: "Redone.",
    maxRows: (n: number): string => "A table can have up to " + String(n) + " rows.",
    maxCols: (n: number): string => "A table can have up to " + String(n) + " columns.",
    keepHeader: "Keep a header row and at least one more row.",
    keepCol: "Keep at least one column.",
    swapBig: (n: number): string =>
      "Swapping needs " + String(n) + " rows or fewer, because a table can have " + String(n) + " columns at most.",
    swapped: "Rows and columns swapped.",
    cleared: "All cells cleared. Undo brings them back.",
    madeTable: (r: number, c: number, kind: string): string =>
      "Table made from " + kind + " data: " + String(c) + " columns, " + String(r) + " rows. Undo brings the old one back.",
    trimmedWarn: (r: number, c: number): string =>
      "Your data was larger than the limit, so only the first " + String(r) + " rows and " + String(c) + " columns were kept.",
    exampleLoaded: "Example loaded. The Markdown is in the Result card.",
    pasteRedirect:
      "That looks like spreadsheet data, so it was moved to the Paste data tab. Check the separator, then press Make table.",
    clipBlocked: "Your browser blocked clipboard access. Paste into the box on the Paste data tab instead.",
    clipEmpty: "The clipboard is empty.",
    resetDone: "Everything was reset.",
    snippetCopied: "Snippet copied.",
  },

  err: {
    empty: "Paste some data first.",
    tooLong: (n: number): string => "That is more than " + String(n) + " characters. Paste a smaller part.",
    noMarkdown: "No Markdown table was found. A table needs a header line and a line of dashes such as ---.",
  },

  guideTitle: "How Markdown tables work",
  tryIt: "Try it",
  copySnippet: "Copy",
  guide: [
    {
      title: "The basic shape",
      body: "A table needs a header line, then a line of dashes, then one line per row. Each line is split into cells by the vertical bar character.",
      code: [mdRow(["Name", "Role"]), mdRow(["---", "---"]), mdRow(["Asha", "Designer"])].join("\n"),
    },
    {
      title: "Alignment with colons",
      body: "A colon on the left of the dashes aligns left, on both sides centers, on the right aligns right.",
      code: [mdRow(["Left", "Center", "Right"]), mdRow([":---", ":---:", "---:"]), mdRow(["a", "b", "c"])].join("\n"),
    },
    {
      title: "A vertical bar inside a cell",
      body: "Put a backslash in front of it so it is not read as a column break. This tool does that for you.",
      code: [mdRow(["Command", "Meaning"]), mdRow(["---", "---"]), mdRow(["a " + BS + P + " b", "Shows a bar"])].join("\n"),
    },
    {
      title: "A line break inside a cell",
      body: "Cells are one line each. To show two lines in one cell, write a br tag between them.",
      code: [mdRow(["Note"]), mdRow(["---"]), mdRow(["First<br>Second"])].join("\n"),
    },
    {
      title: "Links and styling in cells",
      body: "Inline Markdown such as links, bold text and code works inside cells in most viewers.",
      code: [
        mdRow(["Link", "Style"]),
        mdRow(["---", "---"]),
        mdRow(["[Docs](/docs)", "**bold** and " + TICK + "code" + TICK]),
      ].join("\n"),
    },
  ],

  limitsTitle: "What this tool can do, and its limits",
  limits: [
    "It writes the table syntax used by GitHub-style Markdown. A few very old or minimal Markdown viewers do not support tables at all.",
    "Each cell holds one line of plain text. Merged cells and multi-line cells are not part of Markdown tables, so they cannot be made.",
    "Line breaks pasted from a spreadsheet become a br tag inside the cell.",
    "Padding counts characters. Wide characters such as emoji or Chinese text can look uneven in plain text, although the table still renders correctly.",
    "HTML output keeps your text as written. Markdown styling inside cells is not converted to HTML.",
    "A table can have up to 200 rows and 20 columns, and pasted text up to 200,000 characters.",
    "Nothing is uploaded. A small table and your options are remembered in this browser only.",
  ],

  exampleCsv: "Item,Price,In stock\nNotebook,4.50,120\nPen,1.25,300\nBackpack,29.99,15",
};
