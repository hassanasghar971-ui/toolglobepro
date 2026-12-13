export const SETTINGS_KEY = "tgp-xml-tools-settings";
export const MAX_CHARS = 5000000;
export const MAX_DEPTH = 500;
export const LIVE_LIMIT = 150000;
export const TAB_IDS: string[] = ["toJson", "format", "toXml"];
export const INDENT_IDS: string[] = ["2", "4", "tab", "min"];
export const PREFIX_IDS: string[] = ["@", "_"];

export const EXAMPLE_XML: string = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<library name="City Library" open="true">',
  "  <!-- Two sample books -->",
  '  <book id="b1" year="2019">',
  "    <title>Learning XML</title>",
  "    <author>Mina Shah</author>",
  '    <price currency="USD">29.99</price>',
  "  </book>",
  '  <book id="b2" year="2021">',
  "    <title>Data on the Web</title>",
  "    <author>Omar Raza</author>",
  "    <author>Sara Khan</author>",
  '    <price currency="USD">34.50</price>',
  "  </book>",
  "</library>",
].join("\n");

export const EXAMPLE_JSON: string = [
  "{",
  '  "order": {',
  '    "@id": "A-1001",',
  '    "customer": "Mina Shah",',
  '    "paid": true,',
  '    "items": {',
  '      "item": [',
  '        { "@sku": "P1", "#text": "Pen" },',
  '        { "@sku": "P2", "#text": "Notebook" }',
  "      ]",
  "    },",
  '    "note": null',
  "  }",
  "}",
].join("\n");

export interface Settings {
  tab: string;
  indent: string;
  prefix: string;
  parseValues: boolean;
  keepAttrs: boolean;
  removeComments: boolean;
  selfClose: boolean;
  declaration: boolean;
  rootName: string;
}

export interface Form extends Settings {
  input: string;
}

export interface Counter {
  elements: number;
  attributes: number;
  depth: number;
  comments: number;
}

export interface RunResult {
  problem: string;
  detail: string;
  line: number;
  column: number;
  output: string;
  elements: number;
  attributes: number;
  depth: number;
  comments: number;
  outChars: number;
  outLines: number;
}

interface Prep {
  src: string;
  skippedLines: number;
  skippedColumns: number;
}

interface Parsed {
  doc: Document;
  ok: boolean;
  message: string;
  line: number;
  column: number;
}

interface Ctx {
  unit: string;
  removeComments: boolean;
  selfClose: boolean;
  counter: Counter;
}

interface Emit {
  lines: string[];
  unit: string;
  prefix: string;
  counter: Counter;
}

export function defaultSettings(): Settings {
  return {
    tab: "toJson",
    indent: "2",
    prefix: "@",
    parseValues: true,
    keepAttrs: true,
    removeComments: false,
    selfClose: true,
    declaration: false,
    rootName: "root",
  };
}

export function defaultForm(): Form {
  return { ...defaultSettings(), input: "" };
}

export function pickSettings(f: Form): Settings {
  return {
    tab: f.tab,
    indent: f.indent,
    prefix: f.prefix,
    parseValues: f.parseValues,
    keepAttrs: f.keepAttrs,
    removeComments: f.removeComments,
    selfClose: f.selfClose,
    declaration: f.declaration,
    rootName: f.rootName,
  };
}

function pickText(value: unknown, allowed: string[], fallback: string): string {
  return typeof value === "string" && allowed.includes(value) ? value : fallback;
}

function pickBool(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

export function loadSettings(): Settings {
  const base = defaultSettings();
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (raw === null) {
      return base;
    }
    const data = JSON.parse(raw) as { [key: string]: unknown };
    const rootValue = data["rootName"];
    return {
      tab: pickText(data["tab"], TAB_IDS, base.tab),
      indent: pickText(data["indent"], INDENT_IDS, base.indent),
      prefix: pickText(data["prefix"], PREFIX_IDS, base.prefix),
      parseValues: pickBool(data["parseValues"], base.parseValues),
      keepAttrs: pickBool(data["keepAttrs"], base.keepAttrs),
      removeComments: pickBool(data["removeComments"], base.removeComments),
      selfClose: pickBool(data["selfClose"], base.selfClose),
      declaration: pickBool(data["declaration"], base.declaration),
      rootName: typeof rootValue === "string" ? rootValue.slice(0, 60) : base.rootName,
    };
  } catch {
    return base;
  }
}

