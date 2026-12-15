export type FaqItem = {
  q: string;
  a: string;
};

export type Taggable = {
  slug: string;
  faqs: FaqItem[];
};

export type SeoOverride = {
  metaTitle: string;
  metaDescription: string;
  tagline: string;
  intro: string;
  keywords: string[];
  extraFaqs: FaqItem[];
};

const MODIFIED = "2026-11-27";
const MAX_RELATED = 6;

const KNOWN_SLUGS: string[] = [
  "word-counter",
  "ip-lookup",
  "password-generator",
  "base64-converter",
  "json-formatter",
  "slug-generator",
  "qr-code-generator",
  "hash-generator",
  "case-converter",
  "image-compressor",
  "text-diff-checker",
  "lorem-ipsum-generator",
  "color-converter",
  "unit-converter",
  "timestamp-converter",
  "markdown-previewer",
  "csv-to-json",
  "url-encoder-decoder",
  "image-format-converter",
  "image-metadata-remover",
  "percentage-calculator",
  "pomodoro-timer",
  "social-media-character-counter",
  "emi-calculator",
  "meta-tag-generator",
  "browser-info",
  "text-file-splitter",
  "whatsapp-link-generator",
  "shorts-tiktok-safe-zone-checker",
  "linkedin-post-formatter",
  "online-teleprompter",
  "image-to-webp-converter",
  "instagram-caption-line-break-generator",
  "json-to-csv-converter",
  "age-calculator",
  "utm-link-builder",
  "color-contrast-checker",
  "ip-subnet-calculator",
  "text-to-binary-converter",
  "text-redactor",
  "compound-interest-calculator",
  "cooking-measurement-converter",
  "random-name-picker",
  "jwt-decoder",
  "readability-score-checker",
  "text-csv-file-merger",
  "svg-to-png-converter",
  "typing-speed-test",
  "video-to-gif-maker",
  "zip-creator-extractor",
  "screen-webcam-recorder",
  "id-passport-photo-maker",
  "images-to-gif-maker",
  "fancy-text-generator",
  "time-zone-converter",
  "image-resizer",
  "image-cropper",
  "photo-watermark-maker",
  "file-encryptor",
  "csv-cleaner",
  "photo-blur-redact",
  "image-color-picker",
  "carousel-post-maker",
  "thread-post-splitter",
  "hashtag-set-manager",
  "link-in-bio-page-builder",
  "engagement-rate-calculator",
  "regex-tester",
  "morse-code-translator",
  "duplicate-line-remover",
  "number-to-words-converter",
  "scientific-calculator",
  "bmi-calculator",
  "text-to-speech-reader",
  "online-notepad",
  "download-time-calculator",
  "fuel-economy-converter",
  "work-hours-calculator",
  "random-number-generator",
  "css-gradient-generator",
  "date-calculator",
  "password-strength-checker",
  "number-base-converter",
  "schema-markup-generator",
  "webcam-microphone-test",
  "gpa-calculator",
  "privacy-policy-generator",
  "citation-generator",
  "dns-lookup",
  "aspect-ratio-calculator",
  "xml-to-json-converter",
  "favicon-generator",
  "color-palette-generator",
  "youtube-seo-generator",
  "robots-txt-generator",
  "cron-expression-generator",
  "invisible-text-generator",
  "vat-gst-calculator",
  "tip-calculator",
  "roman-numeral-converter",
  "html-entity-encoder-decoder",
];

