export const SETTINGS_KEY = "tgp-youtube-seo-settings";
export const MAX_TOPIC = 80;
export const MAX_EXTRAS = 300;
export const MAX_CHANNEL = 60;
export const MAX_CHECK = 150;
export const TITLE_GOOD = 60;
export const TITLE_MAX = 100;
export const TAGS_MAX = 500;
export const TAG_LONGEST = 60;
export const DESC_MAX = 5000;
export const TITLES_PER_ROUND = 8;
export const MAX_EXTRA_ITEMS = 8;
export const KIND_IDS: string[] = ["howto", "explainer", "review", "list", "compare", "vlog", "general"];
export const TAB_IDS: string[] = ["titles", "description", "tags", "check"];
export const CHECK_IDS: string[] = ["length", "minLength", "keyword", "number", "power", "shouting", "punctuation"];

const NUMBERS: number[] = [5, 7, 10, 3, 9, 12];
const SMALL_WORDS: string[] = ["a", "an", "the", "and", "or", "of", "to", "in", "on", "for", "with", "vs", "at", "by"];
const POWER_WORDS: string[] = [
  "best", "easy", "easiest", "fast", "faster", "simple", "free", "secret", "mistakes", "truth",
  "worth", "ultimate", "complete", "guide", "tips", "proven", "beginner", "beginners",
  "step by step", "honest", "review", "explained", "new", "top", "ranked", "avoid",
];

const TITLE_TEMPLATES: { [key: string]: string[] } = {
  howto: [
    "How to {K}: Step by Step for Beginners",
    "How to {K} in {y} (Easy Guide)",
    "How to {K} Fast: {n} Simple Steps",
    "The Easiest Way to {K} in {y}",
    "How to {K} Like a Pro",
    "{n} Tips to {K} Faster",
    "Stop Making These {n} Mistakes When You {K}",
    "How to {K}: Everything You Need to Know",
    "Want to {K}? Watch This First",
    "{K} Made Simple: How to Start Today",
  ],
  explainer: [
    "{K} Explained Simply",
    "What Is {K}? A Clear Beginner's Guide",
    "{K} Explained in {n} Minutes",
    "Everything You Need to Know About {K}",
    "{K}: What Nobody Tells You",
    "{K} in {y}: What Has Changed",
    "How {K} Really Works",
    "{n} Things to Know About {K}",
    "The Truth About {K}",
    "{K} for Beginners: Start Here",
  ],
  review: [
    "{K} Review: Is It Worth It in {y}?",
    "{K} Honest Review After {n} Weeks",
    "{K}: Pros, Cons and My Verdict",
    "Should You Buy {K}? My Honest Opinion",
    "{K} Review: What I Liked and What I Did Not",
    "I Used {K} for {n} Days: Here Is the Truth",
    "{K} Review (Is It Really Good?)",
    "{K}: Worth the Money?",
    "{K} Full Review and Buying Guide",
    "Before You Buy {K}, Watch This",
  ],
  list: [
    "Top {n} {K} You Need to Try",
    "{n} Best {K} in {y}",
    "Best {K} in {y} (Ranked)",
    "{n} {K} That Are Actually Worth It",
    "{n} {K} Most People Miss",
    "Top {n} {K} for Beginners",
    "The {n} Best {K} I Have Ever Used",
    "{n} Underrated {K} You Should Know",
    "{K}: My Top {n} Picks",
    "Ranking the Best {K} (Honest List)",
  ],
  compare: [
    "{K}: Which Is Better?",
    "{K} Compared: Which One Should You Choose?",
    "{K} in {y}: Full Comparison",
    "{K}: Key Differences Explained",
    "{K}: I Tested Both",
    "{K}: The Winner Surprised Me",
    "{K} (Honest Side-by-Side Test)",
    "{K}: Which Is Worth Your Money?",
    "{K} Comparison for Beginners",
    "Before You Choose: {K}",
  ],
  vlog: [
    "{K} (Full Vlog)",
    "A Day With Me: {K}",
    "{K}: Come Along With Me",
    "{K} Vlog: What Really Happened",
    "My {K} Experience",
    "{K}: Behind the Scenes",
    "Spending {n} Days on {K}",
    "{K} in {y}: My Honest Story",
    "I Did Not Expect This at {K}",
    "{K}: A Little Story",
  ],
  general: [
    "{K}: Everything You Need to Know",
    "{K} in {y}: The Complete Guide",
    "{K} Tips That Actually Work",
    "{n} {K} Tips for Beginners",
    "{K} Made Easy",
    "The Truth About {K}",
    "{K}: Start Here",
    "Watch This Before You Try {K}",
    "Common {K} Mistakes to Avoid",
    "{K}: What I Wish I Knew Sooner",
  ],
};

