export const emailPhoneLinkExtractorTool = {
  slug: "email-phone-link-extractor",
  name: "Email, Phone and Link Extractor",
  h1: "Bulk Email, Phone and Link Extractor",
  tagline: "Pull every email address, phone number or link out of pasted text or text files, as a clean list.",
  metaTitle: "Free Email and Phone Extractor, No Sign-Up",
  metaDescription:
    "Free online tool to extract emails, phone numbers and links from pasted text or files in bulk. No sign-up, nothing is uploaded.",
  category: "text-tools",
  icon: "mail",
  keywords: [
    "email extractor",
    "extract emails from text",
    "bulk email extractor",
    "phone number extractor",
    "extract phone numbers from text",
    "url extractor",
    "extract links from text",
    "domain list from urls",
    "find emails in text",
    "remove duplicate emails",
  ],
  intro:
    "This free email, phone and link extractor reads any text you give it and returns a clean list of the email addresses, phone numbers or links inside. Paste an email thread, the source of a web page, a contact export or a pile of notes, or add several text files at once, and the list is ready as you type. It is free forever, needs no sign-up, and everything runs on your own device, so your text is never uploaded and no link is ever visited.",
  howTo: [
    "Paste your text into the box, or tap Add text files to load one or more txt, csv or html files.",
    "Pick a tab: Emails, Links or Phone numbers. The number in each tab shows how many were found.",
    "Adjust the options. Remove duplicates is on by default, and you can sort the list, keep only domains, or choose a minimum phone length.",
    "Read the list. Each item has its own Copy button, and repeats show how many times they appeared.",
    "Use Copy all with a separator you choose, or download the list as TXT or CSV. Reset clears everything after a second tap, and Undo brings it back.",
  ],
  sections: [
    {
      heading: "What it finds",
      paragraphs: [
        "Emails are found anywhere in the text, including inside mailto links and page source. Links are anything starting with http or https, plus addresses that start with www. if you leave that option on. Phone numbers are found by their shape: seven to fifteen digits with the usual spaces, dashes, dots and brackets, with an optional plus sign.",
        "Trailing punctuation is cleaned off, so a link at the end of a sentence loses its full stop, and a link inside brackets does not keep the closing bracket.",
      ],
    },
    {
      heading: "Duplicates, sorting and domains",
      paragraphs: [
        "With duplicates removed, the same address written in different capitals counts once, and the list shows how many times it appeared. Turn the option off to see every match in the order it was found.",
        "You can sort by order found, A to Z or most often. On the Links tab, Domains only turns every link into a host name with www. removed, which gives a quick list of the sites a text mentions.",
      ],
    },
    {
      heading: "Phone numbers and false matches",
      paragraphs: [
        "Phone numbers have no single worldwide format, so the tool does not apply country rules. Dates, IP addresses and prices with decimals are skipped, and plain digits with no separators need at least ten digits.",
        "Raise the minimum digits to cut noise, or choose Digits only to get one consistent format. Two numbers that look the same once spaces are removed are treated as duplicates.",
      ],
    },
    {
      heading: "Bulk text and files",
      paragraphs: [
        "The box takes up to one million characters, and each added file can be up to 5 MB. Files are read in your browser. Text-based files work well, while PDF, Word and Excel files need their text copied out first.",
        "The page shows the first 500 results so it stays fast, but Copy all and both downloads include everything that was found.",
      ],
    },
    {
      heading: "Honest limits",
      paragraphs: [
        "The tool finds text that looks like an address, link or number. It cannot tell whether an address exists, a link works or a number is in use. Long order numbers can look like phone numbers, and addresses with non-English letters may be missed.",
        "Use it only on text you are allowed to use. Collecting contact details to send unsolicited messages can break anti-spam and privacy laws.",
      ],
    },
  ],
  faqs: [
    {
      q: "How do I extract all emails from a block of text?",
      a: "Paste the text, stay on the Emails tab and read the list. Remove duplicates is on by default, so each address appears once. Tap Copy all to get them separated by new lines, commas or semicolons.",
    },
    {
      q: "Can it pull links out of page source or an HTML file?",
      a: "Yes. Paste the source or add the .html file and open the Links tab. It finds addresses inside href attributes as well as links written in plain text.",
    },
    {
      q: "Will it find phone numbers from any country?",
      a: "It finds numbers by shape, with seven to fifteen digits and common separators, so many countries work. It does not check country codes or local rules, so review the list for odd matches.",
    },
    {
      q: "Why was a long number picked up as a phone number?",
      a: "Order numbers and similar codes can have the same shape as a phone number. Raise the minimum digits, or check the list by eye before you use it.",
    },
    {
      q: "Does it check that an email address is real?",
      a: "No. It only checks that the text is shaped like an address. Whether the mailbox exists cannot be known without contacting the mail server, which this tool never does.",
    },
    {
      q: "What does Domains only do?",
      a: "On the Links tab it replaces each link with its host name, removes www. and merges repeats. That gives a short list of the sites mentioned in the text.",
    },
    {
      q: "How big a text can I use?",
      a: "Up to one million characters in the box, and up to 5 MB for each added file. The page lists the first 500 results, but Copy all and the downloads contain every item.",
    },
    {
      q: "Is it okay to collect emails with this tool?",
      a: "Use it on text you are allowed to use, such as your own inbox export or a list you already hold. Sending unsolicited messages to collected addresses can break anti-spam and privacy laws in many places.",
    },
    {
      q: "Is anything uploaded or saved?",
      a: "Nothing is sent anywhere and no link is visited. Text up to 100,000 characters and your options are kept in this browser only so they are there next time, and Reset clears them.",
    },
  ],
  features: [
    "Emails, links and phone numbers in one page with tabs",
    "Works on pasted text or several text files at once",
    "Remove duplicates with a count of repeats",
    "Sort by order found, A to Z or most often",
    "Domains only list from any set of links",
    "Minimum digits and digits-only format for phone numbers",
    "Copy any item, Copy all with your separator, TXT and CSV downloads",
    "Up to 1,000,000 characters per run",
    "Free, no sign-up, nothing uploaded",
  ],
  schemaType: "WebApplication",
  related: [
    "text-redactor",
    "duplicate-line-remover",
    "word-counter",
    "csv-cleaner",
    "case-converter",
    "text-diff-checker",
  ],
  datePublished: "2026-12-21",
  dateModified: "2026-12-21",
};

export default emailPhoneLinkExtractorTool;