const RELATED: Record<string, string[]> = {
  "percentage-calculator": ["emi-calculator", "vat-gst-calculator", "tip-calculator", "compound-interest-calculator", "unit-converter", "age-calculator"],
  "pomodoro-timer": ["online-notepad", "work-hours-calculator", "typing-speed-test", "online-teleprompter", "timestamp-converter", "random-name-picker"],
  "social-media-character-counter": ["linkedin-post-formatter", "instagram-caption-line-break-generator", "thread-post-splitter", "youtube-seo-generator", "word-counter", "whatsapp-link-generator"],
  "emi-calculator": ["compound-interest-calculator", "percentage-calculator", "vat-gst-calculator", "age-calculator"],
  "meta-tag-generator": ["slug-generator", "schema-markup-generator", "robots-txt-generator", "favicon-generator", "utm-link-builder", "social-media-character-counter"],
  "browser-info": ["ip-lookup", "webcam-microphone-test", "ip-subnet-calculator", "dns-lookup", "screen-webcam-recorder", "typing-speed-test"],
  "text-file-splitter": ["text-csv-file-merger", "json-to-csv-converter", "zip-creator-extractor", "duplicate-line-remover", "word-counter"],
  "whatsapp-link-generator": ["qr-code-generator", "utm-link-builder", "link-in-bio-page-builder", "instagram-caption-line-break-generator", "social-media-character-counter"],
  "shorts-tiktok-safe-zone-checker": ["video-to-gif-maker", "youtube-seo-generator", "carousel-post-maker", "screen-webcam-recorder", "online-teleprompter", "instagram-caption-line-break-generator"],
  "linkedin-post-formatter": ["social-media-character-counter", "thread-post-splitter", "instagram-caption-line-break-generator", "hashtag-set-manager", "readability-score-checker", "word-counter"],
  "online-teleprompter": ["screen-webcam-recorder", "webcam-microphone-test", "readability-score-checker", "word-counter", "shorts-tiktok-safe-zone-checker"],
  "image-to-webp-converter": ["image-compressor", "image-format-converter", "image-resizer", "svg-to-png-converter", "image-metadata-remover"],
  "instagram-caption-line-break-generator": ["linkedin-post-formatter", "hashtag-set-manager", "social-media-character-counter", "carousel-post-maker", "shorts-tiktok-safe-zone-checker", "case-converter"],
  "json-to-csv-converter": ["csv-to-json", "csv-cleaner", "json-formatter", "xml-to-json-converter", "text-csv-file-merger", "text-file-splitter"],
  "age-calculator": ["date-calculator", "timestamp-converter", "time-zone-converter", "percentage-calculator", "pomodoro-timer"],
  "utm-link-builder": ["meta-tag-generator", "slug-generator", "link-in-bio-page-builder", "url-encoder-decoder", "whatsapp-link-generator", "robots-txt-generator"],
  "color-contrast-checker": ["color-converter", "color-palette-generator", "css-gradient-generator", "image-color-picker", "svg-to-png-converter", "qr-code-generator"],
  "ip-subnet-calculator": ["ip-lookup", "dns-lookup", "browser-info", "download-time-calculator", "text-to-binary-converter", "url-encoder-decoder"],
  "text-to-binary-converter": ["base64-converter", "number-base-converter", "morse-code-translator", "url-encoder-decoder", "html-entity-encoder-decoder", "hash-generator"],
  "text-redactor": ["image-metadata-remover", "photo-blur-redact", "file-encryptor", "invisible-text-generator", "privacy-policy-generator", "password-generator"],
  "compound-interest-calculator": ["emi-calculator", "percentage-calculator", "vat-gst-calculator", "age-calculator"],
  "cooking-measurement-converter": ["unit-converter", "percentage-calculator", "pomodoro-timer"],
  "random-name-picker": ["random-number-generator", "pomodoro-timer", "password-generator", "lorem-ipsum-generator"],
  "jwt-decoder": ["base64-converter", "json-formatter", "hash-generator", "timestamp-converter", "password-strength-checker"],
  "readability-score-checker": ["word-counter", "text-diff-checker", "linkedin-post-formatter", "case-converter", "citation-generator"],
  "text-csv-file-merger": ["text-file-splitter", "csv-cleaner", "csv-to-json", "json-to-csv-converter", "zip-creator-extractor", "duplicate-line-remover"],
  "svg-to-png-converter": ["image-format-converter", "favicon-generator", "image-resizer", "image-compressor", "image-to-webp-converter", "images-to-gif-maker"],
  "typing-speed-test": ["pomodoro-timer", "online-teleprompter", "word-counter", "random-name-picker"],
  "video-to-gif-maker": ["images-to-gif-maker", "screen-webcam-recorder", "image-compressor", "image-to-webp-converter"],
  "zip-creator-extractor": ["text-file-splitter", "text-csv-file-merger", "image-compressor", "screen-webcam-recorder"],
  "screen-webcam-recorder": ["video-to-gif-maker", "webcam-microphone-test", "online-teleprompter", "zip-creator-extractor", "browser-info"],
  "id-passport-photo-maker": ["image-compressor", "image-resizer", "image-cropper", "image-metadata-remover", "image-format-converter", "image-to-webp-converter"],
  "images-to-gif-maker": ["video-to-gif-maker", "image-resizer", "image-compressor", "svg-to-png-converter", "image-to-webp-converter"],
  "image-resizer": ["image-cropper", "image-compressor", "aspect-ratio-calculator", "image-format-converter", "id-passport-photo-maker", "photo-watermark-maker"],
  "image-cropper": ["image-resizer", "aspect-ratio-calculator", "image-compressor", "photo-blur-redact", "id-passport-photo-maker", "image-format-converter"],
  "photo-watermark-maker": ["image-resizer", "image-compressor", "image-metadata-remover", "image-cropper", "photo-blur-redact", "image-format-converter"],
  "photo-blur-redact": ["image-metadata-remover", "text-redactor", "image-cropper", "photo-watermark-maker", "image-compressor", "image-resizer"],
};

