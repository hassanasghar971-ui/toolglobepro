// File path: lib/fraction-calculator-text.ts (verify exact path in your repo)
export const T = {
  tabsLabel: "What do you want to do?",
  tabs: {
    calc: "Calculate",
    simplify: "Simplify",
    decimal: "Decimal to fraction",
  } as Record<string, string>,
  inputTitle: "Your numbers",
  exampleBtn: "Load example",
  firstTitle: "First fraction",
  secondTitle: "Second fraction",
  oneTitle: "Your fraction",
  wholeLabel: "Whole number",
  topLabel: "Top number",
  bottomLabel: "Bottom number",
  negLabel: "Negative (minus)",
  inputHint:
    "For 2 3/4, type 2 in Whole number, 3 in Top number and 4 in Bottom number, or paste 2 3/4 into any of the three boxes. For 3/4, leave Whole number empty. Up to 4 digits in each box.",
  opLabel: "What to do with them",
  ops: {
    add: "Add (+)",
    sub: "Subtract (-)",
    mul: "Multiply (\u00d7)",
    div: "Divide (\u00f7)",
    cmp: "Compare",
  } as Record<string, string>,
  opSymbols: {
    add: "+",
    sub: "-",
    mul: "\u00d7",
    div: "\u00f7",
    cmp: "vs",
  } as Record<string, string>,
  swapBtn: "Swap the two fractions",
  decLabel: "Decimal number",
  decHint: "For example 0.75 or 1.5. A comma counts as the decimal point.",
  maxLabel: "Closest simple fraction: bottom number up to",
  maxChip: (k: number) => "up to " + String(k),
  resultTitle: "Your result",
  checkWord: "Check this:",
  renderFail:
    "Something went wrong while working out the answer. Refresh the page and try again. Your numbers are not saved, so you will need to type them again.",
  refreshBtn: "Refresh page",
  which: {
    a: "First fraction",
    b: "Second fraction",
    s: "Your fraction",
    dec: "Your decimal",
  } as Record<string, string>,
  emptyPrompt: {
    calc: "Fill in both fractions to see the answer.",
    simplify: "Type a fraction to simplify it.",
    decimal: "Type a decimal such as 0.75 to see it as a fraction.",
  } as Record<string, string>,
  problems: {
    empty: "Type a whole number, or a fraction with a top and a bottom number.",
    needtop: "Add the top number, or clear the bottom number.",
    needbottom: "Add the bottom number of the fraction.",
    zerobottom: "The bottom number cannot be 0.",
    digits: "Use digits only.",
    divzero: "You cannot divide by zero, and this fraction is 0.",
    toobig: "These numbers are too big to work out exactly. Use smaller numbers.",
    baddec: "That is not a number. Type something like 0.75 or 1.5.",
    toolong: "Use at most 6 digits before the decimal point.",
    toomany: "Use at most 9 digits after the decimal point.",
  } as Record<string, string>,
  answerLabels: {
    calc: "Answer",
    simplify: "Simplest form",
    decimal: "Exact fraction",
  } as Record<string, string>,
  cmpShort: (c: number) => (c > 0 ? ">" : c < 0 ? "<" : "="),
  cmpText: (c: number) =>
    c > 0 ? "The first fraction is bigger." : c < 0 ? "The first fraction is smaller." : "The two fractions are equal.",
  rowLabels: {
    simple: "Simplest fraction",
    mixed: "As a mixed number",
    decimal: "As a decimal",
    percent: "As a percent",
    decA: "First fraction as a decimal",
    decB: "Second fraction as a decimal",
    exact: "Exact fraction",
    closest: "Closest simple fraction",
  } as Record<string, string>,
  noteText: (note: string, err: string) =>
    note === "repeats"
      ? "Repeats forever, shown rounded."
      : note === "rounded"
        ? "Shown rounded."
        : note === "same"
          ? "Exactly equal."
          : note === "near"
            ? "Off by " + err + "."
            : "",
  copyBtn: "Copy",
  copyResult: "Copy result",
  shareBtn: "Copy share link",
  shareDone: "Link copied. It holds your numbers in plain text, so anyone with the link can read them.",
  linkLoaded: "Numbers loaded from a share link.",
  copied: "Copied.",
  copyFail: "Copy did not work. Press and hold the text to copy it.",
  workTitle: "The working",
  stepText: (id: string, v: number[]): string => {
    const n = (i: number): string => String(v[i] ?? 0);
    const p = (i: number): string => ((v[i] ?? 0) < 0 ? "(" + n(i) + ")" : n(i));
    if (id === "improper")
      return "Write both as single fractions, already simplified: " + n(0) + "/" + n(1) + " and " + n(2) + "/" + n(3) + ".";
    if (id === "common") return "The smallest bottom number that both share is " + n(0) + ".";
    if (id === "rewrite") return "Rewrite both with bottom number " + n(2) + ": " + n(0) + "/" + n(2) + " and " + n(1) + "/" + n(2) + ".";
    if (id === "add") return "Add the top numbers: " + n(0) + " + " + p(1) + " = " + n(2) + ", so you get " + n(2) + "/" + n(3) + ".";
    if (id === "sub") return "Subtract the top numbers: " + n(0) + " - " + p(1) + " = " + n(2) + ", so you get " + n(2) + "/" + n(3) + ".";
    if (id === "mul")
      return "Multiply across: " + p(0) + " \u00d7 " + p(1) + " on top and " + n(2) + " \u00d7 " + n(3) + " on the bottom gives " + n(4) + "/" + n(5) + ".";
    if (id === "flip")
      return "Dividing is the same as multiplying by the flipped fraction. " + n(0) + "/" + n(1) + " flips to " + n(2) + "/" + n(3) + ".";
    if (id === "cross")
      return "Cross-multiply: first top \u00d7 second bottom = " + n(0) + ", and second top \u00d7 first bottom = " + n(1) + ". The bigger number belongs to the bigger fraction.";
    if (id === "simplify")
      return "Divide the top and the bottom by " + n(2) + ": " + n(0) + "/" + n(1) + " becomes " + n(3) + "/" + n(4) + ".";
    if (id === "already") return "No number above 1 divides both the top and the bottom, so it is already in simplest form.";
    if (id === "single")
      return "Turn the mixed number into one fraction (whole number \u00d7 bottom + top, over the bottom): " + n(0) + "/" + n(1) + ".";
    if (id === "over")
      return "Write the digits as a fraction. The bottom number is 1 followed by one zero for each decimal place: " + n(0) + "/" + n(1) + ".";
    if (id === "nearest")
      return "Try every bottom number from 1 to " + n(0) + " and keep the fraction that lands closest to your decimal.";
    return "";
  },
  limitsTitle: "What this tool can do, and its limits",
  limits: [
    "Fraction answers are exact whole-number maths. Decimals and percents are rounded for display, and repeating ones say so.",
    "Each box takes up to 4 digits. If a result gets too large to be exact, the page says so instead of showing a wrong number.",
    "It works on two fractions at a time. It has no powers, roots, equations or word problems.",
    "Results are always shown in simplest form. A negative answer has the minus sign on the top number.",
    "Decimal to fraction gives the exact fraction, and also the closest simple fraction up to the bottom number you choose.",
    "Use it to check your own working. It is not a replacement for learning the method, and it does not mark homework.",
  ],
  privacyNote:
    "Private by design: everything is worked out on your device. Nothing is uploaded. Your numbers are not saved; only the tab and options are.",
  savedAt: "Tab and options saved in this browser at ",
  savedNone: "Nothing saved yet.",
  savedNote: "Your numbers are never saved.",
  barPrompt: "Type your fractions to see the answer.",
  resetBtn: "Reset",
  resetArmed: "Tap again to clear",
  resetAsk: "Tap Reset again within 5 seconds to clear your numbers.",
  resetDone: "Numbers cleared. Tap Undo to bring them back.",
  undoBtn: "Undo",
  undone: "Undone.",
  exampleDone: "Example loaded.",
  swapDone: "The two fractions were swapped.",
} as const;