const SHARED_TITLES: string[] = [
  "{K}: {n} Things I Wish I Knew Earlier",
  "{K} (Quick Guide for {y})",
  "{K}: Do This Before You Start",
  "{K}: The Simple Version",
];

const TAG_VARIANTS: { [key: string]: string[] } = {
  howto: ["how to {k}", "{k} step by step", "{k} for beginners", "{k} tutorial", "{k} {y}", "{k} tips", "easy way to {k}"],
  explainer: ["what is {k}", "{k} explained", "{k} for beginners", "how {k} works", "{k} {y}", "{k} guide"],
  review: ["{k} review", "{k} honest review", "is {k} worth it", "{k} pros and cons", "{k} {y}", "should i buy {k}"],
  list: ["best {k}", "top {k}", "{k} {y}", "best {k} for beginners", "{k} list", "{k} ranked"],
  compare: ["{k} comparison", "which is better {k}", "{k} differences", "{k} {y}", "{k} side by side"],
  vlog: ["{k} vlog", "{k} daily vlog", "{k} experience", "{k} {y}", "my {k}"],
  general: ["{k} tips", "{k} guide", "{k} for beginners", "{k} {y}", "best {k}", "{k} explained"],
};

const HOOKS: { [key: string]: string } = {
  howto: "In this video you will see how to {k}, step by step.",
  explainer: "A clear, simple explanation of {k}: what it is, how it works and why it matters.",
  review: "My honest review of {k}: what I liked, what I did not like and who it is for.",
  list: "A ranked list of {k}, with a short reason for every pick.",
  compare: "{k}, compared side by side so you can choose with confidence.",
  vlog: "Come along with me for {k}.",
  general: "Everything you need to know about {k}, in one video.",
};

export interface Settings {
  kind: string;
  topic: string;
  extras: string;
  channel: string;
  withYear: boolean;
  chapters: boolean;
  links: boolean;
  subscribe: boolean;
}

export interface CheckItem {
  id: string;
  state: string;
}

export interface DescOptions {
  kind: string;
  keyword: string;
  extras: string[];
  channel: string;
  chapters: boolean;
  links: boolean;
  subscribe: boolean;
  hashtags: string[];
}

export function defaultSettings(): Settings {
  return {
    kind: "howto",
    topic: "",
    extras: "",
    channel: "",
    withYear: true,
    chapters: true,
    links: true,
    subscribe: true,
  };
}

export function cleanText(input: string): string {
  return String(input ?? "").replace(/\s+/g, " ").trim();
}

export function cleanTopic(input: string): string {
  return cleanText(String(input ?? "").replace(/[{}]/g, ""));
}

export function titleCase(input: string): string {
  const words = cleanText(input).split(" ");
  const out: string[] = [];
  for (let i = 0; i < words.length; i += 1) {
    const w = words[i] ?? "";
    if (w === "") {
      continue;
    }
    const lower = w.toLowerCase();
    const innerUpper = w.slice(1) !== w.slice(1).toLowerCase();
    if (innerUpper) {
      out.push(w);
    } else if (i > 0 && SMALL_WORDS.includes(lower)) {
      out.push(lower);
    } else {
      out.push(w.charAt(0).toUpperCase() + w.slice(1));
    }
  }
  return out.join(" ");
}

export function parseExtras(text: string, topic: string): string[] {
  const out: string[] = [];
  const seen: string[] = [];
  const skip = cleanTopic(topic).toLowerCase();
  const parts = String(text ?? "").split(/[,;\n\u060c]+/);
  for (let i = 0; i < parts.length && out.length < MAX_EXTRA_ITEMS; i += 1) {
    const item = cleanTopic(parts[i] ?? "").slice(0, 50);
    const key = item.toLowerCase();
    if (item === "") {
      continue;
    }
    if (key === skip) {
      continue;
    }
    if (seen.includes(key)) {
      continue;
    }
    seen.push(key);
    out.push(item);
  }
  return out;
}

function fillTitle(template: string, keyword: string, year: number, n: number): string {
  return template
    .split("{K}")
    .join(titleCase(keyword))
    .split("{k}")
    .join(keyword)
    .split("{y}")
    .join(String(year))
    .split("{n}")
    .join(String(n));
}

export function templatePool(kind: string, withYear: boolean): string[] {
  const own = TITLE_TEMPLATES[kind] ?? TITLE_TEMPLATES["general"] ?? [];
  const all = own.concat(SHARED_TITLES);
  return withYear ? all : all.filter((t) => t.indexOf("{y}") < 0);
}

