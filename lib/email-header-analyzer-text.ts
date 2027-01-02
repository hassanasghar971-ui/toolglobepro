/* All user-facing strings for the email header analyzer. */

export const T = {
  title: "Email header analyzer",
  intro: "Paste the technical header lines of an email to see the route it took, how long each step took, and whether the sender checks (SPF, DKIM and DMARC) passed. Everything is read in this browser.",
  privacyNote: "Your headers are read only on this device. They are not uploaded and not saved. Headers can contain real email addresses and IP addresses, so be careful where you share a report.",
  inputCard: "Email headers",
  inputLabel: "Paste the headers here",
  inputPlaceholder: "Paste the lines that start with Received:, From:, Subject: and so on",
  where: "Where to find them (menus differ between versions): in Gmail open the three dots menu and choose Show original. In Outlook open File, then Properties. In Apple Mail choose View, Message, All Headers. Copy from the very top.",
  charCount: (n: number): string => n.toLocaleString("en-US") + " characters",
  loadExample: "Load example",
  paste: "Paste",
  openFile: "Open .eml or .txt file",
  clear: "Clear",
  tabsLabel: "Choose what to look at",
  tabs: { checks: "Checks", route: "Route", headers: "All headers" } as Record<string, string>,
  resultTitle: "Result",
  emptyInfo: "Paste the headers above, or tap Load example.",
  noHeadMsg: "No header lines were found. Headers look like Name: value, one per line. Copy from the very top of the message source and try again.",
  crash: "Something went wrong while reading these headers. Tap Reset and paste them again, or try a shorter piece.",
  readFailed: "This file could not be read. Pick it again, or tap Refresh page if it keeps failing.",
  refresh: "Refresh page",
  bodyNote: "Only the header part was read. Everything after the first empty line (the message body) was ignored.",
  badLinesNote: (n: number): string => n + " line(s) did not look like headers and were skipped.",
  verdictBad: "Some checks failed. Treat this message with care.",
  verdictWarn: "Some things need a closer look.",
  verdictOk: "No warning signs found in these headers. That does not prove the message is safe.",
  verdictNoAuth: "These headers show no SPF, DKIM or DMARC result, so there is little to judge here.",
  countsLine: (bad: number, warn: number, note: number, ok: number): string =>
    "Fail: " + bad + ", Check: " + warn + ", Notes: " + note + ", Pass: " + ok,
  levelNames: { ok: "Pass", note: "Note", warn: "Check", bad: "Fail" } as Record<string, string>,
  authWord: (r: string): string => (r === "" ? "not shown" : r),
  findingText: (code: string, arg: string): string => {
    if (code === "spf") {
      if (arg === "") return "SPF: no result is shown in these headers.";
      if (arg === "pass") return "SPF passed: the server that sent this was allowed to send for its envelope sender domain.";
      if (arg === "fail") return "SPF failed: the sending server was not on the allowed list of the envelope sender domain. This is a common sign of a forged sender, but forwarding can also cause it.";
      if (arg === "softfail") return "SPF soft-failed: the sending server was probably not allowed, but the domain asked receivers to be lenient.";
      return "SPF result: " + arg + ". This is not a clear pass.";
    }
    if (code === "dkim") {
      if (arg === "") return "DKIM: no result is shown in these headers.";
      if (arg === "pass") return "DKIM passed: a signature on the message matched, so the signed parts were not changed on the way.";
      if (arg === "fail") return "DKIM failed: the signature did not match. The message may have been changed, or the signature is not valid.";
      return "DKIM result: " + arg + ". This is not a clear pass.";
    }
    if (code === "dmarc") {
      if (arg === "") return "DMARC: no result is shown in these headers.";
      if (arg === "pass") return "DMARC passed: the From domain agreed with an SPF or DKIM pass.";
      if (arg === "fail") return "DMARC failed: the From domain did not agree with an SPF or DKIM pass. Check who really sent this.";
      return "DMARC result: " + arg + ". This is not a clear pass.";
    }
    if (code === "noFrom") return "No readable From address was found.";
    if (code === "nameAddr") return "The sender's display name looks like an email address, and it is not the real one (" + arg + "). Scammers use this trick to look like a trusted sender.";
    if (code === "multiFrom") return "There is more than one From line. Normal mail has only one, so check who really sent this.";
    if (code === "dkimDomain") return "The DKIM signing domain (" + arg + ") is not related to the From domain. This can be normal for mailing services, but look closer.";
    if (code === "returnPath") return "The Return-Path domain (" + arg + ") differs from the From domain. This is normal for mailing services and bulk senders.";
    if (code === "replyTo") return "Reply-To points to a different domain (" + arg + ") than From. Your reply would not go to the sender's own domain.";
    if (code === "noReceived") return "No Received lines were found, so the route cannot be shown. Copy the full header block from the top.";
    if (code === "noMessageId") return "There is no Message-ID header. Most normal mail has one.";
    if (code === "noDate") return "There is no Date header.";
    if (code === "clock") return "Some hop times go backwards. Servers keep their own clocks, which can be wrong or in different time zones.";
    if (code === "slow") return "One hop took about " + arg + ". Long waits can come from queues, greylisting or a busy server.";
    return "";
  },
  fieldsHead: "Message details",
  fieldNames: {
    from: "From",
    to: "To",
    replyTo: "Reply-To",
    returnPath: "Return-Path",
    subject: "Subject",
    date: "Date",
    messageId: "Message-ID",
  } as Record<string, string>,
  routeHead: (hops: number, total: string): string =>
    hops + (hops === 1 ? " hop" : " hops") + (total === "" ? "" : ", about " + total + " from first to last"),
  orderLabel: "Order",
  orderNames: { old: "Oldest first", new: "Newest first" } as Record<string, string>,
  zoneLabel: "Times shown in",
  zoneNames: { utc: "UTC", local: "My time zone" } as Record<string, string>,
  noHops: "No Received lines were found, so there is no route to show.",
  unknownHost: "(not shown)",
  hopTitle: (n: number, from: string, by: string): string =>
    "Hop " + n + ": " + (from === "" ? "(sender not shown)" : from) + " to " + (by === "" ? "(not shown)" : by),
  protoLine: (p: string): string => "Protocol: " + p,
  ipLine: (ip: string, priv: boolean): string => "Address shown: " + ip + (priv ? " (private network address)" : ""),
  timeLine: (t: string): string => "Time: " + t,
  noTime: "Time: not readable",
  delayLine: (d: string, negative: boolean): string =>
    "Since the previous hop: " + d + (negative ? " (clocks differ)" : ""),
  headersHead: (n: number): string => n + " header lines",
  headersMore: (shown: number, total: number): string => "Showing the first " + shown + " of " + total + " header lines.",
  copy: "Copy",
  copyAll: "Copy report",
  download: "Download .txt",
  undo: "Undo",
  reset: "Reset",
  resetArmed: "Tap again to reset",
  tapAgain: "Tap the same button again within 5 seconds to clear the headers.",
  exampleLoaded: "Example loaded. Undo brings your text back.",
  resetDone: "Cleared. Undo brings your text back.",
  undone: "Previous text is back.",
  copied: "Copied.",
  copyFailed: "Could not copy here. Select the text and copy it by hand.",
  nothingToCopy: "Nothing to copy yet. Paste some headers first.",
  pasteFailed: "Could not read the clipboard. Long-press in the box and choose Paste.",
  pasted: "Pasted.",
  cutNote: "Only the first 200,000 characters are used.",
  fileLoaded: "File loaded.",
  downloaded: "Report downloaded.",
  downloadFailed: "Could not download here. Use Copy report instead.",
  savedAt: (time: string): string => "Choices saved in this browser at " + time + ". Headers are never saved.",
  reportTitle: "Email header report",
  reportAuth: (spf: string, dkim: string, dmarc: string): string => "SPF: " + spf + ", DKIM: " + dkim + ", DMARC: " + dmarc,
  reportChecks: "Checks",
  reportMessage: "Message details",
  reportRoute: (utc: boolean): string =>
    utc ? "Route, oldest first, times in UTC" : "Route, oldest first, times in the device time zone",
  emptyHeadline: "Paste headers to see the result.",
  barHeadline: (spf: string, dkim: string, dmarc: string, hops: number): string =>
    "SPF " + spf + ", DKIM " + dkim + ", DMARC " + dmarc + ", " + hops + (hops === 1 ? " hop" : " hops"),
  limitsTitle: "What this tool can do, and its limits",
  limits: [
    "Headers can be forged. The lines added by your own mail provider (the top Received lines and the Authentication-Results) are the most trustworthy. Older lines and anything the sender claims can be faked.",
    "SPF, DKIM and DMARC results are copied from what the receiving server wrote in Authentication-Results or Received-SPF. This tool does not contact any server and does not check signatures itself.",
    "A pass does not prove a message is honest, and a fail does not prove a scam. Forwarding and mailing lists can break checks.",
    "Times come from each server's own clock, so delays can look wrong or negative.",
    "IP addresses are shown as written. No owner or location lookup is done, because that would mean sending them elsewhere.",
    "Only the first 200,000 characters and only the header part (up to the first empty line) are read.",
    "Nothing is uploaded. Only the tab, order and time zone choice are saved in this browser, never your headers.",
    "Only results from the server named in the top Authentication-Results line are used.",
    "Related domains are judged by their last two or three parts, which can be wrong for shared hosting domains.",
  ],
};
