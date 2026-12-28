import { chromium, devices } from "playwright";
import fs from "node:fs";

/* ---------- settings ---------- */
const OLD_HOST = "toolglobepro-ten.vercel.app";
const P = "\u007c";
const rawBase = (process.env.BASE_URL ?? "").trim();
const BASE = (rawBase === "" ? "https://toolglobepro.com" : rawBase).replace(/\/+$/, "");
const BASE_HOST = new URL(BASE).host;
const maxToolsNum = Number((process.env.MAX_TOOLS ?? "0").trim());
const MAX_TOOLS = Number.isFinite(maxToolsNum) ? maxToolsNum : 0;
const BLOCK_THIRD_PARTY = (process.env.BLOCK_THIRD_PARTY ?? "true").trim() !== "false";
const START = Date.now();
const DEADLINE = START + 40 * 60 * 1000;
const OUT = "out";
const SEV = { P1: 1, P2: 2, P3: 3 };
const SKIP_PREFIX = ["/_next/", "/icon", "/apple-icon", "/opengraph-image", "/manifest", "/pwa-icon", "/sitemap", "/robots"];
const NEVER = ["camera", "take photo", "microphone", "record", "screen", "install", "speak", "listen", "location"];
const LATE = ["reset", "clear", "delete", "remove"];

fs.mkdirSync(OUT, { recursive: true });

/* ---------- shared data ---------- */
const findings = [];
const seen = new Set();
const pageInfo = new Map();
const linkRows = [];
const renderedCounts = new Map();
const thirdParty = new Map();
const anchorMap = new Map();
const chainRows = [];
const stats = { clicks: 0, downloadsOk: 0, toolsTested: 0, pagesTested: 0, skipped: 0, sitemapUrls: 0 };

