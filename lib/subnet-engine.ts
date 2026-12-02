export const SETTINGS_KEY = "tgp-subnet-settings";
export const MAX_SUBNET_ROWS = 1024;
export const MAX_SPLIT_BITS = 10;
export const MAX_LIST_ADDRESSES = 65536;
export const DEFAULT_PREFIX = 24;
export const EXAMPLE_INPUT = "192.168.1.10/24";
export const PREFIX_CHIPS = [8, 16, 24, 26, 27, 28, 29, 30, 31, 32] as const;

export type IpResult = { ok: boolean; value: number; error: string };
export type PrefixResult = { ok: boolean; prefix: number; error: string };
export type Parsed = { ok: boolean; ip: number; prefix: number; note: string; error: string };
export type Detail = { label: string; value: string };
export type SubnetInfo = {
  address: string;
  network: string;
  broadcast: string;
  netmask: string;
  wildcard: string;
  firstHost: string;
  lastHost: string;
  cidr: string;
  prefix: number;
  networkInt: number;
  firstHostInt: number;
  lastHostInt: number;
  totalAddresses: number;
  usableHosts: number;
  ipClass: string;
  kind: string;
  addressInt: number;
  addressHex: string;
  reverseDns: string;
  addressBinary: string;
  maskBinary: string;
  addrNet: string;
  addrHost: string;
  note: string;
};
export type SubnetRow = {
  index: number;
  network: string;
  cidr: string;
  firstHost: string;
  lastHost: string;
  broadcast: string;
  usable: number;
};
export type SplitResult = { rows: SubnetRow[]; error: string };
export type HostPlan = { ok: boolean; prefix: number; usable: number; error: string };

export const EMPTY_SPLIT: SplitResult = { rows: [], error: "" };
export const EMPTY_PLAN: HostPlan = { ok: false, prefix: 0, usable: 0, error: "" };

function sizeOf(prefix: number): number {
  return Math.pow(2, 32 - prefix);
}

export function prefixToMask(prefix: number): number {
  return 4294967296 - sizeOf(prefix);
}

export function usableFor(prefix: number): number {
  if (prefix >= 32) {
    return 1;
  }
  if (prefix === 31) {
    return 2;
  }
  return sizeOf(prefix) - 2;
}

function octets(v: number): number[] {
  return [
    Math.floor(v / 16777216) % 256,
    Math.floor(v / 65536) % 256,
    Math.floor(v / 256) % 256,
    v % 256,
  ];
}

export function toDotted(v: number): string {
  return octets(v).join(".");
}

export function formatNumber(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function v4(a: number, b: number, c: number, d: number): number {
  return ((a * 256 + b) * 256 + c) * 256 + d;
}

const KINDS: { start: number; bits: number; label: string }[] = [
  { start: v4(255, 255, 255, 255), bits: 32, label: "Limited broadcast address" },
  { start: v4(0, 0, 0, 0), bits: 8, label: "This network (reserved)" },
  { start: v4(10, 0, 0, 0), bits: 8, label: "Private (RFC 1918)" },
  { start: v4(100, 64, 0, 0), bits: 10, label: "Shared address space for carrier-grade NAT (RFC 6598)" },
  { start: v4(127, 0, 0, 0), bits: 8, label: "Loopback" },
  { start: v4(169, 254, 0, 0), bits: 16, label: "Link-local (APIPA)" },
  { start: v4(172, 16, 0, 0), bits: 12, label: "Private (RFC 1918)" },
  { start: v4(192, 0, 0, 0), bits: 24, label: "IETF protocol assignments (reserved)" },
  { start: v4(192, 0, 2, 0), bits: 24, label: "Documentation (TEST-NET-1)" },
  { start: v4(192, 168, 0, 0), bits: 16, label: "Private (RFC 1918)" },
  { start: v4(198, 18, 0, 0), bits: 15, label: "Network benchmarking (reserved)" },
  { start: v4(198, 51, 100, 0), bits: 24, label: "Documentation (TEST-NET-2)" },
  { start: v4(203, 0, 113, 0), bits: 24, label: "Documentation (TEST-NET-3)" },
  { start: v4(224, 0, 0, 0), bits: 4, label: "Multicast" },
  { start: v4(240, 0, 0, 0), bits: 4, label: "Reserved for future use" },
];

function kindOf(ip: number): string {
  for (const k of KINDS) {
    if (ip >= k.start && ip < k.start + sizeOf(k.bits)) {
      return k.label;
    }
  }
  return "Public internet address";
}

function classOf(first: number): string {
  if (first < 128) {
    return "Class A";
  }
  if (first < 192) {
    return "Class B";
  }
  if (first < 224) {
    return "Class C";
  }
  if (first < 240) {
    return "Class D (multicast)";
  }
  return "Class E (reserved)";
}

function bad(error: string): IpResult {
  return { ok: false, value: 0, error };
}

export function parseIPv4(text: string): IpResult {
  const t = text.trim();
  if (t.includes(":")) {
    return bad("IPv6 is not supported. Enter an IPv4 address like 192.168.1.10.");
  }
  const parts = t.split(".");
  if (parts.length !== 4) {
    return bad("An IPv4 address has 4 numbers separated by dots, like 192.168.1.10.");
  }
  let value = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) {
      return bad("Each part of the address must be a number from 0 to 255.");
    }
    if (part.length > 1 && part.startsWith("0")) {
      return bad("Leading zeros are not allowed, because 010 can mean octal in some tools.");
    }
    const n = Number(part);
    if (n > 255) {
      return bad("Each part of the address must be between 0 and 255.");
    }
    value = value * 256 + n;
  }
  return { ok: true, value, error: "" };
}

