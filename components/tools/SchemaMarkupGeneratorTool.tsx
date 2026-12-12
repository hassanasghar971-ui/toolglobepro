"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { BuildResult, FieldSpec, Issue } from "../../lib/schema-markup-engine";
import {
  DEFAULT_SETTINGS,
  FIELD_SPECS,
  MAX_CRUMBS,
  MAX_FAQS,
  MAX_FIELD_CHARS,
  SELECT_OPTIONS,
  TYPE_IDS,
  applyExample,
  buildSchema,
  crumbsFromUrl,
  emptyData,
  isEmptyForm,
  loadDraft,
  loadSettings,
  resetType,
  saveDraft,
  saveSettings,
} from "../../lib/schema-markup-engine";
import { SCHEMA_TEXT } from "../../lib/schema-markup-text";

const T = SCHEMA_TEXT;

const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const amberStyle = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const redStyle = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };
const barStyle = {
  borderColor: "rgba(128,128,128,0.35)",
  background: "rgba(128,128,128,0.2)",
  backdropFilter: "blur(10px)",
};

const BTN =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard) {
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

function saveFile(name: string, text: string, mime: string): void {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 4000);
}

function shortKey(key: string): string {
  const dot = key.indexOf(".");
  return dot < 0 ? key : key.slice(dot + 1);
}

function fieldLabel(key: string): string {
  return T.fieldLabels[key] ?? T.fieldLabels[shortKey(key)] ?? shortKey(key);
}

function fieldHint(key: string): string {
  return T.fieldHints[key] ?? T.fieldHints[shortKey(key)] ?? "";
}

function optionLabel(key: string, value: string): string {
  if (key === "event.offset") {
    return value === "" ? T.noTimeZone : "UTC" + value;
  }
  return T.optionLabels[value] ?? value;
}

function issueText(item: Issue): string {
  const template = T.issues[item.code] ?? item.code;
  const label = item.field === "" ? "" : fieldLabel(item.field);
  return template.replace("{label}", label).replace("{row}", String(item.row));
}

function Chip(props: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      className="chip min-h-11 shrink-0"
      aria-pressed={props.active}
      style={props.active ? activeStyle : borderStyle}
      onClick={props.onClick}
    >
      {props.label}
    </button>
  );
}

function Btn(props: { label: string; kind: string; onClick: () => void; disabled?: boolean }) {
  const cls = props.kind === "primary" ? "btn-primary" : props.kind === "ghost" ? "btn-ghost" : "btn-secondary";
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

function Control(props: {
  spec: FieldSpec;
  id: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
}) {
  const kind = props.spec.kind;
  const decimal = kind === "price" ? true : kind === "rating";
  if (kind === "select") {
    const options = SELECT_OPTIONS[props.spec.key] ?? [];
    return (
      <select
        id={props.id}
        className="input min-h-11 w-full"
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {optionLabel(props.spec.key, o)}
          </option>
        ))}
      </select>
    );
  }
  if (kind === "area") {
    return (
      <textarea
        id={props.id}
        className="input w-full"
        rows={4}
        dir="auto"
        maxLength={MAX_FIELD_CHARS}
        placeholder={props.placeholder}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
      />
    );
  }
  if (kind === "url") {
    return (
      <input
        id={props.id}
        type="url"
        inputMode="url"
        dir="ltr"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        maxLength={1000}
        className="input min-h-11 w-full"
        placeholder={props.placeholder}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
      />
    );
  }
  if (kind === "email") {
    return (
      <input
        id={props.id}
        type="email"
        inputMode="email"
        dir="ltr"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        maxLength={200}
        className="input min-h-11 w-full"
        placeholder={props.placeholder}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
      />
    );
  }
  if (kind === "tel") {
    return (
      <input
        id={props.id}
        type="tel"
        inputMode="tel"
        dir="ltr"
        maxLength={40}
        className="input min-h-11 w-full"
        placeholder={props.placeholder}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
      />
    );
  }
  if (kind === "date") {
    return (
      <input
        id={props.id}
        type="date"
        dir="ltr"
        className="input min-h-11 w-full"
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
      />
    );
  }
  if (kind === "datetime") {
    return (
      <input
        id={props.id}
        type="datetime-local"
        dir="ltr"
        className="input min-h-11 w-full"
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
      />
    );
  }
  if (decimal) {
    return (
      <input
        id={props.id}
        type="text"
        inputMode="decimal"
        dir="ltr"
        maxLength={20}
        className="input min-h-11 w-full"
        placeholder={props.placeholder}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
      />
    );
  }
  if (kind === "count") {
    return (
      <input
        id={props.id}
        type="text"
        inputMode="numeric"
        dir="ltr"
        maxLength={12}
        className="input min-h-11 w-full"
        placeholder={props.placeholder}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
      />
    );
  }
  return (
    <input
      id={props.id}
      type="text"
      dir="auto"
      maxLength={500}
      className="input min-h-11 w-full"
      placeholder={props.placeholder}
      value={props.value}
      onChange={(e) => props.onChange(e.target.value)}
    />
  );
}

