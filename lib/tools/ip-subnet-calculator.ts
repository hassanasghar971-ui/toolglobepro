export const ipSubnetCalculatorTool = {
  slug: "ip-subnet-calculator",
  name: "IP Subnet Calculator",
  h1: "IP Subnet Calculator: Free IPv4 CIDR and Netmask Tool",
  tagline: "Get the network, broadcast, host range and mask for any IPv4 subnet, then split it.",
  metaTitle: "IP Subnet Calculator: Free IPv4 CIDR, Netmask and Host Range Tool",
  metaDescription:
    "Calculate IPv4 subnets in your browser. Enter an IP with a CIDR prefix or netmask to get network, broadcast, host range and wildcard mask, then split into subnets. Free.",
  category: "network-tools",
  icon: "globe",
  keywords: [
    "ip subnet calculator",
    "subnet calculator",
    "cidr calculator",
    "ipv4 subnet calculator",
    "subnet mask calculator",
    "wildcard mask calculator",
    "cidr to ip range",
    "how many hosts in a /24",
    "split subnet calculator",
    "network address calculator",
  ],
  intro:
    "An IP subnet calculator turns an address and a prefix such as 192.168.1.10/24 into everything you need to plan a network: the network address, broadcast address, subnet mask, wildcard mask and the first and last usable host. Type an IPv4 address with a CIDR prefix or a netmask, and this free tool shows the full breakdown in your browser, including a binary view. You can also split a subnet into smaller ones and export the list.",
  howTo: [
    "Type an IPv4 address with a prefix, like 192.168.1.10/24, or with a netmask, like 192.168.1.10 255.255.255.0.",
    "Tap a prefix chip such as /26 or /30 to change the size of the subnet without retyping the address.",
    "Read the network, broadcast, mask, wildcard and host range. Copy any single value with its own Copy button.",
    "To split the network, choose a longer prefix in the splitter. Each subnet gets its own Copy and Use buttons.",
    "Copy the report or JSON, or download a TXT, a subnet CSV, or the full list of usable addresses.",
  ],
  sections: [
    {
      heading: "What a subnet calculator works out",
      paragraphs: [
        "An IPv4 address has 32 bits. The prefix length, written after a slash, says how many of those bits identify the network. The remaining bits identify hosts inside it. A /24 keeps 24 bits for the network and leaves 8 for hosts, which gives 256 addresses. The subnet mask is the same idea written as four numbers: /24 is 255.255.255.0.",
        "From the address and the prefix, the calculator finds the network address (all host bits set to zero), the broadcast address (all host bits set to one), and the usable range in between. The wildcard mask is the inverse of the subnet mask, and it is the form many router access lists expect.",
      ],
    },
    {
      heading: "Why usable hosts are two fewer than the total",
      paragraphs: [
        "In a normal subnet the first address names the network and the last one is the broadcast address, so neither can be given to a device. That is why a /24 has 256 addresses but only 254 usable hosts, and a /30 has 4 addresses and 2 usable ones.",
        "Two prefixes are special. A /31 has two addresses and is used on point-to-point links under RFC 3021, with no network or broadcast address. A /32 is a single address, often used for a host route or a loopback. The tool labels both clearly. Some cloud providers also reserve extra addresses in every subnet, so check your provider's rules before sizing a network.",
      ],
    },
    {
      heading: "Plan and split a network",
      paragraphs: [
        "The Hosts needed helper picks the smallest prefix that fits a number of devices. If you need 50 hosts it suggests /26, which holds 62. The splitter then divides a larger block into equal smaller ones, for example a /24 into four /26 subnets, and shows the host range and broadcast address of each.",
        "You can copy the split table into a spreadsheet, or download it as a CSV for a design document or change request. For subnets up to a /16, you can also download every usable address as a plain text list.",
      ],
    },
    {
      heading: "Limits and privacy",
      paragraphs: [
        "This calculator covers IPv4 only. IPv6 addresses are not supported. The address type label covers the common reserved ranges such as private, loopback, link-local, documentation and multicast, but it is not a full registry lookup. The class label is shown only for reference, because modern networks use CIDR rather than classes. All calculations run in your browser, and nothing you type is uploaded.",
      ],
    },
  ],
  faqs: [
    {
      q: "How many usable hosts are in a /24?",
      a: "A /24 has 256 addresses in total and 254 usable hosts. The first address is the network address and the last is the broadcast address.",
    },
    {
      q: "What is the difference between a subnet mask and a wildcard mask?",
      a: "A wildcard mask is the inverse of the subnet mask. For 255.255.255.0 the wildcard mask is 0.0.0.255. Many router and firewall access lists use the wildcard form.",
    },
    {
      q: "What is a /31 subnet?",
      a: "A /31 has only two addresses and is used for point-to-point links under RFC 3021. In that case both addresses are usable, and there is no separate network or broadcast address.",
    },
    {
      q: "Can I enter a netmask instead of a prefix?",
      a: "Yes. Type the address followed by a space or a slash and the netmask, such as 192.168.1.10 255.255.255.0. A netmask must be a block of ones followed by zeros, so values like 255.0.255.0 are rejected with an error.",
    },
    {
      q: "Does this tool support IPv6?",
      a: "No. It handles IPv4 only. If you enter an IPv6 address, the tool shows a clear message instead of a wrong result.",
    },
    {
      q: "Is my data sent to a server?",
      a: "No. Every calculation runs in your browser. Only your last input is saved on your own device, and the Reset button clears it.",
    },
  ],
  features: [
    "Network, broadcast, netmask and wildcard mask",
    "First and last usable host with usable host count",
    "CIDR prefix or dotted netmask input",
    "Binary view with network and host bits",
    "Address type for private, loopback, link-local and more",
    "Hosts needed helper that picks the smallest prefix",
    "Split a subnet into equal smaller subnets",
    "Copy any value, the report, JSON or the table",
    "Download TXT, JSON, subnet CSV and usable IP list",
    "Runs in your browser with no upload",
  ],
  schemaType: "WebApplication",
  related: ["ip-lookup", "browser-info", "url-encoder-decoder"],
  datePublished: "2026-11-27",
  dateModified: "2026-11-27",
};

export default ipSubnetCalculatorTool;
