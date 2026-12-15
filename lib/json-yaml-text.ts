/* All user-facing strings for the JSON YAML Converter. */

const PIPE = "\u007c";
const ARROW = "\u2192";

function pl(n: number, one: string, many: string): string {
  return n + " " + (n === 1 ? one : many);
}

function at(line: number): string {
  return line > 0 ? "Line " + line + ": " : "";
}

export const T = {
  introLine:
    "Paste YAML to get JSON, or paste JSON to get YAML. The result updates as you type. Press Load example to see it work in one tap.",
  tabAria: "Tool sections",
  tabLabels: { y2j: "YAML to JSON", j2y: "JSON to YAML", guide: "Cheat sheet" } as Record<string, string>,

  y2j: {
    inputLabel: "YAML text",
    placeholder: "Paste YAML here, for example:\nname: demo\ntags: [a, b]",
    indentLabel: "JSON layout",
    indentNames: { "2": "2 spaces", "4": "4 spaces", tab: "Tab", min: "Minified" } as Record<string, string>,
    outputLabel: "JSON result",
  },
  j2y: {
    inputLabel: "JSON text",
    placeholder: "Paste JSON here, for example:\n{\"name\": \"demo\", \"tags\": [\"a\", \"b\"]}",
    indentLabel: "YAML indent",
    indentNames: { "2": "2 spaces", "4": "4 spaces" } as Record<string, string>,
    outputLabel: "YAML result",
  },

  sortLabel: "Sort keys A to Z",
  sortHelp: "Orders the keys of every map alphabetically. Lists keep their order.",

  errorPrefix: "Cannot convert yet:",
  errorNext: "Fix that spot and the result updates by itself.",
  warnTitle: "Heads-up",

  errors: {
    tab: function (line: number, detail: string): string {
      return (
        at(line) +
        "the indentation uses a tab. YAML allows spaces only, so replace the tab with spaces." +
        (detail === "" ? "" : " " + detail)
      );
    },
    indent: function (line: number, detail: string): string {
      return at(line) + "the indentation does not match the lines above it." + (detail === "" ? "" : " " + detail);
    },
    expectedKey: function (line: number, detail: string): string {
      return at(line) + "expected a key followed by a colon and a space, but found: " + detail;
    },
    unclosedQuote: function (line: number, detail: string): string {
      return (
        at(line) +
        "a quoted text is not closed on the same line. Multi-line quoted text is not supported." +
        (detail === "" ? "" : " " + detail)
      );
    },
    afterQuote: function (line: number, detail: string): string {
      return at(line) + "there is extra text after the closing quote: " + detail;
    },
    unknownEscape: function (line: number, detail: string): string {
      return at(line) + "unknown escape sequence in quoted text: " + detail;
    },
    unsupportedProp: function (line: number, detail: string): string {
      return (
        at(line) +
        "this uses an anchor, alias or tag (" +
        detail +
        "). These are not supported. If it is plain text, put it in quotes."
      );
    },
    unsupportedKey: function (line: number, detail: string): string {
      return at(line) + "complex keys marked with a question mark are not supported." + (detail === "" ? "" : " " + detail);
    },
    multiline: function (line: number, detail: string): string {
      return (
        at(line) +
        "this line continues the text above it. Multi-line plain text is not supported. Use a block with " +
        PIPE +
        " or >, or keep the text on one line." +
        (detail === "" ? "" : " " + detail)
      );
    },
    blockIndicator: function (line: number, detail: string): string {
      return (
        at(line) +
        "this block header (" +
        detail +
        ") cannot be read. Use " +
        PIPE +
        " or >, optionally followed by - or +."
      );
    },
    flowUnclosed: function (line: number, detail: string): string {
      return at(line) + "a list or map in brackets is not closed." + (detail === "" ? "" : " " + detail);
    },
    flowExpected: function (line: number, detail: string): string {
      return at(line) + "expected a comma or a closing bracket" + (detail === "" ? "." : " but found: " + detail);
    },
    flowExtra: function (line: number, detail: string): string {
      return at(line) + "unexpected text after the closing bracket: " + detail;
    },
    tooDeep: function (line: number, detail: string): string {
      return at(line) + "the nesting is too deep to read safely." + (detail === "" ? "" : " " + detail);
    },
    unexpected: function (line: number, detail: string): string {
      return at(line) + "this content does not fit the structure above it: " + detail;
    },
    jsonError: function (line: number, detail: string): string {
      return "this is not valid JSON." + (detail === "" ? "" : " The browser says: " + detail) + (line > 0 ? "" : "");
    },
    unknown: function (line: number, detail: string): string {
      return at(line) + "something went wrong while reading this text." + (detail === "" ? "" : " " + detail);
    },
  } as Record<string, (line: number, detail: string) => string>,

  warnings: {
    dupKey: function (line: number, detail: string): string {
      return at(line) + "the key \"" + detail + "\" appears more than once. The last value is used.";
    },
    bigInt: function (line: number, detail: string): string {
      return at(line) + "the whole number " + detail + " is too big to be exact, so it was kept as text.";
    },
    secondDoc: function (line: number): string {
      return at(line) + "the text holds more than one YAML document. Only the first one was converted.";
    },
  } as Record<string, (line: number, detail: string) => string>,

  statsLine: function (maps: number, lists: number, values: number, chars: number): string {
    return (
      "Read " + pl(maps, "map", "maps") + ", " + pl(lists, "list", "lists") + " and " + pl(values, "value", "values") + ". Result: " + chars + " characters."
    );
  },

  headlineIdle: "Waiting for text. Paste something or load the example.",
  headlineTooBig: "Text is too long to process",
  headlineError: "Cannot convert yet, see the message above",
  headlineOk: function (maps: number, lists: number, values: number): string {
    return "Converted: " + pl(maps, "map", "maps") + ", " + pl(lists, "list", "lists") + ", " + pl(values, "value", "values");
  },
  headlineGuide: "Cheat sheet for the YAML this converter reads",

  tooBig: function (max: number): string {
    return "This text is longer than " + max + " characters, so it was not processed. Split it into smaller parts.";
  },

  copy: "Copy",
  copyAll: "Copy all",
  download: "Download",
  share: "Share",
  paste: "Paste",
  loadExample: "Load example",
  sendToJson2y: "Send to JSON to YAML",
  sendToY2json: "Send to YAML to JSON",
  reset: "Reset",
  resetArmed: "Tap again to reset",

  what: { result: "result", example: "example", examples: "all examples" },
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
  tried: "Example loaded in YAML to JSON.",

  fileJson: "converted.json",
  fileYaml: "converted.yaml",

  exampleYaml: [
    "# Sample service settings",
    "name: demo-app",
    "version: 1.4",
    "debug: false",
    "port: 8080",
    "tags: [web, api, \"v2\"]",
    "owner:",
    "  name: Sara Khan",
    "  email: sara@example.com",
    "servers:",
    "  - host: alpha.example.com",
    "    roles: [primary]",
    "  - host: beta.example.com",
    "    roles: [backup]",
    "notes: " + PIPE,
    "  First line",
    "  Second line",
  ].join("\n"),

  exampleJson: [
    "{",
    "  \"name\": \"demo-app\",",
    "  \"version\": 1.4,",
    "  \"debug\": false,",
    "  \"zip\": \"01234\",",
    "  \"enabled\": \"yes\",",
    "  \"tags\": [\"web\", \"api\"],",
    "  \"owner\": { \"name\": \"Sara Khan\", \"email\": \"sara@example.com\" },",
    "  \"empty\": [],",
    "  \"note\": \"Line one\\nLine two\"",
    "}",
  ].join("\n"),

  guide: {
    title: "YAML cheat sheet",
    intro:
      "These are the YAML rules this converter reads. Tap Try it to open any example in the YAML to JSON tab and see the result.",
    tryIt: "Try it",
    copyExample: "Copy",
    typesTitle: "How plain values are read",
    types: [
      "42  " + ARROW + "  number",
      "3.14  " + ARROW + "  number",
      "true or false  " + ARROW + "  boolean",
      "null, ~ or an empty value  " + ARROW + "  null",
      "\"42\" in quotes  " + ARROW + "  text",
      "yes, no, on, off  " + ARROW + "  text",
      "01234  " + ARROW + "  text (leading zero)",
      "2026-12-18  " + ARROW + "  text",
    ],
    items: [
      {
        title: "Maps and lists",
        note: "Indent with spaces, never tabs. A dash starts a list item.",
        code: "server:\n  host: example.com\n  port: 8080\nfruits:\n  - apple\n  - mango",
      },
      {
        title: "Short lists and maps on one line",
        note: "Square brackets make a list, curly brackets make a map.",
        code: "tags: [web, api]\nowner: {name: Sara, age: 30}",
      },
      {
        title: "Quotes",
        note: "Use quotes to keep a number as text or to write special characters.",
        code:
          "plain: hello world\nsingle: 'it''s fine'\ndouble: \"line one\\nline two\"\nforced_text: \"42\"",
      },
      {
        title: "Multi-line text",
        note: PIPE + " keeps the line breaks. > joins the lines with spaces. A minus after either removes the final line break.",
        code: "keep_breaks: " + PIPE + "\n  first\n  second\njoin_lines: >\n  first\n  second\nno_end_break: " + PIPE + "-\n  last",
      },
      {
        title: "Comments, numbers and null",
        note: "A hash starts a comment. Comments are dropped in the JSON.",
        code: "# a comment\ncount: 12\nratio: 0.5\nactive: true\nnothing: null\nalso_nothing: ~",
      },
    ] as { title: string; note: string; code: string }[],
  },

  limitsTitle: "What this tool can do, and its limits",
  canTitle: "What it can do",
  can: [
    "Convert YAML to JSON and JSON to YAML, with live results as you type.",
    "Read the YAML that config files use: maps, lists, nesting, one-line lists and maps, quotes, comments and multi-line text blocks.",
    "Choose JSON layout (2 spaces, 4 spaces, tab or minified) and YAML indent (2 or 4), and sort keys A to Z.",
    "Show the line number of a problem, and warn about repeated keys and numbers that are too big.",
    "Send the result across to the other tab to check a round trip.",
  ],
  limitsHeading: "Limits",
  limits: [
    "Everything runs in your browser. Your text is not uploaded anywhere.",
    "It reads the common subset of YAML. Anchors, aliases, tags, merge keys, complex keys, multi-line plain or quoted text and several documents in one file are not supported. Only the first document is converted.",
    "Comments cannot be kept, because JSON has no comments.",
    "Values follow YAML 1.2: yes, no, on and off are text, and numbers with a leading zero stay text. Dates stay text. Whole numbers beyond the safe range stay text.",
    "When writing YAML, text that could be mistaken for another type (yes, 2026-12-18, 01234) is put in quotes, and multi-line text is written in quotes with escapes.",
    "JavaScript lists keys that are whole numbers first, so key order can differ from your source in that case.",
    "Text longer than 300,000 characters is not processed. This page is a quick helper, not a replacement for a full YAML validator in production.",
  ],
};
