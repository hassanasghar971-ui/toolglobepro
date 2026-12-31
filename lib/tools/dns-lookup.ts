export const dnsLookupTool = {
  slug: "dns-lookup",
  name: "DNS Lookup and Email Record Checker",
  h1: "DNS Lookup and SPF, DKIM, DMARC Checker for Any Domain",
  tagline: "See a domain's DNS records and check its email setup in seconds.",
  metaTitle: "Free DNS Lookup Online, No Sign-Up",
  metaDescription:
    "Free online DNS lookup and email record checker: A, MX, TXT, NS, SPF, DKIM and DMARC. No sign-up. Queries go to Google or Cloudflare DNS.",
  category: "network-tools",
  icon: "globe",
  needsInternet: true,
  keywords: [
    "dns lookup",
    "dns record checker",
    "mx record lookup",
    "txt record lookup",
    "spf record checker",
    "dmarc record checker",
    "dkim record lookup",
    "reverse dns lookup",
  ],
  intro:
    "Free forever, no sign-up and no account. Type a domain to see its A, AAAA, MX, NS, TXT, CNAME, SOA and CAA records, or switch to the email check to see whether SPF, DKIM and DMARC are set up properly. The lookups run from your browser. The only thing that leaves it is the domain name you type, which goes straight to Google Public DNS or Cloudflare DNS, whichever you pick.",
  howTo: [
    "Type a domain, paste a web address or paste an email address. The tool keeps only the domain part.",
    "On DNS lookup, pick All records or one record type, then press Look up.",
    "On Email check, press Check email setup to see MX, SPF and DMARC. Add your DKIM selector, or press Find selectors to try ten common ones.",
    "On Reverse IP, type an IPv4 address to find the host name registered for it.",
    "Tap Copy next to any record, or use Copy results, Download .txt or Share at the bottom.",
  ],
  sections: [
    {
      heading: "Which record type do I need?",
      paragraphs: [
        "A and AAAA records tell you which IP address a name points to. MX records say where email for the domain is delivered. NS records name the servers that hold the domain's DNS. TXT records carry text, such as SPF rules and the verification codes that services ask you to add. A CNAME is an alias to another name, and CAA lists which certificate authorities may issue certificates for the domain.",
        "If you are not sure, pick All records. The results are grouped by type, so you can scan for the one you need.",
      ],
    },
    {
      heading: "What the email check looks at",
      paragraphs: [
        "It looks up the domain's MX records, its SPF record, its DMARC record at _dmarc and, if you give a selector, the DKIM key at selector._domainkey. For each one it tells you whether the record exists and whether it looks sensible, for example whether SPF ends in -all or ~all, whether there is more than one SPF record, and whether DMARC is only monitoring or actually blocking.",
        "A pass here means the records are in place and look fine. It is not a delivery test. Whether a message lands in the inbox also depends on your sending reputation and the content of the message.",
      ],
    },
    {
      heading: "Why a change may not show yet",
      paragraphs: [
        "Public resolvers keep a copy of each answer for as long as its TTL says. If you changed a record a few minutes ago, you may still see the old value until that time runs out. The TTL is shown next to every record so you can see how long that might be.",
        "If you are checking the same name again and again, try the other resolver. Google and Cloudflare keep separate copies, so one of them may have refreshed first.",
      ],
    },
    {
      heading: "What leaves your browser",
      paragraphs: [
        "A browser cannot ask DNS questions on its own, so each lookup is sent over HTTPS to Google Public DNS or Cloudflare DNS. They will see the domain name you type and your IP address, as with any website you visit, and their own privacy policies apply. ToolGlobe Pro has no server in this path and does not receive or store what you look up.",
        "The last eight domain names are remembered in this browser so you can tap them again. Reset all removes them.",
      ],
    },
  ],
  faqs: [
    {
      q: "How do I check my SPF record?",
      a: "Open the Email check tab, type your domain and press Check email setup. The tool finds the record that starts with v=spf1, tells you how it ends (-all, ~all or something weaker), warns if you have more than one SPF record and counts the DNS-lookup terms.",
    },
    {
      q: "What is a DKIM selector and where do I find it?",
      a: "A selector is a short name your email provider picks so a domain can hold several DKIM keys. Providers show it in their DKIM setup page, and it is also in the s= part of the DKIM-Signature header of an email you received from that domain. Press Find selectors to try ten common names such as google, selector1 and default.",
    },
    {
      q: "Why does the tool say my DMARC policy is none?",
      a: "p=none means receivers should only monitor and report. It is a normal first step because it does not block anything. Once your reports show that all your real mail passes, many domains move to quarantine and later to reject.",
    },
    {
      q: "Why do I see old records after I changed them?",
      a: "Public resolvers keep answers until the TTL runs out. The TTL is shown next to every record. Wait that long, or try the other resolver, which may have refreshed earlier.",
    },
    {
      q: "Is my search private?",
      a: "The lookups run from your browser straight to Google Public DNS or Cloudflare DNS, so they can see the domain you type. They are not sent to ToolGlobe Pro. If a domain name is sensitive, use a DNS tool on your own computer instead.",
    },
    {
      q: "What does NXDOMAIN mean?",
      a: "It means the name does not exist in DNS. Check the spelling, and remember that a subdomain can be missing even when the main domain exists.",
    },
    {
      q: "Can it look up an IPv6 address in reverse?",
      a: "No. Reverse lookup works for IPv4 addresses only. Many addresses also have no host name registered, which is normal and not an error.",
    },
    {
      q: "Does a passing email check guarantee my emails reach the inbox?",
      a: "No. It confirms that the records exist and look sensible. Delivery also depends on your sending reputation, the content of the message and each receiver's own rules.",
    },
  ],
  features: [
    "A, AAAA, CNAME, MX, NS, TXT, SOA and CAA lookups in one go",
    "SPF, DKIM and DMARC check with plain-English findings",
    "Find selectors button that tries 10 common DKIM selectors",
    "Reverse lookup for IPv4 addresses",
    "Google Public DNS or Cloudflare DNS, with automatic fallback",
    "TTL shown on every record",
    "Copy a single record, copy all results or download a .txt report",
    "Paste a full web address or an email address and the domain is picked out",
    "Recent domains remembered in this browser only",
  ],
  schemaType: "WebApplication",
  related: [
    "ip-lookup",
    "ip-subnet-calculator",
    "browser-info",
    "url-encoder-decoder",
    "base64-converter",
    "password-generator",
  ],
  datePublished: "2026-12-18",
  dateModified: "2026-12-18",
};

export default dnsLookupTool;
