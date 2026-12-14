"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  BOT_IDS,
  EXAMPLE_BASE,
  EXAMPLE_PATHS,
  EXAMPLE_URLS,
  FREQ_IDS,
  LASTMOD_IDS,
  MAX_BOX,
  MAX_ROBOTS_INPUT,
  MAX_URL_INPUT,
  PRESET_IDS,
  PRIORITY_IDS,
  TAB_IDS,
  addLine,
  baseOriginOf,
  buildRobots,
  buildSitemap,
  checkBuilder,
  defaultSettings,
  exampleBuilder,
  exampleRobots,
  getPreset,
  lastmodValue,
  loadSettings,
  parseRobots,
  pickGroups,
  saveSettings,
  sitemapLineFor,
  splitTestPaths,
  testPath,
  todayString,
} from "../../lib/robots-engine";
import type { Settings } from "../../lib/robots-engine";
import {
  BOT_TEXT,
  FREQ_TEXT,
  LASTMOD_TEXT,
  PRESET_TEXT,
  PRIORITY_TEXT,
  PROBLEM_TEXT,
  ROBOTS_TEXT as T,
  TAB_HINT,
  TAB_TEXT,
} from "../../lib/robots-text";

const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const RED = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };
const BLUE = { borderColor: "rgba(59,130,246,0.8)", background: "rgba(59,130,246,0.15)" };
const BAR = { background: "rgba(128,128,128,0.2)", backdropFilter: "blur(10px)" };
const RED_TEXT = { color: "rgb(239,68,68)" };
const BTN =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const PREVIEW_CHARS = 3000;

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
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return legacyCopy(text);
  }
}

