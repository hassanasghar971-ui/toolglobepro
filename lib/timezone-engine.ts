export const MAX_ZONES = 12;
export const MAX_TITLE = 80;
export const MIN_YEAR = 1971;
export const MAX_YEAR = 2100;
export const WORK_START = 9;
export const WORK_END = 18;
export const EDGE_START = 7;
export const EDGE_END = 22;
export const SEARCH_LIMIT = 8;
export const DURATIONS = [15, 30, 45, 60, 90, 120];

export const DEFAULT_ZONES = [
  "America/New_York",
  "Europe/London",
  "Asia/Kolkata",
  "Asia/Tokyo",
];

export const POPULAR_IDS = [
  "Asia/Karachi",
  "Asia/Dubai",
  "Europe/London",
  "America/New_York",
  "America/Los_Angeles",
  "Asia/Kolkata",
  "Europe/Berlin",
  "Asia/Tokyo",
];

export type ZoneInfo = { id: string; label: string; words: string };
export type ZonePreset = { id: string; label: string; zones: string[] };
export type Parts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};
export type Slot = {
  hour: number;
  ms: number;
  score: number;
  work: number;
  level: string;
};
export type ScanRow = { zone: string; parts: string[] };

function mk(id: string, label: string, words: string): ZoneInfo {
  return { id: id, label: label, words: words };
}

export const ZONE_LIST: ZoneInfo[] = [
  mk("UTC", "UTC (GMT)", "universal coordinated gmt zulu"),
  mk("America/New_York", "New York", "usa eastern est edt"),
  mk("America/Chicago", "Chicago", "usa central cst cdt texas"),
  mk("America/Denver", "Denver", "usa mountain mst mdt"),
  mk("America/Phoenix", "Phoenix", "usa arizona"),
  mk("America/Los_Angeles", "Los Angeles", "usa pacific pst pdt california"),
  mk("America/Anchorage", "Anchorage", "usa alaska"),
  mk("Pacific/Honolulu", "Honolulu", "usa hawaii"),
  mk("America/Toronto", "Toronto", "canada eastern"),
  mk("America/Vancouver", "Vancouver", "canada pacific"),
  mk("America/Halifax", "Halifax", "canada atlantic"),
  mk("America/Mexico_City", "Mexico City", "mexico"),
  mk("America/Bogota", "Bogota", "colombia"),
  mk("America/Lima", "Lima", "peru"),
  mk("America/Santiago", "Santiago", "chile"),
  mk("America/Sao_Paulo", "Sao Paulo", "brazil"),
  mk("America/Argentina/Buenos_Aires", "Buenos Aires", "argentina"),
  mk("Europe/London", "London", "uk britain england gmt bst"),
  mk("Europe/Dublin", "Dublin", "ireland"),
  mk("Europe/Lisbon", "Lisbon", "portugal"),
  mk("Europe/Paris", "Paris", "france cet cest"),
  mk("Europe/Berlin", "Berlin", "germany cet cest"),
  mk("Europe/Madrid", "Madrid", "spain"),
  mk("Europe/Rome", "Rome", "italy"),
  mk("Europe/Amsterdam", "Amsterdam", "netherlands holland"),
  mk("Europe/Zurich", "Zurich", "switzerland"),
  mk("Europe/Stockholm", "Stockholm", "sweden"),
  mk("Europe/Warsaw", "Warsaw", "poland"),
  mk("Europe/Athens", "Athens", "greece eet"),
  mk("Europe/Istanbul", "Istanbul", "turkey"),
  mk("Europe/Moscow", "Moscow", "russia"),
  mk("Africa/Casablanca", "Casablanca", "morocco"),
  mk("Africa/Cairo", "Cairo", "egypt"),
  mk("Africa/Lagos", "Lagos", "nigeria"),
  mk("Africa/Nairobi", "Nairobi", "kenya"),
  mk("Africa/Johannesburg", "Johannesburg", "south africa"),
  mk("Asia/Jerusalem", "Jerusalem", "israel"),
  mk("Asia/Baghdad", "Baghdad", "iraq"),
  mk("Asia/Riyadh", "Riyadh", "saudi arabia"),
  mk("Asia/Kuwait", "Kuwait", "kuwait"),
  mk("Asia/Qatar", "Doha", "qatar"),
  mk("Asia/Dubai", "Dubai", "uae emirates abu dhabi"),
  mk("Asia/Tehran", "Tehran", "iran"),
  mk("Asia/Kabul", "Kabul", "afghanistan"),
  mk("Asia/Karachi", "Karachi", "pakistan lahore islamabad pkt"),
  mk("Asia/Tashkent", "Tashkent", "uzbekistan"),
  mk("Asia/Kolkata", "Mumbai / Delhi", "india kolkata ist"),
  mk("Asia/Colombo", "Colombo", "sri lanka"),
  mk("Asia/Kathmandu", "Kathmandu", "nepal"),
  mk("Asia/Dhaka", "Dhaka", "bangladesh"),
  mk("Asia/Bangkok", "Bangkok", "thailand"),
  mk("Asia/Jakarta", "Jakarta", "indonesia"),
  mk("Asia/Singapore", "Singapore", "singapore"),
  mk("Asia/Kuala_Lumpur", "Kuala Lumpur", "malaysia"),
  mk("Asia/Manila", "Manila", "philippines"),
  mk("Asia/Hong_Kong", "Hong Kong", "hong kong"),
  mk("Asia/Shanghai", "Shanghai / Beijing", "china"),
  mk("Asia/Taipei", "Taipei", "taiwan"),
  mk("Asia/Seoul", "Seoul", "korea"),
  mk("Asia/Tokyo", "Tokyo", "japan jst"),
  mk("Australia/Perth", "Perth", "australia"),
  mk("Australia/Adelaide", "Adelaide", "australia"),
  mk("Australia/Brisbane", "Brisbane", "australia"),
  mk("Australia/Sydney", "Sydney", "australia aest aedt"),
  mk("Australia/Melbourne", "Melbourne", "australia"),
  mk("Pacific/Auckland", "Auckland", "new zealand"),
  mk("Pacific/Fiji", "Fiji", "fiji"),
];

