/* All user-facing strings for the subtitle converter. */

const lines = (n: number): string => (n === 1 ? "1 line" : String(n) + " lines");
const blocks = (n: number): string => (n === 1 ? "1 block" : String(n) + " blocks");

export const T = {
  tabsLabel: "Choose what to convert",
  tabs: { one: "One file or pasted text", many: "Many files at once" },
  inputLabel: "Your subtitles (paste text or pick a file)",
  manyLabel: "Subtitle files",
  manyHint:
    "Add .srt, .vtt, .sbv or .txt subtitle files. Each one is converted with the options below.",
  placeholder:
    "Paste SRT, WebVTT or SBV text here. Time lines look like: 00:00:01,000 --> 00:00:03,500",
  loadExample: "Load example",
  paste: "Paste",
  pickOne: "Pick a file",
  pickMany: "Add files",
  clear: "Clear",
  removeAll: "Remove all",
  remove: "Remove",
  reading: "Reading files...",
  detected: (k: string): string => (k === "" ? "" : "Looks like " + k.toUpperCase() + " subtitles."),
  fileLoaded: (name: string, used: string): string =>
    name + " loaded, read as " + used.toUpperCase() + ".",
  manyCount: (n: number, max: number): string => String(n) + " of " + String(max) + " files added.",
  addedFiles: (n: number): string => (n === 1 ? "1 file added." : String(n) + " files added."),
  tooMany: (max: number): string =>
    "Only " + String(max) + " files fit at once. The extra files were not added.",
  optionsTitle: "Options",
  saveAs: "Save as",
  outLabels: { srt: "SRT", vtt: "VTT (WebVTT)", sbv: "SBV", txt: "Plain text (TXT)" },
  shiftLabel: "Move all lines later or earlier (seconds)",
  shiftHelp: "Use a minus sign to move earlier, for example -2.5. Leave 0 for no change.",
  shiftBad: "That is not a number of seconds. Type something like 2, -1.5 or 0.",
  nudgeLabel: (n: number): string => (n > 0 ? "+" : "") + String(n) + " s",
  stretchTitle: "Fix slow drift (frame rate)",
  stretchHelp:
    "Only if the lines start in step but end up more and more early or late. Pick the frame rate the subtitles were made for, then your video's frame rate.",
  stretchLabels: {
    off: "Off",
    a: "Made for 25, video is 23.976",
    b: "Made for 23.976, video is 25",
    c: "Made for 25, video is 24",
    d: "Made for 24, video is 25",
  },
  stripLabel: "Remove formatting tags",
  crlfLabel: "Windows line endings",
  encTitle: "If letters look wrong in a file",
  encHelp:
    "Files are read as UTF-8 first. Older files may need another choice. Pasted text is not affected.",
  encLabels: {
    auto: "Automatic",
    "utf-8": "UTF-8",
    "windows-1252": "Windows-1252 (Western)",
    "windows-1256": "Windows-1256 (Arabic, Urdu)",
  },
  saved: (t: string): string => "Saved in this browser at " + t + " (options only, never your subtitles).",
  notSaved: "Options could not be saved in this browser. The tool still works.",
  resultTitle: "Result",
  outputLabel: "Converted subtitles",
  emptyOne: "Paste subtitles or pick a file above. Tap Load example to see a result at once.",
  manyEmpty: "No files yet. Add files, or tap Load example.",
  summary: (n: number, out: string, detected: string): string =>
    lines(n) + " ready as " + out + ". " + (detected === "" ? "" : T_detected(detected)),
  copy: "Copy",
  copyAll: "Copy",
  download: "Download file",
  zip: "Download all as ZIP",
  undo: "Undo",
  reset: "Reset",
  tapAgain: "Tap again to reset",
  becomes: "will be saved as",
  rowOk: (n: number, used: string): string => lines(n) + " read (as " + used.toUpperCase() + ")",
  noteSkipped: (n: number): string =>
    blocks(n) + " had a time line that could not be read and was left out.",
  noteLoose: (n: number): string =>
    blocks(n) + " of text had no time line and was left out. A blank line inside a subtitle can cause this.",
  noteDropped: (n: number): string =>
    n === 1
      ? "1 line ended before 0:00 after moving and was left out."
      : String(n) + " lines ended before 0:00 after moving and was left out.",
  noteClamped: (n: number): string =>
    n === 1
      ? "1 line started before 0:00 and now starts at 0:00."
      : String(n) + " lines started before 0:00 and now start at 0:00.",
  reasons: {
    toolong: "This text is longer than 1,000,000 characters. Split it into smaller files.",
    shift: "The seconds box does not contain a usable number. Type something like 2, -1.5 or 0.",
    nocues:
      "No subtitle lines were found. Subtitles need time lines like 00:00:01,000 --> 00:00:03,500.",
    alldropped: "Every line would start before 0:00 with this shift. Try a smaller number.",
  },
  crash:
    "Something went wrong while converting. Your text is still there. Tap Reset, or reload the page and try again.",
  tooBig: (name: string): string => name + " is bigger than 2 MB, so it is not a normal subtitle file.",
  readFail: (name: string): string =>
    "Could not read " + name + ". Tap Refresh, then pick the file again.",
  pasteEmpty: "The clipboard is empty.",
  pasteFail: "Paste was blocked. Press and hold in the box, then choose Paste.",
  copied: "Copied.",
  copyFail: "Copy was blocked. Press and hold the result box, then choose Select all and Copy.",
  exampleLoaded: "Example loaded.",
  resetDone: "Everything was reset.",
  undone: "Undone.",
  zipNone: "There is no converted file to put in a ZIP.",
  zipDone: (n: number): string => "ZIP saved with " + String(n) + (n === 1 ? " file." : " files."),
  zipFail: "The ZIP could not be made. Try fewer files.",
  refresh: "Refresh page",
  headIdle: "Add subtitles to convert",
  headOne: (n: number, out: string): string => lines(n) + " ready as " + out,
  headMany: (ok: number, total: number, out: string): string =>
    String(ok) + " of " + String(total) + " files ready as " + out,
  headError: "Something went wrong",
  limitsTitle: "What this tool can do, and its limits",
  limits: [
    "It converts SRT, WebVTT (VTT) and SBV text, and can save plain text with the times removed.",
    "It can move every line earlier or later, and stretch times for common frame rate mismatches.",
    "Formatting tags are kept unless you turn on Remove formatting tags. Plain text always drops them.",
    "VTT position and style settings, cue names and notes are not carried over. Lines are sorted by start time and numbered again for SRT.",
    "It does not read ASS, SSA or image-based subtitles, and it cannot pull subtitles out of an MP4 or MKV video.",
    "It does not transcribe speech and does not translate.",
    "Output is always UTF-8. WebVTT players may expect special characters written as codes, and this tool does not rewrite them.",
    "It cannot see your video, so check the timing in your player after converting.",
    "Limits: 1,000,000 characters per text, 2 MB per file, 40 files at once.",
  ],
  privacy: "Your subtitles are converted on this device. Nothing is uploaded.",
};

function T_detected(k: string): string {
  return "Looks like " + k.toUpperCase() + " subtitles.";
}
