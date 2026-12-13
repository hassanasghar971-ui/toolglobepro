export const DRAFT_KEY = "tgp-policy-draft";

export interface Flags {
  [key: string]: boolean;
}

export interface OptionDef {
  id: string;
  doc: string;
  on: boolean;
}

export const DOC_IDS: string[] = ["privacy", "terms", "disclaimer"];

export const OPTIONS: OptionDef[] = [
  { id: "contact", doc: "privacy", on: true },
  { id: "accounts", doc: "privacy", on: false },
  { id: "newsletter", doc: "privacy", on: false },
  { id: "comments", doc: "privacy", on: false },
  { id: "payments", doc: "privacy", on: false },
  { id: "analytics", doc: "privacy", on: false },
  { id: "ads", doc: "privacy", on: false },
  { id: "affiliate", doc: "privacy", on: false },
  { id: "embeds", doc: "privacy", on: false },
  { id: "cookies", doc: "privacy", on: true },
  { id: "local", doc: "privacy", on: false },
  { id: "gdpr", doc: "privacy", on: false },
  { id: "ccpa", doc: "privacy", on: false },
  { id: "t_tools", doc: "terms", on: true },
  { id: "t_accounts", doc: "terms", on: false },
  { id: "t_content", doc: "terms", on: false },
  { id: "t_ads", doc: "terms", on: false },
  { id: "t_links", doc: "terms", on: true },
  { id: "d_tools", doc: "disclaimer", on: true },
  { id: "d_health", doc: "disclaimer", on: false },
  { id: "d_finance", doc: "disclaimer", on: false },
  { id: "d_legal", doc: "disclaimer", on: false },
  { id: "d_results", doc: "disclaimer", on: false },
  { id: "d_affiliate", doc: "disclaimer", on: false },
  { id: "d_ads", doc: "disclaimer", on: false },
  { id: "d_links", doc: "disclaimer", on: true },
];

export interface PolicyDraft {
  doc: string;
  siteName: string;
  siteUrl: string;
  ownerName: string;
  email: string;
  country: string;
  address: string;
  date: string;
  flags: Flags;
}

export interface Section {
  heading: string;
  paragraphs: string[];
  bullets: string[];
  closing: string[];
}

export interface PolicyDoc {
  title: string;
  updated: string;
  sections: Section[];
}

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export function todayIso(): string {
  const n = new Date();
  const p = (v: number) => (v < 10 ? "0" + String(v) : String(v));
  return String(n.getFullYear()) + "-" + p(n.getMonth() + 1) + "-" + p(n.getDate());
}

export function formatDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (m === null) {
    return "";
  }
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const name = MONTHS[month - 1] ?? "";
  if (name === "") {
    return "";
  }
  if (!Number.isFinite(day)) {
    return "";
  }
  if (day < 1) {
    return "";
  }
  if (day > 31) {
    return "";
  }
  return String(day) + " " + name + " " + String(year);
}

export function defaultFlags(): Flags {
  const out: Flags = {};
  for (const o of OPTIONS) {
    out[o.id] = o.on;
  }
  return out;
}

export function defaultDraft(): PolicyDraft {
  return {
    doc: "privacy",
    siteName: "",
    siteUrl: "",
    ownerName: "",
    email: "",
    country: "",
    address: "",
    date: "",
    flags: defaultFlags(),
  };
}

export function exampleDraft(doc: string): PolicyDraft {
  const on = [
    "contact",
    "newsletter",
    "cookies",
    "analytics",
    "ads",
    "affiliate",
    "gdpr",
    "ccpa",
    "t_tools",
    "t_content",
    "t_ads",
    "t_links",
    "d_tools",
    "d_finance",
    "d_results",
    "d_affiliate",
    "d_ads",
    "d_links",
  ];
  const flags: Flags = {};
  for (const o of OPTIONS) {
    flags[o.id] = on.includes(o.id);
  }
  return {
    doc: DOC_IDS.includes(doc) ? doc : "privacy",
    siteName: "Daily Budget Tips",
    siteUrl: "https://example.com",
    ownerName: "Daily Budget Media",
    email: "hello@example.com",
    country: "Pakistan",
    address: "",
    date: "",
    flags: flags,
  };
}

export function fileBaseFor(doc: string): string {
  if (doc === "terms") {
    return "terms-of-use";
  }
  if (doc === "disclaimer") {
    return "disclaimer";
  }
  return "privacy-policy";
}

