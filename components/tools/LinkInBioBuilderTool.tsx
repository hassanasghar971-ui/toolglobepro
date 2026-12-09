"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import {
  ALIGNS,
  AVATAR_SHAPES,
  AVATAR_SIZE,
  FONTS,
  LANGS,
  MAX_AVATAR_BYTES,
  MAX_BIO,
  MAX_DESCRIPTION,
  MAX_HANDLE,
  MAX_LINKS,
  MAX_NAME,
  MAX_PAGE_TITLE,
  MAX_PROJECT_BYTES,
  MAX_SOCIALS,
  MAX_TITLE,
  MAX_URL,
  SHAPES,
  SOCIAL_KINDS,
  THEMES,
  accentOf,
  buildHtml,
  checkProfile,
  cleanProfile,
  emptyProfile,
  exampleProfile,
  formatBytes,
  makeId,
  normaliseUrl,
  parseBulkLinks,
  parseProject,
  projectJson,
  slugFor,
  socialKindById,
  socialUrl,
} from "../../lib/link-bio-engine";
import type { Profile, ProfilePatch } from "../../lib/link-bio-engine";

const STORE_KEY = "tgp-link-bio-project";
const BTN = "inline-flex min-h-11 items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-50";
const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const amberStyle = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const redStyle = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };

const ICON_COPY = "M9 9h11v11H9z M5 15V5h10";
const ICON_DOWN = "M12 4v12 M7 11l5 5 5-5 M5 20h14";
const ICON_UP = "M12 16V4 M7 9l5-5 5 5 M5 20h14";
const ICON_TRASH = "M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13";
const ICON_PLUS = "M12 5v14 M5 12h14";
const ICON_REFRESH = "M20 11a8 8 0 1 0-2 6 M20 4v7h-7";
const ICON_UNDO = "M9 14L4 9l5-5 M4 9h10a6 6 0 0 1 0 12h-3";
const ICON_REDO = "M15 14l5-5-5-5 M20 9H10a6 6 0 0 0 0 12h3";
const ICON_STAR = "M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.2l-5.6 3 1.1-6.2L3 9.6l6.2-.9z";
const ICON_SHARE = "M4 12v7h16v-7 M12 3v12 M8 7l4-4 4 4";
const ICON_PASTE = "M9 4h6v3H9z M7 5H5v15h14V5h-2";
const ICON_EYE = "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6";
const ICON_ARROW_UP = "M12 19V5 M6 11l6-6 6 6";
const ICON_ARROW_DOWN = "M12 5v14 M6 13l6 6 6-6";
const ICON_CAMERA = "M4 8h3l2-3h6l2 3h3v11H4z M12 11a3 3 0 1 0 0 6 3 3 0 0 0 0-6";

const TABS = [
  { id: "profile", name: "Profile" },
  { id: "links", name: "Links" },
  { id: "look", name: "Look" },
  { id: "preview", name: "Preview" },
  { id: "export", name: "Export" },
];

interface LinkPatch {
  title?: string;
  url?: string;
  emoji?: string;
  featured?: boolean;
}

function pause(ms: number) {
  return new Promise<void>((resolve) => window.setTimeout(() => resolve(), ms));
}

async function copyText(text: string) {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the older way */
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

function saveBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function readWithReader(file: File) {
  return new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(file);
  });
}

async function readBuffer(file: File) {
  let lastError: unknown;
  const waits = [0, 300, 900];
  for (const wait of waits) {
    if (wait > 0) await pause(wait);
    try {
      return await file.arrayBuffer();
    } catch (error) {
      lastError = error;
      try {
        return await readWithReader(file);
      } catch (error2) {
        lastError = error2;
      }
    }
  }
  throw lastError;
}

function paintSource(image: CanvasImageSource, width: number, height: number) {
  if (width < 1) throw new Error("size");
  if (height < 1) throw new Error("size");
  if (width * height > 100000000) throw new Error("big");
  const scale = Math.min(1, 1024 / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function loadViaImage(blob: Blob) {
  return new Promise<HTMLCanvasElement>((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      try {
        resolve(paintSource(img, img.naturalWidth, img.naturalHeight));
      } catch (error) {
        reject(error);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("decode"));
    };
    img.src = url;
  });
}

async function decodeToCanvas(blob: Blob) {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(blob);
      try {
        return paintSource(bitmap, bitmap.width, bitmap.height);
      } finally {
        bitmap.close();
      }
    } catch {
      return await loadViaImage(blob);
    }
  }
  return await loadViaImage(blob);
}

function drawAvatar(source: HTMLCanvasElement, zoom: number, px: number, py: number) {
  const canvas = document.createElement("canvas");
  canvas.width = AVATAR_SIZE;
  canvas.height = AVATAR_SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  const side = Math.min(source.width, source.height) / Math.max(1, zoom);
  const sx = (source.width - side) * (px / 100);
  const sy = (source.height - side) * (py / 100);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, AVATAR_SIZE, AVATAR_SIZE);
  ctx.drawImage(source, sx, sy, side, side, 0, 0, AVATAR_SIZE, AVATAR_SIZE);
  return canvas.toDataURL("image/jpeg", 0.85);
}