export const PRESETS: ZonePreset[] = [
  {
    id: "pk-uk-us",
    label: "Pakistan, UK, USA",
    zones: ["Asia/Karachi", "Europe/London", "America/New_York", "America/Los_Angeles"],
  },
  {
    id: "gulf",
    label: "Gulf & South Asia",
    zones: ["Asia/Dubai", "Asia/Riyadh", "Asia/Karachi", "Asia/Kolkata", "Asia/Dhaka"],
  },
  {
    id: "us",
    label: "US time zones",
    zones: ["America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles"],
  },
  {
    id: "europe",
    label: "Europe",
    zones: ["Europe/London", "Europe/Paris", "Europe/Berlin", "Europe/Athens", "Europe/Moscow"],
  },
  {
    id: "asia-pacific",
    label: "Asia-Pacific",
    zones: ["Asia/Singapore", "Asia/Hong_Kong", "Asia/Tokyo", "Australia/Sydney", "Pacific/Auckland"],
  },
  {
    id: "remote-team",
    label: "Remote team",
    zones: [
      "America/Los_Angeles",
      "America/New_York",
      "Europe/London",
      "Europe/Berlin",
      "Asia/Kolkata",
      "Asia/Singapore",
    ],
  },
];

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const FORMATTERS = new Map<string, Intl.DateTimeFormat>();

function getFormatter(zone: string) {
  const found = FORMATTERS.get(zone);
  if (found) return found;
  const made = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    hour12: false,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  });
  FORMATTERS.set(zone, made);
  return made;
}

export function isValidZone(zone: string) {
  try {
    getFormatter(zone);
    return true;
  } catch {
    return false;
  }
}

export function deviceZone() {
  try {
    const z = new Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (z && isValidZone(z)) return z;
  } catch {
    /* fall back to UTC below */
  }
  return "UTC";
}

export function zoneLabel(id: string) {
  const found = ZONE_LIST.find((z) => z.id === id);
  if (found) return found.label;
  const pieces = id.split("/");
  const last = pieces[pieces.length - 1] ?? id;
  return last.replace(/_/g, " ");
}

