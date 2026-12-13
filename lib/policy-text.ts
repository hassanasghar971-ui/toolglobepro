export interface DocText {
  id: string;
  name: string;
  hint: string;
}

export interface OptionText {
  id: string;
  label: string;
}

export interface WarnText {
  id: string;
  text: string;
}

export const DOC_TEXT: DocText[] = [
  {
    id: "privacy",
    name: "Privacy policy",
    hint: "Tells visitors what you collect, why, and what rights they have. Ad networks and analytics services usually expect one.",
  },
  {
    id: "terms",
    name: "Terms of use",
    hint: "The rules for using your website, and what you are and are not responsible for.",
  },
  {
    id: "disclaimer",
    name: "Disclaimer",
    hint: "Says your content is general information and not professional advice.",
  },
];

export const OPTION_TEXT: OptionText[] = [
  { id: "contact", label: "Visitors can contact me by email or a contact form" },
  { id: "accounts", label: "Visitors can create an account or log in" },
  { id: "newsletter", label: "I run a newsletter or mailing list" },
  { id: "comments", label: "Visitors can post comments or reviews" },
  { id: "payments", label: "I take payments through a payment provider" },
  { id: "analytics", label: "I use analytics (for example Google Analytics)" },
  { id: "ads", label: "I show ads from an ad network" },
  { id: "affiliate", label: "I use affiliate links" },
  { id: "embeds", label: "I embed videos, maps or social buttons from other sites" },
  { id: "cookies", label: "My site sets its own cookies (theme, consent choice)" },
  { id: "local", label: "My tools run in the browser and save settings on the visitor's device" },
  { id: "gdpr", label: "Add a section for visitors in the EU and UK (GDPR)" },
  { id: "ccpa", label: "Add a section for visitors in California (CCPA)" },
  { id: "t_tools", label: "My site offers free tools or information provided as is" },
  { id: "t_accounts", label: "Visitors can create an account" },
  { id: "t_content", label: "Visitors can post comments or other content" },
  { id: "t_ads", label: "My site shows ads" },
  { id: "t_links", label: "My site links to other websites" },
  { id: "d_tools", label: "My site has calculators or tools that give estimates" },
  { id: "d_health", label: "I publish health or fitness information" },
  { id: "d_finance", label: "I publish money, tax or investment information" },
  { id: "d_legal", label: "I publish legal information" },
  { id: "d_results", label: "I show examples or results that are not guaranteed" },
  { id: "d_affiliate", label: "I earn commission from affiliate links" },
  { id: "d_ads", label: "My site shows ads" },
  { id: "d_links", label: "My site links to other websites" },
];

export const WARN_TEXT: WarnText[] = [
  {
    id: "noSite",
    text: "Add your website name so the text reads naturally. Until then it says 'this website'.",
  },
  {
    id: "noOwner",
    text: "Add the owner or company name. Until then the text uses your website name, or 'the website owner'.",
  },
  {
    id: "noEmail",
    text: "Add a contact email. Visitors should be able to reach you, and many laws expect it.",
  },
  {
    id: "badEmail",
    text: "The email address does not look complete. Check it for typing mistakes.",
  },
  {
    id: "badUrl",
    text: "The website address should start with https:// or http://.",
  },
  {
    id: "noDate",
    text: "Pick a last updated date.",
  },
  {
    id: "noCountry",
    text: "Add your country so the Terms can name the law that applies. Until then that section is left out.",
  },
  {
    id: "adsGdpr",
    text: "You show ads. If visitors from the EU or UK can reach your site, think about ticking the GDPR section and using a consent banner.",
  },
];

export const POLICY_TEXT = {
  intro:
    "Fill in your website details, tick what your site really does, and the text builds itself as you type. Copy it or download it, then publish it as a page on your site. Everything stays in your browser.",
  tabsLabel: "Choose a document",
  detailsTitle: "Your website details",
  fieldSite: "Website name",
  fieldUrl: "Website address",
  fieldOwner: "Owner or company name",
  fieldEmail: "Contact email",
  fieldCountry: "Country (for the governing law)",
  fieldAddress: "Postal address (optional)",
  fieldDate: "Last updated date",
  phSite: "My Website",
  phUrl: "https://example.com",
  phOwner: "Your name or company",
  phEmail: "you@example.com",
  phCountry: "Your country",
  phAddress: "Street, city, country",
  today: "Today",
  example: "Load example",
  optionsTitle: "What applies to your site?",
  optionsHint: "Tick only what is true. The text changes right away.",
  warnTitle: "Check these before you publish",
  previewTitle: "Live preview",
  statWords: "Words",
  statSections: "Sections",
  statChars: "Characters",
  copyText: "Copy text",
  copyHtml: "Copy HTML",
  downloadTxt: "Download .txt",
  downloadHtml: "Download .html",
  share: "Share",
  reset: "Reset all",
  resetArmed: "Tap again to reset",
  copied: "Copied.",
  copyFailed: "Copy failed. Select the text and copy it by hand.",
  saved: "File saved.",
  exampleLoaded: "Example loaded. Replace it with your own details.",
  resetDone: "Everything was reset.",
  barWords: "words",
  limitsTitle: "What this generator can do, and its limits",
  limits: [
    "Everything is built in your browser. Nothing you type is uploaded.",
    "This is a template, not legal advice. Laws differ by country and by the type of site.",
    "The wording is English only. You can edit the text after you copy it.",
    "It does not create a cookie banner or consent tool. Ad networks and EU or UK law may require one.",
    "You must check that every sentence is true for your site. Untick options that do not apply.",
    "Shops, apps that handle health data and sites aimed at children often need a lawyer to review the text.",
    "Your form entries are remembered in this browser only. Clearing site data removes them.",
    "Fields hold up to 300 characters, and the postal address up to 600.",
  ],
};
