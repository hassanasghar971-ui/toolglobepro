export const xmlToJsonConverterTool = {
  slug: "xml-to-json-converter",
  name: "XML to JSON Converter",
  h1: "XML to JSON Converter, XML Formatter and JSON to XML",
  tagline: "Convert XML to JSON, beautify or check XML, and turn JSON back into XML.",
  metaTitle: "Free XML to JSON Converter, No Sign-Up",
  metaDescription:
    "Free online XML to JSON converter and XML formatter: beautify, minify, check XML and turn JSON back into XML. No sign-up.",
  category: "data-tools",
  icon: "braces",
  keywords: [
    "xml to json",
    "xml to json converter",
    "xml formatter",
    "xml beautifier",
    "xml validator",
    "json to xml",
    "minify xml",
    "xml pretty print",
  ],
  intro:
    "Paste some XML and get clean, readable JSON a moment later. Or beautify and check an XML file, or turn JSON back into XML. It is free forever, needs no sign-up, and everything runs in your browser, so your data is never uploaded.",
  howTo: [
    "Pick a tab: XML to JSON, XML formatter or JSON to XML.",
    "Paste your text, tap Open file, drop a file on the box, or tap Load example to see how it works.",
    "Adjust the options if you need to: indent size, how attributes are marked, and whether numbers and true/false are converted.",
    "Read the result. If the XML is broken, the page shows the line and column, and Go to line puts your cursor there.",
    "Tap Copy result or Download. You can also send the result back as input to convert it the other way.",
  ],
  sections: [
    {
      heading: "How XML turns into JSON",
      paragraphs: [
        "XML and JSON do not map one to one, so every converter has to make a few choices. Here they are, plainly. An attribute becomes a key with a prefix you pick, such as @id or _id. Text that sits next to attributes or child tags goes under the key #text. A tag that appears several times in a row becomes an array, while a tag that appears once stays a single value.",
        "That last rule catches people out. A feed with one item and a feed with ten items give a different shape, so code that reads the JSON should accept both. Numbers and true/false are converted only when writing them back would give exactly the same text. That keeps values such as 007 and 9.90 safe, and you can switch the conversion off.",
      ],
    },
    {
      heading: "Format, minify and check XML",
      paragraphs: [
        "The formatter re-indents your XML with 2 spaces, 4 spaces or tabs, or squeezes it onto one line. It can drop comments and choose between short empty tags like <br/> and long ones. Text inside tags is kept exactly as written, and paragraphs that mix text with tags are left on one line so no spaces are lost.",
        "While it formats, it also checks the XML is well-formed: every tag closes, attributes are quoted and there is one root. If something is wrong, you get the line and column and a button that jumps there. This is a well-formedness check. It does not compare your XML with a schema.",
      ],
    },
    {
      heading: "Going from JSON to XML",
      paragraphs: [
        "If your JSON has a single top key, that key becomes the root tag. Otherwise the values are wrapped in a root tag with the name you choose. Arrays become repeated tags, null becomes an empty tag, and keys that start with your attribute prefix become attributes. Keys that are not valid XML names, such as ones with spaces or a leading digit, are fixed automatically.",
      ],
    },
    {
      heading: "What it does not do",
      paragraphs: [
        "It does not validate against an XSD or DTD, run XPath or XSLT, resolve namespaces or convert to CSV. It works on text you paste or open, up to 5,000,000 characters or a 10 MB file, and very large inputs may make the page pause for a moment.",
      ],
    },
  ],
  faqs: [
    {
      q: "How do I convert XML to JSON online?",
      a: "Open the XML to JSON tab, paste your XML or open a file, and the JSON appears straight away. Tap Copy result or Download to keep it.",
    },
    {
      q: "What do the @ and #text keys mean?",
      a: "A key that starts with @ is an XML attribute. The key #text holds the text of a tag that also has attributes or child tags. You can switch the prefix to an underscore if you prefer.",
    },
    {
      q: "Why did 007 or 9.90 stay as text?",
      a: "Numbers are converted only when writing them back would give the same text. 007 and 9.90 would change, so they stay as strings and keep their zeros. Turn the option off to keep every value as text.",
    },
    {
      q: "Is my XML uploaded anywhere?",
      a: "No. The page uses the XML parser built into your browser, so your text stays on your device.",
    },
    {
      q: "Does it check my XML against a schema?",
      a: "No. It checks that the XML is well-formed, meaning the tags open and close correctly and there is a single root. It does not check an XSD or DTD.",
    },
    {
      q: "Why is a single item not an array?",
      a: "Only tags that repeat become arrays. If your XML has one item, you get one value. Code that reads the JSON should handle both a single value and a list.",
    },
    {
      q: "Can it turn JSON back into XML?",
      a: "Yes. Use the JSON to XML tab. You can set the root tag, the attribute prefix and whether to add an XML declaration.",
    },
    {
      q: "How big a file can I use?",
      a: "Up to 5,000,000 characters or a file of 10 MB. Above 150,000 characters you tap Run now instead of seeing live results, and the page may pause briefly while it works.",
    },
    {
      q: "Does it handle namespaces?",
      a: "Names are kept as written, so dc:title stays dc:title. Namespaces are not resolved.",
    },
  ],
  features: [
    "XML to JSON with attributes, repeated tags and text handled",
    "XML formatter: beautify, minify, remove comments",
    "Well-formed check with line and column and a Go to line button",
    "JSON to XML with your own root tag and attribute prefix",
    "Open a file, drop it on the box, paste, or load an example",
    "Copy result, Download, Share and send the result back as input",
    "2 spaces, 4 spaces, tab or minified output",
    "Runs in your browser, nothing is uploaded",
    "Free forever, no sign-up, works on phones",
  ],
  schemaType: "WebApplication",
  maxFileMB: 10,
  related: [
    "json-formatter",
    "csv-to-json",
    "json-to-csv-converter",
    "base64-converter",
    "url-encoder-decoder",
    "text-diff-checker",
  ],
  datePublished: "2026-12-18",
  dateModified: "2026-12-18",
};

export default xmlToJsonConverterTool;
