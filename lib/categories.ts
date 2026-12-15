import type { Category, CategorySlug } from "./types";
export const CATEGORIES: Category[] = [
  {
    slug: "text-tools",
    name: "Text Tools",
    tagline: "Count, compare, clean up and restyle text without leaving the page.",
    description: "Free online text tools: word counter, case converter, text diff, duplicate line remover and fancy text. No sign-up, and your text stays in your browser.",
    body: [
      "Text Tools covers the small jobs that come up whenever you write. Count words and characters, switch a heading between upper, lower and title case, compare two versions of a draft to see exactly what changed, remove repeated lines from a list, or turn plain words into styled Unicode text for a bio or a post.",
      "Everything runs in your browser. Paste in an essay, an email, a mailing list or a block of notes and nothing is sent to a server, which matters when the text is unfinished, private or belongs to a client. There is no account to create and no watermark on anything you copy out.",
      "If you only need a quick count, start with the word counter. If two versions disagree, the text diff checker highlights the differences. The duplicate line remover tidies lists, and the invisible text generator makes blank-looking text, though some apps refuse blank names, so test it where you plan to use it. The fancy text generator only restyles English letters and digits, and styled characters can be hard for screen readers, so keep it to short display text.",
    ],
    icon: "type",
    keywords: ["text tools", "word counter", "case converter", "remove duplicate lines", "fancy text generator"],
  },
  {
    slug: "developer-tools",
    name: "Developer Tools",
    tagline: "Format, decode, test and schedule: quick developer checks in the tab you already have open.",
    description: "Free online developer tools: JSON formatter, Base64 converter, JWT decoder, regex tester and cron generator. No sign-up, and it all runs in your browser.",
    body: [
      "These tools handle the quick checks a developer does dozens of times a week. Paste minified JSON to make it readable and catch a stray comma, convert text to and from Base64, open a JSON Web Token to read its header and payload, try a regular expression against sample text, or build a cron schedule and read back when it will run.",
      "Because the work happens in your browser, API responses, tokens and config snippets are not uploaded anywhere. That is a real advantage when the payload came from a staging server or a customer. It is still sensible to avoid pasting live production secrets into any web page, ours included.",
      "Each tool has copy buttons and works on a phone as well as a laptop, so you can check a response from a bug report without opening an editor. Cron syntax and regular expression flavours differ between systems, so confirm the result on the platform where it will actually run. For URL and HTML escaping, see Encoding and Decoding Tools, and for epoch numbers, see Time and Date Tools.",
    ],
    icon: "code",
    keywords: ["developer tools", "json formatter", "base64 encoder decoder", "regex tester online", "cron expression generator"],
  },
  {
    slug: "security-tools",
    name: "Security Tools",
    tagline: "Create and test strong passwords, compute hashes and lock files with encryption built into your browser.",
    description: "Free online security tools: password generator and strength checker, SHA-256 and MD5 hashes, and an AES-256 file encryptor. No sign-up, no passwords sent.",
    body: [
      "Security Tools helps with four everyday jobs. Generate a long random password, check how strong a password you already use really is, compute a hash to confirm that a file or a piece of text has not changed, and encrypt a file or a block of text with a password before you share or store it.",
      "Passwords and hashes are produced with your browser's built-in cryptography, and the encryptor uses AES-256-GCM with a key derived from your password. This happens on your device, so your passwords and files are never sent to us. The one network step is the strength checker's optional breach check, which sends only a short hash prefix and never the password itself; the page explains how it works. The file encryptor has no recovery option: if you forget the password, nobody can open the data, including us.",
      "Be realistic about what a web tool can promise. The encryptor has not been independently audited, and the files it creates open only inside the same tool. A strength score is an estimate, not proof that a password is safe, so use a unique password for each important account and keep a note of it somewhere safe. MD5 is included for checksums and older systems, not for protecting anything.",
    ],
    icon: "shield",
    keywords: ["security tools", "password generator", "password strength checker", "hash generator", "file encryption online"],
  },
  {
    slug: "network-tools",
    name: "Network Tools",
    tagline: "Look up IPs and DNS records, plan IPv4 subnets and estimate download times.",
    description: "Free online network tools: IP lookup, DNS lookup, IPv4 subnet calculator and download time calculator. No sign-up. The two lookups need internet.",
    body: [
      "Network Tools has four practical helpers. The IP lookup shows your public IP address and the details that can be looked up for it, the DNS lookup reads the records published for a domain, the subnet calculator turns an IPv4 address and prefix into a network address, broadcast address, host range and mask, and the download time calculator estimates how long a file takes at a given connection speed.",
      "They differ in one important way. The subnet and download time calculators are plain arithmetic and run entirely in your browser. The IP lookup and the DNS lookup have to ask a service outside your device, so they need an internet connection, and the domain name you type into the DNS lookup is sent to the public DNS provider that answers it. The page says which providers are used.",
      "Typical uses are checking which address a website sees when you connect, confirming that a record change has taken effect, planning how to split a network into smaller subnets, or working out whether a large file will finish downloading before a deadline. The download figure is a theoretical estimate, and real transfers are usually slower. The subnet calculator covers IPv4 only, so IPv6 ranges need another method.",
    ],
    icon: "globe",
    keywords: ["network tools", "what is my ip address", "dns lookup", "ipv4 subnet calculator", "download time calculator"],
  },
  {
    slug: "seo-tools",
    name: "SEO Tools",
    tagline: "Slugs, meta tags, schema, robots.txt, favicons and campaign links for cleaner pages.",
    description: "Free online SEO tools: slug generator, meta tag and schema markup generators, robots.txt and favicon makers, and a UTM link builder. No sign-up.",
    body: [
      "SEO Tools covers the housekeeping that sits around good content. Turn a headline into a short, readable URL slug, draft the meta tags for a page, generate schema markup as JSON-LD, write a robots.txt file, make favicon files for a site, and build campaign links with UTM parameters so your analytics can tell one traffic source from another.",
      "None of these tools audits a site or promises rankings. They help you get the basics tidy and consistent. A clean slug, a title that fits the space a search result gives it, and links tagged the same way every time are small wins that add up across a whole site. Be careful with robots.txt in particular: one wrong line can hide pages from search engines, so read the file again before you upload it.",
      "The generators work in your browser, so unpublished titles and campaign plans are not sent anywhere. The schema tool also offers links to Google's testing pages, and those open on Google's own site. Search engines decide for themselves whether to show rich results. Keep your UTM names lowercase and consistent, because 'Email' and 'email' show up as separate sources in reports.",
    ],
    icon: "trending-up",
    keywords: ["seo tools", "url slug generator", "meta tag generator", "schema markup generator", "robots.txt generator"],
  },
  {
    slug: "data-tools",
    name: "Data Tools",
    tagline: "Convert and tidy CSV, JSON and XML data without uploading your spreadsheet.",
    description: "Free online data tools: CSV to JSON, JSON to CSV, XML to JSON and a CSV cleaner that removes duplicates. No sign-up, and files stay in your browser.",
    body: [
      "Data Tools moves tabular and structured data between the formats people actually use. Turn a CSV export into JSON for an app or an API, flatten JSON back into a CSV that opens in a spreadsheet, convert XML from an older system into JSON, and clean a CSV by removing duplicate rows, blank rows and stray spaces before you import it somewhere else.",
      "Exports often contain customer names, orders or internal figures, so files are read and converted on your device and are not uploaded. Each tool states its own file-size limit on the page, and the limits differ because the work differs. Larger files are handled in stages where possible, so the page keeps responding.",
      "A practical tip: keep the original file and work on a copy. After converting, open the result and check a few rows against the source, especially columns with dates, leading zeros or commas inside quoted text. XML and JSON do not map one to one, so check how attributes and repeated elements came out. The CSV cleaner does not read .xlsx files, so save a spreadsheet as CSV first.",
    ],
    icon: "braces",
    keywords: ["data tools", "csv to json", "json to csv", "xml to json converter", "remove duplicates from csv"],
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
    tagline: "Escape URLs and HTML, and move text between binary, Morse, number bases and Roman numerals.",
    description: "Free online encoding tools: URL and HTML encoders, text to binary, Morse code, number base and Roman numeral converters. No sign-up, all in your browser.",
    body: [
      "Encoding changes how text or numbers are written so they can travel safely or be read in another system, and decoding turns them back. This group has a URL encoder and decoder for query strings and links, an HTML entity encoder and decoder for special characters, a text to binary converter, a Morse code translator, a number base converter and a Roman numeral converter.",
      "Each tool solves a different problem, so pick by the job. The URL tool offers component, full-URI and form-style encoding, warns when a string looks double-encoded, and can break a full URL into its parts and query parameters. The HTML entity tool handles characters such as ampersands, angle brackets and quotes. The number base tool moves values between systems such as binary, decimal and hexadecimal, and the Roman numeral converter works for numbers from 1 to 3999.",
      "Remember that encoding is not encryption. Anyone can decode percent-encoded, entity-encoded, binary or Morse text, so none of them hides anything. If you need to protect a secret, use the file encryptor in Security Tools instead. Escaping text for display is also no replacement for proper escaping in your own code. For Base64, which is closely related, see Developer Tools.",
    ],
    icon: "link",
    keywords: ["url encoder decoder", "html entity encoder", "text to binary", "roman numeral converter", "morse code translator"],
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
    tagline: "Pick, convert, blend and check colors, from a photo to a gradient to a WCAG score.",
    description: "Free online color tools: converter, WCAG contrast checker, image color picker, CSS gradient and palette generators. No sign-up; runs in your browser.",
    body: [
      "Design and Color Tools helps you find a color, turn it into code and then check that people can read it. Pick colors from a photo with the image color picker, convert a value between formats such as HEX and RGB, build a matching palette, make a CSS gradient and copy its code, and score a text and background pair against the WCAG guidelines.",
      "Everything runs in your browser, so a photo you pick colors from and a brand palette you have not announced yet stay on your device. There is nothing to sign up for. Pick the two colors for the contrast checker, read the ratio, and see whether the pair passes for normal and large text. The checker follows WCAG 2.x and does not handle transparency, so for a color with alpha, work out the blended color first and test that.",
      "A passing score is a floor, not the finish line. Thin fonts, busy photo backgrounds and glare on a phone outdoors can still make text hard to read. A generated palette is a starting point for your own taste, not a finished brand system, so check the colors in context before you commit to them.",
    ],
    icon: "eye",
    keywords: ["color tools", "color contrast checker", "image color picker", "css gradient generator", "color palette generator"],
  },
  {
    slug: "social-media-tools",
    name: "Social Media Tools",
    tagline: "Check limits, format and split posts, plan carousels and hashtags, and build links before you publish.",
    description: "Free online social media tools: character counter, post formatters, carousel and thread makers, hashtag sets, link-in-bio, engagement rate. No sign-up.",
    body: [
      "Social Media Tools solves the fiddly bits of posting. Count characters against a platform's limit, format a LinkedIn post so the line breaks survive, keep blank lines in an Instagram caption, split a long text into a numbered thread, lay out a carousel, keep reusable hashtag sets, build a link-in-bio page, and work out an engagement rate. There is also a WhatsApp link maker, a Shorts and TikTok safe zone checker and a YouTube SEO generator for titles, descriptions and tags.",
      "Nothing connects to your accounts. You paste text or choose settings, then copy the result into the app. Drafts are handled in your browser and are not stored on our servers, so an unannounced launch post or a client caption stays private until you publish it. Tools that remember your settings or saved sets keep them in this browser only, so clearing your browser data removes them.",
      "Platform rules change, so treat character limits and safe-zone guides as a close guide rather than a promise, and preview the post in the app before it goes live. No tool can promise reach or growth, and engagement rate is only a way to compare your own posts. For tagging campaign links, use the UTM link builder in SEO Tools, and for restyled text, try the fancy text generator in Text Tools.",
    ],
    icon: "message",
    keywords: ["social media tools", "character counter", "linkedin post formatter", "hashtag manager", "engagement rate calculator"],
  },
  {
    slug: "generators",
    name: "Generators",
    tagline: "Make QR codes, placeholder text, random names and random numbers on the spot.",
    description: "Free online generators: QR code generator, Lorem Ipsum generator, random name picker and random number generator. No sign-up; made in your browser.",
    body: [
      "Generators creates things on demand. Turn a link, Wi-Fi details or plain text into a QR code you can download, produce placeholder paragraphs for a layout, pick a winner from a list of names with a spinning wheel, or draw random numbers from a range you set.",
      "QR codes are made on your device, so the link or Wi-Fi password you encode is not logged by a third-party generator. The codes are static: they have no expiry and no scan counter behind them. The random picker and the number generator draw from what you type in, and nothing is sent anywhere.",
      "For classroom draws, giveaways and team turns, everything stays in the tab. They suit everyday draws, not gambling or anything where security matters. Before printing a QR code, scan it with two different phones and check the destination, because a mistyped character makes a code that looks fine and goes nowhere. For passwords and other random secrets, use the generator in Security Tools.",
    ],
    icon: "zap",
    keywords: ["online generators", "qr code generator", "lorem ipsum generator", "random name picker", "random number generator"],
  },
  {
    slug: "time-date-tools",
    name: "Time and Date Tools",
    tagline: "Read Unix timestamps, work out ages and date gaps, and plan meetings across time zones.",
    description: "Free online time and date tools: Unix timestamp converter, age calculator, time zone converter and date calculator. No sign-up, runs in your browser.",
    body: [
      "Time and Date Tools answers the questions that cause the most mix-ups. What moment does this epoch number in a log mean, how old is someone on a given day, how many days lie between two dates or what date falls after adding some days, and what time will it be for a colleague in another city when it is nine o'clock for you.",
      "The timestamp converter shows a value in your own timezone and in UTC. The age calculator gives an exact result, the date calculator handles the gap between dates and adding or subtracting time, and the time zone converter can suggest an overlapping time for several cities and save a meeting as a calendar file. Daylight saving rules come from your browser's own time zone data.",
      "Two limits are worth knowing. The age calculator counts days in UTC, and a 29 February birthday is counted on 28 February in years that are not leap years. The time zone converter covers about 70 major cities rather than every place on the map. All of it runs in your browser with nothing to sign up for. For cron schedules, see Developer Tools.",
    ],
    icon: "clock",
    keywords: ["time and date tools", "unix timestamp converter", "age calculator", "date calculator", "time zone converter"],
  },
  {
    slug: "math-calculators",
    name: "Math Calculators",
    tagline: "Percentages, loans, savings, tax, tips, grades and BMI, with the working shown.",
    description: "Free online math calculators: percentage, EMI, compound interest, VAT and GST, tip, scientific, BMI, GPA and number to words. No sign-up, nothing is sent.",
    body: [
      "Math Calculators covers the sums that come up in daily life. Work out a percentage, a discount or the change between two numbers, estimate the monthly instalment on a loan with the EMI calculator, see how savings could grow with compound interest, add or remove VAT and GST, split a restaurant bill with a tip, average your grades with the GPA calculator, and check a body mass index. There is also a scientific calculator, and a tool that writes a number out in words.",
      "Results appear next to the figures that produced them, so you can check the answer rather than simply trust it. The percentage calculator can also copy a plain-language explanation of the result, ready to paste into a message or a spreadsheet. Your inputs stay in your browser and are not sent anywhere.",
      "The loan, interest and tax calculators give estimates. Real lenders add fees, change rates and round differently, and tax rates differ by country and by item, so check the rate that applies to you and confirm the exact numbers with your bank or tax office. Grading scales differ between schools, and BMI is a rough screening number, not a diagnosis. This is general information, not financial or medical advice.",
    ],
    icon: "hash",
    keywords: ["math calculators", "percentage calculator", "emi calculator", "vat gst calculator", "tip calculator"],
  },
  {
    slug: "unit-converters",
    name: "Unit Converters",
    tagline: "Switch units, kitchen measures, fuel economy and screen ratios.",
    description: "Free online unit converters: everyday units, cooking measures, fuel economy and an aspect ratio calculator. No sign-up, and it all runs in your browser.",
    body: [
      "Unit Converters is for moments when the numbers are in the wrong system. The unit converter handles everyday measurements, the cooking converter deals with kitchen cases such as cups, spoons and ounces, the fuel economy converter moves between units such as mpg and km/l, and the aspect ratio calculator finds the matching width or height when you resize something and want to keep its proportions.",
      "Pick a value, choose the units on each side and read the answer straight away. Because it runs in your browser, it works quickly on a phone while you are cooking, comparing cars or checking a spec. There is no sign-up, and nothing you enter is stored on a server.",
      "A cup of flour and a cup of sugar do not weigh the same, so converting cooking volume to weight is an approximation that depends on the ingredient. For recipes where accuracy matters, such as baking, use a kitchen scale when you can. For percentages and loan figures, see Math Calculators, and for resizing the image itself, see Image Tools.",
    ],
    icon: "arrow-right",
    keywords: ["unit converters", "unit converter online", "cooking measurement converter", "mpg to km l", "aspect ratio calculator"],
  },
  {
    slug: "web-utility-tools",
    name: "Web Utility Tools",
    tagline: "Check your browser, test your typing, camera and microphone, and record your screen.",
    description: "Free online web utilities: browser info, typing speed test, screen and webcam recorder and a webcam and microphone test. No sign-up, no watermark.",
    body: [
      "Web Utility Tools gathers practical helpers for the browser itself. See what your browser reports about your screen, language and features, measure your typing speed and accuracy, check that your camera and microphone work before a call, and record your screen, webcam or microphone into a video you can save.",
      "The recorder and the test page ask permission before they use a camera or microphone, and anything you record is saved on your device rather than uploaded. Screen capture works on computers but not in most phone browsers, where the camera and microphone options still work. Recordings are lost if you refresh the page, so download them before you leave.",
      "The browser info page is handy when you report a bug or when support asks which browser and version you use, and you can copy or download the summary. If the webcam test shows nothing, check the permission setting for the site and whether another app is using the camera. The typing test keeps your scores on this device only, so clearing your browser data removes them.",
    ],
    icon: "globe",
    keywords: ["web utility tools", "browser info", "typing speed test", "webcam microphone test", "online screen recorder"],
  },
  {
    slug: "productivity-tools",
    name: "Productivity Tools",
    tagline: "A Pomodoro timer, teleprompter, notepad and work hours calculator for focused work.",
    description: "Free online productivity tools: Pomodoro timer, teleprompter, notepad and a work hours calculator. No sign-up, and your notes stay in your browser.",
    body: [
      "Productivity Tools has four focused helpers. The Pomodoro timer splits work into timed focus sessions and short breaks, the online teleprompter scrolls your script on screen at a speed you choose, the online notepad gives you a quick place to write, and the work hours calculator adds up the time you worked from start and finish times and breaks.",
      "All of them run in the tab you have open. There is nothing to install and no account, and what you type stays on your device. Because there is no server behind the notepad, your notes live in this browser on this device, so they do not sync to other devices and clearing your browser data removes them. Copy anything important somewhere safe. Fullscreen and keep-awake support varies by browser and is more limited on iPhone Safari, so test the teleprompter before a live recording.",
      "A common starting point is 25 minutes of focus followed by a 5 minute break, then you see how it fits the way you actually work. For a talk, check the length of your script with the word counter in Text Tools, and use the screen and webcam recorder in Web Utility Tools to record a practice take. For a pay claim, check your totals against your employer's own rules.",
    ],
    icon: "check",
    keywords: ["productivity tools", "pomodoro timer online", "online teleprompter", "online notepad", "work hours calculator"],
  },
  {
    slug: "privacy-tools",
    name: "Privacy Tools",
    tagline: "Strip hidden photo data, redact text, blur faces and draft a privacy policy.",
    description: "Free online privacy tools: remove EXIF data, redact text, blur faces in photos and draft a privacy policy. No sign-up, and nothing is uploaded.",
    body: [
      "Privacy Tools helps you share less than you meant to. The metadata remover strips hidden details such as camera information and GPS location from a photo, the text redactor hides sensitive patterns in text, and the photo blur tool covers faces, number plates and documents with blur, pixelation or a solid block. The privacy policy generator helps a site owner draft a policy from a set of answers.",
      "Each of these jobs involves material you would not want to upload, so the work is done on your device and the file is never sent to us. The photo blur tool saves a newly drawn picture, so the covered areas cannot be recovered from the output, and the original photo's hidden data is not copied across.",
      "Be honest about the limits. The text redactor finds patterns, so it can miss a name or a detail written in an unusual way, and it is not a guarantee of GDPR or HIPAA compliance. Always read the result before you share or publish it. A light blur over small text can sometimes be guessed, so use pixelation or a solid block for anything sensitive. The policy generator produces a draft, not legal advice, so have it checked against the laws that apply to your site. Always read the result before you share or publish it.",
    ],
    icon: "lock",
    keywords: ["privacy tools", "remove exif data", "blur faces in photo", "text redactor", "privacy policy generator"],
  },
  {
    slug: "document-text-helpers",
    name: "Document and Text Helpers",
    tagline: "Preview Markdown, check readability, listen to text and build citations.",
    description: "Free online document helpers: Markdown previewer, readability checker, text to speech reader and citation generator. No sign-up needed.",
    body: [
      "Document and Text Helpers supports people who write for readers. The Markdown previewer renders your formatting as you type, builds an outline from your headings, shows reading time and exports clean Markdown or HTML. The readability checker scores a passage of English so you can see whether it is easy to follow, the text to speech reader reads a draft aloud so you can hear how it sounds, and the citation generator formats a reference for you.",
      "Raw HTML in the source is shown as text rather than run, so previewing Markdown from an unknown source stays safe. The previewer, the readability checker and the citation generator work in your browser, so a draft README, a client document or an unpublished article is not uploaded. The text to speech reader uses the voices your browser or device provides, and some devices use online voices, in which case the text is sent to that voice service. Choose an offline voice if the text is private.",
      "Readability formulas measure sentence and word length, not whether the content is good, and they are designed for English only. Use the score as a prompt to shorten long sentences, not as a target to chase. Citation styles change between editions and schools, so check the result against your own style guide or your teacher's rules. For counts and comparisons of the same text, see the word counter and text diff checker in Text Tools.",
    ],
    icon: "file-text",
    keywords: ["markdown previewer", "readability score checker", "text to speech reader", "citation generator", "reading time"],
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
