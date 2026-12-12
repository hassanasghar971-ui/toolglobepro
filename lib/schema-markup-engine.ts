export const SETTINGS_KEY = "tgp-schema-markup-settings";
export const DRAFT_KEY = "tgp-schema-markup-draft";
export const TYPE_IDS: string[] = ["faq", "article", "business", "product", "breadcrumb", "event"];
export const MAX_FAQS = 50;
export const MAX_CRUMBS = 10;
export const MAX_FIELD_CHARS = 5000;
export const MAX_DRAFT_CHARS = 400000;

export const CURRENCIES: string[] = [
  "USD", "EUR", "GBP", "PKR", "INR", "AED", "SAR", "CAD", "AUD",
  "JPY", "CNY", "TRY", "BDT", "NGN", "ZAR", "SGD", "MYR", "IDR",
];

export const OFFSETS: string[] = [
  "", "-08:00", "-07:00", "-06:00", "-05:00", "-04:00", "-03:00", "+00:00", "+01:00",
  "+02:00", "+03:00", "+03:30", "+04:00", "+04:30", "+05:00", "+05:30", "+05:45",
  "+06:00", "+07:00", "+08:00", "+09:00", "+09:30", "+10:00", "+11:00", "+12:00",
];

export interface FieldSpec {
  key: string;
  kind: string;
  need: string;
}

export interface QaRow {
  q: string;
  a: string;
}

export interface CrumbRow {
  name: string;
  url: string;
}

export interface SchemaData {
  fields: { [key: string]: string };
  faqs: QaRow[];
  crumbs: CrumbRow[];
}

export interface SchemaSettings {
  tab: string;
  pretty: boolean;
  wrap: boolean;
}

export interface Issue {
  level: string;
  code: string;
  field: string;
  row: number;
}

export interface BuildResult {
  json: string;
  code: string;
  issues: Issue[];
  errors: number;
  warnings: number;
}

interface Bag {
  [key: string]: unknown;
}

export const DEFAULT_SETTINGS: SchemaSettings = { tab: "faq", pretty: true, wrap: true };

function spec(key: string, kind: string, need: string): FieldSpec {
  return { key: key, kind: kind, need: need };
}

export const FIELD_SPECS: { [key: string]: FieldSpec[] } = {
  article: [
    spec("article.articleType", "select", "optional"),
    spec("article.headline", "text", "required"),
    spec("article.description", "area", "recommended"),
    spec("article.url", "url", "recommended"),
    spec("article.image", "url", "recommended"),
    spec("article.authorType", "select", "optional"),
    spec("article.authorName", "text", "recommended"),
    spec("article.authorUrl", "url", "optional"),
    spec("article.publisherName", "text", "optional"),
    spec("article.publisherLogo", "url", "optional"),
    spec("article.datePublished", "date", "required"),
    spec("article.dateModified", "date", "recommended"),
  ],
  business: [
    spec("business.businessType", "select", "optional"),
    spec("business.name", "text", "required"),
    spec("business.image", "url", "recommended"),
    spec("business.url", "url", "recommended"),
    spec("business.phone", "tel", "recommended"),
    spec("business.email", "email", "optional"),
    spec("business.priceRange", "text", "optional"),
    spec("business.street", "text", "recommended"),
    spec("business.city", "text", "recommended"),
    spec("business.region", "text", "optional"),
    spec("business.postalCode", "text", "optional"),
    spec("business.country", "text", "recommended"),
    spec("business.openingHours", "area", "optional"),
    spec("business.sameAs", "area", "optional"),
  ],
  product: [
    spec("product.name", "text", "required"),
    spec("product.description", "area", "recommended"),
    spec("product.image", "url", "recommended"),
    spec("product.sku", "text", "optional"),
    spec("product.brand", "text", "optional"),
    spec("product.condition", "select", "optional"),
    spec("product.price", "price", "recommended"),
    spec("product.currency", "select", "optional"),
    spec("product.availability", "select", "optional"),
    spec("product.url", "url", "optional"),
    spec("product.priceValidUntil", "date", "optional"),
    spec("product.ratingValue", "rating", "optional"),
    spec("product.ratingCount", "count", "optional"),
  ],
  event: [
    spec("event.name", "text", "required"),
    spec("event.description", "area", "recommended"),
    spec("event.image", "url", "recommended"),
    spec("event.mode", "select", "optional"),
    spec("event.status", "select", "optional"),
    spec("event.startDate", "datetime", "required"),
    spec("event.offset", "select", "optional"),
    spec("event.endDate", "datetime", "optional"),
    spec("event.locationName", "text", "optional"),
    spec("event.street", "text", "optional"),
    spec("event.city", "text", "optional"),
    spec("event.region", "text", "optional"),
    spec("event.postalCode", "text", "optional"),
    spec("event.country", "text", "optional"),
    spec("event.onlineUrl", "url", "optional"),
    spec("event.organizer", "text", "optional"),
    spec("event.price", "price", "optional"),
    spec("event.currency", "select", "optional"),
    spec("event.ticketUrl", "url", "optional"),
  ],
};