function parsePrefixPart(text: string): PrefixResult {
  const t = text.trim();
  if (/^\d{1,2}$/.test(t)) {
    const n = Number(t);
    if (n <= 32) {
      return { ok: true, prefix: n, error: "" };
    }
    return { ok: false, prefix: 0, error: "The prefix must be between 0 and 32." };
  }
  if (t.includes(".")) {
    const m = parseIPv4(t);
    if (!m.ok) {
      return { ok: false, prefix: 0, error: "The netmask is not valid. Example: 255.255.255.0." };
    }
    for (let p = 0; p <= 32; p += 1) {
      if (prefixToMask(p) === m.value) {
        return { ok: true, prefix: p, error: "" };
      }
    }
    return {
      ok: false,
      prefix: 0,
      error: "This netmask is not valid. A netmask is a block of 1s followed by 0s, like 255.255.255.0.",
    };
  }
  return { ok: false, prefix: 0, error: "Write the prefix as /24 or as a netmask like 255.255.255.0." };
}

function failParsed(error: string): Parsed {
  return { ok: false, ip: 0, prefix: DEFAULT_PREFIX, note: "", error };
}

export function parseInput(text: string): Parsed {
  const t = text.trim().replace(/\s*\/\s*/g, "/");
  if (t === "") {
    return failParsed("");
  }
  let ipText = t;
  let prefixText = "";
  let hasPrefix = false;
  const slash = t.indexOf("/");
  if (slash >= 0) {
    ipText = t.slice(0, slash);
    prefixText = t.slice(slash + 1);
    hasPrefix = true;
  } else {
    const bits = t.split(/\s+/);
    if (bits.length === 2) {
      ipText = bits[0] ?? "";
      prefixText = bits[1] ?? "";
      hasPrefix = true;
    } else if (bits.length > 2) {
      return failParsed("Enter one address and one prefix, like 192.168.1.10/24.");
    }
  }
  const ip = parseIPv4(ipText);
  if (!ip.ok) {
    return failParsed(ip.error);
  }
  if (!hasPrefix) {
    return {
      ok: true,
      ip: ip.value,
      prefix: DEFAULT_PREFIX,
      note: "No prefix was given, so /24 is used.",
      error: "",
    };
  }
  const pre = parsePrefixPart(prefixText);
  if (!pre.ok) {
    return failParsed(pre.error);
  }
  return { ok: true, ip: ip.value, prefix: pre.prefix, note: "", error: "" };
}

export function withPrefix(text: string, prefix: number): string {
  const m = /^\s*(\d{1,3}(?:\.\d{1,3}){3})/.exec(text);
  const base = m ? (m[1] ?? "192.168.1.0") : "192.168.1.0";
  return base + "/" + prefix;
}

