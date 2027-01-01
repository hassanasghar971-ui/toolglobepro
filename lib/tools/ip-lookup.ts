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
  needsInternet: true,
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
  dateModified: "2026-12-31",
  related: ["ip-subnet-calculator", "ip-address-converter", "dns-lookup"],
  features: [
    "Detects public IPv4 and IPv6 addresses",
    "Shows approximate geographic location (country, region, city)",
    "Identifies Internet Service Provider (ISP) and ASN",
    "One-click copy for IP and details",
  ],
  intro:
    "Free forever and no sign-up: open the page and your public IP address appears straight away, together with the city, region, country and internet provider your connection points to. Use it to confirm that a VPN is working, to copy your IP for a firewall allow-list or a support ticket, or to see what any website can already see about your connection. Your browser asks a third-party IP lookup service for the details, and ToolGlobe does not save the result.",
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
        "An IP address itself does not reveal your home address or personal identity, but it can suggest your approximate location, though the city may be wrong. It can also show the company providing your internet connection (your ISP).",
        "Websites use this information to serve localized content, show relevant currencies, or enforce regional restrictions. If you use a VPN or a proxy, the IP address shown will belong to the VPN server rather than your physical location.",
      ],
    },
    {
      heading: "IPv4 vs. IPv6",
      paragraphs: [
        "IPv4 addresses are the familiar four-part numbers separated by dots (e.g., 203.0.113.25). IPv6 was created because IPv4 addresses were running out, and it uses hexadecimal notation separated by colons.",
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
    {
      heading: "Looking up another IP address",
      paragraphs: [
        "You can also paste an IPv4 or IPv6 address from a server log, an email header or a firewall alert. The address you enter is sent to a third-party lookup service. Treat the result as a clue about the network and approximate area, not as proof of who used the address.",
        "The page also shows details your browser reports, such as time zone, language, screen size and user agent. These are read on your device and are useful when reporting a website problem.",
      ],
    },
  ],
  faqs: [
    {
      q: "Is my IP address logged or stored?",
      a: "The lookup goes from your browser to a third-party provider, and ToolGlobe does not save the result. Like most websites, our hosting provider may log your IP address when you load a page, as described in our Privacy Policy.",
    },
    {
      q: "Why is the location showing a different city?",
      a: "IP geolocation is based on databases that estimate where an address is used. It often points to a regional network hub, which can be some distance or even a neighboring city away from your exact physical spot.",
    },
    {
      q: "Does a VPN change the result?",
      a: "Yes. With a VPN on, the address, city and provider shown belong to the VPN server, not to your home connection. That makes this page a quick way to check that your VPN is really active.",
    },
    {
      q: "Does the lookup send my IP to another service?",
      a: "Yes. To work out your location and ISP, your browser asks a third-party IP lookup service, which sees your IP address. ToolGlobe does not save the result, though our hosting provider may log your IP address when you load a page.",
    },
    {
      q: "Why do I see an address that starts with 192.168 on other pages?",
      a: "Addresses such as 192.168.x.x, 10.x.x.x and 172.16 to 172.31 are private addresses used inside a home or office network. They are not visible on the internet. This page shows your public address, the one websites actually see.",
    },
  ],
};
export default ipLookup;