export const SELECT_OPTIONS: { [key: string]: string[] } = {
  "article.articleType": ["Article", "BlogPosting", "NewsArticle"],
  "article.authorType": ["Person", "Organization"],
  "business.businessType": [
    "LocalBusiness", "Restaurant", "Store", "ProfessionalService",
    "HealthAndBeautyBusiness", "AutoRepair", "Dentist", "RealEstateAgent",
  ],
  "product.condition": ["NewCondition", "UsedCondition", "RefurbishedCondition"],
  "product.currency": CURRENCIES,
  "product.availability": ["InStock", "OutOfStock", "PreOrder", "BackOrder", "LimitedAvailability"],
  "event.mode": ["Offline", "Online", "Mixed"],
  "event.status": ["Scheduled", "Cancelled", "Postponed"],
  "event.offset": OFFSETS,
  "event.currency": CURRENCIES,
};

export function defaultValue(key: string): string {
  const options = SELECT_OPTIONS[key];
  if (options === undefined) {
    return "";
  }
  return options[0] ?? "";
}

function blankFaqs(): QaRow[] {
  return [{ q: "", a: "" }];
}

function blankCrumbs(): CrumbRow[] {
  return [{ name: "", url: "" }, { name: "", url: "" }];
}

export function emptyData(): SchemaData {
  const fields: { [key: string]: string } = {};
  for (const id of TYPE_IDS) {
    const list = FIELD_SPECS[id] ?? [];
    for (const s of list) {
      fields[s.key] = defaultValue(s.key);
    }
  }
  return { fields: fields, faqs: blankFaqs(), crumbs: blankCrumbs() };
}

export function resetType(type: string, data: SchemaData): SchemaData {
  const fields = { ...data.fields };
  const list = FIELD_SPECS[type] ?? [];
  for (const s of list) {
    fields[s.key] = defaultValue(s.key);
  }
  return {
    fields: fields,
    faqs: type === "faq" ? blankFaqs() : data.faqs,
    crumbs: type === "breadcrumb" ? blankCrumbs() : data.crumbs,
  };
}

export function applyExample(
  type: string,
  data: SchemaData,
  examples: { [key: string]: string },
  faqs: QaRow[],
  crumbs: CrumbRow[],
): SchemaData {
  const base = resetType(type, data);
  const fields = { ...base.fields };
  const list = FIELD_SPECS[type] ?? [];
  for (const s of list) {
    const example = examples[s.key];
    if (example !== undefined) {
      fields[s.key] = example;
    }
  }
  return {
    fields: fields,
    faqs: type === "faq" ? faqs.map((r) => ({ q: r.q, a: r.a })) : base.faqs,
    crumbs: type === "breadcrumb" ? crumbs.map((r) => ({ name: r.name, url: r.url })) : base.crumbs,
  };
}

function fv(data: SchemaData, key: string): string {
  return (data.fields[key] ?? "").trim();
}

function linesOf(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter((s) => s !== "");
}

function put(bag: Bag, key: string, value: string): void {
  if (value !== "") {
    bag[key] = value;
  }
}

