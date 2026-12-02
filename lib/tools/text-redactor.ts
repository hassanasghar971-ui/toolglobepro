export const textRedactorTool = {
  slug: "text-redactor",
  name: "Text Redactor",
  h1: "Text Redactor: Hide Emails, Phone Numbers and Card Numbers Online",
  tagline: "Mask personal data in any text before you share it. Private, instant, no upload.",
  metaTitle: "Text Redactor - Hide Emails, Phone Numbers & Card Numbers",
  metaDescription:
    "Free online text redactor. Hide emails, phone numbers, card numbers, SSNs, IBANs, IP addresses and custom words in your browser. Nothing is uploaded.",
  category: "privacy-tools",
  icon: "lock",
  keywords: [
    "text redactor",
    "redact text online",
    "hide email addresses in text",
    "mask phone numbers",
    "remove personal information from text",
    "redact credit card numbers",
    "remove PII from text",
    "anonymize text online",
    "sensitive data masker",
    "redact logs before sharing",
  ],
  intro:
    "Paste a log, an email thread or a support ticket and the Text Redactor hides the sensitive parts in one click. It finds email addresses, phone numbers, card numbers, SSNs, IBANs, IP addresses, links and any custom words you add, then replaces them with labels, blocks or masked text. Everything happens in your browser, so the text you paste is never uploaded.",
  howTo: [
    "Paste your text, drop a .txt file onto the box, or press Open file.",
    "Choose which data types to hide: emails, phones, cards, SSNs, IBANs, IP addresses, links or @handles.",
    "Add names or other words in the custom words box, one per line.",
    "Pick a style: label, numbered, black blocks, stars or partial.",
    "Review the findings, press Keep visible on any false alarm, then copy or download the redacted text.",
  ],
  sections: [
    {
      heading: "Why redact text before you share it",
      paragraphs: [
        "Most privacy slips are not hacks. They are copy and paste mistakes: a customer email left in a bug report, a phone number inside a chat export, a server address in a log you posted to a public forum. Once the text is online you cannot take it back. Taking thirty seconds to mask the personal parts first is the cheapest protection there is.",
        "People use a redactor before posting to Stack Overflow or a GitHub issue, before sending a chat export to a colleague, before attaching a transcript to a support request, or before pasting a document into any online service they do not fully control.",
      ],
    },
    {
      heading: "What the tool looks for",
      paragraphs: [
        "The detector uses patterns plus checksums, not guesswork. Card numbers must pass the Luhn check, so a random 16-digit order number is usually left alone. IBANs must pass the mod 97 test. US Social Security numbers must follow the real area, group and serial rules. Emails, phone numbers, IPv4 addresses and web links are matched by their shape, and you can switch each type on or off.",
        "Names, street addresses and company names have no fixed shape, so no pattern can find them reliably. Add them to the custom words box, one per line, and they are hidden everywhere they appear, with optional case-insensitive and whole-word matching.",
      ],
    },
    {
      heading: "Five ways to hide the result",
      paragraphs: [
        "Label mode swaps each item for a tag such as [EMAIL], which keeps the text readable. Numbered mode adds a counter, so the same email always gets the same tag ([EMAIL_1]) and a conversation still makes sense after redaction. Black blocks and stars keep the original length. Partial mode keeps the last four characters, which is handy for card endings, or the first letter and domain of an email address.",
      ],
    },
    {
      heading: "Review before you copy",
      paragraphs: [
        "Automatic detection will sometimes flag something harmless, such as a version number that looks like an IP address. The findings list shows every match, and the Keep visible button un-hides a value with a single tap. A highlighted preview shows exactly where each match sits in your original text, and the CSV or JSON report lists what was hidden without storing the original values.",
      ],
    },
    {
      heading: "Private by design, honest about limits",
      paragraphs: [
        "The redaction runs entirely in your browser. There is no upload, no account and no server copy. Your options are remembered on your device; your text and custom words are not.",
        "This is a helper, not a compliance guarantee. It will not catch everything, for example numbers written out in words, unusual phone formats or personal details with no pattern. Always read the final output before sharing it, and use professional tools for legal, medical or regulated documents. Pastes are limited to 300,000 characters, and text files to 2 MB.",
      ],
    },
  ],
  faqs: [
    {
      q: "Is my text uploaded anywhere?",
      a: "No. The text is processed by JavaScript inside your own browser tab. Nothing is sent to a server, and closing the tab removes it. Only your option choices are stored on your device.",
    },
    {
      q: "Will it find names and street addresses?",
      a: "Not automatically. Names and addresses do not follow a fixed pattern, so the tool does not guess. Add them to the custom words box, one per line, and every occurrence is hidden.",
    },
    {
      q: "How accurate is the card and IBAN detection?",
      a: "Card numbers must pass the Luhn checksum and IBANs must pass the mod 97 check, which removes most false alarms. A fake number that happens to pass the checksum can still be flagged, and a mistyped real number will be missed.",
    },
    {
      q: "Can I undo a redaction?",
      a: "The output cannot be reversed, and the tool does not store a mapping. Your original text stays in the input box until you clear it, so keep your own copy if you need the original.",
    },
    {
      q: "Is this enough for GDPR, HIPAA or other compliance rules?",
      a: "No. It is a convenience tool that reduces accidental sharing. It is not legal advice and not a certified anonymisation method. Review the result yourself and use qualified tools for regulated data.",
    },
    {
      q: "What is the size limit?",
      a: "You can paste up to 300,000 characters or open a plain text file up to 2 MB. The highlighted preview shows the first 20,000 characters, while the redacted output covers everything.",
    },
  ],
  features: [
    "Hides emails, phone numbers, card numbers, US SSNs, IBANs, IPv4 addresses, links and @handles",
    "Luhn and mod 97 checks to reduce false alarms",
    "Custom words with ignore-case and whole-word options",
    "Five styles: label, numbered, black blocks, stars, partial",
    "Keep visible button for false positives",
    "Highlighted preview of what was found",
    "Copy output, download .txt, CSV and JSON reports, and Share where supported",
    "Paste, open file, drag and drop, load example and reset",
    "100% in your browser, nothing uploaded",
  ],
  schemaType: "WebApplication",
  maxFileMB: 2,
  related: ["hash-generator", "image-metadata-remover", "word-counter"],
  datePublished: "2026-11-27",
  dateModified: "2026-11-27",
};

export default textRedactorTool;
