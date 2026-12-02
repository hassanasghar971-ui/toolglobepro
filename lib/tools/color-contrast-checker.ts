export const colorContrastCheckerTool = {
  slug: "color-contrast-checker",
  name: "Color Contrast Checker",
  h1: "Color Contrast Checker: WCAG AA and AAA Ratio Tester",
  tagline: "Test text and background colours against WCAG, then fix failures in one tap.",
  metaTitle: "Color Contrast Checker: Free WCAG AA and AAA Ratio Tester",
  metaDescription:
    "Check the WCAG contrast ratio of text and background colours. See AA and AAA results, get a passing colour suggestion and export a report. Free and private.",
  category: "design-color-tools",
  icon: "eye",
  keywords: [
    "color contrast checker",
    "wcag contrast checker",
    "contrast ratio calculator",
    "accessible color checker",
    "text and background contrast",
    "wcag aa contrast",
    "wcag aaa contrast",
    "accessible color palette",
    "color accessibility tool",
    "contrast ratio 4.5:1",
  ],
  intro:
    "A colour contrast checker measures how easy it is to read one colour on top of another. Enter a text colour and a background colour, and this free tool calculates the WCAG contrast ratio, shows pass or fail for AA and AAA, and previews your real colours. If the pair fails, it suggests the closest passing text colour with the same hue. Everything runs in your browser.",
  howTo: [
    "Pick the text colour and the background colour with the colour pickers, or type hex, rgb() or hsl() values.",
    "Read the ratio and the five pass or fail checks. The preview shows normal text, large text and an outlined button.",
    "If a check fails, tap Use this colour on the suggested fix and watch the result update.",
    "Copy the report, CSS or JSON, or download a PNG preview, a TXT, JSON or CSS file.",
    "To test a whole brand palette, paste one colour per line in Palette check and download the table as CSV.",
  ],
  sections: [
    {
      heading: "What the contrast ratio means",
      paragraphs: [
        "The Web Content Accessibility Guidelines (WCAG) define contrast as a ratio from 1:1 (no difference, such as white on white) up to 21:1 (black on white). The ratio compares the relative luminance of the two colours, which is a measure of how bright each colour looks to the human eye after correcting for the way screens display colour.",
        "A higher number means text stands out more. People with low vision, colour vision deficiency, ageing eyes or a phone screen in bright sunlight all benefit from stronger contrast, so good ratios help far more readers than you might expect.",
      ],
    },
    {
      heading: "AA, AAA and the numbers to remember",
      paragraphs: [
        "Level AA is the standard most teams aim for. It asks for at least 4.5:1 for normal text and 3:1 for large text, which WCAG defines as roughly 24 pixels, or 18.66 pixels in bold. Level AAA is stricter, at 7:1 for normal text and 4.5:1 for large text. Meaningful interface parts such as input borders, icons and chart lines need 3:1 against their surroundings.",
        "Logos, purely decorative text and disabled controls are generally exempt. Rules in the US and EU, including procurement and accessibility laws, commonly point to WCAG 2.1 AA, but this tool does not give legal advice, so check the rules that apply to your site.",
      ],
    },
    {
      heading: "Fix failing colours without guessing",
      paragraphs: [
        "When a pair fails, the tool keeps your hue and saturation and nudges only the lightness of the text colour until it passes, then shows you the closest result. Light grey on white is the most common offender, and a slightly darker grey is usually enough to pass AA without changing the look of the design.",
        "Palette check goes further. Paste your brand colours, choose a background, and see which ones work as text colours. Download the table as CSV to share with your design or development team.",
      ],
    },
    {
      heading: "Honest limits and privacy",
      paragraphs: [
        "This checker uses the WCAG 2.x formula that laws and audits refer to. It does not use the newer APCA method, and it does not support transparent colours, so flatten any overlay colour first. A passing ratio is a strong signal, but it does not replace testing with real users and real devices. Nothing you enter is uploaded, and only your last two colours are remembered on your own device.",
      ],
    },
  ],
  faqs: [
    {
      q: "What contrast ratio do I need for WCAG AA?",
      a: "WCAG AA needs at least 4.5:1 for normal text and 3:1 for large text. User interface components and meaningful graphics also need 3:1 against the colours next to them.",
    },
    {
      q: "What counts as large text?",
      a: "WCAG treats text as large when it is at least 18 point (about 24 pixels) in regular weight, or at least 14 point (about 18.66 pixels) in bold.",
    },
    {
      q: "Is 4.5:1 the same as 4.49:1?",
      a: "No. A ratio just under the limit does not pass. This tool never rounds a failing value up to the threshold, so 4.49 is shown as 4.49 and marked as a fail.",
    },
    {
      q: "Does this tool support dark mode colours?",
      a: "Yes. Contrast is symmetrical, so light text on a dark background is calculated the same way. Use the Dark mode example to see it.",
    },
    {
      q: "Why does my transparent colour show an error?",
      a: "A semi-transparent colour has no single fixed value until it is blended with what is behind it. Blend it with the background first, then enter the solid result.",
    },
    {
      q: "Are my colours uploaded anywhere?",
      a: "No. All calculations run in your browser. Your last text and background colours are saved only on your own device, and Reset clears them.",
    },
  ],
  features: [
    "WCAG 2.x contrast ratio with AA and AAA checks",
    "Hex, rgb(), hsl() and basic colour names",
    "Live preview with normal, large and UI samples",
    "One-tap suggested text colour for AA and AAA",
    "Palette check for many colours at once",
    "Copy report, CSS, JSON and palette table",
    "Download PNG, TXT, JSON, CSS and CSV",
    "Swap, eyedropper where supported, and share",
    "Runs in your browser with no upload",
  ],
  schemaType: "WebApplication",
  related: ["color-converter", "image-compressor", "meta-tag-generator"],
  datePublished: "2026-11-27",
  dateModified: "2026-11-27",
};

export default colorContrastCheckerTool;
