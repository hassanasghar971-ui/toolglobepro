const SCENARIO_TEXT: { [key: string]: { label: string; note: string } } = {
  throttled: { label: "Website login with a lockout", note: "About 100 guesses per hour" },
  online: { label: "Website login with no lockout", note: "About 1,000 guesses per second" },
  slow: { label: "Stolen data, slow hash", note: "About 10,000 guesses per second (bcrypt style)" },
  fast: { label: "Stolen data, fast hash", note: "About 10 billion guesses per second (unsalted MD5 or SHA-1 style)" },
};

const KIND_TEXT: { [key: string]: string } = {
  common: "Very common password",
  word: "Common word",
  year: "Year",
  sequence: "Sequence",
  keyboard: "Keyboard pattern",
  repeat: "Repeated characters",
  random: "Other characters",
};

const TIP_TEXT: { [key: string]: string } = {
  changeCommon: "This is a very common password. Attackers try these first, so change it everywhere you use it.",
  avoidWords: "Ordinary words are easy to guess, even with letters swapped for symbols. Use random words in a long phrase, or random characters.",
  avoidPatterns: "Years, number runs, repeated characters and keyboard rows are among the first things attackers try. Avoid them.",
  longer: "Make it longer. Going from 8 to 14 or more characters helps far more than adding one symbol.",
  mix: "Mix capitals, numbers and symbols or, better, simply make it longer.",
  passphrase: "Try a passphrase: four or five unrelated random words, for example picked by dice or a generator.",
  wordsNote: "This looks like words in a row. The checker does not know every word, so the real strength may be lower than shown. Pick words at random, not a quote or lyric.",
  unique: "Use a different password for every account, ideally from a password manager, and turn on two-step login where you can.",
};

function plural(n: number, one: string, many: string): string {
  return n.toLocaleString("en-US") + (n === 1 ? one : many);
}

