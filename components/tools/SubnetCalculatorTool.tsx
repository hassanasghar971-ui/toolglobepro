"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  EMPTY_PLAN,
  EMPTY_SPLIT,
  EXAMPLE_INPUT,
  MAX_LIST_ADDRESSES,
  MAX_SUBNET_ROWS,
  PREFIX_CHIPS,
  SETTINGS_KEY,
  buildInfo,
  detailRows,
  formatNumber,
  listAddresses,
  parseInput,
  prefixForHosts,
  splitOptions,
  splitSubnet,
  toJson,
  toReport,
  toSplitCsv,
  toSplitTsv,
  toTsv,
  usableFor,
  withPrefix,
} from "../../lib/subnet-engine";

type Saved = { input?: string };

const ICON_COPY = "M9 9h11v11H9z M5 15H4V4h11v1";
const ICON_DOWNLOAD = "M12 3v12 M7 10l5 5 5-5 M5 21h14";
const ICON_SHARE = "M4 12v7h16v-7 M12 16V4 M7 9l5-5 5 5";
const ICON_RESET = "M3 12a9 9 0 1 0 3-6.7 M3 4v5h5";
const ICON_PASTE = "M9 4h6v3H9z M7 5H5v16h14V5h-2";

function Svg(props: { d: string }) {
  return (
    <svg
      width="16"
      height="16"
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

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the legacy path */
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
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export default function SubnetCalculatorTool() {
  const [input, setInput] = useState(EXAMPLE_INPUT);
  const [hosts, setHosts] = useState("");
  const [splitPrefix, setSplitPrefix] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [notice, setNotice] = useState("");
  const [canShare, setCanShare] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const timer = useRef(0);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const data = JSON.parse(raw) as Saved;
        if (typeof data.input === "string") {
          setInput(data.input.slice(0, 80));
        }
      }
    } catch {
      /* ignore broken saved settings */
    }
    setCanShare("share" in navigator);
    setLoaded(true);
    return undefined;
  }, []);

  useEffect(() => {
    if (!loaded) {
      return undefined;
    }
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ input }));
    } catch {
      /* storage may be blocked */
    }
    return undefined;
  }, [loaded, input]);

  useEffect(() => {
    return () => window.clearTimeout(timer.current);
  }, []);

  const parsed = useMemo(() => parseInput(input), [input]);
  const ready = parsed.ok;
  const info = useMemo(
    () => buildInfo(parsed.ok ? parsed : parseInput(EXAMPLE_INPUT)),
    [parsed],
  );
  const details = useMemo(() => detailRows(info), [info]);
  const splitOpts = useMemo(() => splitOptions(info), [info]);
  const splitNum = Number(splitPrefix);
  const splitActive = ready && splitPrefix !== "" && splitOpts.includes(splitNum);
  const split = useMemo(
    () => (splitActive ? splitSubnet(info, splitNum) : EMPTY_SPLIT),
    [splitActive, info, splitNum],
  );
  const plan = useMemo(
    () => (hosts !== "" ? prefixForHosts(Number(hosts)) : EMPTY_PLAN),
    [hosts],
  );

  const shownRows = showAll ? split.rows : split.rows.slice(0, 64);
  const listTooBig = info.usableHosts > MAX_LIST_ADDRESSES;

  function flash(message: string) {
    setNotice(message);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNotice(""), 2200);
  }

  async function doCopy(text: string, label: string) {
    if (text === "") {
      flash("Nothing to copy yet.");
      return;
    }
    const ok = await copyText(text);
    flash(ok ? label + " copied" : "Copy failed. Select the text and copy it by hand.");
  }

  function doDownload(filename: string, text: string, mime: string) {
    if (text === "") {
      flash("Nothing to download yet.");
      return;
    }
    const withBom = mime.startsWith("text/csv") ? "\uFEFF" + text : text;
    saveBlob(filename, new Blob([withBom], { type: mime }));
    flash(filename + " downloaded");
  }

  async function doShare() {
    try {
      await navigator.share({ title: "Subnet " + info.cidr, text: toReport(info) });
    } catch {
      /* share sheet was closed */
    }
  }

  async function doPaste() {
    try {
      const text = await navigator.clipboard.readText();
      if (text.trim() === "") {
        flash("Clipboard is empty.");
        return;
      }
      setInput(text.trim().split(/\r?\n/)[0] ?? "");
    } catch {
      flash("Clipboard access was blocked. Paste into the box by hand.");
    }
  }

  function resetAll() {
    setInput("");
    setHosts("");
    setSplitPrefix("");
    setShowAll(false);
  }

  const btn =
    "btn-secondary inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
  const borderStyle = { borderColor: "rgba(128,128,128,0.35)" };

  return (
    <div className="space-y-6">
      <div className="card space-y-5">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
            <label htmlFor="subnet-input" className="text-sm font-medium">
              IPv4 address with prefix or netmask
            </label>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn-ghost inline-flex items-center gap-1 text-sm" onClick={doPaste}>
                <Svg d={ICON_PASTE} />
                Paste
              </button>
              <button type="button" className="btn-ghost text-sm" onClick={() => setInput(EXAMPLE_INPUT)}>
                Load example
              </button>
              <button type="button" className="btn-ghost inline-flex items-center gap-1 text-sm" onClick={resetAll}>
                <Svg d={ICON_RESET} />
                Reset
              </button>
            </div>
          </div>
          <input
            id="subnet-input"
            className="input font-mono"
            value={input}
            maxLength={80}
            onChange={(e) => setInput(e.target.value)}
            placeholder="192.168.1.10/24"
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            inputMode="text"
          />
          {parsed.error !== "" ? (
            <p className="text-sm text-red-600 mt-1">{parsed.error}</p>
          ) : (
            <p className="text-xs opacity-70 mt-1">
              Accepted formats: 192.168.1.10/24, 192.168.1.10 255.255.255.0 or 192.168.1.10/255.255.255.0
            </p>
          )}
        </div>

        <div>
          <div className="text-sm font-medium mb-2">Change the prefix</div>
          <div className="flex flex-wrap gap-2">
            {PREFIX_CHIPS.map((p) => {
              const active = ready && parsed.prefix === p;
              return (
                <button
                  key={p}
                  type="button"
                  className={active ? "chip ring-2 ring-blue-500" : "chip"}
                  aria-pressed={active}
                  onClick={() => setInput(withPrefix(input, p))}
                >
                  {"/" + p}
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-lg border p-3 space-y-2" style={borderStyle}>
          <label htmlFor="subnet-hosts" className="block text-sm font-medium">
            How many hosts do you need?
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <input
              id="subnet-hosts"
              className="input"
              style={{ maxWidth: 180 }}
              value={hosts}
              inputMode="numeric"
              maxLength={10}
              placeholder="50"
              onChange={(e) => setHosts(e.target.value.replace(/\D/g, ""))}
            />
            {plan.ok ? (
              <>
                <span className="text-sm">
                  Smallest subnet: <span className="font-mono font-semibold">{"/" + plan.prefix}</span> (
                  {formatNumber(plan.usable)} usable hosts)
                </span>
                <button
                  type="button"
                  className="btn-secondary text-sm"
                  onClick={() => setInput(withPrefix(input, plan.prefix))}
                >
                  {"Use /" + plan.prefix}
                </button>
              </>
            ) : null}
          </div>
          {plan.error !== "" ? <p className="text-sm text-red-600">{plan.error}</p> : null}
          <p className="text-xs opacity-70">
            Counts network and broadcast addresses, so the smallest suggestion is /30. Cloud providers may reserve extra addresses in each subnet.
          </p>
        </div>
      </div>

      <div className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">{ready ? "Subnet details for " + info.cidr : "Subnet details"}</h2>
          <span role="status" aria-live="polite" className="text-sm font-medium text-green-600">
            {notice}
          </span>
        </div>

        {!ready ? (
          <p className="text-sm opacity-80">
            {parsed.error === "" ? "Type an address above, or tap Load example." : "Fix the address above to see the result."}
          </p>
        ) : (
          <div className="space-y-4">
            {info.note !== "" ? <p className="text-sm text-amber-600">{info.note}</p> : null}

            <ul className="space-y-2">
              {details.map((d) => (
                <li
                  key={d.label}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm"
                  style={borderStyle}
                >
                  <span className="opacity-70">{d.label}</span>
                  <span className="flex items-center gap-2">
                    <span className="font-mono font-semibold break-all">{d.value}</span>
                    <button
                      type="button"
                      className="btn-ghost inline-flex items-center gap-1 text-sm"
                      aria-label={"Copy " + d.label}
                      onClick={() => doCopy(d.value, d.label)}
                    >
                      <Svg d={ICON_COPY} />
                      Copy
                    </button>
                  </span>
                </li>
              ))}
            </ul>

            <div className="rounded-lg border p-3 space-y-2" style={borderStyle}>
              <div className="text-sm font-medium">Binary view</div>
              <div className="font-mono text-sm break-all">
                <span className="opacity-70">Address </span>
                <span className="font-semibold">{info.addrNet}</span>
                <span className="opacity-60">{info.addrHost}</span>
              </div>
              <div className="font-mono text-sm break-all">
                <span className="opacity-70">Mask&nbsp;&nbsp;&nbsp; </span>
                <span className="font-semibold">{info.maskBinary}</span>
              </div>
              <p className="text-xs opacity-70">Bold digits are network bits. Faded digits are host bits.</p>
            </div>

            <div>
              <div className="text-xs font-semibold uppercase tracking-wide opacity-70 mb-2">Copy</div>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={btn} onClick={() => doCopy(toReport(info), "Report")}>
                  <Svg d={ICON_COPY} />
                  Copy report
                </button>
                <button type="button" className={btn} onClick={() => doCopy(toJson(info), "JSON")}>
                  <Svg d={ICON_COPY} />
                  Copy JSON
                </button>
                <button type="button" className={btn} onClick={() => doCopy(toTsv(info), "Table")}>
                  <Svg d={ICON_COPY} />
                  Copy table
                </button>
                <button type="button" className={btn} onClick={() => doCopy(info.cidr, "CIDR")}>
                  <Svg d={ICON_COPY} />
                  Copy CIDR
                </button>
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold uppercase tracking-wide opacity-70 mb-2">Download and share</div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn-primary inline-flex items-center gap-2"
                  onClick={() => doDownload("subnet-report.txt", toReport(info), "text/plain;charset=utf-8")}
                >
                  <Svg d={ICON_DOWNLOAD} />
                  Download .txt
                </button>
                <button
                  type="button"
                  className={btn}
                  onClick={() => doDownload("subnet-report.json", toJson(info), "application/json;charset=utf-8")}
                >
                  <Svg d={ICON_DOWNLOAD} />
                  .json
                </button>
                <button
                  type="button"
                  className={btn}
                  disabled={listTooBig}
                  onClick={() => doDownload("subnet-addresses.txt", listAddresses(info), "text/plain;charset=utf-8")}
                >
                  <Svg d={ICON_DOWNLOAD} />
                  All usable IPs
                </button>
                {canShare ? (
                  <button type="button" className={btn} onClick={doShare}>
                    <Svg d={ICON_SHARE} />
                    Share
                  </button>
                ) : null}
              </div>
              {listTooBig ? (
                <p className="text-xs opacity-70 mt-2">
                  The address list is limited to {formatNumber(MAX_LIST_ADDRESSES)} usable hosts. Use a prefix of /16 or longer.
                </p>
              ) : null}
            </div>
          </div>
        )}
      </div>

      <div className="card space-y-4">
        <h2 className="text-lg font-semibold">Split into smaller subnets</h2>
        {!ready ? (
          <p className="text-sm opacity-80">Enter a valid address above first.</p>
        ) : splitOpts.length === 0 ? (
          <p className="text-sm opacity-80">A /32 is a single address and cannot be split.</p>
        ) : (
          <div>
            <label htmlFor="subnet-split" className="block text-sm font-medium mb-1">
              Split {info.cidr} into
            </label>
            <select
              id="subnet-split"
              className="input"
              value={splitActive ? splitPrefix : ""}
              onChange={(e) => {
                setSplitPrefix(e.target.value);
                setShowAll(false);
              }}
            >
              <option value="">Choose a longer prefix</option>
              {splitOpts.map((p) => (
                <option key={p} value={String(p)}>
                  {"/" +
                    p +
                    " (" +
                    formatNumber(Math.pow(2, p - info.prefix)) +
                    " subnets, " +
                    formatNumber(usableFor(p)) +
                    " usable hosts each)"}
                </option>
              ))}
            </select>
          </div>
        )}

        {split.error !== "" ? <p className="text-sm text-red-600">{split.error}</p> : null}

        {shownRows.length > 0 ? (
          <ul className="space-y-2">
            {shownRows.map((r) => (
              <li key={r.index} className="rounded-lg border p-3 text-sm" style={borderStyle}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono font-semibold">
                    {r.index}. {r.cidr}
                  </span>
                  <span className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="btn-ghost inline-flex items-center gap-1 text-sm"
                      onClick={() => doCopy(r.cidr, "Subnet")}
                    >
                      <Svg d={ICON_COPY} />
                      Copy
                    </button>
                    <button
                      type="button"
                      className="btn-ghost text-sm"
                      onClick={() => {
                        setInput(r.cidr);
                        flash("Loaded " + r.cidr);
                      }}
                    >
                      Use
                    </button>
                  </span>
                </div>
                <div className="font-mono text-xs opacity-80 mt-1 break-all">
                  Hosts {r.firstHost} to {r.lastHost}, broadcast {r.broadcast}, {formatNumber(r.usable)} usable
                </div>
              </li>
            ))}
          </ul>
        ) : null}

        {split.rows.length > 64 ? (
          <button type="button" className="btn-ghost text-sm" onClick={() => setShowAll((v) => !v)}>
            {showAll ? "Show first 64 only" : "Show all " + formatNumber(split.rows.length) + " subnets"}
          </button>
        ) : null}

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={btn}
            disabled={split.rows.length === 0}
            onClick={() => doCopy(toSplitTsv(split.rows), "Subnet table")}
          >
            <Svg d={ICON_COPY} />
            Copy table
          </button>
          <button
            type="button"
            className={btn}
            disabled={split.rows.length === 0}
            onClick={() => doDownload("subnets.csv", toSplitCsv(split.rows), "text/csv;charset=utf-8")}
          >
            <Svg d={ICON_DOWNLOAD} />
            Download .csv
          </button>
        </div>

        <p className="text-xs opacity-70">
          Up to {formatNumber(MAX_SUBNET_ROWS)} subnets per split. Exports always include every subnet, even when the list shows only the first 64. IPv4 only. Everything is calculated in your browser and nothing is uploaded. Your last input is remembered on this device.
        </p>
      </div>
    </div>
  );
}
