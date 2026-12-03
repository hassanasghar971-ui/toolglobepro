export const ipLookup = {
  slug: "ip-lookup",
  name: "My IP Address & Location Finder",
  h1: "What Is My IP Address? Free IP & Location Finder",
  tagline: "Instantly check your public IPv4/IPv6 address, ISP, region and coordinates",
  metaTitle: "What Is My IP Address? Free Online Lookup",
  metaDescription:
    "Free online IP lookup, no sign-up needed. See your public IP address, city, region, country and ISP in one click, then copy it instantly.",
  category: "network-tools",
  icon: "globe",
  keywords: [
    "what is my ip",
    "what is my ip address",
    "ip address lookup",
    "ip location finder",
    "my ip details",
    "find my ip address",
    "check vpn ip",
    "geolocation lookup",
  ],
  schemaType: "WebApplication",
  datePublished: "2025-11-01",
  dateModified: "2026-11-27",
  related: ["ip-subnet-calculator", "browser-info", "password-generator"],
  features: [
    "Detects public IPv4 and IPv6 addresses",
    "Shows approximate geographic location (country, region, city)",
    "Identifies Internet Service Provider (ISP) and ASN",
    "One-click copy for IP and details",
  ],
  intro:
    "Free forever and no sign-up: open the page and your public IP address appears straight away, together with the city, region, country and internet provider your connection points to. Use it to confirm that a VPN is working, to copy your IP for a firewall allow-list or a support ticket, or to see what any website can already see about your connection. Your browser asks a public IP lookup service for the details, and ToolGlobe does not store them.",
  howTo: [
    "Open this page. Your public IP details load automatically, so there is no button to press.",
    "Read your IPv4 or IPv6 address, country, region, city and ISP name.",
    "Click the copy button to save your IP address or the full details to your clipboard.",
    "Using a VPN? Check once with the VPN off and once with it on, and confirm the address and city change.",
  ],
  sections: [
    {
      heading: "What does your IP address reveal?",
      paragraphs: [
        "An IP address itself does not reveal your home address or personal identity, but it does show your approximate geographic location down to the city level, as well as the company providing your internet connection (your ISP).",
        "Websites use this information to serve localized content, show relevant currencies, or enforce regional restrictions. If you use a VPN or a proxy, the IP address shown will belong to the VPN server rather than your physical location.",
      ],
    },
    {
      heading: "IPv4 vs. IPv6",
      paragraphs: [
        "IPv4 addresses are the familiar four-part numbers separated by dots (e.g., 192.168.1.1, though public ones look different). Because the world ran out of unique IPv4 addresses, IPv6 was introduced using hexadecimal notation separated by colons.",
        "Both versions work seamlessly with this tool, depending on what your network provider assigns to your current session.",
      ],
    },
    {
      heading: "When an IP lookup is useful",
      paragraphs: [
        "The quickest way to test a VPN is to load this page with the VPN off, note the address and city, then turn the VPN on and reload. The IP and location should change to the VPN server's. If they still show your real provider, the VPN may not be connected or may be leaking traffic.",
        "Hosting panels, firewalls and some APIs ask for your public IP so they can add it to an allow-list. Copy it here instead of typing it by hand. Home connections often receive a new address from time to time, so an address you allow-listed last month may no longer be yours.",
      ],
    },
  ],
  faqs: [
    {
      q: "Is my IP address logged or stored?",
      a: "No. The lookup request goes directly to a secure provider to fetch your connection details for you, and we do not store, log, or track your IP address on any server.",
    },
    {
      q: "Why is the location showing a different city?",
      a: "IP geolocation is based on databases maintained by ISPs and registries. It points to the nearest regional routing hub, which can sometimes be a few miles or even a neighboring city away from your exact physical spot.",
    },
    {
      q: "Does a VPN change the result?",
      a: "Yes. With a VPN on, the address, city and provider shown belong to the VPN server, not to your home connection. That makes this page a quick way to check that your VPN is really active.",
    },
    {
      q: "Does the lookup send my IP to another service?",
      a: "To work out your location and ISP, the page asks a third-party IP lookup service. That service sees your IP address, exactly as every website you visit does. ToolGlobe itself does not store or log it.",
    },
    {
      q: "Why do I see an address that starts with 192.168 on other pages?",
      a: "Addresses such as 192.168.x.x, 10.x.x.x and 172.16 to 172.31 are private addresses used inside a home or office network. They are not visible on the internet. This page shows your public address, the one websites actually see.",
    },
  ],
};

export default ipLookup;