export const PW_TEXT = {
  tabs: [
    { id: "single", label: "Check one" },
    { id: "list", label: "Check a list" },
  ],
  levels: ["Very weak", "Weak", "Fair", "Strong", "Very strong"],
  meterLabel: "Password strength",

  inputLabel: "Type or paste a password to test",
  inputPlaceholder: "Type a password here",
  show: "Show",
  hide: "Hide",
  paste: "Paste",
  clear: "Clear",
  example: "Try an example",
  privacyLine: "Checked in this browser tab. Not uploaded, not saved and not added to the page address.",
  emptyHint: "Start typing to see the strength, estimated crack times and tips. Or press Try an example for a quick look.",
  statLength: "Length",
  statTypes: "Character types",
  statBits: "Strength",
  typesText: (n: number) => n + " of 4",
  bitsLine: (bits: number) => "About " + bits + " bits",
  truncatedNote: "Only the first 128 characters were checked.",

  crackHeading: "Average time to guess it",
  crackIntro: "These use assumed attacker speeds. Real attackers vary, so read them as rough ranges.",
  scenarioLabel: (id: string) => {
    const s = SCENARIO_TEXT[id];
    return s === undefined ? id : s.label;
  },
  scenarioNote: (id: string) => {
    const s = SCENARIO_TEXT[id];
    return s === undefined ? "" : s.note;
  },
  duration: (unit: string, value: number) => {
    if (unit === "instant") {
      return "Less than a second";
    }
    if (unit === "seconds") {
      return plural(value, " second", " seconds");
    }
    if (unit === "minutes") {
      return plural(value, " minute", " minutes");
    }
    if (unit === "hours") {
      return plural(value, " hour", " hours");
    }
    if (unit === "days") {
      return plural(value, " day", " days");
    }
    if (unit === "months") {
      return plural(value, " month", " months");
    }
    if (unit === "years") {
      return plural(value, " year", " years");
    }
    if (unit === "millionYears") {
      return value.toLocaleString("en-US") + " million years";
    }
    if (unit === "billionYears") {
      return value.toLocaleString("en-US") + " billion years";
    }
    return "More than 70 billion years";
  },

  patternsHeading: "What the checker noticed",
  kindLabel: (kind: string) => KIND_TEXT[kind] ?? kind,
  bitsShort: (bits: number) => "about " + Math.round(bits) + " bits",

  tipsHeading: "How to make it stronger",
  tip: (id: string) => TIP_TEXT[id] ?? "",

  breachHeading: "Optional: check known data breaches",
  breachExplain:
    "This is the only step that uses the internet, and it only runs when you press the button. Your browser makes a one-way SHA-1 fingerprint of the password and sends just its first 5 characters to the Have I Been Pwned range service. The service replies with every leaked fingerprint that starts the same way, and your browser looks for yours. The password and the full fingerprint never leave this page. Skip this step if you would rather not contact an outside service.",
  breachButton: "Check known breaches",
  breachBusy: "Checking...",
  needPassword: "Type a password first.",
  breachFound: (count: number) =>
    "This password appears in known data breaches " + count.toLocaleString("en-US") + " times. Do not use it anywhere, and change it on every account where you did.",
  breachClean: "Not found in the known breach list. That is good news, but it does not prove the password is safe.",
  breachFailed: "Could not reach the breach service. You may be offline, a blocker may be in the way, or the service is busy. Nothing was changed. Try again later.",

  listLabel: "One password per line",
  listPlaceholder: "Paste passwords here, one per line",
  listHelp: "Up to 200 passwords and 30,000 characters. Results show line numbers only, never the passwords. This box does show what you paste, so check that nobody is looking.",
  checkList: "Check list",
  loadListExample: "Load example list",
  listEmpty: "Paste at least one password first.",
  listDone: (n: number) => "Checked " + plural(n, " password.", " passwords."),
  listHint: "Paste a list and press Check list to see a summary and a rating for every line.",
  summaryHeading: "Summary",
  lineLabel: (line: number) => "Line " + line,
  rowDetail: (bits: number, length: number) => "About " + Math.round(bits) + " bits, " + plural(length, " character", " characters"),
  skippedTooLong: (n: number) => plural(n, " line was", " lines were") + " longer than 128 characters and skipped.",
  skippedBeyond: (n: number) => plural(n, " more line was", " more lines were") + " beyond the 200 limit and not checked.",

  copyReport: "Copy report",
  download: "Download .txt",
  share: "Share",
  reset: "Reset all",
  resetSure: "Tap again to reset",
  resetArm: "Tap Reset all again within 5 seconds to clear everything.",
  resetDone: "Everything was cleared.",
  copied: "Report copied. It does not contain the password.",
  copyFailed: "Could not copy. Your browser blocked clipboard access.",
  saved: "Report saved. It does not contain the password.",
  noResult: "There is no result yet. Type a password or check a list first.",
  pasteBlocked: "Your browser did not allow pasting. Press and hold in the box to paste instead.",
  clipboardEmpty: "The clipboard is empty.",
  exampleLoaded: "Example loaded. Press the button again for the next one.",
  barEmpty: "Type a password to see the result",
  barText: (level: string, bits: number) => level + ", about " + bits + " bits",
  barList: (n: number) => plural(n, " password checked", " passwords checked"),

  limitsHeading: "What this checker can do, and its limits",
  limits: [
    "The strength and crack times are estimates, not guarantees. Real attackers and hardware differ.",
    "Pattern checks use a built-in list of a few hundred common passwords and everyday words, not millions. A password missing from the list may still have leaked.",
    "It does not know personal details such as names, pets, phone numbers or birthdays, which targeted attackers try first.",
    "A passphrase of ordinary words may be weaker than its length suggests.",
    "Crack times use four fixed attacker speeds, shown on each row, and the average case, which is half of all possible guesses.",
    "Passwords up to 128 characters. Lists up to 200 lines or 30,000 characters. Non-English characters are estimated roughly.",
    "Checking happens in this browser. Passwords are not uploaded, saved or added to the address. The optional breach check sends only a 5-character fingerprint prefix.",
    "Reports you copy, download or share never contain the password. The text box itself does, and a clipboard manager or browser extension may keep what you paste.",
    "A strong score does not protect against reuse, phishing or malware. Test a similar password rather than your real one. Labels are English only for now.",
  ],

  reportTitle: "Password strength report",
  reportNote: "The password itself is not included in this report.",
  reportListTitle: "Password list report",
  reportFooter: "Estimates only. Worked out in the browser at ToolGlobe Pro.",
  strengthLine: (level: string) => "Strength: " + level,
  lenLine: (n: number) => "Length: " + plural(n, " character", " characters"),
  noticedLine: "What was noticed:",
  tipsLine: "Tips:",
  countLine: (label: string, n: number) => label + ": " + n,
  reportRow: (line: number, level: string, bits: number, length: number) =>
    "Line " + line + ": " + level + ", about " + bits + " bits, " + plural(length, " character", " characters"),
  fileName: (tab: string) => "password-strength-" + (tab === "list" ? "list" : "single") + ".txt",
};