function clean(v: string): string {
  return v.trim().replace(/\s+/g, " ");
}

export function joinList(items: string[]): string {
  if (items.length === 0) {
    return "";
  }
  if (items.length === 1) {
    return items[0] ?? "";
  }
  const head = items.slice(0, items.length - 1).join(", ");
  return head + " and " + (items[items.length - 1] ?? "");
}

export function countWords(text: string): number {
  const t = text.trim();
  if (t === "") {
    return 0;
  }
  return t.split(/\s+/).length;
}

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

interface Ctx {
  ref: string;
  owner: string;
  email: string;
  reach: string;
  country: string;
  address: string;
  on: (id: string) => boolean;
  any: (ids: string[]) => boolean;
}

function makeCtx(d: PolicyDraft): Ctx {
  const name = clean(d.siteName);
  const url = clean(d.siteUrl);
  const owner = clean(d.ownerName);
  const email = clean(d.email);
  const site = name === "" ? "this website" : name;
  const ref = url === "" ? site : site + " (" + url + ")";
  const flags = d.flags;
  return {
    ref: ref,
    owner: owner === "" ? (name === "" ? "the website owner" : name) : owner,
    email: email,
    reach: email === "" ? "use the contact details on this website" : "email us at " + email,
    country: clean(d.country),
    address: clean(d.address),
    on: (id: string) => flags[id] === true,
    any: (ids: string[]) => ids.some((id) => flags[id] === true),
  };
}

function sec(
  heading: string,
  paragraphs: string[],
  bullets?: string[],
  closing?: string[]
): Section {
  return {
    heading: heading,
    paragraphs: paragraphs,
    bullets: bullets ?? [],
    closing: closing ?? [],
  };
}

function contactSection(c: Ctx, kind: string): Section {
  const paras = ["If you have any questions about this " + kind + ", please " + c.reach + "."];
  if (c.address !== "") {
    paras.push("Postal address: " + c.address);
  }
  return sec("Contact us", paras);
}