export function isHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    if (parsed.hostname.indexOf(".") < 1) {
      return false;
    }
    return parsed.protocol === "http:" ? true : parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function isDateText(value: string, withTime: boolean): boolean {
  const pattern = withTime ? /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/ : /^\d{4}-\d{2}-\d{2}$/;
  if (!pattern.test(value)) {
    return false;
  }
  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  const day = Number(value.slice(8, 10));
  if (year < 1000) {
    return false;
  }
  if (month < 1) {
    return false;
  }
  if (month > 12) {
    return false;
  }
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  if (day < 1) {
    return false;
  }
  if (day > lastDay) {
    return false;
  }
  if (withTime) {
    const hour = Number(value.slice(11, 13));
    const minute = Number(value.slice(14, 16));
    if (hour > 23) {
      return false;
    }
    if (minute > 59) {
      return false;
    }
  }
  return true;
}

function badCode(kind: string, value: string): string {
  if (kind === "url") {
    return isHttpUrl(value) ? "" : "badUrl";
  }
  if (kind === "email") {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? "" : "badEmail";
  }
  if (kind === "date") {
    return isDateText(value, false) ? "" : "badDate";
  }
  if (kind === "datetime") {
    return isDateText(value, true) ? "" : "badDate";
  }
  if (kind === "price") {
    return /^\d{1,12}(\.\d{1,6})?$/.test(value) ? "" : "badPrice";
  }
  if (kind === "rating") {
    const shapeOk = /^\d(\.\d{1,2})?$/.test(value);
    return shapeOk && Number(value) <= 5 ? "" : "badRating";
  }
  if (kind === "count") {
    const shapeOk = /^\d{1,9}$/.test(value);
    return shapeOk && Number(value) >= 1 ? "" : "badCount";
  }
  return "";
}

function issue(level: string, code: string, field: string, row: number): Issue {
  return { level: level, code: code, field: field, row: row };
}

function validateFaq(data: SchemaData, issues: Issue[]): void {
  let complete = 0;
  for (let i = 0; i < data.faqs.length; i += 1) {
    const row = data.faqs[i];
    if (row === undefined) {
      continue;
    }
    const q = row.q.trim();
    const a = row.a.trim();
    if (q === "" && a === "") {
      continue;
    }
    if (q === "" || a === "") {
      issues.push(issue("error", "halfRow", "", i + 1));
      continue;
    }
    complete += 1;
  }
  if (complete === 0) {
    issues.push(issue("error", "noRows", "", 0));
  }
}

function validateCrumbs(data: SchemaData, issues: Issue[]): void {
  let last = -1;
  for (let i = 0; i < data.crumbs.length; i += 1) {
    const row = data.crumbs[i];
    if (row === undefined) {
      continue;
    }
    if (row.name.trim() !== "") {
      last = i;
    } else if (row.url.trim() !== "") {
      last = i;
    }
  }
  let used = 0;
  for (let i = 0; i < data.crumbs.length; i += 1) {
    const row = data.crumbs[i];
    if (row === undefined) {
      continue;
    }
    const name = row.name.trim();
    const url = row.url.trim();
    if (name === "" && url === "") {
      continue;
    }
    used += 1;
    if (name === "") {
      issues.push(issue("error", "missingName", "", i + 1));
    }
    if (url === "") {
      if (i < last) {
        issues.push(issue("error", "missingUrl", "", i + 1));
      }
    } else if (!isHttpUrl(url)) {
      issues.push(issue("error", "badUrlRow", "", i + 1));
    }
  }
  if (used < 2) {
    issues.push(issue("error", "need2", "", 0));
  }
}

