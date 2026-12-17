/* All user-facing strings for the zakat calculator. */

const FIELD_NAMES: Record<string, string> = {
  cash: "Cash in hand",
  bank: "Money in bank accounts",
  goldWeight: "Gold weight",
  goldPrice: "Gold price",
  silverWeight: "Silver weight",
  silverPrice: "Silver price",
  investments: "Shares, funds and savings certificates",
  business: "Business goods and trade money",
  owed: "Money owed to you",
  other: "Other wealth that counts",
  debts: "Debts you must pay soon",
  bills: "Unpaid bills and wages",
  ownNisab: "Your own nisab amount",
  gold: "Gold",
  silver: "Silver",
  rate: "Zakat rate",
};

const LINE_NAMES: Record<string, string> = {
  cash: "Cash in hand",
  bank: "Bank accounts",
  gold: "Gold",
  silver: "Silver",
  investments: "Shares and funds",
  business: "Business goods",
  owed: "Money owed to you",
  other: "Other wealth",
};

const NISAB_NAMES: Record<string, string> = {
  silver: "Silver nisab",
  gold: "Gold nisab",
  own: "My own amount",
};

const NISAB_HELP: Record<string, string> = {
  silver:
    "612.36 g of silver, which is 52.5 tola. It is the lower amount, so more people reach it. Scholars differ on which nisab to use.",
  gold: "87.48 g of gold, which is 7.5 tola. It is the higher amount. Scholars differ on which nisab to use.",
  own: "Type the nisab amount that your scholar or local authority gives you.",
};

const UNIT_NAMES: Record<string, string> = {
  gram: "Grams",
  tola: "Tola (11.664 g)",
};