function privacySections(c: Ctx): Section[] {
  const out: Section[] = [];
  out.push(
    sec("", [
      "This Privacy Policy explains how we collect, use and protect information when you visit " +
        c.ref +
        ", which is operated by " +
        c.owner +
        ". By using the website you agree to the practices described here. If you do not agree, please do not use the website.",
    ])
  );

  const collected: string[] = [];
  if (c.on("contact")) {
    collected.push(
      "Contact details: your name, email address and message when you email us or use a contact form."
    );
  }
  if (c.on("accounts")) {
    collected.push(
      "Account details: your name, email address, password and any profile details you choose to add."
    );
  }
  if (c.on("newsletter")) {
    collected.push("Subscription details: your email address when you join our mailing list.");
  }
  if (c.on("comments")) {
    collected.push(
      "Comments and posts: your name, email address and the text you submit. Comments may be visible to other visitors."
    );
  }
  if (c.on("payments")) {
    collected.push(
      "Order details: payments are handled by a third-party payment provider. We receive order information such as your name, email address and what you bought, but we do not store full card numbers."
    );
  }
  collected.push(
    "Technical data collected automatically, such as your IP address, browser type, device type, pages visited, referring page and the date and time of your visit."
  );
  out.push(sec("Information we collect", ["We collect only the information described below."], collected));

  if (c.on("local")) {
    out.push(
      sec("Information that stays on your device", [
        "Our tools run in your browser. Files, text and numbers you enter into a tool are processed on your own device and are not uploaded to our servers. Some tools save your settings in your browser's local storage so they are there next time. You can remove this data at any time by clearing the site data in your browser settings.",
      ])
    );
  }

  const uses: string[] = ["To run, maintain and improve the website."];
  if (c.on("contact")) {
    uses.push("To reply to your messages and requests.");
  }
  if (c.on("accounts")) {
    uses.push("To create and manage your account.");
  }
  if (c.on("newsletter")) {
    uses.push(
      "To send you the emails you signed up for. You can unsubscribe at any time using the link in each email."
    );
  }
  if (c.on("comments")) {
    uses.push("To display your comments and to prevent spam and abuse.");
  }
  if (c.on("payments")) {
    uses.push("To process payments and keep records of orders.");
  }
  if (c.on("analytics")) {
    uses.push("To understand how visitors use the website.");
  }
  if (c.on("ads")) {
    uses.push("To show and measure advertising.");
  }
  uses.push(
    "To keep the website secure and to prevent fraud and misuse.",
    "To meet our legal obligations."
  );
  out.push(sec("How we use information", ["We use the information we collect for these purposes:"], uses));

  if (c.any(["cookies", "analytics", "ads", "affiliate", "embeds"])) {
    const cookieList: string[] = [];
    if (c.on("cookies")) {
      cookieList.push(
        "Essential and preference cookies remember settings such as your theme or consent choice and help the website work."
      );
    }
    if (c.on("analytics")) {
      cookieList.push("Analytics cookies help us see which pages are visited and how people use them.");
    }
    if (c.on("ads")) {
      cookieList.push("Advertising cookies are set by our ad partners to show and measure ads.");
    }
    if (c.on("affiliate")) {
      cookieList.push("Affiliate cookies tell a partner that you arrived from our website.");
    }
    if (c.on("embeds")) {
      cookieList.push("Cookies from embedded content such as videos, maps or social buttons.");
    }
    out.push(
      sec(
        "Cookies and similar technologies",
        [
          "Cookies are small text files stored on your device. We and our partners use cookies and similar technologies for the following purposes:",
        ],
        cookieList,
        [
          "You can block or delete cookies in your browser settings. Blocking some cookies may change how parts of the website work.",
        ]
      )
    );
  }

  if (c.on("analytics")) {
    out.push(
      sec("Analytics", [
        "We use analytics services, for example Google Analytics, to understand how visitors use the website. These services may set cookies and collect your IP address and usage data. They handle that data under their own privacy policies.",
      ])
    );
  }

  if (c.on("ads")) {
    out.push(
      sec(
        "Advertising",
        [
          "We show ads from third-party ad networks. These companies may use cookies and similar technologies to show ads based on your visits to this and other websites. Where the law requires it, we ask for your consent first.",
        ],
        [],
        [
          "You can learn more about choices for interest-based advertising at https://www.aboutads.info and https://www.youronlinechoices.com, and you can manage Google ad settings at https://adssettings.google.com.",
        ]
      )
    );
  }

  if (c.on("affiliate")) {
    out.push(
      sec("Affiliate links", [
        "Some links on the website are affiliate links. If you buy through them we may earn a commission at no extra cost to you. The partner may set a cookie to record that you came from our website.",
      ])
    );
  }

  if (c.on("embeds")) {
    out.push(
      sec("Third-party content", [
        "Some pages include content from other websites, such as videos, maps or social media buttons. The providers of that content may collect information about you, such as your IP address and the page you are on, when the content loads. Their privacy policies apply to that data.",
      ])
    );
  }

  const partners: string[] = ["hosting and security providers"];
  if (c.on("newsletter")) {
    partners.push("email service providers");
  }
  if (c.on("payments")) {
    partners.push("payment providers");
  }
  if (c.on("analytics")) {
    partners.push("analytics providers");
  }
  if (c.on("ads")) {
    partners.push("advertising partners");
  }
  if (c.on("affiliate")) {
    partners.push("affiliate partners");
  }
  if (c.on("embeds")) {
    partners.push("providers of embedded content");
  }
  const sharing = [
    "We share information with " +
      joinList(partners) +
      " only as far as needed to run the website, and when the law requires it. We do not sell your personal information for money.",
  ];
  if (c.on("ads")) {
    sharing.push(
      "Advertising partners may collect information through cookies on the website, as described in the Advertising section."
    );
  }
  out.push(sec("Who we share information with", sharing));

  const keep = [
    "We keep personal information only for as long as we need it for the purposes in this policy, or for as long as the law requires. When we no longer need it, we delete it or make it anonymous.",
  ];
  if (c.on("contact")) {
    keep.push("Messages you send us are kept until your request is dealt with and for a reasonable time after.");
  }
  out.push(sec("How long we keep information", keep));

  out.push(
    sec("Security", [
      "We take reasonable steps to protect information. No website or internet connection is completely secure, so we cannot promise absolute security.",
    ])
  );

  if (c.on("gdpr")) {
    out.push(
      sec(
        "Your rights in the EU and UK",
        [
          "If you are in the European Economic Area or the United Kingdom, you have rights over your personal data. We rely on your consent, on the need to provide what you asked for, on our legitimate interests in running and securing the website, and on legal obligations.",
          "You have the right to:",
        ],
        [
          "Ask for a copy of the personal data we hold about you.",
          "Ask us to correct data that is wrong or incomplete.",
          "Ask us to delete your data.",
          "Ask us to limit how we use your data, or object to some uses.",
          "Ask for your data in a portable format.",
          "Withdraw your consent at any time, where we rely on consent.",
        ],
        [
          "To use any of these rights, " +
            c.reach +
            ". You also have the right to complain to your local data protection authority. Some of our service providers may process data outside your country. Where that happens and the law requires it, we rely on safeguards such as standard contractual clauses.",
        ]
      )
    );
  }

  if (c.on("ccpa")) {
    const ccpaParas = [
      "If you live in California, you have the right to know what personal information we collect, to ask us to delete or correct it, and to opt out of the sale or sharing of your personal information. We will not treat you unfairly for using these rights.",
    ];
    if (c.on("ads")) {
      ccpaParas.push(
        "Advertising partners may collect information through cookies on our website. Some laws describe this as sharing or selling personal information. You can opt out through the privacy choices control on the website if one is shown, or through your browser settings."
      );
    } else {
      ccpaParas.push("We do not sell your personal information.");
    }
    out.push(sec("California privacy rights", ccpaParas, [], ["To make a request, " + c.reach + "."]));
  }

  out.push(
    sec("Children's privacy", [
      "The website is not directed at children under 13, or under 16 where local law sets a higher age. We do not knowingly collect personal information from children. If you believe a child has given us personal information, please contact us and we will delete it.",
    ])
  );

  out.push(
    sec("Links to other websites", [
      "The website may link to other websites. We do not control them and are not responsible for their privacy practices. Please read their policies before you share any information.",
    ])
  );

  out.push(
    sec("Changes to this policy", [
      "We may update this policy from time to time. The date at the top shows when it was last changed. Please check it now and then.",
    ])
  );

  out.push(contactSection(c, "Privacy Policy"));
  return out;
}