export function buildTitles(kind: string, keyword: string, withYear: boolean, year: number, round: number): string[] {
  const k = cleanTopic(keyword);
  if (k === "") {
    return [];
  }
  const pool = templatePool(kind, withYear);
  if (pool.length === 0) {
    return [];
  }
  const want = Math.min(TITLES_PER_ROUND, pool.length);
  const start = (((round * TITLES_PER_ROUND) % pool.length) + pool.length) % pool.length;
  const out: string[] = [];
  const seen: string[] = [];
  for (let i = 0; i < pool.length && out.length < want; i += 1) {
    const idx = (start + i) % pool.length;
    const title = fillTitle(pool[idx] ?? "", k, year, NUMBERS[idx % NUMBERS.length] ?? 5);
    const key = title.toLowerCase();
    if (seen.includes(key)) {
      continue;
    }
    seen.push(key);
    out.push(title);
  }
  return out;
}

function isWordChar(ch: string): boolean {
  const c = ch.charCodeAt(0);
  if (c >= 55296 && c <= 57343) {
    return false;
  }
  if (c >= 48 && c <= 57) {
    return true;
  }
  if (c >= 65 && c <= 90) {
    return true;
  }
  if (c >= 97 && c <= 122) {
    return true;
  }
  if (c > 191 && !(c >= 8192 && c <= 8303)) {
    return true;
  }
  return false;
}

export function hashtagFor(text: string): string {
  const lower = cleanText(text).toLowerCase();
  let word = "";
  for (let i = 0; i < lower.length; i += 1) {
    const ch = lower.charAt(i);
    if (isWordChar(ch)) {
      word += ch;
    }
  }
  if (word === "") {
    return "";
  }
  if (word.length > 40) {
    return "";
  }
  return "#" + word;
}

export function buildHashtags(keyword: string, extras: string[]): string[] {
  const out: string[] = [];
  const sources = [cleanTopic(keyword)].concat(extras);
  for (let i = 0; i < sources.length && out.length < 5; i += 1) {
    const tag = hashtagFor(sources[i] ?? "");
    if (tag !== "" && !out.includes(tag)) {
      out.push(tag);
    }
  }
  return out;
}

export function buildTags(kind: string, keyword: string, extras: string[], withYear: boolean, year: number): string[] {
  const k = cleanTopic(keyword).toLowerCase();
  if (k === "") {
    return [];
  }
  const list: string[] = [];
  const add = (raw: string): void => {
    const t = cleanText(raw).toLowerCase();
    if (t === "") {
      return;
    }
    if (t.length > TAG_LONGEST) {
      return;
    }
    if (list.includes(t)) {
      return;
    }
    list.push(t);
  };
  add(k);
  for (let i = 0; i < extras.length; i += 1) {
    add(extras[i] ?? "");
  }
  const variants = TAG_VARIANTS[kind] ?? TAG_VARIANTS["general"] ?? [];
  for (let i = 0; i < variants.length; i += 1) {
    const v = variants[i] ?? "";
    if (!withYear && v.indexOf("{y}") >= 0) {
      continue;
    }
    add(v.split("{k}").join(k).split("{y}").join(String(year)));
  }
  for (let i = 0; i < extras.length && i < 3; i += 1) {
    add(k + " " + (extras[i] ?? "").toLowerCase());
  }
  return list;
}

export function tagChars(list: string[]): number {
  if (list.length === 0) {
    return 0;
  }
  let total = list.length - 1;
  for (let i = 0; i < list.length; i += 1) {
    total += (list[i] ?? "").length;
  }
  return total;
}

export function fitTags(list: string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < list.length; i += 1) {
    const t = list[i] ?? "";
    if (tagChars(out.concat([t])) <= TAGS_MAX) {
      out.push(t);
    }
  }
  return out;
}

function joinList(items: string[]): string {
  if (items.length === 0) {
    return "";
  }
  if (items.length === 1) {
    return items[0] ?? "";
  }
  const head = items.slice(0, items.length - 1).join(", ");
  return head + " and " + (items[items.length - 1] ?? "");
}

