"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  CHECK_IDS,
  DESC_MAX,
  KIND_IDS,
  MAX_CHANNEL,
  MAX_CHECK,
  MAX_EXTRAS,
  MAX_TOPIC,
  TAB_IDS,
  TITLE_GOOD,
  TITLE_MAX,
  buildDescription,
  buildHashtags,
  buildTags,
  buildTitles,
  checkTitle,
  cleanTopic,
  defaultSettings,
  descPreview,
  fitTags,
  loadSettings,
  parseExtras,
  saveSettings,
  scoreChecks,
  tagChars,
} from "../../lib/youtube-seo-engine";
import type { Settings } from "../../lib/youtube-seo-engine";
import {
  CHECK_ADVICE,
  CHECK_LABEL,
  KIND_EXAMPLE,
  KIND_HINT,
  KIND_TEXT,
  STATE_TEXT,
  STATUS_TEXT,
  TAB_TEXT,
  YT_TEXT as T,
} from "../../lib/youtube-seo-text";

const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const RED = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };
const BAR = { background: "rgba(128,128,128,0.2)", backdropFilter: "blur(10px)" };
const BTN =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";

function legacyCopy(text: string): boolean {
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "0";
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
    if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    return legacyCopy(text);
  }
  return legacyCopy(text);
}