function shorten(text: string) {
  return text.length > 70 ? text.slice(0, 67) + "..." : text;
}

function Svg(props: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={props.d} />
    </svg>
  );
}

function Chip(props: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button type="button" className="chip min-h-11" aria-pressed={props.active} onClick={props.onClick} style={props.active ? activeStyle : borderStyle}>
      {props.label}
    </button>
  );
}

function Btn(props: { label: string; icon?: string; kind?: string; disabled?: boolean; onClick: () => void }) {
  const cls = props.kind === "primary" ? "btn-primary" : props.kind === "ghost" ? "btn-ghost" : "btn-secondary";
  return (
    <button type="button" className={BTN + " " + cls} onClick={props.onClick} disabled={props.disabled === true}>
      {props.icon ? <Svg d={props.icon} /> : null}
      <span>{props.label}</span>
    </button>
  );
}

function Stat(props: { label: string; value: string }) {
  return (
    <div className="rounded-xl border p-3 text-center" style={borderStyle}>
      <div className="text-xl font-semibold">{props.value}</div>
      <div className="text-xs opacity-70">{props.label}</div>
    </div>
  );
}

function PreviewFrame(props: { html: string; height: number }) {
  return (
    <iframe
      title="Live preview of your link page"
      sandbox=""
      srcDoc={props.html}
      className="mx-auto block w-full max-w-sm rounded-2xl border"
      style={{ height: props.height, background: "#ffffff", borderColor: "rgba(128,128,128,0.35)" }}
    />
  );
}