export function validate(type: string, data: SchemaData): Issue[] {
  const issues: Issue[] = [];
  if (type === "faq") {
    validateFaq(data, issues);
    return issues;
  }
  if (type === "breadcrumb") {
    validateCrumbs(data, issues);
    return issues;
  }
  const list = FIELD_SPECS[type] ?? [];
  for (const s of list) {
    const value = fv(data, s.key);
    if (value === "") {
      if (s.need === "required") {
        issues.push(issue("error", "missing", s.key, 0));
      } else if (s.need === "recommended") {
        issues.push(issue("warn", "recommended", s.key, 0));
      }
      continue;
    }
    const code = badCode(s.kind, value);
    if (code !== "") {
      issues.push(issue("error", code, s.key, 0));
    }
  }
  if (type === "article") {
    const headline = fv(data, "article.headline");
    if (headline.length > 110) {
      issues.push(issue("warn", "longHeadline", "article.headline", 0));
    }
    const published = fv(data, "article.datePublished");
    const modified = fv(data, "article.dateModified");
    if (isDateText(published, false) && isDateText(modified, false) && modified < published) {
      issues.push(issue("warn", "modifiedEarlier", "article.dateModified", 0));
    }
  }
  if (type === "business") {
    for (const line of linesOf(data.fields["business.sameAs"] ?? "")) {
      if (!isHttpUrl(line)) {
        issues.push(issue("error", "badUrl", "business.sameAs", 0));
        break;
      }
    }
  }
  if (type === "product") {
    const rating = fv(data, "product.ratingValue");
    const count = fv(data, "product.ratingCount");
    const price = fv(data, "product.price");
    if (rating !== "" && count === "") {
      issues.push(issue("warn", "needCount", "product.ratingCount", 0));
    }
    if (rating === "" && price === "") {
      issues.push(issue("warn", "noOfferOrRating", "product.price", 0));
    }
  }
  if (type === "event") {
    const mode = fv(data, "event.mode");
    const start = fv(data, "event.startDate");
    const end = fv(data, "event.endDate");
    if (start !== "" && fv(data, "event.offset") === "") {
      issues.push(issue("warn", "noOffset", "event.offset", 0));
    }
    if (isDateText(start, true) && isDateText(end, true) && end < start) {
      issues.push(issue("warn", "endBeforeStart", "event.endDate", 0));
    }
    if (mode !== "Online") {
      const noVenue = fv(data, "event.locationName") === "";
      const noStreet = fv(data, "event.street") === "";
      const noCity = fv(data, "event.city") === "";
      if (noVenue && noStreet && noCity) {
        issues.push(issue("warn", "needPlace", "event.locationName", 0));
      }
    }
    if (mode !== "Offline") {
      if (fv(data, "event.onlineUrl") === "") {
        issues.push(issue("warn", "needOnlineUrl", "event.onlineUrl", 0));
      }
    }
  }
  return issues;
}

function newSchema(typeName: string): Bag {
  return { "@context": "https://schema.org", "@type": typeName };
}

function buildFaq(data: SchemaData): Bag {
  const items: Bag[] = [];
  for (const row of data.faqs) {
    const q = row.q.trim();
    const a = row.a.trim();
    if (q !== "" && a !== "") {
      items.push({
        "@type": "Question",
        "name": q,
        "acceptedAnswer": { "@type": "Answer", "text": a },
      });
    }
  }
  const o = newSchema("FAQPage");
  o["mainEntity"] = items;
  return o;
}

function buildCrumbs(data: SchemaData): Bag {
  const items: Bag[] = [];
  let position = 0;
  for (const row of data.crumbs) {
    const name = row.name.trim();
    const url = row.url.trim();
    if (name === "") {
      continue;
    }
    position += 1;
    const item: Bag = { "@type": "ListItem", "position": position, "name": name };
    if (url !== "") {
      item["item"] = url;
    }
    items.push(item);
  }
  const o = newSchema("BreadcrumbList");
  o["itemListElement"] = items;
  return o;
}