export function buildDescription(o: DescOptions): string {
  const k = cleanTopic(o.keyword);
  if (k === "") {
    return "";
  }
  const lines: string[] = [];
  const hook = HOOKS[o.kind] ?? HOOKS["general"] ?? "";
  lines.push(hook.split("{k}").join(k));
  if (o.extras.length > 0) {
    lines.push("We also cover " + joinList(o.extras.slice(0, 4)) + ".");
  }
  if (o.subscribe) {
    const channel = cleanText(o.channel);
    lines.push("");
    lines.push(
      channel === ""
        ? "If this video helped you, like it and subscribe for more."
        : "If this video helped you, like it and subscribe to " + channel + " for more.",
    );
  }
  if (o.chapters) {
    lines.push("");
    lines.push("Chapters:");
    lines.push("00:00 Intro");
    lines.push("00:30 Part 1");
    lines.push("02:00 Part 2");
    lines.push("04:00 Part 3");
    lines.push("06:00 Final thoughts");
  }
  if (o.links) {
    lines.push("");
    lines.push("Links:");
    lines.push("Website: [add your link]");
    lines.push("Instagram: [add your link]");
    lines.push("Business enquiries: [add your email]");
  }
  if (o.hashtags.length > 0) {
    lines.push("");
    lines.push(o.hashtags.slice(0, 3).join(" "));
  }
  return lines.join("\n");
}

export function descPreview(text: string): string {
  if (text.length <= 150) {
    return text;
  }
  return text.slice(0, 150) + "...";
}

function countOf(text: string, mark: string): number {
  return text.split(mark).length - 1;
}

export function checkTitle(title: string, keyword: string): CheckItem[] {
  const t = cleanText(title);
  const lower = t.toLowerCase();
  const kw = cleanTopic(keyword).toLowerCase();
  const items: CheckItem[] = [];
  items.push({ id: "length", state: t.length > 0 && t.length <= TITLE_GOOD ? "pass" : "fail" });
  items.push({ id: "minLength", state: t.length >= 20 ? "pass" : "fail" });
  if (kw === "") {
    items.push({ id: "keyword", state: "skip" });
  } else {
    const at = lower.indexOf(kw);
    items.push({ id: "keyword", state: at >= 0 && at <= 40 ? "pass" : "fail" });
  }
  items.push({ id: "number", state: /[0-9]/.test(t) ? "pass" : "fail" });
  const padded = " " + lower.replace(/[^a-z0-9' ]+/g, " ").replace(/ +/g, " ") + " ";
  let power = false;
  for (let i = 0; i < POWER_WORDS.length; i += 1) {
    if (padded.includes(" " + (POWER_WORDS[i] ?? "") + " ")) {
      power = true;
    }
  }
  items.push({ id: "power", state: power ? "pass" : "fail" });
  let upper = 0;
  let low = 0;
  for (let i = 0; i < t.length; i += 1) {
    const c = t.charAt(i);
    if (c >= "A" && c <= "Z") {
      upper += 1;
    } else if (c >= "a" && c <= "z") {
      low += 1;
    }
  }
  const shouting = upper + low > 8 && upper / (upper + low) > 0.6;
  items.push({ id: "shouting", state: shouting ? "fail" : "pass" });
  const loud = countOf(t, "!") > 1 || countOf(t, "?") > 1;
  items.push({ id: "punctuation", state: loud ? "fail" : "pass" });
  return items;
}

export function scoreChecks(items: CheckItem[]): { pass: number; total: number } {
  let pass = 0;
  let total = 0;
  for (let i = 0; i < items.length; i += 1) {
    const s = items[i]?.state ?? "skip";
    if (s === "skip") {
      continue;
    }
    total += 1;
    if (s === "pass") {
      pass += 1;
    }
  }
  return { pass: pass, total: total };
}

export function pickSettings(raw: unknown): Settings {
  const d = defaultSettings();
  if (typeof raw !== "object") {
    return d;
  }
  if (raw === null) {
    return d;
  }
  const o = raw as { [key: string]: unknown };
  const kind = o["kind"];
  const topic = o["topic"];
  const extras = o["extras"];
  const channel = o["channel"];
  const withYear = o["withYear"];
  const chapters = o["chapters"];
  const links = o["links"];
  const subscribe = o["subscribe"];
  return {
    kind: typeof kind === "string" && KIND_IDS.includes(kind) ? kind : d.kind,
    topic: typeof topic === "string" ? topic.slice(0, MAX_TOPIC) : d.topic,
    extras: typeof extras === "string" ? extras.slice(0, MAX_EXTRAS) : d.extras,
    channel: typeof channel === "string" ? channel.slice(0, MAX_CHANNEL) : d.channel,
    withYear: typeof withYear === "boolean" ? withYear : d.withYear,
    chapters: typeof chapters === "boolean" ? chapters : d.chapters,
    links: typeof links === "boolean" ? links : d.links,
    subscribe: typeof subscribe === "boolean" ? subscribe : d.subscribe,
  };
}

export function loadSettings(): Settings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (raw === null) {
      return defaultSettings();
    }
    return pickSettings(JSON.parse(raw));
  } catch {
    return defaultSettings();
  }
}

export function saveSettings(s: Settings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    return;
  }
}
