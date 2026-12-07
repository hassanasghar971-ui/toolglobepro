"use client";

import { useEffect, useRef, useState } from "react";
import {
  FILE_EXTENSION,
  ITERATIONS_STANDARD,
  ITERATIONS_STRONG,
  MAX_FILES,
  MAX_FILE_BYTES,
  MAX_TEXT_CHARS,
  MAX_TOTAL_BYTES,
  MIN_PASSWORD,
  TEXT_PREFIX,
  bytesToBase64,
  decryptBlob,
  encryptBlob,
  errorCode,
  estimateStrength,
  formatBytes,
  generatePassword,
  isCryptoSupported,
  parseTextPackage,
  pause,
  probeEncrypted,
  selfTest,
} from "../../lib/file-crypto-engine";

type Item = {
  id: number;
  file: File;
  encrypted: boolean;
  status: string;
  progress: number;
  error: string;
  soft: boolean;
  hasOut: boolean;
  outBlob: Blob;
  outName: string;
  outSize: number;
};

const SETTINGS_KEY = "tgp-file-crypto-settings";
const STRENGTH_COLORS = [
  "rgba(239,68,68,0.85)",
  "rgba(239,68,68,0.85)",
  "rgba(245,158,11,0.9)",
  "rgba(132,204,22,0.9)",
  "rgba(34,197,94,0.9)",
] as const;
const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const amberStyle = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const redStyle = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };
const EXAMPLE_TEXT = "Meet at the old library at 6 pm. The guest Wi-Fi password is on the fridge.";

const ICON_LOCK = "M5 11h14v10H5z M8 11V7a4 4 0 0 1 8 0v4";
const ICON_UNLOCK = "M5 11h14v10H5z M8 11V7a4 4 0 0 1 7.5-1.5";
const ICON_COPY = "M9 9h11v11H9z M5 15H4V4h11v1";
const ICON_DOWNLOAD = "M12 3v12 M7 11l5 5 5-5 M4 21h16";
const ICON_SHARE = "M4 12v7h16v-7 M12 16V4 M8 8l4-4 4 4";
const ICON_RESET = "M3 12a9 9 0 1 0 3-6.7 M3 4v5h5";
const ICON_KEY = "M21 2l-2 2 M15.5 7.5l3 3 M7.5 21a5.5 5.5 0 1 1 5.3-7l8.2-8.2";
const ICON_PASTE = "M9 4h6v3H9z M7 5H5v16h14V5h-2";
const ICON_PLUS = "M12 5v14 M5 12h14";
const ICON_X = "M6 6l12 12 M18 6L6 18";
const ICON_EYE = "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z";

const btn =
  "btn-secondary inline-flex min-h-11 items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
const primary =
  "btn-primary inline-flex min-h-11 items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
const ghost =
  "btn-ghost inline-flex min-h-11 items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";

function Svg(props: { d: string }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={props.d} />
    </svg>
  );
}

function Stat(props: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-3" style={borderStyle}>
      <div className="text-xs opacity-70">{props.label}</div>
      <div className="text-base font-semibold">{props.value}</div>
    </div>
  );
}

function Chip(props: { on: boolean; label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      className="chip min-h-11"
      aria-pressed={props.on}
      disabled={props.disabled === true}
      style={props.on ? activeStyle : borderStyle}
      onClick={props.onClick}
    >
      {props.label}
    </button>
  );
}

function Step(props: { n: number }) {
  return (
    <span
      className="inline-flex h-7 w-7 items-center justify-center rounded-full text-sm font-semibold"
      style={{ background: "rgba(34,197,94,0.2)" }}
    >
      {props.n}
    </span>
  );
}

