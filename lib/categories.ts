import type { Category, CategorySlug } from "./types";

export const CATEGORIES: Category[] = [
  {
    slug: "text-tools",
    name: "Text Tools",
    tagline: "Count, compare, convert and restyle text without leaving the page.",
    description: "Free online text tools: word counter, case converter, text diff checker and fancy text generator. No sign-up, and your writing stays in your browser.",
    body: [
      "Text Tools covers the small jobs that come up whenever you write. Count words and characters, switch a heading between upper, lower and title case, compare two versions of a draft to see exactly what changed, or turn plain words into styled Unicode text for a bio or a post.",
      "Everything runs in your browser. Paste in an essay, an email or a block of notes and nothing is sent to a server, which matters when the text is unfinished, private or belongs to a client. There is no account to create and no watermark on anything you copy out.",
      "If you only need a quick count, start with the word counter. If two versions disagree, the text diff checker highlights the differences between them. The fancy text generator only restyles English letters and digits, so it suits short display text rather than long documents.",
    ],
    icon: "type",
    keywords: ["text tools", "word counter", "case converter", "text compare online", "fancy text generator"],
  },
  {
    slug: "developer-tools",
    name: "Developer Tools",
    tagline: "Format, decode and inspect code and payloads in the tab you already have open.",
    description: "Free online developer tools: JSON formatter and validator, Base64 encoder and decoder, and JWT decoder. No sign-up, and your data stays in your browser.",
    body: [
      "These tools handle the quick checks a developer does dozens of times a week. Paste minified JSON to make it readable and catch a stray comma, convert text to and from Base64, or open a JSON Web Token to read its header and payload while you debug a login problem.",
      "Because the work happens in your browser, API responses, tokens and config snippets are not uploaded anywhere. That is a real advantage when the payload came from a staging server or a customer. It is still sensible to avoid pasting live production secrets into any web page, ours included.",
      "Each tool has copy buttons and works on a phone as well as a laptop, so you can check a response from a bug report without opening an editor. For URL escaping and other encoding jobs, see Encoding and Decoding Tools.",
    ],
    icon: "code",
    keywords: ["developer tools", "json formatter", "base64 encoder decoder", "jwt decoder", "online dev utilities"],
  },
  {
    slug: "security-tools",
    name: "Security Tools",
    tagline: "Create strong passwords, compute hashes and lock files with encryption built into your browser.",
    description: "Free online security tools: password generator, SHA-256 and MD5 hash generator, and a file encryptor using AES-256. No sign-up, and nothing is uploaded.",
    body: [
      "Security Tools helps with three everyday jobs. Generate a long random password, compute a hash to check that a file or a piece of text has not changed, and encrypt a file or a block of text with a password before you share or store it.",
      "Passwords and hashes are produced with your browser's built-in cryptography, and the encryptor uses AES-256-GCM with a key derived from your password. All of it happens on your device, so your password and your files are never sent to us. The file encryptor has no recovery option: if you forget the password, nobody can open the data, including us.",
      "Be realistic about what a web tool can promise. The encryptor has not been independently audited, and the files it creates open only inside the same tool. Use a unique password for each important item and keep a note of it somewhere safe. MD5 is included for checksums and older systems, not for protecting anything.",
    ],
    icon: "shield",
    keywords: ["security tools", "password generator", "hash generator", "file encryption online", "sha-256 generator"],
  },
  {
    slug: "network-tools",
    name: "Network Tools",
    tagline: "Look up an IP address and work out IPv4 subnets without installing anything.",
    description: "Free online network tools: IP address lookup and an IPv4 subnet calculator. No sign-up. Subnet math runs in your browser; the lookup needs internet.",
    body: [
      "Network Tools has two practical helpers. The IP lookup shows your public IP address and the details that can be looked up for it. The subnet calculator takes an IPv4 address and prefix and returns the network address, broadcast address, usable host range and mask.",
      "They differ in one important way. The subnet calculator is plain arithmetic and runs entirely in your browser, so it works with any address you type in. The IP lookup has to get its answer from outside your device, so it needs an internet connection and cannot keep everything local the way the rest of the site does.",
      "Typical uses are checking which address a website sees when you connect, planning how to split a network into smaller subnets, or double-checking a firewall rule before you apply it. The subnet calculator covers IPv4 only, so IPv6 ranges need another method. For URLs and encoded query strings, see Encoding and Decoding Tools.",
    ],
    icon: "globe",
    keywords: ["network tools", "what is my ip address", "ip lookup", "subnet calculator", "ipv4 subnet calculator"],
  },
  {
    slug: "seo-tools",
    name: "SEO Tools",
    tagline: "Slugs, meta tags and campaign links for cleaner pages and clearer analytics.",
    description: "Free online SEO tools: URL slug generator, meta tag generator and UTM link builder. No sign-up, and everything you type stays in your browser.",
    body: [
      "SEO Tools covers the housekeeping that sits around good content. Turn a headline into a short, readable URL slug, draft the meta tags for a page, and build campaign links with UTM parameters so your analytics can tell one traffic source from another.",
      "None of these tools audits a site or promises rankings. They help you get the basics tidy and consistent. A clean slug, a title that fits the space a search result gives it, and links tagged the same way every time are small wins that add up across a whole site.",
      "The work happens in your browser, so unpublished titles and campaign plans are not sent anywhere. Build a link in the UTM builder, copy it and paste it into your post or email. Keep your UTM names lowercase and consistent, because 'Email' and 'email' show up as separate sources in reports.",
    ],
    icon: "trending-up",
    keywords: ["seo tools", "url slug generator", "meta tag generator", "utm link builder", "campaign url builder"],
  },
  {
    slug: "data-tools",
    name: "Data Tools",
    tagline: "Convert and tidy CSV and JSON data without uploading your spreadsheet.",
    description: "Free online data tools: CSV to JSON, JSON to CSV and a CSV cleaner that removes duplicates. No sign-up, and your files stay in your browser.",
    body: [
      "Data Tools moves tabular data between the formats people actually use. Turn a CSV export into JSON for an app or an API, flatten JSON back into a CSV that opens in a spreadsheet, and clean a CSV by removing duplicate rows, blank rows and stray spaces before you import it somewhere else.",
      "Exports often contain customer names, orders or internal figures, so files are read and converted on your device and are not uploaded. Each tool states its own file-size limit on the page, and the limits differ because the work differs. Larger files are handled in stages where possible, so the page keeps responding.",
      "A practical tip: keep the original file and work on a copy. After converting, open the result and check a few rows against the source, especially columns with dates, leading zeros or commas inside quoted text. The CSV cleaner does not read .xlsx files, so save a spreadsheet as CSV first.",
    ],
    icon: "braces",
    keywords: ["data tools", "csv to json", "json to csv", "remove duplicates from csv", "csv cleaner"],
  },
  {
    slug: "file-tools",
    name: "File Tools",
    tagline: "Split, merge and zip files in your browser, with the size limits shown up front.",
    description: "Free online file tools: text file splitter, text and CSV file merger, and a ZIP creator and extractor. No sign-up, and files stay on your device.",
    body: [
      "File Tools handles jobs that usually need desktop software. Split a very large text file into smaller parts, join several text or CSV files into one, or bundle files into a ZIP and open one that someone has sent you.",
      "Files are read by your browser and never uploaded, so a log file, an export or a folder of documents stays on your device. Each page lists its own limit instead of one promise for the whole group. Those limits are caps, not guarantees, because a very large file still depends on how much memory your phone or computer has free.",
      "Know the boundaries. The merger works with plain UTF-8 text and CSV, and the ZIP tool deals with standard ZIP files only, so password-protected archives, RAR and 7z are outside what it does. If a job fails halfway, try a smaller batch or close other tabs and run it again.",
    ],
    icon: "upload",
    keywords: ["file tools", "split text file", "merge csv files", "zip files online", "unzip online"],
  },
  {
    slug: "converters",
    name: "Converters",
    tagline: "Change image formats, turn SVGs into PNGs and make GIFs from videos or photos.",
    description: "Free online converters: image format converter, SVG to PNG, video to GIF and images to GIF. No sign-up, no watermark, and files stay in your browser.",
    body: [
      "Converters changes a file from the format you have into the one you need. Switch an image between PNG, JPG and WebP, turn an SVG into a PNG at a size you choose, make a short animated GIF from a video clip, or build one from a set of photos.",
      "Conversion happens on your device, so photos and clips are not uploaded, and nothing is stamped on the result. Browsers do not all support the same formats, which is why a few limits exist. Not every video codec can be opened by every browser, and some older browsers cannot save WebP. If a file will not load, the page tells you.",
      "GIFs are large for what they show, so keep them short and small if you plan to share them. For plain image shrinking rather than a format change, the Image Tools group has a compressor and a resizer. To remove location data from a photo before sharing it, use the metadata remover in Privacy Tools.",
    ],
    icon: "refresh",
    keywords: ["online converters", "image format converter", "svg to png", "video to gif", "images to gif"],
  },
  {
    slug: "encoding-decoding-tools",
    name: "Encoding and Decoding Tools",
    tagline: "Escape URLs and turn text into binary, all in your browser.",
    description: "Free online encoding and decoding tools: URL encoder and decoder plus a text to binary converter. No sign-up, and your text stays in your browser.",
    body: [
      "Encoding changes how text is written so it can travel safely, and decoding turns it back. The URL encoder and decoder handles percent-encoding for query strings and links, and the text to binary converter shows the binary form of any text and reads it back again.",
      "The URL tool offers component, full-URI and form-style encoding, warns when a string looks double-encoded, and can break a full URL into its parts and query parameters. That makes it a quick way to trace a broken redirect or a messy tracking link.",
      "Remember that encoding is not encryption. Anyone can decode percent-encoded or binary text, so neither one hides anything. If you need to protect a secret, use the file encryptor in Security Tools instead. For Base64, which is closely related, see Developer Tools.",
    ],
    icon: "link",
    keywords: ["url encoder decoder", "percent encoding", "text to binary", "binary to text", "encode decode online"],
  },
  {
    slug: "image-tools",
    name: "Image Tools",
    tagline: "Compress, resize, crop and watermark photos, or make passport photos, on your own device.",
    description: "Free online image tools: compressor, resizer, cropper, WebP converter, watermark maker and passport photo maker. No sign-up, nothing is uploaded.",
    body: [
      "Image Tools is for getting photos ready to use. Shrink the file size of a batch of pictures with the compressor, set exact pixel sizes with the resizer, cut a picture to a ratio with the cropper, save images as lightweight WebP, add your own text or logo mark, or make a passport or ID photo at the correct size.",
      "Everything is processed on your device with your browser's own image features. Photos are not uploaded, which is the main reason people choose these over web services, especially for ID pictures, family photos and unreleased product shots. Nothing is added to the result, and there is no sign-up. Each tool states its file limits on the page.",
      "Pick by goal. Use the compressor when the file is too heavy to email or upload, the resizer when a form asks for set dimensions, and the cropper when the shape is wrong. The passport photo maker does not detect faces and cannot promise that a particular embassy will accept the result, so check the rules for your document. To remove hidden location data, see Privacy Tools.",
    ],
    icon: "sparkles",
    keywords: ["image tools", "compress image online", "resize image online", "crop image online", "passport photo maker"],
  },
  {
    slug: "design-color-tools",
    name: "Design and Color Tools",
    tagline: "Convert color values and check text contrast against WCAG.",
    description: "Free online color tools: a HEX to RGB color converter and a WCAG color contrast checker. No sign-up, and everything runs in your browser.",
    body: [
      "Design and Color Tools helps you move a color from a mockup into code and then check that people can read it. The converter changes a value between common web formats such as HEX and RGB, and the contrast checker scores a text and background pair against the WCAG guidelines.",
      "Pick the two colors, read the ratio, and see whether the pair passes for normal and large text. The checker follows WCAG 2.x and does not handle transparency, so for a color with alpha, work out the blended color first and test that.",
      "A passing score is a floor, not the finish line. Thin fonts, busy photo backgrounds and glare on a phone outdoors can still make text hard to read. Everything runs in your browser with nothing to sign up for, so you can test a brand palette before it is public.",
    ],
    icon: "eye",
    keywords: ["color tools", "hex to rgb", "color converter", "color contrast checker", "wcag contrast"],
  },
  {
    slug: "social-media-tools",
    name: "Social Media Tools",
    tagline: "Check limits, format posts and build chat links before you publish.",
    description: "Free online social media tools: character counter, LinkedIn post formatter, Instagram line breaks, WhatsApp link maker and safe zone checker. No sign-up.",
    body: [
      "Social Media Tools solves the fiddly bits of posting. Count characters against a platform's limit, format a LinkedIn post so the line breaks and spacing survive, keep blank lines in an Instagram caption, create a WhatsApp link that opens a chat with a message already typed, and check where Shorts and TikTok buttons will cover your video.",
      "Nothing connects to your accounts. You paste text or choose settings, then copy the result into the app. Drafts are handled in your browser and are not stored on our servers, so an unannounced launch post or a client caption stays private until you publish it.",
      "Platform rules change, so treat character limits and safe-zone guides as a close guide rather than a promise, and preview the post in the app before it goes live. For tagging campaign links, use the UTM link builder in SEO Tools, and for restyled text, try the fancy text generator in Text Tools.",
    ],
    icon: "message",
    keywords: ["social media tools", "character counter", "linkedin post formatter", "instagram line break", "whatsapp link generator"],
  },
  {
    slug: "generators",
    name: "Generators",
    tagline: "Make QR codes, placeholder text and random picks on the spot.",
    description: "Free online generators: QR code generator, Lorem Ipsum generator and random name picker. No sign-up, and what you create is made in your browser.",
    body: [
      "Generators creates things on demand. Turn a link, Wi-Fi details or plain text into a QR code you can download, produce placeholder paragraphs for a layout, or pick a winner from a list of names with a spinning wheel.",
      "QR codes are made on your device, so the link or Wi-Fi password you encode is not logged by a third-party generator. The codes are static: they have no expiry and no scan counter behind them. The random picker draws from the list you type in, and the list is not sent anywhere.",
      "For classroom draws, giveaways and team turns, the picker keeps everything in the tab. Before printing a QR code, scan it with two different phones and check the destination, because a mistyped character makes a code that looks fine and goes nowhere. For passwords and other random secrets, use the generator in Security Tools.",
    ],
    icon: "zap",
    keywords: ["online generators", "qr code generator", "lorem ipsum generator", "random name picker", "wheel spinner"],
  },
  {
    slug: "time-date-tools",
    name: "Time and Date Tools",
    tagline: "Read Unix timestamps, work out ages and plan meetings across time zones.",
    description: "Free online time and date tools: Unix timestamp converter, age calculator and time zone converter. No sign-up, and all calculations run in your browser.",
    body: [
      "Time and Date Tools answers the questions that cause the most mix-ups. What moment does this epoch number in a log mean, how old is someone on a given day, and what time will it be for a colleague in another city when it is nine o'clock for you.",
      "The timestamp converter shows a value in your own timezone and in UTC. The age calculator gives an exact result, and the time zone converter can suggest an overlapping time for several cities and save a meeting as a calendar file. Daylight saving rules come from your browser's own time zone data.",
      "Two limits are worth knowing. The age calculator counts days in UTC, and a 29 February birthday is counted on 28 February in years that are not leap years. The time zone converter covers about 70 major cities rather than every place on the map. All of it runs in your browser with nothing to sign up for.",
    ],
    icon: "clock",
    keywords: ["time and date tools", "unix timestamp converter", "epoch converter", "age calculator", "time zone converter"],
  },
  {
    slug: "math-calculators",
    name: "Math Calculators",
    tagline: "Percentages, loan payments and compound growth with the working shown.",
    description: "Free online math calculators: percentage calculator, EMI loan calculator and compound interest calculator. No sign-up, and nothing leaves your browser.",
    body: [
      "Math Calculators covers three jobs that come up in daily life. Work out a percentage, a discount or the change between two numbers, estimate the monthly instalment on a loan with the EMI calculator, and see how savings could grow over time with compound interest.",
      "Results appear next to the figures that produced them, so you can check the answer rather than simply trust it. The percentage calculator can also copy a plain-language explanation of the result, ready to paste into a message or a spreadsheet.",
      "The loan and interest calculators give estimates. Real lenders add fees, change rates and round differently, so use the figures to compare options and then confirm the exact numbers with your bank. This is general information, not financial advice. Your inputs stay in your browser and are not sent anywhere.",
    ],
    icon: "hash",
    keywords: ["math calculators", "percentage calculator", "emi calculator", "compound interest calculator", "loan calculator"],
  },
  {
    slug: "unit-converters",
    name: "Unit Converters",
    tagline: "Switch between metric and imperial, and between cups and grams in the kitchen.",
    description: "Free online unit converters: a general unit converter and a cooking measurement converter. No sign-up, and every conversion runs in your browser.",
    body: [
      "Unit Converters is for moments when the numbers are in the wrong system. The unit converter handles everyday measurements, and the cooking converter deals with the kitchen cases that a plain length or weight table misses, such as cups, spoons and ounces.",
      "Pick a value, choose the units on each side and read the answer straight away. Because it runs in your browser, it works quickly on a phone while you are cooking or checking a spec. There is no sign-up, and nothing you enter is stored on a server.",
      "A cup of flour and a cup of sugar do not weigh the same, so converting cooking volume to weight is an approximation that depends on the ingredient. For recipes where accuracy matters, such as baking, use a kitchen scale when you can. For percentages and loan figures, see Math Calculators.",
    ],
    icon: "arrow-right",
    keywords: ["unit converters", "unit converter online", "cooking measurement converter", "cups to grams", "metric to imperial"],
  },
  {
    slug: "web-utility-tools",
    name: "Web Utility Tools",
    tagline: "Check your browser, test your typing speed and record your screen or camera.",
    description: "Free online web utilities: browser info checker, typing speed test and a screen and webcam recorder. No sign-up, no watermark, and all run in your browser.",
    body: [
      "Web Utility Tools gathers practical helpers for the browser itself. See what your browser reports about your screen, language and features, measure your typing speed and accuracy, and record your screen, webcam or microphone into a video you can save.",
      "The recorder asks permission before it uses a camera or microphone and saves the clip on your device rather than uploading it. Screen capture works on computers but not in most phone browsers, where the camera and microphone options still work. Recordings are lost if you refresh the page, so download them before you leave.",
      "The browser info page is handy when you report a bug or when support asks which browser and version you use, and you can copy or download the summary. The typing test keeps your scores on this device only, so clearing your browser data removes them.",
    ],
    icon: "globe",
    keywords: ["web utility tools", "browser info", "typing speed test", "online screen recorder", "webcam recorder"],
  },
  {
    slug: "productivity-tools",
    name: "Productivity Tools",
    tagline: "A Pomodoro timer and an on-screen teleprompter for focused work and confident delivery.",
    description: "Free online productivity tools: a Pomodoro focus timer and an online teleprompter for scripts. No sign-up, and everything runs in your browser.",
    body: [
      "Productivity Tools has two focused helpers. The Pomodoro timer splits work into timed focus sessions and short breaks, and the online teleprompter scrolls your script on screen at a speed you choose so you can read to camera or rehearse a talk.",
      "Both run in the tab you have open. There is nothing to install and no account, and the script you paste into the teleprompter stays on your device. Fullscreen and keep-awake support varies by browser and is more limited on iPhone Safari, so test the teleprompter before a live recording.",
      "A common starting point is 25 minutes of focus followed by a 5 minute break, then you see how it fits the way you actually work. For a talk, check the length of your script with the word counter in Text Tools, and use the screen and webcam recorder in Web Utility Tools to record a practice take.",
    ],
    icon: "check",
    keywords: ["productivity tools", "pomodoro timer online", "online teleprompter", "focus timer", "free teleprompter"],
  },
  {
    slug: "privacy-tools",
    name: "Privacy Tools",
    tagline: "Strip hidden photo data, redact text and blur faces before you share.",
    description: "Free online privacy tools: remove EXIF data from photos, redact sensitive text and blur faces or plates in images. No sign-up, nothing is uploaded.",
    body: [
      "Privacy Tools helps you share less than you meant to. The metadata remover strips hidden details such as camera information and GPS location from a photo, the text redactor hides sensitive patterns in text, and the photo blur tool covers faces, number plates and documents with blur, pixelation or a solid block.",
      "Each of these jobs involves material you would not want to upload, so the work is done on your device and the file is never sent to us. The photo blur tool saves a newly drawn picture, so the covered areas cannot be recovered from the output, and the original photo's hidden data is not copied across.",
      "Be honest about the limits. The text redactor finds patterns, so it can miss a name or a detail written in an unusual way, and it is not a guarantee of GDPR or HIPAA compliance. Always read the result before you share it. A light blur over small text can sometimes be guessed, so use pixelation or a solid block for anything sensitive.",
    ],
    icon: "lock",
    keywords: ["privacy tools", "remove exif data", "blur faces in photo", "text redactor", "remove photo metadata"],
  },
  {
    slug: "document-text-helpers",
    name: "Document and Text Helpers",
    tagline: "Preview Markdown live and check how easy your writing is to read.",
    description: "Free online document helpers: a live Markdown previewer and a readability score checker for English text. No sign-up, and your writing stays in your browser.",
    body: [
      "Document and Text Helpers supports people who write for readers. The Markdown previewer renders your formatting as you type, builds an outline from your headings, shows reading time and exports clean Markdown or HTML. The readability checker scores a passage of English so you can see whether it is easy to follow.",
      "Raw HTML in the source is shown as text rather than run, so previewing Markdown from an unknown source stays safe. Both tools work in your browser, which means a draft README, a client document or an unpublished article is not uploaded, and there is nothing to sign up for.",
      "Readability formulas measure sentence and word length, not whether the content is good, and they are designed for English only. Use the score as a prompt to shorten long sentences, not as a target to chase. For counts and comparisons of the same text, see the word counter and text diff checker in Text Tools.",
    ],
    icon: "file-text",
    keywords: ["markdown previewer", "markdown editor online", "readability score checker", "document helpers", "reading time"],
  },
];