export function searchZones(query: string) {
  const q = query.trim().toLowerCase();
  if (q === "") {
    const popular: ZoneInfo[] = [];
    for (const id of POPULAR_IDS) {
      const found = ZONE_LIST.find((z) => z.id === id);
      if (found) popular.push(found);
    }
    return popular;
  }
  return ZONE_LIST.filter((z) =>
    (z.label + " " + z.id + " " + z.words).toLowerCase().includes(q)
  ).slice(0, SEARCH_LIMIT);
}

export function pad2(n: number) {
  return n < 10 ? "0" + n : String(n);
}

export function partsInZone(zone: string, ms: number): Parts {
  const out = { year: 1970, month: 1, day: 1, hour: 0, minute: 0, second: 0 };
  const list = getFormatter(zone).formatToParts(new Date(ms));
  for (const p of list) {
    const n = Number(p.value);
    if (p.type === "year") out.year = n;
    else if (p.type === "month") out.month = n;
    else if (p.type === "day") out.day = n;
    else if (p.type === "hour") out.hour = n;
    else if (p.type === "minute") out.minute = n;
    else if (p.type === "second") out.second = n;
  }
  if (out.hour === 24) out.hour = 0;
  return out;
}

export function offsetMinutes(zone: string, ms: number) {
  const p = partsInZone(zone, ms);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  const base = Math.floor(ms / 1000) * 1000;
  return Math.round((asUtc - base) / 60000);
}

export function wallToUtc(
  zone: string,
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number
) {
  const naive = Date.UTC(year, month - 1, day, hour, minute, 0);
  const first = naive - offsetMinutes(zone, naive) * 60000;
  return naive - offsetMinutes(zone, first) * 60000;
}

export function offsetLabel(minutes: number) {
  const sign = minutes < 0 ? "-" : "+";
  const abs = Math.abs(minutes);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return "UTC" + sign + h + (m > 0 ? ":" + pad2(m) : "");
}

export function clockText(hour: number, minute: number, h12: boolean) {
  if (!h12) return pad2(hour) + ":" + pad2(minute);
  const shown = hour % 12 === 0 ? 12 : hour % 12;
  return shown + ":" + pad2(minute) + " " + (hour < 12 ? "AM" : "PM");
}

export function timeText(p: Parts, h12: boolean) {
  return clockText(p.hour, p.minute, h12);
}

export function dateText(p: Parts) {
  const wd = new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay();
  return (WEEKDAYS[wd] ?? "") + ", " + (MONTHS[p.month - 1] ?? "") + " " + p.day;
}

export function dateValue(p: Parts) {
  return p.year + "-" + pad2(p.month) + "-" + pad2(p.day);
}

export function dayShift(zone: string, baseZone: string, ms: number) {
  const a = partsInZone(zone, ms);
  const b = partsInZone(baseZone, ms);
  const da = Date.UTC(a.year, a.month - 1, a.day);
  const db = Date.UTC(b.year, b.month - 1, b.day);
  return Math.round((da - db) / 86400000);
}

export function dayShiftText(n: number) {
  if (n === 0) return "Same day";
  if (n === 1) return "Next day";
  if (n === -1) return "Previous day";
  return n > 0 ? "+" + n + " days" : n + " days";
}

export function diffText(minutes: number) {
  if (minutes === 0) return "Same time as base";
  const abs = Math.abs(minutes);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  const span = (h > 0 ? h + " h" : "") + (h > 0 && m > 0 ? " " : "") + (m > 0 ? m + " min" : "");
  return span + (minutes > 0 ? " ahead of base" : " behind base");
}

export function dayPart(hour: number) {
  if (hour >= WORK_START && hour < WORK_END) return "work";
  if (hour >= EDGE_START && hour < WORK_START) return "edge";
  if (hour >= WORK_END && hour < EDGE_END) return "edge";
  return "night";
}

export function dayPartLabel(part: string) {
  if (part === "work") return "Work hours";
  if (part === "edge") return "Early or late";
  return "Night";
}