function buildArticle(data: SchemaData): Bag {
  const o = newSchema(fv(data, "article.articleType"));
  put(o, "headline", fv(data, "article.headline"));
  put(o, "description", fv(data, "article.description"));
  const image = fv(data, "article.image");
  if (image !== "") {
    o["image"] = [image];
  }
  const url = fv(data, "article.url");
  if (url !== "") {
    o["mainEntityOfPage"] = { "@type": "WebPage", "@id": url };
  }
  const authorName = fv(data, "article.authorName");
  if (authorName !== "") {
    const author: Bag = { "@type": fv(data, "article.authorType"), "name": authorName };
    put(author, "url", fv(data, "article.authorUrl"));
    o["author"] = author;
  }
  const publisher: Bag = { "@type": "Organization" };
  put(publisher, "name", fv(data, "article.publisherName"));
  const logo = fv(data, "article.publisherLogo");
  if (logo !== "") {
    publisher["logo"] = { "@type": "ImageObject", "url": logo };
  }
  if (Object.keys(publisher).length > 1) {
    o["publisher"] = publisher;
  }
  put(o, "datePublished", fv(data, "article.datePublished"));
  put(o, "dateModified", fv(data, "article.dateModified"));
  return o;
}

function buildBusiness(data: SchemaData): Bag {
  const o = newSchema(fv(data, "business.businessType"));
  put(o, "name", fv(data, "business.name"));
  put(o, "image", fv(data, "business.image"));
  put(o, "url", fv(data, "business.url"));
  put(o, "telephone", fv(data, "business.phone"));
  put(o, "email", fv(data, "business.email"));
  put(o, "priceRange", fv(data, "business.priceRange"));
  const address: Bag = { "@type": "PostalAddress" };
  put(address, "streetAddress", fv(data, "business.street"));
  put(address, "addressLocality", fv(data, "business.city"));
  put(address, "addressRegion", fv(data, "business.region"));
  put(address, "postalCode", fv(data, "business.postalCode"));
  put(address, "addressCountry", fv(data, "business.country"));
  if (Object.keys(address).length > 1) {
    o["address"] = address;
  }
  const hours = linesOf(data.fields["business.openingHours"] ?? "");
  if (hours.length > 0) {
    o["openingHours"] = hours;
  }
  const links = linesOf(data.fields["business.sameAs"] ?? "");
  if (links.length > 0) {
    o["sameAs"] = links;
  }
  return o;
}

function buildProduct(data: SchemaData): Bag {
  const o = newSchema("Product");
  put(o, "name", fv(data, "product.name"));
  put(o, "description", fv(data, "product.description"));
  const image = fv(data, "product.image");
  if (image !== "") {
    o["image"] = [image];
  }
  put(o, "sku", fv(data, "product.sku"));
  const brand = fv(data, "product.brand");
  if (brand !== "") {
    o["brand"] = { "@type": "Brand", "name": brand };
  }
  const price = fv(data, "product.price");
  if (price !== "") {
    const offer: Bag = {
      "@type": "Offer",
      "price": price,
      "priceCurrency": fv(data, "product.currency"),
      "availability": "https://schema.org/" + fv(data, "product.availability"),
      "itemCondition": "https://schema.org/" + fv(data, "product.condition"),
    };
    put(offer, "url", fv(data, "product.url"));
    put(offer, "priceValidUntil", fv(data, "product.priceValidUntil"));
    o["offers"] = offer;
  }
  const rating = fv(data, "product.ratingValue");
  if (rating !== "") {
    const aggregate: Bag = { "@type": "AggregateRating", "ratingValue": Number(rating) };
    const count = fv(data, "product.ratingCount");
    if (count !== "") {
      aggregate["ratingCount"] = Number(count);
    }
    o["aggregateRating"] = aggregate;
  }
  return o;
}

function withOffset(value: string, offset: string): string {
  if (value === "") {
    return "";
  }
  const full = value.length === 16 ? value + ":00" : value;
  return full + offset;
}

function attendanceUrl(mode: string): string {
  if (mode === "Online") {
    return "https://schema.org/OnlineEventAttendanceMode";
  }
  if (mode === "Mixed") {
    return "https://schema.org/MixedEventAttendanceMode";
  }
  return "https://schema.org/OfflineEventAttendanceMode";
}

function eventStatusUrl(id: string): string {
  if (id === "Cancelled") {
    return "https://schema.org/EventCancelled";
  }
  if (id === "Postponed") {
    return "https://schema.org/EventPostponed";
  }
  return "https://schema.org/EventScheduled";
}

