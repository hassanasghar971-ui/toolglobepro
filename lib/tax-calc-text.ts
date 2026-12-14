export const TAB_TEXT: { [key: string]: string } = {
  single: "Add or remove tax",
  discount: "Discount and tax",
  bill: "Bill with many items",
};

export const DIR_TEXT: { [key: string]: string } = {
  add: "Add tax",
  remove: "Remove tax",
};

export const KIND_TEXT: { [key: string]: string } = {
  percent: "Percent off",
  amount: "Amount off",
};

export const GROUP_TEXT: { [key: string]: string } = {
  intl: "1,234,567",
  indian: "12,34,567",
  none: "No commas",
};

export const TAX_TEXT = {
  intro:
    "Type a price, pick a tax rate, and the answer shows at once. Everything runs in your browser and nothing is uploaded.",
  tabsLabel: "Calculator type",
  tabs: TAB_TEXT,
  dirs: DIR_TEXT,
  kinds: KIND_TEXT,
  groups: GROUP_TEXT,

  singleTitle: "Your price",
  discountTitle: "Your price and discount",
  billTitle: "Your items",
  resultTitle: "Result",
  totalsTitle: "Bill totals",
  settingsTitle: "Display options",
  limitsTitle: "What this tool can do, and its limits",

  amountBefore: "Price before tax",
  amountWith: "Price with tax included",
  amountHint: "A plain number, for example 1250.50. Commas are fine.",
  priceLabel: "Original price",
  rateLabel: "Tax rate (%)",
  rateHint: "For example 18 or 7.5. Use the rate on your invoice or from your tax office.",
  rateDiscountLabel: "Tax rate (%) added after the discount, 0 for none",
  rateBillLabel: "Default tax rate (%) for items with no rate of their own",
  discKindLabel: "Type of discount",
  discValuePercent: "Discount (%)",
  discValueAmount: "Discount amount",
  discHint: "Leave it empty for no discount.",
  includeLabel: "The prices I type already include tax",
  lineName: "Item name (optional)",
  lineAmount: "Price each",
  lineQty: "Qty",
  lineRate: "Rate %",
  addLine: "Add item",
  removeLine: "Remove",
  lineNo: (n: number): string => "Item " + n,
  lineResult: (net: string, tax: string, gross: string): string =>
    "Before tax " + net + ", tax " + tax + ", total " + gross,
  lineBad: "Check the numbers on this item. It is left out of the totals.",

  currencyLabel: "Currency sign or code",
  currencyNone: "None",
  currencyCustom: "Or type your own (up to 6 characters)",
  decimalsLabel: "Decimal places",
  groupingLabel: "Number style",
  splitLabel: "Split the tax into two equal halves (for example CGST and SGST)",

  beforeTax: "Price before tax",
  withTax: "Price with tax",
  original: "Original price",
  afterDiscount: "Price after discount",
  youPay: "You pay",
  taxAt: (rate: string): string => "Tax (" + rate + "%)",
  taxIn: (rate: string): string => "Tax included (" + rate + "%)",
  half: (n: number, rate: string): string => "Tax half " + n + " (" + rate + "%)",
  saveAt: (percent: string): string => "You save (" + percent + "% off)",
  netTotal: "Total before tax",
  taxTotal: "Total tax",
  grandTotal: "Grand total",
  colRate: "Rate",
  colNet: "Before tax",
  colTax: "Tax",
  colTotal: "Total",

  emptyResult: "Type a price above and the result will appear here.",
  emptyBill: "Add a price to at least one item to see the totals.",
  headlineEmpty: "Type a price to see the result",
  billHeadline: (count: number, total: string): string =>
    count + (count === 1 ? " item, total " : " items, total ") + total,

  amountBad: "The price must be a plain number, for example 1250.50.",
  rateBad: "The tax rate must be a number from 0 to 100.",
  discPercentBad: "A percent discount must be a number from 0 to 100.",
  discAmountBad: "The discount must be a plain number.",
  linesBad: (n: number): string =>
    n + (n === 1 ? " item has" : " items have") + " a number that cannot be read and is left out of the totals.",

  copyResult: "Copy result",
  copyBill: "Copy bill",
  copyTotal: "Copy total",
  copy: "Copy",
  paste: "Paste amount",
  reverse: "Reverse it",
  example: "Load example",
  share: "Share",
  downloadCsv: "Download CSV",
  clearLines: "Clear items",
  clearSure: "Tap again to clear",
  reset: "Reset all",
  resetSure: "Tap again to reset",

  copiedResult: "Copied the result.",
  copiedTotal: "Copied the total.",
  copiedRow: (label: string): string => "Copied: " + label + ".",
  copyFailed: "Could not copy. Select the text and copy it by hand.",
  nothingToCopy: "Nothing to copy yet.",
  pasted: (value: string): string => "Pasted " + value + ".",
  pasteEmpty: "No number found in the clipboard.",
  pasteDenied: "Could not read the clipboard. Long-press the box and choose Paste.",
  exampleLoaded: "Example loaded.",
  resetDone: "Everything was reset.",
  cleared: "Items cleared.",
  maxLines: (n: number): string => "A bill can hold up to " + n + " items.",
  savedCsv: "Saved bill.csv.",

  titleAdd: (rate: string): string => "Add tax at " + rate + "%",
  titleRemove: (rate: string): string => "Remove tax at " + rate + "%",
  titleDiscount: (rate: string): string => "Discount, then tax at " + rate + "%",
  reportBillTitle: (include: boolean): string =>
    include ? "Bill (prices include tax)" : "Bill (prices exclude tax)",
  unnamed: "Item",
  textLine: (
    i: number,
    name: string,
    qty: string,
    unit: string,
    rate: string,
    net: string,
    tax: string,
    gross: string,
  ): string =>
    i + ". " + name + ", " + qty + " x " + unit + ", " + rate + "% tax: net " + net + ", tax " + tax + ", total " + gross,
  groupLine: (rate: string, net: string, tax: string, gross: string): string =>
    rate + "%: net " + net + ", tax " + tax + ", total " + gross,
  csvLabels: {
    name: "Item",
    qty: "Qty",
    unit: "Price each",
    rate: "Rate %",
    net: "Before tax",
    tax: "Tax",
    gross: "Total",
    total: "Total",
  } as { [key: string]: string },

  limits: [
    "It does not know your country's tax rates, exemptions or rules. You type the rate. Rates change and can differ by item and place, so use the rate on your invoice or from your tax office.",
    "Every amount is rounded to the decimal places you choose, item by item. Bill totals add the rounded items, so an official invoice that rounds differently can be a cent or two away.",
    "This is arithmetic, not tax, legal or accounting advice. For filing or official invoices, follow your tax office rules or your accounting software.",
    "Prices up to 1,000,000,000,000, tax rates from 0 to 100, and up to 100 items in a bill.",
    "One tax rate per item. No tax on tax, withholding, reverse charge or special schemes. Splitting the tax is simple halving, and the second half takes any leftover cent.",
    "The currency sign is only a label. There is no currency conversion and no live rates.",
    "Nothing is uploaded. Your options, typed numbers and item names are saved in this browser on this device only, so clearing your browser data removes them.",
  ] as string[],
};
