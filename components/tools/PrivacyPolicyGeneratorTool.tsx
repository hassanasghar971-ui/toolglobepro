"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  OPTIONS,
  buildDocument,
  checkDraft,
  countWords,
  defaultDraft,
  docToHtml,
  docToText,
  exampleDraft,
  fileBaseFor,
  loadDraft,
  saveDraft,
  todayIso,
} from "../../lib/policy-engine";
import type { PolicyDraft } from "../../lib/policy-engine";
import { POLICY_TEXT as T, DOC_TEXT, OPTION_TEXT, WARN_TEXT } from "../../lib/policy-text";

const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const RED = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };
const BTN =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard !== undefined) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the older method */
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

function saveFile(name: string, text: string, mime: string, bom: boolean) {
  const parts: BlobPart[] = bom ? ["\uFEFF", text] : [text];
  const blob = new Blob(parts, { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function labelOf(id: string): string {
  const found = OPTION_TEXT.find((o) => o.id === id);
  return found === undefined ? id : found.label;
}

function warnOf(id: string): string {
  const found = WARN_TEXT.find((w) => w.id === id);
  return found === undefined ? id : found.text;
}

function Btn(props: { label: string; kind: string; onClick: () => void; disabled?: boolean }) {
  const cls =
    props.kind === "primary" ? "btn-primary" : props.kind === "secondary" ? "btn-secondary" : "btn-ghost";
  return (
    <button
      type="button"
      className={BTN + " " + cls}
      onClick={props.onClick}
      disabled={props.disabled === true}
    >
      {props.label}
    </button>
  );
}

function Chip(props: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      className="chip min-h-11"
      aria-pressed={props.active}
      style={props.active ? ACTIVE : BORDER}
      onClick={props.onClick}
    >
      {props.label}
    </button>
  );
}

function Card(props: { title: string; children: ReactNode }) {
  return (
    <section className="card space-y-3 p-4">
      <h2 className="text-lg font-semibold">{props.title}</h2>
      {props.children}
    </section>
  );
}

function Field(props: {
  id: string;
  label: string;
  value: string;
  placeholder: string;
  max: number;
  onChange: (v: string) => void;
  type?: string;
  dir?: string;
}) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium" htmlFor={props.id}>
        {props.label}
      </label>
      <input
        id={props.id}
        type={props.type ?? "text"}
        className="input min-h-11 w-full"
        value={props.value}
        placeholder={props.placeholder}
        maxLength={props.max}
        dir={props.dir ?? "auto"}
        autoComplete="off"
        onChange={(e) => props.onChange(e.target.value)}
      />
    </div>
  );
}

function Stat(props: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-2 text-center" style={BORDER}>
      <div className="text-lg font-semibold">{props.value}</div>
      <div className="text-xs opacity-70">{props.label}</div>
    </div>
  );
}

