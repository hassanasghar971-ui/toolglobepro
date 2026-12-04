"use client";
import { useEffect, useMemo, useState } from "react";
import {
  NOT_SUPPORTED,
  SUPPORTED,
  collectGroups,
  collectScreenGroup,
  findValue,
  readStorageGroup,
  toJson,
  toText,
} from "@/lib/browser-info-engine";
import type { InfoGroup } from "@/lib/browser-info-engine";

const GLANCE = ["Browser", "Operating system", "Device type", "Screen size", "Language", "Time zone"] as const;
const PRIMARY = "btn-primary inline-flex min-h-11 items-center justify-center";
const BTN = "btn-secondary inline-flex min-h-11 items-center justify-center";
const GHOST = "btn-ghost inline-flex min-h-11 items-center justify-center";

function valueClass(value: string): string {
  if (value === SUPPORTED) return "font-medium text-emerald-600 dark:text-emerald-400";
  if (value === NOT_SUPPORTED) return "font-medium text-slate-500 dark:text-slate-400";
  return "text-slate-900 dark:text-white";
}

function saveText(text: string, filename: string, mime: string) {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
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
}

function groupText(g: InfoGroup): string {
  return g.title + "\n" + g.rows.map((r) => r.label + ": " + r.value).join("\n");
}

export function BrowserInfoTool() {
  const [groups, setGroups] = useState([] as InfoGroup[]);
  const [notice, setNotice] = useState("");
  const [round, setRound] = useState(0);
  const [query, setQuery] = useState("");
  const [canShare, setCanShare] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setGroups(collectGroups());
    void readStorageGroup().then((g) => {
      if (cancelled) return;
      setGroups((prev) => prev.filter((x) => x.id !== g.id).concat([g]));
    });
    const onResize = () => {
      setGroups((prev) => prev.map((x) => (x.id === "screen" ? collectScreenGroup() : x)));
    };
    window.addEventListener("resize", onResize);
    return () => {
      cancelled = true;
      window.removeEventListener("resize", onResize);
    };
  }, [round]);

  useEffect(() => {
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
    return undefined;
  }, []);

  const needle = query.trim().toLowerCase();
  const shown = useMemo(() => {
    if (needle === "") return groups;
    return groups
      .map((g) => ({
        ...g,
        rows: g.rows.filter((r) => (r.label + " " + r.value).toLowerCase().includes(needle)),
      }))
      .filter((g) => g.rows.length > 0);
  }, [groups, needle]);

  const totalRows = groups.reduce((n, g) => n + g.rows.length, 0);
  const shownRows = shown.reduce((n, g) => n + g.rows.length, 0);

  function flash(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 2500);
  }

  async function copyValue(value: string, message: string) {
    const ok = await copyText(value);
    flash(ok ? message : "Copy failed. Select the text and copy it manually.");
  }

  function summaryText(): string {
    return GLANCE.map((label) => label + ": " + findValue(groups, label)).join("\n");
  }

  async function shareInfo() {
    try {
      await navigator.share({ title: "My browser info", text: toText(groups) });
    } catch {
      flash("Sharing was cancelled or is not available here.");
    }
  }

  if (groups.length === 0) {
    return (
      <div className="card p-6" role="status">
        <p className="text-sm text-slate-600 dark:text-slate-400">Reading your browser...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="card p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Your browser at a glance</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {GLANCE.map((label) => (
            <div key={label} className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
              <div className="text-xs text-slate-600 dark:text-slate-400">{label}</div>
              <div className="mt-1 break-words text-base font-semibold text-slate-900 dark:text-white">
                {findValue(groups, label)}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button type="button" className={PRIMARY} onClick={() => void copyValue(toText(groups), "Copied as text")}>
            Copy as text
          </button>
          <button type="button" className={BTN} onClick={() => void copyValue(summaryText(), "Summary copied")}>
            Copy summary
          </button>
          <button type="button" className={BTN} onClick={() => void copyValue(toJson(groups), "Copied as JSON")}>
            Copy as JSON
          </button>
          <button
            type="button"
            className={BTN}
            onClick={() => saveText(toJson(groups), "browser-info.json", "application/json;charset=utf-8")}
          >
            Download JSON
          </button>
          <button
            type="button"
            className={BTN}
            onClick={() => saveText(toText(groups), "browser-info.txt", "text/plain;charset=utf-8")}
          >
            Download .txt
          </button>
          {canShare ? (
            <button type="button" className={BTN} onClick={() => void shareInfo()}>
              Share
            </button>
          ) : null}
          <button type="button" className={GHOST} onClick={() => setRound((r) => r + 1)}>
            Refresh
          </button>
        </div>
        <p className="mt-3 min-h-5 text-sm text-slate-600 dark:text-slate-400" role="status" aria-live="polite">
          {notice}
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          This is what any website can read from your browser. It is gathered on your device and nothing is sent to a
          server. Privacy settings, extensions and some browsers hide or round certain values.
        </p>
      </div>

      <div className="card p-5 sm:p-6">
        <label htmlFor="bi-filter" className="block text-sm font-semibold text-slate-900 dark:text-white">
          Filter the details
        </label>
        <div className="mt-2 flex gap-2">
          <input
            id="bi-filter"
            type="search"
            className="input min-h-11 w-full"
            placeholder="Try: cookies, webgl, language"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query !== "" ? (
            <button type="button" className={BTN} onClick={() => setQuery("")}>
              Clear
            </button>
          ) : null}
        </div>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          Showing {shownRows} of {totalRows} rows
        </p>
      </div>

      {shown.length === 0 ? (
        <div className="card p-5 text-sm text-slate-600 dark:text-slate-400" role="status">
          No rows match that filter.
        </div>
      ) : null}

      {shown.map((g) => (
        <div key={g.id} className="card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{g.title}</h2>
            <button type="button" className={GHOST} onClick={() => void copyValue(groupText(g), "Copied " + g.title)}>
              Copy section
            </button>
          </div>
          <dl className="mt-3">
            {g.rows.map((row) => (
              <div
                key={row.label}
                className="flex flex-col gap-1 border-t border-slate-100 py-2 text-sm first:border-t-0 sm:flex-row sm:justify-between sm:gap-6 dark:border-slate-800"
              >
                <dt className="text-slate-600 dark:text-slate-400">{row.label}</dt>
                <dd className={"break-all sm:max-w-[60%] sm:text-right " + valueClass(row.value)}>{row.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </div>
  );
}

export default BrowserInfoTool;
