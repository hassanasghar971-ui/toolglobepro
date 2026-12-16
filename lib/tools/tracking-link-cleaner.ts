export const trackingLinkCleanerTool = {
  slug: "tracking-link-cleaner",
  name: "Tracking Link Cleaner",
  h1: "Free Tracking Link Cleaner: Remove UTM, fbclid and Other Tracking Parts",
  tagline: "Paste a message or a list of links and get plain links back, right on your phone.",
  metaTitle: "Free Tracking Link Cleaner, No Sign-Up",
  metaDescription:
    "Remove utm_, fbclid and other tracking parts from links, or open redirect wrappers. Free online link cleaner, no sign-up, nothing uploaded.",
  category: "privacy-tools",
  icon: "link",
  keywords: [
    "tracking link cleaner",
    "remove tracking parameters from url",
    "remove utm parameters",
    "fbclid remover",
    "remove gclid from link",
    "clean url online",
    "strip tracking from link",
    "bulk link cleaner",
    "url cleaner",
  ],
  intro:
    "A tracking link cleaner removes the extra bits that websites, ads and newsletters add to a web address so they can see where a click came from. Paste a message or a list of links, and this tool strips parts such as utm_source, fbclid, gclid and msclkid, opens redirect wrappers from Google, Facebook and YouTube, and hands you the plain link back. It runs inside the page on your phone or computer, needs no account and is Free Forever. Nothing you paste is uploaded or saved.",
  howTo: [
    "Paste a link, a list of links or a whole message into the box. Tap Load example if you want to see how it works first.",
    "Pick what to remove: known trackers (the safe default), all parameters, or keep only the names you list.",
    "Switch the options on or off: open redirect wrappers, share and shop IDs, and the part after #.",
    "Read the cleaned result. Each link shows what was removed, and you can open the original or the cleaned link to compare.",
    "Copy the cleaned text, copy the links only, share them, or download a text file or a CSV of before and after.",
  ],
  sections: [
    {
      heading: "What a tracking part looks like",
      paragraphs: [
        "Many links end with a question mark followed by a string of name=value pairs. Some of them tell the page what to show, like a video ID or a search word. Others only describe how you arrived: which newsletter, which ad, which friend's share button. Names that start with utm_ come from campaign tagging. Names like fbclid, gclid and msclkid are click IDs added by social and ad platforms.",
        "These parts do not change the page you see. They only travel with the link, so when you forward it, the next person carries your click information along. Cleaning the link before you share it keeps it shorter, easier to read and free of that baggage.",
      ],
    },
    {
      heading: "What this tool removes and what it leaves alone",
      paragraphs: [
        "In the default mode it removes names from a list of well-known tracking parts and nothing else. Everything you did not ask to remove stays in the link exactly as written, in the same order, so a product colour or a page number is not disturbed.",
        "You can add your own names, with a star as a wildcard, for example promo_*. If you prefer the opposite approach, use Keep only some and list the few names the page truly needs. The All parameters mode removes everything after the question mark, which is handy for plain articles but can break pages that rely on a parameter.",
      ],
    },
    {
      heading: "Cleaning many links at once",
      paragraphs: [
        "You are not limited to one link. Paste a long list or a block of text and every link that starts with http:// or https:// is cleaned in place, while your own words around the links stay untouched. Up to 2000 links are handled in one go.",
        "Switch to the Links only view to get a tidy list with duplicates removed, or download a CSV that shows each original link, the cleaned link and the names that were removed. The CSV opens in a spreadsheet, which helps when you want to review a batch before sending it on.",
      ],
    },
    {
      heading: "Redirect wrappers",
      paragraphs: [
        "Some sites send you through their own address before the real page, for example a Google result link, a Facebook outbound link or a YouTube redirect. With the redirect option on, the tool reads the real address out of the wrapper and cleans that instead, so you share the destination and not the middleman.",
        "This only works for a short list of sites, and only when the real link is written inside the wrapper. Short links such as bit.ly cannot be expanded here, because that would need a request to the short-link service.",
      ],
    },
    {
      heading: "Honest limits and good habits",
      paragraphs: [
        "No list of tracking names is ever complete, and cleaning a link does not make you anonymous. Sites can still recognise you through cookies, your IP address or your account. Treat this as a tidy-up step, not a privacy shield.",
        "Before you send many cleaned links, tap Open on one or two and check that they still reach the same page. If a page breaks, switch off the share and shop IDs option or use Keep only some.",
      ],
    },
  ],
  faqs: [
    {
      q: "What does this link cleaner actually remove?",
      a: "In the default mode it removes names from a built-in list of known tracking parameters, such as anything starting with utm_, plus fbclid, gclid, msclkid, mc_eid, igshid and similar. It also removes any names you add yourself.",
    },
    {
      q: "Will the cleaned link still open the same page?",
      a: "Usually yes, because tracking parts do not choose the page. A few sites do reuse a common name for something real, so tap Open on a cleaned link to check before you share a whole batch.",
    },
    {
      q: "Can I clean a whole message and not just a link?",
      a: "Yes. Paste the full text. Only the links inside it are changed, and your own words stay exactly as you typed them.",
    },
    {
      q: "Does it work with short links like bit.ly?",
      a: "No. A short link hides its destination on the short-link service, and this page does not make network requests to look it up. Open the short link first, then paste the long address it leads to.",
    },
    {
      q: "What is a redirect wrapper?",
      a: "It is an address from a site such as Google or Facebook that carries you to the real page. When the real address is written inside it, this tool reads it out and cleans that one.",
    },
    {
      q: "Is my text sent anywhere?",
      a: "No. The cleaning runs inside the page. Your pasted text is not uploaded and is not saved. Only your option choices are remembered in this browser.",
    },
    {
      q: "What is the difference between the three modes?",
      a: "Known trackers removes only listed tracking names. All parameters removes everything after the question mark. Keep only some removes everything except the names you list.",
    },
    {
      q: "How many links can I clean at one time?",
      a: "Up to 2000 links or 200,000 characters. For more, split the text into parts and clean them one after another.",
    },
    {
      q: "Does cleaning a link stop websites from tracking me?",
      a: "No. It only removes tracking text from the link you share. Cookies, your IP address and your logged-in account can still identify you on the site itself.",
    },
  ],
  features: [
    "Removes utm_, fbclid, gclid, msclkid and many other tracking names",
    "Cleans links inside a message and leaves your words alone",
    "Handles up to 2000 links in one paste",
    "Opens redirect wrappers from several large sites",
    "Three modes: known trackers, all parameters, keep only some",
    "Your own names to remove, with a star wildcard",
    "Per-link view of what was removed, with original and Open",
    "Links-only list without duplicates, plus text and CSV download",
    "Runs on your device with no upload and no sign-up",
  ],
  schemaType: "WebApplication",
  related: [
    "utm-link-builder",
    "url-encoder-decoder",
    "text-redactor",
    "image-metadata-remover",
    "email-phone-link-extractor",
    "photo-blur-redact",
  ],
  datePublished: "2026-12-22",
  dateModified: "2026-12-22",
};

export default trackingLinkCleanerTool;