export const SEO_OVERRIDES: Record<string, SeoOverride> = {
  "jwt-decoder": {
    metaTitle: "Free JWT Decoder Online, No Sign-Up",
    metaDescription:
      "Free online JWT decoder, no sign-up needed. Read exp and iat as dates and verify HS256, RS256 or ES256 signatures. Runs in your browser, no upload.",
    tagline: "Paste a token to see its claims, its expiry time and whether the signature is valid.",
    intro:
      "This free online JWT decoder needs no sign-up. Paste a token to read its header, claims and expiry time as real dates, then verify the signature with a secret or a public key. Everything runs in your browser, so your token is never uploaded, and the tool is free forever.",
    keywords: [
      "check jwt expiry online",
      "jwt exp to date",
      "verify jwt signature hs256 online",
      "decode jwt without uploading",
      "jwt bearer token decoder",
      "verify rs256 jwt with public key",
      "build jwt token hs256 online",
      "jwt claims reference",
    ],
    extraFaqs: [
      {
        q: "How do I check when a JWT expires?",
        a: "Paste the token and look at the status line. The exp claim is shown as a real date in UTC and in your local time, with a live countdown. The status uses your device clock, so a wrong clock gives a wrong answer.",
      },
      {
        q: "Is it safe to paste a JWT into an online decoder?",
        a: "Treat a token like a password. This page decodes it inside your browser and does not send it anywhere, but it is still wise to use expired or test tokens whenever you can, and never paste live production tokens into a site you do not trust. The payload of a normal JWT is only encoded, not encrypted, so anyone holding the token can read it.",
      },
    ],
  },
  "readability-score-checker": {
    metaTitle: "Free Online Readability Checker, No Sign-Up",
    metaDescription:
      "Free online readability checker, no sign-up. Get Flesch Reading Ease, grade level, long sentences and hard words. Your text stays in your browser.",
    tagline: "Paste your writing and see its reading level, long sentences and hard words in seconds.",
    intro:
      "This free online readability checker needs no sign-up. Paste English text to see Flesch Reading Ease, US grade level, long sentences and hard words in one view. It runs in your browser, so your draft is never uploaded, and the tool stays free forever.",
    keywords: [
      "check reading grade level of text",
      "flesch reading ease calculator",
      "gunning fog index calculator",
      "how to lower flesch kincaid grade",
      "find long sentences in my writing",
      "plain english checker for emails",
      "grade 8 reading level checker",
      "readability score for blog post",
    ],
    extraFaqs: [
      {
        q: "What reading level should a blog post have?",
        a: "Many web writers aim for roughly grade 6 to 8, because it is easy to scan on a phone. News and reports often sit a little higher. Treat this as a guide, not a rule, and pick the target chip that matches your readers.",
      },
      {
        q: "How do I make my writing easier to read?",
        a: "Split the sentences flagged as long, swap hard words for plainer ones and cut wordy phrases such as in order to. The Sentences tab and the Words and tips tab list each of these, and you can copy or download them.",
      },
    ],
  },
  "random-name-picker": {
    metaTitle: "Free Random Name Picker Online, No Sign-Up",
    metaDescription:
      "Free online random name picker, no sign-up. Pick winners, spin a wheel, make fair teams, draw numbers and roll dice. Runs in your browser.",
    tagline: "Paste your names, then pick a winner, spin the wheel or split everyone into fair teams.",
    intro:
      "This free online random name picker needs no sign-up. Paste a list to pick winners, spin the wheel, make balanced teams, draw random numbers or roll dice. Draws use your browser's secure random generator, nothing is uploaded, and the tool is free forever.",
    keywords: [
      "random team generator for class",
      "pick a random winner from a list",
      "spin the wheel names",
      "split names into groups online",
      "raffle winner picker",
      "classroom name picker",
      "draw names from a hat online",
      "roll dice online",
    ],
    extraFaqs: [
      {
        q: "How do I split a class into random teams?",
        a: "Paste the names, open the Team maker tab, choose how you want to split the group and press the button. You can then copy each team or download the result. Press it again for a fresh split.",
      },
      {
        q: "Is the random pick really fair?",
        a: "Yes, as far as a browser allows. Each entry is chosen with the browser's secure random generator, using a method that avoids bias, so every name has the same chance. On the spin wheel the winner is drawn first and the animation only shows it. It is not a certified lottery or a legal draw.",
      },
    ],
  },
  "cooking-measurement-converter": {
    metaTitle: "Free Cooking Converter Online, No Sign-Up",
    metaDescription:
      "Free online cooking converter, no sign-up. Turn recipe cups into grams, convert oven temperatures and whole recipes. Nothing is uploaded.",
    tagline: "Paste a recipe and convert its cups, grams and oven temperatures in one go.",
    intro:
      "This free online cooking measurement converter needs no sign-up. Paste a recipe or enter a single measurement to get matching grams, cups and oven temperatures, using typical ingredient averages. It runs in your browser, nothing is uploaded, and it is free forever.",
    keywords: [
      "convert recipe cups to grams",
      "convert whole recipe to metric",
      "us cups to grams by ingredient",
      "cooking measurement converter by ingredient",
      "baking conversion chart online",
      "oven temperature converter fahrenheit celsius",
    ],
    extraFaqs: [
      {
        q: "Why does a cup of flour weigh less than a cup of sugar?",
        a: "A cup measures volume, not weight, and every ingredient packs differently. That is why the converter uses a typical gram value for each ingredient. For baking where precision matters, weighing on a kitchen scale is still the most reliable method.",
      },
      {
        q: "Can I convert a whole recipe at once?",
        a: "Yes. Paste the recipe and the lines the tool recognises are converted. Ranges and lines it does not understand are left unchanged, so nothing is silently altered. The limit is 20,000 characters or 300 lines per paste.",
      },
    ],
  },
  "compound-interest-calculator": {
    metaTitle: "Free Compound Interest Calculator Online",
    metaDescription:
      "Free online compound interest calculator, no sign-up. See how savings could grow with your own rate and time. Estimate only, in your browser.",
    tagline: "Enter an amount, a rate and a time to see how your money could grow.",
    intro:
      "This free online compound interest calculator needs no sign-up. Enter your starting amount, interest rate and time to see an estimate of how your savings could grow. It runs in your browser, nothing is uploaded, and it is free forever. Results are estimates, not financial advice.",
    keywords: [
      "compound interest calculator for savings",
      "how much will 10000 grow in 10 years",
      "investment growth calculator online",
      "compound interest formula example",
    ],
    extraFaqs: [
      {
        q: "How do I calculate compound interest by hand?",
        a: "Use A = P x (1 + r / n) ^ (n x t), where P is the starting amount, r the yearly rate as a decimal, n the number of times interest is added per year and t the number of years. For 1,000 at 5% compounded yearly for 10 years, that is 1,000 x 1.05 ^ 10, about 1,628.89.",
      },
      {
        q: "Is the result guaranteed?",
        a: "No. It is a mathematical estimate based on the rate you enter. Real returns vary, and fees, taxes and inflation are not included. The calculator accepts up to 100 years. It is not financial advice.",
      },
    ],
  },
  "ip-subnet-calculator": {
    metaTitle: "Free Subnet Calculator Online, No Sign-Up",
    metaDescription:
      "Free online IPv4 subnet calculator, no sign-up. Get network, broadcast, usable range and mask from any CIDR, then split into subnets. In your browser.",
    tagline: "Enter an IP and CIDR to see the network, broadcast address, usable hosts and subnet mask.",
    intro:
      "This free online IPv4 subnet calculator needs no sign-up. Enter an address and a prefix to get the network, broadcast address, usable host range and subnet mask, then split the block into smaller subnets. It runs in your browser, nothing is uploaded, and it is free forever.",
    keywords: [
      "split a /24 into smaller subnets",
      "cidr to subnet mask chart",
      "how many usable hosts in a /26",
      "ip range from cidr",
      "network and broadcast address calculator",
      "subnet calculator for ccna practice",
    ],
    extraFaqs: [
      {
        q: "How many usable hosts are in a /24?",
        a: "A /24 has 256 addresses, and 254 of them are usable because the first is the network address and the last is the broadcast address. Very small blocks such as /31 and /32 are special cases used for point-to-point links and single hosts.",
      },
      {
        q: "How do I split a network into smaller subnets?",
        a: "Add bits to the prefix. Each extra bit doubles the number of subnets and halves the addresses in each one, so a /24 becomes two /25 blocks or four /26 blocks. The split feature lists them for you, up to 1,024 subnets at a time, and you can copy or download the list.",
      },
    ],
  },
  "color-contrast-checker": {
    metaTitle: "Free Color Contrast Checker Online",
    metaDescription:
      "Free online color contrast checker, no sign-up. Test text and background colors against WCAG AA and AAA and copy the ratio. Runs in your browser.",
    tagline: "Pick a text and background color and see the contrast ratio with an instant pass or fail.",
    intro:
      "This free online color contrast checker needs no sign-up. Enter a text color and a background color to see the WCAG contrast ratio and whether it passes AA and AAA. It runs in your browser, nothing is uploaded, and it is free forever.",
    keywords: [
      "wcag contrast ratio checker for text",
      "check button color contrast aa",
      "4.5:1 contrast ratio checker",
      "accessible color combinations checker",
      "contrast checker hex codes",
      "large text 3:1 contrast",
    ],
    extraFaqs: [
      {
        q: "What contrast ratio does WCAG require?",
        a: "For level AA, normal text needs at least 4.5:1, and large text and interface components need at least 3:1. Level AAA asks for 7:1 for normal text and 4.5:1 for large text. The checker shows which levels your pair passes.",
      },
      {
        q: "Does this checker support transparent colors?",
        a: "No. It uses the WCAG 2.x formula with solid colors, so it does not handle alpha transparency or the newer APCA method. If your color is transparent, work out the final solid color on its background first and test that.",
      },
    ],
  },
  "utm-link-builder": {
    metaTitle: "Free UTM Link Builder Online, No Sign-Up",
    metaDescription:
      "Free online UTM link builder, no sign-up. Tag one URL or build up to 500 links in bulk, then copy or export them. Runs in your browser.",
    tagline: "Add campaign tags to any link, one at a time or hundreds in bulk, and copy the result.",
    intro:
      "This free online UTM link builder needs no sign-up. Add source, medium and campaign tags to a URL, or build up to 500 tagged links in one run and export them. It runs in your browser, so your links are never uploaded, and the tool is free forever.",
    keywords: [
      "add utm parameters to url",
      "bulk utm link generator",
      "utm builder for email newsletter",
      "utm naming convention",
      "utm_campaign utm_medium examples",
      "utm parameters for social posts",
    ],
    extraFaqs: [
      {
        q: "Which UTM parameters do I need?",
        a: "The three most used are utm_source (where the click comes from), utm_medium (the channel type) and utm_campaign (the campaign name). utm_term and utm_content are optional extras for keywords and for telling similar links apart.",
      },
      {
        q: "Should UTM values be lowercase?",
        a: "It is a good habit. Most analytics reports treat Email and email as two different values, which splits your data. Pick one lowercase naming convention, use it for every link and write it down for your team.",
      },
    ],
  },
  "shorts-tiktok-safe-zone-checker": {
    metaTitle: "Free Shorts & TikTok Safe Zone Checker",
    metaDescription:
      "Free online safe zone checker for Shorts, Reels and TikTok, no sign-up. Preview a vertical image or video under the app overlays. Nothing is uploaded.",
    tagline: "See where Shorts, Reels and TikTok buttons will cover your video before you post.",
    intro:
      "This free online safe zone checker lays the app overlays on top of your vertical image or video, so you can see whether a caption, face or logo ends up hidden behind buttons. It is free forever, needs no sign-up, and everything stays in your browser. The guide areas are approximate because each app changes its layout now and then, so treat them as a safety margin, not a rule.",
    keywords: [
      "shorts safe zone",
      "tiktok safe zone checker",
      "instagram reels safe zone",
      "vertical video safe area",
      "reels text cut off",
      "free safe zone checker online",
    ],
    extraFaqs: [
      {
        q: "Why is my text hidden behind the buttons on Reels or Shorts?",
        a: "Each app places its like, comment and caption buttons over the video, mostly along the bottom and the right side. Keeping important text and faces inside the safe area, away from those edges, stops them being covered.",
      },
      {
        q: "Are the safe zone sizes exact?",
        a: "No. They are close estimates based on common layouts, and apps change them from time to time. Leave a little extra space, and test with a private post if it really matters.",
      },
    ],
  },
  "linkedin-post-formatter": {
    metaTitle: "Free LinkedIn Post Formatter, No Sign-Up",
    metaDescription:
      "Free online LinkedIn post formatter, no sign-up. Space your lines, check the hook and character limit, then copy it. Runs in your browser.",
    tagline: "Space out your LinkedIn post, check the hook and the limit, then copy it.",
    intro:
      "A plain LinkedIn post easily turns into a wall of text. This free online formatter helps you add clear spacing, see how your opening lines look before the See more cut, and keep an eye on the character limit. It is free forever, has no sign-up, and your draft never leaves your browser. The limits it shows are approximate, since LinkedIn can change them.",
    keywords: [
      "linkedin post formatter",
      "linkedin line break generator",
      "format linkedin post online",
      "linkedin post hook preview",
      "linkedin character counter",
      "free linkedin post formatter",
    ],
    extraFaqs: [
      {
        q: "How long can a LinkedIn post be?",
        a: "Personal posts allow roughly 3,000 characters, but only the first few lines show before See more. The tool shows both so you can tighten your opening. LinkedIn can change these limits, so use them as a guide.",
      },
      {
        q: "Will my line breaks survive when I paste into LinkedIn?",
        a: "Normally yes, because the text keeps its line breaks. If something looks off after pasting, check the preview in LinkedIn before you publish.",
      },
    ],
  },
  "online-teleprompter": {
    metaTitle: "Free Online Teleprompter, No Sign-Up",
    metaDescription:
      "Free online teleprompter, no sign-up. Paste your script, set the scroll speed and read hands-free while you film. Runs in your browser.",
    tagline: "Paste your script and let it scroll while you record.",
    intro:
      "This free online teleprompter turns any script into smooth scrolling text you can read straight to the camera. It is free forever, works with no sign-up, and your script stays in your browser. Open it on a phone or a laptop, set a comfortable scroll speed and start reading.",
    keywords: [
      "online teleprompter",
      "free teleprompter",
      "teleprompter for phone",
      "teleprompter no sign up",
      "script scroller online",
      "video script reader",
    ],
    extraFaqs: [
      {
        q: "Does the screen stay awake while the script scrolls?",
        a: "The tool asks the browser to keep the screen on, but not every phone allows it, especially iPhone Safari. If your screen dims, raise the screen timeout in your phone settings.",
      },
      {
        q: "How do I pick the right scroll speed?",
        a: "Start slow, read a paragraph aloud at your normal pace, then nudge the speed until the text keeps up with you. If you make the text larger, you will usually need a slightly higher speed.",
      },
    ],
  },
  "image-to-webp-converter": {
    metaTitle: "Free Image to WebP Converter, No Sign-Up",
    metaDescription:
      "Free online JPG and PNG to WebP converter, no sign-up. Convert several images at once and keep them on your device. Needs a browser that can save WebP.",
    tagline: "Turn JPG and PNG pictures into smaller WebP files in your browser.",
    intro:
      "This free online WebP converter shrinks pictures for your website without sending them anywhere. It is free forever, adds no watermark and needs no sign-up. Add your images, pick a quality and download the WebP files. Some older browsers, especially older Safari, cannot save WebP, so check the result after your first conversion.",
    keywords: [
      "image to webp",
      "jpg to webp converter",
      "png to webp online",
      "convert images to webp free",
      "webp converter no sign up",
      "reduce image size webp",
    ],
    extraFaqs: [
      {
        q: "Why use WebP instead of JPG or PNG?",
        a: "WebP files are usually smaller at similar quality, which helps pages load faster. The saving varies from picture to picture, so compare the file sizes after converting.",
      },
      {
        q: "What happens to animated GIFs?",
        a: "Only the first frame is kept, so the result is a still picture.",
      },
    ],
  },
  "instagram-caption-line-break-generator": {
    metaTitle: "Free Instagram Line Break Generator Online",
    metaDescription:
      "Free online Instagram caption line break generator, no sign-up. Keep your line breaks and blank lines in captions and bios, then copy. Nothing is uploaded.",
    tagline: "Keep your line breaks and blank lines when you post a caption or bio.",
    intro:
      "Instagram has a habit of squashing blank lines when you paste a caption. This free online generator adds invisible spacer characters so your spacing survives. It is free forever, needs no sign-up, and your text stays in your browser. How the spacers behave can vary between app versions and devices, so do a quick check before you post.",
    keywords: [
      "instagram line break generator",
      "instagram caption spacing",
      "instagram bio line break",
      "blank line instagram caption",
      "instagram caption formatter",
      "free instagram line break tool",
    ],
    extraFaqs: [
      {
        q: "Why does Instagram remove my blank lines?",
        a: "When you paste text, the app can trim empty lines. A spacer character counts as text to the app, so the line stays. The effect can differ between app versions.",
      },
      {
        q: "Will it work in my bio and comments too?",
        a: "Often yes, but it depends on the app version and your phone. Test with a short line first: copy the result, paste it where you want it and check it before you post.",
      },
    ],
  },
  "json-to-csv-converter": {
    metaTitle: "Free JSON to CSV Converter, No Sign-Up",
    metaDescription:
      "Free online JSON to CSV converter, no sign-up. Paste JSON or open a file up to 50 MB and download a clean CSV. Nothing is uploaded.",
    tagline: "Turn JSON into a clean CSV for Excel or Google Sheets.",
    intro:
      "This free online JSON to CSV converter turns your data into a table you can open in Excel or Google Sheets. It is free forever, needs no sign-up, and your file is processed in your browser, never uploaded. Paste JSON or open a file up to 50 MB. Cells that start with a formula symbol are made safe so a spreadsheet does not run them.",
    keywords: [
      "json to csv",
      "convert json to csv online",
      "json to excel",
      "json to csv no sign up",
      "json array to csv",
      "free json to csv converter",
    ],
    extraFaqs: [
      {
        q: "How big a JSON file can I convert?",
        a: "Files up to about 50 MB, or around 5 million pasted characters. Very large files depend on your device's memory, so a phone may manage less than a computer.",
      },
      {
        q: "Why do some values look slightly different in my CSV?",
        a: "Values that begin with = + - or @ can run as formulas in a spreadsheet. The tool makes them safe so they open as plain text instead.",
      },
    ],
  },
  "age-calculator": {
    metaTitle: "Free Age Calculator Online, No Sign-Up",
    metaDescription:
      "Free online age calculator, no sign-up. Get an exact age in years, months and days from a birth date. Runs in your browser.",
    tagline: "Find an exact age in years, months and days.",
    intro:
      "This free online age calculator gives you an exact age in years, months and days from a date of birth. It is free forever, needs no sign-up, and nothing you type leaves your browser. Day counts use UTC dates, and a 29 February birthday is counted on 28 February in years that are not leap years.",
    keywords: [
      "age calculator",
      "calculate age from date of birth",
      "exact age in years months days",
      "how old am i",
      "age calculator no sign up",
      "free age calculator online",
    ],
    extraFaqs: [
      {
        q: "How does it treat a 29 February birthday?",
        a: "In years that are not leap years the birthday is counted on 28 February. Some countries use 1 March instead, so check local rules if you need it for legal purposes.",
      },
      {
        q: "Why might my result differ by a day from another calculator?",
        a: "This tool counts calendar days using UTC dates. Other calculators use your local time or different month-length rules, which can shift an answer by a day.",
      },
    ],
  },
  "text-to-binary-converter": {
    metaTitle: "Free Text to Binary Converter, No Sign-Up",
    metaDescription:
      "Free online text to binary converter, no sign-up. Type or paste text, get binary you can copy. It is encoding, not encryption. Runs in your browser.",
    tagline: "Turn text into binary code you can copy.",
    intro:
      "This free online text to binary converter shows how your words look as 0s and 1s. It is free forever, requires no sign-up, and works entirely in your browser. Binary here is only another way of writing text, so it is encoding rather than encryption and does not hide anything. It is handy for learning, homework and quick experiments.",
    keywords: [
      "text to binary",
      "binary translator",
      "convert text to binary online",
      "text to binary no sign up",
      "ascii to binary converter",
      "free text to binary converter",
    ],
    extraFaqs: [
      {
        q: "Is binary a way to keep text secret?",
        a: "No. Anyone can turn binary back into text in seconds, so never use it to protect passwords or private details.",
      },
      {
        q: "How much text can I convert?",
        a: "Up to about 200,000 characters pasted, or a .txt file up to 1 MB. Beyond that, split the text or use a smaller file.",
      },
    ],
  },
  "text-redactor": {
    metaTitle: "Free Text Redactor Online, No Sign-Up",
    metaDescription:
      "Free online text redactor, no sign-up. Hide emails, phone numbers and other personal details before you share. Pattern-based, so always re-read it.",
    tagline: "Hide emails, phone numbers and other personal details before you share text.",
    intro:
      "This free online text redactor finds common personal details and hides them so you can share a document with less risk. It is free forever, needs no sign-up, and your text stays in your browser. It works by patterns, so it can miss unusual formats and can mark things that are not personal. Always read the result before you send it.",
    keywords: [
      "text redactor",
      "redact text online",
      "hide personal information in text",
      "remove emails and phone numbers from text",
      "redact text no sign up",
      "free text redactor",
    ],
    extraFaqs: [
      {
        q: "Does this guarantee my text is anonymous?",
        a: "No. It is pattern based, so it can miss names or unusual formats. Read the redacted text yourself before sharing, especially for legal or medical material.",
      },
      {
        q: "How much text can it handle?",
        a: "Up to about 300,000 characters pasted, or a .txt file up to 2 MB.",
      },
    ],
  },
};

export function withSeoOverride<T extends Taggable>(tool: T): T {
  const holder = tool as unknown as { related?: string[] };
  const ownRelated = holder.related ?? [];
  const wanted = RELATED[tool.slug] ?? [];
  const merged: string[] = [];
  for (const s of [...wanted, ...ownRelated]) {
    if (s === tool.slug) continue;
    if (merged.includes(s)) continue;
    if (!KNOWN_SLUGS.includes(s)) continue;
    merged.push(s);
  }
  const relatedPatch = wanted.length > 0 ? { related: merged.slice(0, MAX_RELATED) } : {};
  const o = SEO_OVERRIDES[tool.slug];
  if (o === undefined) return { ...tool, ...relatedPatch } as T;
  const { extraFaqs, ...fields } = o;
  const have = tool.faqs.map((f) => f.q.toLowerCase());
  const fresh = extraFaqs.filter((f) => !have.includes(f.q.toLowerCase()));
  return {
    ...tool,
    ...relatedPatch,
    ...fields,
    faqs: [...tool.faqs, ...fresh],
    dateModified: MODIFIED,
  } as T;
}
