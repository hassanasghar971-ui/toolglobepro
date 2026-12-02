"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, DragEvent, ReactNode } from "react";
import {
  DEMO_SECRET,
  EMPTY_VERIFY,
  MAX_FILE_BYTES,
  buildToken,
  claimsToCsv,
  decodeToken,
  describeTime,
  isHmac,
  patchPayload,
  reportText,
  rowsToCsv,
  rowsToText,
  tokenParts,
  tokenStatus,
  verifyToken,
} from "../../lib/jwt-engine";
import type { VerifyOutcome } from "../../lib/jwt-engine";

const STORAGE_KEY = "tgp-jwt-settings";

const ICON_COPY = "M9 9h11v11H9z M15 5V4H4v11h1";
const ICON_DOWNLOAD = "M12 3v12 M7 10l5 5 5-5 M4 20h16";
const ICON_SHARE = "M4 12v7h16v-7 M12 3v13 M8 7l4-4 4 4";
const ICON_RESET = "M3 12a9 9 0 1 0 3-6.7 M3 4v5h5";
const ICON_PASTE = "M9 4h6v3H9z M7 5H5v16h14V5h-2";
const ICON_UPLOAD = "M12 16V4 M7 9l5-5 5 5 M4 20h16";
const ICON_TRASH = "M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13";
const ICON_SPARK = "M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z";
const ICON_KEY = "M15 7a4 4 0 1 1-3 6.7L4 21v-3H1 M16 8h.01";
const ICON_ARROW = "M5 12h14 M13 6l6 6-6 6";

const btn = "btn-secondary inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };
const activeStyle = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };

const TABS = [
  { id: "decode", label: "Decode and verify" },
  { id: "build", label: "Build token" },
  { id: "guide", label: "Claims guide" },
] as const;

const TAB_IDS: string[] = TABS.map((t) => t.id);
const BUILD_ALGS = ["HS256", "HS384", "HS512"] as const;
const BUILD_ALG_IDS: string[] = BUILD_ALGS.map((a) => a);
const PART_COLORS: string[] = ["#ef4444", "#a855f7", "#0ea5e9"];

const DEFAULT_HEADER = '{\n  "alg": "HS256",\n  "typ": "JWT"\n}';
const DEFAULT_PAYLOAD = '{\n  "sub": "1234567890",\n  "name": "Jane Doe",\n  "role": "editor"\n}';

const EXP_CHOICES = [
  { label: "exp in 1 hour", sec: 3600 },
  { label: "exp in 1 day", sec: 86400 },
  { label: "exp in 7 days", sec: 604800 },
  { label: "exp in 30 days", sec: 2592000 },
] as const;

const CLAIM_GUIDE: string[][] = [
  ["Name", "Where", "Meaning"],
  ["alg", "Header", "Signing algorithm, such as HS256 or RS256. A server should accept only the algorithms it expects."],
  ["typ", "Header", "Token type. Usually JWT."],
  ["kid", "Header", "Key ID. Tells the server which key signed the token, often looked up in a JWKS."],
  ["iss", "Payload", "Issuer: who created and signed the token."],
  ["sub", "Payload", "Subject: who the token is about, usually a user ID."],
  ["aud", "Payload", "Audience: which service the token is meant for."],
  ["exp", "Payload", "Expiration time in seconds since 1 January 1970 UTC. The token must be rejected after it."],
  ["nbf", "Payload", "Not before: the token must be rejected until this time."],
  ["iat", "Payload", "Issued at: when the token was created."],
  ["jti", "Payload", "JWT ID: a unique ID, useful to block a token from being used twice."],
];

const ALG_GUIDE: string[][] = [
  ["Algorithm", "Type", "Key needed to verify"],
  ["HS256, HS384, HS512", "HMAC with a shared secret", "The same secret that signed the token"],
  ["RS256, RS384, RS512", "RSA signature (PKCS#1 v1.5)", "RSA public key"],
  ["PS256, PS384, PS512", "RSA signature (PSS)", "RSA public key"],
  ["ES256, ES384, ES512", "ECDSA signature", "EC public key (P-256, P-384 or P-521)"],
  ["none", "Unsigned", "Nothing. Never accept it for login."],
];