function add(sev, area, url, what, detail) {
  const d = String(detail ?? "").replace(/\s+/g, " ").slice(0, 300);
  const key = sev + area + url + what + d;
  if (seen.has(key)) return;
  seen.add(key);
  findings.push({ sev: sev, area: area, url: url, what: what, detail: d });
}
function tally(map, key) {
  map.set(key, (map.get(key) ?? 0) + 1);
}
function hostOf(u) {
  try {
    return new URL(u).host;
  } catch (e) {
    return "";
  }
}
function firstLine(e) {
  return String(e.message ?? e).split("\n")[0].slice(0, 200);
}
function short(u) {
  if (u.startsWith(BASE)) {
    const rest = u.slice(BASE.length);
    return rest === "" ? "/" : rest;
  }
  return u;
}
function normalise(href, from) {
  let u;
  try {
    u = new URL(href, from);
  } catch (e) {
    return null;
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") return null;
  return u;
}
function pathKey(u) {
  let p = u.pathname;
  if (p.length > 1 && p.endsWith("/")) p = p.slice(0, -1);
  return p;
}
function hasAny(text, list) {
  return list.some(function (w) {
    return text.includes(w);
  });
}
function stripHash(u) {
  const x = new URL(u);
  x.hash = "";
  return x.toString();
}
async function get(url) {
  try {
    const r = await fetch(url, { redirect: "manual", headers: { "user-agent": "ToolGlobeQA/1.0" } });
    const text = await r.text();
    return { status: r.status, location: r.headers.get("location") ?? "", text: text, error: "" };
  } catch (e) {
    return { status: 0, location: "", text: "", error: String(e) };
  }
}
async function pool(items, size, fn) {
  const queue = items.slice();
  const workers = [];
  for (let i = 0; i < size; i++) {
    workers.push(
      (async function () {
        while (queue.length > 0) {
          const item = queue.shift();
          if (item === undefined) continue;
          await fn(item);
        }
        return undefined;
      })()
    );
  }
  await Promise.all(workers);
}
async function chain(start) {
  const hops = [];
  let cur = start;
  for (let i = 0; i < 6; i++) {
    const r = await get(cur);
    hops.push(r.status + " " + cur);
    if (r.status >= 300 && r.status < 400 && r.location !== "") {
      cur = new URL(r.location, cur).toString();
    } else {
      return { hops: hops, final: cur, status: r.status };
    }
  }
  return { hops: hops, final: cur, status: -1 };
}

/* ---------- phase 1: sitemap, raw HTML, link graph ---------- */
async function phase1() {
  const sm = await get(BASE + "/sitemap.xml");
  if (sm.status !== 200) {
    add("P1", "sitemap", BASE + "/sitemap.xml", "Sitemap did not return 200", "status " + sm.status + " " + sm.error);
  }
  const locs = [];
  const locRe = /<loc>([^<]+)<\/loc>/g;
  let lm = locRe.exec(sm.text);
  while (lm !== null) {
    locs.push(lm[1].trim().replaceAll("&amp;", "&"));
    lm = locRe.exec(sm.text);
  }
  const sitemapSet = new Set();
  for (const loc of locs) {
    const u = normalise(loc, BASE);
    if (u === null) {
      add("P1", "sitemap", loc, "Sitemap entry is not a valid URL", "");
      continue;
    }
    if (u.host !== BASE_HOST) {
      add("P1", "sitemap", loc, "Sitemap URL is on another host", u.host);
      continue;
    }
    if (u.protocol !== "https:") add("P1", "sitemap", loc, "Sitemap URL is not https", "");
    if (u.pathname.length > 1 && u.pathname.endsWith("/")) add("P2", "sitemap", loc, "Sitemap URL has a trailing slash", "");
    sitemapSet.add(loc);
  }
  const urls = Array.from(sitemapSet);
  stats.sitemapUrls = urls.length;
  if (urls.length === 0) return urls;

  const allTargets = new Map();
  await pool(urls, 6, async function (loc) {
    const path = pathKey(new URL(loc));
    const info = { loc: loc, path: path, status: 0, out: new Set(), rawTool: 0 };
    pageInfo.set(path, info);
    const r = await get(loc);
    info.status = r.status;
    if (r.status !== 200) {
      add("P1", "sitemap", loc, "Sitemap URL does not return 200", "status " + r.status + " " + r.location);
      return;
    }
    const html = r.text;
    const oldCount = html.split(OLD_HOST).length - 1;
    if (oldCount > 0) add("P1", "migration", loc, "Old host string found in HTML source", oldCount + " times");
    const cm = /<link rel="canonical" href="([^"]+)"/.exec(html);
    if (cm === null) add("P1", "canonical", loc, "No canonical tag", "");
    else if (cm[1] !== loc) add("P1", "canonical", loc, "Canonical differs from the sitemap URL", cm[1]);
    const om = /<meta property="og:url" content="([^"]+)"/.exec(html);
    if (om !== null && om[1] !== loc) add("P2", "canonical", loc, "og:url differs from the sitemap URL", om[1]);
    const rm = /<meta name="robots" content="([^"]*)"/.exec(html);
    if (rm !== null && rm[1].includes("noindex")) add("P1", "indexing", loc, "Page has noindex", rm[1]);

    const toolTargets = new Set();
    const aRe = /<a\s([^>]*)>([\s\S]*?)<\/a>/g;
    let am = aRe.exec(html);
    while (am !== null) {
      const hm = /href="([^"]*)"/.exec(am[1]);
      if (hm !== null) {
        const href = hm[1].replaceAll("&amp;", "&");
        const skipHref = href === "" || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:") || href.startsWith("javascript:");
        const u = skipHref ? null : normalise(href, loc);
        if (u !== null) {
          const text = am[2].replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 120);
          if (u.host === OLD_HOST) {
            add("P1", "links", loc, "Internal link points to the old host", href);
          } else if (u.host === "www." + BASE_HOST) {
            add("P1", "links", loc, "Internal link points to www", href);
          } else if (u.host === BASE_HOST) {
            if (u.protocol === "http:") add("P2", "links", loc, "Internal link uses http", href);
            if (u.pathname.length > 1 && u.pathname.endsWith("/")) add("P2", "links", loc, "Internal link has a trailing slash", href);
            if (u.pathname === "/tools") add("P2", "links", loc, "Link to /tools (it redirects to /#tools)", href);
            const tp = pathKey(u);
            const isAsset = SKIP_PREFIX.some(function (s) {
              return tp.startsWith(s);
            });
            if (!isAsset && tp !== path) {
              info.out.add(tp);
              if (!allTargets.has(tp)) allTargets.set(tp, path);
              if (tp.startsWith("/tools/")) toolTargets.add(tp);
              const key = text.toLowerCase();
              if (text.length >= 4) {
                if (!anchorMap.has(key)) anchorMap.set(key, new Map());
                tally(anchorMap.get(key), tp);
              }
            }
          }
        }
      }
      am = aRe.exec(html);
    }
    info.rawTool = toolTargets.size;
  });

  /* status of every internal link target */
  await pool(Array.from(allTargets.keys()), 8, async function (tp) {
    const r = await get(BASE + tp);
    const from = allTargets.get(tp) ?? "";
    if (r.status >= 400 || r.status === 0) {
      add("P1", "links", BASE + from, "Internal link target returns an error", tp + " status " + r.status);
    } else if (r.status >= 300) {
      add("P2", "links", BASE + from, "Internal link target redirects", tp + " status " + r.status + " to " + r.location);
    } else if (!pageInfo.has(tp)) {
      add("P3", "links", BASE + from, "Linked page is not in the sitemap", tp);
    }
  });

  /* graph: inbound, depth */
  const inbound = new Map();
  for (const [p, info] of pageInfo) {
    for (const t of info.out) {
      if (!inbound.has(t)) inbound.set(t, new Set());
      inbound.get(t).add(p);
    }
  }
  const depth = new Map();
  depth.set("/", 0);
  const bq = ["/"];
  while (bq.length > 0) {
    const cur = bq.shift();
    const info = pageInfo.get(cur);
    if (info === undefined) continue;
    const d = depth.get(cur) ?? 0;
    for (const t of info.out) {
      if (!depth.has(t)) {
        depth.set(t, d + 1);
        bq.push(t);
      }
    }
  }
  for (const [p, info] of pageInfo) {
    const inSet = inbound.get(p) ?? new Set();
    let fromTools = 0;
    for (const f of inSet) {
      if (f.startsWith("/tools/")) fromTools++;
    }
    const d = depth.get(p);
    const kind = p === "/" ? "home" : p.startsWith("/tools/") ? "tool" : p.startsWith("/category/") ? "category" : "static";
    linkRows.push({
      path: p,
      kind: kind,
      status: info.status,
      inbound: inSet.size,
      inboundFromTools: fromTools,
      depth: d === undefined ? "unreachable" : d,
      outbound: info.out.size,
      rawToolLinks: info.rawTool,
      renderedToolLinks: "",
    });
    if (p === "/") continue;
    const loc = info.loc;
    if (inSet.size === 0) add("P1", "orphan", loc, "Orphan: no other sitemap page links to it (raw HTML)", "");
    else if (d === undefined) add("P1", "orphan", loc, "Not reachable from the home page by links", "");
    else if (d > 3) add("P2", "depth", loc, "Click depth is more than 3", "depth " + d);
    if (kind === "tool") {
      if (fromTools === 0 && inSet.size > 0) add("P2", "equity", loc, "No other tool links to it (not in any related block)", "inbound " + inSet.size);
      else if (inSet.size <= 2) add("P3", "equity", loc, "Weakly linked", "inbound " + inSet.size);
    }
  }
  return urls;
}

