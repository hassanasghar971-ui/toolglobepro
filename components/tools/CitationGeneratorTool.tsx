"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  FIELD_MAX,
  MAX_AUTHORS,
  MAX_SOURCES,
  checkSource,
  clean,
  defaultDraft,
  emptySource,
  exampleSource,
  formatInText,
  formatReference,
  has,
  isBlank,
  listToHtml,
  listToText,
  loadDraft,
  partsToHtml,
  partsToText,
  saveDraft,
  sentenceCase,
  sortSources,
  styleHeading,
  titleCase,
  todayIso,
} from "../../lib/citation-engine";
import type { Part, Person, Source } from "../../lib/citation-engine";
import {
  CITATION_TEXT as T,
  MONTH_LABELS,
  STYLE_TEXT,
  TYPE_TEXT,
  WARN_TEXT,
  inTextLabelFor,
  titleHint,
  titleLabelFor,
} from "../../lib/citation-text";

const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const BTN =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";

function legacyCopy(text: string): boolean {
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

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    return legacyCopy(text);
  }
  return legacyCopy(text);
}

function saveFile(name: string, text: string, mime: string, bom: boolean): void {
  const parts: BlobPart[] = bom ? ["\uFEFF", text] : [text];
  const blob = new Blob(parts, { type: mime + ";charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function Btn(props: { label: string; kind: string; onClick: () => void; disabled?: boolean }) {
  const cls =
    props.kind === "primary" ? "btn-primary" : props.kind === "secondary" ? "btn-secondary" : "btn-ghost";
  return (
    <button
      type="button"
      className={BTN + " " + cls}
      disabled={props.disabled === true}
      onClick={props.onClick}
    >
      {props.label}
    </button>
  );
}

function Chip(props: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={props.active}
      className="chip min-h-11"
      style={props.active ? ACTIVE : BORDER}
      onClick={props.onClick}
    >
      {props.children}
    </button>
  );
}

function Card(props: { title: string; children: ReactNode }) {
  return (
    <section className="card space-y-3 p-4">
      <h2 className="text-base font-semibold">{props.title}</h2>
      {props.children}
    </section>
  );
}

function Field(props: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  hint?: string;
  numeric?: boolean;
  ltr?: boolean;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium">{props.label}</span>
      <input
        className="input min-h-11 w-full"
        value={props.value}
        maxLength={FIELD_MAX}
        placeholder={props.placeholder ?? ""}
        inputMode={props.numeric === true ? "numeric" : "text"}
        dir={props.ltr === true ? "ltr" : "auto"}
        onChange={(e) => props.onChange(e.target.value)}
      />
      {props.hint ? <span className="mt-1 block text-xs opacity-70">{props.hint}</span> : null}
    </label>
  );
}

function Render(props: { parts: Part[] }) {
  return (
    <>
      {props.parts.map((x, i) =>
        x.italic ? <i key={i}>{x.text}</i> : <span key={i}>{x.text}</span>,
      )}
    </>
  );
}