function termsSections(c: Ctx): Section[] {
  const out: Section[] = [];
  out.push(
    sec("", [
      "These Terms of Use apply to your use of " +
        c.ref +
        ", which is operated by " +
        c.owner +
        ". By using the website you agree to these terms. If you do not agree, please do not use the website.",
    ])
  );

  out.push(
    sec("Using the website", [
      "You may use the website for lawful purposes and in line with these terms. We may suspend or block access at any time, without notice, if we believe these terms have been broken.",
    ])
  );

  if (c.on("t_accounts")) {
    out.push(
      sec("Accounts", [
        "You are responsible for keeping your login details safe and for everything that happens under your account. Tell us at once if you think someone else has used it. We may suspend or close accounts that break these terms.",
      ])
    );
  }

  if (c.on("t_tools")) {
    out.push(
      sec("Free tools and content", [
        "The tools and information on the website are provided free of charge and as they are. We work to keep them accurate and available, but we do not promise that they will be error-free, always online or right for your purpose. Please check important results yourself.",
      ])
    );
  }

  if (c.on("t_content")) {
    out.push(
      sec(
        "Your content",
        [
          "If you post comments or other content on the website, you confirm that it is yours or that you have permission to share it, and that it is lawful. You give us a non-exclusive, worldwide, royalty-free licence to display it on the website. We may remove content at our discretion, for example if it is unlawful, abusive, misleading or infringes someone else's rights.",
        ]
      )
    );
  }

  out.push(
    sec("Intellectual property", [
      "The content of the website, including text, design, logos and code, belongs to " +
        c.owner +
        " or its licensors and is protected by copyright and other laws. You may not copy, sell or republish it without written permission, except for fair personal use and as the law allows.",
    ])
  );

  out.push(
    sec(
      "What you must not do",
      ["When you use the website, you agree not to:"],
      [
        "Break any law or the rights of other people.",
        "Try to gain unauthorised access to the website, its servers or other users' data.",
        "Send automated requests or run scripts in a way that overloads or disrupts the website.",
        "Upload or spread viruses, malware or other harmful code.",
        "Copy the website to pass it off as your own or to mislead other people.",
      ]
    )
  );

  if (c.on("t_ads")) {
    out.push(
      sec("Advertising", [
        "The website may show advertising. We do not control the advertisers and we do not endorse their products or services.",
      ])
    );
  }

  if (c.on("t_links")) {
    out.push(
      sec("Links to other websites", [
        "The website may link to other websites. We do not control them and are not responsible for their content or practices. You use them at your own risk.",
      ])
    );
  }

  out.push(
    sec("No warranties", [
      "To the fullest extent allowed by law, the website is provided on an 'as is' and 'as available' basis, without warranties of any kind, whether express or implied.",
    ])
  );

  out.push(
    sec("Limit of liability", [
      "To the fullest extent allowed by law, " +
        c.owner +
        " will not be liable for any indirect, incidental or consequential loss, or for any loss of profits, data or business, arising from your use of the website. Nothing in these terms limits liability that cannot be limited by law.",
    ])
  );

  out.push(
    sec("Changes", [
      "We may change, suspend or remove any part of the website at any time. We may also update these terms. The date at the top shows when they were last changed. If you keep using the website after a change, you accept the updated terms.",
    ])
  );

  if (c.country !== "") {
    out.push(
      sec("Governing law", [
        "These terms are governed by the laws of " +
          c.country +
          ". Any dispute will be handled by the courts of " +
          c.country +
          ", unless the law of your own country gives you other rights.",
      ])
    );
  }

  out.push(contactSection(c, "Terms of Use"));
  return out;
}