/* ---------- redirects and chains ---------- */
async function phase1b() {
  if (BASE_HOST !== "toolglobepro.com") return undefined;
  const tests = [
    ["http version of home", "http://" + BASE_HOST + "/", BASE + "/"],
    ["www to apex", "https://www." + BASE_HOST + "/tools/uuid-generator", BASE + "/tools/uuid-generator"],
    ["old host tool page", "https://" + OLD_HOST + "/tools/uuid-generator", BASE + "/tools/uuid-generator"],
    ["old host home", "https://" + OLD_HOST + "/", BASE + "/"],
    ["old host category", "https://" + OLD_HOST + "/category/math-calculators", BASE + "/category/math-calculators"],
    ["trailing slash tool", BASE + "/tools/uuid-generator/", BASE + "/tools/uuid-generator"],
    ["/tools list", BASE + "/tools", BASE + "/"],
  ];
  for (const t of tests) {
    const c = await chain(t[1]);
    const redirects = c.hops.length - 1;
    const finalUrl = stripHash(c.final);
    const ok = finalUrl === t[2] && c.status === 200 && redirects <= 1;
    chainRows.push([t[0], t[1], redirects, c.status, finalUrl, ok ? "ok" : "CHECK"]);
    if (!ok) add("P1", "redirect", t[1], "Redirect check failed: " + t[0], c.hops.join(" then ") + " expected " + t[2]);
  }
  return undefined;
}

