/* lib/tracking-link-text.ts - every user-facing string for the Tracking Link Cleaner */

export const T = {
  modeLabel: "What to remove",
  modes: {
    trackers: "Known trackers",
    all: "All parameters",
    keep: "Keep only some",
  } as Record<string, string>,
  viewLabel: "Show as",
  views: { text: "Cleaned text", links: "Links only" } as Record<string, string>,

  inputTitle: "Paste text with links",
  inputHelp:
    "Paste one link, a list of links, or a whole message. Only links that start with http:// or https:// are found. Everything else stays exactly as you typed it.",
  placeholder: "Paste a message, a list of links, or a single link here...",
  charCount: (n: number, max: number) =>
    n.toLocaleString("en-US") + " of " + max.toLocaleString("en-US") + " characters",
  charLimit: "Limit reached. Anything beyond it was cut off.",
  paste: "Paste",
  clear: "Clear text",
  loadExample: "Load example",

  optionsTitle: "Options",
  unwrapLabel: "Open redirect wrappers",
  unwrapHelp:
    "Google, Facebook, Instagram, YouTube, LinkedIn and a few other sites hide the real link inside their own link. This keeps the real one.",
  extrasLabel: "Also remove share and shop IDs",
  extrasHelp:
    "Names such as si, feature, ref, qid and sr. They are sometimes real page options, so check that the cleaned link still opens the same page.",
  hashLabel: "Remove the part after #",
  hashHelp: "This part usually jumps to a spot on the page. Remove it only if you do not need that.",
  customLabel: "Also remove these names",
  customHelp: "Separate names with spaces or commas. A star is a wildcard, for example promo_*.",
  customPlaceholder: "promo_*, source",
  keepLabel: "Keep only these names",
  keepHelp: "Everything else after the ? is removed. Example: v, q, page",
  keepPlaceholder: "v, q, page",
  keepEmpty: "Nothing is listed, so every parameter will be removed.",
  allNote:
    "Every part after the ? is removed. Some pages need one of them, for example a video ID or a search word, so open a cleaned link to check it.",
  savedNote: "Only your options are saved here, never the text you paste.",
  savedAt: (t: string) => "Saved in this browser at " + t,

  resultTitle: "Cleaned result",
  empty: "Paste some text with links, or tap Load example, to see the cleaned result here.",
  noLinks: "No links starting with http:// or https:// were found in this text.",
  statFound: "Links found",
  statChanged: "Cleaned",
  statClean: "Already clean",
  statRemoved: "Parts removed",
  statUnwrapped: "Redirects opened",
  statInvalid: "Not usable",
  outputLabel: "Cleaned output",
  statusCleaned: "Cleaned",
  statusClean: "Already clean",
  statusBad: "Not a usable link",
  statusLong: "Link is too long (over 4000 characters)",
  removedLine: (names: string) => "Removed: " + names,
  unwrappedLine: "Opened a redirect wrapper and kept the real link.",
  hashLine: "Removed the part after #.",
  originalLabel: "Show original link",
  copy: "Copy",
  copied: "Copied",
  open: "Open",
  showMore: (n: number) => "Show " + n + " more",
  capped: (n: number) =>
    "Only the first " + n + " links were cleaned. Split the text into smaller parts for the rest.",
  failMsg:
    "Something went wrong while cleaning this text. Tap Reset, then paste a smaller part of the text and try again.",
  copyFail:
    "Copy was blocked by the browser. Press and hold in the result box, choose Select all, then Copy.",
  downloadFail: "The file could not be created. Try Copy instead.",

  headNone: "No links yet",
  headFound: (found: number, changed: number) =>
    found + (found === 1 ? " link" : " links") + " found, " + changed + " cleaned",

  copyText: "Copy cleaned text",
  copyLinks: "Copy links only",
  share: "Share",
  undo: "Undo",
  reset: "Reset",
  resetArmed: "Tap again to reset",
  downloadTxt: "Download text",
  downloadCsv: "Download CSV",

  noticeLoaded: "Example loaded.",
  noticePasted: "Pasted.",
  noticePasteFail: "Paste was blocked. Press and hold in the box and choose Paste.",
  noticePasteEmpty: "The clipboard is empty.",
  noticeCleared: "Text cleared. Tap Undo to bring it back.",
  noticeReset: "Reset done. Tap Undo to bring it back.",
  noticeUndo: "Undo done.",
  noticeNoUndo: "Nothing to undo.",
  noticeNothing: "Nothing to copy yet.",
  noticeCopiedText: "Cleaned text copied.",
  noticeCopiedLinks: "Links copied, one per line.",
  noticeCopiedRow: "Link copied.",
  noticeDownloaded: "File downloaded.",

  csvHead: ["Original link", "Cleaned link", "Removed names", "Redirect opened"],
  csvYes: "Yes",
  csvNo: "No",

  limitsTitle: "What this tool can do, and its limits",
  limits: [
    "It finds links that start with http:// or https://. A bare address such as www.example.com is left alone.",
    "It removes names from a list of well-known tracking parts, plus any names you add. New tracking names appear all the time, so no list is ever complete.",
    "Some pages need a part that looks like tracking, such as a video ID or a search word. Tap Open on one cleaned link to check it before you share many.",
    "It cannot expand short links such as bit.ly or t.co. That needs a request to the short-link service, which this page never makes.",
    "Redirect wrappers are opened only for a short list of sites, and only when the real link sits inside the wrapper. Sites can change their format at any time.",
    "Tracking can also sit in the path of a link, for example /ref=something. Those parts are not touched.",
    "Cleaning does not make you anonymous. Sites can still recognise you through cookies, your IP address and your account. It only makes the link you share plainer.",
    "Up to 200,000 characters and 2000 links are handled at once.",
  ],
  privacy:
    "Everything happens on this page. Your text is not uploaded, not saved and not sent to any server. The Open button visits the cleaned link in a new tab, just like tapping any link.",

  exampleText: [
    "Check these before I post: https://www.example.com/shoes?utm_source=newsletter&utm_medium=email&utm_campaign=winter&color=red&fbclid=IwAR0abc",
    "Video: https://www.youtube.com/watch?v=dQw4w9WgXcQ&si=AbCdEf123&feature=shared",
    "Redirect: https://www.google.com/url?q=https%3A%2F%2Fexample.org%2Fguide%3Futm_source%3Dx%26page%3D2&sa=D",
    "Facebook: https://l.facebook.com/l.php?u=https%3A%2F%2Fexample.net%2Fnews%3Ffbclid%3Dabc%26id%3D7&h=AT0xyz",
    "Clean already: https://example.com/about",
  ].join("\n"),
};
