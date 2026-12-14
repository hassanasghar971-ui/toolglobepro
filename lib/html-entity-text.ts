/* All user-facing strings for the HTML Entity Encoder and Decoder. */

const AMP = String.fromCharCode(38);

export const T = {
  introLine:
    "Paste text, choose what to convert, and the result updates as you type. Press Load example to see it work in one tap.",
  tabAria: "Tool sections",
  tabLabels: { encode: "Encode", decode: "Decode", ref: "Reference" } as Record<string, string>,

  encode: {
    inputLabel: "Text to encode",
    placeholder: "Paste or type text here, for example a line of HTML or a sentence with accents",
    scopeLabel: "What to encode",
    scopeNames: {
      text: "Tags only",
      basic: "Safe set",
      nonascii: "Plus accents and emoji",
      all: "Everything",
    } as Record<string, string>,
    scopeHelp: {
      text: "Converts only the ampersand and the two angle brackets. Enough for plain text placed between tags.",
      basic: "Also converts double and single quotes, so the result is safe inside attribute values too.",
      nonascii:
        "Also converts every character above plain ASCII (accents, symbols, emoji). Useful when a file must stay pure ASCII.",
      all: "Converts every character except spaces and line breaks. Mostly used to disguise text, not to protect it.",
    } as Record<string, string>,
    styleLabel: "Entity style",
    styleNames: { named: "Names", decimal: "Decimal", hex: "Hex" } as Record<string, string>,
    styleHelp: {
      named:
        "Uses a name such as " +
        AMP +
        "copy; when one exists, otherwise a decimal number. The apostrophe is always written as a number.",
      decimal: "Every converted character becomes a decimal number, for example " + AMP + "#169;.",
      hex: "Every converted character becomes a hex number, for example " + AMP + "#xA9;.",
    } as Record<string, string>,
    upperHex: "Uppercase hex digits",
    outputLabel: "Encoded result",
    changedTitle: "Characters that were converted",
  },

  decode: {
    inputLabel: "Text with entities",
    placeholder: "Paste text that contains entity codes, such as " + AMP + "lt; or " + AMP + "#169;",
    repeatLabel: "Decode repeatedly",
    repeatHelp: "Fixes text that was escaped more than once. Runs up to six passes.",
    outputLabel: "Decoded text",
    foundTitle: "Entities that were decoded",
    unknownTitle: "Not recognised, left unchanged",
    invalidTitle: "Invalid numbers, replaced with the replacement character",
    remaining: function (n: number): string {
      return (
        "Note: the result still holds " +
        n +
        (n === 1 ? " entity" : " entities") +
        ". The text may have been encoded twice."
      );
    },
    turnOnRepeat: "Turn on Decode repeatedly",
  },

  ref: {
    searchLabel: "Search entities",
    searchPlaceholder: "Try euro, arrow, quote or 169",
    groupLabel: "Group",
    groups: {
      all: "All",
      core: "Core",
      space: "Spaces",
      typo: "Typography",
      money: "Money",
      symbol: "Symbols",
      math: "Math",
      arrow: "Arrows",
      latin: "Accented letters",
    } as Record<string, string>,
    copyName: "Copy name",
    copyNumber: "Copy number",
    copyChar: "Copy character",
    none: "No entity matches this search. Try a shorter word or clear the group filter.",
  },

  entityDesc: {
    amp: "Ampersand",
    lt: "Less-than sign",
    gt: "Greater-than sign",
    quot: "Double quotation mark",
    apos: "Apostrophe (HTML5 and XML, not HTML 4)",
    nbsp: "Non-breaking space",
    ensp: "En space",
    emsp: "Em space",
    thinsp: "Thin space",
    shy: "Soft hyphen",
    zwnj: "Zero-width non-joiner",
    zwj: "Zero-width joiner",
    ndash: "En dash",
    mdash: "Em dash",
    lsquo: "Left single quote",
    rsquo: "Right single quote, apostrophe",
    ldquo: "Left double quote",
    rdquo: "Right double quote",
    hellip: "Horizontal ellipsis",
    bull: "Bullet",
    middot: "Middle dot",
    laquo: "Left double angle quote",
    raquo: "Right double angle quote",
    sect: "Section sign",
    para: "Paragraph sign",
    dagger: "Dagger",
    cent: "Cent sign",
    pound: "Pound sign",
    euro: "Euro sign",
    yen: "Yen sign",
    curren: "Generic currency sign",
    copy: "Copyright sign",
    reg: "Registered sign",
    trade: "Trade mark sign",
    deg: "Degree sign",
    plusmn: "Plus-minus sign",
    micro: "Micro sign",
    hearts: "Heart suit",
    spades: "Spade suit",
    clubs: "Club suit",
    diams: "Diamond suit",
    times: "Multiplication sign",
    divide: "Division sign",
    minus: "Minus sign",
    ne: "Not equal to",
    le: "Less-than or equal to",
    ge: "Greater-than or equal to",
    asymp: "Almost equal to",
    infin: "Infinity",
    sum: "Summation",
    radic: "Square root",
    frac12: "One half",
    frac14: "One quarter",
    frac34: "Three quarters",
    sup2: "Superscript two",
    sup3: "Superscript three",
    larr: "Leftwards arrow",
    uarr: "Upwards arrow",
    rarr: "Rightwards arrow",
    darr: "Downwards arrow",
    harr: "Left-right arrow",
    Agrave: "A with grave accent",
    Aacute: "A with acute accent",
    Auml: "A with diaeresis",
    Aring: "A with ring above",
    AElig: "Latin capital AE",
    Ccedil: "C with cedilla",
    Eacute: "E with acute accent",
    Ntilde: "N with tilde",
    Ouml: "O with diaeresis",
    Uuml: "U with diaeresis",
    agrave: "a with grave accent",
    aacute: "a with acute accent",
    acirc: "a with circumflex",
    auml: "a with diaeresis",
    aring: "a with ring above",
    aelig: "Latin small ae",
    ccedil: "c with cedilla",
    egrave: "e with grave accent",
    eacute: "e with acute accent",
    ecirc: "e with circumflex",
    euml: "e with diaeresis",
    iacute: "i with acute accent",
    ntilde: "n with tilde",
    oacute: "o with acute accent",
    ouml: "o with diaeresis",
    oslash: "o with stroke",
    uacute: "u with acute accent",
    uuml: "u with diaeresis",
    szlig: "German sharp s",
  } as Record<string, string>,

  what: {
    result: "result",
    entity: "entity",
    character: "character",
    name: "name",
    number: "number",
    list: "list",
  },

  moreRows: function (n: number): string {
    return "and " + n + " more not shown";
  },
  times: function (n: number): string {
    return "\u00d7" + n;
  },
  invisibleMark: "(invisible)",
  spaceMark: "(space)",
  controlMark: "(control)",

  headlineIdle: "Waiting for text. Paste something or load the example.",
  headlineTooBig: "Text is too long to process",
  headlineNoChange: "Nothing needed encoding with these settings",
  headlineNoEntities: "No entities found in this text",
  headlineEncode: function (changed: number, total: number): string {
    return changed + (changed === 1 ? " character" : " characters") + " encoded out of " + total;
  },
  headlineDecode: function (n: number, passes: number): string {
    return n + (n === 1 ? " entity" : " entities") + " decoded" + (passes > 1 ? " in " + passes + " passes" : "");
  },
  headlineRef: function (shown: number, all: number): string {
    return "Showing " + shown + " of " + all + " entities";
  },

  tooBig: function (max: number): string {
    return "This text is longer than " + max + " characters, so it was not processed. Split it into smaller parts.";
  },

  copy: "Copy",
  copyAll: "Copy all",
  download: "Download",
  share: "Share",
  paste: "Paste",
  loadExample: "Load example",
  sendToDecode: "Send to Decode",
  sendToEncode: "Send to Encode",
  reset: "Reset",
  resetArmed: "Tap again to reset",

  copied: function (what: string): string {
    return "Copied " + what;
  },
  copyFailed: "Copy was blocked. Select the text and copy it by hand.",
  nothingToCopy: "Nothing to copy yet.",
  downloadStarted: "Download started.",
  downloadFailed: "The download could not start in this browser.",
  pasted: "Pasted from the clipboard.",
  clipboardEmpty: "The clipboard is empty.",
  pasteBlocked: "Paste was blocked by the browser. Long-press the box and choose Paste.",
  resetDone: "Reset done.",

  fileEncoded: "encoded-text.txt",
  fileDecoded: "decoded-text.txt",

  exampleEncode: "<p class=\"intro\">Caf\u00e9 & cr\u00e8me, 5 > 3, \u00a9 2026</p>",
  exampleDecode:
    AMP + "lt;p" +
    AMP + "gt;Caf" +
    AMP + "eacute; " +
    AMP + "amp; cr" +
    AMP + "#xE8;me " +
    AMP + "copy; 2026 " +
    AMP + "mdash; " +
    AMP + "hearts;" +
    AMP + "lt;/p" +
    AMP + "gt;",

  limitsTitle: "What this tool can do, and its limits",
  canTitle: "What it can do",
  can: [
    "Turn special characters into HTML entities and back, with live results as you type.",
    "Choose how much to convert: tags only, the safe set, accents and emoji, or everything.",
    "Write entities as names, decimal numbers or hex numbers.",
    "Repair text that was escaped more than once.",
    "List every entity it changed or decoded, and flag the ones it could not read.",
  ],
  limitsHeading: "Limits",
  limits: [
    "Everything runs in your browser. Your text is not uploaded anywhere.",
    "Encoding is not encryption and not a full defence against script injection. Use your framework's own escaping in real software.",
    "Decoding handles entities that end with a semicolon. Old forms without one are left unchanged.",
    "About 90 common names are built in. Other standard HTML names are looked up through your browser when it can, otherwise they are reported as not recognised.",
    "Zero, surrogate halves and numbers beyond the Unicode range become the replacement character. Numbers 128 to 159 follow the browser's Windows-1252 rules.",
    "Text longer than 500,000 characters is not processed.",
    "In Names style the apostrophe is written as a number, because the apos name is not valid in HTML 4.",
  ],
};
