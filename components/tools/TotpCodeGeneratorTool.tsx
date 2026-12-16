"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ALGO_CHOICES,
  DIGIT_CHOICES,
  MAX_ACCOUNTS,
  MAX_TEXT_CHARS,
  PERIOD_CHOICES,
  buildUri,
  codeAt,
  formatSecretGroups,
  groupCode,
  matchCode,
  parseAccounts,
  randomSecret,
  secondsLeft,
} from "../../lib/totp-engine";
import type { CodeRow } from "../../lib/totp-engine";
import { T } from "../../lib/totp-text";

const KEY = "tgp-totp-settings";
const BTN =
  "inline-flex min-h-11 items-center justify-center gap-2 shrink-0 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50";
const BORDER = { borderColor: "rgba(128,128,128,0.35)" };
const ACTIVE = { borderColor: "rgba(34,197,94,0.8)", background: "rgba(34,197,94,0.15)" };
const AMBER = { borderColor: "rgba(245,158,11,0.7)", background: "rgba(245,158,11,0.12)" };
const RED = { borderColor: "rgba(239,68,68,0.7)", background: "rgba(239,68,68,0.1)" };

interface CheckView {
  done: boolean;
  kind: string;
  message: string;
  around: string[];
}

const EMPTY_CHECK: CheckView = { done: false, kind: "", message: "", around: [] };

function pad2(n: number): string {
  return n < 10 ? "0" + n : String(n);
}

function timeNow(): string {
  const d = new Date();
  return pad2(d.getHours()) + ":" + pad2(d.getMinutes());
}