function disclaimerSections(c: Ctx): Section[] {
  const out: Section[] = [];
  out.push(
    sec("", [
      "This Disclaimer applies to " +
        c.ref +
        ", which is operated by " +
        c.owner +
        ". By using the website you accept it.",
    ])
  );

  out.push(
    sec("General information only", [
      "Everything on the website is provided for general information. We try to keep it accurate and up to date, but we do not promise that it is complete, correct or current.",
    ])
  );

  const pro: string[] = [];
  if (c.on("d_health")) {
    pro.push(
      "Nothing on the website is medical advice. Please speak to a qualified doctor or health professional before you make health decisions."
    );
  }
  if (c.on("d_finance")) {
    pro.push(
      "Nothing on the website is financial, investment or tax advice. Please speak to a qualified adviser before you make financial decisions."
    );
  }
  if (c.on("d_legal")) {
    pro.push(
      "Nothing on the website is legal advice. Please speak to a qualified lawyer about your own situation."
    );
  }
  if (pro.length > 0) {
    out.push(sec("Not professional advice", pro));
  }

  if (c.on("d_tools")) {
    out.push(
      sec("Calculators and tools", [
        "The calculators and tools on the website give estimates based on the information you enter. They are not a substitute for professional checking. Please verify any result that matters before you rely on it.",
      ])
    );
  }

  if (c.on("d_results")) {
    out.push(
      sec("Results are not guaranteed", [
        "Any examples, figures or results shown on the website are for illustration only. Your own results will differ and depend on many factors outside our control.",
      ])
    );
  }

  if (c.on("d_affiliate")) {
    out.push(
      sec("Affiliate disclosure", [
        "Some links on the website are affiliate links. If you buy through them we may earn a commission at no extra cost to you.",
      ])
    );
  }

  if (c.on("d_ads")) {
    out.push(
      sec("Advertising", [
        "The website may show ads. We do not control the advertisers and we do not endorse their products or services.",
      ])
    );
  }

  if (c.on("d_links")) {
    out.push(
      sec("External links", [
        "The website may link to other websites. We are not responsible for their content or practices.",
      ])
    );
  }

  out.push(
    sec("Use at your own risk", [
      "You use the website at your own risk. To the fullest extent allowed by law, we are not liable for any loss or damage that comes from using the website or relying on its content.",
    ])
  );

  out.push(
    sec("Errors and changes", [
      "If you spot a mistake, please " +
        c.reach +
        ". We may change or remove content at any time without notice.",
    ])
  );

  if (c.address !== "") {
    out.push(sec("Contact us", ["Postal address: " + c.address]));
  }
  return out;
}

export function buildDocument(d: PolicyDraft): PolicyDoc {
  const c = makeCtx(d);
  const dateText = formatDate(d.date);
  const updated = "Last updated: " + (dateText === "" ? "(add a date)" : dateText);
  if (d.doc === "terms") {
    return { title: "Terms of Use", updated: updated, sections: termsSections(c) };
  }
  if (d.doc === "disclaimer") {
    return { title: "Disclaimer", updated: updated, sections: disclaimerSections(c) };
  }
  return { title: "Privacy Policy", updated: updated, sections: privacySections(c) };
}