function toBits(v: number): string {
  return v.toString(2).padStart(32, "0");
}

function groupBits(bits: string, from: number, to: number): string {
  let out = "";
  for (let i = from; i < to; i += 1) {
    if (i > 0 && i % 8 === 0) {
      out += ".";
    }
    out += bits.charAt(i);
  }
  return out;
}

function firstLast(net: number, prefix: number): number[] {
  const broadcast = net + sizeOf(prefix) - 1;
  if (prefix === 32) {
    return [net, net];
  }
  if (prefix === 31) {
    return [net, broadcast];
  }
  return [net + 1, broadcast - 1];
}

export function buildInfo(p: Parsed): SubnetInfo {
  const size = sizeOf(p.prefix);
  const network = Math.floor(p.ip / size) * size;
  const broadcast = network + size - 1;
  const range = firstLast(network, p.prefix);
  const first = range[0] ?? network;
  const last = range[1] ?? broadcast;
  const notes: string[] = [];
  if (p.note !== "") {
    notes.push(p.note);
  }
  if (p.prefix === 32) {
    notes.push("A /32 is a single address, often used for a host route.");
  }
  if (p.prefix === 31) {
    notes.push(
      "A /31 has two addresses and is used for point-to-point links (RFC 3021). It has no network or broadcast address.",
    );
  }
  const addrBits = toBits(p.ip);
  const maskValue = prefixToMask(p.prefix);
  const maskBits = toBits(maskValue);
  const first8 = octets(p.ip)[0] ?? 0;
  return {
    address: toDotted(p.ip),
    network: toDotted(network),
    broadcast: toDotted(broadcast),
    netmask: toDotted(maskValue),
    wildcard: toDotted(size - 1),
    firstHost: toDotted(first),
    lastHost: toDotted(last),
    cidr: toDotted(network) + "/" + p.prefix,
    prefix: p.prefix,
    networkInt: network,
    firstHostInt: first,
    lastHostInt: last,
    totalAddresses: size,
    usableHosts: usableFor(p.prefix),
    ipClass: classOf(first8),
    kind: kindOf(p.ip),
    addressInt: p.ip,
    addressHex: "0x" + p.ip.toString(16).toUpperCase().padStart(8, "0"),
    reverseDns: octets(p.ip).slice().reverse().join(".") + ".in-addr.arpa",
    addressBinary: groupBits(addrBits, 0, 32),
    maskBinary: groupBits(maskBits, 0, 32),
    addrNet: groupBits(addrBits, 0, p.prefix),
    addrHost: groupBits(addrBits, p.prefix, 32),
    note: notes.join(" "),
  };
}

export function detailRows(i: SubnetInfo): Detail[] {
  return [
    { label: "IP address", value: i.address },
    { label: "CIDR notation", value: i.cidr },
    { label: "Network address", value: i.network },
    { label: "Broadcast address", value: i.broadcast },
    { label: "Subnet mask", value: i.netmask },
    { label: "Wildcard mask", value: i.wildcard },
    { label: "First usable host", value: i.firstHost },
    { label: "Last usable host", value: i.lastHost },
    { label: "Total addresses", value: formatNumber(i.totalAddresses) },
    { label: "Usable hosts", value: formatNumber(i.usableHosts) },
    { label: "IP class (legacy)", value: i.ipClass },
    { label: "Address type", value: i.kind },
    { label: "Integer value", value: String(i.addressInt) },
    { label: "Hex value", value: i.addressHex },
    { label: "Reverse DNS name", value: i.reverseDns },
  ];
}

export function toReport(i: SubnetInfo): string {
  const lines = ["IPv4 subnet report", ""];
  for (const d of detailRows(i)) {
    lines.push(d.label + ": " + d.value);
  }
  lines.push("");
  lines.push("Binary address: " + i.addressBinary);
  lines.push("Binary mask:    " + i.maskBinary);
  if (i.note !== "") {
    lines.push("");
    lines.push("Note: " + i.note);
  }
  return lines.join("\n");
}

export function toTsv(i: SubnetInfo): string {
  return detailRows(i)
    .map((d) => d.label + "\t" + d.value)
    .join("\n");
}

