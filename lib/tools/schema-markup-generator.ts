export const schemaMarkupGeneratorTool = {
  slug: "schema-markup-generator",
  name: "Schema Markup Generator",
  h1: "Schema Markup Generator: JSON-LD for FAQ, Article, Product and More",
  tagline: "Build clean JSON-LD for FAQ, article, product, event, local business and breadcrumbs.",
  metaTitle: "Free Schema Markup Generator, No Sign-Up",
  metaDescription:
    "Free online schema markup generator: build FAQ, article, product, event and local business JSON-LD with checks. No sign-up, runs in your browser.",
  category: "seo-tools",
  icon: "code",
  keywords: [
    "schema markup generator",
    "json-ld generator",
    "faq schema generator",
    "article schema generator",
    "product schema generator",
    "local business schema generator",
    "event schema generator",
    "breadcrumb schema generator",
  ],
  intro:
    "Free Forever and no sign-up: this schema markup generator turns a simple form into clean JSON-LD that you can paste into your page. Pick FAQ, article, local business, product, breadcrumbs or event, fill in the fields, and the code builds as you type, with a live check for missing or badly formatted values. Everything runs in your browser, so the details you type are never uploaded.",
  howTo: [
    "Choose the schema type that matches the page you are marking up.",
    "Tap Load example to see a filled-in form, or start typing your own details.",
    "Fix anything the checks list marks as a problem. Tips are optional, but they make the markup more useful.",
    "Tap Copy code, then paste it into your page's HTML. The head or the body both work.",
    "Test the page with Google's Rich Results Test or the Schema Markup Validator before you publish.",
  ],
  sections: [
    {
      heading: "What schema markup does, and what it does not",
      paragraphs: [
        "Schema markup is a block of structured data, usually written as JSON-LD, that describes your page to search engines in a way a machine can read: this page is an article, that one is a product with a price, this one is an event on a certain date. It does not change how the page looks to visitors.",
        "It is not a ranking switch. Structured data is generally not treated as a direct ranking factor. What it can do is make a page eligible for richer results such as prices, event details or breadcrumb trails, and help search engines understand what the page is about. Whether those results appear is always Google's decision.",
      ],
    },
    {
      heading: "Which type should you pick?",
      paragraphs: [
        "Use Article for a blog post or guide, Product for a single product page with a price or rating, Local business for a shop, cafe or clinic with a real address, Event for something with a date, and Breadcrumbs for the trail at the top of a page.",
        "FAQ page is for a page that really lists questions and answers. Since 2023 Google shows FAQ rich results only for well-known government and health sites, so for most websites this markup will not create a visible result. It is still valid, as long as the questions are really on the page.",
      ],
    },
    {
      heading: "Where the code goes",
      paragraphs: [
        "Paste the script block anywhere in the head or body of the page it describes. Most site builders and CMS plugins have a custom code or header code box, often per page. You can put several blocks on one page, for example Article plus Breadcrumbs. Make each one separately and paste each one.",
        "If your CMS has a dedicated JSON-LD field that adds the script tag for you, turn off Wrap in script tag and use Copy JSON only.",
      ],
    },
    {
      heading: "What this generator does not do",
      paragraphs: [
        "It does not read your page, submit anything to Google or promise a rich result. Mark up only what visitors can actually see on the page. Invented ratings or hidden prices go against Google's rules and can lead to a manual action.",
        "Review, recipe, job, video and how-to types are not included. Event times use a fixed time zone offset, so daylight saving changes are up to you.",
      ],
    },
  ],
  faqs: [
    {
      q: "Is this schema markup generator really free?",
      a: "Yes. It is free forever, with no sign-up, no watermark and no limit on how many blocks you create. The form runs in your browser.",
    },
    {
      q: "Does my information get uploaded?",
      a: "No. The code is built on your device. Your entries are kept only in this browser's local storage so a refresh does not wipe them, and Reset all deletes them. The Google test links open another website, and that site only receives what you paste there yourself.",
    },
    {
      q: "Will this give me rich results in Google?",
      a: "Not on its own. Valid markup makes a page eligible for rich results, but Google decides whether to show them, and it depends on the page quality and the type. Nobody can guarantee a rich result.",
    },
    {
      q: "Do FAQ pages still get rich results?",
      a: "Since 2023 Google shows FAQ rich results only for well-known government and health sites. FAQ markup is still valid and harmless when the questions really appear on your page, but do not expect a special look in search.",
    },
    {
      q: "Where do I paste the code?",
      a: "Anywhere in the head or body of the page it describes. In a site builder or CMS, look for a custom code, header code or page code box. Paste the whole script block.",
    },
    {
      q: "Do I need the script tag?",
      a: "If you paste into HTML, yes. If your CMS or plugin has a JSON-LD box that adds the tag itself, turn off Wrap in script tag and use Copy JSON only.",
    },
    {
      q: "Can I use more than one type on a page?",
      a: "Yes. An article page can also carry Breadcrumbs, and a shop page can carry Product plus Breadcrumbs. Generate each type separately and paste each block. Do not mark up the same content twice.",
    },
    {
      q: "Why does the event need a time zone?",
      a: "A time without a zone is ambiguous, because 10:00 means different moments in different countries. Choose the offset where the event happens. If daylight saving applies on that date, check that the offset is right for that day.",
    },
  ],
  features: [
    "Six schema types in one page: FAQ, article, local business, product, breadcrumbs and event",
    "Live code preview that updates as you type",
    "Checks for required fields, bad web addresses, dates, prices and ratings",
    "Pretty-printed or compact JSON",
    "Optional script tag wrapper with safe escaping",
    "Build breadcrumb levels from a page address",
    "Copy code, copy JSON only, download a file or share",
    "Entries kept in your browser so a phone refresh does not lose them",
    "Free, no watermark, no sign-up and nothing uploaded",
  ],
  schemaType: "WebApplication",
  related: [
    "meta-tag-generator",
    "slug-generator",
    "utm-link-builder",
    "json-formatter",
    "word-counter",
    "qr-code-generator",
  ],
  datePublished: "2026-12-17",
  dateModified: "2026-12-17",
};

export default schemaMarkupGeneratorTool;
