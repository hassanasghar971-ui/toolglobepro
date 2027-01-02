// File path: lib/tools/ip-address-converter.ts (verify exact path in your repo)
import type { ToolDefinition } from "@/lib/types";
export const ipAddressConverterTool: ToolDefinition = {
  slug: "ip-address-converter",
  name: "IP Address Converter",
  h1: "Free IP Address Converter: Decimal, Hex, Binary and IPv6",
  tagline: "Write any IP address in every form, and find out if it is private.",
  metaTitle: "Free IP Address Converter, No Sign-Up",
  metaDescription:
    "Turn an IP address into a number, hex, binary or IPv6 form, and see if it is private. Free online, no sign-up, nothing uploaded.",
  category: "network-tools",
  icon: "hash",
  keywords: [
    "ip address converter",
    "ip to decimal",
    "ip to hex",
    "ip to binary",
    "ipv6 expand",
    "ipv6 shorten",
    "is ip address private",
    "private ip ranges",
    "reverse dns name",
    "ipv4 mapped ipv6",
  ],
  intro:
    "This free IP address converter shows one address in every common writing: dotted numbers, one big decimal number, hex, binary, shortest and full IPv6, and the reverse DNS name. It also tells you whether the address is private, loopback, link-local or an ordinary public one. It is free and needs no sign-up. The conversion happens in your browser, so the addresses you type are not uploaded.",
  howTo: [
    "Open the One address tab and type or paste an address, or tap Load example.",
    "Read the kind line first. It says whether the address is private, special or public.",
    "Tap Copy beside the form you need, such as the decimal number or the full IPv6 form.",
    "For a list, switch to Many at once, paste one address per line, pick the value to show, and download the CSV.",
    "Open Special ranges when you only need the list of private and reserved blocks.",
  ],
  sections: [
    {
      heading: "What the converter writes for you",
      paragraphs: [
        "An IPv4 address is really one 32-bit number. 192.168.1.1 and 3232235777 are the same address, and so are 0xC0A80101 and the binary 11000000.10101000.00000001.00000001. Type any of these and the page shows all the others.",
        "You also get the address as an IPv6 address, the old class letter, and the reverse DNS name that a lookup would ask for. Each value has its own Copy button.",
      ],
    },
    {
      heading: "Private, public and special addresses",
      paragraphs: [
        "Some blocks are set aside and never used as ordinary public addresses. Home and office networks use 10.x.x.x, 172.16.x.x to 172.31.x.x and 192.168.x.x. 127.x.x.x points back to your own device, and 169.254.x.x appears when a device could not get an address.",
        "The kind line tells you which block an address falls in. Public here only means that no reserved block matches.",
      ],
    },
    {
      heading: "IPv6 made shorter or longer",
      paragraphs: [
        "IPv6 addresses can hide runs of zeros behind a double colon. The page shows the shortest form and the full 32-digit form, so you can compare logs, firewall rules and config files that write the same address differently.",
        "IPv4 inside IPv6, like ::ffff:192.168.1.1, is understood too. The page shows the embedded IPv4 address and classifies that.",
      ],
    },
    {
      heading: "Many addresses at once",
      paragraphs: [
        "Paste up to 2000 addresses, one per line or separated by commas. Choose which value to show, filter to problems or public addresses only, copy the column, or download a CSV with every form side by side.",
      ],
    },
    {
      heading: "Converting an address by hand",
      paragraphs: [
        "Take 192.168.1.1. Multiply the four parts by 16,777,216, 65,536, 256 and 1, then add them. The result is 3,232,235,777. For hex, convert each part to two digits: C0, A8, 01 and 01, giving 0xC0A80101.",
        "The reverse DNS name lists the parts backwards and adds a fixed ending: 1.1.168.192.in-addr.arpa.",
        "To shorten 2001:0db8:0000:0000:0000:ff00:0042:8329, remove the leading zeros in each group, then replace the run of three zero groups with a double colon. The result is 2001:db8::ff00:42:8329.",
      ],
    },
  ],
  faqs: [
    {
      q: "How do I convert an IP address to a decimal number?",
      a: "Type the dotted address and copy the Single number row. Each of the four parts is a base-256 digit, so 192.168.1.1 becomes 3232235777.",
    },
    {
      q: "Why is 010.0.0.1 refused?",
      a: "A leading zero is read as octal by some programs and as decimal by others, so the same text can mean two different addresses. The page refuses it and asks you to remove the extra zero.",
    },
    {
      q: "How can I tell if an IP address is private?",
      a: "Look at the kind line. Addresses in 10.0.0.0/8, 172.16.0.0/12 and 192.168.0.0/16 are private, and IPv6 addresses starting fc or fd are the private equivalent.",
    },
    {
      q: "What is an IPv4-mapped IPv6 address?",
      a: "It is an IPv4 address written inside the IPv6 format, such as ::ffff:192.168.1.1. Some servers log IPv4 visitors this way. The page shows the IPv4 address inside and classifies it.",
    },
    {
      q: "How do I shorten or expand an IPv6 address?",
      a: "Paste it and read the Shortest and Full rows. Shortest drops leading zeros and replaces the longest run of zero groups with a double colon. Full writes all eight groups with four digits each.",
    },
    {
      q: "What is the reverse DNS name for?",
      a: "It is the special name used to ask which hostname belongs to an address. This page only builds the name. It does not send the question anywhere.",
    },
    {
      q: "Can I convert a long list in one go?",
      a: "Yes. Use the Many at once tab with up to 2000 addresses, then copy one column or download a CSV. Bad lines are marked instead of stopping the list.",
    },
    {
      q: "Does it show the location or owner of an address?",
      a: "No. It never contacts a server, so it cannot know. It only rewrites the address and compares it with a fixed list of reserved blocks.",
    },
    {
      q: "Is anything uploaded or saved?",
      a: "No. Everything runs in your browser. The addresses you type are not stored. Only your option choices, such as capital letters, stay on this device.",
    },
  ],
  features: [
    "Dotted, decimal number, hex and binary for IPv4",
    "Shortest and full IPv6 with one-tap copy",
    "Reads numbers, hex, binary and IPv6 as input",
    "IPv4-mapped and NAT64 addresses understood",
    "Private, loopback, link-local and public check",
    "Reverse DNS name for IPv4 and IPv6",
    "Up to 2000 addresses at once with CSV download",
    "Special ranges list for quick reference",
    "Free, no sign-up, nothing uploaded",
  ],
  schemaType: "WebApplication",
  related: [
    "ip-subnet-calculator",
    "ip-lookup",
    "dns-lookup",
    "number-base-converter",
    "download-time-calculator",
    "internet-speed-needs-calculator",
  ],
  datePublished: "2026-12-24",
  dateModified: "2027-01-02",
};
export default ipAddressConverterTool;