/* ---------- phase 2: browser QA ---------- */
async function labelOf(b) {
  let t = "";
  try {
    t = (await b.innerText({ timeout: 1500 })).replace(/\s+/g, " ").trim();
  } catch (e) {
    t = "";
  }
  if (t === "") {
    try {
      t = ((await b.getAttribute("aria-label", { timeout: 1000 })) ?? "").trim();
    } catch (e) {
      t = "";
    }
  }
  return t.slice(0, 50);
}

async function testPage(context, loc, holder) {
  const u = new URL(loc);
  const path = pathKey(u);
  const isTool = path.startsWith("/tools/");
  stats.pagesTested++;
  if (isTool) stats.toolsTested++;
  const page = await context.newPage();
  holder.page = page;
  const errors = [];

  page.on("console", function (msg) {
    if (msg.type() !== "error") return;
    const src = msg.location().url ?? "";
    if (src !== "" && !src.includes(BASE_HOST)) {
      tally(thirdParty, "console " + hostOf(src));
      return;
    }
    errors.push({ kind: "console", text: msg.text().slice(0, 200) });
  });
  page.on("pageerror", function (err) {
    const stack = String(err.stack ?? err.message ?? "");
    if (stack.includes("http") && !stack.includes(BASE_HOST)) {
      tally(thirdParty, "script error " + hostOf(stack));
      return;
    }
    errors.push({ kind: "pageerror", text: String(err.message ?? err).slice(0, 200) });
  });
  page.on("requestfailed", function (req) {
    const failure = req.failure();
    const text = failure === null ? "" : failure.errorText;
    if (text.includes("ERR_ABORTED")) return;
    const h = hostOf(req.url());
    if (h !== BASE_HOST) {
      tally(thirdParty, "request " + h);
      return;
    }
    errors.push({ kind: "request", text: text + " " + req.url() });
  });
  page.on("response", function (res) {
    if (res.status() < 400) return;
    if (hostOf(res.url()) !== BASE_HOST) return;
    errors.push({ kind: "http", text: res.status() + " " + res.url() });
  });
  page.on("dialog", function (d) {
    d.dismiss().catch(function () {});
  });
  page.on("filechooser", function () {});
  page.on("popup", function (p) {
    p.close().catch(function () {});
  });

  try {
    await page.goto(loc, { waitUntil: "domcontentloaded", timeout: 45000 });
  } catch (e) {
    add("P1", "load", loc, "Page did not load", firstLine(e));
    return;
  }
  await page.waitForLoadState("load", { timeout: 15000 }).catch(function () {});

  const sel = 'section[aria-label$=" tool"]';
  if (isTool) {
    try {
      await page.waitForSelector(sel + " button", { timeout: 20000 });
    } catch (e) {
      const body = await page.locator("body").innerText().catch(function () {
        return "";
      });
      add("P1", "load", loc, body.includes("could not be loaded") ? "Tool shows 'could not be loaded'" : "Tool UI never appeared (stuck loading skeleton?)", "");
      return;
    }
  } else {
    await page.waitForTimeout(1500);
  }

  /* rendered link count */
  const rendered = await page.evaluate(function () {
    const s = new Set();
    document.querySelectorAll('a[href^="/tools/"]').forEach(function (a) {
      s.add(a.getAttribute("href"));
    });
    return s.size;
  });
  renderedCounts.set(path, rendered);

  /* horizontal overflow at 360 px */
  const overflow = await page.evaluate(function () {
    const w = window.innerWidth;
    const doc = document.documentElement;
    if (doc.scrollWidth <= w + 1) return "";
    const bad = [];
    const all = document.querySelectorAll("body *");
    for (let i = 0; i < all.length && bad.length < 3; i++) {
      const el = all[i];
      const r = el.getBoundingClientRect();
      if (r.width === 0) continue;
      if (r.right <= w + 1) continue;
      let p = el.parentElement;
      let inside = false;
      while (p !== null) {
        const ox = getComputedStyle(p).overflowX;
        if (ox === "auto") inside = true;
        if (ox === "scroll") inside = true;
        if (ox === "hidden") inside = true;
        if (inside) break;
        p = p.parentElement;
      }
      if (!inside) bad.push(el.tagName.toLowerCase() + "." + String(el.className).slice(0, 60));
    }
    return "scrollWidth " + doc.scrollWidth + " > " + w + " : " + bad.join(" ; ");
  });
  if (overflow !== "") add("P2", "layout", loc, "Horizontal page scroll at 360 px", overflow);

  for (const e of errors) {
    add(e.kind === "pageerror" ? "P1" : "P2", "load", loc, "Error while loading (" + e.kind + ")", e.text);
  }
  if (!isTool) return;

  const sec = page.locator(sel);
  const before = await sec.innerText().catch(function () {
    return "";
  });
  const ex = sec.locator("button").filter({ hasText: "Load example" }).first();
  const mark0 = errors.length;
  if ((await ex.count()) === 0) {
    add("P3", "standard", loc, "No Load example button found", "");
  } else {
    try {
      await ex.click({ timeout: 3000 });
    } catch (e) {
      add("P2", "click", loc, "Load example could not be clicked", firstLine(e));
    }
    await page.waitForTimeout(800);
    const after = await sec.innerText().catch(function () {
      return "";
    });
    if (after === before) add("P2", "output", loc, "Load example changed nothing visible (frozen output?)", "");
    for (const f of errors.slice(mark0)) add("P1", "click", loc, "Error after Load example", f.kind + ": " + f.text);
  }

  /* copy / download buttons that stay disabled after the example */
  const all0 = sec.locator("button");
  const n0 = Math.min(await all0.count(), 40);
  for (let i = 0; i < n0; i++) {
    const b = all0.nth(i);
    const label = await labelOf(b);
    const lower = label.toLowerCase();
    if (lower.includes("copy") || lower.includes("download")) {
      const en = await b.isEnabled().catch(function () {
        return true;
      });
      if (!en) add("P2", "output", loc, "Button still disabled after Load example: " + label, "check by hand");
    }
  }

  async function sweep(late) {
    const selBtn = "button, [role=tab]";
    for (let i = 0; i < 60; i++) {
      const all = sec.locator(selBtn);
      const n = await all.count();
      if (i >= n) break;
      const b = all.nth(i);
      const label = await labelOf(b);
      if (label === "") continue;
      const lower = label.toLowerCase();
      if (hasAny(lower, NEVER)) continue;
      if (hasAny(lower, LATE) !== late) continue;
      const vis = await b.isVisible().catch(function () {
        return false;
      });
      if (!vis) continue;
      const en = await b.isEnabled().catch(function () {
        return false;
      });
      if (!en) continue;
      const mark = errors.length;
      try {
        if (lower.includes("download")) {
          const waited = page
            .waitForEvent("download", { timeout: 4000 })
            .then(function (d) {
              return d.suggestedFilename();
            })
            .catch(function () {
              return "";
            });
          await b.click({ timeout: 3000 });
          const fname = await waited;
          if (fname === "") add("P2", "download", loc, "Download button produced no file", label);
          else stats.downloadsOk++;
        } else {
          await b.click({ timeout: 3000 });
          if (late && lower.includes("reset")) {
            await page.waitForTimeout(150);
            await b.click({ timeout: 3000 }).catch(function () {});
          }
        }
      } catch (e) {
        add("P2", "click", loc, "Button could not be clicked: " + label, firstLine(e));
        continue;
      }
      stats.clicks++;
      await page.waitForTimeout(300);
      for (const f of errors.slice(mark)) add("P1", "click", loc, "Error after clicking '" + label + "'", f.kind + ": " + f.text);
    }
  }
  await sweep(false);
  await sweep(true);

  if (pathKey(new URL(page.url())) !== path) add("P2", "click", loc, "Page navigated away during button clicks", page.url());
}

