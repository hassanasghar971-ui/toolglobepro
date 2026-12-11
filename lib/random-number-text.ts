const COIN_COIN = { id: "coin", label: "Coin flip", first: "Heads", second: "Tails" };
const COIN_YESNO = { id: "yesno", label: "Yes or No", first: "Yes", second: "No" };

export const RANDOM_TEXT = {
  tabsLabel: "Choose a generator",
  tabs: [
    { id: "numbers", label: "Numbers" },
    { id: "dice", label: "Dice" },
    { id: "coin", label: "Coin" },
    { id: "lottery", label: "Lottery" },
  ],
  tabLabel: (id: string): string => {
    switch (id) {
      case "dice":
        return "Dice";
      case "coin":
        return "Coin";
      case "lottery":
        return "Lottery";
      default:
        return "Numbers";
    }
  },
  generateLabel: (id: string): string => {
    switch (id) {
      case "dice":
        return "Roll dice";
      case "coin":
        return "Flip";
      case "lottery":
        return "Draw numbers";
      default:
        return "Generate";
    }
  },

  resultTitle: "Your result",
  hintNumbers: "Tap Generate to get a random number.",
  hintDice: "Tap Roll dice to throw your dice.",
  hintCoin: "Tap Flip to toss the coin.",
  hintLottery: "Tap Draw numbers to get your lines.",
  statCount: "Numbers drawn",
  statSum: "Sum",
  statAverage: "Average",
  statLowest: "Smallest",
  statHighest: "Largest",
  settingsTitle: "Settings",

  numberPresets: [
    { label: "1 to 10", min: "1", max: "10", decimals: "0" },
    { label: "1 to 100", min: "1", max: "100", decimals: "0" },
    { label: "1 to 1000", min: "1", max: "1000", decimals: "0" },
    { label: "0 to 1 (decimals)", min: "0", max: "1", decimals: "4" },
    { label: "6 digits", min: "100000", max: "999999", decimals: "0" },
  ],
  minLabel: "Smallest number",
  maxLabel: "Largest number",
  countLabel: "How many numbers",
  decimalsLabel: "Decimal places",
  swapButton: "Swap smallest and largest",
  rangeInfo: (size: string): string => "Different values in this range: " + size,
  uniqueLabel: "No repeats",
  uniqueHelp: "When on, every number in the result is different, like drawing from a hat.",
  sortLabel: "Order",
  sortOptions: [
    { id: "none", label: "As drawn" },
    { id: "asc", label: "Low to high" },
    { id: "desc", label: "High to low" },
  ],
  separatorLabel: "Show numbers with",
  separatorOptions: [
    { id: "comma", label: "Commas" },
    { id: "space", label: "Spaces" },
    { id: "newline", label: "New lines" },
  ],
  digitsLabel: "Digit style",
  digitOptions: [
    { id: "standard", label: "0 1 2 3" },
    { id: "arabic", label: "\u0660 \u0661 \u0662 \u0663" },
    { id: "persian", label: "\u06F0 \u06F1 \u06F2 \u06F3" },
  ],

  diceQuickLabel: "Quick rolls",
  diceQuick: [
    { label: "1d6", count: "1", sides: "6", drop: "0", mod: "0" },
    { label: "2d6", count: "2", sides: "6", drop: "0", mod: "0" },
    { label: "1d20", count: "1", sides: "20", drop: "0", mod: "0" },
    { label: "4d6 drop lowest", count: "4", sides: "6", drop: "1", mod: "0" },
    { label: "1d100", count: "1", sides: "100", drop: "0", mod: "0" },
  ],
  sidesLabel: "Sides on each die",
  sidePresets: ["4", "6", "8", "10", "12", "20", "100"],
  sidesField: "Sides (2 to 1,000)",
  diceCountLabel: "Number of dice",
  dropLabel: "Drop the lowest dice",
  modifierLabel: "Add or subtract",
  diceRolled: "Roll",
  diceRollsLabel: "Dice",
  diceModifierLabel: "Modifier",
  diceTotal: "Total",
  diceSum: "Kept dice",
  diceHighest: "Highest die",
  diceLowest: "Lowest die",
  droppedNote: "Crossed-out dice were dropped. In the copied text they appear in brackets.",

  coinModeLabel: "What to flip",
  coinModes: [COIN_COIN, COIN_YESNO],
  coinDefault: COIN_COIN,
  flipsLabel: "How many flips",
  flipPresets: ["1", "10", "100", "1000"],
  coinStreak: "Longest streak",
  coinSequence: "Sequence",

  lotteryPresets: [
    { label: "6 of 49", main: "6", max: "49", bonus: "0", bonusMax: "10" },
    { label: "5 of 50 + 2 of 12", main: "5", max: "50", bonus: "2", bonusMax: "12" },
    { label: "5 of 69 + 1 of 26", main: "5", max: "69", bonus: "1", bonusMax: "26" },
    { label: "1 of 100 (raffle)", main: "1", max: "100", bonus: "0", bonusMax: "10" },
  ],
  mainPickLabel: "Main numbers to pick",
  mainMaxLabel: "Picked from 1 to",
  bonusPickLabel: "Bonus numbers to pick (0 for none)",
  bonusMaxLabel: "Bonus picked from 1 to",
  linesLabel: "Number of lines",
  lineWord: "Line",
  oddsLabel: "Odds for one line",
  oddsLive: (odds: string): string => "Chance for one line to match a draw exactly: 1 in " + odds,
  lotteryNote: "Lottery rules change, so check the format of your own game. Random picks do not improve your odds.",

  historyTitle: "Recent results",
  copyOne: "Copy",
  clearHistory: "Clear history",

  barIdle: "Tap the button to get a result",
  barNumbers: (count: number, preview: string): string =>
    count === 1 ? preview : String(count) + " numbers: " + preview + (count > 3 ? " ..." : ""),
  barDice: (notation: string, total: number): string => notation + " = " + String(total),
  barFlips: (count: number, first: string, firstCount: number, second: string, secondCount: number): string =>
    String(count) + " flips: " + first + " " + String(firstCount) + ", " + second + " " + String(secondCount),
  barLottery: (lines: number): string => (lines === 1 ? "1 line drawn" : String(lines) + " lines drawn"),
  copyButton: "Copy result",
  downloadButton: "Download .txt",
  shareButton: "Share",
  resetButton: "Reset all",
  resetConfirm: "Tap again to reset",

  copied: "Result copied.",
  copyFailed: "Could not copy. Select the result and copy it by hand.",
  nothingYet: "Nothing to use yet. Generate a result first.",
  resetArm: "Tap Reset all again within 5 seconds to clear your settings and history.",
  resetDone: "Everything is back to the starting settings.",
  downloaded: "File saved.",
  historyCleared: "History cleared.",
  shareTitle: "Random result",
  fileName: "random-numbers.txt",

  limitsTitle: "What this generator can do, and its limits",
  limits: [
    "It generates results. It does not record, schedule or verify draws.",
    "Randomness comes from your browser's secure random source. There is no seed, so a sequence cannot be replayed.",
    "It is not a certified draw. For regulated lotteries, legal raffles or anything where money or rules depend on proof, use a certified or witnessed process.",
    "Numbers: up to 10,000 at once, between -9,000,000,000,000,000 and 9,000,000,000,000,000, with up to 10 decimal places.",
    "No repeats works only when the range holds enough different values.",
    "Dice: up to 100 dice with 2 to 1,000 sides each, and a modifier up to 100,000.",
    "Coin: up to 10,000 flips. The sequence shows the first 300.",
    "Lottery: up to 50 lines, 50 main numbers and 10 bonus numbers, with numbers up to 100,000. Odds assume each number is drawn once from its own pool.",
    "Picking numbers here does not change your chance of winning any lottery.",
    "Results and history stay on this page. Only your settings are saved, in this browser.",
    "Labels are English only for now. You can show digits in Arabic-Indic or Persian style, and Arabic or Persian digits are understood when you type them.",
  ],

  errorText: (code: string): string => {
    switch (code) {
      case "min":
        return "The smallest number is not a valid number. Use digits like 1, -5 or 2.5.";
      case "max":
        return "The largest number is not a valid number. Use digits like 100, -5 or 2.5.";
      case "decimals":
        return "Decimal places must be a whole number from 0 to 10.";
      case "count":
        return "How many numbers must be a whole number from 1 to 10,000.";
      case "range":
        return "Numbers must stay between -9,000,000,000,000,000 and 9,000,000,000,000,000 once decimals are counted.";
      case "order":
        return "The smallest number is higher than the largest. Tap Swap to fix it.";
      case "unique":
        return "You asked for more different numbers than this range holds. Lower the amount or widen the range.";
      case "diceCount":
        return "Number of dice must be a whole number from 1 to 100.";
      case "diceSides":
        return "Sides must be a whole number from 2 to 1,000.";
      case "diceDrop":
        return "Dropped dice must be a whole number from 0 up to one less than the number of dice.";
      case "diceModifier":
        return "The modifier must be a whole number from -100,000 to 100,000.";
      case "flips":
        return "How many flips must be a whole number from 1 to 10,000.";
      case "mainPick":
        return "Main numbers to pick must be a whole number from 1 to 50.";
      case "mainMax":
        return "The highest main number must be a whole number, at least as big as how many you pick, up to 100,000.";
      case "bonusPick":
        return "Bonus numbers must be a whole number from 0 to 10.";
      case "bonusMax":
        return "The highest bonus number must be a whole number, at least as big as how many bonus numbers you pick, up to 100,000.";
      case "lines":
        return "Lines must be a whole number from 1 to 50.";
      default:
        return "Something in the settings could not be read.";
    }
  },
};
