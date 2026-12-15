import { existsSync, readFileSync, readdirSync, appendFileSync } from "node:fs";

const errors = [];
const warns = [];
const read = (p) => (existsSync(p) ? readFileSync(p, "utf8") : "");
const ICONS = "search sun moon menu x chevron-down chevron-right arrow-right type code shield globe link key braces file-text upload download copy check alert mail message home sparkles zap lock clock hash refresh trash map-pin external eye trending-up info".split(" ");

const extra = read("lib/tools/extra.ts");
const map = read("components/tools/extra-tool-map.tsx");
const guides = read("lib/category-guides.ts");
if (extra === "") errors.push("lib/tools/extra.ts is missing or empty");
if (map === "") errors.push("components/tools/extra-tool-map.tsx is missing or empty");
if (guides === "") errors.push("lib/category-guides.ts is missing or empty");

const toolFiles = existsSync("lib/tools") ? readdirSync("lib/tools") : [];
const allToolsText = toolFiles
  .filter((f) => f.endsWith(".ts"))
  .map((f) => read("lib/tools/" + f))
  .join("\n");

/* 1. every dynamic import in the map must point to a real file */
for (const m of map.matchAll(/import\("\.\/(\w+)"\)/g)) {
  const comp = m[1] ?? "";
  if (comp !== "" && !existsSync("components/tools/" + comp + ".tsx")) {
    errors.push("components/tools/" + comp + ".tsx is imported in extra-tool-map.tsx but does not exist (check spelling and capital letters)");
  }
}

/* 2. every tool imported in extra.ts */
const titles = new Map();
const cats = new Map();
let checked = 0;
const imports = [...extra.matchAll(/import\s+(\w+)\s+from\s+"\.\/([\w-]+)"/g)];
for (const m of imports) {
  const name = m[1] ?? "";
  const slug = m[2] ?? "";
  if (name === "" || slug === "") continue;
  const file = "lib/tools/" + slug + ".ts";
  const src = read(file);
  if (src === "") {
    errors.push(file + " is imported in extra.ts but missing");
    continue;
  }
  checked += 1;
  const uses = (extra.match(new RegExp("\\b" + name + "\\b", "g")) ?? []).length;
  if (uses < 2) errors.push(name + " is imported in extra.ts but not added to the array");

  const grab = (key) => {
    const r = src.match(new RegExp(key + ':\\s*"([^"]*)"'));
    return r ? (r[1] ?? "") : "";
  };
  if (grab("slug") !== slug) errors.push(file + ": slug field does not match the file name");
  const title = grab("metaTitle");
  if (title === "") warns.push(file + ": no single-line metaTitle found");
  if (title.length > 44) errors.push(file + ": metaTitle is " + title.length + " chars (max 44)");
  if (title.includes(" - ")) warns.push(file + ": metaTitle contains spaced hyphen, it may be clipped to the bare tool name");
  if (title !== "") {
    if (titles.has(title)) errors.push(file + ": metaTitle duplicates " + titles.get(title));
    titles.set(title, slug);
  }
  const icon = grab("icon");
  if (!ICONS.includes(icon)) errors.push(file + ": icon '" + icon + "' is not in the allowed list");
  const cat = grab("category");
  if (cat === "") errors.push(file + ": category missing");
  cats.set(cat, (cats.get(cat) ?? 0) + 1);

  if (!map.includes('"' + slug + '":')) errors.push(slug + ": no map line in extra-tool-map.tsx");
  if (!guides.includes('slug: "' + slug + '"')) errors.push(slug + ": no guide line in lib/category-guides.ts");

  const faqs = (src.match(/\bq:\s*"/g) ?? []).length;
  if (faqs < 8 ? true : faqs > 9) warns.push(file + ": found " + faqs + " single-line FAQs (target 8 to 9)");

  const rel = src.match(/related:\s*\[([^\]]*)\]/);
  if (rel) {
    for (const r of (rel[1] ?? "").matchAll(/"([\w-]+)"/g)) {
      const s = r[1] ?? "";
      if (s !== "" && !allToolsText.includes('slug: "' + s + '"')) {
        warns.push(file + ": related slug '" + s + "' not found in lib/tools (may be dropped)");
      }
    }
  }
}

/* 3. chat-transfer damage in source files */
const scan = (dir, ext) =>
  existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(ext)).map((f) => dir + "/" + f) : [];
const files = [...scan("lib", ".ts"), ...scan("lib/tools", ".ts"), ...scan("components/tools", ".tsx")];
for (const f of files) {
  const s = read(f);
  if (s.includes("\\vert")) errors.push(f + ": contains the text \\vert (a pipe was damaged in transfer)");
  if (/^Import\s/m.test(s)) errors.push(f + ": a line starts with capital Import (auto-capitalised)");
}

const lines = [];
lines.push("Tools checked from extra.ts: " + checked);
lines.push("Per category (tools in extra.ts only): " + [...cats.entries()].map((e) => e[0] + "=" + e[1]).join(", "));
lines.push("Errors: " + errors.length + ", warnings: " + warns.length);
for (const e of errors) lines.push("ERROR: " + e);
for (const w of warns) lines.push("WARN: " + w);
const text = lines.join("\n");
console.log(text);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, text + "\n");
process.exitCode = errors.length > 0 ? 1 : 0;
