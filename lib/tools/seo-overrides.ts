export type FaqItem = {
  q: string;
  a: string;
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

export const SEO_OVERRIDES: Record<string, SeoOverride> = {
  "jwt-decoder": {
    metaTitle: "Free JWT Decoder Online, No Sign-Up: Verify & Check Expiry",
    metaDescription:
      "Free online JWT decoder with no sign-up. Read exp and iat as real dates and verify HS256, RS256 or ES256 signatures. Runs in your browser, nothing uploaded.",
    tagline: "Paste a token and see who it is for, when it expires and whether the signature checks out.",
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
        a: "Treat a token like a password. This page decodes it inside your browser and does not send it anywhere, but it is still wise to use expired or test tokens whenever you can, and never paste live production tokens into a site you do not trust. Remember that the payload of a normal JWT is only encoded, not encrypted, so anyone holding the token can read it.",
      },
    ],
  },
  "readability-score-checker": {
    metaTitle: "Free Readability Checker Online: Flesch Score, No Sign-Up",
    metaDescription:
      "Free online readability checker, no sign-up. See Flesch Reading Ease, grade level, long sentences and hard words. Private: your text stays in your browser.",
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
    metaTitle: "Free Online Random Name Picker & Team Maker, No Sign-Up",
    metaDescription:
      "Free online random name picker with no sign-up: pick winners, spin a wheel, split teams, draw numbers and roll dice. Fair draws, all in your browser.",
    tagline: "Paste your names, then pick a winner, spin the wheel or split everyone into fair teams.",
    intro:
      "This free online random name picker needs no sign-up. Paste a list to pick winners, spin a wheel, make balanced teams, draw random numbers or roll dice. Draws use your browser's secure random generator, nothing is uploaded, and the tool is free forever.",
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
    metaTitle: "Free Cooking Converter Online: Cups to Grams, No Sign-Up",
    metaDescription:
      "Free online cooking converter, no sign-up. Convert cups to grams, oven temperatures and whole recipe lines. Runs in your browser, nothing uploaded.",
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
    metaTitle: "Free Compound Interest Calculator Online, No Sign-Up",
    metaDescription:
      "Free online compound interest calculator, no sign-up. See how your savings grow over time with your own rate, years and compounding. Runs in your browser.",
    tagline: "Enter an amount, a rate and a time to see how your money could grow.",
    intro:
      "This free online compound interest calculator needs no sign-up. Enter your starting amount, interest rate and time to see an estimate of how your savings could grow. It runs in your browser, nothing is uploaded, and it is free forever. Results are estimates, not financial advice.",
    keywords: [
      "compound interest calculator for savings",
      "how much will 10000 grow in 10 years",
      "daily vs monthly compounding calculator",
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
    metaTitle: "Free IP Subnet Calculator Online, No Sign-Up: CIDR & Masks",
    metaDescription:
      "Free online IPv4 subnet calculator, no sign-up. Get network, broadcast, usable range and mask from any CIDR and split into subnets. Runs in your browser.",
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
    metaTitle: "Free Color Contrast Checker Online: WCAG, No Sign-Up",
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
    metaTitle: "Free UTM Link Builder Online: Bulk URLs, No Sign-Up",
    metaDescription:
      "Free online UTM link builder, no sign-up. Add utm_source, medium and campaign to a URL, or build up to 500 links in bulk and export them. Runs in your browser.",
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
};

export function withSeoOverride<T extends { slug: string; faqs: FaqItem[] }>(tool: T): T {
  const o = SEO_OVERRIDES[tool.slug];
  if (o === undefined) return tool;
  const { extraFaqs, ...fields } = o;
  return { ...tool, ...fields, faqs: [...tool.faqs, ...extraFaqs], dateModified: MODIFIED };
}
