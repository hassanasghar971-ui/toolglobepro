"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  ALL_ID,
  TYPE_IDS,
  checkMail,
  cleanDomain,
  cleanSelector,
  countLevels,
  defaultSettings,
  displayData,
  emptyReport,
  findSelectors,
  formatTtl,
  isValidDomain,
  loadSettings,
  nameOf,
  parseIpv4,
  pushRecent,
  queryDns,
  reverseName,
  rowLine,
  saveSettings,
  statusKind,
  typeName,
  visibleAnswers,
} from "../../lib/dns-engine";
import type { DnsSettings, Finding, MailReport, TypeGroup } from "../../lib/dns-engine";
import {
  DNS_TEXT as T,
  LEVEL_TEXT,
  SERVER_TEXT,
  TAB_TEXT,
  TYPE_HELP,
  findingText,
  statusLine,
} from "../../lib/dns-text";

const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const RED = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };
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

function saveFile(name: string, text: string): void {
  const parts: BlobPart[] = ["\uFEFF", text];
  const blob = new Blob(parts, { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function serverLabel(id: string): string {
  return SERVER_TEXT.find((s) => s.id === id)?.label ?? id;
}

function levelStyle(level: string) {
  if (level === "pass") {
    return ACTIVE;
  }
  if (level === "warn") {
    return AMBER;
  }
  if (level === "fail") {
    return RED;
  }
  return BORDER;
}

function lookupText(name: string, groups: TypeGroup[], single: boolean): string {
  if (groups.length === 0) {
    return "";
  }
  const lines: string[] = [T.reportLookup(name), ""];
  groups.forEach((g) => {
    const rows = visibleAnswers(g.type, g.result, single);
    const kind = statusKind(g.result, rows.length);
    lines.push("[" + g.type + "] " + statusLine(kind, rows.length));
    rows.forEach((a) => lines.push("  " + rowLine(a)));
    lines.push("");
  });
  return lines.join("\n");
}

function mailText(report: MailReport): string {
  if (report.domain.length === 0) {
    return "";
  }
  const c = countLevels(report.findings);
  const lines: string[] = [T.reportMail(report.domain), T.mailSummary(c.pass, c.warn, c.fail), ""];
  report.findings.forEach((x) => {
    lines.push("[" + (LEVEL_TEXT[x.level] ?? x.level) + "] " + findingText(x.id, x.values));
  });
  lines.push("");
  lines.push(T.mxHeading + ": " + (report.mx.length > 0 ? report.mx.join(" ; ") : T.noneFound));
  lines.push(T.spfHeading + ": " + (report.spf.length > 0 ? report.spf : T.noneFound));
  lines.push(T.dmarcHeading + ": " + (report.dmarc.length > 0 ? report.dmarc : T.noneFound));
  if (report.selector.length > 0) {
    lines.push(T.dkimHeading + " (" + report.selector + "): " + (report.dkim.length > 0 ? report.dkim.join(" ; ") : T.noneFound));
  }
  return lines.join("\n") + "\n";
}

function reverseText(ip: string, groups: TypeGroup[]): string {
  if (groups.length === 0) {
    return "";
  }
  const lines: string[] = [T.reportReverse(ip), ""];
  groups.forEach((g) => {
    const rows = visibleAnswers(g.type, g.result, true);
    const kind = statusKind(g.result, rows.length);
    lines.push(statusLine(kind, rows.length));
    rows.forEach((a) => lines.push("  " + rowLine(a)));
  });
  return lines.join("\n") + "\n";
}

function Btn(props: {
  label: string;
  kind: string;
  onClick?: () => void;
  disabled?: boolean;
  submit?: boolean;
}) {
  const cls =
    props.kind === "primary" ? "btn-primary" : props.kind === "secondary" ? "btn-secondary" : "btn-ghost";
  return (
    <button
      type={props.submit === true ? "submit" : "button"}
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
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium">{props.label}</span>
      <input
        className="input min-h-11 w-full"
        value={props.value}
        maxLength={300}
        placeholder={props.placeholder ?? ""}
        inputMode="url"
        dir="ltr"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        onChange={(e) => props.onChange(e.target.value)}
      />
      {props.hint ? <span className="mt-1 block text-xs opacity-70">{props.hint}</span> : null}
    </label>
  );
}

function GroupView(props: { group: TypeGroup; single: boolean; onCopy: (t: string) => void }) {
  const r = props.group.result;
  const rows = visibleAnswers(props.group.type, r, props.single);
  const kind = statusKind(r, rows.length);
  const calm = kind === "ok" ? true : kind === "nodata";
  return (
    <div className="space-y-2 rounded-lg border p-3" style={BORDER}>
      <div>
        <p className="text-sm font-semibold">{props.group.type}</p>
        <p className="text-xs opacity-70">{TYPE_HELP[props.group.type] ?? ""}</p>
      </div>
      {calm ? (
        <p className="text-sm">{statusLine(kind, rows.length)}</p>
      ) : (
        <div role="alert" className="rounded-lg border p-2 text-sm" style={AMBER}>
          {statusLine(kind, rows.length)}
        </div>
      )}
      {rows.map((a, i) => (
        <div key={i} className="flex items-start justify-between gap-2 rounded-lg border p-2" style={BORDER}>
          <div className="min-w-0 text-sm">
            <p className="text-xs opacity-70">
              {nameOf(a) + " - " + typeName(a.type) + " - TTL " + formatTtl(a.ttl)}
            </p>
            <p dir="ltr" className="break-all font-mono">
              {displayData(a)}
            </p>
          </div>
          <Btn label={T.copy} kind="ghost" onClick={() => props.onCopy(displayData(a))} />
        </div>
      ))}
      {r.authenticated && rows.length > 0 ? <p className="text-xs opacity-70">{T.dnssec}</p> : null}
    </div>
  );
}

function RecordBox(props: { title: string; lines: string[]; onCopy: (t: string) => void }) {
  return (
    <div className="space-y-2 rounded-lg border p-3" style={BORDER}>
      <p className="text-sm font-semibold">{props.title}</p>
      {props.lines.length === 0 ? (
        <p className="text-sm opacity-70">{T.noneFound}</p>
      ) : (
        props.lines.map((line, i) => (
          <div key={i} className="flex items-start justify-between gap-2">
            <p dir="ltr" className="min-w-0 break-all font-mono text-sm">
              {line}
            </p>
            <Btn label={T.copy} kind="ghost" onClick={() => props.onCopy(line)} />
          </div>
        ))
      )}
    </div>
  );
}

export default function DnsLookupTool() {
  const [settings, setSettings] = useState(() => defaultSettings());
  const [loaded, setLoaded] = useState(false);
  const [domain, setDomain] = useState("");
  const [selector, setSelector] = useState("");
  const [ip, setIp] = useState("");
  const [busy, setBusy] = useState(false);
  const [groups, setGroups] = useState([] as TypeGroup[]);
  const [lookedUp, setLookedUp] = useState("");
  const [single, setSingle] = useState(false);
  const [mail, setMail] = useState(() => emptyReport());
  const [found, setFound] = useState([] as string[]);
  const [foundFor, setFoundFor] = useState("");
  const [revName, setRevName] = useState("");
  const [revGroups, setRevGroups] = useState([] as TypeGroup[]);
  const [notice, setNotice] = useState("");
  const [bad, setBad] = useState(false);
  const [armed, setArmed] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const runRef = useRef(0);
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);
  const resultRef = useRef(null as unknown as HTMLDivElement);

  useEffect(() => {
    setSettings(loadSettings());
    setCanShare(typeof navigator.share === "function");
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) {
      return undefined;
    }
    const id = window.setTimeout(() => saveSettings(settings), 300);
    return () => window.clearTimeout(id);
  }, [settings, loaded]);

  useEffect(() => {
    return () => {
      runRef.current += 1;
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
    };
  }, []);

  const tab = settings.tab;
  const server = settings.server;

  const reportText = useMemo(() => {
    if (tab === "mail") {
      return mailText(mail);
    }
    if (tab === "reverse") {
      return reverseText(revName, revGroups);
    }
    return lookupText(lookedUp, groups, single);
  }, [tab, mail, revName, revGroups, lookedUp, groups, single]);

  const counts = useMemo(() => countLevels(mail.findings), [mail]);

  const answeredBy = useMemo(() => {
    const list = tab === "reverse" ? revGroups : groups;
    const hit = list.find((g) => g.result.ok);
    return hit ? hit.result.server : "";
  }, [tab, groups, revGroups]);

  function patchSettings(patch: Partial<DnsSettings>) {
    setSettings((prev) => ({ ...prev, ...patch }));
  }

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

  function showResults() {
    window.setTimeout(() => {
      if (resultRef.current) {
        resultRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 80);
  }

  function remember(name: string) {
    setSettings((prev) => ({ ...prev, recent: pushRecent(prev.recent, name) }));
  }

  function startRun(): number {
    runRef.current += 1;
    setBusy(true);
    return runRef.current;
  }

  async function runLookup(nameArg: string): Promise<void> {
    const name = cleanDomain(nameArg.length > 0 ? nameArg : domain);
    if (!isValidDomain(name)) {
      flash(T.badDomain, true);
      return;
    }
    setDomain(name);
    const id = startRun();
    const types = settings.type === ALL_ID ? TYPE_IDS : [settings.type];
    const next = await Promise.all(
      types.map(async (ty) => ({ type: ty, result: await queryDns(name, ty, server) })),
    );
    if (id !== runRef.current) {
      return;
    }
    setGroups(next);
    setLookedUp(name);
    setSingle(types.length === 1);
    setBusy(false);
    remember(name);
    if (next.every((g) => !g.result.ok)) {
      flash(T.netFail, true);
    } else {
      showResults();
    }
  }

  async function runMail(): Promise<void> {
    const name = cleanDomain(domain);
    if (!isValidDomain(name)) {
      flash(T.badDomain, true);
      return;
    }
    const sel = cleanSelector(selector);
    if (selector.trim().length > 0 && sel.length === 0) {
      flash(T.badSelector, true);
      return;
    }
    setDomain(name);
    const id = startRun();
    const report = await checkMail(name, sel, server);
    if (id !== runRef.current) {
      return;
    }
    setMail(report);
    setBusy(false);
    remember(name);
    showResults();
  }

  async function runSelectors(): Promise<void> {
    const name = cleanDomain(domain);
    if (!isValidDomain(name)) {
      flash(T.badDomain, true);
      return;
    }
    setDomain(name);
    const id = startRun();
    const list = await findSelectors(name, server);
    if (id !== runRef.current) {
      return;
    }
    setFound(list);
    setFoundFor(name);
    setBusy(false);
  }

  async function runReverse(): Promise<void> {
    const nums = parseIpv4(ip);
    if (nums.length === 0) {
      flash(T.badIp, true);
      return;
    }
    const id = startRun();
    const result = await queryDns(reverseName(nums), "PTR", server);
    if (id !== runRef.current) {
      return;
    }
    setRevGroups([{ type: "PTR", result }]);
    setRevName(nums.join("."));
    setBusy(false);
    if (!result.ok) {
      flash(T.netFail, true);
    } else {
      showResults();
    }
  }

  function cancelRun() {
    runRef.current += 1;
    setBusy(false);
    flash(T.cancelled);
  }

  async function pasteInto(kind: string): Promise<void> {
    try {
      const text = await navigator.clipboard.readText();
      if (kind === "ip") {
        setIp(text.trim());
      } else {
        setDomain(text.trim());
      }
    } catch {
      flash(T.pasteFailed, true);
    }
  }

  function loadExample() {
    if (tab === "reverse") {
      setIp("8.8.8.8");
    } else {
      setDomain("example.com");
    }
  }

  function clearInputs() {
    runRef.current += 1;
    setBusy(false);
    if (tab === "reverse") {
      setIp("");
      setRevGroups([]);
      setRevName("");
    } else if (tab === "mail") {
      setDomain("");
      setSelector("");
      setMail(emptyReport());
      setFound([]);
      setFoundFor("");
    } else {
      setDomain("");
      setGroups([]);
      setLookedUp("");
    }
  }

  function fileName(): string {
    if (tab === "mail") {
      return "email-dns-check-" + mail.domain + ".txt";
    }
    if (tab === "reverse") {
      return "reverse-dns-" + revName.split(".").join("-") + ".txt";
    }
    return "dns-lookup-" + lookedUp + ".txt";
  }

  function download() {
    if (reportText.length === 0) {
      flash(T.nothingToExport, true);
      return;
    }
    saveFile(fileName(), reportText);
    flash(T.saved);
  }

  function copyAll() {
    if (reportText.length === 0) {
      flash(T.nothingToExport, true);
      return;
    }
    void copyPlain(reportText, T.copied);
  }

  async function shareReport(): Promise<void> {
    if (reportText.length === 0) {
      flash(T.nothingToExport, true);
      return;
    }
    try {
      await navigator.share({ title: T.shareTitle, text: reportText });
    } catch {
      return;
    }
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
    runRef.current += 1;
    setBusy(false);
    setSettings(defaultSettings());
    setDomain("");
    setSelector("");
    setIp("");
    setGroups([]);
    setLookedUp("");
    setMail(emptyReport());
    setFound([]);
    setFoundFor("");
    setRevName("");
    setRevGroups([]);
    flash(T.resetDone);
  }

  const hasResults = reportText.length > 0;
  const barName = tab === "mail" ? mail.domain : tab === "reverse" ? revName : lookedUp;
  const headline = busy ? T.barBusy : hasResults ? T.barReady(barName) : T.barIdle;

  const recentChips =
    settings.recent.length > 0 ? (
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs opacity-70">{T.recentLabel}</span>
        {settings.recent.map((r) => (
          <Chip
            key={r}
            active={false}
            onClick={() => {
              setDomain(r);
              if (tab === "lookup") {
                void runLookup(r);
              }
            }}
          >
            {r}
          </Chip>
        ))}
      </div>
    ) : null;

  const resolverChips = (
    <div className="space-y-1">
      <p className="text-sm font-medium">{T.resolverLabel}</p>
      <div className="flex flex-wrap gap-2">
        {SERVER_TEXT.map((s) => (
          <Chip key={s.id} active={server === s.id} onClick={() => patchSettings({ server: s.id })}>
            {s.label}
          </Chip>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <p className="text-sm opacity-80">{T.intro}</p>

      <div className="flex flex-wrap gap-2">
        {TAB_TEXT.map((t) => (
          <Chip key={t.id} active={tab === t.id} onClick={() => patchSettings({ tab: t.id })}>
            {t.label}
          </Chip>
        ))}
      </div>

      {tab === "lookup" ? (
        <Card title={T.lookupTitle}>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              void runLookup("");
            }}
          >
            <Field
              label={T.domainLabel}
              value={domain}
              onChange={setDomain}
              placeholder={T.domainPlaceholder}
              hint={T.domainHint}
            />
            <p className="text-xs opacity-70">{T.privacyNote}</p>
            {recentChips}
            <div className="space-y-1">
              <p className="text-sm font-medium">{T.typeLabel}</p>
              <div className="flex flex-wrap gap-2">
                <Chip active={settings.type === ALL_ID} onClick={() => patchSettings({ type: ALL_ID })}>
                  {T.allLabel}
                </Chip>
                {TYPE_IDS.map((ty) => (
                  <Chip key={ty} active={settings.type === ty} onClick={() => patchSettings({ type: ty })}>
                    {ty}
                  </Chip>
                ))}
              </div>
            </div>
            {resolverChips}
            <div className="flex flex-wrap gap-2">
              <Btn label={busy ? T.working : T.lookUp} kind="primary" submit={true} disabled={busy} />
              <Btn label={T.paste} kind="secondary" onClick={() => void pasteInto("domain")} />
              <Btn label={T.loadExample} kind="ghost" onClick={loadExample} />
              <Btn label={T.clear} kind="ghost" onClick={clearInputs} />
            </div>
          </form>
        </Card>
      ) : null}

      {tab === "mail" ? (
        <Card title={T.mailTitle}>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              void runMail();
            }}
          >
            <Field
              label={T.domainLabel}
              value={domain}
              onChange={setDomain}
              placeholder={T.domainPlaceholder}
              hint={T.domainHint}
            />
            <Field
              label={T.selectorLabel}
              value={selector}
              onChange={setSelector}
              placeholder={T.selectorPlaceholder}
              hint={T.selectorHint}
            />
            <p className="text-xs opacity-70">{T.privacyNote}</p>
            {recentChips}
            {resolverChips}
            <div className="flex flex-wrap gap-2">
              <Btn label={busy ? T.working : T.checkMail} kind="primary" submit={true} disabled={busy} />
              <Btn label={T.findSelectors} kind="secondary" onClick={() => void runSelectors()} disabled={busy} />
              <Btn label={T.paste} kind="secondary" onClick={() => void pasteInto("domain")} />
              <Btn label={T.loadExample} kind="ghost" onClick={loadExample} />
              <Btn label={T.clear} kind="ghost" onClick={clearInputs} />
            </div>
          </form>
          {foundFor.length > 0 ? (
            <div className="space-y-2 rounded-lg border p-3" style={BORDER}>
              {found.length === 0 ? (
                <p className="text-sm">{T.selectorsNone}</p>
              ) : (
                <>
                  <p className="text-sm">{T.selectorsFoundLabel}</p>
                  <div className="flex flex-wrap gap-2">
                    {found.map((s) => (
                      <Chip key={s} active={selector === s} onClick={() => setSelector(s)}>
                        {s}
                      </Chip>
                    ))}
                  </div>
                </>
              )}
            </div>
          ) : null}
        </Card>
      ) : null}

      {tab === "reverse" ? (
        <Card title={T.reverseTitle}>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              void runReverse();
            }}
          >
            <Field label={T.ipLabel} value={ip} onChange={setIp} placeholder={T.ipPlaceholder} />
            <p className="text-xs opacity-70">{T.privacyNote}</p>
            {resolverChips}
            <div className="flex flex-wrap gap-2">
              <Btn label={busy ? T.working : T.reverseBtn} kind="primary" submit={true} disabled={busy} />
              <Btn label={T.paste} kind="secondary" onClick={() => void pasteInto("ip")} />
              <Btn label={T.loadExample} kind="ghost" onClick={loadExample} />
              <Btn label={T.clear} kind="ghost" onClick={clearInputs} />
            </div>
          </form>
        </Card>
      ) : null}

      <div ref={resultRef}>
        {hasResults ? (
          <Card title={T.resultsTitle}>
            {answeredBy.length > 0 ? (
              <p className="text-xs opacity-70">{T.answeredBy(serverLabel(answeredBy))}</p>
            ) : null}

            {tab === "lookup"
              ? groups.map((g) => (
                  <GroupView
                    key={g.type}
                    group={g}
                    single={single}
                    onCopy={(t) => void copyPlain(t, T.copiedRow)}
                  />
                ))
              : null}

            {tab === "reverse"
              ? revGroups.map((g) => (
                  <GroupView
                    key={g.type}
                    group={g}
                    single={true}
                    onCopy={(t) => void copyPlain(t, T.copiedRow)}
                  />
                ))
              : null}

            {tab === "mail" ? (
              <div className="space-y-3">
                <p className="text-sm font-medium">{T.mailSummary(counts.pass, counts.warn, counts.fail)}</p>
                {mail.findings.map((x: Finding, i: number) => (
                  <div key={i} className="rounded-lg border p-3 text-sm" style={levelStyle(x.level)}>
                    <p className="font-medium">{LEVEL_TEXT[x.level] ?? x.level}</p>
                    <p>{findingText(x.id, x.values)}</p>
                  </div>
                ))}
                <RecordBox
                  title={T.mxHeading}
                  lines={mail.mx}
                  onCopy={(t) => void copyPlain(t, T.copiedRow)}
                />
                <RecordBox
                  title={T.spfHeading}
                  lines={mail.spf.length > 0 ? [mail.spf] : []}
                  onCopy={(t) => void copyPlain(t, T.copiedRow)}
                />
                <RecordBox
                  title={T.dmarcHeading}
                  lines={mail.dmarc.length > 0 ? [mail.dmarc] : []}
                  onCopy={(t) => void copyPlain(t, T.copiedRow)}
                />
                {mail.selector.length > 0 ? (
                  <RecordBox
                    title={T.dkimHeading + " (" + mail.selector + ")"}
                    lines={mail.dkim}
                    onCopy={(t) => void copyPlain(t, T.copiedRow)}
                  />
                ) : null}
              </div>
            ) : null}
          </Card>
        ) : null}
      </div>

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
        <p className="px-1 text-sm font-medium">{headline}</p>
        <p
          role="status"
          aria-live="polite"
          className="min-h-5 px-1 pb-1 text-sm"
          style={{ color: bad ? "#ef4444" : "inherit" }}
        >
          {notice}
        </p>
        <div className="flex gap-2 overflow-x-auto">
          {busy ? <Btn label={T.cancel} kind="secondary" onClick={cancelRun} /> : null}
          <Btn label={T.copyResults} kind="primary" onClick={copyAll} />
          <Btn label={T.downloadTxt} kind="ghost" onClick={download} />
          {canShare ? <Btn label={T.share} kind="ghost" onClick={() => void shareReport()} /> : null}
          <Btn label={armed ? T.resetArmed : T.resetAll} kind="ghost" onClick={resetAll} />
        </div>
      </div>
    </div>
  );
}
