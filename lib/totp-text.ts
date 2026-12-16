export const T = {
  toolName: "2FA Code Generator",
  tabsLabel: "Parts of this tool",
  tabList: [
    { key: "codes", label: "My codes" },
    { key: "make", label: "Make a test key" },
    { key: "check", label: "Check a code" },
  ],
  loadExample: "Load example",
  paste: "Paste",
  copy: "Copy",
  copyAll: "Copy all",
  reset: "Reset",
  resetArmed: "Tap again to clear",
  copied: "Copied.",
  copiedAll: "All codes copied.",
  copyFail: "Could not copy. Select the text and copy it by hand.",
  nothingToCopy: "No codes to copy yet.",
  pasted: "Pasted.",
  pasteFail: "Could not read the clipboard. Long-press the box and choose Paste.",
  cleared: "Cleared.",
  loaded: "Example loaded. These are public test keys, not real accounts.",
  tooMuch: "That is more text than this tool accepts. The extra part was cut off.",
  unnamed: (n: number) => "Line " + n,
  rowError: (line: number, msg: string) => "Line " + line + ": " + msg,
  privacyNote:
    "Everything runs in this browser. Keys and codes are never uploaded and never saved.",
  savedAt: (t: string) =>
    "Settings saved in this browser at " + t + ". Keys and codes are never saved.",
  headlineCodes: (ok: number, bad: number) =>
    ok === 0 && bad === 0
      ? "Paste a key to see its code"
      : ok +
        (ok === 1 ? " code" : " codes") +
        " ready" +
        (bad > 0 ? ", " + bad + (bad === 1 ? " line needs" : " lines need") + " attention" : ""),
  list: {
    title: "Your accounts, one per line",
    placeholder: "Example: GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ",
    hint: "Paste a setup key, a line like Name: KEY, or an otpauth link. Lines that start with # are ignored.",
    empty: "Codes appear here as soon as you paste a key.",
    overflow: (max: number, extra: number) =>
      "Only the first " + max + " accounts are used. " + extra + " more line(s) ignored.",
  },
  row: {
    meta: (digits: number, period: number, algo: string) =>
      digits + " digits, " + period + " s, " + algo,
    copyLabel: (name: string) => "Copy the code for " + name,
    left: (n: number) => n + " s left",
    soon: (n: number) => n + " s left, a new code is coming",
    wait: "...",
    shortKey: "Short key. Sites usually give 16 characters or more.",
  },
  exampleList:
    "Example one (public test key): GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ\n" +
    "Example two (public test key): JBSWY3DPEHPK3PXP\n" +
    "otpauth:" +
    "//totp/Demo:alice@example.com?secret=GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ&issuer=Demo&digits=8",
  options: {
    title: "Options",
    hint: "These apply to plain keys. An otpauth link carries its own settings; anything it leaves out uses 6 digits, 30 seconds and SHA-1.",
    digits: "Digits per code",
    period: "Seconds per code",
    secondsWord: (n: number) => n + " s",
    algo: "Algorithm",
    fixedLabel: "Use a fixed time instead of the clock (for testing)",
    fixedInput: "Unix time in seconds",
    fixedHint: "While this is on, codes do not change and will not work on real sites.",
    fixedBad: "Type whole seconds, for example 59. The real clock is used until then.",
    fixedBanner: (n: number) =>
      "Fixed time is ON (" + n + "). Codes will not work on real sites. Turn it off in Options.",
  },
  make: {
    title: "Make a test key",
    intro:
      "Makes a random key for testing or for your own project. For an account you want to protect, use the key that the site itself gives you.",
    issuerLabel: "Service name (optional)",
    issuerPlaceholder: "Example Bank",
    accountLabel: "Account name (optional)",
    accountPlaceholder: "alice@example.com",
    lengthLabel: "Key length",
    lengths: ["16 characters", "26 characters", "32 characters"],
    lengthBytes: [10, 16, 20],
    button: "Make a new key",
    made: "New key made.",
    keyTitle: "Setup key",
    linkTitle: "otpauth link",
    codeTitle: "Code right now",
    copyKey: "Copy key",
    copyLink: "Copy link",
    add: "Add to My codes",
    added: "Added to My codes.",
    note: "The key is shown only here. Copy it now if you need it; it is not saved.",
    headlineEmpty: "Tap Make a new key",
    headlineDone: "New key ready",
    exampleIssuer: "Example Bank",
    exampleAccount: "alice@example.com",
  },
  check: {
    title: "Check a code",
    intro:
      "Type a key and the code shown on another device. The tool tells you whether it fits and how far apart the two clocks seem to be.",
    keyLabel: "Key or otpauth link",
    keyPlaceholder: "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ",
    codeLabel: "Code to check",
    codePlaceholder: "123456",
    windowLabel: "Steps to try either side of now",
    windows: ["Exact only", "1 step", "2 steps", "3 steps"],
    button: "Check code",
    needKey: "Add a valid key first.",
    badCode: "Type the code as digits only, for example 123456.",
    wrongLength: (want: number, got: number) =>
      "This key makes " + want + "-digit codes, but you typed " + got + " digits.",
    matchNow: "Match. The code is right for this moment.",
    matchOld: (n: number, s: number) =>
      "Match, but the code is " +
      n +
      (n === 1 ? " step" : " steps") +
      " old (about " +
      s +
      " seconds). The device that made it may be running behind.",
    matchAhead: (n: number, s: number) =>
      "Match, but the code is " +
      n +
      (n === 1 ? " step" : " steps") +
      " ahead (about " +
      s +
      " seconds). The device that made it may be running ahead.",
    noMatch: (n: number) =>
      "No match in " +
      n +
      (n === 1 ? " step" : " steps") +
      " tested. Check the key, digits, seconds per code and algorithm, and that both clocks are correct.",
    aroundTitle: "Codes for the steps around now",
    aroundLabels: ["Before", "Now", "Next"],
    aroundNone: "none",
    headlineEmpty: "Type a key and a code to check",
    headlineDone: "Check finished",
    exampleKey:
      "otpauth:" +
      "//totp/Demo:alice@example.com?secret=GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ&issuer=Demo",
    exampleCode: "287082",
    exampleTime: "59",
    exampleNotice:
      "Example loaded with a fixed time of 59 seconds. Turn the fixed time off in Options for real use.",
  },
  errors: {
    engine:
      "The browser could not make a code. Reload the page, or open it in Chrome or Firefox over https, then try again.",
    badChar: (ch: string) =>
      "The character " +
      ch +
      " is not used in keys. Keys use the letters A to Z and the digits 2 to 7 only (no 0, 1, 8 or 9).",
    codes: {
      empty: "There is no key on this line. Add the setup key after the name.",
      tiny: "The key is too short to make a code.",
      notTotp: "This link is not a time-based (totp) link.",
      hotp: "This is a counter-based (hotp) link. This tool makes time-based codes only.",
      badDigits: "Digits must be 6, 7 or 8.",
      badPeriod: "Seconds per code must be a whole number from 1 to 300.",
      badAlgo: "The algorithm must be SHA1, SHA256 or SHA512.",
      tooLong: "This line is too long to be a key.",
      unknown: "This line could not be used.",
    } as Record<string, string>,
  },
  limitsTitle: "What this tool can do, and its limits",
  limits: [
    "Makes time-based one-time codes (TOTP, RFC 6238) from a setup key, in your browser. Nothing is uploaded.",
    "Your keys are not saved. Close or reload the page and the list is gone, so keep your own copy of every key.",
    "It does not read QR pictures. When a site shows only a QR code, look for a link such as Can't scan? to get the text key.",
    "Codes depend on this device's clock. If the clock is wrong by more than a few seconds, sites may reject the code.",
    "Counter-based codes (HOTP), Steam, Battle.net and push approvals are not supported.",
    "Pasting a real key into any web page carries risk, and you only have our word that this page sends nothing. For important accounts a dedicated authenticator app is the safer choice. Use this page for testing, for a spare device or for your own projects.",
    "Save the backup codes a site gives you. This tool cannot recover a lost key.",
  ],
};