function saveText(name: string, text: string): void {
  const blob = new Blob(["\uFEFF" + text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 15000);
}

function Btn(props: { label: string; kind?: string; disabled?: boolean; onClick: () => void }) {
  const cls = props.kind === "primary" ? "btn-primary" : props.kind === "ghost" ? "btn-ghost" : "btn-secondary";
  return (
    <button type="button" className={cls + " " + BTN} disabled={props.disabled === true} onClick={props.onClick}>
      {props.label}
    </button>
  );
}

function Chip(props: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      className="chip min-h-11 shrink-0 whitespace-nowrap"
      style={props.active ? ACTIVE : BORDER}
      aria-pressed={props.active}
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

export default function YoutubeSeoGeneratorTool() {
  const [settings, setSettings] = useState(() => defaultSettings());
  const [loaded, setLoaded] = useState(false);
  const [year] = useState(() => new Date().getFullYear());
  const [round, setRound] = useState(0);
  const [tab, setTab] = useState("titles");
  const [descText, setDescText] = useState("");
  const [removed, setRemoved] = useState([] as string[]);
  const [checkText, setCheckText] = useState("");
  const [notice, setNotice] = useState("");
  const [noticeBad, setNoticeBad] = useState(false);
  const [armed, setArmed] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);
  const resultsRef = useRef(null as unknown as HTMLDivElement);

  const topic = cleanTopic(settings.topic);
  const hasTopic = topic !== "";
  const extras = parseExtras(settings.extras, topic);
  const titles = buildTitles(settings.kind, topic, settings.withYear, year, round);
  const hashtags = buildHashtags(topic, extras);
  const generated = hasTopic
    ? buildDescription({
        kind: settings.kind,
        keyword: topic,
        extras: extras,
        channel: settings.channel,
        chapters: settings.chapters,
        links: settings.links,
        subscribe: settings.subscribe,
        hashtags: hashtags,
      })
    : "";
  const allTags = buildTags(settings.kind, topic, extras, settings.withYear, year);
  const tagKey = allTags.join("~");
  const shownTags = fitTags(allTags.filter((t) => !removed.includes(t)));
  const checks = checkTitle(checkText, topic);
  const score = scoreChecks(checks);
  const checkHasText = checkText.trim() !== "";

  useEffect(() => {
    setSettings(loadSettings());
    setCanShare(typeof navigator.share === "function");
    setLoaded(true);
    return () => {
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!loaded) {
      return undefined;
    }
    const id = window.setTimeout(() => {
      saveSettings(settings);
    }, 300);
    return () => {
      window.clearTimeout(id);
    };
  }, [settings, loaded]);

  useEffect(() => {
    setDescText(generated);
    return undefined;
  }, [generated]);

  useEffect(() => {
    setRemoved([]);
    return undefined;
  }, [tagKey]);

  function patch(change: Partial<Settings>) {
    setSettings((cur) => ({ ...cur, ...change }));
    if (change.kind !== undefined) {
      setRound(0);
    }
    if (change.withYear !== undefined) {
      setRound(0);
    }
  }

  function flash(message: string, bad?: boolean) {
    setNotice(message);
    setNoticeBad(bad === true);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => {
      setNotice("");
    }, 4200);
  }

  function toResults() {
    window.setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  }

  async function doCopy(text: string, what: string) {
    if (text.trim() === "") {
      flash(T.nothing, true);
      return;
    }
    const ok = await copyText(text);
    flash(ok ? T.copied(what) : T.copyFail, !ok);
  }

  function everything(): string {
    return [
      T.secTitles,
      titles.join("\n"),
      "",
      T.secDesc,
      descText,
      "",
      T.secTags,
      shownTags.join(", "),
      "",
      T.secHashtags,
      hashtags.join(" "),
    ].join("\n");
  }

  function loadExample() {
    patch({
      kind: "howto",
      topic: "learn guitar",
      extras: "chords, beginners, songs",
      channel: "My Channel",
      withYear: true,
      chapters: true,
      links: true,
      subscribe: true,
    });
    setRound(0);
    setTab("titles");
    flash(T.exampleLoaded);
    toResults();
  }

  function clearText() {
    patch({ topic: "", extras: "" });
    flash(T.cleared);
  }

  async function pasteTopic() {
    try {
      const text = await navigator.clipboard.readText();
      const clean = cleanTopic(text).slice(0, MAX_TOPIC);
      if (clean === "") {
        flash(T.pasteEmpty, true);
        return;
      }
      patch({ topic: clean });
      toResults();
    } catch {
      flash(T.pasteBlocked, true);
    }
  }

  async function pasteCheck() {
    try {
      const text = await navigator.clipboard.readText();
      const clean = text.replace(/\s+/g, " ").trim().slice(0, MAX_CHECK);
      if (clean === "") {
        flash(T.pasteEmpty, true);
        return;
      }
      setCheckText(clean);
    } catch {
      flash(T.pasteBlocked, true);
    }
  }

  function moreIdeas() {
    if (!hasTopic) {
      flash(T.nothing, true);
      return;
    }
    setRound((r) => r + 1);
    flash(T.moreDone);
  }

  function sendToCheck(title: string) {
    setCheckText(title.slice(0, MAX_CHECK));
    setTab("check");
    flash(T.sentToCheck);
  }

  function removeTag(tag: string) {
    setRemoved((cur) => cur.concat([tag]));
  }

  function restoreTags() {
    setRemoved([]);
    flash(T.tagsRestored);
  }

  function downloadAll() {
    if (!hasTopic) {
      flash(T.nothing, true);
      return;
    }
    saveText("youtube-seo.txt", everything());
    flash(T.fileSaved("youtube-seo.txt"));
  }

  function downloadDesc() {
    if (descText.trim() === "") {
      flash(T.nothing, true);
      return;
    }
    saveText("youtube-description.txt", descText);
    flash(T.fileSaved("youtube-description.txt"));
  }

  async function shareIt() {
    if (!hasTopic) {
      flash(T.nothing, true);
      return;
    }
    try {
      await navigator.share({ title: T.shareTitle, text: everything() });
    } catch {
      return;
    }
  }

  function resetAll() {
    if (!armed) {
      setArmed(true);
      window.clearTimeout(armTimer.current);
      armTimer.current = window.setTimeout(() => {
        setArmed(false);
      }, 5000);
      flash(T.resetAsk);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    setSettings(defaultSettings());
    setRound(0);
    setTab("titles");
    setCheckText("");
    setRemoved([]);
    flash(T.resetDone);
  }

  const descOver = descText.length > DESC_MAX;
  const tagLine = shownTags.join(", ");

  return (
    <div className="space-y-4">
      <p className="text-sm opacity-90">{T.intro}</p>

      <Card title={T.stepTitle}>
        <p className="text-sm font-medium">{T.kindTitle}</p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {KIND_IDS.map((id) => (
            <Chip key={id} label={KIND_TEXT[id] ?? id} active={settings.kind === id} onClick={() => patch({ kind: id })} />
          ))}
        </div>
        <p className="text-sm opacity-80">{KIND_HINT[settings.kind] ?? ""}</p>
        <label className="block text-sm font-medium">
          {T.topicLabel}
          <input
            type="text"
            value={settings.topic}
            onChange={(e) => patch({ topic: e.target.value.slice(0, MAX_TOPIC) })}
            className="input mt-1 min-h-11 w-full"
            dir="auto"
            maxLength={MAX_TOPIC}
            placeholder={KIND_EXAMPLE[settings.kind] ?? ""}
            autoCapitalize="off"
            spellCheck={false}
          />
        </label>
        <label className="block text-sm font-medium">
          {T.extrasLabel}
          <input
            type="text"
            value={settings.extras}
            onChange={(e) => patch({ extras: e.target.value.slice(0, MAX_EXTRAS) })}
            className="input mt-1 min-h-11 w-full"
            dir="auto"
            maxLength={MAX_EXTRAS}
            placeholder={T.extrasPlaceholder}
            autoCapitalize="off"
            spellCheck={false}
          />
        </label>
        <label className="block text-sm font-medium">
          {T.channelLabel}
          <input
            type="text"
            value={settings.channel}
            onChange={(e) => patch({ channel: e.target.value.slice(0, MAX_CHANNEL) })}
            className="input mt-1 min-h-11 w-full"
            dir="auto"
            maxLength={MAX_CHANNEL}
            placeholder={T.channelPlaceholder}
          />
        </label>
        <p className="text-sm font-medium">{T.optionsTitle}</p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <Chip label={T.yearChip} active={settings.withYear} onClick={() => patch({ withYear: !settings.withYear })} />
          <Chip label={T.chaptersChip} active={settings.chapters} onClick={() => patch({ chapters: !settings.chapters })} />
          <Chip label={T.linksChip} active={settings.links} onClick={() => patch({ links: !settings.links })} />
          <Chip label={T.subscribeChip} active={settings.subscribe} onClick={() => patch({ subscribe: !settings.subscribe })} />
        </div>
        <div className="flex flex-wrap gap-2">
          <Btn label={T.loadExample} kind="primary" onClick={loadExample} />
          <Btn label={T.paste} kind="secondary" onClick={pasteTopic} />
          <Btn label={T.clear} kind="ghost" onClick={clearText} />
        </div>
      </Card>

      <div ref={resultsRef} className="space-y-4">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {TAB_IDS.map((id) => (
            <Chip key={id} label={TAB_TEXT[id] ?? id} active={tab === id} onClick={() => setTab(id)} />
          ))}
        </div>

        {!hasTopic && tab !== "check" ? (
          <section className="card p-4">
            <p className="text-sm">{T.emptyState}</p>
          </section>
        ) : null}

        {hasTopic && tab === "titles" ? (
          <Card title={T.titlesTitle}>
            <p className="text-sm opacity-80">{T.titlesHint}</p>
            <ul className="space-y-3">
              {titles.map((t, i) => {
                const n = t.length;
                const status = n <= TITLE_GOOD ? "good" : n <= TITLE_MAX ? "long" : "over";
                return (
                  <li key={String(i) + t} className="rounded-xl border p-3" style={BORDER}>
                    <p className="break-words text-base font-medium" dir="auto">
                      {t}
                    </p>
                    <p
                      className="mt-2 inline-block rounded-lg border px-2 py-1 text-xs"
                      style={status === "good" ? ACTIVE : status === "long" ? AMBER : RED}
                    >
                      {T.titleChars(n) + ": " + (STATUS_TEXT[status] ?? "")}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <Btn label={T.copy} kind="secondary" onClick={() => doCopy(t, T.whatTitle)} />
                      <Btn label={T.checkThis} kind="ghost" onClick={() => sendToCheck(t)} />
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="flex flex-wrap gap-2">
              <Btn label={T.moreIdeas} kind="primary" onClick={moreIdeas} />
              <Btn label={T.copyAllTitles} kind="secondary" onClick={() => doCopy(titles.join("\n"), T.whatTitles)} />
            </div>
          </Card>
        ) : null}

        {hasTopic && tab === "description" ? (
          <Card title={T.descTitle}>
            <div className="rounded-xl border p-3" style={BORDER}>
              <p className="text-sm font-medium">{T.descPreviewTitle}</p>
              <p className="mt-1 whitespace-pre-wrap break-words text-sm" dir="auto">
                {descPreview(descText)}
              </p>
              <p className="mt-2 text-xs opacity-80">{T.descPreviewHint}</p>
            </div>
            <textarea
              value={descText}
              onChange={(e) => setDescText(e.target.value)}
              rows={14}
              className="input w-full text-sm"
              dir="auto"
              spellCheck={false}
            />
            <p className="text-sm opacity-80">{T.descHint}</p>
            <p className="rounded-lg border px-2 py-1 text-sm" style={descOver ? RED : BORDER}>
              {T.descCount(descText.length)}
              {descOver ? " " + T.descOver : ""}
            </p>
            <div className="flex flex-wrap gap-2">
              <Btn label={T.copyDesc} kind="primary" onClick={() => doCopy(descText, T.whatDesc)} />
              <Btn label={T.resetText} kind="secondary" onClick={() => { setDescText(generated); flash(T.textReset); }} />
              <Btn label={T.downloadDesc} kind="ghost" onClick={downloadDesc} />
            </div>
          </Card>
        ) : null}

        {hasTopic && tab === "tags" ? (
          <div className="space-y-4">
            <Card title={T.tagsTitle}>
              <p className="text-sm opacity-80">{T.tagsHint}</p>
              {shownTags.length === 0 ? (
                <p className="text-sm">{T.noTags}</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {shownTags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      className="chip min-h-11 text-start"
                      style={BORDER}
                      aria-label={T.removeTag(tag)}
                      onClick={() => removeTag(tag)}
                    >
                      {tag + "  \u00d7"}
                    </button>
                  ))}
                </div>
              )}
              <p className="text-sm font-medium">{T.tagsCount(shownTags.length, tagChars(shownTags))}</p>
              <div className="flex flex-wrap gap-2">
                <Btn label={T.copyTags} kind="primary" onClick={() => doCopy(tagLine, T.whatTags)} />
                <Btn label={T.copyTagLines} kind="secondary" onClick={() => doCopy(shownTags.join("\n"), T.whatTags)} />
                <Btn label={T.restoreTags} kind="ghost" disabled={removed.length === 0} onClick={restoreTags} />
              </div>
              <p className="rounded-lg border px-2 py-1 text-sm" style={AMBER}>
                {T.tagsNote}
              </p>
            </Card>
            <Card title={T.hashtagsTitle}>
              <p className="text-sm opacity-80">{T.hashtagsHint}</p>
              <p className="break-words text-base font-medium" dir="auto">
                {hashtags.join(" ")}
              </p>
              <div className="flex flex-wrap gap-2">
                <Btn label={T.copyHashtags} kind="secondary" onClick={() => doCopy(hashtags.join(" "), T.whatHashtags)} />
              </div>
            </Card>
          </div>
        ) : null}

        {tab === "check" ? (
          <Card title={T.checkTitle}>
            <label className="block text-sm font-medium">
              {T.checkLabel}
              <input
                type="text"
                value={checkText}
                onChange={(e) => setCheckText(e.target.value.slice(0, MAX_CHECK))}
                className="input mt-1 min-h-11 w-full"
                dir="auto"
                maxLength={MAX_CHECK}
                placeholder={T.checkPlaceholder}
              />
            </label>
            <div className="flex flex-wrap gap-2">
              <Btn label={T.paste} kind="secondary" onClick={pasteCheck} />
              <Btn label={T.clear} kind="ghost" onClick={() => setCheckText("")} />
            </div>
            {checkHasText ? (
              <div className="space-y-3">
                <p className="text-sm font-medium">
                  {T.titleChars(checkText.trim().length) + ". " + T.checkScore(score.pass, score.total)}
                </p>
                <ul className="space-y-2">
                  {CHECK_IDS.map((id) => {
                    const item = checks.find((c) => c.id === id);
                    const state = item?.state ?? "skip";
                    return (
                      <li key={id} className="rounded-xl border p-3" style={state === "pass" ? ACTIVE : state === "fail" ? AMBER : BORDER}>
                        <p className="text-sm font-medium">{(STATE_TEXT[state] ?? "") + ": " + (CHECK_LABEL[id] ?? id)}</p>
                        {state === "fail" ? <p className="mt-1 text-sm opacity-90">{CHECK_ADVICE[id] ?? ""}</p> : null}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : (
              <p className="text-sm">{T.checkEmpty}</p>
            )}
          </Card>
        ) : null}
      </div>

      <Card title={T.limitsTitle}>
        <ul className="list-disc space-y-1 ps-5 text-sm">
          {T.limits.map((line) => (
            <li key={line} className="text-start">
              {line}
            </li>
          ))}
        </ul>
      </Card>

      <div className="sticky bottom-0 z-10 space-y-2 rounded-xl border p-2" style={{ ...BAR, ...BORDER }}>
        <p className="px-1 text-sm font-medium">
          {hasTopic ? T.headline(titles.length, shownTags.length, descText.length) : T.needTopic}
        </p>
        {notice !== "" ? (
          <p className="rounded-lg border px-2 py-1 text-sm" style={noticeBad ? RED : ACTIVE} role="status" aria-live="polite">
            {notice}
          </p>
        ) : null}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {tab === "titles" ? <Btn label={T.moreIdeas} kind="primary" disabled={!hasTopic} onClick={moreIdeas} /> : null}
          {tab === "description" ? <Btn label={T.copyDesc} kind="primary" disabled={!hasTopic} onClick={() => doCopy(descText, T.whatDesc)} /> : null}
          {tab === "tags" ? <Btn label={T.copyTags} kind="primary" disabled={!hasTopic} onClick={() => doCopy(tagLine, T.whatTags)} /> : null}
          {tab === "check" ? <Btn label={T.paste} kind="primary" onClick={pasteCheck} /> : null}
          <Btn label={T.copyEverything} kind="secondary" disabled={!hasTopic} onClick={() => doCopy(everything(), T.whatEverything)} />
          <Btn label={T.downloadAll} kind="secondary" disabled={!hasTopic} onClick={downloadAll} />
          {canShare ? <Btn label={T.share} kind="ghost" disabled={!hasTopic} onClick={shareIt} /> : null}
          <Btn label={T.loadExample} kind="ghost" onClick={loadExample} />
          <Btn label={armed ? T.resetAsk : T.resetAll} kind="ghost" onClick={resetAll} />
        </div>
      </div>
    </div>
  );
}
