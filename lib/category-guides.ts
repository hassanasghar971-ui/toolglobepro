export type GuideItem = { slug: string; when: string };

const GUIDES = {
  "image-tools": [
    { slug: "image-compressor", when: "Shrinking photos so they email, upload or fit a form limit. Handles many photos at once and can give you a ZIP." },
    { slug: "image-to-webp-converter", when: "Turning JPG and PNG photos into WebP for lighter web pages. Older Safari versions cannot create WebP files." },
    { slug: "id-passport-photo-maker", when: "Making an ID or passport photo at the size your form asks for. It does not detect faces, so check the rules for your country." },
    { slug: "image-resizer", when: "Setting an exact width and height in pixels, for a profile picture, a banner or a page layout." },
    { slug: "image-cropper", when: "Trimming a photo to the part that matters, or to a shape that fits where it will be used." },
    { slug: "photo-watermark-maker", when: "Stamping a watermark on photos before you share them, with up to 50 photos in one go." },
  ],
  "converters": [
    { slug: "image-format-converter", when: "Changing an image from one format to another, such as PNG to JPG or JPG to WebP." },
    { slug: "svg-to-png-converter", when: "Exporting an SVG logo or icon as a PNG that every app and form accepts." },
    { slug: "video-to-gif-maker", when: "Turning a short video clip into an animated GIF for chats and posts." },
    { slug: "images-to-gif-maker", when: "Putting several still photos in a row to make an animated GIF slideshow." },
    { slug: "number-to-words-converter", when: "Writing out numbers in full English words for cheques, invoices, legal documents or formal text." },
  ],
  "social-media-tools": [
    { slug: "social-media-character-counter", when: "Checking a post against a platform's character limit before you publish it." },
    { slug: "whatsapp-link-generator", when: "Making a click-to-chat link that opens a WhatsApp conversation with your number." },
    { slug: "shorts-tiktok-safe-zone-checker", when: "Checking that captions and faces in a vertical video are not hidden under app buttons." },
    { slug: "linkedin-post-formatter", when: "Laying out a long LinkedIn post so the paragraphs and spacing read well." },
    { slug: "instagram-caption-line-break-generator", when: "Keeping blank lines and line breaks in an Instagram caption, so it does not collapse into one block." },
    { slug: "carousel-post-maker", when: "Turning text or a quote into swipeable slides or a quote image for Instagram, LinkedIn or Stories." },
    { slug: "thread-post-splitter", when: "Cutting a long text into numbered posts that fit the character limit of X, Threads, Bluesky or Mastodon." },
    { slug: "hashtag-set-manager", when: "Cleaning, saving and mixing your own hashtag sets so you can paste the right group within an app's tag limit." },
    { slug: "link-in-bio-page-builder", when: "Building a simple link page from your photo, links and social buttons, as one file you can host yourself." },
    { slug: "engagement-rate-calculator", when: "Checking how your posts perform, comparing them, and working out ad cost and return from numbers you type in." },
    { slug: "youtube-seo-generator", when: "Getting YouTube title ideas, a description and tags for a video, or checking a title before you publish." },
  ],
  "text-tools": [
    { slug: "word-counter", when: "Counting words, characters and sentences while you write or edit a draft." },
    { slug: "case-converter", when: "Switching a block of text to upper case, lower case, title case and similar styles." },
    { slug: "text-diff-checker", when: "Comparing two versions of a text to see exactly what was added, removed or changed." },
    { slug: "fancy-text-generator", when: "Making decorative text for a bio or a post. It works with English letters and digits only." },
    { slug: "duplicate-line-remover", when: "Cleaning a pasted list: dropping repeated or empty lines, sorting, counting repeats, or switching between lines and comma lists." },
    { slug: "invisible-text-generator", when: "Copying a blank or invisible character, or finding and removing hidden characters from pasted text." },
  ],
  "time-date-tools": [
    { slug: "timestamp-converter", when: "Turning a Unix timestamp into a readable date, or a date back into a timestamp." },
    { slug: "age-calculator", when: "Finding someone's exact age, or the gap between two dates, in years, months and days." },
    { slug: "time-zone-converter", when: "Picking a meeting time that works across cities. It covers about 70 cities." },
  ],
  "seo-tools": [
    { slug: "slug-generator", when: "Turning a page title into a clean, readable URL slug." },
    { slug: "meta-tag-generator", when: "Writing the title, description and share-preview tags for a page, with length checks." },
    { slug: "utm-link-builder", when: "Tagging campaign links so your analytics shows which post or email brought the visit." },
    { slug: "schema-markup-generator", when: "Creating JSON-LD structured data for an FAQ, article, product, event, local business or breadcrumb trail." },
    { slug: "favicon-generator", when: "Making a favicon.ico, Apple touch icon and Android icons for your website from an image, a letter or an emoji." },
    { slug: "robots-txt-generator", when: "Making a robots.txt file, testing which pages a crawler can open, or building a sitemap.xml from a list of page addresses." },
  ],
  "math-calculators": [
    { slug: "percentage-calculator", when: "Everyday percentage questions, such as discounts, tips and how much something changed." },
    { slug: "emi-calculator", when: "Checking the monthly payment and total interest on a fixed-rate loan, with a full schedule." },
    { slug: "compound-interest-calculator", when: "Seeing how savings or an investment could grow over time. It is an estimate, not financial advice." },
    { slug: "scientific-calculator", when: "Everyday and school maths with brackets, powers, roots, trig in degrees or radians, logs, factorials and memory." },
    { slug: "bmi-calculator", when: "Checking your BMI and healthy weight range, or working out daily calories, body fat and ideal weight for a diet or fitness goal." },
    { slug: "gpa-calculator", when: "Working out your semester GPA or CGPA, converting a CGPA to a percentage, or finding the grade you need next term." },
    { slug: "vat-gst-calculator", when: "Adding VAT, GST or sales tax to a price, taking tax out of a total, or working out a discount and tax on a bill." },
    { slug: "tip-calculator", when: "Working out a tip, splitting a restaurant bill between friends, or sharing a bill by what each person ordered." },
  ],
  "developer-tools": [
    { slug: "base64-converter", when: "Encoding text to Base64, or decoding a Base64 string back to readable text." },
    { slug: "json-formatter", when: "Tidying messy JSON so it is readable, and checking that it is valid." },
    { slug: "jwt-decoder", when: "Looking inside a JSON Web Token to read its header and claims while you debug." },
    { slug: "regex-tester", when: "Testing a pattern against real text, seeing every match and group, and trying a replacement before you use it in code." },
    { slug: "cron-expression-generator", when: "Turning a cron expression into plain English, checking its next run times, or building a cron schedule without memorising the syntax." },
  ],
  "generators": [
    { slug: "qr-code-generator", when: "Creating a QR code for a link, a text or a Wi-Fi network that people can scan." },
    { slug: "lorem-ipsum-generator", when: "Filling a mock-up with placeholder text of the length you need." },
    { slug: "random-name-picker", when: "Drawing a winner, or choosing who goes first, fairly from a list of names." },
    { slug: "random-number-generator", when: "Picking numbers in a range, rolling dice, flipping a coin, or drawing lottery and raffle lines." },
  ],
  "file-tools": [
    { slug: "text-file-splitter", when: "Cutting a huge text, CSV or log file into smaller pieces that open or import easily." },
    { slug: "text-csv-file-merger", when: "Joining several text or CSV files into one file." },
    { slug: "zip-creator-extractor", when: "Packing files into a ZIP, or opening a standard ZIP to take files out. Password-protected ZIPs are not supported." },
  ],
  "web-utility-tools": [
    { slug: "browser-info", when: "Checking your browser, screen size and supported features before you report a bug." },
    { slug: "typing-speed-test", when: "Measuring how fast and how accurately you type." },
    { slug: "screen-webcam-recorder", when: "Recording your webcam, or your screen on a computer, straight from the browser." },
    { slug: "webcam-microphone-test", when: "Checking that your camera, microphone, speakers, screen or keyboard works before a call." },
  ],
  "security-tools": [
    { slug: "password-generator", when: "Creating a strong random password for a new account." },
    { slug: "hash-generator", when: "Creating a SHA-256 or MD5 hash, for example to compare two values." },
    { slug: "file-encryptor", when: "Locking a file or text with a password so only someone who knows it can open it. There is no recovery if the password is lost." },
  ],
  "data-tools": [
    { slug: "csv-to-json", when: "Converting a spreadsheet export into JSON for an app or an API." },
    { slug: "json-to-csv-converter", when: "Turning JSON data into a CSV file you can open in a spreadsheet." },
    { slug: "csv-cleaner", when: "Removing duplicate rows and tidying a messy CSV before you import it." },
    { slug: "xml-to-json-converter", when: "Beautifying or checking an XML file, converting XML to JSON, or turning JSON back into XML." },
  ],
  "privacy-tools": [
    { slug: "image-metadata-remover", when: "Stripping EXIF data, such as location and camera details, from a photo before you post it." },
    { slug: "text-redactor", when: "Hiding emails, phone numbers and similar details in text. It finds patterns, so read the result before you share it." },
    { slug: "photo-blur-redact", when: "Blurring or blocking out faces and text in a photo." },
    { slug: "privacy-policy-generator", when: "Writing a privacy policy, terms of use or disclaimer for your website, blog or app." },
  ],
  "productivity-tools": [
    { slug: "pomodoro-timer", when: "Working in focused bursts with short breaks." },
    { slug: "online-teleprompter", when: "Reading a script on screen while you record a video." },
    { slug: "online-notepad", when: "Jotting down notes, to-do lists or drafts that you want saved automatically on this device, without creating an account." },
    { slug: "work-hours-calculator", when: "Adding up shifts and breaks, handling overnight work, converting minutes to decimal hours, or estimating overtime pay." },
  ],
  "design-color-tools": [
    { slug: "color-converter", when: "Converting a colour between formats such as HEX and RGB." },
    { slug: "color-contrast-checker", when: "Checking whether text and background colours are readable enough under the WCAG 2.x guidelines." },
    { slug: "image-color-picker", when: "Getting the HEX or RGB code of a colour in a photo, or pulling a palette out of a picture." },
    { slug: "css-gradient-generator", when: "Making a CSS gradient, box shadow or rounded corners and copying the code." },
    { slug: "color-palette-generator", when: "Building a color palette from one color, making a Tailwind-style shade scale, or getting random palette ideas." },
  ],
  "network-tools": [
    { slug: "ip-lookup", when: "Seeing your public IP address and where it appears to be. This tool has to contact a server to do it." },
    { slug: "ip-subnet-calculator", when: "Working out network ranges, masks and usable addresses for an IPv4 subnet." },
    { slug: "download-time-calculator", when: "Working out how long a download will take, what speed you need, or how much data fits in a given time." },
    { slug: "dns-lookup", when: "Looking up a domain's A, MX, TXT or NS records, or checking its SPF, DKIM and DMARC email setup." },
  ],
  "encoding-decoding-tools": [
    { slug: "url-encoder-decoder", when: "Making a URL or query string safe to send, or reading one that is full of percent codes." },
    { slug: "text-to-binary-converter", when: "Turning text into binary, or binary back into text. It is not encryption." },
    { slug: "morse-code-translator", when: "Translating plain text into Morse code dots and dashes, or decoding Morse code back into readable text." },
  ],
  "unit-converters": [
    { slug: "unit-converter", when: "Converting values between everyday units." },
    { slug: "cooking-measurement-converter", when: "Switching recipe amounts between cups, grams and spoons." },
    { slug: "fuel-economy-converter", when: "Converting mpg, km/L and L/100 km, or working out what a trip, a tank or a second car will cost." },
    { slug: "aspect-ratio-calculator", when: "Finding an aspect ratio, resizing without stretching, cropping to 16:9, or looking up A4 size in pixels and screen PPI." },
  ],
  "document-text-helpers": [
    { slug: "markdown-previewer", when: "Writing Markdown and seeing how it will look as you type." },
    { slug: "readability-score-checker", when: "Checking how easy an English text is to read." },
    { slug: "text-to-speech-reader", when: "Listening to an article, email, study notes or a draft instead of reading it, or proofreading by ear with a voice and speed you choose." },
    { slug: "citation-generator", when: "Writing an APA, MLA, Chicago or Harvard reference and in-text citation for a website, book or journal article." },
  ],
} as { [key: string]: GuideItem[] };

export function getCategoryGuide(categorySlug: string) {
  return GUIDES[categorySlug] ?? [];
}