export default function CitationGeneratorTool() {
  const [draft, setDraft] = useState(() => defaultDraft());
  const [loaded, setLoaded] = useState(false);
  const [notice, setNotice] = useState("");
  const [bad, setBad] = useState(false);
  const [armed, setArmed] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);
  const topRef = useRef(null as unknown as HTMLDivElement);

  useEffect(() => {
    setDraft(loadDraft());
    setCanShare(typeof navigator.share === "function");
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) {
      return undefined;
    }
    const id = window.setTimeout(() => saveDraft(draft), 300);
    return () => window.clearTimeout(id);
  }, [draft, loaded]);

  useEffect(() => {
    return () => {
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
    };
  }, []);

  const src = draft.source;
  const style = draft.style;
  const styleLabel = STYLE_TEXT.find((x) => x.id === style)?.label ?? "APA 7";
  const styleHint = STYLE_TEXT.find((x) => x.id === style)?.hint ?? "";

  const ref = useMemo(() => formatReference(src, style), [src, style]);
  const inText = useMemo(() => formatInText(src, style), [src, style]);
  const warns = useMemo(() => checkSource(src, style), [src, style]);
  const blank = isBlank(src);
  const ordered = useMemo(
    () => (draft.sort ? sortSources(draft.list) : draft.list),
    [draft.list, draft.sort],
  );
  const listText = useMemo(
    () => listToText(draft.list, style, draft.sort),
    [draft.list, style, draft.sort],
  );

  function flash(message: string, isBad?: boolean) {
    window.clearTimeout(noticeTimer.current);
    setBad(isBad === true);
    setNotice(message);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 4200);
  }

  async function copyPlain(text: string, okMessage: string): Promise<void> {
    const ok = await copyText(text);
    flash(ok ? okMessage : T.copyFailed, !ok);
  }

  async function copyRich(plain: string, html: string, okMessage: string): Promise<void> {
    let done = false;
    try {
      if (typeof ClipboardItem === "function" && typeof navigator.clipboard.write === "function") {
        const item = new ClipboardItem({
          "text/html": new Blob([html], { type: "text/html" }),
          "text/plain": new Blob([plain], { type: "text/plain" }),
        });
        await navigator.clipboard.write([item]);
        done = true;
      }
    } catch {
      done = false;
    }
    if (done) {
      flash(okMessage);
      return;
    }
    const ok = await copyText(plain);
    flash(ok ? T.copiedPlainOnly : T.copyFailed, !ok);
  }

  function setStyle(id: string) {
    setDraft((prev) => ({ ...prev, style: id }));
  }

  function setType(id: string) {
    setDraft((prev) => ({ ...prev, source: { ...prev.source, type: id } }));
  }

  function patchSource(patch: Partial<Source>) {
    setDraft((prev) => ({ ...prev, source: { ...prev.source, ...patch } }));
  }

  function setAuthor(index: number, patch: Partial<Person>) {
    setDraft((prev) => ({
      ...prev,
      source: {
        ...prev.source,
        authors: prev.source.authors.map((a, k) => (k === index ? { ...a, ...patch } : a)),
      },
    }));
  }

  function addAuthor() {
    if (src.authors.length >= MAX_AUTHORS) {
      flash(T.authorMax, true);
      return;
    }
    setDraft((prev) => ({
      ...prev,
      source: { ...prev.source, authors: prev.source.authors.concat([{ first: "", last: "" }]) },
    }));
  }

  function removeAuthor(index: number) {
    setDraft((prev) => {
      const next = prev.source.authors.filter((a, k) => k !== index);
      return {
        ...prev,
        source: { ...prev.source, authors: next.length > 0 ? next : [{ first: "", last: "" }] },
      };
    });
  }

  function loadExample() {
    setDraft((prev) => ({
      ...prev,
      source: exampleSource(prev.nextId, prev.source.type),
      nextId: prev.nextId + 1,
    }));
    flash(T.exampleLoaded);
  }

  function clearForm() {
    setDraft((prev) => ({
      ...prev,
      source: emptySource(prev.nextId, prev.source.type),
      nextId: prev.nextId + 1,
    }));
    flash(T.formCleared);
  }

  function addToList() {
    if (!has(src.title)) {
      flash(T.needTitle, true);
      return;
    }
    if (draft.list.length >= MAX_SOURCES) {
      flash(T.listFull, true);
      return;
    }
    const count = draft.list.length + 1;
    setDraft((prev) => ({
      ...prev,
      list: prev.list.concat([prev.source]),
      source: emptySource(prev.nextId, prev.source.type),
      nextId: prev.nextId + 1,
    }));
    flash(T.added(count));
  }

  function editItem(id: number) {
    const item = draft.list.find((x) => x.id === id);
    if (!item) {
      return;
    }
    setDraft((prev) => ({
      ...prev,
      list: prev.list.filter((x) => x.id !== id),
      source: item,
    }));
    flash(T.editLoaded);
    if (topRef.current) {
      topRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function removeItem(id: number) {
    setDraft((prev) => ({ ...prev, list: prev.list.filter((x) => x.id !== id) }));
    flash(T.removed);
  }

  function toggleSort() {
    setDraft((prev) => ({ ...prev, sort: !prev.sort }));
  }

  function setTitleCase(mode: string) {
    const next = mode === "sentence" ? sentenceCase(src.title) : titleCase(src.title);
    patchSource({ title: next });
  }

  function downloadList(kind: string) {
    if (draft.list.length === 0) {
      flash(T.nothingToExport, true);
      return;
    }
    const base = "reference-list-" + style;
    if (kind === "html") {
      saveFile(base + ".html", listToHtml(draft.list, style, draft.sort, true), "text/html", false);
    } else {
      saveFile(base + ".txt", listText, "text/plain", true);
    }
    flash(T.saved);
  }

  async function shareList(): Promise<void> {
    if (listText.length === 0) {
      flash(T.nothingToExport, true);
      return;
    }
    try {
      await navigator.share({ title: T.shareTitle, text: listText });
    } catch {
      return;
    }
  }

  function copyListNow() {
    if (listText.length === 0) {
      flash(T.nothingToExport, true);
      return;
    }
    void copyPlain(listText, T.copiedList);
  }

  function copyListRich() {
    if (listText.length === 0) {
      flash(T.nothingToExport, true);
      return;
    }
    void copyRich(listText, listToHtml(draft.list, style, draft.sort, false), T.copiedItalics);
  }

  function resetAll() {
    if (!armed) {
      setArmed(true);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => setArmed(false), 5000);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    setDraft(defaultDraft());
    flash(T.resetDone);
  }

  const isWebsite = src.type === "website";
  const isBook = src.type === "book";
  const isArticle = src.type === "article";

  return (
    <div className="space-y-4" ref={topRef}>
      <p className="text-sm opacity-80">{T.intro}</p>

      <Card title={T.styleTitle}>
        <div className="flex flex-wrap gap-2">
          {STYLE_TEXT.map((st) => (
            <Chip key={st.id} active={style === st.id} onClick={() => setStyle(st.id)}>
              {st.label}
            </Chip>
          ))}
        </div>
        <p className="text-sm opacity-80">{styleHint}</p>
      </Card>

      <Card title={T.typeTitle}>
        <div className="flex flex-wrap gap-2">
          {TYPE_TEXT.map((ty) => (
            <Chip key={ty.id} active={src.type === ty.id} onClick={() => setType(ty.id)}>
              {ty.label}
            </Chip>
          ))}
        </div>
      </Card>

      <Card title={T.detailsTitle}>
        <div className="space-y-2">
          <p className="text-sm font-medium">{T.authorsLabel}</p>
          {src.authors.map((a, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
              <Field
                label={T.firstLabel}
                value={a.first}
                onChange={(v) => setAuthor(i, { first: v })}
              />
              <Field
                label={T.lastLabel}
                value={a.last}
                onChange={(v) => setAuthor(i, { last: v })}
              />
              <Btn label={T.removeAuthor} kind="ghost" onClick={() => removeAuthor(i)} />
            </div>
          ))}
          <div className="flex flex-wrap items-center gap-2">
            <Btn label={T.addAuthor} kind="secondary" onClick={addAuthor} />
            <span className="text-xs opacity-70">{T.authorLimit}</span>
          </div>
        </div>

        <Field
          label={T.orgLabel}
          value={src.org}
          onChange={(v) => patchSource({ org: v })}
          hint={T.orgHint}
        />

        <div className="space-y-2">
          <Field
            label={titleLabelFor(src.type)}
            value={src.title}
            onChange={(v) => patchSource({ title: v })}
            placeholder={T.titlePlaceholder}
            hint={titleHint(style)}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Btn label={T.sentenceCase} kind="ghost" onClick={() => setTitleCase("sentence")} />
            <Btn label={T.titleCase} kind="ghost" onClick={() => setTitleCase("title")} />
            <span className="text-xs opacity-70">{T.caseNote}</span>
          </div>
        </div>

        {isWebsite ? (
          <div className="space-y-3">
            <Field
              label={T.siteLabel}
              value={src.site}
              onChange={(v) => patchSource({ site: v })}
              placeholder={T.sitePlaceholder}
            />
            <Field
              label={T.publisherLabel}
              value={src.publisher}
              onChange={(v) => patchSource({ publisher: v })}
              hint={T.publisherWebHint}
            />
            <div className="grid grid-cols-3 gap-2">
              <Field
                label={T.yearLabel}
                value={src.year}
                onChange={(v) => patchSource({ year: v })}
                numeric={true}
                ltr={true}
              />
              <label className="block text-sm">
                <span className="mb-1 block font-medium">{T.monthLabel}</span>
                <select
                  className="input min-h-11 w-full"
                  value={src.month}
                  onChange={(e) => patchSource({ month: e.target.value })}
                >
                  <option value="">{T.monthNone}</option>
                  {MONTH_LABELS.map((m, i) => (
                    <option key={m} value={String(i + 1)}>
                      {m}
                    </option>
                  ))}
                </select>
              </label>
              <Field
                label={T.dayLabel}
                value={src.day}
                onChange={(v) => patchSource({ day: v })}
                numeric={true}
                ltr={true}
              />
            </div>
            <Field
              label={T.urlLabel}
              value={src.url}
              onChange={(v) => patchSource({ url: v })}
              placeholder="https://"
              ltr={true}
            />
            <div className="space-y-2">
              <label className="block text-sm">
                <span className="mb-1 block font-medium">{T.accessedLabel}</span>
                <input
                  type="date"
                  className="input min-h-11 w-full"
                  value={src.accessed}
                  onChange={(e) => patchSource({ accessed: e.target.value })}
                />
                <span className="mt-1 block text-xs opacity-70">{T.accessedHint}</span>
              </label>
              <Btn label={T.today} kind="ghost" onClick={() => patchSource({ accessed: todayIso() })} />
            </div>
          </div>
        ) : null}

        {isBook ? (
          <div className="space-y-3">
            <Field
              label={T.editionLabel}
              value={src.edition}
              onChange={(v) => patchSource({ edition: v })}
              hint={T.editionHint}
            />
            <Field
              label={T.publisherLabel}
              value={src.publisher}
              onChange={(v) => patchSource({ publisher: v })}
            />
            <Field
              label={T.placeLabel}
              value={src.place}
              onChange={(v) => patchSource({ place: v })}
            />
            <Field
              label={T.yearLabel}
              value={src.year}
              onChange={(v) => patchSource({ year: v })}
              numeric={true}
              ltr={true}
            />
          </div>
        ) : null}

        {isArticle ? (
          <div className="space-y-3">
            <Field
              label={T.journalLabel}
              value={src.journal}
              onChange={(v) => patchSource({ journal: v })}
            />
            <div className="grid grid-cols-3 gap-2">
              <Field
                label={T.volumeLabel}
                value={src.volume}
                onChange={(v) => patchSource({ volume: v })}
                ltr={true}
              />
              <Field
                label={T.issueLabel}
                value={src.issue}
                onChange={(v) => patchSource({ issue: v })}
                ltr={true}
              />
              <Field
                label={T.yearLabel}
                value={src.year}
                onChange={(v) => patchSource({ year: v })}
                numeric={true}
                ltr={true}
              />
            </div>
            <Field
              label={T.pagesLabel}
              value={src.pages}
              onChange={(v) => patchSource({ pages: v })}
              hint={T.pagesHint}
              ltr={true}
            />
            <Field
              label={T.doiLabel}
              value={src.doi}
              onChange={(v) => patchSource({ doi: v })}
              hint={T.doiHint}
              ltr={true}
            />
            <Field
              label={T.urlLabel}
              value={src.url}
              onChange={(v) => patchSource({ url: v })}
              placeholder="https://"
              ltr={true}
            />
          </div>
        ) : null}

        <div className="flex flex-wrap gap-2">
          <Btn label={T.loadExample} kind="secondary" onClick={loadExample} />
          <Btn label={T.clearForm} kind="ghost" onClick={clearForm} />
        </div>
      </Card>

      {warns.length > 0 && !blank ? (
        <div role="alert" className="space-y-1 rounded-lg border p-3 text-sm" style={AMBER}>
          {warns.map((id) => (
            <p key={id}>{WARN_TEXT[id] ?? id}</p>
          ))}
        </div>
      ) : null}

      <Card title={T.resultTitle}>
        {blank ? (
          <p className="text-sm opacity-80">{T.resultEmpty}</p>
        ) : (
          <div className="space-y-3">
            <div>
              <p className="text-xs font-medium uppercase opacity-70">
                {T.referenceLabel} ({styleLabel})
              </p>
              <div dir="auto" className="mt-1 rounded-lg border p-3 text-sm leading-relaxed" style={BORDER}>
                <div style={{ paddingInlineStart: "2em", textIndent: "-2em" }}>
                  <Render parts={ref} />
                </div>
              </div>
            </div>
            <div>
              <p className="text-xs font-medium uppercase opacity-70">{inTextLabelFor(style)}</p>
              <div dir="auto" className="mt-1 rounded-lg border p-3 text-sm" style={BORDER}>
                <Render parts={inText} />
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Btn
                label={T.copyReference}
                kind="primary"
                onClick={() => void copyPlain(partsToText(ref), T.copiedReference)}
              />
              <Btn
                label={T.copyItalics}
                kind="secondary"
                onClick={() =>
                  void copyRich(partsToText(ref), "<p>" + partsToHtml(ref) + "</p>", T.copiedItalics)
                }
              />
              <Btn
                label={T.copyInText}
                kind="ghost"
                onClick={() => void copyPlain(partsToText(inText), T.copiedInText)}
              />
              <Btn label={T.addToList} kind="secondary" onClick={addToList} />
            </div>
          </div>
        )}
      </Card>

      <Card title={T.listTitle}>
        {draft.list.length === 0 ? (
          <p className="text-sm opacity-80">{T.listEmpty}</p>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Chip active={draft.sort} onClick={toggleSort}>
                {T.sortLabel}
              </Chip>
              <span className="text-xs opacity-70">{styleHeading(style)}</span>
            </div>
            {ordered.map((item) => {
              const parts = formatReference(item, style);
              return (
                <div key={item.id} className="rounded-lg border p-3" style={BORDER}>
                  <div dir="auto" className="text-sm leading-relaxed">
                    <div style={{ paddingInlineStart: "2em", textIndent: "-2em" }}>
                      <Render parts={parts} />
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Btn
                      label={T.copy}
                      kind="secondary"
                      onClick={() => void copyPlain(partsToText(parts), T.copiedItem)}
                    />
                    <Btn label={T.edit} kind="ghost" onClick={() => editItem(item.id)} />
                    <Btn label={T.remove} kind="ghost" onClick={() => removeItem(item.id)} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <section className="card space-y-2 p-4">
        <h2 className="text-base font-semibold">{T.limitsTitle}</h2>
        <ul className="list-disc space-y-1 ps-5 text-sm opacity-90">
          {T.limits.map((line) => (
            <li key={line} className="text-start">
              {line}
            </li>
          ))}
        </ul>
      </section>

      <div
        className="sticky bottom-0 z-10 rounded-xl border p-2"
        style={{ background: "rgba(128,128,128,0.2)", backdropFilter: "blur(10px)", ...BORDER }}
      >
        <p className="px-1 text-sm font-medium">{T.barHeadline(draft.list.length)}</p>
        <p
          role="status"
          aria-live="polite"
          className="min-h-5 px-1 pb-1 text-sm"
          style={{ color: bad ? "#ef4444" : "inherit" }}
        >
          {notice}
        </p>
        <div className="flex gap-2 overflow-x-auto">
          <Btn label={T.copyList} kind="primary" onClick={copyListNow} />
          <Btn label={T.copyListItalics} kind="secondary" onClick={copyListRich} />
          <Btn label={T.downloadTxt} kind="ghost" onClick={() => downloadList("txt")} />
          <Btn label={T.downloadHtml} kind="ghost" onClick={() => downloadList("html")} />
          {canShare ? <Btn label={T.share} kind="ghost" onClick={() => void shareList()} /> : null}
          <Btn label={armed ? T.resetArmed : T.resetAll} kind="ghost" onClick={resetAll} />
        </div>
      </div>
    </div>
  );
}