export default function LinkInBioBuilderTool() {
  const [profile, setProfile] = useState(emptyProfile);
  const [past, setPast] = useState([] as Profile[]);
  const [future, setFuture] = useState([] as Profile[]);
  const [tab, setTab] = useState("profile");
  const [loaded, setLoaded] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [note, setNote] = useState({ text: "", bad: false });
  const [problem, setProblem] = useState("");
  const [origin, setOrigin] = useState("");
  const [shareOk, setShareOk] = useState(false);
  const [fileKey, setFileKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [hasSource, setHasSource] = useState(false);
  const [adj, setAdj] = useState({ zoom: 1, px: 50, py: 50 });
  const [bulkText, setBulkText] = useState("");
  const [armed, setArmed] = useState("");
  const profileRef = useRef(emptyProfile());
  const lastPush = useRef(0);
  const timer = useRef(0);
  const sourceRef = useRef(null as unknown as HTMLCanvasElement);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORE_KEY);
      if (raw) {
        const clean = cleanProfile(JSON.parse(raw));
        profileRef.current = clean;
        setProfile(clean);
      }
    } catch {
      /* nothing saved yet, or storage is blocked */
    }
    setOrigin(window.location.origin);
    setShareOk(typeof navigator.share === "function");
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify(profile));
      setSaveFailed(false);
    } catch {
      setSaveFailed(true);
    }
    return undefined;
  }, [loaded, profile]);

  useEffect(() => {
    if (armed === "") return undefined;
    const id = window.setTimeout(() => setArmed(""), 5000);
    return () => window.clearTimeout(id);
  }, [armed]);

  useEffect(() => {
    return () => {
      window.clearTimeout(timer.current);
      const source = sourceRef.current;
      if (source) {
        source.width = 0;
        source.height = 0;
      }
    };
  }, []);

  const html = useMemo(() => buildHtml(profile, false, origin), [profile, origin]);
  const previewHtml = useMemo(() => buildHtml(profile, true, origin), [profile, origin]);
  const slowPreview = useDeferredValue(previewHtml);
  const sizeBytes = useMemo(() => new Blob([html]).size, [html]);
  const problems = useMemo(() => checkProfile(profile), [profile]);
  const goodLinks = profile.links.filter((l) => normaliseUrl(l.url) !== "").length;

  function flash(message: string, bad?: boolean) {
    setNote({ text: message, bad: bad === true });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNote({ text: "", bad: false }), 4000);
  }

  function commit(next: Profile, force?: boolean) {
    const now = Date.now();
    const push = force === true ? true : now - lastPush.current > 900;
    if (push) {
      lastPush.current = now;
      const before = profileRef.current;
      setPast((p) => p.concat([before]).slice(-40));
    }
    setFuture([]);
    profileRef.current = next;
    setProfile(next);
  }

  function patch(change: ProfilePatch, force?: boolean) {
    commit({ ...profileRef.current, ...change }, force);
  }

  function undo() {
    const last = past[past.length - 1];
    if (last === undefined) return;
    setPast(past.slice(0, -1));
    setFuture(future.concat([profileRef.current]));
    profileRef.current = last;
    setProfile(last);
    lastPush.current = 0;
  }

  function redo() {
    const next = future[future.length - 1];
    if (next === undefined) return;
    setFuture(future.slice(0, -1));
    setPast(past.concat([profileRef.current]));
    profileRef.current = next;
    setProfile(next);
    lastPush.current = 0;
  }

  function dropSource() {
    const source = sourceRef.current;
    if (source) {
      source.width = 0;
      source.height = 0;
    }
    sourceRef.current = null as unknown as HTMLCanvasElement;
    setHasSource(false);
  }

  async function loadAvatar(file: File) {
    setProblem("");
    const lowerName = file.name.toLowerCase();
    const lowerType = file.type.toLowerCase();
    const isHeic = ["heic", "heif"].some((w) => (lowerName.includes(w) ? true : lowerType.includes(w)));
    if (isHeic) {
      setProblem("HEIC photos do not open in the browser. Take the photo as a JPG, or screenshot it and use the screenshot.");
      return;
    }
    const looksImage = lowerType.startsWith("image/")
      ? true
      : [".jpg", ".jpeg", ".png", ".webp", ".gif", ".bmp", ".avif"].some((ext) => lowerName.endsWith(ext));
    if (!looksImage) {
      setProblem("That is not a photo this page can open. Please choose a JPG, PNG, WebP, GIF, BMP or AVIF image.");
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setProblem("That photo is " + formatBytes(file.size) + ". The limit here is " + formatBytes(MAX_AVATAR_BYTES) + ".");
      return;
    }
    setBusy(true);
    try {
      const buffer = await readBuffer(file);
      const blob = new Blob([buffer as BlobPart], { type: lowerType.startsWith("image/") ? file.type : "image/jpeg" });
      const source = await decodeToCanvas(blob);
      dropSource();
      sourceRef.current = source;
      setHasSource(true);
      const start = { zoom: 1, px: 50, py: 50 };
      setAdj(start);
      const url = drawAvatar(source, start.zoom, start.px, start.py);
      if (url === "") {
        setProblem("This browser could not prepare the photo. Try another one.");
        return;
      }
      const shape = profileRef.current.avatarShape;
      patch({ avatar: url, avatarShape: shape === "none" ? "circle" : shape }, true);
      flash("Photo added. Use the sliders to crop it.");
    } catch {
      setProblem("This photo could not be opened. It may be damaged, over 100 megapixels, or your phone blocked reading it. Tap Refresh page and try again, or choose a JPG or PNG.");
    } finally {
      setBusy(false);
    }
  }

  function changeAdj(next: { zoom: number; px: number; py: number }) {
    setAdj(next);
    const source = sourceRef.current;
    if (hasSource && source) {
      patch({ avatar: drawAvatar(source, next.zoom, next.px, next.py) });
    }
  }

  function removePhoto() {
    dropSource();
    patch({ avatar: "" }, true);
    flash("Photo removed.");
  }

  function updateLink(id: string, change: LinkPatch) {
    patch({ links: profileRef.current.links.map((l) => (l.id === id ? { ...l, ...change } : l)) });
  }

  function addLink() {
    if (profileRef.current.links.length >= MAX_LINKS) {
      flash("You can add up to " + MAX_LINKS + " links.", true);
      return;
    }
    patch({ links: profileRef.current.links.concat([{ id: makeId(), title: "", url: "", emoji: "", featured: false }]) }, true);
  }

  function moveLink(id: string, step: number) {
    const list = profileRef.current.links.slice();
    const i = list.findIndex((l) => l.id === id);
    const j = i + step;
    if (i < 0) return;
    if (j < 0) return;
    if (j >= list.length) return;
    const a = list[i];
    const b = list[j];
    if (a === undefined) return;
    if (b === undefined) return;
    list[i] = b;
    list[j] = a;
    patch({ links: list }, true);
  }

  function duplicateLink(id: string) {
    const list = profileRef.current.links;
    if (list.length >= MAX_LINKS) {
      flash("You can add up to " + MAX_LINKS + " links.", true);
      return;
    }
    const i = list.findIndex((l) => l.id === id);
    const found = list[i];
    if (found === undefined) return;
    const copy = { ...found, id: makeId() };
    patch({ links: list.slice(0, i + 1).concat([copy], list.slice(i + 1)) }, true);
  }

  function removeLink(id: string) {
    patch({ links: profileRef.current.links.filter((l) => l.id !== id) }, true);
  }

  function addBulk(raw: string) {
    const result = parseBulkLinks(raw);
    if (result.links.length === 0) {
      flash("No web addresses were found in that text.", true);
      return;
    }
    const room = MAX_LINKS - profileRef.current.links.length;
    if (room <= 0) {
      flash("You already have " + MAX_LINKS + " links.", true);
      return;
    }
    const add = result.links.slice(0, room);
    patch({ links: profileRef.current.links.concat(add) }, true);
    const skipped = result.skipped + (result.links.length - add.length);
    flash("Added " + add.length + " link(s)." + (skipped > 0 ? " " + skipped + " line(s) were skipped." : ""));
    setBulkText("");
  }

  async function pasteLinks() {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip.trim() === "") {
        flash("The clipboard is empty.", true);
        return;
      }
      addBulk(clip);
    } catch {
      flash("Paste is blocked here. Long-press inside the box below and choose Paste.", true);
    }
  }

  function addSocial(kindId: string) {
    if (profileRef.current.socials.length >= MAX_SOCIALS) {
      flash("You can add up to " + MAX_SOCIALS + " social buttons.", true);
      return;
    }
    patch({ socials: profileRef.current.socials.concat([{ id: makeId(), kind: kindId, value: "" }]) }, true);
  }

  function updateSocial(id: string, value: string) {
    patch({ socials: profileRef.current.socials.map((s) => (s.id === id ? { ...s, value: value } : s)) });
  }

  function removeSocial(id: string) {
    patch({ socials: profileRef.current.socials.filter((s) => s.id !== id) }, true);
  }

  function loadExample() {
    dropSource();
    commit(exampleProfile(), true);
    setTab("look");
    flash("Example loaded. Replace the example links with your own.");
  }

  function clearAll() {
    if (armed !== "clear") {
      setArmed("clear");
      flash("Tap Clear everything again to confirm. Download the project first if you want to keep it.", true);
      return;
    }
    dropSource();
    commit(emptyProfile(), true);
    setArmed("");
    setBulkText("");
    setProblem("");
    flash("Everything was cleared. Undo brings it back.");
  }

  function downloadPage() {
    if (goodLinks === 0) {
      flash("Add at least one valid link first.", true);
      return;
    }
    saveBlob("index.html", new Blob([html], { type: "text/html;charset=utf-8" }));
    flash("Downloaded index.html. Upload it to a static host to publish it.");
  }

  async function copyHtml() {
    if (goodLinks === 0) {
      flash("Add at least one valid link first.", true);
      return;
    }
    const ok = await copyText(html);
    flash(ok ? "Page code copied." : "Copy was blocked by the browser.", !ok);
  }

  async function sharePage() {
    if (goodLinks === 0) {
      flash("Add at least one valid link first.", true);
      return;
    }
    try {
      const file = new File([html], "index.html", { type: "text/html" });
      if (typeof navigator.canShare === "function") {
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: "My link page" });
          return;
        }
      }
      flash("This phone cannot share an HTML file. Use Download instead.", true);
    } catch {
      /* the share sheet was closed */
    }
  }

  function openFull() {
    if (goodLinks === 0) {
      flash("Add at least one valid link first.", true);
      return;
    }
    const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
    const win = window.open(url, "_blank");
    if (!win) flash("Your browser blocked the new tab. Allow pop-ups for this page, or use Download.", true);
    window.setTimeout(() => URL.revokeObjectURL(url), 120000);
  }

  function downloadProject() {
    saveBlob("link-page-" + slugFor(profile) + ".json", new Blob([projectJson(profile)], { type: "application/json" }));
  }

  async function copyProject() {
    const ok = await copyText(projectJson(profile));
    flash(ok ? "Project text copied." : "Copy was blocked by the browser.", !ok);
  }

  function applyProject(text: string) {
    const result = parseProject(text);
    if (!result.ok) {
      flash(result.message, true);
      return;
    }
    dropSource();
    commit(result.profile, true);
    setTab("profile");
    flash("Project loaded.");
  }

  async function pasteProject() {
    try {
      const clip = await navigator.clipboard.readText();
      applyProject(clip);
    } catch {
      flash("Paste is blocked here. Open the project file instead.", true);
    }
  }

  async function openProjectFile(file: File) {
    setProblem("");
    const lower = file.name.toLowerCase();
    const okName = [".json", ".html", ".htm", ".txt"].some((ext) => lower.endsWith(ext));
    if (!okName) {
      setProblem("Choose the .json project or the .html page you downloaded from this tool.");
      return;
    }
    if (file.size > MAX_PROJECT_BYTES) {
      setProblem("That file is " + formatBytes(file.size) + ". The limit here is " + formatBytes(MAX_PROJECT_BYTES) + ".");
      return;
    }
    try {
      const buffer = await readBuffer(file);
      applyProject(new TextDecoder("utf-8").decode(buffer));
    } catch {
      setProblem("Your phone would not let this page read that file. Tap Refresh page, then pick it again.");
    }
  }

  const noteView =
    note.text !== "" ? (
      <div role="status" aria-live="polite" className="rounded-lg border p-3 text-sm" style={note.bad ? redStyle : activeStyle}>
        {note.text}
      </div>
    ) : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Link page builder sections">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className={"chip min-h-11" + (t.id === "preview" ? " lg:hidden" : "")}
            style={tab === t.id ? activeStyle : borderStyle}
            onClick={() => setTab(t.id)}
          >
            {t.id === "links" ? "Links (" + profile.links.length + ")" : t.name}
          </button>
        ))}
      </div>

      {saveFailed ? (
        <div role="alert" className="rounded-lg border p-3 text-sm" style={amberStyle}>
          This browser is blocking storage, so your page will not be remembered after you leave. Download the project from the Export tab.
        </div>
      ) : null}

      {problem !== "" ? (
        <div role="alert" className="space-y-2 rounded-lg border p-3 text-sm" style={amberStyle}>
          <div>{problem}</div>
          <Btn label="Refresh page" icon={ICON_REFRESH} onClick={() => window.location.reload()} />
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-4">
          {tab === "profile" ? (
            <div className="space-y-4">
              <section className="card space-y-3 p-4">
                <h2 className="text-lg font-semibold">1. About you</h2>
                <div className="flex flex-wrap gap-2">
                  <Btn label="Load example" icon={ICON_PLUS} onClick={loadExample} />
                  <Btn label="Undo" icon={ICON_UNDO} kind="ghost" disabled={past.length === 0} onClick={undo} />
                  <Btn label="Redo" icon={ICON_REDO} kind="ghost" disabled={future.length === 0} onClick={redo} />
                </div>
                <input className="input w-full" dir="auto" value={profile.name} maxLength={MAX_NAME} onChange={(e) => patch({ name: e.target.value })} placeholder="Your name or brand" aria-label="Name" />
                <input className="input w-full" dir="auto" value={profile.handle} maxLength={MAX_HANDLE} onChange={(e) => patch({ handle: e.target.value })} placeholder="Handle or short tagline, for example @yourname" aria-label="Handle or tagline" />
                <textarea className="input w-full" dir="auto" rows={4} value={profile.bio} maxLength={MAX_BIO} onChange={(e) => patch({ bio: e.target.value })} placeholder="A short bio. New lines are kept." aria-label="Bio" />
                <p className="text-xs opacity-70">{profile.bio.length} of {MAX_BIO} characters</p>
              </section>

              <section className="card space-y-3 p-4">
                <h2 className="text-lg font-semibold">2. Profile photo</h2>
                {profile.avatar !== "" ? (
                  <img
                    src={profile.avatar}
                    alt="Your profile photo as it will appear"
                    width={96}
                    height={96}
                    className="h-24 w-24 object-cover"
                    style={{ borderRadius: profile.avatarShape === "soft" ? 24 : 999 }}
                  />
                ) : (
                  <p className="text-sm opacity-80">No photo yet. A photo is optional.</p>
                )}
                <div className="flex flex-wrap gap-2">
                  <label className={BTN + " btn-secondary cursor-pointer"}>
                    <Svg d={ICON_UP} />
                    <span>{busy ? "Working..." : "Choose photo"}</span>
                    <input
                      key={"a" + fileKey}
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) void loadAvatar(file);
                        setFileKey((k) => k + 1);
                      }}
                    />
                  </label>
                  <label className={BTN + " btn-secondary cursor-pointer"}>
                    <Svg d={ICON_CAMERA} />
                    <span>Take selfie</span>
                    <input
                      key={"b" + fileKey}
                      type="file"
                      accept="image/*"
                      capture="user"
                      className="sr-only"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) void loadAvatar(file);
                        setFileKey((k) => k + 1);
                      }}
                    />
                  </label>
                  <Btn label="Remove photo" icon={ICON_TRASH} kind="ghost" disabled={profile.avatar === ""} onClick={removePhoto} />
                </div>
                {hasSource ? (
                  <div className="space-y-2">
                    <label className="flex items-center gap-3 text-sm">
                      <span className="w-24">Zoom</span>
                      <input type="range" min={1} max={3} step={0.05} className="w-full" value={adj.zoom} onChange={(e) => changeAdj({ zoom: Number(e.target.value), px: adj.px, py: adj.py })} />
                    </label>
                    <label className="flex items-center gap-3 text-sm">
                      <span className="w-24">Left or right</span>
                      <input type="range" min={0} max={100} className="w-full" value={adj.px} onChange={(e) => changeAdj({ zoom: adj.zoom, px: Number(e.target.value), py: adj.py })} />
                    </label>
                    <label className="flex items-center gap-3 text-sm">
                      <span className="w-24">Up or down</span>
                      <input type="range" min={0} max={100} className="w-full" value={adj.py} onChange={(e) => changeAdj({ zoom: adj.zoom, px: adj.px, py: Number(e.target.value) })} />
                    </label>
                  </div>
                ) : profile.avatar !== "" ? (
                  <p className="text-xs opacity-70">To crop this photo again, choose it again. The crop controls need the original.</p>
                ) : null}
                <div className="flex flex-wrap gap-2">
                  {AVATAR_SHAPES.map((a) => (
                    <Chip key={a.id} label={a.name} active={profile.avatarShape === a.id} onClick={() => patch({ avatarShape: a.id }, true)} />
                  ))}
                </div>
                <p className="text-xs opacity-70">The photo is cropped to a square and shrunk to {AVATAR_SIZE} pixels inside your browser, so the page stays small. Transparent areas become white.</p>
              </section>
            </div>
          ) : null}

          {tab === "links" ? (
            <div className="space-y-4">
              <section className="card space-y-3 p-4">
                <h2 className="text-lg font-semibold">Your links ({profile.links.length} of {MAX_LINKS})</h2>
                <div className="flex flex-wrap gap-2">
                  <Btn label="Add link" icon={ICON_PLUS} kind="primary" onClick={addLink} />
                  <Btn label="Paste links" icon={ICON_PASTE} onClick={() => void pasteLinks()} />
                  <Btn label="Undo" icon={ICON_UNDO} kind="ghost" disabled={past.length === 0} onClick={undo} />
                  <Btn label="Redo" icon={ICON_REDO} kind="ghost" disabled={future.length === 0} onClick={redo} />
                </div>
                {profile.links.length === 0 ? (
                  <p className="text-sm opacity-80">No links yet. Tap Add link, or paste several at once below.</p>
                ) : null}
                <ul className="space-y-3">
                  {profile.links.map((link, index) => {
                    const url = normaliseUrl(link.url);
                    const empty = link.url.trim() === "";
                    return (
                      <li key={link.id} className="space-y-2 rounded-xl border p-3" style={borderStyle}>
                        <div className="flex gap-2">
                          <input className="input w-16 text-center" value={link.emoji} maxLength={8} placeholder="🙂" aria-label={"Emoji for link " + (index + 1)} onChange={(e) => updateLink(link.id, { emoji: e.target.value })} />
                          <input className="input min-w-0 flex-1" dir="auto" value={link.title} maxLength={MAX_TITLE} placeholder="Button text, for example My shop" aria-label={"Button text for link " + (index + 1)} onChange={(e) => updateLink(link.id, { title: e.target.value })} />
                        </div>
                        <input
                          className="input w-full"
                          type="text"
                          inputMode="url"
                          autoCapitalize="none"
                          autoCorrect="off"
                          spellCheck={false}
                          value={link.url}
                          maxLength={MAX_URL}
                          placeholder="example.com/page, mailto: or tel:"
                          aria-label={"Address for link " + (index + 1)}
                          onChange={(e) => updateLink(link.id, { url: e.target.value })}
                        />
                        {empty ? (
                          <p className="text-xs opacity-70">Add a web address, an email (mailto:) or a phone (tel:) link.</p>
                        ) : url === "" ? (
                          <p className="rounded-lg border p-2 text-xs" style={redStyle}>This is not a valid address, so it will be left out of the page.</p>
                        ) : (
                          <p className="break-all text-xs opacity-70">Opens: {shorten(url)}</p>
                        )}
                        <div className="flex flex-wrap gap-2">
                          <Chip label={link.featured ? "Featured" : "Feature"} active={link.featured} onClick={() => updateLink(link.id, { featured: !link.featured })} />
                          <Btn label="Up" icon={ICON_ARROW_UP} kind="ghost" disabled={index === 0} onClick={() => moveLink(link.id, -1)} />
                          <Btn label="Down" icon={ICON_ARROW_DOWN} kind="ghost" disabled={index === profile.links.length - 1} onClick={() => moveLink(link.id, 1)} />
                          <Btn label="Duplicate" icon={ICON_COPY} kind="ghost" onClick={() => duplicateLink(link.id)} />
                          <Btn label="Delete" icon={ICON_TRASH} kind="ghost" onClick={() => removeLink(link.id)} />
                        </div>
                      </li>
                    );
                  })}
                </ul>
                <details className="rounded-lg border p-3 text-sm" style={borderStyle}>
                  <summary className="cursor-pointer font-medium">Add many links at once</summary>
                  <div className="mt-3 space-y-2">
                    <p className="opacity-80">One link per line, written as the button text followed by the address. A line with only an address also works.</p>
                    <textarea className="input w-full" rows={5} value={bulkText} maxLength={20000} onChange={(e) => setBulkText(e.target.value)} placeholder={"My shop https://example.com/shop\nexample.org/blog"} aria-label="Links to add" />
                    <div className="flex flex-wrap gap-2">
                      <Btn label="Add these links" icon={ICON_PLUS} kind="primary" onClick={() => addBulk(bulkText)} disabled={bulkText.trim() === ""} />
                      <Btn label="Clear box" kind="ghost" onClick={() => setBulkText("")} />
                    </div>
                  </div>
                </details>
              </section>

              <section className="card space-y-3 p-4">
                <h2 className="text-lg font-semibold">Social buttons ({profile.socials.length} of {MAX_SOCIALS})</h2>
                <p className="text-sm opacity-80">Small buttons under your bio. Type a handle, or paste the full address.</p>
                <div className="flex flex-wrap gap-2">
                  {SOCIAL_KINDS.map((k) => (
                    <Chip key={k.id} label={"+ " + k.name} active={false} onClick={() => addSocial(k.id)} />
                  ))}
                </div>
                <ul className="space-y-3">
                  {profile.socials.map((item) => {
                    const kind = socialKindById(item.kind);
                    const url = socialUrl(item.kind, item.value);
                    const empty = item.value.trim() === "";
                    return (
                      <li key={item.id} className="space-y-2 rounded-xl border p-3" style={borderStyle}>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold">{kind.name}</span>
                          <Btn label="Delete" icon={ICON_TRASH} kind="ghost" onClick={() => removeSocial(item.id)} />
                        </div>
                        <input
                          className="input w-full"
                          type="text"
                          autoCapitalize="none"
                          autoCorrect="off"
                          spellCheck={false}
                          value={item.value}
                          maxLength={MAX_URL}
                          placeholder={kind.hint}
                          aria-label={kind.name + " handle or address"}
                          onChange={(e) => updateSocial(item.id, e.target.value)}
                        />
                        {empty ? null : url === "" ? (
                          <p className="rounded-lg border p-2 text-xs" style={redStyle}>
                            {kind.mode === "phone"
                              ? "Use the full number with the country code and no leading 0 or +, for example 923001234567."
                              : "This is not valid, so the button will be left out."}
                          </p>
                        ) : (
                          <p className="break-all text-xs opacity-70">Opens: {shorten(url)}</p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            </div>
          ) : null}

          {tab === "look" ? (
            <div className="space-y-4">
              <section className="card space-y-3 p-4 lg:hidden">
                <h2 className="text-lg font-semibold">Live preview</h2>
                <PreviewFrame html={slowPreview} height={380} />
                <p className="text-xs opacity-70">The Preview tab shows the whole page.</p>
              </section>

              <section className="card space-y-4 p-4">
                <h2 className="text-lg font-semibold">Theme</h2>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      aria-pressed={profile.themeId === t.id}
                      className="min-h-11 rounded-xl border p-3 text-left text-sm font-semibold"
                      style={{
                        background: t.bg,
                        color: t.text,
                        borderWidth: profile.themeId === t.id ? 3 : 1,
                        borderColor: profile.themeId === t.id ? "rgb(34,197,94)" : "rgba(128,128,128,0.5)",
                      }}
                      onClick={() => patch({ themeId: t.id }, true)}
                    >
                      {t.name}
                    </button>
                  ))}
                </div>
                <div className="space-y-2">
                  <div className="text-sm font-medium">Accent colour (photo border and featured links)</div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input type="color" aria-label="Accent colour" className="h-11 w-16 cursor-pointer rounded border" value={accentOf(profile)} onChange={(e) => patch({ accent: e.target.value })} />
                    <Btn label="Use theme colour" kind="ghost" disabled={profile.accent === ""} onClick={() => patch({ accent: "" }, true)} />
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="text-sm font-medium">Button shape</div>
                  <div className="flex flex-wrap gap-2">
                    {SHAPES.map((s) => (
                      <Chip key={s.id} label={s.name} active={profile.shape === s.id} onClick={() => patch({ shape: s.id }, true)} />
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="text-sm font-medium">Font</div>
                  <div className="flex flex-wrap gap-2">
                    {FONTS.map((f) => (
                      <Chip key={f.id} label={f.name} active={profile.fontId === f.id} onClick={() => patch({ fontId: f.id }, true)} />
                    ))}
                  </div>
                  <p className="text-xs opacity-70">Fonts come from the visitor&apos;s own device, so no font files are loaded. Urdu friendly uses a Nastaliq font only if the device has one.</p>
                </div>
                <div className="space-y-2">
                  <div className="text-sm font-medium">Alignment</div>
                  <div className="flex flex-wrap gap-2">
                    {ALIGNS.map((a) => (
                      <Chip key={a.id} label={a.name} active={profile.align === a.id} onClick={() => patch({ align: a.id }, true)} />
                    ))}
                  </div>
                </div>
              </section>

              <section className="card space-y-3 p-4">
                <h2 className="text-lg font-semibold">Page details</h2>
                <input className="input w-full" dir="auto" value={profile.pageTitle} maxLength={MAX_PAGE_TITLE} onChange={(e) => patch({ pageTitle: e.target.value })} placeholder="Browser tab title (defaults to your name)" aria-label="Page title" />
                <textarea className="input w-full" dir="auto" rows={2} value={profile.description} maxLength={MAX_DESCRIPTION} onChange={(e) => patch({ description: e.target.value })} placeholder="Short description for search and link previews (defaults to your bio)" aria-label="Page description" />
                <div className="space-y-2">
                  <div className="text-sm font-medium">Page language</div>
                  <div className="flex flex-wrap gap-2">
                    {LANGS.map((l) => (
                      <Chip key={l.id} label={l.name} active={profile.lang === l.id} onClick={() => patch({ lang: l.id }, true)} />
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Chip label={profile.credit ? "Small credit link: on" : "Small credit link: off"} active={profile.credit} onClick={() => patch({ credit: !profile.credit }, true)} />
                  <Chip label={profile.embed ? "Include edit data: on" : "Include edit data: off"} active={profile.embed} onClick={() => patch({ embed: !profile.embed }, true)} />
                </div>
                <p className="text-xs opacity-70">The credit link is off by default and you never need it. Edit data lets you reopen the exported page here later; switch it off for a slightly smaller file.</p>
              </section>
            </div>
          ) : null}

          {tab === "preview" ? (
            <section className="card space-y-3 p-4 lg:hidden">
              <h2 className="text-lg font-semibold">Preview</h2>
              <PreviewFrame html={slowPreview} height={640} />
              <p className="text-sm opacity-80">Links are switched off inside this preview. Tap Open full page to try the real page and its links.</p>
              <Btn label="Open full page" icon={ICON_EYE} kind="primary" onClick={openFull} />
            </section>
          ) : null}

          {tab === "export" ? (
            <div className="space-y-4">
              <section className="card space-y-3 p-4">
                <h2 className="text-lg font-semibold">Check and export</h2>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  <Stat label="Links ready" value={String(goodLinks)} />
                  <Stat label="Page size" value={formatBytes(sizeBytes)} />
                  <Stat label="Things to check" value={String(problems.length)} />
                </div>
                {problems.length > 0 ? (
                  <ul className="space-y-1 rounded-lg border p-3 text-sm" style={amberStyle}>
                    {problems.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="rounded-lg border p-3 text-sm" style={activeStyle}>Everything looks ready.</p>
                )}
                <div className="flex flex-wrap gap-2">
                  <Btn label="Download page (index.html)" icon={ICON_DOWN} kind="primary" onClick={downloadPage} />
                  <Btn label="Copy page code" icon={ICON_COPY} onClick={() => void copyHtml()} />
                  <Btn label="Open full page" icon={ICON_EYE} onClick={openFull} />
                  {shareOk ? <Btn label="Share file" icon={ICON_SHARE} onClick={() => void sharePage()} /> : null}
                </div>
              </section>

              <section className="card space-y-2 p-4 text-sm">
                <h2 className="text-lg font-semibold">How to publish it</h2>
                <ol className="list-decimal space-y-1 pl-5">
                  <li>Download index.html. Keep the file name exactly as it is.</li>
                  <li>Upload it to any static web host. Several have free plans, and their rules change, so check the host&apos;s own pages.</li>
                  <li>Open the address the host gives you, test your links, then put that address in your bio.</li>
                </ol>
                <p className="opacity-80">This tool does not host pages, so the file on your phone is private until you upload it. To change the page later, edit it here, download again and upload the new file.</p>
              </section>

              <section className="card space-y-3 p-4">
                <h2 className="text-lg font-semibold">Project backup</h2>
                <p className="text-sm opacity-80">Your page is remembered in this browser. Download the project to keep a copy or move it to another phone. An exported page with edit data can also be reopened here.</p>
                <div className="flex flex-wrap gap-2">
                  <Btn label="Download project (.json)" icon={ICON_DOWN} onClick={downloadProject} />
                  <Btn label="Copy project text" icon={ICON_COPY} onClick={() => void copyProject()} />
                  <label className={BTN + " btn-secondary cursor-pointer"}>
                    <Svg d={ICON_UP} />
                    <span>Open project or page</span>
                    <input
                      key={"c" + fileKey}
                      type="file"
                      accept=".json,.html,.htm,.txt,application/json,text/html,text/plain"
                      className="sr-only"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) void openProjectFile(file);
                        setFileKey((k) => k + 1);
                      }}
                    />
                  </label>
                  <Btn label="Paste project text" icon={ICON_PASTE} onClick={() => void pasteProject()} />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Btn label="Load example" icon={ICON_PLUS} kind="ghost" onClick={loadExample} />
                  <Btn label={armed === "clear" ? "Tap again to clear" : "Clear everything"} icon={ICON_TRASH} kind="ghost" onClick={clearAll} />
                </div>
              </section>
            </div>
          ) : null}
        </div>

        <div className="hidden lg:block">
          <div className="sticky top-4 space-y-2">
            <h2 className="text-lg font-semibold">Live preview</h2>
            <PreviewFrame html={slowPreview} height={640} />
            <Btn label="Open full page" icon={ICON_EYE} onClick={openFull} />
          </div>
        </div>
      </div>

      <section className="card space-y-2 p-4 text-sm">
        <h2 className="text-base font-semibold">What this tool can do, and its limits</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Builds one self-contained HTML page with up to 30 links and 10 social buttons. No scripts, no trackers, no external files.</li>
          <li>It does not host your page and gives no click counts or statistics. You upload the file to a host you choose.</li>
          <li>Your photo can be up to 25 MB. It is cropped to a {AVATAR_SIZE} pixel square inside your browser. HEIC photos do not open.</li>
          <li>Link previews on social apps cannot show your photo, because a photo embedded in the file is not accepted as a preview image.</li>
          <li>Your page is saved in this browser on this device only, and clearing site data removes it. Download the project to keep a copy.</li>
          <li>Only web, email and phone addresses are accepted. Other kinds of address are left out for safety.</li>
        </ul>
      </section>

      <div
        className="sticky bottom-0 z-10 space-y-2 rounded-xl border p-2"
        style={{ background: "rgba(128,128,128,0.2)", backdropFilter: "blur(10px)", borderColor: "rgba(128,128,128,0.35)" }}
      >
        {noteView}
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2 text-sm font-medium">{goodLinks} links</span>
          <Btn label="Download" icon={ICON_DOWN} kind="primary" onClick={downloadPage} />
          <Btn label="Copy code" icon={ICON_COPY} onClick={() => void copyHtml()} />
          <Btn label="Undo" icon={ICON_UNDO} kind="ghost" disabled={past.length === 0} onClick={undo} />
          <Btn label="Redo" icon={ICON_REDO} kind="ghost" disabled={future.length === 0} onClick={redo} />
          {shareOk ? <Btn label="Share" icon={ICON_SHARE} kind="ghost" onClick={() => void sharePage()} /> : null}
        </div>
      </div>
    </div>
  );
}
