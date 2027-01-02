// File path: lib/document-metadata-text.ts (verify exact path in your repo)
/* All user-facing text for the Document Metadata Remover. */

function plural(n: number, one: string, many: string): string {
  return n === 1 ? one : many;
}

export const T = {
  inputTitle: "Your files",
  choose: "Choose files",
  chooseHint: "Word, Excel, PowerPoint and OpenDocument files. Up to 25 files, 50 MB each. Nothing leaves your device.",
  loadExample: "Load example",
  optionsTitle: "What to remove",
  optionsHint: "Tick what you want gone from the cleaned copy. Your original file is never changed.",
  tickAll: "Tick all",
  namesOnly: "Names only",
  resultsTitle: "Files",
  noFiles: "No files yet. Tap Choose files, or Load example to see how it works.",
  groups: {
    names: { title: "Names", hint: "Author, last saved by, manager and company." },
    about: { title: "Title and description", hint: "Title, subject, keywords, comments field, category and status." },
    dates: { title: "Dates and editing time", hint: "Created, saved and printed dates, revision count, minutes spent editing, and the file's inside timestamps." },
    software: { title: "Program and template", hint: "Which program and version made the file, the template name and any link base." },
    custom: { title: "Custom properties", hint: "Extra labelled fields some companies add, such as project codes or sensitivity labels." },
    preview: { title: "Preview picture", hint: "The small picture stored inside the file that shows the first page." },
  } as Record<string, { title: string; hint: string }>,
  fields: {
    creator: "Author",
    lastModifiedBy: "Last saved by",
    manager: "Manager",
    company: "Company",
    title: "Title",
    subject: "Subject",
    keywords: "Keywords",
    description: "Comments field",
    category: "Category",
    contentStatus: "Status",
    created: "Created",
    modified: "Last saved",
    lastPrinted: "Last printed",
    revision: "Revision number",
    totalTime: "Editing time (minutes)",
    application: "Program",
    appVersion: "Program version",
    template: "Template",
    hyperlinkBase: "Link base",
    initialCreator: "First author",
    odfCreator: "Last saved by",
    printedBy: "Printed by",
    odfDate: "Last saved",
    editingDuration: "Editing time",
    editingCycles: "Times saved",
    generator: "Program",
    custom: "Custom properties",
    preview: "Preview picture",
  } as Record<string, string>,
  kinds: {
    docx: "Word document",
    xlsx: "Excel workbook",
    pptx: "PowerPoint presentation",
    office: "Office file",
    odt: "OpenDocument text",
    ods: "OpenDocument spreadsheet",
    odp: "OpenDocument presentation",
    odf: "OpenDocument file",
  } as Record<string, string>,
  problems: {
    empty: "This file is empty (0 bytes), so there is nothing to read.",
    legacy:
      "This is an old-style .doc, .xls or .ppt file, or a password-protected Office file. Those use a different format that this tool cannot open. In the program, use Save As to make a .docx, .xlsx or .pptx copy, then add that copy here.",
    pdf: "This is a PDF. This tool only works on Word, Excel, PowerPoint and OpenDocument files.",
    notzip: "This does not look like a Word, Excel, PowerPoint or OpenDocument file. If you renamed it by hand, the name may not match what is inside.",
    badzip: "The file looks damaged or cut short. Try copying it again from where it came from, or open it in its program and save a new copy.",
    zip64: "This file uses a very large ZIP layout that this tool does not support. Save a smaller copy from the program and try again.",
    encrypted: "This file is protected with a password. Remove the password in its program first, then add it again.",
    notoffice: "This ZIP file, but not a Word, Excel, PowerPoint or OpenDocument document.",
    toobig: "This file is bigger than 50 MB. Save a smaller copy and try again.",
    inflate: "A part inside the file could not be unpacked. The file may be damaged, or this browser cannot unpack it. Try again in a current Chrome.",
    read: "Your browser did not let the page read this file. Tap Refresh page and pick the file again.",
    failed: "Something unexpected went wrong with this file. Try it once more. If it keeps failing, open it in its program and save a new copy.",
  } as Record<string, string>,
  present: "(present)",
  willGo: "will be removed",
  willStay: "will stay",
  foundTitle: (n: number) => "Found in this file (" + n + ")",
  nothingFound: "No personal details found in the standard properties.",
  alsoInside: "Also inside, not cleaned by this tool",
  signedWarn: "This file has a digital signature. Cleaning it will break the signature.",
  extraText: (code: string, n: number): string => {
    if (code === "comments") return "Comments are present. They carry the names of the people who wrote them.";
    if (code === "revisions") return "Change history from a shared workbook, which can name the people who edited it.";
    if (code === "people") return "A list of people who worked on the file.";
    if (code === "externalLinks") return "Links to other files, which can show folder names and paths.";
    if (code === "embedded") return n + plural(n, " embedded object", " embedded objects") + " (a file stored inside the file).";
    if (code === "printer") return "Printer settings, which can name a printer or a computer.";
    if (code === "customXml") return "Extra data parts added by other programs.";
    if (code === "media") return n + plural(n, " picture", " pictures") + ". Each picture keeps any details of its own.";
    if (code === "macros") return "Macro code (vbaProject.bin).";
    if (code === "tracked") return n + plural(n, " tracked change", " tracked changes") + ". Deleted and added text with the editor's name stays in the file.";
    if (code === "hidden") return "Hidden text found (" + n + "). It is still in the file.";
    return code;
  },
  doneTitle: "Cleaned copy",
  removedLine: (n: number) => n + plural(n, " detail removed", " details removed"),
  leftTitle: "Still in the file (you chose to keep it, or it was not in a standard place)",
  leftNone: "Nothing left in the standard properties.",
  download: "Download",
  remove: "Remove",
  removeFile: (name: string) => "Remove " + name + " from the list",
  statusReady: "Ready to clean",
  statusDone: "Cleaned",
  statusFailed: "Cannot use",
  refresh: "Refresh page",
  clean: "Clean files",
  cleanN: (n: number) => "Clean " + n + plural(n, " file", " files"),
  downloadZip: "Download ZIP",
  copyReport: "Copy report",
  undo: "Undo",
  reset: "Reset",
  resetArmed: "Tap again to clear",
  headlineEmpty: "No files yet",
  headline: (total: number, ready: number, done: number, failed: number, removed: number): string => {
    if (done > 0) return done + " of " + total + plural(total, " file", " files") + " cleaned, " + removed + plural(removed, " detail", " details") + " removed";
    return total + plural(total, " file", " files") + " added: " + ready + " ready, " + failed + " cannot be used";
  },
  added: (n: number, skipped: number) =>
    n + plural(n, " file", " files") + " added." + (skipped > 0 ? " " + skipped + " skipped (25 files or 150 MB in total is the limit)." : ""),
  cleanedNotice: (ok: number, err: number, removed: number) =>
    ok + plural(ok, " file", " files") + " cleaned, " + removed + plural(removed, " detail", " details") + " removed." + (err > 0 ? " " + err + " could not be cleaned. See the red cards." : ""),
  nothingToClean: "There is no usable file to clean. Add a Word, Excel or PowerPoint file first.",
  nothingTicked: "Nothing is ticked in What to remove. Tick at least one box.",
  optionsChanged: "Options changed. Tap Clean files again to make new copies.",
  lostBytes: "The page lost this file from memory. Remove it and add it again.",
  cleanFailed: "Cleaning stopped with an error. Try again. If it repeats, remove the file and add it again.",
  zipSaved: (n: number) => "ZIP with " + n + plural(n, " file", " files") + " saved.",
  saveFailed: "Your browser did not allow the download. Try again, or tap Refresh page.",
  nothingDone: "Clean the files first, then download.",
  copied: "Report copied.",
  copyFailed: "Copy did not work in your browser. Select the text on the cards instead.",
  removedNotice: (name: string) => name + " removed. Tap Undo to bring it back.",
  undone: "File restored.",
  resetDone: "All files cleared from this page.",
  savedAt: (t: string) => "Settings saved in this browser at " + t,
  readFailedHelp: "Some files could not be read from your device.",
  can: [
    "Shows the author, last editor, company, dates, editing time, program and custom fields stored in the file.",
    "Removes the ones you tick and gives you a cleaned copy to download.",
    "Handles up to 25 files at once and can save the cleaned copies in one ZIP.",
    "Works in your browser. Nothing is uploaded.",
  ],
  limitsTitle: "What this tool can do, and its limits",
  limits: [
    "Works with .docx, .xlsx, .pptx and OpenDocument files (.odt, .ods, .odp). Old .doc, .xls and .ppt files, password-protected files and PDFs cannot be opened.",
    "It cleans the properties of a file, not its content. Text, comments, tracked changes, hidden text, headers, footers and pictures stay. The card tells you when comments or tracked changes are present.",
    "Pictures inside a file keep any details of their own.",
    "A digitally signed file loses its signature when it is changed.",
    "Small editing-session codes that Word writes inside the text are not removed. A program may also add its own details again the next time someone saves the file.",
    "It looks only in the places where these programs normally keep details. A file made by an unusual program may keep details elsewhere. The Still in the file list shows what is left in those places.",
    "Your original file is never changed. A cleaned copy is saved with -clean added to its name. Open the copy in your usual app before you send it.",
  ],
  reportHead: "Document metadata report",
  reportFound: "Found",
  reportLeft: "Still inside after cleaning",
  reportNone: "nothing",
  reportCannot: "Cannot use",
};
