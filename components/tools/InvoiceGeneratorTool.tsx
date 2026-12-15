"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, CSSProperties } from "react";
import { createPortal } from "react-dom";
import { T } from "../../lib/invoice-generator-text";
import {
  ACCENTS,
  EMPTY_STATE,
  EXAMPLE_STATE,
  MAX_ITEMS,
  PAGE_IDS,
  TAB_IDS,
  accentHex,
  buildCsv,
  buildTotals,
  calcDoc,
  docNumber,
  escapeHtml,
  fmtDate,
  fmtNum,
  makeItem,
  money,
  newDocument,
  newItemId,
  numberKeyFor,
  plain2,
  readRow,
  sanitizeState,
  todayIso,
} from "../../lib/invoice-generator-engine";
import type { Calc, DocState } from "../../lib/invoice-generator-engine";

const KEY = "tgp-invoice-generator-settings";
const LOGO_KEY = "tgp-invoice-generator-logo";
const MAX_LOGO_BYTES = 5 * 1024 * 1024;
const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 shrink-0 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const RED = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };
const BAR_STYLE = {
  background: "rgba(128,128,128,0.2)",
  backdropFilter: "blur(10px)",
  borderColor: "rgba(128,128,128,0.35)",
};

const PRINT_CSS =
  ".tgp-print-root{display:none}" +
  "@media print{" +
  "body>*:not(.tgp-print-root){display:none !important}" +
  ".tgp-print-root{display:block !important;background:#fff;color:#111827}" +
  "html,body{background:#fff !important;height:auto !important;margin:0 !important;padding:0 !important}" +
  ".tgp-print-root,.tgp-print-root *{-webkit-print-color-adjust:exact;print-color-adjust:exact}" +
  ".tgp-print-root tr{page-break-inside:avoid}" +
  "}";

const DOWNLOAD_CSS =
  "body{margin:0;background:#f3f4f6;padding:16px}" +
  ".tgp-print-root{max-width:800px;margin:0 auto;background:#fff;padding:24px}" +
  "@media print{body{background:#fff;padding:0}.tgp-print-root{padding:0;max-width:none}}" +
  "tr{page-break-inside:avoid}" +
  "*{-webkit-print-color-adjust:exact;print-color-adjust:exact}";

function getStr(s: DocState, key: string): string {
  const rec = s as unknown as Record<string, string>;
  return rec[key] ?? "";
}

interface FieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint: string;
  placeholder: string;
  kind: string;
}

function Field(p: FieldProps) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={p.id} className="text-sm font-medium">
        {p.label}
      </label>
      {p.kind === "area" ? (
        <textarea
          id={p.id}
          className="input min-h-24"
          dir="auto"
          rows={3}
          value={p.value}
          placeholder={p.placeholder}
          onChange={(e) => p.onChange(e.target.value)}
        />
      ) : (
        <input
          id={p.id}
          className="input min-h-11"
          dir={p.kind === "text" ? "auto" : "ltr"}
          type={p.kind === "date" ? "date" : "text"}
          inputMode={p.kind === "num" ? "decimal" : undefined}
          autoComplete="off"
          value={p.value}
          placeholder={p.placeholder}
          onChange={(e) => p.onChange(e.target.value)}
        />
      )}
      {p.hint !== "" ? <p className="text-xs opacity-70">{p.hint}</p> : null}
    </div>
  );
}

interface PaperProps {
  s: DocState;
  calc: Calc;
  logo: string;
  big: boolean;
}

interface MetaRow {
  label: string;
  value: string;
}