function buildEvent(data: SchemaData): Bag {
  const o = newSchema("Event");
  put(o, "name", fv(data, "event.name"));
  put(o, "description", fv(data, "event.description"));
  const image = fv(data, "event.image");
  if (image !== "") {
    o["image"] = [image];
  }
  const mode = fv(data, "event.mode");
  o["eventAttendanceMode"] = attendanceUrl(mode);
  o["eventStatus"] = eventStatusUrl(fv(data, "event.status"));
  const offset = fv(data, "event.offset");
  put(o, "startDate", withOffset(fv(data, "event.startDate"), offset));
  put(o, "endDate", withOffset(fv(data, "event.endDate"), offset));
  const locations: Bag[] = [];
  const place: Bag = { "@type": "Place" };
  put(place, "name", fv(data, "event.locationName"));
  const address: Bag = { "@type": "PostalAddress" };
  put(address, "streetAddress", fv(data, "event.street"));
  put(address, "addressLocality", fv(data, "event.city"));
  put(address, "addressRegion", fv(data, "event.region"));
  put(address, "postalCode", fv(data, "event.postalCode"));
  put(address, "addressCountry", fv(data, "event.country"));
  if (Object.keys(address).length > 1) {
    place["address"] = address;
  }
  if (mode !== "Online") {
    if (Object.keys(place).length > 1) {
      locations.push(place);
    }
  }
  const onlineUrl = fv(data, "event.onlineUrl");
  if (mode !== "Offline") {
    if (onlineUrl !== "") {
      locations.push({ "@type": "VirtualLocation", "url": onlineUrl });
    }
  }
  if (locations.length === 1) {
    o["location"] = locations[0];
  }
  if (locations.length > 1) {
    o["location"] = locations;
  }
  const organizer = fv(data, "event.organizer");
  if (organizer !== "") {
    o["organizer"] = { "@type": "Organization", "name": organizer };
  }
  const price = fv(data, "event.price");
  if (price !== "") {
    const offer: Bag = {
      "@type": "Offer",
      "price": price,
      "priceCurrency": fv(data, "event.currency"),
      "availability": "https://schema.org/InStock",
    };
    put(offer, "url", fv(data, "event.ticketUrl"));
    o["offers"] = offer;
  }
  return o;
}

function buildObject(type: string, data: SchemaData): Bag {
  if (type === "faq") {
    return buildFaq(data);
  }
  if (type === "breadcrumb") {
    return buildCrumbs(data);
  }
  if (type === "article") {
    return buildArticle(data);
  }
  if (type === "business") {
    return buildBusiness(data);
  }
  if (type === "product") {
    return buildProduct(data);
  }
  return buildEvent(data);
}

export function wrapJson(json: string): string {
  const safe = json.replace(/</g, "\\u003c");
  return '<script type="application/ld+json">\n' + safe + "\n</script>";
}

export function buildSchema(type: string, data: SchemaData, pretty: boolean, wrap: boolean): BuildResult {
  const all = validate(type, data);
  const errorList = all.filter((i) => i.level === "error");
  const warnList = all.filter((i) => i.level !== "error");
  const json = JSON.stringify(buildObject(type, data), null, pretty ? 2 : 0);
  const code = wrap ? wrapJson(json) : json;
  return {
    json: json,
    code: code,
    issues: errorList.concat(warnList),
    errors: errorList.length,
    warnings: warnList.length,
  };
}

export function isEmptyForm(type: string, data: SchemaData): boolean {
  if (type === "faq") {
    for (const row of data.faqs) {
      if (row.q.trim() !== "") {
        return false;
      }
      if (row.a.trim() !== "") {
        return false;
      }
    }
    return true;
  }
  if (type === "breadcrumb") {
    for (const row of data.crumbs) {
      if (row.name.trim() !== "") {
        return false;
      }
      if (row.url.trim() !== "") {
        return false;
      }
    }
    return true;
  }
  const list = FIELD_SPECS[type] ?? [];
  for (const s of list) {
    if (s.kind !== "select") {
      if (fv(data, s.key) !== "") {
        return false;
      }
    }
  }
  return true;
}