export function parseDateValue(value: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return null;
  const year = Number(m[1] ?? "0");
  const month = Number(m[2] ?? "0");
  const day = Number(m[3] ?? "0");
  if (year < MIN_YEAR || year > MAX_YEAR) return null;
  if (month < 1 || month > 12) return null;
  if (day < 1 || day > 31) return null;
  return { year: year, month: month, day: day };
}

export function parseTimeValue(value: string) {
  const m = /^(\d{1,2}):(\d{2})/.exec(value);
  if (!m) return null;
  const hour = Number(m[1] ?? "0");
  const minute = Number(m[2] ?? "0");
  if (hour > 23) return null;
  if (minute > 59) return null;
  return { hour: hour, minute: minute };
}

export function summaryLine(zone: string, ms: number, h12: boolean) {
  const p = partsInZone(zone, ms);
  return (
    zoneLabel(zone) +
    ": " +
    dateText(p) +
    ", " +
    timeText(p, h12) +
    " (" +
    offsetLabel(offsetMinutes(zone, ms)) +
    ")"
  );
}

export function summaryBody(zones: string[], ms: number, h12: boolean) {
  return zones.map((z) => summaryLine(z, ms, h12)).join("\n");
}

export function buildSummary(zones: string[], ms: number, h12: boolean, title: string) {
  const head = title.trim() === "" ? "Time in each city" : title.trim();
  return head + "\n" + summaryBody(zones, ms, h12);
}

export function scanDay(
  base: string,
  zones: string[],
  year: number,
  month: number,
  day: number
) {
  const rows: ScanRow[] = zones.map((z) => ({ zone: z, parts: [] as string[] }));
  const slots: Slot[] = [];
  for (let h = 0; h < 24; h++) {
    const ms = wallToUtc(base, year, month, day, h, 0);
    let score = 0;
    let work = 0;
    let allWork = true;
    let allEdge = true;
    for (let i = 0; i < zones.length; i++) {
      const zone = zones[i] ?? base;
      const part = dayPart(partsInZone(zone, ms).hour);
      const row = rows[i];
      if (row) row.parts.push(part);
      if (part === "work") {
        score += 2;
        work += 1;
      } else if (part === "edge") {
        score += 1;
        allWork = false;
      } else {
        allWork = false;
        allEdge = false;
      }
    }
    const level = allWork ? "great" : allEdge ? "ok" : "poor";
    slots.push({ hour: h, ms: ms, score: score, work: work, level: level });
  }
  return { rows: rows, slots: slots };
}

export function bestSlot(slots: Slot[], nearHour: number) {
  let best = slots[0];
  for (const s of slots) {
    if (!best) {
      best = s;
      continue;
    }
    if (s.score > best.score) {
      best = s;
    } else if (
      s.score === best.score &&
      Math.abs(s.hour - nearHour) < Math.abs(best.hour - nearHour)
    ) {
      best = s;
    }
  }
  return best;
}

function icsStamp(ms: number) {
  const d = new Date(ms);
  return (
    d.getUTCFullYear() +
    pad2(d.getUTCMonth() + 1) +
    pad2(d.getUTCDate()) +
    "T" +
    pad2(d.getUTCHours()) +
    pad2(d.getUTCMinutes()) +
    pad2(d.getUTCSeconds()) +
    "Z"
  );
}

function icsEscape(text: string) {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

function foldLine(line: string) {
  const chars = Array.from(line);
  const parts: string[] = [];
  for (let i = 0; i < chars.length; i += 60) {
    parts.push(chars.slice(i, i + 60).join(""));
  }
  return parts.length === 0 ? "" : parts.join("\r\n ");
}

export function buildIcs(
  title: string,
  ms: number,
  minutes: number,
  zones: string[],
  h12: boolean
) {
  const name = title.trim() === "" ? "Meeting" : title.trim();
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:ToolGlobePro",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    "UID:tgp-" + ms + "-" + minutes + "@toolglobepro",
    "DTSTAMP:" + icsStamp(Date.now()),
    "DTSTART:" + icsStamp(ms),
    "DTEND:" + icsStamp(ms + minutes * 60000),
    "SUMMARY:" + icsEscape(name),
    "DESCRIPTION:" + icsEscape(summaryBody(zones, ms, h12)),
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map((l) => foldLine(l)).join("\r\n") + "\r\n";
}