function prefersReduced(): boolean {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

function errText(code: string, bad: string): string {
  if (code === "badChar") return T.errors.badChar(bad);
  return T.errors.codes[code] ?? T.errors.codes.unknown;
}

export default function TotpCodeGeneratorTool() {
  const [tab, setTab] = useState("codes");
  const [text, setText] = useState("");
  const [digits, setDigits] = useState(6);
  const [period, setPeriod] = useState(30);
  const [algo, setAlgo] = useState("SHA-1");
  const [fixedOn, setFixedOn] = useState(false);
  const [fixedText, setFixedText] = useState("59");
  const [clock, setClock] = useState(0);
  const [rows, setRows] = useState([] as CodeRow[]);
  const [failMsg, setFailMsg] = useState("");
  const [notice, setNotice] = useState("");
  const [armed, setArmed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [savedAt, setSavedAt] = useState("");
  const [issuer, setIssuer] = useState("");
  const [acctName, setAcctName] = useState("");
  const [lenIdx, setLenIdx] = useState(2);
  const [made, setMade] = useState("");
  const [madeCode, setMadeCode] = useState("");
  const [checkKey, setCheckKey] = useState("");
  const [checkCode, setCheckCode] = useState("");
  const [win, setWin] = useState(1);
  const [checkRes, setCheckRes] = useState(EMPTY_CHECK);

  const resultRef = useRef(null as unknown as HTMLDivElement);
  const noticeTimer = useRef(0);
  const armTimer = useRef(0);

  const say = useCallback((m: string) => {
    setNotice(m);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 4000);
  }, []);

  const focusResult = useCallback(() => {
    window.setTimeout(() => {
      const el = resultRef.current;
      if (!el) return;
      try {
        el.focus({ preventScroll: true });
        el.scrollIntoView({ behavior: prefersReduced() ? "auto" : "smooth", block: "nearest" });
      } catch {
        /* ignore */
      }
    }, 60);
  }, []);

  const copyText = useCallback(
    async (value: string, okMsg: string): Promise<void> => {
      try {
        await navigator.clipboard.writeText(value);
        say(okMsg);
      } catch {
        try {
          const ta = document.createElement("textarea");
          ta.value = value;
          ta.setAttribute("readonly", "");
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          const ok = document.execCommand("copy");
          document.body.removeChild(ta);
          say(ok ? okMsg : T.copyFail);
        } catch {
          say(T.copyFail);
        }
      }
    },
    [say]
  );

  useEffect(() => {
    return () => {
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(armTimer.current);
    };
  }, []);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) {
        const d = JSON.parse(raw) as { digits?: number; period?: number; algo?: string; tab?: string };
        if (typeof d.digits === "number" && DIGIT_CHOICES.indexOf(d.digits) >= 0) setDigits(d.digits);
        if (typeof d.period === "number" && PERIOD_CHOICES.indexOf(d.period) >= 0) setPeriod(d.period);
        if (typeof d.algo === "string" && ALGO_CHOICES.indexOf(d.algo) >= 0) setAlgo(d.algo);
        if (typeof d.tab === "string" && T.tabList.some((t) => t.key === d.tab)) setTab(d.tab);
      }
    } catch {
      /* ignore */
    }
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    const id = window.setTimeout(() => {
      try {
        window.localStorage.setItem(KEY, JSON.stringify({ digits: digits, period: period, algo: algo, tab: tab }));
        setSavedAt(timeNow());
      } catch {
        setSavedAt("");
      }
    }, 300);
    return () => window.clearTimeout(id);
  }, [loaded, digits, period, algo, tab]);

  useEffect(() => {
    setClock(Math.floor(Date.now() / 1000));
    const id = window.setInterval(() => setClock(Math.floor(Date.now() / 1000)), 1000);
    return () => window.clearInterval(id);
  }, []);

  const fixedClean = fixedText.trim();
  const fixedValid = /^[0-9]{1,12}$/.test(fixedClean);
  const fixedNum = fixedValid ? Number(fixedClean) : 0;
  const usingFixed = fixedOn && fixedValid;
  const nowSec = usingFixed ? fixedNum : clock;

  const parsed = useMemo(() => parseAccounts(text, digits, period, algo), [text, digits, period, algo]);
  const accounts = parsed.accounts;

  useEffect(() => {
    if (nowSec <= 0 && !usingFixed) return undefined;
    let cancelled = false;
    const run = async (): Promise<void> => {
      try {
        const out: CodeRow[] = [];
        for (const a of accounts) {
          if (!a.ok) continue;
          const c = await codeAt(a, nowSec, 0);
          out.push({ id: a.id, code: c, left: secondsLeft(a, nowSec) });
        }
        if (!cancelled) {
          setRows(out);
          setFailMsg("");
        }
      } catch {
        if (!cancelled) {
          setRows([]);
          setFailMsg(T.errors.engine);
        }
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [accounts, nowSec, usingFixed]);

  const madeAcc = useMemo(
    () => (made === "" ? undefined : parseAccounts(made, digits, period, algo).accounts[0]),
    [made, digits, period, algo]
  );

  useEffect(() => {
    if (!madeAcc) {
      setMadeCode("");
      return undefined;
    }
    if (nowSec <= 0 && !usingFixed) return undefined;
    let cancelled = false;
    const run = async (): Promise<void> => {
      try {
        const c = await codeAt(madeAcc, nowSec, 0);
        if (!cancelled) setMadeCode(c);
      } catch {
        if (!cancelled) setMadeCode("");
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [madeAcc, nowSec, usingFixed]);

  const uri = made === "" ? "" : buildUri(issuer, acctName, made, digits, period, algo);
  const madeLeft = madeAcc ? secondsLeft(madeAcc, nowSec) : 0;
  const okCount = accounts.filter((a) => a.ok).length;
  const badCount = accounts.length - okCount;

  const onTextChange = (v: string) => {
    if (v.length > MAX_TEXT_CHARS) {
      setText(v.slice(0, MAX_TEXT_CHARS));
      say(T.tooMuch);
    } else {
      setText(v);
    }
  };

  const doPaste = async (): Promise<void> => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip === "") {
        say(T.pasteFail);
        return;
      }
      setText((prev) => {
        const joined = prev === "" ? clip : prev.replace(/\s+$/, "") + "\n" + clip;
        return joined.slice(0, MAX_TEXT_CHARS);
      });
      say(T.pasted);
    } catch {
      say(T.pasteFail);
    }
  };

  const doCopyAll = () => {
    const lines: string[] = [];
    for (const a of accounts) {
      if (!a.ok) continue;
      const r = rows.find((x) => x.id === a.id);
      if (r) lines.push((a.label !== "" ? a.label : T.unnamed(a.line)) + ": " + r.code);
    }
    if (lines.length === 0) {
      say(T.nothingToCopy);
      return;
    }
    void copyText(lines.join("\n"), T.copiedAll);
  };

  const doMake = () => {
    try {
      const bytes = T.make.lengthBytes[lenIdx] ?? 20;
      setMade(randomSecret(bytes));
      setFailMsg("");
      say(T.make.made);
      focusResult();
    } catch {
      setFailMsg(T.errors.engine);
    }
  };

  const addToList = () => {
    if (uri === "") return;
    setText((prev) => {
      const base = prev.replace(/\s+$/, "");
      const next = base === "" ? uri : base + "\n" + uri;
      return next.length > MAX_TEXT_CHARS ? prev : next;
    });
    setTab("codes");
    say(T.make.added);
    focusResult();
  };

  const doCheck = useCallback(
    async (keyText: string, codeText: string, timeSec: number, windowSize: number): Promise<void> => {
      const acc = parseAccounts(keyText, digits, period, algo).accounts[0];
      const clean = codeText.replace(/\s/g, "");
      let view: CheckView = { done: true, kind: "warn", message: T.check.needKey, around: [] };
      try {
        if (acc && !acc.ok) {
          view = { done: true, kind: "warn", message: errText(acc.code, acc.bad), around: [] };
        } else if (acc) {
          if (!/^[0-9]+$/.test(clean)) {
            view = { done: true, kind: "warn", message: T.check.badCode, around: [] };
          } else if (clean.length !== acc.digits) {
            view = {
              done: true,
              kind: "warn",
              message: T.check.wrongLength(acc.digits, clean.length),
              around: [],
            };
          } else {
            const m = await matchCode(acc, clean, timeSec, windowSize);
            const around: string[] = [];
            for (const off of [-1, 0, 1]) {
              around.push(await codeAt(acc, timeSec, off));
            }
            const secs = Math.abs(m.offset) * acc.period;
            const message = !m.found
              ? T.check.noMatch(m.tested)
              : m.offset === 0
                ? T.check.matchNow
                : m.offset < 0
                  ? T.check.matchOld(-m.offset, secs)
                  : T.check.matchAhead(m.offset, secs);
            view = { done: true, kind: m.found ? "ok" : "none", message: message, around: around };
          }
        }
      } catch {
        view = { done: true, kind: "error", message: T.errors.engine, around: [] };
      }
      setCheckRes(view);
      focusResult();
    },
    [digits, period, algo, focusResult]
  );

  const loadExample = () => {
    setArmed(false);
    if (tab === "codes") {
      setText(T.exampleList);
      say(T.loaded);
      focusResult();
      return;
    }
    if (tab === "make") {
      setIssuer(T.make.exampleIssuer);
      setAcctName(T.make.exampleAccount);
      doMake();
      return;
    }
    setCheckKey(T.check.exampleKey);
    setCheckCode(T.check.exampleCode);
    setFixedText(T.check.exampleTime);
    setFixedOn(true);
    say(T.check.exampleNotice);
    void doCheck(T.check.exampleKey, T.check.exampleCode, Number(T.check.exampleTime), win);
  };

  const onReset = () => {
    if (!armed) {
      setArmed(true);
      armTimer.current = window.setTimeout(() => setArmed(false), 5000);
      return;
    }
    window.clearTimeout(armTimer.current);
    setArmed(false);
    setText("");
    setRows([]);
    setIssuer("");
    setAcctName("");
    setMade("");
    setMadeCode("");
    setCheckKey("");
    setCheckCode("");
    setCheckRes(EMPTY_CHECK);
    setFixedOn(false);
    say(T.cleared);
  };

  const headline =
    tab === "codes"
      ? T.headlineCodes(okCount, badCount)
      : tab === "make"
        ? made === ""
          ? T.make.headlineEmpty
          : T.make.headlineDone
        : checkRes.done
          ? T.check.headlineDone
          : T.check.headlineEmpty;

  const kindStyle = checkRes.kind === "ok" ? ACTIVE : checkRes.kind === "error" ? RED : AMBER;

  const optionsCard = (
    <section className="card flex flex-col gap-3 p-3" aria-labelledby="totp-opt-title">
      <div>
        <h2 id="totp-opt-title" className="text-base font-semibold">
          {T.options.title}
        </h2>
        <p className="text-xs opacity-80">{T.options.hint}</p>
      </div>
      <div>
        <p id="totp-digits-label" className="mb-1 text-sm font-medium">
          {T.options.digits}
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-labelledby="totp-digits-label">
          {DIGIT_CHOICES.map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={digits === n}
              className={"chip " + BTN}
              style={digits === n ? ACTIVE : BORDER}
              onClick={() => setDigits(n)}
            >
              {n}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p id="totp-period-label" className="mb-1 text-sm font-medium">
          {T.options.period}
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-labelledby="totp-period-label">
          {PERIOD_CHOICES.map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={period === n}
              className={"chip " + BTN}
              style={period === n ? ACTIVE : BORDER}
              onClick={() => setPeriod(n)}
            >
              {T.options.secondsWord(n)}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p id="totp-algo-label" className="mb-1 text-sm font-medium">
          {T.options.algo}
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-labelledby="totp-algo-label">
          {ALGO_CHOICES.map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={algo === n}
              className={"chip " + BTN}
              style={algo === n ? ACTIVE : BORDER}
              onClick={() => setAlgo(n)}
            >
              {n}
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="h-5 w-5"
            checked={fixedOn}
            onChange={(e) => setFixedOn(e.target.checked)}
          />
          <span className="text-start">{T.options.fixedLabel}</span>
        </label>
        {fixedOn ? (
          <div className="flex flex-col gap-1">
            <label htmlFor="totp-fixed" className="text-sm font-medium">
              {T.options.fixedInput}
            </label>
            <input
              id="totp-fixed"
              className="input"
              dir="ltr"
              inputMode="numeric"
              autoComplete="off"
              value={fixedText}
              onChange={(e) => setFixedText(e.target.value)}
            />
            <p className="text-xs opacity-80">{fixedValid ? T.options.fixedHint : T.options.fixedBad}</p>
          </div>
        ) : null}
      </div>
    </section>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={T.tabsLabel}>
        {T.tabList.map((t) => (
          <button
            key={t.key}
            type="button"
            aria-pressed={tab === t.key}
            className={"chip " + BTN}
            style={tab === t.key ? ACTIVE : BORDER}
            onClick={() => {
              setTab(t.key);
              setArmed(false);
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {usingFixed ? (
        <p className="card p-3 text-sm font-medium" style={AMBER} role="status">
          {T.options.fixedBanner(fixedNum)}
        </p>
      ) : null}

      {failMsg !== "" ? (
        <p className="card p-3 text-sm" style={RED} role="alert">
          {failMsg}
        </p>
      ) : null}

      {tab === "codes" ? (
        <>
          <section className="card flex flex-col gap-2 p-3">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="totp-list" className="text-sm font-semibold">
                {T.list.title}
              </label>
              <button type="button" className={"btn-secondary " + BTN} onClick={loadExample}>
                {T.loadExample}
              </button>
            </div>
            <textarea
              id="totp-list"
              className="input w-full font-mono text-sm"
              rows={5}
              dir="auto"
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              autoComplete="off"
              placeholder={T.list.placeholder}
              value={text}
              onChange={(e) => onTextChange(e.target.value)}
            />
            <p className="text-xs opacity-80">{T.list.hint}</p>
            {parsed.skipped > 0 ? (
              <p className="text-xs font-medium" style={AMBER}>
                {T.list.overflow(MAX_ACCOUNTS, parsed.skipped)}
              </p>
            ) : null}
          </section>

          <div ref={resultRef} tabIndex={-1} className="flex flex-col gap-2 outline-none">
            {accounts.length === 0 ? (
              <p className="card p-3 text-sm">{T.list.empty}</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {accounts.map((a) => {
                  const r = rows.find((x) => x.id === a.id);
                  const title = a.label !== "" ? a.label : T.unnamed(a.line);
                  if (!a.ok) {
                    return (
                      <li key={a.id} className="card p-3 text-sm" style={AMBER}>
                        <p className="text-start" dir="auto">
                          {T.rowError(a.line, errText(a.code, a.bad))}
                        </p>
                      </li>
                    );
                  }
                  const left = r ? r.left : a.period;
                  const pct = Math.max(0, Math.min(100, Math.round((left / a.period) * 100)));
                  const low = left <= 5 && !usingFixed;
                  return (
                    <li key={a.id} className="card flex flex-col gap-2 p-3" style={BORDER}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="break-words text-sm font-semibold text-start" dir="auto">
                            {title}
                          </p>
                          <p className="text-xs opacity-80">{T.row.meta(a.digits, a.period, a.algo)}</p>
                        </div>
                        <button
                          type="button"
                          className={"btn-secondary " + BTN}
                          disabled={!r}
                          aria-label={T.row.copyLabel(title)}
                          onClick={() => {
                            void copyText(r ? r.code : "", T.copied);
                          }}
                        >
                          {T.copy}
                        </button>
                      </div>
                      <p className="font-mono text-3xl font-bold tracking-wider" dir="ltr">
                        {r ? groupCode(r.code) : T.row.wait}
                      </p>
                      <div
                        className="h-2 w-full overflow-hidden rounded-full"
                        style={{ background: "rgba(128,128,128,0.25)" }}
                      >
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: pct + "%",
                            background: low ? "rgb(245,158,11)" : "rgb(34,197,94)",
                          }}
                        />
                      </div>
                      <p className="text-xs font-medium">{low ? T.row.soon(left) : T.row.left(left)}</p>
                      {a.short ? <p className="text-xs opacity-80">{T.row.shortKey}</p> : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          {optionsCard}
        </>
      ) : null}

      {tab === "make" ? (
        <>
          <section className="card flex flex-col gap-3 p-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold">{T.make.title}</h2>
              <button type="button" className={"btn-secondary " + BTN} onClick={loadExample}>
                {T.loadExample}
              </button>
            </div>
            <p className="text-xs opacity-80">{T.make.intro}</p>
            <div className="flex flex-col gap-1">
              <label htmlFor="totp-issuer" className="text-sm font-medium">
                {T.make.issuerLabel}
              </label>
              <input
                id="totp-issuer"
                className="input"
                dir="auto"
                autoComplete="off"
                placeholder={T.make.issuerPlaceholder}
                value={issuer}
                maxLength={80}
                onChange={(e) => setIssuer(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="totp-account" className="text-sm font-medium">
                {T.make.accountLabel}
              </label>
              <input
                id="totp-account"
                className="input"
                dir="auto"
                autoComplete="off"
                placeholder={T.make.accountPlaceholder}
                value={acctName}
                maxLength={120}
                onChange={(e) => setAcctName(e.target.value)}
              />
            </div>
            <div>
              <p id="totp-len-label" className="mb-1 text-sm font-medium">
                {T.make.lengthLabel}
              </p>
              <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-labelledby="totp-len-label">
                {T.make.lengths.map((label, i) => (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={lenIdx === i}
                    className={"chip " + BTN}
                    style={lenIdx === i ? ACTIVE : BORDER}
                    onClick={() => setLenIdx(i)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <button type="button" className={"btn-primary " + BTN} onClick={doMake}>
              {T.make.button}
            </button>
          </section>

          {made !== "" ? (
            <div
              ref={resultRef}
              tabIndex={-1}
              className="card flex flex-col gap-3 p-3 outline-none"
              style={BORDER}
            >
              <div className="flex flex-col gap-1">
                <p className="text-sm font-semibold">{T.make.keyTitle}</p>
                <p className="break-all font-mono text-base" dir="ltr">
                  {formatSecretGroups(made)}
                </p>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  <button
                    type="button"
                    className={"btn-secondary " + BTN}
                    onClick={() => {
                      void copyText(made, T.copied);
                    }}
                  >
                    {T.make.copyKey}
                  </button>
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <p className="text-sm font-semibold">{T.make.linkTitle}</p>
                <p className="break-all font-mono text-xs" dir="ltr">
                  {uri}
                </p>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  <button
                    type="button"
                    className={"btn-secondary " + BTN}
                    onClick={() => {
                      void copyText(uri, T.copied);
                    }}
                  >
                    {T.make.copyLink}
                  </button>
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <p className="text-sm font-semibold">{T.make.codeTitle}</p>
                <p className="font-mono text-3xl font-bold tracking-wider" dir="ltr">
                  {madeCode !== "" ? groupCode(madeCode) : T.row.wait}
                </p>
                <p className="text-xs font-medium">{T.row.left(madeLeft)}</p>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1">
                <button type="button" className={"btn-primary " + BTN} onClick={addToList}>
                  {T.make.add}
                </button>
              </div>
              <p className="text-xs opacity-80">{T.make.note}</p>
            </div>
          ) : null}
          {optionsCard}
        </>
      ) : null}

      {tab === "check" ? (
        <>
          <section className="card flex flex-col gap-3 p-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold">{T.check.title}</h2>
              <button type="button" className={"btn-secondary " + BTN} onClick={loadExample}>
                {T.loadExample}
              </button>
            </div>
            <p className="text-xs opacity-80">{T.check.intro}</p>
            <div className="flex flex-col gap-1">
              <label htmlFor="totp-check-key" className="text-sm font-medium">
                {T.check.keyLabel}
              </label>
              <textarea
                id="totp-check-key"
                className="input w-full font-mono text-sm"
                rows={3}
                dir="ltr"
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                autoComplete="off"
                placeholder={T.check.keyPlaceholder}
                value={checkKey}
                maxLength={700}
                onChange={(e) => setCheckKey(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="totp-check-code" className="text-sm font-medium">
                {T.check.codeLabel}
              </label>
              <input
                id="totp-check-code"
                className="input font-mono"
                dir="ltr"
                inputMode="numeric"
                autoComplete="off"
                placeholder={T.check.codePlaceholder}
                value={checkCode}
                maxLength={12}
                onChange={(e) => setCheckCode(e.target.value)}
              />
            </div>
            <div>
              <p id="totp-win-label" className="mb-1 text-sm font-medium">
                {T.check.windowLabel}
              </p>
              <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-labelledby="totp-win-label">
                {T.check.windows.map((label, i) => (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={win === i}
                    className={"chip " + BTN}
                    style={win === i ? ACTIVE : BORDER}
                    onClick={() => setWin(i)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              className={"btn-primary " + BTN}
              onClick={() => {
                void doCheck(checkKey, checkCode, nowSec, win);
              }}
            >
              {T.check.button}
            </button>
          </section>

          {checkRes.done ? (
            <div
              ref={resultRef}
              tabIndex={-1}
              className="card flex flex-col gap-3 p-3 outline-none"
              style={kindStyle}
            >
              <p className="text-sm font-semibold text-start">{checkRes.message}</p>
              {checkRes.around.length > 0 ? (
                <div className="flex flex-col gap-1">
                  <p className="text-xs font-medium">{T.check.aroundTitle}</p>
                  <div className="grid grid-cols-3 gap-2">
                    {checkRes.around.map((c, i) => (
                      <div key={i} className="flex flex-col items-center gap-1">
                        <span className="text-xs opacity-80">{T.check.aroundLabels[i] ?? ""}</span>
                        <span className="font-mono text-base font-bold" dir="ltr">
                          {c !== "" ? groupCode(c) : T.check.aroundNone}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
          {optionsCard}
        </>
      ) : null}

      <section className="card p-4" aria-labelledby="totp-limits-title">
        <h2 id="totp-limits-title" className="text-base font-semibold">
          {T.limitsTitle}
        </h2>
        <ul className="mt-2 list-disc space-y-1 ps-5 text-sm">
          {T.limits.map((s, i) => (
            <li key={i} className="text-start">
              {s}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs opacity-80">{T.privacyNote}</p>
        <p className="mt-1 text-xs opacity-80">{savedAt !== "" ? T.savedAt(savedAt) : ""}</p>
      </section>

      <div
        className="sticky bottom-0 z-10 flex flex-col gap-1 rounded-xl border p-2"
        style={{
          background: "rgba(128,128,128,0.2)",
          backdropFilter: "blur(10px)",
          borderColor: "rgba(128,128,128,0.35)",
        }}
      >
        <p className="text-sm font-medium">{headline}</p>
        <p className="min-h-5 text-xs" role="status" aria-live="polite">
          {notice}
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button type="button" className={"btn-secondary " + BTN} onClick={loadExample}>
            {T.loadExample}
          </button>
          {tab === "codes" ? (
            <>
              <button
                type="button"
                className={"btn-secondary " + BTN}
                onClick={() => {
                  void doPaste();
                }}
              >
                {T.paste}
              </button>
              <button type="button" className={"btn-primary " + BTN} onClick={doCopyAll}>
                {T.copyAll}
              </button>
            </>
          ) : null}
          <button type="button" className={"btn-ghost " + BTN} onClick={onReset}>
            {armed ? T.resetArmed : T.reset}
          </button>
        </div>
      </div>
    </div>
  );
}