export const T = {
  privacyNote:
    "Nothing you type leaves this phone. There is no upload, no account and no price feed.",
  settingsTitle: "Nisab and rate",
  nisabLabel: "Which nisab do you follow?",
  nisabNames: NISAB_NAMES,
  nisabHelp: NISAB_HELP,
  unitLabel: "Weight unit for gold and silver",
  unitNames: UNIT_NAMES,
  unitHint:
    "Changing the unit does not convert numbers you already typed. Check your weights and prices after a change.",
  currencyLabel: "Currency label (optional)",
  currencyHint: "Shown in front of results only, for example Rs, USD or AED.",
  rateLabel: "Zakat rate in percent",
  rateHint: "The usual rate is 2.5. Change it only if your scholar tells you to.",
  ownNisabHint: "Type the nisab as an amount of money.",

  assetsTitle: "What you own",
  assetsHint: "Leave a box empty if it does not apply. Type numbers only.",
  metalsTitle: "Gold and silver",
  priceHint:
    "Type today's price from your jeweller or market, per the same unit as the weight. This page has no price feed.",
  debtsTitle: "What you owe",
  debtsHint:
    "Debts and bills that are due soon. Ask your scholar how to count long loans such as a mortgage.",
  fieldNames: FIELD_NAMES,
  gramWord: "grams",
  tolaWord: "tola",
  weightLabel: (metal: string, unit: string): string =>
    metal + " you own, in " + unit,
  priceLabel: (metal: string, unit: string): string =>
    metal + " price per " + (unit === "tola" ? "tola" : "gram"),

  loadExample: "Load example",
  exampleNote: "Example numbers only. They are not today's prices.",

  resultTitle: "Your result",
  lineNames: LINE_NAMES,
  rowAssets: "Total wealth counted",
  rowOwed: "Minus what you owe",
  rowNet: "Net wealth",
  nisabRow: (name: string): string => "Nisab (" + name + ")",
  rowRate: "Zakat rate",
  rowZakat: "Zakat due",
  unknown: "not known yet",

  statusDue:
    "Your net wealth reaches the nisab, so zakat is due on it by this count.",
  statusBelow:
    "Your net wealth is below the nisab, so no zakat is due by this count.",
  statusNeed:
    "I cannot compare with the nisab yet. Type the price for your chosen nisab, or your own nisab amount.",
  statusEmpty: "Type your amounts, or tap Load example, to see a result.",
  statusFailed:
    "Something went wrong while counting. Press Reset and type the numbers again, or reload the page.",

  headDue: (amount: string): string => "Zakat due: " + amount,
  headBelow: "Below nisab: no zakat due",
  headNeed: "Add a price or nisab to finish",
  headEmpty: "Type amounts to see zakat",
  headFailed: "Could not count: press Reset",

  issueText: (code: string, field: string): string => {
    const name = FIELD_NAMES[field] ?? field;
    if (code === "bad") {
      return (
        "Cannot read the number in '" +
        name +
        "'. Use digits only, like 1500 or 1,500.50. It is counted as 0 for now."
      );
    }
    if (code === "noPrice") {
      return name + " weight has no price, so it is worth 0 here. Type the price per unit.";
    }
    if (code === "noNisab") {
      return field === "own"
        ? "Type your own nisab amount to finish the count."
        : "Type the " + name.toLowerCase() + " price to find the nisab.";
    }
    if (code === "rateBad") {
      return "The rate must be above 0 and at most 100. I used 2.5 instead.";
    }
    return "Check the numbers you typed.";
  },

  copy: "Copy",
  copyRow: (label: string): string => "Copy " + label,
  copySummary: "Copy summary",
  downloadSummary: "Download .txt",
  share: "Share",
  undo: "Undo",
  reset: "Reset",
  resetArmed: "Tap again to clear",
  resetHint: "Tap Reset again within 5 seconds to clear everything.",

  exampleLoaded: "Example loaded. Undo brings back what you had.",
  undone: "Undone.",
  cleared: "Cleared. Undo brings it back.",
  copiedSummary: "Summary copied.",
  copiedValue: "Copied.",
  copyFailed: "Could not copy. Select the text and copy it by hand.",
  savedAt: (t: string): string => "Saved in this browser at " + t,
  notSaved:
    "Not saved: this browser blocks storage. Use Download backup to keep your numbers.",
  downloaded: "File downloaded.",
  linkCopied: "Share link copied. It holds your numbers in plain text.",
  linkLoaded: "Numbers loaded from a share link. Undo brings back what you had.",
  linkBad: "That share link could not be read, so I kept your saved numbers.",

  backupTitle: "Backup, restore and share",
  backupText:
    "Your numbers are saved in this browser only. Make a backup file before you clear browser data or change phone.",
  backupBtn: "Download backup",
  restoreBtn: "Restore backup",
  restoreHint: "Pick a file made by Download backup on this page.",
  restoreOk: "Backup restored. Undo brings back what you had.",
  restoreErr: (reason: string): string => {
    if (reason === "toobig") {
      return "That file is too big to be a backup from this page. Pick the zakat-calculator-backup.json file you saved.";
    }
    if (reason === "unreadable") {
      return "Your phone would not let me read that file. Pick it again, or press Refresh page and try once more.";
    }
    if (reason === "badjson") {
      return "That file could not be read as a backup. Pick the zakat-calculator-backup.json file you saved earlier.";
    }
    return "That file was not made by this page. Pick a file saved with Download backup here.";
  },
  linkBtn: "Copy share link",
  linkWarn:
    "A share link carries your numbers in plain text. Send it only to someone you trust.",
  refreshPage: "Refresh page",

  limitsTitle: "What this tool can do, and its limits",
  limits: [
    "It adds up what you type, takes off what you owe, and compares the net amount with the nisab. It cannot check that your numbers are right.",
    "Zakat is due only on wealth held for a full lunar year (hawl). This page does not track dates.",
    "Scholars differ on the nisab to use, on jewellery worn every day, on shares, and on long loans. Ask a qualified scholar about your own case.",
    "Gold and silver prices are typed by you. There is no live price feed, so type a current price.",
    "The result is a planning estimate. It is not a religious ruling and not financial or tax advice.",
    "Your numbers are saved in this browser only. A share link carries them in plain text.",
    "It counts zakat on wealth. It does not work out zakat al-fitr (fitrana).",
  ],

  summaryTitle: "Zakat estimate",
  summaryDate: (d: string): string => "Date: " + d,
  summaryNote:
    "Estimate only. Not a religious ruling. Check with a qualified scholar.",
};