async function runOne(context, loc) {
  if (Date.now() > DEADLINE) {
    stats.skipped++;
    return;
  }
  const holder = { page: null };
  let th;
  const timer = new Promise(function (resolve) {
    th = setTimeout(function () {
      resolve("timeout");
    }, 90000);
  });
  const work = testPage(context, loc, holder)
    .then(function () {
      return "done";
    })
    .catch(function (e) {
      add("P1", "script", loc, "Test crashed", String(e).slice(0, 200));
      return "crashed";
    });
  const res = await Promise.race([work, timer]);
  clearTimeout(th);
  if (res === "timeout") add("P1", "freeze", loc, "Page test exceeded 90 s (frozen or very slow)", "");
  if (holder.page !== null) await holder.page.close().catch(function () {});
}

async function phase2(urls) {
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({
      ...devices["Pixel 7"],
      viewport: { width: 360, height: 740 },
      acceptDownloads: true,
      permissions: ["clipboard-read", "clipboard-write"],
    });
    if (BLOCK_THIRD_PARTY) {
      await context.route("**/*", function (route) {
        const reqUrl = route.request().url();
        const isHttp = reqUrl.startsWith("http");
        if (isHttp && hostOf(reqUrl) !== BASE_HOST) return route.abort();
        return route.continue();
      });
    }
    const others = urls.filter(function (x) {
      return !pathKey(new URL(x)).startsWith("/tools/");
    });
    let tools = urls.filter(function (x) {
      return pathKey(new URL(x)).startsWith("/tools/");
    });
    if (MAX_TOOLS > 0) tools = tools.slice(0, MAX_TOOLS);
    await pool(others.concat(tools), 3, async function (loc) {
      await runOne(context, loc);
    });
  } finally {
    await browser.close();
  }
}

