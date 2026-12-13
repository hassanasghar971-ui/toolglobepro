"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  COUNT_CHOICES,
  EXPORT_IDS,
  MAX_PREFIX,
  MAX_SAVED,
  MIN_COUNT,
  SCALE_STEPS,
  SCHEME_IDS,
  TAB_IDS,
  buildHarmony,
  buildScale,
  cleanHex,
  contrastRatio,
  defaultSettings,
  exportPalette,
  fileNameFor,
  loadSaved,
  loadSettings,
  nextSavedId,
  paintPalette,
  parseColorList,
  pickRoles,
  randomPalette,
  ratingFor,
  readableOn,
  saveSaved,
  saveSettings,
} from "../../lib/palette-engine";
import type { SavedPalette, Settings } from "../../lib/palette-engine";
import {
  EXPORT_TEXT,
  PALETTE_TEXT as T,
  RATING_TEXT,
  SCHEME_HINT,
  SCHEME_TEXT,
  TAB_HINT,
  TAB_TEXT,
} from "../../lib/palette-text";

interface RandItem {
  hex: string;
  locked: boolean;
}

const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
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

function saveBlob(name: string, blob: Blob): void {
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

function makeItems(list: string[]): RandItem[] {
  return list.map((hex) => ({ hex: hex, locked: false }));
}

function resizeItems(cur: RandItem[], n: number): RandItem[] {
  if (cur.length === 0) {
    return makeItems(randomPalette(n, []));
  }
  if (cur.length >= n) {
    return cur.slice(0, n);
  }
  const kept = cur.map((r) => r.hex);
  while (kept.length < n) {
    kept.push("");
  }
  const made = randomPalette(n, kept);
  return made.map((hex, i) => ({ hex: hex, locked: cur[i]?.locked ?? false }));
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

export default function ColorPaletteGeneratorTool() {
  const [settings, setSettings] = useState(() => defaultSettings());
  const [baseText, setBaseText] = useState(() => defaultSettings().base);
  const [loaded, setLoaded] = useState(false);
  const [rand, setRand] = useState([] as RandItem[]);
  const [saved, setSaved] = useState([] as SavedPalette[]);
  const [notice, setNotice] = useState("");
  const [noticeBad, setNoticeBad] = useState(false);
  const [armed, setArmed] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const historyRef = useRef([] as string[][]);
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);
  const paletteRef = useRef(null as unknown as HTMLDivElement);

  useEffect(() => {
    const s = loadSettings();
    setSettings(s);
    setBaseText(s.base);
    setSaved(loadSaved());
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
    setRand((cur) => (cur.length > 0 ? cur : makeItems(randomPalette(settings.count, []))));
    return undefined;
  }, [loaded]);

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

  const isRandom = settings.tab === "random";
  const isScale = settings.tab === "shades";
  const harmonyColors = buildHarmony(settings.base, settings.scheme, settings.count);
  const scaleColors = buildScale(settings.base);
  const randColors = rand.map((r) => r.hex);
  const colors = isRandom ? randColors : isScale ? scaleColors : harmonyColors;
  const labels = isScale ? SCALE_STEPS : colors.map((_c, i) => String(i + 1));
  const roles = pickRoles(colors);
  const exportText = exportPalette(colors, labels, settings.exportKind, settings.prefix, isScale);
  const kindName = EXPORT_TEXT[settings.exportKind] ?? "";
  const shownCount = isRandom ? rand.length : settings.count;
  const baseBad = baseText.trim() !== "" && cleanHex(baseText) === "";

  function patch(change: Partial<Settings>) {
    setSettings((cur) => ({ ...cur, ...change }));
  }

  function flash(message: string, bad?: boolean) {
    setNotice(message);
    setNoticeBad(bad === true);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => {
      setNotice("");
    }, 4200);
  }

  function remember() {
    const list = historyRef.current;
    list.push(rand.map((r) => r.hex));
    if (list.length > 30) {
      list.shift();
    }
  }

  function toPalette() {
    window.setTimeout(() => {
      paletteRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  }

  function onBaseText(value: string) {
    setBaseText(value);
    const hex = cleanHex(value);
    if (hex !== "") {
      patch({ base: hex });
    }
  }

  function onBasePicker(value: string) {
    const hex = cleanHex(value);
    if (hex !== "") {
      patch({ base: hex });
      setBaseText(hex);
    }
  }

  async function pasteBase() {
    try {
      const text = await navigator.clipboard.readText();
      const hex = cleanHex(text.trim());
      if (hex === "") {
        flash(T.badHex, true);
        return;
      }
      patch({ base: hex });
      setBaseText(hex);
    } catch {
      flash(T.pasteBlocked, true);
    }
  }

  async function pastePalette() {
    try {
      const text = await navigator.clipboard.readText();
      const found = parseColorList(text);
      if (found.length < MIN_COUNT) {
        flash(T.pasteFew, true);
        return;
      }
      remember();
      setRand(makeItems(found));
      patch({ tab: "random" });
      flash(T.pasted(found.length));
      toPalette();
    } catch {
      flash(T.pasteBlocked, true);
    }
  }

  function loadExample() {
    patch({ tab: "harmony", scheme: "triadic", base: "#f97316", count: 5 });
    setBaseText("#f97316");
    flash(T.exampleLoaded);
    toPalette();
  }

  function chooseCount(n: number) {
    patch({ count: n });
    if (isRandom) {
      remember();
      setRand((cur) => resizeItems(cur, n));
    }
  }

  function generate() {
    if (rand.length > 0 && rand.every((r) => r.locked)) {
      flash(T.allLocked, true);
      return;
    }
    remember();
    const kept = rand.map((r) => (r.locked ? r.hex : ""));
    const next = randomPalette(rand.length > 0 ? rand.length : settings.count, kept);
    setRand(next.map((hex, i) => ({ hex: hex, locked: rand[i]?.locked ?? false })));
  }

  function undo() {
    const prev = historyRef.current.pop();
    if (prev === undefined) {
      flash(T.nothingToUndo, true);
      return;
    }
    setRand(prev.map((hex, i) => ({ hex: hex, locked: rand[i]?.locked ?? false })));
    flash(T.undone);
  }

  function toggleLock(index: number) {
    setRand((cur) => cur.map((r, j) => (j === index ? { hex: r.hex, locked: !r.locked } : r)));
  }

  function useAsBase(hex: string) {
    patch({ base: hex, tab: isRandom ? "harmony" : settings.tab });
    setBaseText(hex);
    toPalette();
  }

  async function copyHex(hex: string) {
    const up = hex.toUpperCase();
    const ok = await copyText(up);
    flash(ok ? T.copiedHex(up) : T.copyFail, !ok);
  }

  async function copyList() {
    if (colors.length === 0) {
      flash(T.nothing, true);
      return;
    }
    const text = exportPalette(colors, labels, "hex", settings.prefix, isScale);
    const ok = await copyText(text);
    flash(ok ? T.copiedCode(EXPORT_TEXT["hex"] ?? "HEX list") : T.copyFail, !ok);
  }

  async function copyCode() {
    if (colors.length === 0) {
      flash(T.nothing, true);
      return;
    }
    const ok = await copyText(exportText);
    flash(ok ? T.copiedCode(kindName) : T.copyFail, !ok);
  }

  function downloadFile() {
    if (colors.length === 0) {
      flash(T.nothing, true);
      return;
    }
    const name = fileNameFor(settings.exportKind);
    saveBlob(name, new Blob([exportText], { type: "text/plain;charset=utf-8" }));
    flash(T.fileSaved(name));
  }

  function downloadPng() {
    const canvas = document.createElement("canvas");
    if (!paintPalette(canvas, colors, labels)) {
      flash(T.pngFail, true);
      return;
    }
    canvas.toBlob((blob) => {
      if (blob === null) {
        flash(T.pngFail, true);
        return;
      }
      saveBlob("palette.png", blob);
      flash(T.fileSaved("palette.png"));
    }, "image/png");
  }

  async function shareIt() {
    if (colors.length === 0) {
      flash(T.nothing, true);
      return;
    }
    try {
      await navigator.share({ title: T.shareTitle, text: colors.map((c) => c.toUpperCase()).join(" ") });
    } catch {
      return;
    }
  }

  function savePalette() {
    if (colors.length === 0) {
      flash(T.nothing, true);
      return;
    }
    if (saved.length >= MAX_SAVED) {
      flash(T.savedFull, true);
      return;
    }
    const item: SavedPalette = { id: nextSavedId(saved), colors: colors.slice(), name: "" };
    const list = [item].concat(saved);
    setSaved(list);
    saveSaved(list);
    flash(T.saved);
  }

  function loadSavedPalette(item: SavedPalette) {
    remember();
    setRand(makeItems(item.colors));
    patch({ tab: "random" });
    flash(T.loadedSaved);
    toPalette();
  }

  async function copySaved(item: SavedPalette) {
    const ok = await copyText(item.colors.map((c) => c.toUpperCase()).join("\n"));
    flash(ok ? T.copiedCode(EXPORT_TEXT["hex"] ?? "HEX list") : T.copyFail, !ok);
  }

  function removeSaved(id: number) {
    const list = saved.filter((s) => s.id !== id);
    setSaved(list);
    saveSaved(list);
    flash(T.removed);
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
    const d = defaultSettings();
    setSettings(d);
    setBaseText(d.base);
    setRand(makeItems(randomPalette(d.count, [])));
    historyRef.current = [];
    flash(T.resetDone);
  }

  const countChips = COUNT_CHOICES.map((n) => (
    <Chip key={n} label={String(n)} active={shownCount === n} onClick={() => chooseCount(n)} />
  ));

  return (
    <div className="space-y-4">
      <p className="text-sm opacity-90">{T.intro}</p>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {TAB_IDS.map((id) => (
          <Chip key={id} label={TAB_TEXT[id] ?? id} active={settings.tab === id} onClick={() => patch({ tab: id })} />
        ))}
      </div>
      <p className="text-sm opacity-80">{TAB_HINT[settings.tab] ?? ""}</p>

      {isRandom ? (
        <Card title={T.randomTitle}>
          <p className="text-sm opacity-80">{T.randomHint}</p>
          <div className="flex flex-wrap gap-2">
            <Btn label={T.generate} kind="primary" onClick={generate} />
            <Btn label={T.undo} kind="secondary" onClick={undo} />
            <Btn label={T.pastePalette} kind="ghost" onClick={pastePalette} />
          </div>
          <p className="text-sm font-medium">{T.countTitle}</p>
          <div className="flex gap-2 overflow-x-auto pb-1">{countChips}</div>
        </Card>
      ) : (
        <Card title={T.baseTitle}>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="color"
              value={settings.base}
              onChange={(e) => onBasePicker(e.target.value)}
              className="h-11 w-14 shrink-0 cursor-pointer rounded-lg border p-1"
              style={BORDER}
              aria-label={T.pickColor}
            />
            <input
              type="text"
              value={baseText}
              onChange={(e) => onBaseText(e.target.value)}
              className="input min-h-11 w-32 font-mono"
              dir="ltr"
              maxLength={7}
              autoCapitalize="off"
              spellCheck={false}
              aria-label={T.hexLabel}
            />
            <Btn label={T.paste} kind="secondary" onClick={pasteBase} />
            <Btn label={T.loadExample} kind="ghost" onClick={loadExample} />
          </div>
          {baseBad ? (
            <p className="text-sm" style={{ color: "#ef4444" }}>
              {T.badHex}
            </p>
          ) : null}
          {isScale ? <p className="text-sm opacity-80">{T.shadesHint}</p> : null}
          {settings.tab === "harmony" ? (
            <div className="space-y-3">
              <p className="text-sm font-medium">{T.schemeTitle}</p>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {SCHEME_IDS.map((id) => (
                  <Chip
                    key={id}
                    label={SCHEME_TEXT[id] ?? id}
                    active={settings.scheme === id}
                    onClick={() => patch({ scheme: id })}
                  />
                ))}
              </div>
              <p className="text-sm opacity-80">{SCHEME_HINT[settings.scheme] ?? ""}</p>
              <p className="text-sm font-medium">{T.countTitle}</p>
              <div className="flex gap-2 overflow-x-auto pb-1">{countChips}</div>
            </div>
          ) : null}
        </Card>
      )}

      <div ref={paletteRef}>
        <Card title={T.paletteTitle}>
          <div className="flex h-16 overflow-hidden rounded-xl border" style={BORDER}>
            {colors.map((hex, i) => (
              <div key={String(i) + hex} className="flex-1" style={{ background: hex }} />
            ))}
          </div>
          <p className="text-sm opacity-80">{T.tapHint}</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {colors.map((hex, i) => {
              const ink = readableOn(hex);
              const label = labels[i] ?? String(i + 1);
              const locked = isRandom ? (rand[i]?.locked ?? false) : false;
              const ratio = contrastRatio(hex, ink);
              return (
                <div key={String(i) + hex} className="overflow-hidden rounded-xl border" style={BORDER}>
                  <button
                    type="button"
                    className="flex h-28 w-full flex-col items-start justify-between p-3 text-start"
                    style={{ background: hex, color: ink }}
                    onClick={() => copyHex(hex)}
                    aria-label={T.copyHexAria(hex.toUpperCase())}
                  >
                    <span className="text-xs font-semibold opacity-80">{label}</span>
                    <span className="text-lg font-bold" dir="ltr">
                      {hex.toUpperCase()}
                    </span>
                  </button>
                  <div className="space-y-2 p-2">
                    <p className="text-xs opacity-80">
                      {T.contrastLine(
                        ink === "#ffffff" ? T.white : T.black,
                        ratio.toFixed(1),
                        RATING_TEXT[ratingFor(ratio)] ?? "",
                      )}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Btn label={T.copy} kind="secondary" onClick={() => copyHex(hex)} />
                      <Btn label={T.useAsBase} kind="ghost" onClick={() => useAsBase(hex)} />
                      {isRandom ? (
                        <Btn label={locked ? T.unlock : T.lock} kind={locked ? "primary" : "ghost"} onClick={() => toggleLock(i)} />
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <Card title={T.uiTitle}>
        <div
          className="rounded-xl border p-4"
          style={{ background: roles.background, color: roles.text, borderColor: "rgba(128,128,128,0.35)" }}
        >
          <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: roles.accent }}>
            {T.previewKicker}
          </p>
          <p className="mt-1 text-xl font-bold">{T.previewHeading}</p>
          <p className="mt-1 text-sm">{T.previewBody}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <span
              className="inline-flex min-h-11 items-center rounded-lg px-4 text-sm font-semibold"
              style={{ background: roles.accent, color: roles.accentText }}
            >
              {T.previewButton}
            </span>
            <span
              className="inline-flex min-h-11 items-center rounded-lg border px-4 text-sm font-semibold"
              style={{ borderColor: roles.accent, color: roles.text }}
            >
              {T.previewSecondary}
            </span>
          </div>
          <div className="mt-3 rounded-lg p-3 text-sm" style={{ background: roles.soft, color: readableOn(roles.soft) }}>
            {T.previewNote}
          </div>
        </div>
      </Card>

      <Card title={T.exportTitle}>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {EXPORT_IDS.map((id) => (
            <Chip
              key={id}
              label={EXPORT_TEXT[id] ?? id}
              active={settings.exportKind === id}
              onClick={() => patch({ exportKind: id })}
            />
          ))}
        </div>
        <label className="block text-sm font-medium">
          {T.prefixLabel}
          <input
            type="text"
            value={settings.prefix}
            onChange={(e) => patch({ prefix: e.target.value.slice(0, MAX_PREFIX) })}
            className="input mt-1 min-h-11 w-full"
            dir="ltr"
            maxLength={MAX_PREFIX}
            autoCapitalize="off"
            spellCheck={false}
          />
        </label>
        <pre
          className="max-h-64 overflow-auto rounded-lg border p-3 text-xs"
          style={BORDER}
          dir="ltr"
        >
          {exportText}
        </pre>
        <div className="flex flex-wrap gap-2">
          <Btn label={T.copyCode} kind="primary" onClick={copyCode} />
          <Btn label={T.downloadFile} kind="secondary" onClick={downloadFile} />
          <Btn label={T.downloadPng} kind="secondary" onClick={downloadPng} />
        </div>
      </Card>

      <Card title={T.savedTitle}>
        {saved.length === 0 ? (
          <p className="text-sm opacity-80">{T.savedEmpty}</p>
        ) : (
          <ul className="space-y-3">
            {saved.map((item) => (
              <li key={item.id} className="rounded-xl border p-3" style={BORDER}>
                <div className="flex h-10 overflow-hidden rounded-lg border" style={BORDER}>
                  {item.colors.map((hex, i) => (
                    <div key={String(i) + hex} className="flex-1" style={{ background: hex }} />
                  ))}
                </div>
                <p className="mt-2 break-words text-xs opacity-80" dir="ltr">
                  {item.colors.map((c) => c.toUpperCase()).join(" ")}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Btn label={T.load} kind="secondary" onClick={() => loadSavedPalette(item)} />
                  <Btn label={T.copyHexList} kind="ghost" onClick={() => copySaved(item)} />
                  <Btn label={T.remove} kind="ghost" onClick={() => removeSaved(item.id)} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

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
        <p className="px-1 text-sm font-medium">{T.ready(colors.length, kindName)}</p>
        {notice !== "" ? (
          <p className="rounded-lg border px-2 py-1 text-sm" style={noticeBad ? RED : ACTIVE} role="status" aria-live="polite">
            {notice}
          </p>
        ) : null}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {isRandom ? <Btn label={T.generate} kind="primary" onClick={generate} /> : null}
          <Btn label={T.copyHexList} kind={isRandom ? "secondary" : "primary"} onClick={copyList} />
          <Btn label={T.copyCode} kind="secondary" onClick={copyCode} />
          <Btn label={T.downloadPng} kind="secondary" onClick={downloadPng} />
          <Btn label={T.save} kind="secondary" onClick={savePalette} />
          {canShare ? <Btn label={T.share} kind="ghost" onClick={shareIt} /> : null}
          {isRandom ? <Btn label={T.undo} kind="ghost" onClick={undo} /> : null}
          <Btn label={armed ? T.resetAsk : T.resetAll} kind="ghost" onClick={resetAll} />
        </div>
      </div>
    </div>
  );
}