export function docToText(doc: PolicyDoc): string {
  const lines: string[] = [doc.title, doc.updated, ""];
  let n = 0;
  for (const s of doc.sections) {
    if (s.heading !== "") {
      n += 1;
      lines.push(String(n) + ". " + s.heading);
      lines.push("");
    }
    for (const p of s.paragraphs) {
      lines.push(p);
      lines.push("");
    }
    for (const b of s.bullets) {
      lines.push("- " + b);
    }
    if (s.bullets.length > 0) {
      lines.push("");
    }
    for (const p of s.closing) {
      lines.push(p);
      lines.push("");
    }
  }
  return lines.join("\n").trim() + "\n";
}

export function docToHtml(doc: PolicyDoc, full: boolean): string {
  const parts: string[] = [
    "<h1>" + escapeHtml(doc.title) + "</h1>",
    "<p><em>" + escapeHtml(doc.updated) + "</em></p>",
  ];
  let n = 0;
  for (const s of doc.sections) {
    if (s.heading !== "") {
      n += 1;
      parts.push("<h2>" + String(n) + ". " + escapeHtml(s.heading) + "</h2>");
    }
    for (const p of s.paragraphs) {
      parts.push("<p>" + escapeHtml(p) + "</p>");
    }
    if (s.bullets.length > 0) {
      parts.push("<ul>");
      for (const b of s.bullets) {
        parts.push("  <li>" + escapeHtml(b) + "</li>");
      }
      parts.push("</ul>");
    }
    for (const p of s.closing) {
      parts.push("<p>" + escapeHtml(p) + "</p>");
    }
  }
  const body = parts.join("\n");
  if (!full) {
    return body + "\n";
  }
  const head = [
    "<!doctype html>",
    '<html lang="en">',
    "<head>",
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    "<title>" + escapeHtml(doc.title) + "</title>",
    "<style>body{font-family:system-ui,sans-serif;max-width:46rem;margin:2rem auto;padding:0 1rem;line-height:1.6;color:#1f2937}h1{font-size:1.8rem}h2{font-size:1.2rem;margin-top:1.8rem}</style>",
    "</head>",
    "<body>",
  ];
  return head.join("\n") + "\n" + body + "\n</body>\n</html>\n";
}

export function checkDraft(d: PolicyDraft): string[] {
  const out: string[] = [];
  const email = clean(d.email);
  const url = clean(d.siteUrl);
  if (clean(d.siteName) === "") {
    out.push("noSite");
  }
  if (clean(d.ownerName) === "") {
    out.push("noOwner");
  }
  if (email === "") {
    out.push("noEmail");
  } else {
    const at = email.indexOf("@");
    const bad = [at < 1, email.indexOf(".", at + 1) < at + 2, email.includes(" ")].includes(true);
    if (bad) {
      out.push("badEmail");
    }
  }
  if (url !== "" && !url.toLowerCase().startsWith("http")) {
    out.push("badUrl");
  }
  if (formatDate(d.date) === "") {
    out.push("noDate");
  }
  if (d.doc === "terms" && clean(d.country) === "") {
    out.push("noCountry");
  }
  if (d.doc === "privacy" && d.flags["ads"] === true && d.flags["gdpr"] !== true) {
    out.push("adsGdpr");
  }
  return out;
}

export function saveDraft(d: PolicyDraft) {
  try {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(d));
  } catch {
    return;
  }
}

export function loadDraft(): PolicyDraft {
  const base = defaultDraft();
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (raw === null) {
      return base;
    }
    const data = JSON.parse(raw) as unknown;
    if (typeof data !== "object" || data === null) {
      return base;
    }
    const rec = data as { [key: string]: unknown };
    const str = (v: unknown, fallback: string, max: number): string =>
      typeof v === "string" ? v.slice(0, max) : fallback;
    const doc = str(rec["doc"], "privacy", 20);
    const flags = defaultFlags();
    const saved = rec["flags"];
    if (typeof saved === "object" && saved !== null) {
      const sf = saved as { [key: string]: unknown };
      for (const o of OPTIONS) {
        const v = sf[o.id];
        if (typeof v === "boolean") {
          flags[o.id] = v;
        }
      }
    }
    return {
      doc: DOC_IDS.includes(doc) ? doc : "privacy",
      siteName: str(rec["siteName"], "", 300),
      siteUrl: str(rec["siteUrl"], "", 300),
      ownerName: str(rec["ownerName"], "", 300),
      email: str(rec["email"], "", 300),
      country: str(rec["country"], "", 300),
      address: str(rec["address"], "", 600),
      date: str(rec["date"], "", 10),
      flags: flags,
    };
  } catch {
    return base;
  }
}
