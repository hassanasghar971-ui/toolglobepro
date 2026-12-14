export const htmlEntityEncoderDecoderTool = {
  slug: "html-entity-encoder-decoder",
  name: "HTML Entity Encoder and Decoder",
  h1: "HTML Entity Encoder and Decoder: Escape, Unescape and Repair Text",
  tagline: "Turn special characters into HTML entities, or read entity codes back as normal text, right in your browser.",
  metaTitle: "Free HTML Entity Encoder Decoder, No Sign-Up",
  metaDescription:
    "Free online HTML entity encoder and decoder. Convert special characters to entities or decode them back. No sign-up, runs in your browser.",
  category: "encoding-decoding-tools",
  icon: "code",
  keywords: [
    "html entity encoder",
    "html entity decoder",
    "html encode online",
    "html decode online",
    "escape html characters",
    "unescape html",
    "html special characters",
    "numeric character reference",
    "named html entities",
    "fix double encoded html",
  ],
  intro:
    "Paste any text and see it converted to HTML entities, or paste text full of entity codes and read it back as normal characters. Both directions update as you type, run on your own device and need no account. A searchable reference of common entities sits in the third tab.",
  howTo: [
    "Pick Encode to turn characters into entities, or Decode to turn entities back into readable text.",
    "Paste your text into the box, or press Load example to see a result straight away.",
    "On Encode, choose how much to convert (tags only, the safe set, accents and emoji, or everything) and whether to write names, decimal numbers or hex numbers.",
    "On Decode, switch on Decode repeatedly if the text was escaped more than once.",
    "Copy the result, download it as a text file, or send it across to the other tab to check a round trip.",
  ],
  sections: [
    {
      heading: "What an HTML entity is",
      paragraphs: [
        "An HTML entity is a short code that stands in for a character. It starts with an ampersand, holds either a name or a number, and ends with a semicolon. Browsers read it and show the real character, so a page can display a less-than sign without the browser mistaking it for the start of a tag.",
        "Some characters have names, such as the ones for the copyright sign or the euro sign. Every character, even an emoji, can be written by its Unicode number in decimal or hexadecimal form.",
      ],
    },
    {
      heading: "When you need to encode text",
      paragraphs: [
        "Encoding matters whenever visible text is placed inside HTML source: a code sample in a blog post, a snippet pasted into a CMS field, an email template, or an attribute value that contains quotes. The characters that break markup are the ampersand, the two angle brackets and the quotes. The Safe set option converts exactly those, which is what most people need.",
        "Plain ASCII files are the other common case. Older systems, some feed formats and legacy templates mangle accents, so the accents and emoji option turns each one into a reference that survives any file encoding.",
      ],
    },
    {
      heading: "Names, decimal or hex: which style to pick",
      paragraphs: [
        "Named references are the easiest to read, but only a limited set of characters has a name. Decimal and hexadecimal numbers work for every character, which makes them the safe choice when you are not sure a name exists. In Names style this tool falls back to a decimal number whenever a character has no name.",
        "The apostrophe is a special case. The apos name is valid in HTML5 and XML but not in old HTML 4, so Names style writes it as the number 39, which every browser understands.",
      ],
    },
    {
      heading: "Fixing text that was encoded twice",
      paragraphs: [
        "If a page shows visible entity codes where there should be punctuation, the text was probably escaped twice, once by the source and once by the system that displays it. Switch on Decode repeatedly and the tool peels off the layers, up to six passes, until nothing is left to decode. The headline tells you how many passes it needed.",
        "Impossible numbers are handled the way browsers handle them. Zero, surrogate halves and values beyond the Unicode range become the replacement character, and the old numbers 128 to 159 follow the Windows-1252 table. Anything the tool cannot read is listed, never hidden.",
      ],
    },
    {
      heading: "What encoding does not do",
      paragraphs: [
        "Encoding is not encryption and it is not a complete defence against cross-site scripting. Anyone can decode the result in a second. When you write real software, use your framework's built-in escaping for the exact context you are in, and use this page for quick manual jobs, checking output and learning how references work.",
        "Your text is not uploaded anywhere. There is no server step, so the page is as private as your own device.",
      ],
    },
  ],
  faqs: [
    {
      q: "Is this the same as URL encoding?",
      a: "No. URL encoding uses percent signs and is meant for web addresses. Entities are for text inside HTML. If you are building a link, use the URL encoder instead.",
    },
    {
      q: "Why are spaces and line breaks left alone?",
      a: "They are valid in HTML as they are, and converting them would make your text unreadable for no benefit. Even the Everything option keeps them.",
    },
    {
      q: "What is the difference between a non-breaking space and a normal space?",
      a: "A non-breaking space stops a line from wrapping at that point and is not collapsed with its neighbours. It looks identical on screen, which is why the reference tab marks it as invisible.",
    },
    {
      q: "Why was an entity left unchanged when I decoded?",
      a: "Either the name is not a standard one, the number is malformed, or the semicolon is missing. Such items are listed under Not recognised so you can fix them by hand.",
    },
    {
      q: "Can I use the output in XML?",
      a: "XML predefines only five named references: ampersand, less-than, greater-than and the two quotes. For everything else choose Decimal or Hex style, which XML always understands.",
    },
    {
      q: "Does encoding protect my site from script injection?",
      a: "Not by itself. Correct protection depends on where the text lands, whether in body text, an attribute, a script or a URL. Use the escaping built into your framework for production code.",
    },
    {
      q: "Do emoji work?",
      a: "Yes. They have no names, so they are written as a single number, for example one decimal reference per emoji, and they decode back to the same emoji.",
    },
    {
      q: "Is there a size limit?",
      a: "Text up to 500,000 characters is processed. Longer text shows a clear message instead of freezing the page; split it into parts.",
    },
    {
      q: "Is my text saved or uploaded?",
      a: "It is never uploaded. Your settings and the text you typed stay in your own browser storage so they are still there after a refresh, and Reset clears the current tab.",
    },
  ],
  features: [
    "Encode and decode in one page",
    "Four scopes, from tags only to every character",
    "Names, decimal or hex output",
    "Live results as you type",
    "Repair of text that was escaped twice",
    "Unrecognised and invalid entities are listed, not hidden",
    "Searchable reference of around 90 common entities",
    "Copy per row, copy all, download and share where supported",
    "Runs in your browser with no upload and no sign-up",
  ],
  schemaType: "WebApplication",
  related: [
    "url-encoder-decoder",
    "base64-converter",
    "text-to-binary-converter",
    "json-formatter",
    "text-diff-checker",
    "word-counter",
  ],
  datePublished: "2026-12-18",
  dateModified: "2026-12-18",
};

export default htmlEntityEncoderDecoderTool;