function Svg(props: { d: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={props.d} />
    </svg>
  );
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (error) {
    void error;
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
  } catch (error) {
    void error;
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
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function saveText(filename: string, text: string) {
  saveBlob(filename, new Blob([text], { type: "text/plain;charset=utf-8" }));
}

function saveJson(filename: string, text: string) {
  saveBlob(filename, new Blob([text], { type: "application/json;charset=utf-8" }));
}

function saveCsv(filename: string, csv: string) {
  saveBlob(filename, new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
}

function stamp() {
  return new Date().toISOString().slice(0, 10);
}

function str(value: unknown, fallback: string): string {
  return typeof value === "string" ? value : fallback;
}

function bool(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function localText(sec: number): string {
  if (Number.isNaN(sec)) return "";
  const ms = sec * 1000;
  if (Math.abs(ms) > 8640000000000000) return "";
  try {
    return new Date(ms).toLocaleString();
  } catch (error) {
    void error;
    return "";
  }
}

function statusClass(kind: string): string {
  if (kind === "ok") return "text-green-600";
  if (kind === "bad") return "text-red-600";
  if (kind === "warn") return "text-amber-600";
  return "opacity-80";
}

function verifyClass(state: string): string {
  if (state === "valid") return "text-green-600";
  if (state === "invalid") return "text-red-600";
  return "text-amber-600";
}

function Check(props: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
      <input type="checkbox" checked={props.checked} onChange={(e) => props.onChange(e.target.checked)} />
      {props.label}
    </label>
  );
}

function Block(props: { title: string; text: string; onCopy: () => void; children?: ReactNode }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h3 className="font-semibold">{props.title}</h3>
        <button type="button" className="btn-ghost inline-flex items-center gap-1 text-sm" disabled={props.text === ""} onClick={props.onCopy}>
          <Svg d={ICON_COPY} /> Copy
        </button>
      </div>
      <pre className="rounded-xl border p-3 text-sm overflow-auto font-mono" style={{ ...borderStyle, maxHeight: 280 }}>
        {props.text === "" ? "(empty)" : props.text}
      </pre>
      {props.children}
    </div>
  );
}

function ColoredToken(props: { token: string }) {
  const parts = tokenParts(props.token);
  if (parts.length === 0) return null;
  return (
    <p className="font-mono text-sm break-all rounded-xl border p-3" style={borderStyle}>
      {parts.map((p, i) => (
        <span key={i}>
          {i > 0 ? <span className="opacity-60">.</span> : null}
          <span style={{ color: PART_COLORS[i] ?? "inherit" }}>{p}</span>
        </span>
      ))}
    </p>
  );
}

function GuideTable(props: { rows: string[][] }) {
  const head = props.rows[0] ?? [];
  const body = props.rows.slice(1);
  return (
    <div className="overflow-auto">
      <table className="w-full text-sm text-left">
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={i} className="py-2 pr-3 font-semibold align-top">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {body.map((r, i) => (
            <tr key={i} style={{ borderTop: "1px solid rgba(128,128,128,0.25)" }}>
              {r.map((c, k) => (
                <td key={k} className={"py-2 pr-3 align-top" + (k === 0 ? " font-mono" : "")}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function JwtDecoderTool() {
  const [tab, setTab] = useState("decode");
  const [loaded, setLoaded] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeBad, setNoticeBad] = useState(false);
  const [now, setNow] = useState(0);

  const [token, setToken] = useState("");
  const [keyText, setKeyText] = useState("");
  const [keyBase64, setKeyBase64] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [verify, setVerify] = useState<VerifyOutcome>(EMPTY_VERIFY);
  const [verifying, setVerifying] = useState(false);

  const [bAlg, setBAlg] = useState("HS256");
  const [bHeader, setBHeader] = useState(DEFAULT_HEADER);
  const [bPayload, setBPayload] = useState(DEFAULT_PAYLOAD);
  const [bSecret, setBSecret] = useState("");
  const [bBase64, setBBase64] = useState(false);
  const [bShow, setBShow] = useState(false);
  const [bToken, setBToken] = useState("");
  const [bError, setBError] = useState("");
  const [building, setBuilding] = useState(false);

  const noticeTimer = useRef(0);
  const fileRef = useRef<HTMLInputElement>(null);

  const decoded = useMemo(() => decodeToken(token), [token]);
  const ticking = decoded.ok && !Number.isNaN(decoded.expSec);
  const status = decoded.ok && now > 0 ? tokenStatus(decoded, now) : { kind: "none", label: "" };

  useEffect(() => {
    setCanShare(typeof navigator !== "undefined" && "share" in navigator);
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw !== null) {
        const s = JSON.parse(raw) as Record<string, unknown>;
        const savedTab = str(s.tab, "decode");
        setTab(TAB_IDS.includes(savedTab) ? savedTab : "decode");
        setKeyBase64(bool(s.keyBase64, false));
        const savedAlg = str(s.bAlg, "HS256");
        setBAlg(BUILD_ALG_IDS.includes(savedAlg) ? savedAlg : "HS256");
        setBBase64(bool(s.bBase64, false));
      }
    } catch (error) {
      void error;
    }
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ tab, keyBase64, bAlg, bBase64 }));
    } catch (error) {
      void error;
    }
    return undefined;
  }, [loaded, tab, keyBase64, bAlg, bBase64]);

  useEffect(() => {
    setNow(Date.now());
    if (!ticking) return undefined;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [ticking, token]);

  useEffect(() => {
    return () => {
      window.clearTimeout(noticeTimer.current);
    };
  }, []);

  function flash(message: string, bad?: boolean) {
    setNotice(message);
    setNoticeBad(bad === true);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 3500);
  }

  async function copyWith(text: string, label: string) {
    const ok = await copyText(text);
    flash(ok ? label + " copied." : "Copy failed. Select the text and copy it manually.", !ok);
  }

  function changeToken(value: string) {
    setToken(value);
    setVerify(EMPTY_VERIFY);
  }

  async function readFile(file: File) {
    if (file.size > MAX_FILE_BYTES) {
      flash("That file is larger than 1 MB.", true);
      return;
    }
    try {
      changeToken(await file.text());
      flash("File loaded.");
    } catch (error) {
      void error;
      flash("Could not read that file.", true);
    }
  }

  async function onImport(e: ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const files = input.files;
    const file = files !== null && files.length > 0 ? files.item(0) : null;
    if (file !== null) await readFile(file);
    input.value = "";
  }

  function onDrop(e: DragEvent<HTMLTextAreaElement>) {
    e.preventDefault();
    const file = e.dataTransfer.files.item(0);
    if (file !== null) void readFile(file);
  }

  async function pasteToken() {
    try {
      changeToken(await navigator.clipboard.readText());
      flash("Pasted from clipboard.");
    } catch (error) {
      void error;
      flash("Paste is blocked here. Long-press the box and paste manually.", true);
    }
  }

  async function pasteKey() {
    try {
      setKeyText(await navigator.clipboard.readText());
      setVerify(EMPTY_VERIFY);
    } catch (error) {
      void error;
      flash("Paste is blocked here. Long-press the box and paste manually.", true);
    }
  }

  async function loadExample() {
    const stampNow = Math.floor(Date.now() / 1000);
    const payload = JSON.stringify({ sub: "1234567890", name: "Jane Doe", role: "editor", iat: stampNow, exp: stampNow + 3600 });
    const out = await buildToken({ alg: "HS256", header: '{"alg":"HS256","typ":"JWT"}', payload, secret: DEMO_SECRET, secretIsBase64: false });
    if (out.error !== "") {
      flash(out.error, true);
      return;
    }
    setToken(out.token);
    setKeyText(DEMO_SECRET);
    setKeyBase64(false);
    setVerify(await verifyToken(decodeToken(out.token), DEMO_SECRET, false));
    flash("Example loaded. The demo secret is filled in and verified.");
  }

  async function runVerify() {
    setVerifying(true);
    const out = await verifyToken(decoded, keyText, keyBase64);
    setVerify(out);
    setVerifying(false);
  }

  async function shareReport() {
    try {
      await navigator.share({ title: "JWT report", text: reportText(decoded, now) });
    } catch (error) {
      void error;
    }
  }

  async function signToken() {
    setBuilding(true);
    const out = await buildToken({ alg: bAlg, header: bHeader, payload: bPayload, secret: bSecret, secretIsBase64: bBase64 });
    setBToken(out.token);
    setBError(out.error);
    setBuilding(false);
  }

  function patchTime(patch: Record<string, number>) {
    const res = patchPayload(bPayload, patch);
    if (!res.ok) {
      flash("The payload must be a valid JSON object first.", true);
      return;
    }
    setBPayload(res.text);
    setBToken("");
  }

  function nowSec() {
    return Math.floor(Date.now() / 1000);
  }

  function openInDecoder() {
    setToken(bToken);
    setVerify(EMPTY_VERIFY);
    setKeyText(bSecret);
    setKeyBase64(bBase64);
    setTab("decode");
  }

  function loadBuildExample() {
    setBAlg("HS256");
    setBHeader(DEFAULT_HEADER);
    setBPayload(DEFAULT_PAYLOAD);
    setBSecret(DEMO_SECRET);
    setBBase64(false);
    setBToken("");
    setBError("");
  }

  function resetAll() {
    setToken("");
    setKeyText("");
    setKeyBase64(false);
    setShowKey(false);
    setVerify(EMPTY_VERIFY);
    setBAlg("HS256");
    setBHeader(DEFAULT_HEADER);
    setBPayload(DEFAULT_PAYLOAD);
    setBSecret("");
    setBBase64(false);
    setBShow(false);
    setBToken("");
    setBError("");
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      void error;
    }
    flash("Everything was reset.");
  }

  const allJson = JSON.stringify(
    {
      header: decoded.headerObj,
      payload: decoded.payloadIsJson ? decoded.payloadObj : decoded.payloadText,
      signature: decoded.sigPart,
    },
    null,
    2,
  );
  const hmac = isHmac(decoded.alg);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Choose a mode">
        {TABS.map((t) => (
          <button key={t.id} type="button" className="chip" aria-pressed={tab === t.id} style={tab === t.id ? activeStyle : borderStyle} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      <p role="status" aria-live="polite" className={"text-sm min-h-5 " + (noticeBad ? "text-red-600" : "text-green-600")}>
        {notice}
      </p>

      {tab === "decode" ? (
        <div className="space-y-5">
          <div className="card space-y-3">
            <label htmlFor="jwt-token" className="font-semibold block">
              Paste your JWT
            </label>
            <textarea
              id="jwt-token"
              className="input w-full font-mono"
              rows={5}
              spellCheck={false}
              autoComplete="off"
              value={token}
              placeholder="Paste a token here, for example eyJhbGciOi... You can also drop a .txt file on this box."
              onChange={(e) => changeToken(e.target.value)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={onDrop}
            />
            <div className="flex flex-wrap gap-2">
              <button type="button" className={btn} style={borderStyle} onClick={loadExample}>
                <Svg d={ICON_SPARK} /> Load example
              </button>
              <button type="button" className={btn} style={borderStyle} onClick={pasteToken}>
                <Svg d={ICON_PASTE} /> Paste
              </button>
              <button type="button" className={btn} style={borderStyle} onClick={() => fileRef.current?.click()}>
                <Svg d={ICON_UPLOAD} /> Import file
              </button>
              <button type="button" className={btn} style={borderStyle} disabled={token === ""} onClick={() => copyWith(tokenParts(token).join("."), "Token")}>
                <Svg d={ICON_COPY} /> Copy clean token
              </button>
              <button type="button" className={btn} style={borderStyle} disabled={token === ""} onClick={() => changeToken("")}>
                <Svg d={ICON_TRASH} /> Clear
              </button>
            </div>
            <input ref={fileRef} type="file" accept=".txt,.jwt,text/plain" className="hidden" onChange={onImport} />
            {decoded.error !== "" ? <p className="text-sm text-red-600">{decoded.error}</p> : null}
            <ColoredToken token={token} />
          </div>

          {decoded.ok ? (
            <div className="space-y-5">
              <div className="card space-y-3">
                <p className={"text-lg font-semibold " + statusClass(status.kind)}>{status.label === "" ? "Decoded" : status.label}</p>
                <div className="flex flex-wrap gap-2 text-sm">
                  <span className="chip" style={borderStyle}>
                    alg: {decoded.alg === "" ? "not set" : decoded.alg}
                  </span>
                  {decoded.typ !== "" ? (
                    <span className="chip" style={borderStyle}>
                      typ: {decoded.typ}
                    </span>
                  ) : null}
                  {decoded.kid !== "" ? (
                    <span className="chip" style={borderStyle}>
                      kid: {decoded.kid}
                    </span>
                  ) : null}
                  <span className="chip" style={borderStyle}>
                    signature: {decoded.signatureBytes} bytes
                  </span>
                </div>
                <p className="text-sm opacity-80">Decoding is not verifying. A token can be read by anyone, but it is only trustworthy after its signature is checked with the right key.</p>
                {decoded.warnings.length > 0 ? (
                  <ul className="list-disc pl-5 text-sm text-amber-600 space-y-1">
                    {decoded.warnings.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                ) : null}
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={btn} style={borderStyle} onClick={() => copyWith(allJson, "JSON")}>
                    <Svg d={ICON_COPY} /> Copy all JSON
                  </button>
                  <button type="button" className={btn} style={borderStyle} onClick={() => saveJson("jwt-decoded-" + stamp() + ".json", allJson)}>
                    <Svg d={ICON_DOWNLOAD} /> All .json
                  </button>
                  <button type="button" className={btn} style={borderStyle} onClick={() => saveJson("jwt-payload-" + stamp() + ".json", decoded.payloadText)}>
                    <Svg d={ICON_DOWNLOAD} /> Payload .json
                  </button>
                  <button type="button" className={btn} style={borderStyle} onClick={() => saveText("jwt-report-" + stamp() + ".txt", reportText(decoded, now))}>
                    <Svg d={ICON_DOWNLOAD} /> Report .txt
                  </button>
                  <button type="button" className={btn} style={borderStyle} disabled={decoded.claims.length === 0} onClick={() => saveCsv("jwt-claims-" + stamp() + ".csv", claimsToCsv(decoded, now))}>
                    <Svg d={ICON_DOWNLOAD} /> Claims CSV
                  </button>
                  {canShare ? (
                    <button type="button" className={btn} style={borderStyle} onClick={shareReport}>
                      <Svg d={ICON_SHARE} /> Share report
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="card space-y-5">
                <Block title="Header" text={decoded.headerText} onCopy={() => copyWith(decoded.headerText, "Header")} />
                <Block title="Payload" text={decoded.payloadText} onCopy={() => copyWith(decoded.payloadText, "Payload")} />
                <Block title="Signature (Base64URL)" text={decoded.sigPart} onCopy={() => copyWith(decoded.sigPart, "Signature")} />
              </div>

              {decoded.claims.length > 0 ? (
                <div className="card space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <h2 className="font-semibold">Claims</h2>
                    <button
                      type="button"
                      className="btn-ghost inline-flex items-center gap-1 text-sm"
                      onClick={() => copyWith(decoded.claims.map((c) => c.name + ": " + c.value).join("\n"), "Claims")}
                    >
                      <Svg d={ICON_COPY} /> Copy all claims
                    </button>
                  </div>
                  <ul className="space-y-2">
                    {decoded.claims.map((c, i) => (
                      <li key={i} className="rounded-xl border p-3 space-y-1" style={borderStyle}>
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm">
                            <span className="font-mono font-semibold">{c.name}</span> <span className="opacity-70">{c.label}</span>
                          </p>
                          <button type="button" className="btn-ghost inline-flex items-center gap-1 text-sm" onClick={() => copyWith(c.value, c.name)}>
                            <Svg d={ICON_COPY} /> Copy
                          </button>
                        </div>
                        <p className="font-mono text-sm break-all">{c.value}</p>
                        {Number.isNaN(c.timeSec) ? null : (
                          <p className="text-sm opacity-80">
                            {describeTime(c.timeSec, now)}
                            {localText(c.timeSec) !== "" ? " - your local time: " + localText(c.timeSec) : ""}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div className="card space-y-3">
                <h2 className="font-semibold">Verify the signature</h2>
                <p className="text-sm opacity-80">
                  {hmac
                    ? "This token uses a shared secret (" + decoded.alg + "). Enter the same secret that signed it."
                    : "Paste the issuer's public key as a PEM block (BEGIN PUBLIC KEY), a JWK, or a whole JWKS. Never paste a private key."}
                </p>
                {hmac ? (
                  <input
                    className="input w-full font-mono"
                    type={showKey ? "text" : "password"}
                    autoComplete="off"
                    spellCheck={false}
                    value={keyText}
                    placeholder="Secret"
                    onChange={(e) => {
                      setKeyText(e.target.value);
                      setVerify(EMPTY_VERIFY);
                    }}
                  />
                ) : (
                  <textarea
                    className="input w-full font-mono"
                    rows={6}
                    spellCheck={false}
                    autoComplete="off"
                    value={keyText}
                    placeholder={"-----BEGIN PUBLIC KEY-----\n...\n-----END PUBLIC KEY-----"}
                    onChange={(e) => {
                      setKeyText(e.target.value);
                      setVerify(EMPTY_VERIFY);
                    }}
                  />
                )}
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                  {hmac ? <Check label="Show secret" checked={showKey} onChange={setShowKey} /> : null}
                  {hmac ? <Check label="Secret is Base64 or Base64URL encoded" checked={keyBase64} onChange={setKeyBase64} /> : null}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="btn-primary inline-flex items-center gap-2" onClick={runVerify} disabled={verifying}>
                    <Svg d={ICON_KEY} /> {verifying ? "Checking..." : "Verify signature"}
                  </button>
                  <button type="button" className={btn} style={borderStyle} onClick={pasteKey}>
                    <Svg d={ICON_PASTE} /> Paste key
                  </button>
                  <button
                    type="button"
                    className={btn}
                    style={borderStyle}
                    disabled={keyText === ""}
                    onClick={() => {
                      setKeyText("");
                      setVerify(EMPTY_VERIFY);
                    }}
                  >
                    <Svg d={ICON_TRASH} /> Clear key
                  </button>
                </div>
                {verify.state !== "" ? (
                  <p className={"text-sm font-medium " + verifyClass(verify.state)} role="status">
                    {verify.message}
                  </p>
                ) : null}
                <p className="text-xs opacity-70">Keys and secrets stay in this tab. They are never saved or sent anywhere. A valid signature does not check exp, aud or iss, so check those separately.</p>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {tab === "build" ? (
        <div className="card space-y-4">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Algorithm">
            {BUILD_ALGS.map((a) => (
              <button
                key={a}
                type="button"
                className="chip"
                aria-pressed={bAlg === a}
                style={bAlg === a ? activeStyle : borderStyle}
                onClick={() => {
                  setBAlg(a);
                  setBToken("");
                }}
              >
                {a}
              </button>
            ))}
          </div>
          <div className="space-y-1">
            <label htmlFor="jwt-header" className="block text-sm font-medium">
              Header (JSON). The alg value always follows the chip above.
            </label>
            <textarea
              id="jwt-header"
              className="input w-full font-mono"
              rows={4}
              spellCheck={false}
              value={bHeader}
              onChange={(e) => {
                setBHeader(e.target.value);
                setBToken("");
              }}
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="jwt-payload" className="block text-sm font-medium">
              Payload (JSON)
            </label>
            <textarea
              id="jwt-payload"
              className="input w-full font-mono"
              rows={8}
              spellCheck={false}
              value={bPayload}
              onChange={(e) => {
                setBPayload(e.target.value);
                setBToken("");
              }}
            />
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Time claims">
            <button type="button" className="chip" style={borderStyle} onClick={() => patchTime({ iat: nowSec() })}>
              iat = now
            </button>
            <button type="button" className="chip" style={borderStyle} onClick={() => patchTime({ nbf: nowSec() })}>
              nbf = now
            </button>
            {EXP_CHOICES.map((c) => (
              <button key={c.label} type="button" className="chip" style={borderStyle} onClick={() => patchTime({ exp: nowSec() + c.sec })}>
                {c.label}
              </button>
            ))}
          </div>
          <div className="space-y-1">
            <label htmlFor="jwt-secret" className="block text-sm font-medium">
              Secret
            </label>
            <input
              id="jwt-secret"
              className="input w-full font-mono"
              type={bShow ? "text" : "password"}
              autoComplete="off"
              spellCheck={false}
              value={bSecret}
              placeholder="Use a long random secret"
              onChange={(e) => {
                setBSecret(e.target.value);
                setBToken("");
              }}
            />
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Check label="Show secret" checked={bShow} onChange={setBShow} />
            <Check label="Secret is Base64 or Base64URL encoded" checked={bBase64} onChange={setBBase64} />
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-primary inline-flex items-center gap-2" onClick={signToken} disabled={building}>
              <Svg d={ICON_KEY} /> {building ? "Signing..." : "Sign token"}
            </button>
            <button type="button" className={btn} style={borderStyle} onClick={loadBuildExample}>
              <Svg d={ICON_SPARK} /> Load example
            </button>
            <button type="button" className={btn} style={borderStyle} onClick={() => setBPayload(DEFAULT_PAYLOAD)}>
              <Svg d={ICON_RESET} /> Reset payload
            </button>
          </div>
          {bError !== "" ? <p className="text-sm text-red-600">{bError}</p> : null}
          {bToken !== "" ? (
            <div className="space-y-3">
              <ColoredToken token={bToken} />
              <div className="flex flex-wrap gap-2">
                <button type="button" className={btn} style={borderStyle} onClick={() => copyWith(bToken, "Token")}>
                  <Svg d={ICON_COPY} /> Copy token
                </button>
                <button type="button" className={btn} style={borderStyle} onClick={() => copyWith("Authorization: Bearer " + bToken, "Header")}>
                  <Svg d={ICON_COPY} /> Copy Authorization header
                </button>
                <button
                  type="button"
                  className={btn}
                  style={borderStyle}
                  onClick={() => copyWith('curl -H "Authorization: Bearer ' + bToken + '" https://api.example.com/', "curl command")}
                >
                  <Svg d={ICON_COPY} /> Copy curl
                </button>
                <button type="button" className={btn} style={borderStyle} onClick={() => saveText("jwt-" + stamp() + ".txt", bToken)}>
                  <Svg d={ICON_DOWNLOAD} /> .txt
                </button>
                <button type="button" className={btn} style={borderStyle} onClick={openInDecoder}>
                  <Svg d={ICON_ARROW} /> Open in decoder
                </button>
              </div>
            </div>
          ) : null}
          <p className="text-xs opacity-70">Tokens built here are for testing. For real systems, sign tokens on your server and keep the secret out of the browser. Built tokens have no Share button on purpose, because a token is a credential.</p>
        </div>
      ) : null}

      {tab === "guide" ? (
        <div className="space-y-5">
          <div className="card space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="font-semibold">Header and payload fields</h2>
              <div className="flex gap-2">
                <button type="button" className="btn-ghost inline-flex items-center gap-1 text-sm" onClick={() => copyWith(rowsToText(CLAIM_GUIDE), "Table")}>
                  <Svg d={ICON_COPY} /> Copy
                </button>
                <button type="button" className="btn-ghost inline-flex items-center gap-1 text-sm" onClick={() => saveCsv("jwt-claims-guide.csv", rowsToCsv(CLAIM_GUIDE))}>
                  <Svg d={ICON_DOWNLOAD} /> CSV
                </button>
              </div>
            </div>
            <GuideTable rows={CLAIM_GUIDE} />
          </div>
          <div className="card space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="font-semibold">Signing algorithms</h2>
              <div className="flex gap-2">
                <button type="button" className="btn-ghost inline-flex items-center gap-1 text-sm" onClick={() => copyWith(rowsToText(ALG_GUIDE), "Table")}>
                  <Svg d={ICON_COPY} /> Copy
                </button>
                <button type="button" className="btn-ghost inline-flex items-center gap-1 text-sm" onClick={() => saveCsv("jwt-algorithms-guide.csv", rowsToCsv(ALG_GUIDE))}>
                  <Svg d={ICON_DOWNLOAD} /> CSV
                </button>
              </div>
            </div>
            <GuideTable rows={ALG_GUIDE} />
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs opacity-70">Tokens, secrets and keys are processed only in this browser tab. Only your mode and option choices are saved on your device.</p>
        <button type="button" className={btn} style={borderStyle} onClick={resetAll}>
          <Svg d={ICON_RESET} /> Reset all
        </button>
      </div>
    </div>
  );
}