function firstSegment(slug: string): string {
  const parts = slug.split("-");
  return parts[0] ?? slug;
}

function buildAliasTable(list: Category[]): Map<string, CategorySlug> {
  const table = new Map<string, CategorySlug>();
  const uses = new Map<string, number>();
  for (const c of list) {
    table.set(c.slug, c.slug);
    const key = firstSegment(c.slug);
    uses.set(key, (uses.get(key) ?? 0) + 1);
  }
  for (const c of list) {
    const key = firstSegment(c.slug);
    if (uses.get(key) === 1 && !table.has(key)) {
      table.set(key, c.slug);
    }
  }
  return table;
}

const ALIASES = buildAliasTable(CATEGORIES);

const BY_SLUG = new Map<string, Category>(
  CATEGORIES.map((c): [string, Category] => [c.slug, c]),
);

export function getCategory(slug: string) {
  return BY_SLUG.get(slug);
}

export function getAllCategories(): Category[] {
  return CATEGORIES;
}

export function getCategorySlugs(): CategorySlug[] {
  return CATEGORIES.map((c) => c.slug);
}

export function isCategorySlug(value: string): value is CategorySlug {
  return BY_SLUG.has(value);
}

export function resolveCategorySlug(value: string) {
  return ALIASES.get(value.trim().toLowerCase());
}