function saveFile(name: string, text: string, mime: string): void {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function Btn(props: { label: string; kind: string; disabled?: boolean; onClick: () => void }) {
  const cls =
    props.kind === "primary" ? "btn-primary" : props.kind === "secondary" ? "btn-secondary" : "btn-ghost";
  return (
    <button
      type="button"
      className={cls + " " + BTN}
      disabled={props.disabled === true}
      onClick={props.onClick}
    >
      {props.label}
    </button>
  );
}

function Chip(props: { label: string; on: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      className="chip min-h-11 shrink-0 whitespace-nowrap"
      style={props.on ? ACTIVE : BORDER}
      aria-pressed={props.on}
      onClick={props.onClick}
    >
      {props.label}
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

function Note(props: { tone: string; children: ReactNode }) {
  const style = props.tone === "bad" ? RED : props.tone === "warn" ? AMBER : BLUE;
  return (
    <div role="status" className="rounded-lg border p-3 text-sm" style={style}>
      {props.children}
    </div>
  );
}

export default function RobotsTxtGeneratorTool() {
  const [settings, setSettings] = useState(() => defaultSettings());
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState("builder");
  const [robotsIn, setRobotsIn] = useState("");
  const [pathsIn, setPathsIn] = useState("");
  const [botChoice, setBotChoice] = useState("Googlebot");
  const [customBot, setCustomBot] = useState("");
  const [urlsIn, setUrlsIn] = useState("");
  const [notice, setNotice] = useState({ text: "", bad: false });
  const [armed, setArmed] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [today] = useState(() => todayString());
  const noticeTimer = useRef(0);
  const topRef = useRef(null as unknown as HTMLDivElement);

  useEffect(() => {
    setSettings(loadSettings());
    setLoaded(true);
    setCanShare(typeof navigator.share === "function");
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) {
      return undefined;
    }
    const id = window.setTimeout(() => saveSettings(settings), 300);
    return () => window.clearTimeout(id);
  }, [loaded, settings]);

  useEffect(() => {
    return () => window.clearTimeout(noticeTimer.current);
  }, []);

  useEffect(() => {
    if (!armed) {
      return undefined;
    }
    const id = window.setTimeout(() => setArmed(false), 5000);
    return () => window.clearTimeout(id);
  }, [armed]);

  const robotsOut = useMemo(() => buildRobots(settings), [settings]);
  const problems = useMemo(() => checkBuilder(settings), [settings]);
  const parsed = useMemo(() => parseRobots(robotsIn.slice(0, MAX_ROBOTS_INPUT)), [robotsIn]);
  const testPaths = useMemo(() => splitTestPaths(pathsIn), [pathsIn]);
  const agentName = botChoice === "custom" ? customBot : botChoice;
  const picked = useMemo(() => pickGroups(parsed, agentName), [parsed, agentName]);
  const results = useMemo(
    () => testPaths.map((p) => ({ path: p, verdict: testPath(picked, p) })),
    [picked, testPaths],
  );
  const blockedCount = results.filter((r) => !r.verdict.allowed).length;
  const lastmod = lastmodValue(settings.lastmodMode, settings.lastmodDate, today);
  const sitemap = useMemo(
    () =>
      buildSitemap(urlsIn, {
        base: settings.base,
        freq: settings.freq,
        priority: settings.priority,
        lastmod,
        keepQuery: settings.keepQuery,
      }),
    [urlsIn, settings.base, settings.freq, settings.priority, lastmod, settings.keepQuery],
  );

  const robotsLines = robotsOut.split("\n").filter((l) => l.trim() !== "").length;
  const warningCount = problems.filter((p) => p.level !== "info").length;
  const resultsText = results
    .map(
      (r) =>
        r.path +
        " : " +
        (r.verdict.allowed ? T.allowed : T.blocked) +
        (r.verdict.rule === "" ? "" : " (" + r.verdict.rule + ")"),
    )
    .join("\n");

  const patch = (p: Partial<Settings>): void => {
    setSettings((prev) => ({ ...prev, ...p }));
  };

  const flash = (text: string, bad?: boolean): void => {
    setNotice({ text, bad: bad === true });
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice({ text: "", bad: false }), 4200);
  };

  const goTab = (id: string): void => {
    setTab(id);
    window.setTimeout(() => {
      const el = topRef.current;
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 60);
  };

  const doCopy = async (text: string, okText: string): Promise<void> => {
    const ok = await copyText(text);
    flash(ok ? okText : T.copyFailed, !ok);
  };

  const pasteInto = async (apply: (text: string) => void, max: number): Promise<void> => {
    try {
      const text = await navigator.clipboard.readText();
      if (text.trim() === "") {
        flash(T.clipboardEmpty, true);
        return;
      }
      apply(text.slice(0, max));
      flash(T.pasted);
    } catch {
      flash(T.pasteBlocked, true);
    }
  };

  const doShare = async (): Promise<void> => {
    const text = tab === "sitemap" ? sitemap.xml : tab === "tester" ? resultsText : robotsOut;
    if (text === "") {
      flash(T.nothingToShare, true);
      return;
    }
    try {
      await navigator.share({ text: text.slice(0, 20000) });
    } catch {
      return;
    }
  };

  const applyPreset = (id: string): void => {
    const data = getPreset(id);
    patch({ disallow: data.disallow, allow: data.allow });
  };

  const presetOn = (id: string): boolean => {
    const data = getPreset(id);
    return data.disallow === settings.disallow && data.allow === settings.allow;
  };

  const loadExample = (): void => {
    if (tab === "builder") {
      patch(exampleBuilder());
    } else if (tab === "tester") {
      setRobotsIn(exampleRobots());
      setPathsIn(EXAMPLE_PATHS.join("\n"));
      setBotChoice("Googlebot");
    } else {
      patch({ base: EXAMPLE_BASE });
      setUrlsIn(EXAMPLE_URLS.join("\n"));
    }
    flash(T.exampleLoaded);
  };

  const useBuilderOutput = (): void => {
    setRobotsIn(robotsOut);
    goTab("tester");
    flash(T.loadedBuilder);
  };

  const addSitemapToRobots = (): void => {
    const line = sitemapLineFor(settings.base, sitemap.urls);
    if (line === "") {
      flash(T.needBase, true);
      return;
    }
    patch({ sitemaps: addLine(settings.sitemaps, line) });
    goTab("builder");
    flash(T.sitemapAdded);
  };

  const resetAll = (): void => {
    if (!armed) {
      setArmed(true);
      flash(T.resetAsk);
      return;
    }
    setArmed(false);
    setSettings(defaultSettings());
    setRobotsIn("");
    setPathsIn("");
    setUrlsIn("");
    setCustomBot("");
    setBotChoice("Googlebot");
    flash(T.resetDone);
  };

  let headline = "";
  if (tab === "builder") {
    headline = T.builderHeadline(robotsLines, warningCount);
  } else if (tab === "tester") {
    headline =
      results.length === 0 ? T.testerEmpty : T.testerHeadline(results.length - blockedCount, blockedCount);
  } else {
    headline = sitemap.urls.length === 0 ? T.sitemapEmpty : T.sitemapHeadline(sitemap.urls.length);
  }

  return (
    <div className="space-y-4">
      <div ref={topRef} className="space-y-2">
        <div className="flex gap-2 overflow-x-auto pb-1" role="tablist">
          {TAB_IDS.map((id) => (
            <Chip key={id} label={TAB_TEXT[id] ?? id} on={tab === id} onClick={() => goTab(id)} />
          ))}
        </div>
        <p className="text-sm opacity-80">{TAB_HINT[tab] ?? ""}</p>
      </div>

      {tab === "builder" ? (
        <div className="space-y-4">
          <Card title={T.stepPreset}>
            <p className="text-sm opacity-80">{T.presetHelp}</p>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {PRESET_IDS.map((id) => (
                <Chip
                  key={id}
                  label={PRESET_TEXT[id] ?? id}
                  on={presetOn(id)}
                  onClick={() => applyPreset(id)}
                />
              ))}
            </div>
            <p className="text-xs opacity-70">{T.presetNote}</p>
          </Card>

          <Card title={T.stepRules}>
            <label className="block space-y-1 text-sm">
              <span className="font-medium">{T.agentLabel}</span>
              <input
                className="input w-full"
                dir="ltr"
                value={settings.agent}
                onChange={(e) => patch({ agent: e.target.value.slice(0, 80) })}
              />
              <span className="text-xs opacity-70">{T.agentHelp}</span>
            </label>
            <label className="block space-y-1 text-sm">
              <span className="font-medium">{T.disallowLabel}</span>
              <textarea
                className="input min-h-28 w-full font-mono text-sm"
                dir="ltr"
                rows={5}
                placeholder={T.disallowPlaceholder}
                value={settings.disallow}
                onChange={(e) => patch({ disallow: e.target.value.slice(0, MAX_BOX) })}
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="font-medium">{T.allowLabel}</span>
              <textarea
                className="input min-h-20 w-full font-mono text-sm"
                dir="ltr"
                rows={3}
                placeholder={T.allowPlaceholder}
                value={settings.allow}
                onChange={(e) => patch({ allow: e.target.value.slice(0, MAX_BOX) })}
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="font-medium">{T.delayLabel}</span>
              <input
                className="input w-full"
                dir="ltr"
                inputMode="numeric"
                value={settings.delay}
                onChange={(e) => patch({ delay: e.target.value.slice(0, 8) })}
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="font-medium">{T.sitemapsLabel}</span>
              <textarea
                className="input min-h-20 w-full font-mono text-sm"
                dir="ltr"
                rows={3}
                placeholder={T.sitemapsPlaceholder}
                value={settings.sitemaps}
                onChange={(e) => patch({ sitemaps: e.target.value.slice(0, MAX_BOX) })}
              />
            </label>
          </Card>

          <Card title={T.stepExtras}>
            <div className="flex gap-2 overflow-x-auto pb-1">
              <Chip
                label={T.blockAiLabel}
                on={settings.blockAi}
                onClick={() => patch({ blockAi: !settings.blockAi })}
              />
            </div>
            <p className="text-xs opacity-70">{T.blockAiHelp}</p>
          </Card>

          <Card title={T.outputTitle}>
            <textarea
              className="input min-h-48 w-full font-mono text-sm"
              dir="ltr"
              rows={10}
              readOnly
              value={robotsOut}
            />
            <div className="space-y-2">
              {problems.length === 0 ? <Note tone="info">{T.noProblems}</Note> : null}
              {problems.map((p) => (
                <Note key={p.id} tone={p.level}>
                  {PROBLEM_TEXT[p.id] ?? p.id}
                </Note>
              ))}
            </div>
          </Card>
        </div>
      ) : null}

      {tab === "tester" ? (
        <div className="space-y-4">
          <Card title={T.stepRobots}>
            <textarea
              className="input min-h-40 w-full font-mono text-sm"
              dir="ltr"
              rows={8}
              placeholder={T.robotsPlaceholder}
              value={robotsIn}
              onChange={(e) => setRobotsIn(e.target.value.slice(0, MAX_ROBOTS_INPUT))}
            />
            <div className="flex gap-2 overflow-x-auto pb-1">
              <Btn
                label={T.btnPaste}
                kind="secondary"
                onClick={() => void pasteInto((text) => setRobotsIn(text), MAX_ROBOTS_INPUT)}
              />
              <Btn label={T.btnUseBuilder} kind="secondary" onClick={useBuilderOutput} />
              <Btn label={T.btnClear} kind="ghost" onClick={() => setRobotsIn("")} />
            </div>
          </Card>

          <Card title={T.stepPaths}>
            <label className="block space-y-1 text-sm">
              <span className="font-medium">{T.pathsLabel}</span>
              <textarea
                className="input min-h-28 w-full font-mono text-sm"
                dir="ltr"
                rows={5}
                placeholder={T.pathsPlaceholder}
                value={pathsIn}
                onChange={(e) => setPathsIn(e.target.value.slice(0, MAX_BOX))}
              />
            </label>
            <p className="text-sm font-medium">{T.botLabel}</p>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {BOT_IDS.map((id) => (
                <Chip
                  key={id}
                  label={BOT_TEXT[id] ?? id}
                  on={botChoice === id}
                  onClick={() => setBotChoice(id)}
                />
              ))}
            </div>
            {botChoice === "custom" ? (
              <label className="block space-y-1 text-sm">
                <span className="font-medium">{T.customBotLabel}</span>
                <input
                  className="input w-full"
                  dir="ltr"
                  placeholder={T.customBotPlaceholder}
                  value={customBot}
                  onChange={(e) => setCustomBot(e.target.value.slice(0, 80))}
                />
              </label>
            ) : null}
          </Card>

          <Card title={T.stepResults}>
            {robotsIn.trim() === "" ? <Note tone="info">{T.testerNeedRobots}</Note> : null}
            {robotsIn.trim() !== "" && parsed.groups.length === 0 ? (
              <Note tone="warn">{T.noGroups}</Note>
            ) : null}
            {parsed.groups.length > 0 ? (
              <p className="text-xs opacity-70">
                {T.parsedLine(parsed.groups.length, parsed.ruleCount, parsed.ignored)}
              </p>
            ) : null}
            {parsed.groups.length > 0 && picked.groups.length > 0 ? (
              <p className="text-xs opacity-70" dir="ltr">
                {T.usingGroup(picked.token)}
              </p>
            ) : null}
            {parsed.groups.length > 0 && picked.groups.length === 0 ? (
              <Note tone="info">{T.noGroupForBot}</Note>
            ) : null}
            {robotsIn.trim() !== "" && results.length === 0 ? (
              <Note tone="info">{T.testerNeedPaths}</Note>
            ) : null}
            <ul className="space-y-2">
              {results.map((r, i) => (
                <li
                  key={i}
                  className="rounded-lg border p-3 text-sm"
                  style={r.verdict.allowed ? ACTIVE : RED}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <code className="break-all" dir="ltr">
                      {r.path}
                    </code>
                    <span className="font-semibold">{r.verdict.allowed ? T.allowed : T.blocked}</span>
                  </div>
                  <p className="mt-1 text-xs opacity-80" dir="ltr">
                    {r.verdict.rule === "" ? T.noRule : T.matchedBy(r.verdict.rule)}
                  </p>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      ) : null}

      {tab === "sitemap" ? (
        <div className="space-y-4">
          <Card title={T.stepUrls}>
            <label className="block space-y-1 text-sm">
              <span className="font-medium">{T.baseLabel}</span>
              <input
                className="input w-full"
                dir="ltr"
                placeholder={T.basePlaceholder}
                value={settings.base}
                onChange={(e) => patch({ base: e.target.value.slice(0, 200) })}
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="font-medium">{T.urlsLabel}</span>
              <textarea
                className="input min-h-40 w-full font-mono text-sm"
                dir="ltr"
                rows={8}
                placeholder={T.urlsPlaceholder}
                value={urlsIn}
                onChange={(e) => setUrlsIn(e.target.value.slice(0, MAX_URL_INPUT))}
              />
            </label>
            <div className="flex gap-2 overflow-x-auto pb-1">
              <Btn
                label={T.btnPaste}
                kind="secondary"
                onClick={() => void pasteInto((text) => setUrlsIn(text), MAX_URL_INPUT)}
              />
              <Btn label={T.btnClear} kind="ghost" onClick={() => setUrlsIn("")} />
            </div>
          </Card>

          <Card title={T.stepOptions}>
            <label className="block space-y-1 text-sm">
              <span className="font-medium">{T.freqLabel}</span>
              <select
                className="input w-full"
                value={settings.freq}
                onChange={(e) => patch({ freq: e.target.value })}
              >
                {FREQ_IDS.map((id) => (
                  <option key={id} value={id}>
                    {FREQ_TEXT[id] ?? id}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1 text-sm">
              <span className="font-medium">{T.priorityLabel}</span>
              <select
                className="input w-full"
                value={settings.priority}
                onChange={(e) => patch({ priority: e.target.value })}
              >
                {PRIORITY_IDS.map((id) => (
                  <option key={id} value={id}>
                    {PRIORITY_TEXT[id] ?? id}
                  </option>
                ))}
              </select>
            </label>
            <p className="text-sm font-medium">{T.lastmodLabel}</p>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {LASTMOD_IDS.map((id) => (
                <Chip
                  key={id}
                  label={LASTMOD_TEXT[id] ?? id}
                  on={settings.lastmodMode === id}
                  onClick={() => patch({ lastmodMode: id })}
                />
              ))}
            </div>
            {settings.lastmodMode === "date" ? (
              <input
                type="date"
                className="input w-full"
                dir="ltr"
                value={settings.lastmodDate}
                onChange={(e) => patch({ lastmodDate: e.target.value })}
              />
            ) : null}
            <div className="flex gap-2 overflow-x-auto pb-1">
              <Chip
                label={T.keepQueryLabel}
                on={settings.keepQuery}
                onClick={() => patch({ keepQuery: !settings.keepQuery })}
              />
            </div>
            <p className="text-xs opacity-70">{T.optionsNote}</p>
          </Card>

          <Card title={T.stepSitemapOut}>
            {urlsIn.trim() === "" ? <Note tone="info">{T.sitemapNeedUrls}</Note> : null}
            {urlsIn.trim() !== "" ? (
              <Note tone={sitemap.urls.length === 0 ? "warn" : "info"}>
                {T.sitemapSummary(sitemap.urls.length, sitemap.duplicates, sitemap.skippedCount)}
              </Note>
            ) : null}
            {sitemap.hosts.length > 1 ? <Note tone="warn">{T.mixedHosts(sitemap.hosts.length)}</Note> : null}
            {sitemap.capped ? <Note tone="warn">{T.cappedNote}</Note> : null}
            {sitemap.skippedExamples.length > 0 ? (
              <div className="space-y-1 text-sm">
                <p className="font-medium">{T.skippedTitle}</p>
                <ul className="list-disc space-y-1 ps-5">
                  {sitemap.skippedExamples.map((s, i) => (
                    <li key={i} className="break-all text-start" dir="ltr">
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {sitemap.xml !== "" ? (
              <div className="space-y-2">
                <textarea
                  className="input min-h-48 w-full font-mono text-sm"
                  dir="ltr"
                  rows={10}
                  readOnly
                  value={sitemap.xml.slice(0, PREVIEW_CHARS)}
                />
                {sitemap.xml.length > PREVIEW_CHARS ? (
                  <p className="text-xs opacity-70">{T.previewNote}</p>
                ) : null}
              </div>
            ) : null}
          </Card>
        </div>
      ) : null}

      <Card title={T.limitsTitle}>
        <ul className="list-disc space-y-1 ps-5 text-sm">
          {T.limits.map((line, i) => (
            <li key={i} className="text-start">
              {line}
            </li>
          ))}
        </ul>
      </Card>

      <div
        className="sticky bottom-0 z-10 space-y-2 rounded-xl border p-2"
        style={{ ...BAR, ...BORDER }}
      >
        <p className="px-1 text-sm font-medium">{headline}</p>
        <p
          role="status"
          aria-live="polite"
          className="min-h-5 px-1 text-sm"
          style={notice.bad ? RED_TEXT : undefined}
        >
          {notice.text}
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {tab === "builder" ? (
            <>
              <Btn
                label={T.btnCopyRobots}
                kind="primary"
                onClick={() => void doCopy(robotsOut, T.copiedRobots)}
              />
              <Btn
                label={T.btnDownloadRobots}
                kind="secondary"
                onClick={() => {
                  saveFile("robots.txt", robotsOut, "text/plain;charset=utf-8");
                  flash(T.saved);
                }}
              />
              <Btn label={T.btnTestThis} kind="secondary" onClick={useBuilderOutput} />
            </>
          ) : null}
          {tab === "tester" ? (
            <>
              <Btn
                label={T.btnCopyResults}
                kind="primary"
                disabled={results.length === 0}
                onClick={() => void doCopy(resultsText, T.copiedResults)}
              />
              <Btn label={T.btnUseBuilder} kind="secondary" onClick={useBuilderOutput} />
            </>
          ) : null}
          {tab === "sitemap" ? (
            <>
              <Btn
                label={T.btnCopyXml}
                kind="primary"
                disabled={sitemap.xml === ""}
                onClick={() => void doCopy(sitemap.xml, T.copiedXml)}
              />
              <Btn
                label={T.btnDownloadXml}
                kind="secondary"
                disabled={sitemap.xml === ""}
                onClick={() => {
                  saveFile("sitemap.xml", sitemap.xml, "application/xml;charset=utf-8");
                  flash(T.saved);
                }}
              />
              <Btn
                label={T.btnDownloadTxt}
                kind="secondary"
                disabled={sitemap.txt === ""}
                onClick={() => {
                  saveFile("sitemap.txt", sitemap.txt, "text/plain;charset=utf-8");
                  flash(T.saved);
                }}
              />
              <Btn
                label={T.btnAddToRobots}
                kind="secondary"
                disabled={sitemap.urls.length === 0}
                onClick={addSitemapToRobots}
              />
            </>
          ) : null}
          {canShare ? <Btn label={T.btnShare} kind="ghost" onClick={() => void doShare()} /> : null}
          <Btn label={T.btnExample} kind="ghost" onClick={loadExample} />
          <Btn label={armed ? T.btnResetSure : T.btnReset} kind="ghost" onClick={resetAll} />
        </div>
      </div>
    </div>
  );
}
