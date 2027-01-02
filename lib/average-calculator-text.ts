export const T = {
  tabAria: "Calculator type",
  tabs: {
    stats: "Mean, median, mode",
    weighted: "Weighted average",
  } as Record<string, string>,

  numbersTitle: "Your numbers",
  numbersHint:
    "Separate numbers with spaces, commas, semicolons or new lines. Use a dot for decimals. You can paste a spreadsheet column.",
  numbersPlaceholder: "Example: 12, 15, 18, 22, 22, 25",
  pairsTitle: "Value and weight, one pair per line",
  pairsHint:
    "Write the value, then its weight, on each line. A weight may end with %, for example 85, 30%.",
  pairsPlaceholder: "85, 30%\n90, 20%\n70, 50%",
  exampleStats: "2, 4, 4, 4, 5, 5, 7, 9",
  exampleWeighted: "85, 30%\n90, 20%\n70, 50%",
  foundNumbers: (n: number): string =>
    n === 1 ? "1 number found" : n + " numbers found",
  foundPairs: (n: number): string =>
    n === 1 ? "1 line used" : n + " lines used",

  loadExample: "Load example",
  paste: "Paste",
  copy: "Copy",
  copyAll: "Copy all",
  copyLink: "Copy link",
  download: "Download CSV",
  undo: "Undo",
  reset: "Reset",
  resetArmed: "Tap again to clear",

  decTitle: "Decimal places",
  decNames: {
    auto: "Auto",
    "0": "0",
    "2": "2",
    "4": "4",
    "6": "6",
  } as Record<string, string>,
  qTitle: "Quartile method",
  qNames: {
    halves: "Median of halves",
    inc: "Excel style",
  } as Record<string, string>,
  qHelp:
    "Quartiles can be worked out in more than one accepted way. If you are comparing with a spreadsheet or a textbook, try both.",

  resultTitle: "Results",
  workingTitle: "How it was worked out",
  emptyTitle: "Add some numbers",
  emptyText:
    "Type or paste numbers above and the results appear here at once. Tap Load example to see how it looks.",

  rowLabels: {
    count: "How many numbers",
    sum: "Sum",
    mean: "Mean (average)",
    median: "Median",
    mode: "Mode",
    min: "Smallest",
    max: "Largest",
    range: "Range",
    q1: "Lower quartile (Q1)",
    q3: "Upper quartile (Q3)",
    iqr: "Interquartile range",
    sdS: "Standard deviation (sample)",
    varS: "Variance (sample)",
    sdP: "Standard deviation (population)",
    varP: "Variance (population)",
    outliers: "Possible outliers",
    wmean: "Weighted average",
    sumW: "Total of the weights",
    sumVW: "Sum of value times weight",
    plain: "Plain average, weights ignored",
  } as Record<string, string>,
  rowShort: {
    mean: "Mean",
    median: "Median",
    mode: "Mode",
    wmean: "Weighted average",
  } as Record<string, string>,
  notes: {
    noMode: "No mode: no number repeats",
    needTwo: "Needs at least 2 numbers",
    needFour: "Needs at least 4 numbers",
    none: "None found",
  } as Record<string, string>,

  errors: {
    noNumbers:
      "Nothing there looks like a number. Type or paste numbers separated by spaces, commas or new lines, or tap Load example.",
    noPairs:
      "No usable lines yet. Write a value and a weight on each line, for example 85, 30%. Weights cannot be negative.",
    zeroW:
      "The weights add up to 0, so a weighted average cannot be worked out. Give at least one line a weight above 0.",
    fail:
      "Something went wrong while working this out. Tap Reset and try again. If you pasted a very large list, try fewer numbers.",
  } as Record<string, string>,
  badNote: (count: number, list: string[]): string =>
    "Left out " +
    count +
    (count === 1 ? " entry" : " entries") +
    " that could not be read as a number (for example " +
    list.join(", ") +
    "). Use a dot for decimals. Numbers above 1,000,000,000,000 are not accepted.",
  badLinesNote: (lines: number[]): string =>
    "Left out line " +
    lines.slice(0, 5).join(", ") +
    (lines.length > 5 ? " and more" : "") +
    ". Each line needs exactly two numbers: a value and a weight that is not negative.",
  tooManyNote: (max: number): string =>
    "That is more than the limit. Only the first " + max + " are used.",
  truncated: (max: number): string =>
    "That was too long. Only the first " + max + " characters are used.",

  stepText: (id: string, v: string[]): string => {
    const g = (i: number): string => v[i] ?? "";
    switch (id) {
      case "sorted":
        return "Put the numbers in order, smallest first: " + g(0);
      case "sum":
        return "Add them up: " + g(0) + " = " + g(1);
      case "mean":
        return "Mean: " + g(0) + " divided by " + g(1) + " numbers = " + g(2);
      case "medianOdd":
        return (
          "Median: the middle number is number " +
          g(0) +
          " in the ordered list, which is " +
          g(1)
        );
      case "medianEven":
        return (
          "Median: the two middle numbers are number " +
          g(0) +
          " and number " +
          g(1) +
          " (" +
          g(2) +
          " and " +
          g(3) +
          "). Their average is " +
          g(4)
        );
      case "mode":
        return (
          "Mode: " +
          g(0) +
          (g(0).includes(",") ? " (each appears " : " (appears ") +
          g(1) +
          " times, the most of any number)"
        );
      case "modeNone":
        return "Mode: every number appears only once, so there is no mode.";
      case "ss":
        return (
          "Spread: take each number's distance from the mean (" +
          g(1) +
          "), square it, and add the squares. Total = " +
          g(0)
        );
      case "varS":
        return (
          "Sample: " +
          g(0) +
          " divided by " +
          g(1) +
          " = variance " +
          g(2) +
          ". Its square root, the standard deviation, is " +
          g(3)
        );
      case "varP":
        return (
          "Population: " +
          g(0) +
          " divided by " +
          g(1) +
          " = variance " +
          g(2) +
          ". Its square root, the standard deviation, is " +
          g(3)
        );
      case "quart":
        return (
          "Quartiles: Q1 = " +
          g(0) +
          " and Q3 = " +
          g(1) +
          ", so the interquartile range is " +
          g(2)
        );
      case "fencesNone":
        return (
          "Outlier check: numbers below " +
          g(0) +
          " or above " +
          g(1) +
          " would be flagged (1.5 times the interquartile range beyond the quartiles). None are."
        );
      case "fences":
        return (
          "Outlier check: numbers below " +
          g(0) +
          " or above " +
          g(1) +
          " are flagged (1.5 times the interquartile range beyond the quartiles). Flagged: " +
          g(2)
        );
      case "wpairs":
        return "Multiply each value by its weight: " + g(0);
      case "wsumP":
        return "Add those products: " + g(0);
      case "wsumW":
        return "Add the weights: " + g(0);
      case "wmean":
        return (
          "Weighted average: " + g(0) + " divided by " + g(1) + " = " + g(2)
        );
      default:
        return "";
    }
  },

  csvMeasure: "Measure",
  csvValue: "Value",
  csvFile: "average-results.csv",

  headEmpty: "Add some numbers to see the results",
  copied: (what: string): string => "Copied: " + what,
  copiedAll: "Copied all results",
  copyFail: "Could not copy automatically. Select the text and copy it by hand.",
  linkCopied: "Link copied. It holds your numbers in plain text.",
  linkTooLong:
    "Too many numbers for a link (limit about 1,500 characters). Copy the results instead.",
  nothingYet: "Add some numbers first.",
  pasted: "Pasted",
  pasteFail:
    "Could not read the clipboard. Press and hold in the box and choose Paste.",
  exampleLoaded: "Example loaded",
  undone: "Undone",
  cleared: "Cleared. Tap Undo to bring it back.",
  armedNote: "Tap Reset again within 5 seconds to clear the numbers.",
  downloaded: "Downloaded average-results.csv",
  sharedLoaded: "Opened from a shared link.",
  sharedBad: "That link could not be read, so it was ignored.",

  limitsTitle: "What this tool can do, and its limits",
  limits: [
    "It works out the mean, median, mode, range, quartiles, standard deviation, variance and a simple outlier check for a list of numbers, and a weighted average for value and weight pairs.",
    "Up to 5,000 numbers and 100,000 characters at a time. Anything beyond that is left out, and the page tells you.",
    "A comma separates numbers, so 1,234 is read as 1 and 234. Use a dot for decimals and leave out thousands separators.",
    "Numbers above 1,000,000,000,000 are not accepted.",
    "Results are rounded for display. The sums use ordinary computer arithmetic, so extremely tiny differences can appear in the last digits.",
    "Quartiles depend on the method you pick. It changes Q1, Q3, the interquartile range and the outlier check.",
    "The outlier check is a common rule of thumb. It does not prove a number is wrong.",
    "Sample standard deviation suits a sample taken from a larger group. Population suits a list that is the whole group.",
    "It is a checking aid, not a replacement for statistical software.",
  ],
  privacy:
    "Everything is worked out in this browser. Your numbers are never uploaded and are not saved between visits. Only your option choices are remembered.",
  savedAt: (t: string): string => "Saved in this browser at " + t,
  savedHint: "Your option choices are saved in this browser as you change them.",
  shareWarn:
    "A shared link holds your numbers in plain text. Only share it if that is fine.",
};
