// File path: lib/ip-address-converter-text.ts (verify exact path in your repo)
/* All user-facing strings. */

function plural(n: number, one: string, many: string): string {
  return n === 1 ? one : many;
}

export const T = {
  tabsLabel: "Choose a mode",
  tabs: { one: "One address", many: "Many at once", ranges: "Special ranges" } as Record<string, string>,
  oneLabel: "IP address",
  onePlaceholder: "192.168.1.1 or 2001:db8::1",
  oneHint:
    "Dotted IPv4, a plain number like 3232235777, hex like 0xC0A80101, 32 binary digits, or IPv6. Square brackets and a % zone name are fine.",
  manyLabel: "Addresses, one per line",
  manyPlaceholder: "192.168.1.1\n8.8.8.8\n2001:db8::1",
  manyHint: function (max: number): string {
    return "Commas and semicolons also separate addresses. The first " + String(max) + " are read.";
  },
  loadExample: "Load example",
  paste: "Paste",
  clear: "Clear",
  copy: "Copy",
  copied: "Copied",
  copyColumn: "Copy column",
  downloadCsv: "Download CSV",
  undo: "Undo",
  reset: "Reset",
  resetAgain: "Tap again to reset",
  copyRowLabel: function (label: string): string {
    return "Copy " + label;
  },
  optionsTitle: "Options",
  upperLabel: "Capital letters in hex and IPv6",
  colTitle: "Value to show and copy",
  cols: {
    standard: "Standard",
    number: "Number",
    hex: "Hex",
    binary: "Binary",
    full: "IPv6 expanded",
    reverse: "Reverse DNS",
    kind: "Kind",
  } as Record<string, string>,
  colHint:
    "Binary applies to IPv4 only and Expanded to IPv6 only. Addresses without that value are skipped when copying.",
  filterTitle: "Show",
  filters: {
    all: "All",
    problems: "Problems only",
    public: "Public only",
    notpublic: "Not public only",
  } as Record<string, string>,
  resultTitle: "Result",
  oneEmpty: "Type or paste an address above, or tap Load example. The result appears here.",
  manyEmpty: "Paste a list above, or tap Load example. The results appear here.",
  noMatch: "Nothing matches this filter.",
  calcError:
    "Something went wrong while reading this. Clear the box and try again, or tap Load example.",
  publicVerdict:
    "Not in any reserved range, so it looks like an ordinary public address. That says nothing about who owns it or whether it answers.",
  notPublicVerdict: "This is not an ordinary public internet address.",
  zoneNote: function (z: string): string {
    return "The zone name after % (" + z + ") was ignored.";
  },
  formLabels: {
    dotted: "Read as: dotted IPv4",
    integer: "Read as: one decimal number (IPv4)",
    hex: "Read as: hex number (IPv4)",
    binary: "Read as: 32 binary digits (IPv4)",
    ipv6: "Read as: IPv6",
    ipv6int: "Read as: one decimal number (IPv6)",
    ipv6hex: "Read as: hex number (IPv6)",
  } as Record<string, string>,
  rowLabels: {
    dotted: "Dotted decimal",
    short: "Shortest IPv6 form",
    full: "Full IPv6 form",
    number: "Single number (decimal)",
    hex: "Hex number",
    binary: "Binary",
    mapped: "As an IPv6 address",
    mixed: "IPv6 with dotted ending",
    embedded: "IPv4 inside it",
    reverse: "Reverse DNS name",
    class: "Old class letter",
  } as Record<string, string>,
  kinds: {
    unspecified: "Unspecified address",
    thisNetwork: "This network (starts with 0)",
    private: "Private network address",
    cgnat: "Shared carrier address (CGNAT)",
    loopback: "Loopback (this device)",
    linkLocal: "Link-local (same network segment only)",
    protocol: "Reserved for protocol use",
    documentation: "Documentation example address",
    benchmarking: "Network testing range",
    multicast: "Multicast (group address)",
    reserved: "Reserved for future use",
    broadcast: "Limited broadcast",
    public: "Public address",
    mapped: "IPv4 inside an IPv6 address",
    nat64: "IPv4 translated for IPv6 (NAT64)",
    discard: "Discard-only range",
    teredo: "Teredo tunnel address",
    sixToFour: "6to4 tunnel address",
    ula: "Private network address (IPv6 unique local)",
  } as Record<string, string>,
  kindNotes: {
    unspecified: "Means no address yet. Programs use it as a placeholder, never as a real destination.",
    thisNetwork: "Only valid as a source while a device is still getting its address.",
    private: "Used inside homes, offices and clouds. Routers do not pass it onto the public internet.",
    cgnat: "Used by some internet providers between you and the wider internet. Not the same as a home private address.",
    loopback: "Always points back to the same device. Traffic never leaves it.",
    linkLocal: "Self-assigned and only works on the same cable or Wi-Fi network. Often seen when DHCP fails.",
    protocol: "Set aside for technical protocol use.",
    documentation: "Reserved for examples in guides and manuals. It should never appear on a real network.",
    benchmarking: "Set aside for lab testing of network equipment.",
    multicast: "Sends to a group of listeners instead of one device.",
    reserved: "Held back for future use. Not for ordinary traffic.",
    broadcast: "Sends to every device on the local network.",
    public: "No reserved range matches it.",
    mapped: "A way to write an IPv4 address inside the IPv6 format.",
    nat64: "Used by gateways that let IPv6-only networks reach IPv4 sites.",
    discard: "Traffic sent here is meant to be dropped.",
    teredo: "An older tunnel method that carries IPv6 over IPv4.",
    sixToFour: "An older tunnel method that builds an IPv6 address from an IPv4 one.",
    ula: "The IPv6 counterpart of private addresses. Not routed on the public internet.",
  } as Record<string, string>,
  problems: {
    empty: "Type or paste an address to see it converted.",
    failed: "Something went wrong while reading this. Clear the box and try again.",
    long: "That is too long to be an address. Check that you pasted only one address.",
    port: "This has a port number at the end. Remove the colon and the port, then try again.",
    cidr: "This looks like a range with a slash. This page reads single addresses, so remove the slash and the number after it.",
    v4parts: "An IPv4 address has four numbers separated by dots, like 192.168.1.1.",
    v4empty: "One of the four numbers is missing. Check for two dots in a row.",
    v4chars: "A dotted IPv4 address may only contain digits and dots.",
    v4zero:
      "A number starts with a zero, like 010. Some programs read that as octal, so this page refuses it. Remove the extra zero.",
    v4range: "Each of the four numbers must be from 0 to 255.",
    v6zone: "There is a % sign but no zone name after it. Remove the % or add the name.",
    v6tail: "The dotted ending of this IPv6 address is not a valid IPv4 address.",
    v6dots: "An IPv6 address may use the double colon (::) only once.",
    v6chars: "An IPv6 address may only contain 0 to 9, a to f and colons.",
    v6empty: "There is an empty group between single colons. Check for a stray colon at the start or end.",
    v6group: "Each IPv6 group has at most four hex digits.",
    v6count: "An IPv6 address has eight groups, or fewer if it uses the double colon (::) once.",
    v6big: "That number is too big for an IPv6 address.",
    unknown:
      "This does not look like an IP address. Domain names are not looked up. Try dotted IPv4, a plain number, 0x hex, or IPv6.",
  } as Record<string, string>,
  manySummary: function (total: number, ok: number, bad: number, v4: number, v6: number, pub: number): string {
    return (
      String(total) +
      " " +
      plural(total, "address", "addresses") +
      ": " +
      String(ok) +
      " converted (" +
      String(v4) +
      " IPv4, " +
      String(v6) +
      " IPv6, " +
      String(pub) +
      " public), " +
      String(bad) +
      " cannot be read."
    );
  },
  showingCap: function (shown: number, total: number): string {
    return "Showing the first " + String(shown) + " of " + String(total) + ". Copy and Download include all of them.";
  },
  tooMany: function (n: number): string {
    return "Only the first " + String(n) + " addresses were read. Split the rest into another batch.";
  },
  tooLong: function (n: number): string {
    return "The box holds up to " + String(n) + " characters. The rest was cut off.";
  },
  headEmpty: "Type or paste an address",
  headBad: "This cannot be read as an address",
  headOne: function (kind: string, main: string): string {
    return main + ": " + kind;
  },
  headMany: function (total: number, ok: number, bad: number): string {
    return String(total) + " " + plural(total, "address", "addresses") + ": " + String(ok) + " converted, " + String(bad) + " cannot be read";
  },
  headRanges: "Special address ranges",
  rangesIntro:
    "These are the main blocks that are set aside and are not ordinary public addresses. It is a short list of the ones people ask about most, not the full registry.",
  v4Title: "IPv4 blocks",
  v6Title: "IPv6 blocks",
  rangesTextTitle: "Special address ranges",
  exampleLoaded: "Example loaded.",
  pasted: "Pasted.",
  pasteEmpty: "The clipboard is empty.",
  pasteFailed: "Paste is blocked here. Long-press the box and choose Paste instead.",
  movedToMany: "Several addresses found. Moved to Many at once.",
  cleared: "Cleared.",
  undone: "Undone.",
  nothingToUndo: "Nothing to undo.",
  nothingToCopy: "There is nothing to copy yet.",
  copyFailed: "Copy is blocked here. Long-press the value and choose Copy.",
  resetArmed: "Tap Reset again within 5 seconds to clear everything.",
  resetDone: "Everything was reset.",
  csvDone: function (n: number): string {
    return "CSV with " + String(n) + " " + plural(n, "row", "rows") + " downloaded.";
  },
  csvName: "ip-addresses.csv",
  csvHeads: {
    input: "Input",
    standard: "Standard",
    number: "Number",
    hex: "Hex",
    binary: "Binary",
    full: "IPv6 expanded",
    reverse: "Reverse DNS",
    kind: "Kind",
    problem: "Problem",
  } as Record<string, string>,
  dash: "-",
  savedAt: function (t: string): string {
    return "Options saved in this browser at " + t;
  },
  limitsTitle: "What this tool can do, and its limits",
  canDo: [
    "Writes one IPv4 or IPv6 address as dotted decimal, one number, hex, binary, shortest and full IPv6, and a reverse DNS name.",
    "Reads an address written any of those ways, including IPv4 inside IPv6.",
    "Tells you which reserved block an address falls in, such as private, loopback or link-local.",
    "Converts a list of up to 2000 addresses and downloads a CSV.",
  ],
  limits: [
    "The kind comes from a fixed list of reserved blocks built into this page. It does not say who owns an address, where it is, or whether it answers.",
    "Public here only means that no reserved block matches. It is not a safety or reputation check.",
    "Ports and ranges with a slash (like 10.0.0.0/8) are not accepted. Remove them first.",
    "Numbers like 010.0.0.1 with a leading zero are refused, because some programs read them as octal.",
    "A plain number above 4294967295 is read as an IPv6 number.",
    "The reverse DNS name is only the name that would be asked for. Nothing is looked up.",
    "Binary is shown for IPv4 only. IPv6 is shown in hex and as one number.",
    "Spreadsheets may round very long numbers. Import the number column of a CSV as text to keep every digit.",
  ],
  privacy:
    "Everything is worked out in this browser. Nothing you type is sent anywhere or saved. Only your option choices are kept on this device.",
};
