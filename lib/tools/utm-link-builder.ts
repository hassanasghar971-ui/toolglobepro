export const utmLinkBuilderTool = {
  slug: "utm-link-builder",
  name: "UTM Link Builder",
  h1: "UTM Link Builder: Free Campaign URL Generator",
  tagline: "Tag one page or fifty with clean UTM parameters, then copy or download the links.",
  metaTitle: "UTM Link Builder: Free Campaign URL Generator and Bulk CSV",
  metaDescription:
    "Build UTM-tagged campaign links in your browser. Add source, medium and campaign, tag many pages and channels at once, then copy or download CSV. Free and private.",
  category: "seo-tools",
  icon: "link",
  keywords: [
    "utm link builder",
    "utm generator",
    "campaign url builder",
    "utm builder",
    "bulk utm generator",
    "ga4 utm parameters",
    "utm tracking link",
    "utm naming convention",
    "google analytics utm",
    "utm parameters",
  ],
  intro:
    "A UTM link builder adds tracking tags to a normal web address so your analytics tool can show which post, email or ad sent each visitor. Fill in the source, medium and campaign name, pick the channels you use, and this free tool creates clean, correctly encoded campaign URLs right in your browser. Tag one page or fifty, copy the results, or download them as CSV, TXT or JSON for your tracking sheet.",
  howTo: [
    "Paste one or more page addresses, one per line. The https prefix is added for you if you leave it out.",
    "Type a campaign name such as spring_sale. The optional fields cover term, content and campaign ID.",
    "Tap the channel chips (Facebook, Newsletter, Google Ads and more) or type your own source and medium.",
    "Read the warnings under the results, then use Test link to open a tagged address and check it works.",
    "Copy one link, copy all links, copy a table for Sheets, or download CSV, TXT or JSON.",
  ],
  sections: [
    {
      heading: "What UTM parameters actually do",
      paragraphs: [
        "UTM parameters are short key and value pairs added after the question mark in a link. The three most important are utm_source (where the visitor came from, such as linkedin), utm_medium (the type of channel, such as email or cpc) and utm_campaign (the promotion or launch the link belongs to). The optional utm_term, utm_content and utm_id help you separate keywords, ad variations and campaign IDs.",
        "Analytics tools such as Google Analytics 4 read these tags when the visitor lands and use them to group sessions in acquisition reports. Without tags, a click from an email app or a messaging app is often reported as direct traffic, which hides what is really working.",
      ],
    },
    {
      heading: "Naming rules that keep your reports clean",
      paragraphs: [
        "UTM values are case-sensitive in most reports, so Facebook and facebook show up as two separate rows. Pick lowercase, avoid spaces and use the same words every time. This tool can lowercase everything and swap spaces for underscores or dashes automatically, and it warns you when a value could split your data.",
        "Use the medium field for the channel type (social, email, cpc, referral) and the source field for the exact platform or sender. Keep a small shared list in your team sheet so nobody invents newsletter, Newsletter and news-letter in the same quarter. Don't put personal data such as email addresses in any UTM value.",
      ],
    },
    {
      heading: "Tag many links in one go",
      paragraphs: [
        "Launches rarely use a single link. Paste several page addresses, tick the channels you will post on, and the builder creates every combination. Two pages across four channels gives eight tracked links in a second, each with its own copy and test buttons.",
        "When you are done, copy all links, copy a tab-separated table that pastes straight into Google Sheets or Excel, or download a CSV, TXT or JSON file. Existing query parameters and anchors in your address are kept, and any older utm values you are overriding are replaced and flagged.",
      ],
    },
    {
      heading: "Private, free and nothing to install",
      paragraphs: [
        "Everything runs in your browser. The addresses and campaign names you type are never uploaded. Only your last-used channels and naming options are remembered on your own device, and the Reset button restores the defaults whenever you want a fresh start.",
      ],
    },
  ],
  faqs: [
    {
      q: "What is a UTM link?",
      a: "A UTM link is a normal web address with extra tracking parameters such as utm_source, utm_medium and utm_campaign added to the end. When someone clicks it, your analytics tool reads those parameters and records which source, channel and campaign brought the visit.",
    },
    {
      q: "Which UTM parameters are required?",
      a: "Google's own Campaign URL Builder asks for source, medium and campaign name, and this tool requires the same three. Term, content and campaign ID are optional and useful for keywords, ad variations and campaign IDs.",
    },
    {
      q: "Do UTM parameters affect SEO?",
      a: "They don't change what the page shows, and most sites use a canonical tag so tagged versions are not treated as separate pages. Check that your pages declare a canonical URL, and avoid placing tagged links where you want a clean address, such as in your sitemap.",
    },
    {
      q: "Should I add UTM tags to internal links?",
      a: "Generally no. A tagged internal link can start a new session and overwrite the original source in some setups. Use UTM tags on links that bring people to your site from outside, such as social posts, emails, ads and partner pages.",
    },
    {
      q: "Are my links or campaign names uploaded anywhere?",
      a: "No. The tool runs entirely in your browser, and nothing you type is sent to a server. Your last-used channels and naming options are stored only in your own browser, and you can reset them at any time.",
    },
    {
      q: "How many links can I create at once?",
      a: "Up to 500 combinations per run, which is the number of pages multiplied by the number of channels. For a bigger list, work in batches and download a CSV for each one.",
    },
  ],
  features: [
    "Single or bulk link tagging in one screen",
    "One-tap channel presets plus custom source and medium",
    "Required-field checks for source, medium and campaign",
    "Automatic lowercase and space cleanup",
    "Keeps existing query parameters and anchors",
    "Warnings for case, spaces, http links and unusual mediums",
    "Copy all, copy for Sheets, Markdown and HTML copy",
    "Download CSV, TXT or JSON",
    "Runs in your browser with no upload",
  ],
  schemaType: "WebApplication",
  related: ["meta-tag-generator", "slug-generator", "qr-code-generator"],
  datePublished: "2026-11-27",
  dateModified: "2026-11-27",
};

export default utmLinkBuilderTool;
