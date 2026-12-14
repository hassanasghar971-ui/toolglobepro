export const robotsTxtGeneratorTool = {
  slug: "robots-txt-generator",
  name: "Robots.txt Generator and Sitemap Builder",
  h1: "Robots.txt Generator, Rule Tester and XML Sitemap Builder",
  tagline: "Make a robots.txt file, test which pages crawlers can open, and build a sitemap.xml from your page list.",
  metaTitle: "Free Robots.txt Generator, No Sign-Up",
  metaDescription:
    "Free online robots.txt generator with a rule tester and sitemap.xml builder. Runs in your browser. No sign-up, no watermark.",
  category: "seo-tools",
  icon: "globe",
  keywords: [
    "robots.txt generator",
    "robots.txt tester",
    "sitemap.xml generator",
    "create robots.txt",
    "robots txt checker",
    "xml sitemap builder",
    "block ai bots robots.txt",
    "robots.txt for wordpress",
  ],
  intro:
    "Free Forever: make a robots.txt file, test it and build a sitemap.xml in one place. Pick a preset or type your own rules, check which pages Googlebot or Bingbot may open, then paste a list of page addresses to get a ready sitemap. Everything runs in your browser, so your rules and addresses are never uploaded. No sign-up, no watermark, and it works well on a phone.",
  howTo: [
    "Open the Robots.txt maker tab and tap a preset such as WordPress, or type the paths you want to block, one per line.",
    "Add any exceptions under Allow, paste your sitemap address, and read the warnings under the result.",
    "Tap Copy robots.txt or Download robots.txt, then upload the file to the root of your website.",
    "Open Rule tester, tap Use builder output, add a few paths and pick a crawler to see Allowed or Blocked with the rule that matched.",
    "Open Sitemap maker, paste your page addresses, choose the options you want, then copy or download sitemap.xml.",
  ],
  sections: [
    {
      heading: "What robots.txt does, and what it does not do",
      paragraphs: [
        "A robots.txt file is a small text file at the root of your website. It tells well-behaved crawlers which paths they should not fetch. Search engines read it before they crawl your pages, so a few lines can keep them away from carts, admin screens and search result pages.",
        "It is a polite request, not a lock. Bad bots ignore it, and anyone can read the file, so never list a secret folder in it. A blocked page can also still appear in search results if other sites link to it. To keep a page out of search, use a noindex tag and leave the page open for crawling so the tag can be seen.",
      ],
    },
    {
      heading: "How the rule tester reads your file",
      paragraphs: [
        "The tester follows the rules Google documents. A crawler uses the group that names it most closely, or the * group if none does. Inside that group the longest matching rule wins, and if an Allow and a Disallow tie, Allow wins. A star matches any run of characters and a dollar sign marks the end of the address.",
        "Paths are case sensitive. Other search engines can treat unusual edge cases a little differently, so treat the result as a very good guide and confirm the live file in Google Search Console.",
      ],
    },
    {
      heading: "Building a sitemap from a list of addresses",
      paragraphs: [
        "A sitemap lists the pages you want crawlers to find. Paste full addresses, or start a line with a slash and set your website above so the tool completes it. Duplicates are removed, broken lines are reported, and the result is valid sitemap XML.",
        "Google ignores the priority and changefreq values, and only trusts lastmod when it is accurate, so add a date only if it is true. One sitemap file can hold 50,000 addresses; this tool handles up to 10,000 at a time and expects one website per file. It does not crawl your site, so the list is whatever you paste.",
      ],
    },
    {
      heading: "Asking AI training bots to stay out",
      paragraphs: [
        "One tap adds blocks for well-known AI training crawlers such as GPTBot, CCBot, ClaudeBot and Google-Extended. Only bots that honour robots.txt will obey, and blocking Google-Extended does not change how your pages appear in normal Google Search.",
      ],
    },
    {
      heading: "Where the files go",
      paragraphs: [
        "Upload robots.txt and sitemap.xml to the root of your domain, so they open at yourdomain.com/robots.txt and yourdomain.com/sitemap.xml. In a Next.js app you can place robots.txt in the public folder. Add the Sitemap line to robots.txt so crawlers find your sitemap on their own.",
      ],
    },
  ],
  faqs: [
    {
      q: "What is a robots.txt file?",
      a: "It is a plain text file at the root of your website that tells search engine crawlers which paths they should not request. It uses simple lines such as User-agent and Disallow.",
    },
    {
      q: "Where do I put the robots.txt file?",
      a: "In the root of your domain, so it opens at yourdomain.com/robots.txt. A robots.txt inside a subfolder is not read by crawlers.",
    },
    {
      q: "Will robots.txt remove a page from Google?",
      a: "Not reliably. It stops crawling, not indexing, and a blocked page can still be listed if other sites link to it. Use a noindex tag on a page that crawlers can open if you want it out of search.",
    },
    {
      q: "Does robots.txt protect private pages?",
      a: "No. The file is public and only polite crawlers follow it. Protect private pages with a login or server rules, and never list secret paths in robots.txt.",
    },
    {
      q: "How does the tester decide Allowed or Blocked?",
      a: "It picks the group for the chosen crawler, finds every rule that matches the path, and uses the longest one. If an Allow and a Disallow are equally long, Allow wins. If nothing matches, the page is allowed.",
    },
    {
      q: "Do I need a sitemap.xml, and does it help rankings?",
      a: "A sitemap is optional and is not a ranking factor. It helps crawlers discover pages faster, which is useful for new or large sites.",
    },
    {
      q: "Does Google use priority and changefreq?",
      a: "No, Google says it ignores both. A correct lastmod date can help, but only when it reflects a real change. You can leave all three out.",
    },
    {
      q: "Can this tool crawl my website to find pages?",
      a: "No. It runs only in your browser and never visits your site. You paste the addresses you want in the sitemap.",
    },
    {
      q: "Are my rules and page addresses uploaded anywhere?",
      a: "No. Everything is processed on your device. Options are remembered in your own browser, while the pasted lists are not stored.",
    },
  ],
  features: [
    "Five presets: allow all, block all, WordPress, online shop and app or admin area",
    "Allow and Disallow rules with automatic path cleaning",
    "Optional Crawl-delay and Sitemap lines",
    "One-tap block for well-known AI training bots",
    "Live warnings for risky rules such as Disallow: /",
    "Rule tester with wildcard and end-of-address support",
    "Test as Googlebot, Bingbot, GPTBot or any crawler name",
    "Sitemap.xml from a pasted list with duplicate removal",
    "Copy, download, share and reset buttons with a sticky mobile bar",
  ],
  schemaType: "WebApplication",
  related: [
    "meta-tag-generator",
    "slug-generator",
    "utm-link-builder",
    "url-encoder-decoder",
    "text-diff-checker",
    "json-formatter",
  ],
  datePublished: "2026-12-18",
  dateModified: "2026-12-18",
};

export default robotsTxtGeneratorTool;
