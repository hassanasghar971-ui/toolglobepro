export interface ChoiceText {
  id: string;
  label: string;
}

export const TAB_TEXT: ChoiceText[] = [
  { id: "lookup", label: "DNS lookup" },
  { id: "mail", label: "Email check" },
  { id: "reverse", label: "Reverse IP" },
];

export const SERVER_TEXT: ChoiceText[] = [
  { id: "google", label: "Google Public DNS" },
  { id: "cloudflare", label: "Cloudflare DNS" },
];

export const TYPE_HELP: { [key: string]: string } = {
  A: "The IPv4 address the name points to.",
  AAAA: "The IPv6 address the name points to.",
  CNAME: "An alias that sends the name to another name.",
  MX: "The mail servers that receive email, lowest number first.",
  NS: "The name servers that hold the domain's records.",
  TXT: "Text records, such as SPF and site verification codes.",
  SOA: "Zone details: primary server, contact, serial number and timers.",
  CAA: "Which certificate authorities may issue certificates.",
  PTR: "The host name registered for an IP address.",
};

export const LEVEL_TEXT: { [key: string]: string } = {
  pass: "Pass",
  warn: "Check this",
  fail: "Problem",
  info: "Note",
};

export function statusLine(kind: string, n: number): string {
  if (kind === "ok") {
    return n + (n === 1 ? " record found." : " records found.");
  }
  if (kind === "nodata") {
    return "The name exists but has no records of this type.";
  }
  if (kind === "nxdomain") {
    return "This name does not exist (NXDOMAIN). Check the spelling.";
  }
  if (kind === "servfail") {
    return "The resolver could not get an answer (SERVFAIL). The domain's DNS may be set up wrongly.";
  }
  if (kind === "refused") {
    return "The resolver refused this question (REFUSED).";
  }
  if (kind === "failed") {
    return "No answer. Google and Cloudflare DNS could not be reached.";
  }
  return "The resolver gave an unusual answer. Try again or use the other resolver.";
}

function a(v: string[], i: number): string {
  return v[i] ?? "";
}

const FINDINGS: { [key: string]: (v: string[]) => string } = {
  netFail: () => "Could not reach Google or Cloudflare DNS. Check your connection, then try again.",
  noDomain: () => "This domain does not exist (NXDOMAIN). Check the spelling.",
  partialFail: (v) => "The " + a(v, 0) + " check got no answer from the resolver. Try again.",
  mxOk: (v) => "Mail servers found: " + a(v, 0) + ". Top priority: " + a(v, 1) + ".",
  mxNone: () =>
    "No MX records. Other servers cannot deliver email to this domain. If you only send email from it, that can be fine.",
  mxNull: () => "The domain publishes a null MX record, which says it does not receive email.",
  spfNone: () => "No SPF record found. Receivers cannot tell which servers may send email for this domain.",
  spfMany: (v) =>
    "Found " + a(v, 0) + " SPF records. A domain must have exactly one, so receivers may treat SPF as broken. Merge them into one.",
  spfStrict: () =>
    "SPF ends with -all: servers that are not listed are rejected. This is the strictest choice and a good one once every sender is listed.",
  spfSoft: () =>
    "SPF ends with ~all (soft fail): unlisted servers are flagged but usually still delivered. Common and acceptable.",
  spfNeutral: () => "SPF ends with ?all (neutral): it says nothing about unlisted servers. Consider ~all or -all.",
  spfOpen: () =>
    "SPF ends with +all or plain all: it allows every server on the internet to send as your domain. Change it to ~all or -all.",
  spfNoAll: () =>
    "SPF has no all at the end and no redirect. Add ~all or -all so receivers know what to do with other servers.",
  spfRedirect: (v) => "SPF hands over to the record of " + a(v, 0) + " with redirect.",
  spfPtr: () => "SPF uses ptr, which is slow and discouraged. Use ip4, ip6, a or include instead.",
  spfLookups: (v) =>
    "SPF uses " + a(v, 0) + " DNS-lookup terms at the top level. The limit is 10 including nested includes, so ask your providers about the nested ones.",
  spfLookupsHigh: (v) =>
    "SPF uses " + a(v, 0) + " DNS-lookup terms at the top level, above the limit of 10. Receivers may return a permanent error. Remove includes you do not need.",
  dmarcNone: () =>
    "No DMARC record at _dmarc. Add one so receivers know what to do with mail that fails the checks and so you can get reports.",
  dmarcMany: () => "More than one DMARC record found. Keep only one.",
  dmarcReject: () => "DMARC policy is reject: mail that fails the checks is refused. This is the strongest setting.",
  dmarcQuarantine: () => "DMARC policy is quarantine: failing mail goes to spam. A good middle step before reject.",
  dmarcMonitor: () =>
    "DMARC policy is none: it only monitors. That is a fine start, but it does not stop spoofed mail yet.",
  dmarcBadPolicy: (v) =>
    "The DMARC record has a missing or unknown policy (" + a(v, 0) + "). Use p=none, p=quarantine or p=reject.",
  dmarcRua: (v) => "Aggregate reports are sent to " + a(v, 0) + ".",
  dmarcNoRua: () =>
    "No rua address, so you will not receive DMARC reports. Add one to see who sends mail as your domain.",
  dmarcPct: (v) => "DMARC applies to only " + a(v, 0) + " percent of mail. Raise pct to 100 when you are ready.",
  dkimSkip: () => "No DKIM selector entered. Type your selector, or press Find selectors, to check DKIM.",
  dkimFound: (v) => "A DKIM key was found for selector " + a(v, 0) + ".",
  dkimRevoked: (v) =>
    "The record for selector " + a(v, 0) + " exists but its public key is empty, which means the key was revoked.",
  dkimMissing: (v) =>
    "No valid DKIM key for selector " + a(v, 0) + ". Your email provider chooses the selector name, so check the spelling.",
};