export function saveSettings(s: Settings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    return;
  }
}

export function clearSettings(): void {
  try {
    window.localStorage.removeItem(SETTINGS_KEY);
  } catch {
    return;
  }
}

export function guessKind(input: string): string {
  const first = input.replace(/^\s+/, "").charAt(0);
  if (first === "<") {
    return "xml";
  }
  if (first === "{") {
    return "json";
  }
  if (first === "[") {
    return "json";
  }
  return "";
}

function newCounter(): Counter {
  return { elements: 0, attributes: 0, depth: 0, comments: 0 };
}

export function emptyResult(problem: string, detail?: string): RunResult {
  return {
    problem,
    detail: detail ?? "",
    line: 0,
    column: 0,
    output: "",
    elements: 0,
    attributes: 0,
    depth: 0,
    comments: 0,
    outChars: 0,
    outLines: 0,
  };
}

function failure(problem: string, detail: string, line: number, column: number): RunResult {
  const result = emptyResult(problem, detail);
  result.line = line;
  result.column = column;
  return result;
}

function finish(output: string, c: Counter): RunResult {
  return {
    problem: "",
    detail: "",
    line: 0,
    column: 0,
    output,
    elements: c.elements,
    attributes: c.attributes,
    depth: c.depth,
    comments: c.comments,
    outChars: output.length,
    outLines: output === "" ? 0 : output.split("\n").length,
  };
}

function unitOf(indent: string): string {
  if (indent === "2") {
    return "  ";
  }
  if (indent === "4") {
    return "    ";
  }
  if (indent === "tab") {
    return "\t";
  }
  return "";
}