export default function PrivacyPolicyGeneratorTool() {
  const [draft, setDraft] = useState(() => defaultDraft());
  const [loaded, setLoaded] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeBad, setNoticeBad] = useState(false);
  const [armed, setArmed] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);
  const saveTimer = useRef(0);

  useEffect(() => {
    const saved = loadDraft();
    if (saved.date === "") {
      saved.date = todayIso();
    }
    setDraft(saved);
    setCanShare(typeof navigator.share === "function");
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) {
      return undefined;
    }
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => saveDraft(draft), 300);
    return () => window.clearTimeout(saveTimer.current);
  }, [draft, loaded]);

  useEffect(() => {
    return () => {
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
      window.clearTimeout(saveTimer.current);
    };
  }, []);

  const doc = useMemo(() => buildDocument(draft), [draft]);
  const text = useMemo(() => docToText(doc), [doc]);
  const warns = useMemo(() => checkDraft(draft), [draft]);
  const numbered = useMemo(() => {
    let n = 0;
    return doc.sections.map((s) => {
      if (s.heading !== "") {
        n += 1;
      }
      return { section: s, num: s.heading !== "" ? n : 0 };
    });
  }, [doc]);
  const words = countWords(text);
  const visibleOptions = OPTIONS.filter((o) => o.doc === draft.doc);
  const docInfo = DOC_TEXT.find((d) => d.id === draft.doc);
  const docHint = docInfo === undefined ? "" : docInfo.hint;
  const fileBase = fileBaseFor(draft.doc);

  function patch(p: Partial<PolicyDraft>) {
    setDraft((prev) => ({ ...prev, ...p }));
  }

  function setFlag(id: string, value: boolean) {
    setDraft((prev) => ({ ...prev, flags: { ...prev.flags, [id]: value } }));
  }

  function flash(message: string, bad?: boolean) {
    setNotice(message);
    setNoticeBad(bad === true);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 4200);
  }

  async function onCopyText() {
    const ok = await copyText(text);
    flash(ok ? T.copied : T.copyFailed, !ok);
  }

  async function onCopyHtml() {
    const ok = await copyText(docToHtml(doc, false));
    flash(ok ? T.copied : T.copyFailed, !ok);
  }

  function onDownloadTxt() {
    saveFile(fileBase + ".txt", text, "text/plain;charset=utf-8", true);
    flash(T.saved);
  }

  function onDownloadHtml() {
    saveFile(fileBase + ".html", docToHtml(doc, true), "text/html;charset=utf-8", false);
    flash(T.saved);
  }

  async function onShare() {
    try {
      await navigator.share({ title: doc.title, text: text });
    } catch {
      return;
    }
  }

  function onExample() {
    const ex = exampleDraft(draft.doc);
    ex.date = todayIso();
    setDraft(ex);
    flash(T.exampleLoaded);
  }

  function onReset() {
    if (!armed) {
      setArmed(true);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => setArmed(false), 5000);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    const fresh = defaultDraft();
    fresh.date = todayIso();
    setDraft(fresh);
    flash(T.resetDone);
  }

  return (
    <div className="space-y-4">
      <p className="text-sm opacity-80">{T.intro}</p>

      <div className="flex flex-wrap gap-2" role="group" aria-label={T.tabsLabel}>
        {DOC_TEXT.map((d) => (
          <Chip
            key={d.id}
            label={d.name}
            active={draft.doc === d.id}
            onClick={() => patch({ doc: d.id })}
          />
        ))}
      </div>
      <p className="text-sm opacity-80">{docHint}</p>

      <Card title={T.detailsTitle}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field
            id="pp-site"
            label={T.fieldSite}
            value={draft.siteName}
            placeholder={T.phSite}
            max={300}
            onChange={(v) => patch({ siteName: v })}
          />
          <Field
            id="pp-url"
            label={T.fieldUrl}
            value={draft.siteUrl}
            placeholder={T.phUrl}
            max={300}
            type="url"
            dir="ltr"
            onChange={(v) => patch({ siteUrl: v })}
          />
          <Field
            id="pp-owner"
            label={T.fieldOwner}
            value={draft.ownerName}
            placeholder={T.phOwner}
            max={300}
            onChange={(v) => patch({ ownerName: v })}
          />
          <Field
            id="pp-email"
            label={T.fieldEmail}
            value={draft.email}
            placeholder={T.phEmail}
            max={300}
            type="email"
            dir="ltr"
            onChange={(v) => patch({ email: v })}
          />
          <Field
            id="pp-country"
            label={T.fieldCountry}
            value={draft.country}
            placeholder={T.phCountry}
            max={300}
            onChange={(v) => patch({ country: v })}
          />
          <Field
            id="pp-address"
            label={T.fieldAddress}
            value={draft.address}
            placeholder={T.phAddress}
            max={600}
            onChange={(v) => patch({ address: v })}
          />
          <div>
            <label className="mb-1 block text-sm font-medium" htmlFor="pp-date">
              {T.fieldDate}
            </label>
            <div className="flex gap-2">
              <input
                id="pp-date"
                type="date"
                className="input min-h-11 w-full"
                value={draft.date}
                onChange={(e) => patch({ date: e.target.value })}
              />
              <Btn label={T.today} kind="secondary" onClick={() => patch({ date: todayIso() })} />
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Btn label={T.example} kind="secondary" onClick={onExample} />
        </div>
      </Card>

      <Card title={T.optionsTitle}>
        <p className="text-sm opacity-80">{T.optionsHint}</p>
        <div className="space-y-2">
          {visibleOptions.map((o) => (
            <label
              key={o.id}
              className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-sm"
              style={draft.flags[o.id] === true ? ACTIVE : BORDER}
            >
              <input
                type="checkbox"
                className="h-5 w-5 shrink-0"
                checked={draft.flags[o.id] === true}
                onChange={(e) => setFlag(o.id, e.target.checked)}
              />
              <span>{labelOf(o.id)}</span>
            </label>
          ))}
        </div>
      </Card>

      {warns.length > 0 ? (
        <div role="status" className="space-y-1 rounded-lg border p-3 text-sm" style={AMBER}>
          <p className="font-semibold">{T.warnTitle}</p>
          <ul className="list-disc space-y-1 ps-5">
            {warns.map((id) => (
              <li key={id}>{warnOf(id)}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <Card title={T.previewTitle}>
        <div className="grid grid-cols-3 gap-2">
          <Stat label={T.statWords} value={String(words)} />
          <Stat label={T.statSections} value={String(doc.sections.length)} />
          <Stat label={T.statChars} value={String(text.length)} />
        </div>
        <div className="space-y-4 text-sm leading-relaxed">
          <h3 className="text-xl font-semibold">{doc.title}</h3>
          <p className="opacity-70">{doc.updated}</p>
          {numbered.map((item, i) => (
            <div key={i} className="space-y-2">
              {item.section.heading !== "" ? (
                <h4 className="text-base font-semibold">
                  {String(item.num) + ". " + item.section.heading}
                </h4>
              ) : null}
              {item.section.paragraphs.map((p, j) => (
                <p key={j}>{p}</p>
              ))}
              {item.section.bullets.length > 0 ? (
                <ul className="list-disc space-y-1 ps-5">
                  {item.section.bullets.map((b, j) => (
                    <li key={j}>{b}</li>
                  ))}
                </ul>
              ) : null}
              {item.section.closing.map((p, j) => (
                <p key={j}>{p}</p>
              ))}
            </div>
          ))}
        </div>
      </Card>

      <Card title={T.limitsTitle}>
        <ul className="list-disc space-y-1 ps-5 text-sm">
          {T.limits.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ul>
      </Card>

      <div
        className="sticky bottom-0 z-10 space-y-2 rounded-xl border p-2"
        style={{ background: "rgba(128,128,128,0.2)", backdropFilter: "blur(10px)" }}
      >
        <div className="flex items-center justify-between gap-2 px-1 text-sm">
          <span className="font-medium">{doc.title + " - " + String(words) + " " + T.barWords}</span>
        </div>
        {notice !== "" ? (
          <div
            role="status"
            aria-live="polite"
            className="rounded-lg border px-3 py-2 text-sm"
            style={noticeBad ? RED : ACTIVE}
          >
            {notice}
          </div>
        ) : null}
        <div className="flex gap-2 overflow-x-auto">
          <Btn label={T.copyText} kind="primary" onClick={onCopyText} />
          <Btn label={T.copyHtml} kind="secondary" onClick={onCopyHtml} />
          <Btn label={T.downloadTxt} kind="secondary" onClick={onDownloadTxt} />
          <Btn label={T.downloadHtml} kind="secondary" onClick={onDownloadHtml} />
          {canShare ? <Btn label={T.share} kind="secondary" onClick={onShare} /> : null}
          <Btn label={armed ? T.resetArmed : T.reset} kind="ghost" onClick={onReset} />
        </div>
      </div>
    </div>
  );
}