async function copyText(text: string): Promise<boolean> {
  try {
    if ("clipboard" in navigator) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall back below */
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

function saveBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}

function resetItem(it: Item): Item {
  return {
    ...it,
    status: "ready",
    progress: 0,
    error: "",
    soft: false,
    hasOut: false,
    outBlob: new Blob([]),
    outName: "",
    outSize: 0,
  };
}

function statusText(it: Item): string {
  if (it.status === "working") return "Working " + it.progress + "%";
  if (it.status === "done") return "Done";
  if (it.status === "failed") return "Failed";
  if (it.status === "cancelled") return "Cancelled";
  return "Ready";
}

function friendlyError(code: string): { text: string; soft: boolean } {
  if (code === "wrongpassword") {
    return {
      text: "Wrong password, or the file was changed after it was locked. Check the password and try again.",
      soft: true,
    };
  }
  if (code === "notours") {
    return {
      text: "This is not a file locked with this tool. Only files made here (ending in .tgpenc) can be unlocked here.",
      soft: true,
    };
  }
  if (code === "damaged") {
    return {
      text: "This file is damaged or cut short, so it cannot be unlocked. If you can, download or copy it again.",
      soft: false,
    };
  }
  if (code === "toonew" ) {
    return { text: "This file was made by a different version of the tool. Refresh the page and try again.", soft: false };
  }
  if (code === "unsupported") {
    return { text: "This file uses settings this tool does not support.", soft: false };
  }
  if (code === "read") {
    return {
      text: "Your phone would not let the page read that file. Tap Refresh page, then pick the file again.",
      soft: false,
    };
  }
  if (code === "nocrypto") {
    return { text: "Secure encryption is not available in this browser. Try a current Chrome, Edge, Firefox or Safari over https.", soft: false };
  }
  return {
    text: "The browser stopped before this file finished, usually because it ran out of memory. Try fewer or smaller files, close other tabs, or use a computer.",
    soft: false,
  };
}

function passwordProblem(mode: string, password: string, confirm: string, saved: boolean): string {
  if (password.length === 0) return "Type a password first.";
  if (mode === "encrypt" && password.length < MIN_PASSWORD) {
    return "Use at least " + MIN_PASSWORD + " characters for the password.";
  }
  if (mode === "encrypt" && password !== confirm) return "The two passwords do not match.";
  if (mode === "encrypt" && !saved) return "Tick the box to confirm you saved the password.";
  return "";
}

export default function FileCryptoTool() {
  const [tab, setTab] = useState("files");
  const [mode, setMode] = useState("encrypt");
  const [items, setItems] = useState([] as Item[]);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [saved, setSaved] = useState(false);
  const [iter, setIter] = useState(ITERATIONS_STANDARD);
  const [hideName, setHideName] = useState(false);
  const [genLen, setGenLen] = useState(20);
  const [genSymbols, setGenSymbols] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notices, setNotices] = useState([] as string[]);
  const [readFail, setReadFail] = useState(false);
  const [inputKey, setInputKey] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const [note, setNote] = useState("");
  const [noteBad, setNoteBad] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [supported, setSupported] = useState(true);
  const [canShare, setCanShare] = useState(false);
  const [canPaste, setCanPaste] = useState(false);
  const [textIn, setTextIn] = useState("");
  const [textOut, setTextOut] = useState("");
  const [textBusy, setTextBusy] = useState(false);
  const [textError, setTextError] = useState("");
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState("");
  const [testOk, setTestOk] = useState(true);

  const fileInputRef = useRef(null as unknown as HTMLInputElement);
  const passRef = useRef(null as unknown as HTMLDivElement);
  const cancelRef = useRef(false);
  const idRef = useRef(1);
  const noteTimer = useRef(0);
  const lastPct = useRef(-1);
  const itemsRef = useRef([] as Item[]);
  const modeRef = useRef("encrypt");
  itemsRef.current = items;
  modeRef.current = mode;

  useEffect(() => {
    setSupported(isCryptoSupported());
    setCanShare(typeof navigator.share === "function");
    setCanPaste("clipboard" in navigator && typeof navigator.clipboard.readText === "function");
    try {
      const raw = window.localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const s = JSON.parse(raw) as {
          iter?: number;
          hideName?: boolean;
          genLen?: number;
          genSymbols?: boolean;
          tab?: string;
        };
        if (s.iter === ITERATIONS_STRONG) setIter(ITERATIONS_STRONG);
        if (s.hideName === true) setHideName(true);
        if (s.genLen === 16) setGenLen(16);
        if (s.genLen === 32) setGenLen(32);
        if (s.genSymbols === false) setGenSymbols(false);
        if (s.tab === "text") setTab("text");
      }
    } catch {
      /* storage may be blocked */
    }
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ tab, iter, hideName, genLen, genSymbols }));
    } catch {
      /* storage may be blocked */
    }
    return undefined;
  }, [loaded, tab, iter, hideName, genLen, genSymbols]);

  useEffect(() => {
    return () => {
      cancelRef.current = true;
      window.clearTimeout(noteTimer.current);
    };
  }, []);

  function flash(message: string, bad?: boolean) {
    setNote(message);
    setNoteBad(bad === true);
    window.clearTimeout(noteTimer.current);
    noteTimer.current = window.setTimeout(() => setNote(""), 4500);
  }

  function updateItem(id: number, patch: Partial<Item>) {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  }

  function reportProgress(id: number, done: number, total: number) {
    const pct = total > 0 ? Math.floor((done * 100) / total) : 100;
    if (pct === lastPct.current) return;
    lastPct.current = pct;
    updateItem(id, { progress: pct });
  }

  async function addFiles(list: File[]) {
    if (busy) return;
    if (list.length === 0) return;
    const current = itemsRef.current;
    const messages: string[] = [];
    const accepted: Item[] = [];
    let total = current.reduce((sum, it) => sum + it.file.size, 0);
    let count = current.length;
    let failedRead = false;
    let tooMany = false;
    for (let i = 0; i < list.length; i++) {
      const file = list[i];
      if (!file) continue;
      if (count >= MAX_FILES) {
        tooMany = true;
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        messages.push(
          file.name + ": " + formatBytes(file.size) + " is above the 600 MB per-file limit. Split it or use a smaller copy."
        );
        continue;
      }
      if (total + file.size > MAX_TOTAL_BYTES) {
        messages.push(file.name + ": adding it would pass the 1 GB total for one run. Lock it in a separate run.");
        continue;
      }
      let isLocked = false;
      try {
        isLocked = await probeEncrypted(file);
      } catch {
        failedRead = true;
        messages.push(file.name + ": the phone would not let the page read it.");
        continue;
      }
      accepted.push({
        id: idRef.current++,
        file: file,
        encrypted: isLocked,
        status: "ready",
        progress: 0,
        error: "",
        soft: false,
        hasOut: false,
        outBlob: new Blob([]),
        outName: "",
        outSize: 0,
      });
      count++;
      total += file.size;
    }
    if (tooMany) messages.push("Only " + MAX_FILES + " files fit in one run. The extra files were skipped.");
    setNotices(messages);
    setReadFail(failedRead);
    if (accepted.length === 0) return;
    setItems((prev) => prev.concat(accepted));
    if (current.length === 0 && modeRef.current === "encrypt" && accepted.every((a) => a.encrypted)) {
      setMode("decrypt");
      flash("These look like locked files, so Unlock is selected.");
    }
    window.setTimeout(() => {
      if (passRef.current) passRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  }

  function onPick(e: { target: HTMLInputElement }) {
    const list: File[] = e.target.files ? Array.from(e.target.files) : [];
    setInputKey((k) => k + 1);
    void addFiles(list);
  }

  function changeMode(next: string) {
    if (busy) return;
    if (next === mode) return;
    setMode(next);
    setItems((prev) => prev.map(resetItem));
    setTextOut("");
    setTextError("");
  }

  function removeItem(id: number) {
    if (busy) return;
    setItems((prev) => prev.filter((it) => it.id !== id));
  }

  function clearFiles() {
    if (busy) return;
    setItems([]);
    setNotices([]);
    setReadFail(false);
    setInputKey((k) => k + 1);
  }

  function resetAll() {
    if (busy) return;
    setItems([]);
    setNotices([]);
    setReadFail(false);
    setPassword("");
    setConfirm("");
    setSaved(false);
    setShowPw(false);
    setTextIn("");
    setTextOut("");
    setTextError("");
    setIter(ITERATIONS_STANDARD);
    setHideName(false);
    setGenLen(20);
    setGenSymbols(true);
    setMode("encrypt");
    setInputKey((k) => k + 1);
    flash("Everything is cleared.");
  }

  function makePassword() {
    const p = generatePassword(genLen, genSymbols);
    setPassword(p);
    setConfirm(p);
    setShowPw(true);
    setSaved(false);
    flash("New password made. Copy it somewhere safe before you lock anything.");
  }

  async function copyPassword() {
    const ok = await copyText(password);
    flash(ok ? "Password copied." : "Copy was blocked. Select the password and copy it by hand.", !ok);
  }

  async function pastePassword() {
    try {
      const t = await navigator.clipboard.readText();
      const clean = t.replace(/[\r\n]+/g, "");
      if (clean === "") {
        flash("The clipboard is empty.", true);
        return;
      }
      setPassword(clean);
      if (mode === "encrypt") setConfirm(clean);
    } catch {
      flash("Your browser blocked reading the clipboard. Paste into the box by hand.", true);
    }
  }

  async function runAll() {
    if (busy) return;
    const list = itemsRef.current.map((x) => x);
    if (list.length === 0) return;
    const problem = passwordProblem(mode, password, confirm, saved);
    if (problem !== "") {
      flash(problem, true);
      return;
    }
    setBusy(true);
    cancelRef.current = false;
    setItems((prev) => prev.map(resetItem));
    let okCount = 0;
    let failCount = 0;
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      if (!item) continue;
      if (cancelRef.current) {
        updateItem(item.id, { status: "cancelled" });
        continue;
      }
      lastPct.current = -1;
      updateItem(item.id, { status: "working", progress: 0 });
      try {
        let outBlob = new Blob([]);
        let outName = "";
        if (mode === "encrypt") {
          outBlob = await encryptBlob(
            item.file,
            {
              name: item.file.name,
              size: item.file.size,
              type: item.file.type,
              modified: item.file.lastModified,
            },
            password,
            iter,
            (d, t) => reportProgress(item.id, d, t),
            () => cancelRef.current
          );
          outName = hideName ? "locked-file-" + (i + 1) + FILE_EXTENSION : item.file.name + FILE_EXTENSION;
        } else {
          const res = await decryptBlob(
            item.file,
            password,
            (d, t) => reportProgress(item.id, d, t),
            () => cancelRef.current
          );
          outBlob = res.blob;
          outName = res.name;
        }
        updateItem(item.id, {
          status: "done",
          progress: 100,
          hasOut: true,
          outBlob: outBlob,
          outName: outName,
          outSize: outBlob.size,
        });
        okCount++;
      } catch (e) {
        const code = errorCode(e);
        if (code === "cancelled") {
          updateItem(item.id, { status: "cancelled" });
        } else {
          const f = friendlyError(code);
          failCount++;
          updateItem(item.id, { status: "failed", error: f.text, soft: f.soft });
        }
      }
    }
    setBusy(false);
    if (cancelRef.current) {
      flash("Stopped. Files already finished can still be downloaded.");
    } else if (failCount > 0) {
      flash(okCount + " of " + list.length + " finished. See the messages under the files.", true);
    } else {
      flash(
        (mode === "encrypt" ? "Locked " : "Unlocked ") + okCount + " file" + (okCount === 1 ? "" : "s") + ". Download them below."
      );
    }
  }

  function cancelRun() {
    cancelRef.current = true;
    flash("Stopping after the current step...");
  }

  async function downloadAll() {
    const list = itemsRef.current.filter((it) => it.hasOut);
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      if (!it) continue;
      saveBlob(it.outName, it.outBlob);
      await pause(700);
    }
  }

  async function shareItem(it: Item) {
    try {
      const f = new File([it.outBlob], it.outName, { type: it.outBlob.type });
      if (typeof navigator.canShare === "function" && !navigator.canShare({ files: [f] })) {
        flash("This browser cannot share that file. Use Download instead.", true);
        return;
      }
      await navigator.share({ files: [f], title: it.outName });
    } catch (e) {
      const name = (e as { name?: string }).name;
      if (name !== "AbortError") flash("Sharing did not work. Use Download instead.", true);
    }
  }

  function buildSummary(): string {
    const done = itemsRef.current.filter((it) => it.hasOut);
    const lines = [
      (mode === "encrypt" ? "Locked " : "Unlocked ") +
        done.length +
        " file" +
        (done.length === 1 ? "" : "s") +
        " in the browser with ToolGlobe Pro. Nothing was uploaded.",
    ];
    if (mode === "encrypt") {
      lines.push("Method: AES-256-GCM, key from the password with PBKDF2-SHA-256, " + iter.toLocaleString("en-US") + " rounds.");
    }
    done.forEach((it) => {
      lines.push("- " + it.file.name + " (" + formatBytes(it.file.size) + ") became " + it.outName + " (" + formatBytes(it.outSize) + ")");
    });
    return lines.join("\n");
  }

  async function copySummary() {
    const ok = await copyText(buildSummary());
    flash(ok ? "Summary copied. It never includes your password." : "Copy was blocked.", !ok);
  }

  async function runText() {
    if (textBusy) return;
    if (textIn.trim() === "") {
      flash(mode === "encrypt" ? "Type or paste the message first." : "Paste the locked text first.", true);
      return;
    }
    const problem = passwordProblem(mode, password, confirm, saved);
    if (problem !== "") {
      flash(problem, true);
      return;
    }
    setTextBusy(true);
    setTextError("");
    setTextOut("");
    try {
      if (mode === "encrypt") {
        const plainBlob = new Blob([textIn]);
        const locked = await encryptBlob(
          plainBlob,
          { name: "message.txt", size: plainBlob.size, type: "text/plain", modified: Date.now() },
          password,
          iter,
          () => undefined,
          () => false
        );
        const bytes = new Uint8Array(await locked.arrayBuffer());
        setTextOut(TEXT_PREFIX + bytesToBase64(bytes));
      } else {
        const bytes = parseTextPackage(textIn);
        const res = await decryptBlob(new Blob([bytes as BlobPart]), password, () => undefined, () => false);
        setTextOut(await res.blob.text());
      }
    } catch (e) {
      const code = errorCode(e);
      if (code === "badtext") {
        setTextError("That does not look like text locked by this tool. Paste the whole block, starting with " + TEXT_PREFIX);
      } else {
        setTextError(friendlyError(code).text);
      }
    }
    setTextBusy(false);
  }

  async function pasteText() {
    try {
      const t = await navigator.clipboard.readText();
      if (t === "") {
        flash("The clipboard is empty.", true);
        return;
      }
      setTextIn(t.slice(0, MAX_TEXT_CHARS));
    } catch {
      flash("Your browser blocked reading the clipboard. Paste into the box by hand.", true);
    }
  }

  async function copyTextOut() {
    const ok = await copyText(textOut);
    flash(ok ? "Copied." : "Copy was blocked.", !ok);
  }

  function downloadTextOut() {
    const nameBase = mode === "encrypt" ? "toolglobe-locked-message.txt" : "toolglobe-unlocked-message.txt";
    saveBlob(nameBase, new Blob([textOut], { type: "text/plain" }));
  }

  async function shareTextOut() {
    try {
      await navigator.share({ text: textOut });
    } catch (e) {
      const name = (e as { name?: string }).name;
      if (name !== "AbortError") flash("Sharing did not work. Use Copy instead.", true);
    }
  }

  function swapText() {
    if (textOut === "") return;
    setTextIn(textOut);
    setTextOut("");
    setMode(mode === "encrypt" ? "decrypt" : "encrypt");
  }

  async function runSelfTest() {
    if (testing) return;
    setTesting(true);
    setTestResult("");
    const r = await selfTest();
    setTestOk(r.ok);
    setTestResult(r.message);
    setTesting(false);
  }

  const totalBytes = items.reduce((sum, it) => sum + it.file.size, 0);
  const doneCount = items.filter((it) => it.hasOut).length;
  const strength = estimateStrength(password);
  const encrypting = mode === "encrypt";
  let blockReason = "";
  if (!supported) {
    blockReason = "Secure encryption is not available in this browser.";
  } else if (items.length === 0) {
    blockReason = encrypting ? "Add at least one file to lock." : "Add at least one locked file to open.";
  } else {
    blockReason = passwordProblem(mode, password, confirm, saved);
  }
  let textBlock = "";
  if (!supported) {
    textBlock = "Secure encryption is not available in this browser.";
  } else if (textIn.trim() === "") {
    textBlock = encrypting ? "Type or paste a message first." : "Paste the locked text first.";
  } else {
    textBlock = passwordProblem(mode, password, confirm, saved);
  }

  return (
    <div className="space-y-4">
      {!supported ? (
        <div role="alert" className="rounded-lg border p-3 text-sm" style={amberStyle}>
          Secure encryption is not available here. It needs a current browser on an https page. Try Chrome, Edge, Firefox or Safari.
        </div>
      ) : null}

      <div className="card space-y-3 p-4">
        <div className="flex items-center gap-2">
          <Step n={1} />
          <h2 className="text-lg font-semibold">Choose what to do</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <Chip on={encrypting} label="Lock (encrypt)" disabled={busy} onClick={() => changeMode("encrypt")} />
          <Chip on={!encrypting} label="Unlock (decrypt)" disabled={busy} onClick={() => changeMode("decrypt")} />
        </div>
        <div className="flex flex-wrap gap-2">
          <Chip on={tab === "files"} label="Files" onClick={() => setTab("files")} />
          <Chip on={tab === "text"} label="Text message" onClick={() => setTab("text")} />
        </div>
        <p className="text-sm opacity-80">
          {encrypting
            ? "Pick what to protect, set a password, and get a locked copy. Your original stays untouched."
            : "Pick a locked file or paste locked text, type the password, and the original comes back."}
        </p>
      </div>

      {tab === "files" ? (
        <div className="card space-y-3 p-4">
          <div className="flex items-center gap-2">
            <Step n={2} />
            <h2 className="text-lg font-semibold">{encrypting ? "Add your files" : "Add your locked files"}</h2>
          </div>
          <div
            className="rounded-xl border-2 border-dashed p-5 text-center"
            style={dragOver ? activeStyle : borderStyle}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              void addFiles(Array.from(e.dataTransfer.files));
            }}
          >
            <p className="text-sm">Drop files here, or choose them from your device.</p>
            <p className="mt-1 text-xs opacity-70">
              Up to {MAX_FILES} files, 600 MB each, 1 GB in total. Nothing is uploaded.
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                className={primary}
                disabled={busy}
                onClick={() => fileInputRef.current && fileInputRef.current.click()}
              >
                <Svg d={ICON_PLUS} /> Choose files
              </button>
              {items.length > 0 ? (
                <button type="button" className={btn} disabled={busy} onClick={clearFiles}>
                  <Svg d={ICON_X} /> Clear all
                </button>
              ) : null}
            </div>
            <input key={inputKey} ref={fileInputRef} type="file" multiple className="hidden" onChange={onPick} />
          </div>

          {notices.length > 0 ? (
            <div role="alert" className="rounded-lg border p-3 text-sm" style={amberStyle}>
              <ul className="list-disc space-y-1 pl-5">
                {notices.map((m, i) => (
                  <li key={i}>{m}</li>
                ))}
              </ul>
              <button type="button" className={ghost} onClick={() => setNotices([])}>
                Dismiss
              </button>
            </div>
          ) : null}

          {readFail ? (
            <div role="alert" className="rounded-lg border p-3 text-sm" style={redStyle}>
              <p>
                Your phone would not let the page read a file. This happens with some cloud-only photos and a few file
                pickers. Tap Refresh page, then pick the file again, or save it to your device first.
              </p>
              <button type="button" className={btn} onClick={() => window.location.reload()}>
                <Svg d={ICON_RESET} /> Refresh page
              </button>
            </div>
          ) : null}

          {items.length > 0 ? (
            <ul className="space-y-2">
              {items.map((it) => (
                <li key={it.id} className="rounded-lg border p-3" style={borderStyle}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold">{it.file.name}</div>
                      <div className="text-xs opacity-70">
                        {formatBytes(it.file.size)}
                        {it.encrypted ? " - locked file" : ""} - {statusText(it)}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {it.hasOut ? (
                        <button type="button" className={btn} onClick={() => saveBlob(it.outName, it.outBlob)}>
                          <Svg d={ICON_DOWNLOAD} /> Download
                        </button>
                      ) : null}
                      {it.hasOut && canShare ? (
                        <button type="button" className={btn} onClick={() => void shareItem(it)}>
                          <Svg d={ICON_SHARE} /> Share
                        </button>
                      ) : null}
                      <button type="button" className={ghost} disabled={busy} onClick={() => removeItem(it.id)}>
                        <Svg d={ICON_X} /> Remove
                      </button>
                    </div>
                  </div>
                  {it.status === "working" || it.status === "done" ? (
                    <div
                      className="mt-2 h-2 w-full overflow-hidden rounded"
                      style={{ background: "rgba(128,128,128,0.25)" }}
                    >
                      <div className="h-2 rounded" style={{ width: it.progress + "%", background: "rgba(34,197,94,0.9)" }} />
                    </div>
                  ) : null}
                  {it.hasOut ? (
                    <p className="mt-2 text-xs opacity-80">
                      Saved as {it.outName} ({formatBytes(it.outSize)})
                    </p>
                  ) : null}
                  {!encrypting && !it.encrypted && it.status === "ready" ? (
                    <p className="mt-2 rounded-lg border p-2 text-xs" style={amberStyle}>
                      This does not look like a file locked with this tool, so unlocking will probably fail.
                    </p>
                  ) : null}
                  {encrypting && it.encrypted && it.status === "ready" ? (
                    <p className="mt-2 rounded-lg border p-2 text-xs" style={amberStyle}>
                      This file is already locked. Locking it again adds a second layer and needs both passwords later.
                    </p>
                  ) : null}
                  {it.error !== "" ? (
                    <p role="alert" className="mt-2 rounded-lg border p-2 text-sm" style={it.soft ? amberStyle : redStyle}>
                      {it.error}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : (
        <div className="card space-y-3 p-4">
          <div className="flex items-center gap-2">
            <Step n={2} />
            <h2 className="text-lg font-semibold">{encrypting ? "Your message" : "Locked text"}</h2>
          </div>
          <textarea
            className="input min-h-40 w-full font-mono text-sm"
            value={textIn}
            maxLength={MAX_TEXT_CHARS}
            spellCheck={false}
            placeholder={encrypting ? "Type or paste the message to lock" : "Paste the locked text here"}
            onChange={(e) => setTextIn(e.target.value)}
          />
          <p className="text-xs opacity-70">
            {textIn.length.toLocaleString("en-US")} of {MAX_TEXT_CHARS.toLocaleString("en-US")} characters
          </p>
          <div className="flex flex-wrap gap-2">
            {canPaste ? (
              <button type="button" className={btn} onClick={() => void pasteText()}>
                <Svg d={ICON_PASTE} /> Paste
              </button>
            ) : null}
            {encrypting ? (
              <button type="button" className={btn} onClick={() => setTextIn(EXAMPLE_TEXT)}>
                <Svg d={ICON_KEY} /> Load example
              </button>
            ) : null}
            <button
              type="button"
              className={btn}
              disabled={textIn === "" && textOut === ""}
              onClick={() => {
                setTextIn("");
                setTextOut("");
                setTextError("");
              }}
            >
              <Svg d={ICON_X} /> Clear
            </button>
          </div>
        </div>
      )}

      <div ref={passRef} className="card space-y-3 p-4">
        <div className="flex items-center gap-2">
          <Step n={3} />
          <h2 className="text-lg font-semibold">Password</h2>
        </div>
        <label className="block text-sm font-medium" htmlFor="fc-password">
          {encrypting ? "Choose a password" : "Enter the password"}
        </label>
        <input
          id="fc-password"
          className="input min-h-11 w-full"
          type={showPw ? "text" : "password"}
          value={password}
          autoComplete="new-password"
          autoCapitalize="off"
          spellCheck={false}
          disabled={busy}
          onChange={(e) => {
            setPassword(e.target.value);
            setSaved(false);
          }}
        />
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btn} onClick={() => setShowPw(!showPw)}>
            <Svg d={ICON_EYE} /> {showPw ? "Hide" : "Show"}
          </button>
          {canPaste ? (
            <button type="button" className={btn} disabled={busy} onClick={() => void pastePassword()}>
              <Svg d={ICON_PASTE} /> Paste
            </button>
          ) : null}
          <button type="button" className={btn} disabled={password === ""} onClick={() => void copyPassword()}>
            <Svg d={ICON_COPY} /> Copy
          </button>
          {encrypting ? (
            <button type="button" className={btn} disabled={busy} onClick={makePassword}>
              <Svg d={ICON_KEY} /> Generate
            </button>
          ) : null}
        </div>

        {encrypting ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm opacity-80">Generator length</span>
              <Chip on={genLen === 16} label="16" onClick={() => setGenLen(16)} />
              <Chip on={genLen === 20} label="20" onClick={() => setGenLen(20)} />
              <Chip on={genLen === 32} label="32" onClick={() => setGenLen(32)} />
              <Chip on={genSymbols} label="Symbols" onClick={() => setGenSymbols(!genSymbols)} />
            </div>

            <label className="block text-sm font-medium" htmlFor="fc-confirm">
              Type the password again
            </label>
            <input
              id="fc-confirm"
              className="input min-h-11 w-full"
              type={showPw ? "text" : "password"}
              value={confirm}
              autoComplete="new-password"
              autoCapitalize="off"
              spellCheck={false}
              disabled={busy}
              onChange={(e) => setConfirm(e.target.value)}
            />

            {password !== "" ? (
              <div aria-live="polite">
                <div className="flex gap-1" aria-hidden="true">
                  {[0, 1, 2, 3].map((n) => (
                    <div
                      key={n}
                      className="h-2 flex-1 rounded"
                      style={{
                        background:
                          strength.score > n
                            ? (STRENGTH_COLORS[strength.score] ?? "rgba(34,197,94,0.9)")
                            : "rgba(128,128,128,0.25)",
                      }}
                    />
                  ))}
                </div>
                <p className="mt-1 text-sm">
                  Strength estimate: <strong>{strength.label}</strong> (about {strength.bits} bits). This is a rough guide,
                  not a promise.
                </p>
                {strength.tips.length > 0 ? (
                  <ul className="mt-1 list-disc pl-5 text-xs opacity-80">
                    {strength.tips.map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}

            <div className="space-y-2">
              <div className="text-sm font-medium">Lock strength</div>
              <div className="flex flex-wrap gap-2">
                <Chip
                  on={iter === ITERATIONS_STANDARD}
                  label="Standard (600,000 rounds)"
                  disabled={busy}
                  onClick={() => setIter(ITERATIONS_STANDARD)}
                />
                <Chip
                  on={iter === ITERATIONS_STRONG}
                  label="Strong (1,200,000 rounds)"
                  disabled={busy}
                  onClick={() => setIter(ITERATIONS_STRONG)}
                />
              </div>
              <p className="text-xs opacity-70">
                More rounds make password guessing slower for an attacker. Each file waits a moment while its key is
                prepared, usually a second or two, and longer on older phones.
              </p>
              {tab === "files" ? (
                <Chip
                  on={hideName}
                  label="Hide the file name on the locked copy"
                  disabled={busy}
                  onClick={() => setHideName(!hideName)}
                />
              ) : null}
            </div>

            <div className="rounded-lg border p-3 text-sm" style={amberStyle}>
              There is no password reset. We never see your password or your file, so a lost password means the file stays
              locked for good. Save the password in a password manager before you delete the original.
            </div>
            <label className="flex min-h-11 items-center gap-3 text-sm">
              <input
                type="checkbox"
                className="h-5 w-5"
                checked={saved}
                disabled={busy}
                onChange={(e) => setSaved(e.target.checked)}
              />
              <span>I saved this password somewhere safe.</span>
            </label>
          </div>
        ) : null}
      </div>

      {tab === "files" ? (
        <div className="card space-y-3 p-4">
          <div className="flex items-center gap-2">
            <Step n={4} />
            <h2 className="text-lg font-semibold">Check, then run</h2>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <Stat label="Files" value={String(items.length)} />
            <Stat label="Total size" value={formatBytes(totalBytes)} />
            <Stat label="Method" value="AES-256-GCM" />
          </div>
          {blockReason === "" ? (
            <p className="rounded-lg border p-3 text-sm" style={activeStyle}>
              Ready. {encrypting ? "Tap Lock files below." : "Tap Unlock files below."}
            </p>
          ) : (
            <p className="rounded-lg border p-3 text-sm" style={amberStyle}>
              {blockReason}
            </p>
          )}
        </div>
      ) : (
        <div className="card space-y-3 p-4">
          <div className="flex items-center gap-2">
            <Step n={4} />
            <h2 className="text-lg font-semibold">Result</h2>
          </div>
          {textBlock !== "" ? (
            <p className="rounded-lg border p-3 text-sm" style={amberStyle}>
              {textBlock}
            </p>
          ) : (
            <p className="rounded-lg border p-3 text-sm" style={activeStyle}>
              Ready. Tap the button below.
            </p>
          )}
          <button
            type="button"
            className={primary}
            disabled={textBusy || textBlock !== ""}
            onClick={() => void runText()}
          >
            <Svg d={encrypting ? ICON_LOCK : ICON_UNLOCK} />
            {textBusy ? " Working..." : encrypting ? " Lock message" : " Unlock message"}
          </button>
          {textError !== "" ? (
            <p role="alert" className="rounded-lg border p-3 text-sm" style={amberStyle}>
              {textError}
            </p>
          ) : null}
          {textOut !== "" ? (
            <div className="space-y-2">
              <textarea
                className="input min-h-40 w-full font-mono text-sm"
                readOnly
                value={textOut}
                aria-label="Result"
              />
              <div className="flex flex-wrap gap-2">
                <button type="button" className={btn} onClick={() => void copyTextOut()}>
                  <Svg d={ICON_COPY} /> Copy
                </button>
                <button type="button" className={btn} onClick={downloadTextOut}>
                  <Svg d={ICON_DOWNLOAD} /> Download .txt
                </button>
                {canShare ? (
                  <button type="button" className={btn} onClick={() => void shareTextOut()}>
                    <Svg d={ICON_SHARE} /> Share
                  </button>
                ) : null}
                <button type="button" className={btn} onClick={swapText}>
                  <Svg d={ICON_RESET} /> Use as input and switch
                </button>
              </div>
            </div>
          ) : null}
        </div>
      )}

      {note !== "" ? (
        <p role="status" aria-live="polite" className={noteBad ? "text-sm text-red-600" : "text-sm text-green-600"}>
          {note}
        </p>
      ) : null}

      {tab === "files" ? (
        <div
          className="sticky bottom-0 z-10 rounded-xl border p-2"
          style={{ borderColor: "rgba(128,128,128,0.35)", background: "rgba(128,128,128,0.2)", backdropFilter: "blur(10px)" }}
        >
          {blockReason !== "" ? <p className="px-1 pb-2 text-xs">{blockReason}</p> : null}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={primary}
              disabled={busy || blockReason !== ""}
              onClick={() => void runAll()}
            >
              <Svg d={encrypting ? ICON_LOCK : ICON_UNLOCK} />
              {busy ? " Working..." : encrypting ? " Lock files" : " Unlock files"}
            </button>
            {busy ? (
              <button type="button" className={btn} onClick={cancelRun}>
                <Svg d={ICON_X} /> Cancel
              </button>
            ) : null}
            {doneCount > 1 ? (
              <button type="button" className={btn} disabled={busy} onClick={() => void downloadAll()}>
                <Svg d={ICON_DOWNLOAD} /> Download all
              </button>
            ) : null}
            {doneCount > 0 ? (
              <button type="button" className={btn} onClick={() => void copySummary()}>
                <Svg d={ICON_COPY} /> Copy summary
              </button>
            ) : null}
            <button type="button" className={ghost} disabled={busy} onClick={resetAll}>
              <Svg d={ICON_RESET} /> Reset
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button type="button" className={ghost} disabled={textBusy} onClick={resetAll}>
            <Svg d={ICON_RESET} /> Reset everything
          </button>
        </div>
      )}

      <div className="card space-y-3 p-4">
        <h2 className="text-lg font-semibold">What this tool can do, and its limits</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>Locks files with AES-256-GCM. The key comes from your password through PBKDF2 with SHA-256.</li>
          <li>Up to {MAX_FILES} files per run, 600 MB each and 1 GB in total. These are caps, not guarantees: the result is held in your device memory, so a phone can stop sooner than a laptop.</li>
          <li>The original file name, size and type are locked inside and come back when you unlock.</li>
          <li>Edited, reordered or cut-off files are detected and refused instead of giving back broken data.</li>
          <li>Locked files use this tool own format, so they open here and nowhere else. They are not ZIP passwords.</li>
          <li>If this site were ever offline you could not unlock your files, so keep the original too when a file is irreplaceable.</li>
          <li>The lock hides the contents, not the fact that a file exists, and its rough size stays visible.</li>
          <li>It cannot protect you if your device already has spyware that records what you type.</li>
          <li>Your password and files never leave the page. Only the options on this card are remembered, never the password.</li>
        </ul>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={btn} disabled={testing || busy} onClick={() => void runSelfTest()}>
            <Svg d={ICON_KEY} /> {testing ? "Testing..." : "Run self-test"}
          </button>
          {testResult !== "" ? (
            <p role="status" className="text-sm" style={{ color: testOk ? "rgb(22,163,74)" : "rgb(220,38,38)" }}>
              {testResult}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