/* ---------- reports ---------- */
function csvCell(v) {
  return '"' + String(v ?? "").split('"').join('""') + '"';
}
function toCsv(rows, cols) {
  const lines = [cols.join(",")];
  for (const r of rows) {
    lines.push(
      cols
        .map(function (c) {
          return csvCell(r[c]);
        })
        .join(",")
    );
  }
  return lines.join("\n");
}
function mdRow(cells) {
  return (
    P +
    " " +
    cells
      .map(function (c) {
        return String(c ?? "").split(P).join("/").replace(/\s+/g, " ");
      })
      .join(" " + P + " ") +
    " " +
    P
  );
}
function mdTable(head, rows) {
  const out = [
    mdRow(head),
    mdRow(
      head.map(function () {
        return "---";
      })
    ),
  ];
  for (const r of rows) out.push(mdRow(r));
  return out.join("\n");
}

function writeReports() {
  findings.sort(function (a, b) {
    return (SEV[a.sev] ?? 9) - (SEV[b.sev] ?? 9);
  });
  for (const r of linkRows) {
    const rc = renderedCounts.get(r.path);
    r.renderedToolLinks = rc === undefined ? "" : rc;
    if (rc !== undefined && r.kind !== "tool" && r.rawToolLinks === 0 && rc >= 3) {
      add("P2", "links", BASE + r.path, "Tool links exist only after JavaScript runs (none in raw HTML)", "raw 0, rendered " + rc);
    }
  }
  findings.sort(function (a, b) {
    return (SEV[a.sev] ?? 9) - (SEV[b.sev] ?? 9);
  });
  fs.writeFileSync(OUT + "/findings.csv", toCsv(findings, ["sev", "area", "url", "what", "detail"]));
  fs.writeFileSync(OUT + "/findings.json", JSON.stringify(findings, null, 2));
  fs.writeFileSync(OUT + "/links.csv", toCsv(linkRows, ["path", "kind", "status", "inbound", "inboundFromTools", "depth", "outbound", "rawToolLinks", "renderedToolLinks"]));

  const dupRows = [];
  for (const [text, targets] of anchorMap) {
    if (targets.size >= 2) dupRows.push({ text: text, targets: Array.from(targets.keys()).join(" ; "), count: targets.size });
  }
  dupRows.sort(function (a, b) {
    return b.count - a.count;
  });
  fs.writeFileSync(OUT + "/anchors.csv", toCsv(dupRows, ["text", "count", "targets"]));

  const c1 = findings.filter(function (f) {
    return f.sev === "P1";
  });
  const c2 = findings.filter(function (f) {
    return f.sev === "P2";
  });
  const c3 = findings.filter(function (f) {
    return f.sev === "P3";
  });
  const fRows = function (list, cap) {
    return list.slice(0, cap).map(function (f) {
      return [f.area, short(f.url), f.what, f.detail];
    });
  };
  const p3Count = new Map();
  for (const f of c3) tally(p3Count, f.area + ": " + f.what);

  const md = [];
  md.push("# Site QA report");
  md.push("Site: " + BASE + ". Sitemap URLs: " + stats.sitemapUrls + ". Pages browser-tested: " + stats.pagesTested + " (tools: " + stats.toolsTested + "). Buttons clicked: " + stats.clicks + ". Downloads seen: " + stats.downloadsOk + ". Skipped for time: " + stats.skipped + ". Third-party blocked: " + BLOCK_THIRD_PARTY + ". Minutes: " + Math.round((Date.now() - START) / 60000));
  md.push("P1: " + c1.length + "   P2: " + c2.length + "   P3: " + c3.length);
  md.push("## P1 (fix first)");
  md.push(c1.length === 0 ? "None." : mdTable(["Area", "Page", "What", "Detail"], fRows(c1, 80)));
  md.push("## P2");
  md.push(c2.length === 0 ? "None." : mdTable(["Area", "Page", "What", "Detail"], fRows(c2, 80)));
  md.push("## P3 (grouped)");
  md.push(
    p3Count.size === 0
      ? "None."
      : mdTable(
          ["Kind", "Count"],
          Array.from(p3Count.entries()).map(function (e) {
            return [e[0], e[1]];
          })
        )
  );

  md.push("## Raw HTML links to tools versus links after JavaScript");
  const hub = linkRows.filter(function (r) {
    return r.kind === "home" || r.kind === "category";
  });
  md.push(
    mdTable(
      ["Page", "Tool links in raw HTML", "Tool links after JS"],
      hub.map(function (r) {
        return [r.path, r.rawToolLinks, r.renderedToolLinks];
      })
    )
  );

  md.push("## Least-linked tools (fewest links from other tools, then fewest overall)");
  const toolRows = linkRows
    .filter(function (r) {
      return r.kind === "tool";
    })
    .sort(function (a, b) {
      return a.inboundFromTools - b.inboundFromTools !== 0 ? a.inboundFromTools - b.inboundFromTools : a.inbound - b.inbound;
    })
    .slice(0, 25);
  md.push(
    mdTable(
      ["Tool", "Inbound total", "From other tools", "Depth"],
      toolRows.map(function (r) {
        return [r.path, r.inbound, r.inboundFromTools, r.depth];
      })
    )
  );

  md.push("## Redirect checks");
  md.push(chainRows.length === 0 ? "Skipped (site is not toolglobepro.com)." : mdTable(["Test", "Start", "Redirects", "Final status", "Final URL", "Result"], chainRows));

  md.push("## Same anchor text pointing to different pages (top 20)");
  md.push(
    dupRows.length === 0
      ? "None."
      : mdTable(
          ["Anchor text", "Targets"],
          dupRows.slice(0, 20).map(function (r) {
            return [r.text, r.targets];
          })
        )
  );

  md.push("## Third-party noise (not your code)");
  const tp = Array.from(thirdParty.entries()).sort(function (a, b) {
    return b[1] - a[1];
  });
  md.push(
    tp.length === 0
      ? "None seen."
      : mdTable(
          ["Source", "Count"],
          tp.slice(0, 20).map(function (e) {
            return [e[0], e[1]];
          })
        )
  );
  md.push("Full data is in the qa-report artifact: findings.csv, findings.json, links.csv, anchors.csv.");
  const text = md.join("\n\n");
  fs.writeFileSync(OUT + "/summary.md", text);
  const sf = process.env.GITHUB_STEP_SUMMARY ?? "";
  if (sf !== "") fs.appendFileSync(sf, text.slice(0, 900000));
}

/* ---------- main ---------- */
async function main() {
  const urls = await phase1();
  await phase1b();
  if (urls.length === 0) return undefined;
  await phase2(urls);
  return undefined;
}

try {
  await main();
} catch (e) {
  add("P1", "script", BASE, "QA script crashed", String(e.stack ?? e));
}
writeReports();
process.exit(0);