function prettySegment(part: string): string {
  let text = part;
  try {
    text = decodeURIComponent(part);
  } catch {
    text = part;
  }
  text = text.replace(/\.[a-z0-9]{1,5}$/i, "").replace(/[-_+]+/g, " ").trim();
  if (text === "") {
    return part;
  }
  return text
    .split(" ")
    .map((w) => (w === "" ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

export function crumbsFromUrl(text: string, homeName: string): CrumbRow[] {
  const raw = text.trim();
  if (!isHttpUrl(raw)) {
    return [];
  }
  const parsed = new URL(raw);
  const origin = parsed.origin;
  const rows: CrumbRow[] = [{ name: homeName, url: origin + "/" }];
  const parts = parsed.pathname.split("/").filter((p) => p !== "");
  let path = "";
  for (const part of parts) {
    if (rows.length >= MAX_CRUMBS) {
      break;
    }
    path += "/" + part;
    rows.push({ name: prettySegment(part), url: origin + path });
  }
  return rows;
}

export function loadSettings(): SchemaSettings {
  const base: SchemaSettings = {
    tab: DEFAULT_SETTINGS.tab,
    pretty: DEFAULT_SETTINGS.pretty,
    wrap: DEFAULT_SETTINGS.wrap,
  };
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (raw === null) {
      return base;
    }
    const parsed = JSON.parse(raw) as { [key: string]: unknown };
    const tab = parsed["tab"];
    const pretty = parsed["pretty"];
    const wrap = parsed["wrap"];
    if (typeof tab === "string" && TYPE_IDS.includes(tab)) {
      base.tab = tab;
    }
    if (typeof pretty === "boolean") {
      base.pretty = pretty;
    }
    if (typeof wrap === "boolean") {
      base.wrap = wrap;
    }
    return base;
  } catch {
    return base;
  }
}

export function saveSettings(settings: SchemaSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    return;
  }
}

export function loadDraft(): SchemaData {
  const base = emptyData();
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (raw === null) {
      return base;
    }
    const parsed = JSON.parse(raw) as { [key: string]: unknown };
    const fields = parsed["fields"];
    if (typeof fields === "object" && fields !== null) {
      const map = fields as { [key: string]: unknown };
      for (const key of Object.keys(base.fields)) {
        const value = map[key];
        if (typeof value !== "string") {
          continue;
        }
        const options = SELECT_OPTIONS[key];
        if (options !== undefined && !options.includes(value)) {
          continue;
        }
        base.fields[key] = value.slice(0, MAX_FIELD_CHARS);
      }
    }
    const faqs = parsed["faqs"];
    if (Array.isArray(faqs)) {
      const rows: QaRow[] = [];
      for (const item of faqs) {
        if (typeof item !== "object" || item === null) {
          continue;
        }
        const r = item as { [key: string]: unknown };
        const q = r["q"];
        const a = r["a"];
        rows.push({
          q: typeof q === "string" ? q.slice(0, 500) : "",
          a: typeof a === "string" ? a.slice(0, MAX_FIELD_CHARS) : "",
        });
      }
      if (rows.length > 0) {
        base.faqs = rows.slice(0, MAX_FAQS);
      }
    }
    const crumbs = parsed["crumbs"];
    if (Array.isArray(crumbs)) {
      const rows: CrumbRow[] = [];
      for (const item of crumbs) {
        if (typeof item !== "object" || item === null) {
          continue;
        }
        const r = item as { [key: string]: unknown };
        const name = r["name"];
        const url = r["url"];
        rows.push({
          name: typeof name === "string" ? name.slice(0, 300) : "",
          url: typeof url === "string" ? url.slice(0, 1000) : "",
        });
      }
      if (rows.length > 0) {
        base.crumbs = rows.slice(0, MAX_CRUMBS);
      }
    }
    return base;
  } catch {
    return base;
  }
}

export function saveDraft(data: SchemaData): void {
  try {
    const text = JSON.stringify(data);
    if (text.length > MAX_DRAFT_CHARS) {
      return;
    }
    window.localStorage.setItem(DRAFT_KEY, text);
  } catch {
    return;
  }
}
