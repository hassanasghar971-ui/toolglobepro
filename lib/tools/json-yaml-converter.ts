export const jsonYamlConverterTool = {
  slug: "json-yaml-converter",
  name: "JSON YAML Converter",
  h1: "JSON to YAML and YAML to JSON Converter",
  tagline: "Turn YAML into JSON or JSON into YAML in your browser, with line numbers when something is wrong.",
  metaTitle: "Free JSON YAML Converter, No Sign-Up",
  metaDescription:
    "Free online JSON to YAML and YAML to JSON converter. Runs in your browser, nothing is uploaded, no sign-up needed.",
  category: "data-tools",
  icon: "braces",
  keywords: [
    "json to yaml",
    "yaml to json",
    "json yaml converter",
    "convert yaml to json online",
    "convert json to yaml online",
    "yaml parser online",
    "yaml validator",
    "config file converter",
    "docker compose yaml to json",
    "yaml cheat sheet",
  ],
  intro:
    "Paste YAML to get JSON, or paste JSON to get YAML. Both directions update as you type, run on your own device and are Free Forever, with no account. If the text has a mistake, the message names the line, and a cheat sheet in the third tab explains the YAML rules this converter reads.",
  howTo: [
    "Choose YAML to JSON or JSON to YAML at the top of the tool.",
    "Paste your text into the first box, or press Load example to see a finished conversion straight away.",
    "Pick the output style: a JSON layout (2 spaces, 4 spaces, tab or minified) or a YAML indent of 2 or 4, and tick Sort keys A to Z if you want a tidy order.",
    "Read the result in the second box. If something is wrong, an amber message names the line so you can fix it and watch the result update.",
    "Copy the result, download it as a file, share it, or send it to the other tab to check that a round trip gives you the same data.",
  ],
  sections: [
    {
      heading: "How JSON and YAML relate",
      paragraphs: [
        "Both formats describe the same kinds of data: maps of keys and values, lists, text, numbers, true or false and null. JSON uses brackets, braces and quotes, which machines like. YAML uses indentation and dashes, which people find easier to read and edit, so it became the favourite for configuration files.",
        "That is why you often need to move between them: a tool gives you JSON but your pipeline wants YAML, or a YAML file needs to be fed into something that only understands JSON. This page does both in one place.",
      ],
    },
    {
      heading: "The YAML this converter reads",
      paragraphs: [
        "It reads the parts of YAML that real config files use: nested maps and lists, lists written inside square brackets, maps written inside curly brackets, single and double quotes, comments, and multi-line text blocks written with a pipe or a greater-than sign, with the optional minus or plus after it.",
        "Because JSON is valid YAML, pasting JSON into the YAML box also works. The cheat sheet tab shows each rule with an example you can open in one tap.",
      ],
    },
    {
      heading: "How values get their type",
      paragraphs: [
        "In YAML an unquoted value is guessed: 42 is a number, true is a boolean, null or an empty value is null, and anything else is text. This tool follows the current YAML 1.2 rules, so yes, no, on and off are text, not booleans. Numbers with a leading zero, such as a postcode, and dates stay text so nothing is changed behind your back.",
        "If you want to force text, put the value in quotes. That is also how this page writes YAML: any text that another reader could mistake for a number, boolean or date is quoted automatically.",
      ],
    },
    {
      heading: "Writing YAML from JSON",
      paragraphs: [
        "Maps become key and value lines, lists become dashes, and empty lists and maps are written as two brackets. You can pick a 2 or 4 space indent. Text that contains line breaks is written in double quotes with escapes, which every YAML reader understands.",
        "Sorting keys is handy before comparing two files, because the same data then always comes out in the same order.",
      ],
    },
    {
      heading: "What it does not cover",
      paragraphs: [
        "YAML is a large language, and this is a deliberately small reader. Anchors, aliases, tags, merge keys, complex keys, plain text that continues over several lines and files with several documents are not supported, and the tool tells you so with the line number instead of guessing. Comments disappear, because JSON has no place for them.",
        "Your text never leaves your device. For production pipelines, still validate with the same parser your software uses.",
      ],
    },
  ],
  faqs: [
    {
      q: "Is every JSON file also valid YAML?",
      a: "Nearly always, yes. YAML 1.2 was designed so that JSON is a subset of it, which is why you can paste JSON into the YAML box and it still converts.",
    },
    {
      q: "Where did my comments go?",
      a: "JSON has no comments, so they cannot be carried into the result. Keep your original YAML file if the comments matter.",
    },
    {
      q: "Why is yes shown as text and not as true?",
      a: "Older YAML versions treated yes, no, on and off as booleans. YAML 1.2 does not, and this tool follows 1.2. When it writes YAML it puts such words in quotes so that older readers do not change them.",
    },
    {
      q: "My zip code lost nothing, but why is it quoted in the YAML?",
      a: "A value that starts with a digit could be read as a number or a date by another tool, which could drop a leading zero. Quotes keep it exactly as it is.",
    },
    {
      q: "Can it read Docker Compose or Kubernetes files?",
      a: "Many of them, yes, if they use plain maps, lists and quoted text. Files that use anchors, aliases or several documents separated by three dashes are outside what this page supports, and it says so.",
    },
    {
      q: "What happens with a repeated key?",
      a: "The last value wins, the same as most parsers, and an amber note tells you which key was repeated and on which line.",
    },
    {
      q: "Why did the order of my keys change?",
      a: "Only if you ticked Sort keys, or if some keys are whole numbers, which JavaScript always lists first. Otherwise the order is kept.",
    },
    {
      q: "Is there a size limit?",
      a: "Text up to 300,000 characters is converted. Longer text shows a clear message instead of freezing the page, so split it into parts.",
    },
    {
      q: "Is my text uploaded or saved?",
      a: "It is never uploaded. Your settings and the text you typed stay in your own browser storage so they are still there after a refresh, and Reset clears them.",
    },
  ],
  features: [
    "YAML to JSON and JSON to YAML on one page",
    "Live result as you type",
    "JSON layout: 2 spaces, 4 spaces, tab or minified",
    "YAML indent of 2 or 4 spaces",
    "Sort keys A to Z",
    "Line numbers on errors, plus warnings for repeated keys",
    "Cheat sheet with try-it examples",
    "Copy, download, share where supported, and send to the other tab",
    "Runs in your browser with no upload and no sign-up",
  ],
  schemaType: "WebApplication",
  related: [
    "json-formatter",
    "csv-to-json",
    "json-to-csv-converter",
    "xml-to-json-converter",
    "text-diff-checker",
    "base64-converter",
  ],
  datePublished: "2026-12-18",
  dateModified: "2026-12-18",
};

export default jsonYamlConverterTool;