function Paper(p: PaperProps) {
  const s = p.s;
  const c = p.calc;
  const hex = accentHex(s.accent);
  const num = docNumber(s);
  const meta: MetaRow[] = [];
  if (num !== "") meta.push({ label: T.numberLabel[s.tab] ?? "", value: num });
  const issue = fmtDate(s.issueDate, T.months);
  if (issue !== "") meta.push({ label: T.dateLabel, value: issue });
  if (s.tab === "receipt") {
    if (s.ref.trim() !== "") meta.push({ label: T.refLabel, value: s.ref.trim() });
    if (s.payMethod.trim() !== "") meta.push({ label: T.methodLabel, value: s.payMethod.trim() });
  } else {
    const due = fmtDate(s.dueDate, T.months);
    const dueLabel = T.dueLabel[s.tab] ?? "";
    if (due !== "" && dueLabel !== "") meta.push({ label: dueLabel, value: due });
  }
  const totals = buildTotals(s, c, T.totals);
  const base: CSSProperties = {
    background: "#ffffff",
    color: "#111827",
    fontFamily: "Arial, Helvetica, sans-serif",
    fontSize: p.big ? 14 : 12,
    lineHeight: 1.45,
    padding: p.big ? 0 : 16,
    width: "100%",
    boxSizing: "border-box",
    overflowWrap: "anywhere",
  };
  const th: CSSProperties = { padding: "6px 8px", fontWeight: 700 };
  const td: CSSProperties = { padding: "6px 8px", borderBottom: "1px solid #e5e7eb", verticalAlign: "top" };
  const muted: CSSProperties = { color: "#6b7280" };
  const pre: CSSProperties = { whiteSpace: "pre-wrap" };
  const heading: CSSProperties = { color: hex, fontWeight: 700, fontSize: "0.85em", letterSpacing: 0.5 };
  const termsTitle = T.termsTitle[s.tab] ?? "";

  return (
    <div style={base}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 16 }}>
        <div style={{ minWidth: 0, flex: "1 1 180px" }}>
          {p.logo !== "" ? (
            <img src={p.logo} alt="" style={{ maxWidth: 180, maxHeight: 70, marginBottom: 8, display: "block" }} />
          ) : null}
          {s.fromName.trim() !== "" ? (
            <div style={{ fontWeight: 700, fontSize: "1.25em" }}>{s.fromName.trim()}</div>
          ) : null}
          {s.fromAddr.trim() !== "" ? <div style={pre}>{s.fromAddr.trim()}</div> : null}
          {s.fromContact.trim() !== "" ? <div style={{ ...pre, ...muted }}>{s.fromContact.trim()}</div> : null}
        </div>
        <div style={{ textAlign: "right", flex: "0 1 auto" }}>
          <div style={{ color: hex, fontWeight: 700, fontSize: "1.9em", lineHeight: 1.1 }}>
            {T.docTitle[s.tab] ?? ""}
          </div>
          {meta.map((m) => (
            <div key={m.label} style={{ marginTop: 2 }}>
              <span style={muted}>{m.label}: </span>
              <strong>{m.value}</strong>
            </div>
          ))}
        </div>
      </div>

      {s.toName.trim() !== "" ? (
        <div style={{ marginTop: 16 }}>
          <div style={heading}>{(T.toLabel[s.tab] ?? "").toUpperCase()}</div>
          <div style={{ fontWeight: 700 }}>{s.toName.trim()}</div>
          {s.toAddr.trim() !== "" ? <div style={pre}>{s.toAddr.trim()}</div> : null}
        </div>
      ) : null}

      <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 16 }}>
        <thead>
          <tr style={{ background: hex, color: "#ffffff" }}>
            <th style={{ ...th, textAlign: "left" }}>{T.colDesc}</th>
            <th style={{ ...th, textAlign: "right" }}>{T.colQty}</th>
            <th style={{ ...th, textAlign: "right" }}>{T.colPrice}</th>
            <th style={{ ...th, textAlign: "right" }}>{T.colAmount}</th>
          </tr>
        </thead>
        <tbody>
          {c.lines.map((ln, i) => (
            <tr key={i}>
              <td style={{ ...td, ...pre }}>{ln.desc}</td>
              <td style={{ ...td, textAlign: "right" }}>{fmtNum(ln.qty, 4)}</td>
              <td style={{ ...td, textAlign: "right", whiteSpace: "nowrap" }}>{money(ln.price, s.cur)}</td>
              <td style={{ ...td, textAlign: "right", whiteSpace: "nowrap" }}>{money(ln.amount, s.cur)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {totals.length > 0 ? (
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 10 }}>
          <table style={{ borderCollapse: "collapse", minWidth: p.big ? 280 : 200 }}>
            <tbody>
              {totals.map((r) => (
                <tr key={r.id}>
                  <td
                    style={{
                      padding: "4px 12px 4px 0",
                      textAlign: "right",
                      fontWeight: r.strong ? 700 : 400,
                      color: r.strong ? hex : "#374151",
                      borderTop: r.strong ? "2px solid " + hex : "none",
                    }}
                  >
                    {r.label}
                  </td>
                  <td
                    style={{
                      padding: "4px 0",
                      textAlign: "right",
                      whiteSpace: "nowrap",
                      fontWeight: r.strong ? 700 : 400,
                      color: r.strong ? hex : "#111827",
                      borderTop: r.strong ? "2px solid " + hex : "none",
                    }}
                  >
                    {money(r.value, s.cur)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {s.notes.trim() !== "" ? (
        <div style={{ marginTop: 16 }}>
          <div style={heading}>{T.notesTitle.toUpperCase()}</div>
          <div style={pre}>{s.notes.trim()}</div>
        </div>
      ) : null}
      {s.terms.trim() !== "" ? (
        <div style={{ marginTop: 12 }}>
          <div style={heading}>{termsTitle.toUpperCase()}</div>
          <div style={pre}>{s.terms.trim()}</div>
        </div>
      ) : null}
    </div>
  );
}

function readOnce(file: File): Promise<ArrayBuffer> {
  return new Promise<ArrayBuffer>((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => {
      const r = fr.result;
      if (r instanceof ArrayBuffer) resolve(r);
      else reject(new Error("read"));
    };
    fr.onerror = () => reject(new Error("read"));
    fr.readAsArrayBuffer(file);
  });
}

async function readBytes(file: File): Promise<ArrayBuffer> {
  const delays = [0, 300, 900];
  for (const d of delays) {
    if (d > 0) {
      await new Promise<void>((r) => window.setTimeout(r, d));
    }
    try {
      if (typeof file.arrayBuffer === "function") {
        const b = await file.arrayBuffer();
        if (b.byteLength > 0) return b;
      }
    } catch {
      /* try FileReader next */
    }
    try {
      const b2 = await readOnce(file);
      if (b2.byteLength > 0) return b2;
    } catch {
      /* retry after the delay */
    }
  }
  return new ArrayBuffer(0);
}

function bytesToLogo(buf: ArrayBuffer, type: string): Promise<string> {
  return new Promise<string>((resolve) => {
    const blob = new Blob([buf as BlobPart], { type: type === "" ? "image/png" : type });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      let out = "";
      try {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        if (w > 0 && h > 0) {
          const scale = Math.min(1, 400 / w, 160 / h);
          const cw = Math.max(1, Math.round(w * scale));
          const ch = Math.max(1, Math.round(h * scale));
          const canvas = document.createElement("canvas");
          canvas.width = cw;
          canvas.height = ch;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0, cw, ch);
            out = canvas.toDataURL("image/png");
          }
        }
      } catch {
        out = "";
      }
      URL.revokeObjectURL(url);
      resolve(out);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve("");
    };
    img.src = url;
  });
}

export default function InvoiceGeneratorTool() {
  const [s, setS] = useState(EMPTY_STATE);
  const [loaded, setLoaded] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [undoStack, setUndoStack] = useState([] as DocState[]);
  const [notice, setNotice] = useState("");
  const [armed, setArmed] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [logo, setLogo] = useState("");
  const [fileKey, setFileKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [logoError, setLogoError] = useState("");
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);
  const printRef = useRef(null as unknown as HTMLDivElement);
  const resultRef = useRef(null as unknown as HTMLDivElement);

  useEffect(() => {
    setMounted(true);
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw !== null) {
        const parsed = JSON.parse(raw) as Partial<DocState>;
        setS(sanitizeState(parsed));
      }
      const savedLogo = window.localStorage.getItem(LOGO_KEY);
      if (savedLogo !== null && savedLogo.startsWith("data:image/")) setLogo(savedLogo);
    } catch {
      /* ignore broken saved data */
    }
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    const id = window.setTimeout(() => {
      try {
        window.localStorage.setItem(KEY, JSON.stringify(s));
      } catch {
        /* storage may be blocked */
      }
    }, 300);
    return () => window.clearTimeout(id);
  }, [s, loaded]);

  useEffect(() => {
    if (!loaded) return undefined;
    try {
      if (logo !== "" && logo.length < 300000) window.localStorage.setItem(LOGO_KEY, logo);
      else window.localStorage.removeItem(LOGO_KEY);
    } catch {
      /* storage may be blocked or full */
    }
    return undefined;
  }, [logo, loaded]);

  useEffect(() => {
    setCanShare(typeof navigator.share === "function");
    return undefined;
  }, []);

  useEffect(() => {
    return () => {
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
    };
  }, []);

  const calc = useMemo(() => calcDoc(s), [s]);
  const totals = useMemo(() => buildTotals(s, calc, T.totals), [s, calc]);
  const okNow = calc.state === "ok";
  const num = docNumber(s);
  const docTitle = (T.tabs[s.tab] ?? "") + (num !== "" ? " " + num : "");

  const say = (msg: string): void => {
    setNotice(msg);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 3500);
  };

  const setField = (key: string, value: string): void => {
    setS((prev) => ({ ...prev, [key]: value }));
  };

  const setItem = (id: string, field: string, value: string): void => {
    setS((prev) => ({
      ...prev,
      items: prev.items.map((x) => (x.id === id ? { ...x, [field]: value } : x)),
    }));
  };

  const addItem = (): void => {
    if (s.items.length >= MAX_ITEMS) {
      say(T.maxItems);
      return;
    }
    setS((prev) => ({ ...prev, items: [...prev.items, makeItem(newItemId(), "", "", "")] }));
  };

  const removeItem = (id: string): void => {
    setS((prev) => {
      if (prev.items.length <= 1) return prev;
      return { ...prev, items: prev.items.filter((x) => x.id !== id) };
    });
  };

  const pushUndo = (): void => {
    setUndoStack((u) => [...u.slice(-19), s]);
  };

  const scrollToResult = (): void => {
    window.setTimeout(() => {
      if (resultRef.current) resultRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 150);
  };

  const loadExample = (): void => {
    pushUndo();
    setS({ ...EXAMPLE_STATE, tab: s.tab, cur: s.cur, page: s.page, accent: s.accent });
    say(T.exampleLoaded);
    scrollToResult();
  };

  const startNew = (): void => {
    pushUndo();
    setS(newDocument(s));
    say(T.newDocDone);
  };

  const undo = (): void => {
    if (undoStack.length === 0) {
      say(T.nothingUndo);
      return;
    }
    const last = undoStack[undoStack.length - 1] ?? EMPTY_STATE;
    setUndoStack(undoStack.slice(0, -1));
    setS(last);
    say(T.undone);
  };

  const resetAll = (): void => {
    if (!armed) {
      setArmed(true);
      say(T.armed);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => setArmed(false), 5000);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    pushUndo();
    setS({ ...EMPTY_STATE, items: [makeItem("r0", "", "", "")], tab: s.tab, page: s.page, accent: s.accent });
    setLogo("");
    say(T.resetDone);
  };

  const onLogo = async (e: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = e.target.files ? e.target.files[0] : undefined;
    if (!file) return;
    setLogoError("");
    if (file.size > MAX_LOGO_BYTES) {
      setLogoError(T.logoBig);
      setFileKey((k) => k + 1);
      return;
    }
    setBusy(true);
    const buf = await readBytes(file);
    setFileKey((k) => k + 1);
    if (buf.byteLength === 0) {
      setBusy(false);
      setLogoError(T.logoRead);
      return;
    }
    const url = await bytesToLogo(buf, file.type);
    setBusy(false);
    if (url === "") {
      setLogoError(T.logoDecode);
      return;
    }
    setLogo(url);
    say(T.logoAdded);
  };

  const removeLogo = (): void => {
    setLogo("");
    setLogoError("");
    say(T.logoRemoved);
  };

  const copyText = async (text: string, okMsg: string): Promise<void> => {
    try {
      await navigator.clipboard.writeText(text);
      say(okMsg);
      return;
    } catch {
      /* fall through to the older method */
    }
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const done = document.execCommand("copy");
      document.body.removeChild(ta);
      say(done ? okMsg : T.copyFail);
    } catch {
      say(T.copyFail);
    }
  };

  const saveFile = (content: string, mime: string, name: string, withBom: boolean): void => {
    const bom = withBom ? String.fromCharCode(0xfeff) : "";
    const blob = new Blob([bom + content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const printNow = (): void => {
    const old = document.title;
    document.title = docTitle;
    const restore = (): void => {
      document.title = old;
    };
    window.addEventListener("afterprint", restore, { once: true });
    try {
      window.print();
      say(T.printOpened);
    } catch {
      document.title = old;
      say(T.printFail);
    }
  };

  const buildText = (): string => {
    const out: string[] = [];
    out.push((T.docTitle[s.tab] ?? "") + (num !== "" ? " " + num : ""));
    const issue = fmtDate(s.issueDate, T.months);
    if (issue !== "") out.push(T.dateLabel + ": " + issue);
    if (s.tab === "receipt") {
      if (s.ref.trim() !== "") out.push(T.textFor + ": " + s.ref.trim());
      if (s.payMethod.trim() !== "") out.push(T.textPaidBy + ": " + s.payMethod.trim());
    } else {
      const due = fmtDate(s.dueDate, T.months);
      const dueLabel = T.dueLabel[s.tab] ?? "";
      if (due !== "" && dueLabel !== "") out.push(dueLabel + ": " + due);
    }
    out.push("");
    if (s.fromName.trim() !== "") out.push(s.fromName.trim());
    if (s.fromAddr.trim() !== "") out.push(s.fromAddr.trim());
    if (s.fromContact.trim() !== "") out.push(s.fromContact.trim());
    if (s.toName.trim() !== "") {
      out.push("");
      out.push((T.toLabel[s.tab] ?? "") + ": " + s.toName.trim());
      if (s.toAddr.trim() !== "") out.push(s.toAddr.trim());
    }
    out.push("");
    calc.lines.forEach((ln) => {
      out.push(
        ln.desc + " - " + fmtNum(ln.qty, 4) + " x " + money(ln.price, s.cur) + " = " + money(ln.amount, s.cur),
      );
    });
    out.push("");
    totals.forEach((r) => {
      out.push(r.label + ": " + money(r.value, s.cur));
    });
    if (s.notes.trim() !== "") {
      out.push("");
      out.push(T.notesTitle + ": " + s.notes.trim());
    }
    if (s.terms.trim() !== "") {
      out.push("");
      out.push((T.termsTitle[s.tab] ?? "") + ": " + s.terms.trim());
    }
    return out.join("\n");
  };

  const downloadCsv = (): void => {
    const table: string[][] = [[T.colDesc, T.colQty, T.colPrice, T.colAmount]];
    calc.lines.forEach((ln) => {
      table.push([ln.desc, plain2(ln.qty).replace(/\.00$/, ""), plain2(ln.price), plain2(ln.amount)]);
    });
    table.push([""]);
    totals.forEach((r) => {
      table.push([r.label, "", "", plain2(r.value)]);
    });
    saveFile(buildCsv(table), "text/csv;charset=utf-8", T.csvFile, true);
    say(T.csvDone);
  };

  const downloadHtml = (): void => {
    const node = printRef.current;
    if (!node) return;
    const pageCss = s.page === "letter" ? "letter" : "A4";
    const html =
      '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width, initial-scale=1">' +
      "<title>" +
      escapeHtml(docTitle) +
      "</title><style>" +
      DOWNLOAD_CSS +
      "@page{size:" +
      pageCss +
      ";margin:12mm}</style></head><body>" +
      node.outerHTML +
      "</body></html>";
    saveFile(html, "text/html;charset=utf-8", T.htmlFile, false);
    say(T.htmlDone);
  };

  const shareIt = async (): Promise<void> => {
    try {
      await navigator.share({ title: T.shareTitle + " " + docTitle, text: buildText() });
    } catch {
      /* the user closed the share sheet */
    }
  };

  const fld = (id: string, label: string, key: string, kind: string) => (
    <Field
      id={id}
      label={label}
      value={getStr(s, key)}
      onChange={(v) => setField(key, v)}
      hint={T.hints[key] ?? ""}
      placeholder={T.ph[key] ?? ""}
      kind={kind}
    />
  );

  const cardHead = (title: string) => (
    <div className="flex items-center justify-between gap-2">
      <h2 className="text-base font-semibold">{title}</h2>
      <button type="button" className={"btn-secondary " + BTN} onClick={loadExample}>
        {T.exampleBtn}
      </button>
    </div>
  );

  const headRow = totals.find((r) => r.strong);
  const headline = okNow && headRow ? headRow.label + ": " + money(headRow.value, s.cur) : T.barIdle;
  const printCss = PRINT_CSS + "@page{size:" + (s.page === "letter" ? "letter" : "A4") + ";margin:12mm}";
  const errText = (): string => {
    const msg = T.errors[calc.err] ?? calc.err;
    return calc.errAt > 0 ? T.rowErr(calc.errAt) + msg : msg;
  };

  return (
    <div className="flex flex-col gap-4">
      <style>{printCss}</style>

      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label={T.tablistLabel}>
        {TAB_IDS.map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={s.tab === id}
            className={"chip " + BTN}
            style={s.tab === id ? ACTIVE : BORDER}
            onClick={() => setField("tab", id)}
          >
            {T.tabs[id] ?? id}
          </button>
        ))}
      </div>

      <div className="card flex flex-col gap-3 p-4">
        {cardHead(T.fromTitle)}
        {fld("inv-from-name", T.fields.fromName ?? "", "fromName", "text")}
        {fld("inv-from-addr", T.fields.fromAddr ?? "", "fromAddr", "area")}
        {fld("inv-from-contact", T.fields.fromContact ?? "", "fromContact", "area")}
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium">{T.logoTitle}</p>
          <div className="flex gap-2 overflow-x-auto pb-1">
            <label htmlFor="inv-logo" className={"btn-secondary cursor-pointer " + BTN}>
              {logo === "" ? T.addLogo : T.changeLogo}
            </label>
            {logo !== "" ? (
              <button type="button" className={"btn-ghost " + BTN} onClick={removeLogo}>
                {T.removeLogo}
              </button>
            ) : null}
          </div>
          <input
            key={fileKey}
            id="inv-logo"
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => {
              void onLogo(e);
            }}
          />
          {busy ? <p className="text-xs opacity-70">{T.logoBusy}</p> : null}
          {logo !== "" ? <img src={logo} alt="" className="max-h-16 max-w-40 self-start rounded border" style={BORDER} /> : null}
          <p className="text-xs opacity-70">{T.logoHelp}</p>
          {logoError !== "" ? (
            <div className="flex flex-col gap-2 rounded-lg border p-3 text-sm" style={RED}>
              <span>{logoError}</span>
              <button
                type="button"
                className={"btn-secondary self-start " + BTN}
                onClick={() => window.location.reload()}
              >
                {T.refresh}
              </button>
            </div>
          ) : null}
        </div>
      </div>

      <div className="card flex flex-col gap-3 p-4">
        <h2 className="text-base font-semibold">{T.toTitle}</h2>
        {fld("inv-to-name", T.fields.toName ?? "", "toName", "text")}
        {fld("inv-to-addr", T.fields.toAddr ?? "", "toAddr", "area")}
      </div>

      <div className="card flex flex-col gap-3 p-4">
        <h2 className="text-base font-semibold">{T.docCardTitle}</h2>
        {fld("inv-number", T.numberLabel[s.tab] ?? "", numberKeyFor(s.tab), "text")}
        {fld("inv-date", T.fields.issueDate ?? "", "issueDate", "date")}
        <div className="flex gap-2">
          <button type="button" className={"btn-ghost " + BTN} onClick={() => setField("issueDate", todayIso())}>
            {T.useToday}
          </button>
        </div>
        {s.tab === "receipt" ? (
          <>
            {fld("inv-ref", T.fields.ref ?? "", "ref", "text")}
            {fld("inv-method", T.fields.payMethod ?? "", "payMethod", "text")}
          </>
        ) : (
          fld("inv-due", s.tab === "quote" ? T.fields.dueDateQuote ?? "" : T.fields.dueDate ?? "", "dueDate", "date")
        )}
      </div>

      <div className="card flex flex-col gap-3 p-4">
        <h2 className="text-base font-semibold">{T.itemsTitle}</h2>
        {s.items.map((it, i) => {
          const r = readRow(it);
          const lineText = !r.blank && r.err === "" ? money(r.amount, s.cur) : "-";
          return (
            <div key={it.id} className="flex flex-col gap-2 rounded-lg border p-2" style={BORDER}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium">{T.itemN(i + 1)}</span>
                <button
                  type="button"
                  className={"btn-ghost " + BTN}
                  disabled={s.items.length <= 1}
                  onClick={() => removeItem(it.id)}
                >
                  {T.removeItem}
                </button>
              </div>
              <Field
                id={"inv-desc-" + i}
                label={T.fields.desc ?? ""}
                value={it.desc}
                onChange={(v) => setItem(it.id, "desc", v)}
                hint=""
                placeholder={T.ph.desc ?? ""}
                kind="text"
              />
              <div className="grid grid-cols-2 gap-2">
                <Field
                  id={"inv-qty-" + i}
                  label={T.fields.qty ?? ""}
                  value={it.qty}
                  onChange={(v) => setItem(it.id, "qty", v)}
                  hint=""
                  placeholder={T.ph.qty ?? ""}
                  kind="num"
                />
                <Field
                  id={"inv-price-" + i}
                  label={T.fields.price ?? ""}
                  value={it.price}
                  onChange={(v) => setItem(it.id, "price", v)}
                  hint=""
                  placeholder={T.ph.price ?? ""}
                  kind="num"
                />
              </div>
              <p className="text-xs opacity-70">{T.lineTotal(lineText)}</p>
            </div>
          );
        })}
        <p className="text-xs opacity-70">
          {(T.hints.qty ?? "") + " " + (T.hints.price ?? "")}
        </p>
        <div className="flex gap-2">
          <button type="button" className={"btn-secondary " + BTN} onClick={addItem}>
            {T.addItem}
          </button>
        </div>
      </div>

      <div className="card flex flex-col gap-3 p-4">
        <h2 className="text-base font-semibold">{T.chargesTitle}</h2>
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium">{T.discTypeLabel}</p>
          <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={T.discTypeLabel}>
            {["pct", "amt"].map((d) => (
              <button
                key={d}
                type="button"
                className={"chip " + BTN}
                style={s.discType === d ? ACTIVE : BORDER}
                aria-pressed={s.discType === d}
                onClick={() => setField("discType", d)}
              >
                {s.discType === d ? "\u2713 " : ""}
                {T.discTypes[d] ?? d}
              </button>
            ))}
          </div>
        </div>
        {fld("inv-discount", T.fields.discount ?? "", "discount", "num")}
        {fld("inv-tax-label", T.fields.taxLabel ?? "", "taxLabel", "text")}
        {fld("inv-tax-pct", T.fields.taxPct ?? "", "taxPct", "num")}
        {fld("inv-extra-label", T.fields.extraLabel ?? "", "extraLabel", "text")}
        {fld("inv-extra", T.fields.extra ?? "", "extra", "num")}
        {s.tab === "invoice" ? fld("inv-paid", T.fields.paid ?? "", "paid", "num") : null}
      </div>

      <div className="card flex flex-col gap-3 p-4">
        <h2 className="text-base font-semibold">{T.notesCardTitle}</h2>
        {fld("inv-notes", T.fields.notes ?? "", "notes", "area")}
        {fld("inv-terms", T.fields.terms ?? "", "terms", "area")}
      </div>

      <div className="card flex flex-col gap-3 p-4">
        <h2 className="text-base font-semibold">{T.settingsTitle}</h2>
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="inv-cur" className="text-sm font-medium">
            {T.currencyLabel}
          </label>
          <input
            id="inv-cur"
            className="input min-h-11 w-20"
            dir="ltr"
            maxLength={4}
            autoComplete="off"
            value={s.cur}
            onChange={(e) => setField("cur", e.target.value)}
          />
          <p className="text-xs opacity-70">{T.currencyHint}</p>
        </div>
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium">{T.pageLabel}</p>
          <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={T.pageLabel}>
            {PAGE_IDS.map((id) => (
              <button
                key={id}
                type="button"
                className={"chip " + BTN}
                style={s.page === id ? ACTIVE : BORDER}
                aria-pressed={s.page === id}
                onClick={() => setField("page", id)}
              >
                {s.page === id ? "\u2713 " : ""}
                {T.pages[id] ?? id}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium">{T.accentLabel}</p>
          <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={T.accentLabel}>
            {ACCENTS.map((a) => (
              <button
                key={a.id}
                type="button"
                className={"chip " + BTN}
                style={s.accent === a.id ? ACTIVE : BORDER}
                aria-pressed={s.accent === a.id}
                onClick={() => setField("accent", a.id)}
              >
                <span
                  aria-hidden="true"
                  style={{ display: "inline-block", width: 14, height: 14, borderRadius: 7, background: a.hex }}
                />
                {s.accent === a.id ? "\u2713 " : ""}
                {T.accents[a.id] ?? a.id}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div ref={resultRef} className="card flex scroll-mt-4 flex-col gap-3 p-4" aria-live="polite">
        <h2 className="text-base font-semibold">{T.resultTitle}</h2>
        {calc.state === "empty" ? <p className="text-sm opacity-80">{T.emptyHint}</p> : null}
        {calc.state === "error" ? (
          <div className="rounded-lg border p-3 text-sm" style={AMBER}>
            {T.errPrefix}
            {errText()}
          </div>
        ) : null}
        {okNow ? (
          <ul className="flex flex-col gap-2">
            {totals.map((r) => {
              const value = money(r.value, s.cur);
              return (
                <li
                  key={r.id}
                  className="flex items-center justify-between gap-2 rounded-lg border p-2 text-start"
                  style={r.strong ? ACTIVE : BORDER}
                >
                  <div className="min-w-0">
                    <p className="text-xs opacity-70">{r.label}</p>
                    <p className="break-words text-base font-semibold">{value}</p>
                  </div>
                  <button
                    type="button"
                    className={"btn-ghost " + BTN}
                    onClick={() => {
                      void copyText(r.label + ": " + value, T.copiedRow);
                    }}
                  >
                    {T.copy}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>

      <div className="card flex flex-col gap-2 p-4">
        <h2 className="text-base font-semibold">{T.previewTitle}</h2>
        <p className="text-xs opacity-70">{T.previewNote}</p>
        <div className="overflow-x-auto rounded-lg border" style={BORDER}>
          <Paper s={s} calc={calc} logo={logo} big={false} />
        </div>
      </div>

      <div className="card flex flex-col gap-2 p-4">
        <h2 className="text-base font-semibold">{T.pdfTitle}</h2>
        <ol className="flex list-decimal flex-col gap-1 ps-5 text-sm">
          {T.pdfSteps.map((line) => (
            <li key={line} className="text-start">
              {line}
            </li>
          ))}
        </ol>
        <p className="text-xs opacity-70">{T.pdfNote}</p>
      </div>

      <div className="card flex flex-col gap-2 p-4">
        <h2 className="text-base font-semibold">{T.limitsTitle}</h2>
        <ul className="flex list-disc flex-col gap-1 ps-5 text-sm">
          {T.limits.map((line) => (
            <li key={line} className="text-start">
              {line}
            </li>
          ))}
        </ul>
        <p className="text-xs opacity-70">{T.privacy}</p>
      </div>

      <div className="sticky bottom-0 z-10 flex flex-col gap-1 rounded-xl border p-2" style={BAR_STYLE}>
        <p className="break-words text-sm font-medium">{headline}</p>
        <p className="min-h-5 text-xs" role="status" aria-live="polite">
          {notice}
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button type="button" className={"btn-primary " + BTN} disabled={!okNow} onClick={printNow}>
            {T.printBtn}
          </button>
          <button
            type="button"
            className={"btn-secondary " + BTN}
            disabled={!okNow}
            onClick={() => {
              void copyText(buildText(), T.textCopied);
            }}
          >
            {T.copyText}
          </button>
          <button type="button" className={"btn-secondary " + BTN} disabled={!okNow} onClick={downloadCsv}>
            {T.csvBtn}
          </button>
          <button type="button" className={"btn-secondary " + BTN} disabled={!okNow} onClick={downloadHtml}>
            {T.htmlBtn}
          </button>
          {canShare ? (
            <button
              type="button"
              className={"btn-secondary " + BTN}
              disabled={!okNow}
              onClick={() => {
                void shareIt();
              }}
            >
              {T.share}
            </button>
          ) : null}
          <button type="button" className={"btn-secondary " + BTN} onClick={loadExample}>
            {T.exampleBtn}
          </button>
          <button type="button" className={"btn-secondary " + BTN} onClick={startNew}>
            {T.newDoc}
          </button>
          <button type="button" className={"btn-ghost " + BTN} disabled={undoStack.length === 0} onClick={undo}>
            {T.undo}
          </button>
          <button
            type="button"
            className={"btn-ghost " + BTN}
            style={armed ? AMBER : undefined}
            onClick={resetAll}
          >
            {armed ? T.tapAgain : T.reset}
          </button>
        </div>
      </div>

      {mounted
        ? createPortal(
            <div className="tgp-print-root" ref={printRef}>
              <Paper s={s} calc={calc} logo={logo} big={true} />
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