export function toJson(i: SubnetInfo): string {
  return JSON.stringify(
    {
      ip: i.address,
      cidr: i.cidr,
      prefixLength: i.prefix,
      network: i.network,
      broadcast: i.broadcast,
      netmask: i.netmask,
      wildcard: i.wildcard,
      firstUsableHost: i.firstHost,
      lastUsableHost: i.lastHost,
      totalAddresses: i.totalAddresses,
      usableHosts: i.usableHosts,
      ipClass: i.ipClass,
      addressType: i.kind,
    },
    null,
    2,
  );
}

export function listAddresses(i: SubnetInfo): string {
  if (i.usableHosts > MAX_LIST_ADDRESSES) {
    return "";
  }
  const out: string[] = [];
  for (let v = i.firstHostInt; v <= i.lastHostInt; v += 1) {
    out.push(toDotted(v));
  }
  return out.join("\n");
}

export function splitOptions(i: SubnetInfo): number[] {
  const out: number[] = [];
  const top = Math.min(32, i.prefix + MAX_SPLIT_BITS);
  for (let p = i.prefix + 1; p <= top; p += 1) {
    out.push(p);
  }
  return out;
}

function makeRow(net: number, prefix: number, index: number): SubnetRow {
  const range = firstLast(net, prefix);
  const broadcast = net + sizeOf(prefix) - 1;
  return {
    index,
    network: toDotted(net),
    cidr: toDotted(net) + "/" + prefix,
    firstHost: toDotted(range[0] ?? net),
    lastHost: toDotted(range[1] ?? broadcast),
    broadcast: toDotted(broadcast),
    usable: usableFor(prefix),
  };
}

export function splitSubnet(i: SubnetInfo, newPrefix: number): SplitResult {
  if (newPrefix <= i.prefix) {
    return { rows: [], error: "Choose a prefix longer than /" + i.prefix + "." };
  }
  if (newPrefix > 32) {
    return { rows: [], error: "The longest possible prefix is /32." };
  }
  if (newPrefix - i.prefix > MAX_SPLIT_BITS) {
    return { rows: [], error: "That would create more than " + MAX_SUBNET_ROWS + " subnets." };
  }
  const count = Math.pow(2, newPrefix - i.prefix);
  const size = sizeOf(newPrefix);
  const rows: SubnetRow[] = [];
  for (let n = 0; n < count; n += 1) {
    rows.push(makeRow(i.networkInt + n * size, newPrefix, n + 1));
  }
  return { rows, error: "" };
}

export function prefixForHosts(n: number): HostPlan {
  if (!(n >= 1)) {
    return { ok: false, prefix: 0, usable: 0, error: "Enter a number of hosts, 1 or more." };
  }
  if (n > 4294967294) {
    return { ok: false, prefix: 0, usable: 0, error: "That is more hosts than IPv4 can hold in one subnet." };
  }
  let bits = 2;
  while (bits < 32 && Math.pow(2, bits) - 2 < n) {
    bits += 1;
  }
  const prefix = 32 - bits;
  return { ok: true, prefix, usable: usableFor(prefix), error: "" };
}

function tsvCell(value: string): string {
  return value.replace(/[\t\r\n]+/g, " ");
}

function csvCell(value: string): string {
  return /[",\r\n]/.test(value) ? '"' + value.replace(/"/g, '""') + '"' : value;
}

const SPLIT_HEADER = [
  "Subnet",
  "Network",
  "CIDR",
  "First usable",
  "Last usable",
  "Broadcast",
  "Usable hosts",
];

function splitCells(r: SubnetRow): string[] {
  return [
    String(r.index),
    r.network,
    r.cidr,
    r.firstHost,
    r.lastHost,
    r.broadcast,
    String(r.usable),
  ];
}

export function toSplitTsv(rows: SubnetRow[]): string {
  const lines = [SPLIT_HEADER.join("\t")];
  for (const r of rows) {
    lines.push(splitCells(r).map(tsvCell).join("\t"));
  }
  return lines.join("\n");
}

export function toSplitCsv(rows: SubnetRow[]): string {
  const lines = [SPLIT_HEADER.map(csvCell).join(",")];
  for (const r of rows) {
    lines.push(splitCells(r).map(csvCell).join(","));
  }
  return lines.join("\r\n");
}