function escapeText(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function escapeAttr(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/"/g, "&quot;")
    .replace(/\n/g, "&#10;")
    .replace(/\r/g, "&#13;")
    .replace(/\t/g, "&#9;");
}

function setKey(target: { [key: string]: unknown }, key: string, value: unknown): void {
  Object.defineProperty(target, key, {
    value,
    enumerable: true,
    writable: true,
    configurable: true,
  });
}

function parseXml(prep: Prep): Parsed {
  const doc = new DOMParser().parseFromString(prep.src, "application/xml");
  const errors = doc.getElementsByTagName("parsererror");
  if (errors.length === 0) {
    return { doc, ok: true, message: "", line: 0, column: 0 };
  }
  const first = errors.item(0);
  const raw = first === null ? "" : (first.textContent ?? "");
  const cleaned = raw
    .replace("This page contains the following errors:", " ")
    .replace("Below is a rendering of the page up to the first error.", " ")
    .replace(/\s+/g, " ")
    .trim();
  let line = 0;
  let column = 0;
  const chrome = /line\s+(\d+)\s+at\s+column\s+(\d+)/i.exec(cleaned);
  const firefox = /Line Number\s+(\d+),\s*Column\s+(\d+)/i.exec(cleaned);
  const hit = chrome ?? firefox;
  if (hit !== null) {
    line = Number(hit[1] ?? "0");
    column = Number(hit[2] ?? "0");
  }
  if (line > 0) {
    if (line === 1) {
      column += prep.skippedColumns;
    }
    line += prep.skippedLines;
  }
  const message = cleaned
    .replace(/error on line\s+\d+\s+at\s+column\s+\d+:?/i, "")
    .replace(/Location:.*$/i, "")
    .trim()
    .slice(0, 220);
  return { doc, ok: false, message, line, column };
}

function attrsOf(el: Element): string {
  let out = "";
  for (const a of Array.from(el.attributes)) {
    out += " " + a.name + '="' + escapeAttr(a.value) + '"';
  }
  return out;
}

function piText(node: Node): string {
  const pi = node as ProcessingInstruction;
  return "<?" + pi.target + (pi.data === "" ? "" : " " + pi.data) + "?>";
}

function doctypeText(node: Node): string {
  try {
    return new XMLSerializer().serializeToString(node);
  } catch {
    return "<!DOCTYPE " + (node as DocumentType).name + ">";
  }
}

function note(el: Element, ctx: Ctx, depth: number): void {
  ctx.counter.elements += 1;
  ctx.counter.attributes += el.attributes.length;
  if (depth + 1 > ctx.counter.depth) {
    ctx.counter.depth = depth + 1;
  }
}

function keepNode(k: Node, ctx: Ctx): boolean {
  if (k.nodeType === 3) {
    return (k.nodeValue ?? "").trim() !== "";
  }
  if (k.nodeType === 8) {
    return !ctx.removeComments;
  }
  return true;
}

function inlineChildren(el: Element, ctx: Ctx, depth: number): string {
  let out = "";
  for (const kid of Array.from(el.childNodes)) {
    const t = kid.nodeType;
    if (t === 3) {
      out += escapeText(kid.nodeValue ?? "");
    } else if (t === 4) {
      out += "<![CDATA[" + (kid.nodeValue ?? "") + "]]>";
    } else if (t === 8) {
      if (!ctx.removeComments) {
        out += "<!--" + (kid.nodeValue ?? "") + "-->";
        ctx.counter.comments += 1;
      }
    } else if (t === 7) {
      out += piText(kid);
    } else if (t === 1) {
      out += inlineElement(kid as Element, ctx, depth + 1);
    }
  }
  return out;
}

function inlineElement(el: Element, ctx: Ctx, depth: number): string {
  if (depth > MAX_DEPTH) {
    throw new Error("too-deep");
  }
  note(el, ctx, depth);
  const inner = inlineChildren(el, ctx, depth);
  const open = "<" + el.nodeName + attrsOf(el);
  if (inner === "") {
    return ctx.selfClose ? open + "/>" : open + "></" + el.nodeName + ">";
  }
  return open + ">" + inner + "</" + el.nodeName + ">";
}

function writeElement(el: Element, depth: number, ctx: Ctx, lines: string[]): void {
  if (depth > MAX_DEPTH) {
    throw new Error("too-deep");
  }
  const pad = ctx.unit.repeat(depth);
  const kids = Array.from(el.childNodes).filter((k) => keepNode(k, ctx));
  const textKids = kids.filter((k) => [3, 4].includes(k.nodeType));
  const hasText = textKids.length > 0;
  const hasOther = textKids.length < kids.length;
  if (hasText && hasOther) {
    lines.push(pad + inlineElement(el, ctx, depth));
    return;
  }
  note(el, ctx, depth);
  const open = "<" + el.nodeName + attrsOf(el);
  if (kids.length === 0) {
    lines.push(pad + (ctx.selfClose ? open + "/>" : open + "></" + el.nodeName + ">"));
    return;
  }
  if (hasText) {
    let inner = "";
    for (const k of kids) {
      inner += k.nodeType === 4 ? "<![CDATA[" + (k.nodeValue ?? "") + "]]>" : escapeText(k.nodeValue ?? "");
    }
    lines.push(pad + open + ">" + inner + "</" + el.nodeName + ">");
    return;
  }
  lines.push(pad + open + ">");
  const inside = ctx.unit.repeat(depth + 1);
  for (const k of kids) {
    const t = k.nodeType;
    if (t === 1) {
      writeElement(k as Element, depth + 1, ctx, lines);
    } else if (t === 8) {
      lines.push(inside + "<!--" + (k.nodeValue ?? "") + "-->");
      ctx.counter.comments += 1;
    } else if (t === 7) {
      lines.push(inside + piText(k));
    }
  }
  lines.push(pad + "</" + el.nodeName + ">");
}

function formatXml(prep: Prep, f: Form): RunResult {
  const parsed = parseXml(prep);
  if (!parsed.ok) {
    return failure("xml", parsed.message, parsed.line, parsed.column);
  }
  const counter = newCounter();
  const ctx: Ctx = {
    unit: unitOf(f.indent),
    removeComments: f.removeComments,
    selfClose: f.selfClose,
    counter,
  };
  const lines: string[] = [];
  const declMatch = /^(<\?xml\s[^?]*\?>)/.exec(prep.src);
  if (declMatch !== null) {
    lines.push(declMatch[1] ?? "");
  }
  for (const node of Array.from(parsed.doc.childNodes)) {
    const t = node.nodeType;
    if (t === 1) {
      writeElement(node as Element, 0, ctx, lines);
    } else if (t === 8) {
      if (!ctx.removeComments) {
        lines.push("<!--" + (node.nodeValue ?? "") + "-->");
        counter.comments += 1;
      }
    } else if (t === 7) {
      lines.push(piText(node));
    } else if (t === 10) {
      lines.push(doctypeText(node));
    }
  }
  const nl = f.indent === "min" ? "" : "\n";
  return finish(lines.join(nl), counter);
}

const NUMBER_RE = /^-?\d+(\.\d+)?$/;

function scalar(text: string, parse: boolean): unknown {
  if (!parse) {
    return text;
  }
  if (text === "true") {
    return true;
  }
  if (text === "false") {
    return false;
  }
  if (NUMBER_RE.test(text)) {
    const n = Number(text);
    if (String(n) === text) {
      return n;
    }
  }
  return text;
}

function elementToValue(el: Element, f: Form, c: Counter, depth: number): unknown {
  if (depth > MAX_DEPTH) {
    throw new Error("too-deep");
  }
  c.elements += 1;
  if (depth + 1 > c.depth) {
    c.depth = depth + 1;
  }
  const obj: { [key: string]: unknown } = {};
  let hasAttrs = false;
  if (f.keepAttrs) {
    for (const a of Array.from(el.attributes)) {
      setKey(obj, f.prefix + a.name, scalar(a.value, f.parseValues));
      hasAttrs = true;
      c.attributes += 1;
    }
  }
  const groups = new Map<string, unknown[]>();
  let text = "";
  for (const kid of Array.from(el.childNodes)) {
    if (kid.nodeType === 1) {
      const child = kid as Element;
      const value = elementToValue(child, f, c, depth + 1);
      const list = groups.get(child.nodeName) ?? [];
      list.push(value);
      groups.set(child.nodeName, list);
    } else if ([3, 4].includes(kid.nodeType)) {
      text += kid.nodeValue ?? "";
    }
  }
  const trimmed = text.trim();
  const names = Array.from(groups.keys());
  if (names.length === 0 && !hasAttrs) {
    return trimmed === "" ? "" : scalar(trimmed, f.parseValues);
  }
  for (const name of names) {
    const list = groups.get(name) ?? [];
    setKey(obj, name, list.length === 1 ? list[0] : list);
  }
  if (trimmed !== "") {
    setKey(obj, "#text", scalar(trimmed, f.parseValues));
  }
  return obj;
}

function xmlToJson(prep: Prep, f: Form): RunResult {
  const parsed = parseXml(prep);
  if (!parsed.ok) {
    return failure("xml", parsed.message, parsed.line, parsed.column);
  }
  const root = parsed.doc.documentElement;
  const counter = newCounter();
  const wrapper: { [key: string]: unknown } = {};
  setKey(wrapper, root.nodeName, elementToValue(root, f, counter, 0));
  return finish(JSON.stringify(wrapper, null, unitOf(f.indent)), counter);
}

function isPlain(value: unknown): boolean {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isAttr(key: string, prefix: string): boolean {
  return prefix !== "" && key.startsWith(prefix) && key.length > prefix.length;
}

function textOf(value: unknown): string {
  if (value === null) {
    return "";
  }
  if (typeof value === "object") {
    return JSON.stringify(value);
  }
  return String(value);
}

function safeName(raw: string): string {
  let name = raw.replace(/[^\p{L}\p{N}_.:-]/gu, "_");
  if (!/^[\p{L}_]/u.test(name)) {
    name = "_" + name;
  }
  return name;
}

function emit(rawName: string, value: unknown, depth: number, e: Emit): void {
  if (depth > MAX_DEPTH) {
    throw new Error("too-deep");
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      emit(rawName, Array.isArray(item) ? { item: item } : item, depth, e);
    }
    return;
  }
  const name = safeName(rawName);
  const pad = e.unit.repeat(depth);
  e.counter.elements += 1;
  if (depth + 1 > e.counter.depth) {
    e.counter.depth = depth + 1;
  }
  if (!isPlain(value)) {
    if (value === null) {
      e.lines.push(pad + "<" + name + "/>");
    } else {
      e.lines.push(pad + "<" + name + ">" + escapeText(textOf(value)) + "</" + name + ">");
    }
    return;
  }
  const obj = value as { [key: string]: unknown };
  let attrs = "";
  let text = "";
  const kids: string[] = [];
  for (const key of Object.keys(obj)) {
    const v = obj[key];
    if (key === "#text") {
      text = textOf(v);
    } else if (isAttr(key, e.prefix)) {
      attrs += " " + safeName(key.slice(e.prefix.length)) + '="' + escapeAttr(textOf(v)) + '"';
      e.counter.attributes += 1;
    } else {
      kids.push(key);
    }
  }
  const open = "<" + name + attrs;
  const mark = e.lines.length;
  e.lines.push("");
  const textPushed = text !== "";
  if (textPushed) {
    e.lines.push(e.unit.repeat(depth + 1) + escapeText(text));
  }
  for (const key of kids) {
    emit(key, obj[key], depth + 1, e);
  }
  const added = e.lines.length - mark - 1;
  if (added === 0) {
    e.lines[mark] = pad + open + "/>";
    return;
  }
  if (textPushed && added === 1) {
    e.lines.pop();
    e.lines[mark] = pad + open + ">" + escapeText(text) + "</" + name + ">";
    return;
  }
  e.lines[mark] = pad + open + ">";
  e.lines.push(pad + "</" + name + ">");
}

function jsonToXml(text: string, f: Form): RunResult {
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    const detail = error instanceof Error ? error.message.slice(0, 200) : "";
    return failure("json", detail, 0, 0);
  }
  const wanted = f.rootName.trim() === "" ? "root" : f.rootName.trim();
  let rootName = wanted;
  let rootValue: unknown = parsed;
  if (Array.isArray(parsed)) {
    rootValue = { item: parsed };
  } else if (isPlain(parsed)) {
    const top = parsed as { [key: string]: unknown };
    const keys = Object.keys(top);
    const only = keys.length === 1 ? (keys[0] ?? "") : "";
    if (only !== "" && only !== "#text" && !isAttr(only, f.prefix)) {
      const inner = top[only];
      if (!Array.isArray(inner)) {
        rootName = only;
        rootValue = inner;
      }
    }
  }
  const e: Emit = {
    lines: [],
    unit: unitOf(f.indent),
    prefix: f.prefix,
    counter: newCounter(),
  };
  if (f.declaration) {
    e.lines.push('<?xml version="1.0" encoding="UTF-8"?>');
  }
  emit(rootName, rootValue, 0, e);
  const nl = f.indent === "min" ? "" : "\n";
  return finish(e.lines.join(nl), e.counter);
}

export function runTool(f: Form): RunResult {
  const text = f.input.replace(/^\uFEFF/, "");
  if (text.trim() === "") {
    return emptyResult("empty");
  }
  if (text.length > MAX_CHARS) {
    return emptyResult("big");
  }
  try {
    if (f.tab === "toXml") {
      return jsonToXml(text, f);
    }
    const leadMatch = /^\s*/.exec(text);
    const lead = leadMatch === null ? "" : (leadMatch[0] ?? "");
    const prep: Prep = {
      src: text.slice(lead.length),
      skippedLines: lead.split("\n").length - 1,
      skippedColumns: lead.indexOf("\n") === -1 ? lead.length : 0,
    };
    return f.tab === "format" ? formatXml(prep, f) : xmlToJson(prep, f);
  } catch (error) {
    let deep = error instanceof RangeError;
    if (error instanceof Error && error.message === "too-deep") {
      deep = true;
    }
    return emptyResult(deep ? "deep" : "failed");
  }
}
