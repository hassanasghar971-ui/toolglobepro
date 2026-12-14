export const TAB_TEXT: { [key: string]: string } = {
  split: "Tip and split",
  uneven: "Split unevenly",
  table: "Tip table",
};

export const BASE_TEXT: { [key: string]: string } = {
  pre: "Tip on the bill before tax",
  post: "Tip on bill plus tax",
};

export const ROUND_TEXT: { [key: string]: string } = {
  none: "Exact amounts",
  personUp: "Round each share up",
  personNearest: "Round each share to nearest",
  totalUp: "Round the total up",
  totalNearest: "Round the total to nearest",
};

export const GROUP_TEXT: { [key: string]: string } = {
  intl: "1,234,567",
  indian: "12,34,567",
  none: "No commas",
};

export const TIP_TEXT = {
  copy: "Copy",
  copyFailed: "Could not copy. Select the text and copy it by hand.",
  copiedRow: (label: string) => "Copied: " + label + ".",
  copiedResult: "Result copied.",
  copiedShares: "Shares copied.",
  copiedTable: "Tip table copied.",
  pasted: (n: string) => "Pasted " + n + ".",
  pasteNone: "No number found in the clipboard.",
  pasteBlocked: "Could not read the clipboard. Paste the number into the box by hand.",
  csvSaved: "Saved shares.csv.",
  exampleLoaded: "Example loaded.",
  clearedPeople: "People cleared.",
  resetDone: "Everything is back to the defaults.",
  maxRows: (n: number) => "You can add up to " + n + " people.",

  headlineEmpty: "Type a bill to see the tip",
  headlineEmptyUneven: "Type what each person ordered",
  headlineEach: (v: string) => "Each person pays: " + v,
  headlineTotal: (v: string) => "Total: " + v,
  headlineUneven: (v: string, n: number) => "Total to share: " + v + " between " + n + (n === 1 ? " person" : " people"),
  emptyHint: "Type the bill above and the tip, total and each person's share appear here.",
  problemText: {
    bill: "The bill is not a number I can read. Use digits and one dot, like 84.50.",
    tax: "The tax is not a number I can read. Leave it empty if there is none.",
    tip: "The tip must be a number from 0 to 100.",
    people: "People must be a whole number from 1 to 100.",
  } as { [key: string]: string },
  itemsBad: (n: number) =>
    n === 1
      ? "1 amount cannot be read, so that person is left out of the totals."
      : n + " amounts cannot be read, so those people are left out of the totals.",

  billTitle: "The bill",
  billLabel: "Bill amount",
  taxLabel: "Tax on the bill (optional)",
  taxHint: "The tax amount from your receipt. Leave it empty if there is none.",
  peopleLabel: "People sharing the bill",
  fewer: "One person fewer",
  more: "One person more",
  tipTitle: "The tip",
  tipLabel: "Tip percent",
  tipHint: "Tap a chip or type your own, like 17.5.",
  resultTitle: "Result",

  rowBill: "Bill before tax",
  rowTax: "Tax",
  rowTip: (rate: string) => "Tip (" + rate + "%)",
  rowRounding: "Change from rounding",
  rowRealRate: "Real tip rate",
  rowTotal: "Total to pay",
  rowEach: "Each person pays",
  rowTipEach: "Tip per person",
  rowItems: "Items total",

  peopleTitle: "Who ordered what",
  personDefault: (n: number) => "Person " + n,
  nameLabel: "Name (optional)",
  namePlaceholder: "Name",
  amountLabel: "Items ordered",
  shareLine: (a: string, t: string, tip: string, total: string) =>
    "Items " + a + " + tax " + t + " + tip " + tip + " = " + total,
  badAmount: "This amount cannot be read.",
  remove: "Remove",
  unevenNote: "Tax and tip are shared in proportion to what each person ordered.",

  tableTitle: "Tip at a glance",
  tableHint: "Tap Use to switch to the Tip and split tab with that tip.",
  tableEmpty: "Type a bill above to see the table.",
  tableRowTitle: (rate: string) => rate + "% tip",
  tableDetail: (tip: string, total: string, each: string, people: number) =>
    people > 1
      ? "Tip " + tip + ", total " + total + ", each " + each
      : "Tip " + tip + ", total " + total,
  useRate: "Use",

  optionsTitle: "Options",
  currencyLabel: "Currency sign (only a label)",
  noSymbol: "None",
  customSymbol: "Or type your own sign",
  decimalsLabel: "Decimal places",
  styleLabel: "Number style",
  baseLabel: "Work out the tip on",
  roundLabel: "Rounding",

  limitsTitle: "What this tool can do, and its limits",
  limits: [
    "You choose the tip percent. The tool knows no country's tipping customs, so check what is normal where you are.",
    "If the receipt already has a service charge, set the tip to 0 or to a smaller extra amount.",
    "Amounts are rounded to the decimals you choose, so a share times the number of people can differ from the total by a cent or two.",
    "Bills up to 1,000,000,000, tips from 0 to 100 percent, up to 100 people in an even split and up to 30 people in an uneven split.",
    "Rounding up or to the nearest whole number changes the tip. The real tip rate is shown whenever that happens.",
    "The currency sign is only a label. There is no conversion and no connection to any payment app.",
    "Nothing is uploaded. Your options, typed numbers and names are saved in this browser only. Reset all clears them.",
  ],

  btnCopyResult: "Copy result",
  btnCopyShares: "Copy shares",
  btnCopyTable: "Copy table",
  btnPaste: "Paste bill",
  btnExample: "Load example",
  btnShare: "Share",
  btnCsv: "Download CSV",
  btnAddPerson: "Add person",
  btnClearPeople: "Clear people",
  btnClearArm: "Tap again to clear",
  btnReset: "Reset all",
  btnResetArm: "Tap again to reset",

  reportSplitTitle: "Tip and bill split",
  reportUnevenTitle: "Bill split by what each person ordered",
  reportTableTitle: "Tip table",
  peopleLine: (n: number) => "People: " + n,
  textLine: (label: string, value: string) => label + ": " + value,
  unevenLine: (name: string, a: string, t: string, tip: string, total: string) =>
    name + ": items " + a + " + tax " + t + " + tip " + tip + " = " + total,
  tableLine: (rate: string, tip: string, total: string, each: string, people: number) =>
    people > 1
      ? rate + "% tip: tip " + tip + ", total " + total + ", each " + each
      : rate + "% tip: tip " + tip + ", total " + total,
  csvLabels: {
    name: "Name",
    items: "Items",
    tax: "Tax",
    tip: "Tip",
    total: "Total",
    grand: "All",
  },
};