export function findingText(id: string, values: string[]): string {
  const fn = FINDINGS[id];
  return fn ? fn(values) : id;
}

export const DNS_TEXT = {
  intro:
    "Type a domain to see its DNS records, or switch to Email check to see whether SPF, DKIM and DMARC are in place. Results appear below and you can copy or download them.",
  lookupTitle: "1. Type a domain",
  mailTitle: "1. Type a domain or an email address",
  reverseTitle: "1. Type an IPv4 address",
  domainLabel: "Domain name",
  domainPlaceholder: "example.com",
  domainHint: "You can paste a full web address or an email address. The tool keeps only the domain.",
  privacyNote:
    "The name you type is sent from your browser to the DNS service you pick below. Nothing goes to ToolGlobe Pro.",
  recentLabel: "Recent",
  typeLabel: "Record type",
  allLabel: "All records",
  resolverLabel: "Resolver",
  lookUp: "Look up",
  working: "Working...",
  paste: "Paste",
  loadExample: "Load example",
  clear: "Clear",
  selectorLabel: "DKIM selector (optional)",
  selectorPlaceholder: "For example google or selector1",
  selectorHint: "Your email provider tells you the selector. Or press Find selectors to try 10 common ones.",
  checkMail: "Check email setup",
  findSelectors: "Find selectors",
  selectorsNone: "None of the 10 common selectors was found. That is normal when your provider uses its own name.",
  selectorsFoundLabel: "Selectors found (tap one to use it):",
  ipLabel: "IPv4 address",
  ipPlaceholder: "8.8.8.8",
  reverseBtn: "Find host name",
  resultsTitle: "Results",
  answeredBy: (label: string) => "Answered by " + label + ".",
  dnssec: "The resolver marked this answer as DNSSEC-validated.",
  mailSummary: (p: number, w: number, f: number) =>
    p + " passed, " + w + " to check, " + f + (f === 1 ? " problem." : " problems."),
  spfHeading: "SPF record",
  dmarcHeading: "DMARC record",
  mxHeading: "Mail servers (MX)",
  dkimHeading: "DKIM record",
  noneFound: "None found.",
  copy: "Copy",
  copyResults: "Copy results",
  downloadTxt: "Download .txt",
  share: "Share",
  cancel: "Cancel",
  resetAll: "Reset all",
  resetArmed: "Tap again to reset",
  shareTitle: "DNS results",
  barIdle: "Nothing looked up yet",
  barBusy: "Working...",
  barReady: (name: string) => "Results for " + name,
  limitsTitle: "What this tool can do, and its limits",
  limits: [
    "A browser cannot ask DNS questions by itself, so each lookup goes from your browser to Google Public DNS or Cloudflare DNS over HTTPS. The domain you type is sent to them and is covered by their privacy policies. Nothing goes to ToolGlobe Pro.",
    "Answers come from a public resolver, which keeps copies for as long as each record's TTL says. A change you made a moment ago may not show yet.",
    "It does not check how the world sees a record from many locations, does not read WHOIS, blocklists or MTA-STS, and does not test DKIM key strength.",
    "The DNSSEC note only repeats the resolver's own validated flag. It is not a full chain check.",
    "The SPF check counts DNS-lookup terms at the top level only. Nested includes can add more, so the real total can be higher.",
    "The email check shows whether records exist and look sensible. It sends no test email and cannot promise inbox delivery.",
    "Reverse lookup works for IPv4 only. Many addresses have no host name, which is normal.",
    "Ad blockers, work networks or some browsers may block the lookups. If so, you will see a message after about 16 seconds.",
    "Your resolver choice, last record type and the last 8 domain names are remembered in this browser only.",
  ],
  badDomain: "That does not look like a domain name. Try something like example.com.",
  badIp: "That is not a valid IPv4 address. Use four numbers from 0 to 255, like 8.8.8.8.",
  badSelector: "The selector can only use letters, numbers, dots, hyphens and underscores.",
  netFail: "Could not reach Google or Cloudflare DNS. Check your connection or ad blocker and try again.",
  pasteFailed: "Paste did not work here. Long-press the box and choose Paste.",
  copied: "Copied.",
  copiedRow: "Record copied.",
  copyFailed: "Copy did not work. Select the text and copy it by hand.",
  saved: "File saved.",
  cancelled: "Cancelled.",
  resetDone: "Everything was reset.",
  nothingToExport: "Run a lookup first.",
  reportLookup: (name: string) => "DNS lookup for " + name,
  reportMail: (name: string) => "Email DNS check for " + name,
  reportReverse: (ip: string) => "Reverse lookup for " + ip,
};