function FieldRow(props: { spec: FieldSpec; value: string; onChange: (value: string) => void }) {
  const id = "sg-" + props.spec.key.replace(".", "-");
  return (
    <div className={props.spec.kind === "area" ? "sm:col-span-2" : ""}>
      <label htmlFor={id} className="mb-1 flex items-baseline justify-between gap-2 text-sm font-medium">
        <span>{fieldLabel(props.spec.key)}</span>
        <span className="text-xs opacity-70">{T.needText[props.spec.need] ?? ""}</span>
      </label>
      <Control
        spec={props.spec}
        id={id}
        value={props.value}
        placeholder={fieldHint(props.spec.key)}
        onChange={props.onChange}
      />
    </div>
  );
}

export default function SchemaMarkupGeneratorTool() {
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState(DEFAULT_SETTINGS.tab);
  const [pretty, setPretty] = useState(DEFAULT_SETTINGS.pretty);
  const [wrap, setWrap] = useState(DEFAULT_SETTINGS.wrap);
  const [data, setData] = useState(() => emptyData());
  const [notice, setNotice] = useState({ text: "", bad: false });
  const [armed, setArmed] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [addressText, setAddressText] = useState("");
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);

  useEffect(() => {
    const s = loadSettings();
    setTab(s.tab);
    setPretty(s.pretty);
    setWrap(s.wrap);
    setData(loadDraft());
    setCanShare(typeof navigator.share === "function");
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) {
      return undefined;
    }
    saveSettings({ tab: tab, pretty: pretty, wrap: wrap });
    return undefined;
  }, [loaded, tab, pretty, wrap]);

  useEffect(() => {
    if (!loaded) {
      return undefined;
    }
    const id = window.setTimeout(() => {
      saveDraft(data);
    }, 300);
    return () => {
      window.clearTimeout(id);
    };
  }, [loaded, data]);

  useEffect(() => {
    return () => {
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
    };
  }, []);

  const built = useMemo((): BuildResult => buildSchema(tab, data, pretty, wrap), [tab, data, pretty, wrap]);
  const empty = isEmptyForm(tab, data);
  const tabName = T.tabs[tab] ?? tab;
  const specs = FIELD_SPECS[tab] ?? [];

  function flash(text: string, bad: boolean) {
    setNotice({ text: text, bad: bad });
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => {
      setNotice({ text: "", bad: false });
    }, 4200);
  }

  function setField(key: string, value: string) {
    setData((prev) => ({
      fields: { ...prev.fields, [key]: value },
      faqs: prev.faqs,
      crumbs: prev.crumbs,
    }));
  }

  function setFaq(index: number, part: string, value: string) {
    setData((prev) => ({
      fields: prev.fields,
      faqs: prev.faqs.map((row, i) =>
        i === index ? { q: part === "q" ? value : row.q, a: part === "a" ? value : row.a } : row,
      ),
      crumbs: prev.crumbs,
    }));
  }

  function addFaq() {
    if (data.faqs.length >= MAX_FAQS) {
      flash(T.rowsFull, true);
      return;
    }
    setData((prev) => ({
      fields: prev.fields,
      faqs: prev.faqs.concat([{ q: "", a: "" }]),
      crumbs: prev.crumbs,
    }));
  }

  function removeFaq(index: number) {
    setData((prev) => {
      const next = prev.faqs.filter((_row, i) => i !== index);
      return {
        fields: prev.fields,
        faqs: next.length === 0 ? [{ q: "", a: "" }] : next,
        crumbs: prev.crumbs,
      };
    });
  }

  function setCrumb(index: number, part: string, value: string) {
    setData((prev) => ({
      fields: prev.fields,
      faqs: prev.faqs,
      crumbs: prev.crumbs.map((row, i) =>
        i === index
          ? { name: part === "name" ? value : row.name, url: part === "url" ? value : row.url }
          : row,
      ),
    }));
  }

  function addCrumb() {
    if (data.crumbs.length >= MAX_CRUMBS) {
      flash(T.rowsFull, true);
      return;
    }
    setData((prev) => ({
      fields: prev.fields,
      faqs: prev.faqs,
      crumbs: prev.crumbs.concat([{ name: "", url: "" }]),
    }));
  }

  function removeCrumb(index: number) {
    setData((prev) => {
      const next = prev.crumbs.filter((_row, i) => i !== index);
      return {
        fields: prev.fields,
        faqs: prev.faqs,
        crumbs: next.length === 0 ? [{ name: "", url: "" }] : next,
      };
    });
  }

  function onBuildCrumbs() {
    const rows = crumbsFromUrl(addressText, T.homeName);
    if (rows.length === 0) {
      flash(T.crumbsBad, true);
      return;
    }
    setData((prev) => ({ fields: prev.fields, faqs: prev.faqs, crumbs: rows }));
    flash(T.crumbsBuilt, false);
  }

  function onExample() {
    setData((prev) => applyExample(tab, prev, T.exampleFields, T.exampleFaqs, T.exampleCrumbs));
    flash(T.exampleLoaded, false);
  }

  function onClearForm() {
    setData((prev) => resetType(tab, prev));
    flash(T.cleared, false);
  }

  async function onCopyCode() {
    if (empty) {
      flash(T.nothingYet, true);
      return;
    }
    const ok = await copyText(built.code);
    if (!ok) {
      flash(T.copyFailed, true);
      return;
    }
    if (built.errors > 0) {
      flash(T.copiedWithProblems, true);
      return;
    }
    flash(T.copied, false);
  }

  async function onCopyJson() {
    if (empty) {
      flash(T.nothingYet, true);
      return;
    }
    const ok = await copyText(built.json);
    flash(ok ? T.jsonCopied : T.copyFailed, !ok);
  }

  function onDownload() {
    if (empty) {
      flash(T.nothingYet, true);
      return;
    }
    const name = T.fileBase + tab + (wrap ? ".html" : ".json");
    saveFile(name, built.code, wrap ? "text/html" : "application/json");
    flash(T.downloaded, false);
  }

  async function onShare() {
    if (empty) {
      flash(T.nothingYet, true);
      return;
    }
    try {
      await navigator.share({ title: T.shareTitle, text: built.code });
      flash(T.shared, false);
    } catch {
      return;
    }
  }

  function onReset() {
    if (!armed) {
      setArmed(true);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => {
        setArmed(false);
      }, 5000);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    setData(emptyData());
    flash(T.resetDone, false);
  }

  const headline = empty
    ? T.headlineEmpty
    : built.errors > 0
      ? T.headlineErrors(built.errors)
      : built.warnings > 0
        ? T.headlineWarnings(tabName, built.warnings)
        : T.headlineReady(tabName);

  return (
    <div className="space-y-4">
      <section className="card space-y-3 p-4">
        <h2 className="text-lg font-semibold">{T.introTitle}</h2>
        <p className="text-sm opacity-80">{T.introHint}</p>
        <h3 className="text-sm font-semibold">{T.stepType}</h3>
        <div className="flex flex-wrap gap-2">
          {TYPE_IDS.map((id) => (
            <Chip key={id} label={T.tabs[id] ?? id} active={tab === id} onClick={() => setTab(id)} />
          ))}
        </div>
        <p className="text-sm opacity-80">{T.tabHints[tab] ?? ""}</p>
      </section>

      <section className="card space-y-3 p-4">
        <h3 className="text-sm font-semibold">{T.stepForm}</h3>
        <div className="flex flex-wrap gap-2">
          <Btn label={T.btnLoadExample} kind="secondary" onClick={onExample} />
          <Btn label={T.btnClearForm} kind="ghost" onClick={onClearForm} />
        </div>

        {tab === "faq" ? (
          <div className="space-y-3">
            {data.faqs.map((row, index) => (
              <div key={index} className="space-y-2 rounded-lg border p-3" style={borderStyle}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium">{T.questionN(index + 1)}</span>
                  <Btn label={T.btnRemove} kind="ghost" onClick={() => removeFaq(index)} />
                </div>
                <input
                  type="text"
                  dir="auto"
                  maxLength={500}
                  className="input min-h-11 w-full"
                  aria-label={T.faqQuestion + " " + (index + 1)}
                  placeholder={T.faqQuestion}
                  value={row.q}
                  onChange={(e) => setFaq(index, "q", e.target.value)}
                />
                <textarea
                  rows={3}
                  dir="auto"
                  maxLength={MAX_FIELD_CHARS}
                  className="input w-full"
                  aria-label={T.faqAnswer + " " + (index + 1)}
                  placeholder={T.faqAnswer}
                  value={row.a}
                  onChange={(e) => setFaq(index, "a", e.target.value)}
                />
              </div>
            ))}
            <Btn label={T.btnAddQuestion} kind="secondary" onClick={addFaq} />
          </div>
        ) : null}

        {tab === "breadcrumb" ? (
          <div className="space-y-3">
            <div className="space-y-2 rounded-lg border p-3" style={borderStyle}>
              <label htmlFor="sg-address" className="block text-sm font-medium">
                {T.addressLabel}
              </label>
              <input
                id="sg-address"
                type="url"
                inputMode="url"
                dir="ltr"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                maxLength={1000}
                className="input min-h-11 w-full"
                placeholder={T.addressPlaceholder}
                value={addressText}
                onChange={(e) => setAddressText(e.target.value)}
              />
              <p className="text-xs opacity-70">{T.addressHelp}</p>
              <Btn label={T.btnBuildFromAddress} kind="secondary" onClick={onBuildCrumbs} />
            </div>
            {data.crumbs.map((row, index) => (
              <div key={index} className="space-y-2 rounded-lg border p-3" style={borderStyle}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium">{T.levelN(index + 1)}</span>
                  <Btn label={T.btnRemove} kind="ghost" onClick={() => removeCrumb(index)} />
                </div>
                <input
                  type="text"
                  dir="auto"
                  maxLength={300}
                  className="input min-h-11 w-full"
                  aria-label={T.levelN(index + 1)}
                  placeholder={T.crumbNamePlaceholder}
                  value={row.name}
                  onChange={(e) => setCrumb(index, "name", e.target.value)}
                />
                <input
                  type="url"
                  inputMode="url"
                  dir="ltr"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  maxLength={1000}
                  className="input min-h-11 w-full"
                  aria-label={T.levelN(index + 1) + " URL"}
                  placeholder={T.crumbUrlPlaceholder}
                  value={row.url}
                  onChange={(e) => setCrumb(index, "url", e.target.value)}
                />
              </div>
            ))}
            <Btn label={T.btnAddLevel} kind="secondary" onClick={addCrumb} />
          </div>
        ) : null}

        {specs.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {specs.map((spec) => (
              <FieldRow
                key={spec.key}
                spec={spec}
                value={data.fields[spec.key] ?? ""}
                onChange={(value) => setField(spec.key, value)}
              />
            ))}
          </div>
        ) : null}
      </section>

      <section className="card space-y-3 p-4">
        <h3 className="text-sm font-semibold">{T.stepChecks}</h3>
        <div className="space-y-2" aria-live="polite">
          {empty ? (
            <p className="text-sm opacity-80">{T.checksEmpty}</p>
          ) : built.issues.length === 0 ? (
            <div className="rounded-lg border p-3 text-sm" style={activeStyle}>
              {T.allGood}
            </div>
          ) : (
            built.issues.map((item, i) => (
              <div
                key={item.code + "-" + item.field + "-" + i}
                className="rounded-lg border p-2 text-sm"
                style={item.level === "error" ? redStyle : amberStyle}
              >
                <strong>{item.level === "error" ? T.errorWord : T.tipWord}: </strong>
                {issueText(item)}
              </div>
            ))
          )}
        </div>
      </section>

      <section className="card space-y-3 p-4">
        <h3 className="text-sm font-semibold">{T.stepCode}</h3>
        <div className="flex flex-wrap gap-2">
          <Chip label={T.optPretty} active={pretty} onClick={() => setPretty(!pretty)} />
          <Chip label={T.optWrap} active={wrap} onClick={() => setWrap(!wrap)} />
        </div>
        {empty ? (
          <p className="text-sm opacity-80">{T.outputEmpty}</p>
        ) : (
          <pre
            className="max-h-96 overflow-auto rounded-lg border p-3 text-xs"
            dir="ltr"
            style={borderStyle}
          >
            <code>{built.code}</code>
          </pre>
        )}
        <div className="flex flex-wrap gap-2">
          <Btn label={T.btnCopyCode} kind="primary" onClick={() => void onCopyCode()} />
          <Btn label={T.btnCopyJson} kind="secondary" onClick={() => void onCopyJson()} />
          <Btn label={T.btnDownload} kind="secondary" onClick={onDownload} />
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href="https://search.google.com/test/rich-results"
            target="_blank"
            rel="noopener noreferrer"
            className={BTN + " btn-ghost"}
          >
            {T.linkRichTest}
          </a>
          <a
            href="https://validator.schema.org/"
            target="_blank"
            rel="noopener noreferrer"
            className={BTN + " btn-ghost"}
          >
            {T.linkValidator}
          </a>
        </div>
      </section>

      <section className="card space-y-2 p-4">
        <h3 className="text-sm font-semibold">{T.limitsTitle}</h3>
        <ul className="list-disc space-y-1 ps-5 text-sm opacity-90">
          {T.limits.map((line) => (
            <li key={line} className="text-start">
              {line}
            </li>
          ))}
        </ul>
      </section>

      <div className="sticky bottom-0 z-10 space-y-2 rounded-xl border p-2" style={barStyle}>
        <div role="status" aria-live="polite">
          {notice.text !== "" ? (
            <div
              className="rounded-lg border px-3 py-2 text-sm"
              style={notice.bad ? amberStyle : activeStyle}
            >
              {notice.text}
            </div>
          ) : null}
        </div>
        <p className="px-1 text-sm font-medium">{headline}</p>
        <div className="flex flex-wrap gap-2">
          <Btn label={T.btnCopyCode} kind="primary" onClick={() => void onCopyCode()} />
          <Btn label={T.btnDownload} kind="secondary" onClick={onDownload} />
          {canShare ? <Btn label={T.btnShare} kind="secondary" onClick={() => void onShare()} /> : null}
          <Btn label={armed ? T.btnResetSure : T.btnReset} kind="ghost" onClick={onReset} />
        </div>
      </div>
    </div>
  );
}
