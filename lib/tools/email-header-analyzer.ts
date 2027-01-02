import type { ToolDefinition } from "@/lib/types";

export const emailHeaderAnalyzerTool: ToolDefinition = {
  slug: "email-header-analyzer",
  name: "Email Header Analyzer",
  h1: "Free Email Header Analyzer: Trace the Route and Check SPF, DKIM and DMARC",
  tagline: "Paste email headers to see the route, the delays and whether the sender checks passed.",
  metaTitle: "Free Email Header Analyzer, No Sign-Up",
  metaDescription:
    "Paste email headers to see the route, delays and SPF, DKIM and DMARC results. Free online, no sign-up, nothing uploaded.",
  category: "security-tools",
  icon: "mail",
  keywords: [
    "email header analyzer",
    "analyze email headers",
    "check email headers",
    "email header checker",
    "trace email route",
    "is this email fake",
    "how to read email headers",
    "spf dkim dmarc result in email",
    "where did this email come from",
    "received headers explained",
  ],
  intro:
    "This free email header analyzer turns the long block of technical lines at the top of an email into something you can read. Paste the headers and you get a checks list, the route the message took from server to server, the time each step took, and the main details such as From, Reply-To and Subject. It is free, needs no sign-up and runs on your own device, so your headers are never uploaded. It also points out common tricks, such as a display name that shows a different address from the real one, and a Reply-To on another domain.",
  howTo: [
    "Open the email in your mail app and find the option that shows the full source or headers, such as Show original in Gmail.",
    "Copy the header lines from the top, and paste them into the box on this page. You can also open a saved .eml or .txt file.",
    "Read the Checks tab first. It shows the SPF, DKIM and DMARC results that the receiving server wrote, plus any warning signs.",
    "Open the Route tab to see each hop, the server names, the time at each step and the delay between them.",
    "Tap Copy report or Download .txt to keep the findings, or use All headers to copy a single line.",
  ],
  sections: [
    {
      heading: "What the checks mean in plain words",
      paragraphs: [
        "SPF says whether the server that sent the message was allowed to send for a domain. DKIM says whether a digital signature on the message still matched, which suggests the signed parts were not changed on the way. DMARC says whether the visible From domain agreed with an SPF or DKIM pass.",
        "This page does not run these tests itself. It reads the results that the receiving mail server already wrote into the headers, usually in a line called Authentication-Results, and explains them in simple words.",
      ],
    },
    {
      heading: "How to read the route",
      paragraphs: [
        "Every server that handles a message adds a Received line at the top. That means the newest hop is first and the oldest is last. The Route tab turns them around so you can read the journey from the start, and you can switch back to newest first.",
        "The times come from each server's own clock. If one clock is wrong, a delay can look odd or even negative, and the page says so instead of hiding it.",
      ],
    },
    {
      heading: "A worked example",
      paragraphs: [
        "Tap Load example to see a short journey with three hops. The message leaves an internal application server, reaches the sender's outgoing mail server, moves to the receiver's server three seconds later, and is delivered two seconds after that. The whole trip takes about five seconds.",
        "Two servers wrote their times in different time zones, -0800 and +0000. The page converts both before comparing them, so the eight hour difference in the written clock time is not counted as a delay.",
      ],
    },
    {
      heading: "Common signs of a fake sender",
      paragraphs: [
        "A fake message often uses a display name that looks like a trusted address, while the real address belongs to someone else. Another sign is a Reply-To on a different domain, so your answer goes to the sender instead of the company you trust.",
        "Failed SPF or DMARC results are also worth noticing. None of these prove a scam on their own, because forwarding and mailing lists can break checks. Treat them as reasons to look closer before you click or reply.",
      ],
    },
    {
      heading: "Which lines you can trust most",
      paragraphs: [
        "Headers can be forged. The most trustworthy lines are the ones added by your own mail provider, which sit at the top of the list. Lines added earlier by other servers, and anything the sender claims, can be invented.",
        "That is why the page keeps its conclusions careful. A clean result means no warning signs were found in these headers, not that the message is safe.",
      ],
    },
    {
      heading: "What stays on your device",
      paragraphs: [
        "Your headers are read in your browser and are never sent to a server or saved. Only your choices, such as the tab, the order of the route and the time zone, are remembered so the page is ready next time.",
        "Headers can contain real email addresses and IP addresses. Think before you share a copied report, and remove anything private first.",
      ],
    },
  ],
  faqs: [
    {
      q: "How do I get the headers of an email?",
      a: "Open the message and look for an option such as Show original in Gmail, Properties in Outlook, or All Headers in Apple Mail. Menus differ between versions. Copy the lines from the top of the source.",
    },
    {
      q: "Does this tool upload my email?",
      a: "No. The headers are read in your browser on your own device. Nothing is sent anywhere and your headers are not saved. Only the tab, route order and time zone choice are remembered.",
    },
    {
      q: "Does a pass mean the email is safe?",
      a: "No. A pass means the check agreed with what was claimed. A scammer can own a real domain and pass every check. Judge the content and the sender as well.",
    },
    {
      q: "Does a fail mean the email is a scam?",
      a: "Not always. Forwarding, mailing lists and some security gateways can break SPF or DKIM. A fail is a reason to be careful, not proof.",
    },
    {
      q: "Why are there no SPF, DKIM or DMARC results?",
      a: "Those results are written by the receiving server. Some providers do not show them in the part you copied, or you may have copied only part of the headers. Try copying the full block from the very top.",
    },
    {
      q: "Why are some delays negative?",
      a: "Each server writes the time from its own clock. If two clocks differ, the second time can be earlier than the first. The page marks this instead of hiding it.",
    },
    {
      q: "Can I use a saved .eml file?",
      a: "Yes. Use the Open file button. Only the first part of the file is read, which is enough for the headers. If your phone cannot read the file, paste the headers instead.",
    },
    {
      q: "Does it show where the sender is located?",
      a: "No. IP addresses are shown exactly as written, and nothing is looked up, because that would mean sending them to another service. Addresses also may belong to a mail provider and not to the person.",
    },
    {
      q: "Why are my encoded subject lines readable?",
      a: "Subjects and names often use a coded form that starts with =? and ends with ?=. The page decodes the common UTF-8 forms so you can read them. A rare character set may still show as written.",
    },
  ],
  features: [
    "Pass, Check and Fail list for SPF, DKIM and DMARC as written by the receiving server",
    "Route of every hop with server names and protocol",
    "Delay between hops and total time",
    "Times in UTC or your own time zone",
    "Warnings for a look-alike display name and for a different Reply-To domain",
    "Reads coded subjects and names",
    "Open a saved .eml or .txt file",
    "Copy the report or download it as a text file",
    "Headers are read on your device and never saved",
  ],
  schemaType: "WebApplication",
  related: [
    "ip-lookup",
    "text-redactor",
    "dns-lookup",
    "email-phone-link-extractor",
    "tracking-link-cleaner",
    "password-strength-checker",
  ],
  datePublished: "2026-12-23",
  dateModified: "2027-01-02",
};
export default emailHeaderAnalyzerTool;
