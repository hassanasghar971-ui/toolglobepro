// File path: lib/file-type-checker-text.ts (verify exact path in your repo)
/* All user-facing strings for the File Type Checker. */

function plural(n: number, one: string, many: string): string {
  return n === 1 ? one : many;
}

export const T = {
  title: "File Type Checker",
  tabsLabel: "How to check",
  tabFiles: "Check files",
  tabHex: "Paste hex bytes",
  filesTitle: "Your files",
  hexTitle: "Your bytes",
  loadExample: "Load example",
  pickFiles: "Choose files",
  pickHint:
    "Pick one file or many, or drop them here. Only the first and last 64 KB of each file are read, in this browser. Nothing is uploaded.",
  hexHint:
    "Paste the first bytes of a file as hex, for example 89 50 4E 47. Paste only the bytes, without an offset column.",
  hexLabel: "Hex bytes",
  hexPlaceholder: "89 50 4E 47 0D 0A 1A 0A",
  nameLabel: "File name (optional)",
  namePlaceholder: "photo.jpg",
  nameHint: "Add the name to compare it with the content.",
  paste: "Paste",
  clear: "Clear",
  pasteFailed: "Paste is blocked here. Long-press inside the box and choose Paste.",
  hexTrimmed: "The box holds at most 200,000 characters. The rest was cut off.",
  hexCut: "Only the first 65,536 bytes are used.",
  hexOdd: "The last half byte (one hex digit) was ignored.",
  hexBytes: (n: number): string => n + " " + plural(n, "byte", "bytes") + " read.",
  resultsTitle: "Results",
  noFiles: "No files yet. Choose files, or tap Load example to see how results look.",
  noHex: "Nothing to check yet. Paste some hex bytes, or tap Load example.",
  noName: "(no name)",
  noneMatch: "No files need a look in this list.",
  filterChip: (n: number): string => "Only files that need a look (" + n + ")",
  looksLike: "Looks like:",
  nameEnds: "Name ends in:",
  noEnding: "nothing",
  sizeLabel: "Size:",
  firstBytes: "First bytes:",
  copy: "Copy",
  copyReport: "Copy report",
  downloadCsv: "Download CSV",
  undo: "Undo",
  reset: "Reset",
  tapAgain: "Tap again to clear",
  resetDone: "Cleared.",
  undone: "Undone.",
  refresh: "Refresh page",
  copied: "Copied.",
  copyFailed: "Copy failed. Select the text and copy it by hand.",
  reportCopied: "Report copied.",
  nothingToCopy: "There is nothing to copy yet.",
  downloaded: "File saved to your downloads.",
  exampleLoaded: "Example loaded.",
  checking: (done: number, total: number): string => "Checking file " + done + " of " + total + "...",
  checkedMsg: (n: number): string => n + " " + plural(n, "file", "files") + " checked.",
  skippedMsg: (n: number): string =>
    "One list holds 300 files. " + n + " " + plural(n, "file was", "files were") + " left out.",
  failedMsg: (n: number): string =>
    n +
    " " +
    plural(n, "file", "files") +
    " could not be read. Pick " +
    plural(n, "it", "them") +
    " again. If it keeps failing, tap Refresh page and try once more.",
  barEmpty: "Choose files to check their real type",
  barEmptyHex: "Paste hex bytes to check them",
  barSummary: (total: number, c0: number, c1: number, c2: number, c3: number): string =>
    total +
    " " +
    plural(total, "file", "files") +
    ": " +
    c0 +
    " OK, " +
    c1 +
    " " +
    plural(c1, "note", "notes") +
    ", " +
    c2 +
    " to check, " +
    c3 +
    " " +
    plural(c3, "warning", "warnings"),
  barOne: (label: string, level: string): string => label + ": " + level,
  savedAt: (time: string): string => "Saved in this browser at " + time,
  saveFailed: "Could not save settings in this browser.",
  levels: ["OK", "Note", "Check", "Warning"],
  csvHead: ["File", "Size in bytes", "Looks like", "Type", "Level", "Name ending", "What we found", "Notes"],
  reportTitle: "File type report",
  reportNotes: "Notes:",
  statusText: (status: string, label: string, ext: string): string => {
    if (status === "partialzip")
      return "These bytes are a ZIP header, which is how ." + ext + " files begin. Check the whole file to confirm the exact format.";
    if (status === "match") return "The name ends in ." + ext + " and the content really is " + label + ".";
    if (status === "noext") return "The name has no ending, so there is nothing to compare. The content looks like " + label + ".";
    if (status === "otherext")
      return "This tool does not know the ending ." + ext + ". The content looks like " + label + ".";
    if (status === "samegroup")
      return (
        "The name says ." +
        ext +
        ", but the content is " +
        label +
        ". Both are the same kind of file, yet some apps refuse it until it is saved in the right format."
      );
    if (status === "different")
      return "The name says ." + ext + ", but the content looks like " + label + ", which is a different kind of file.";
    if (status === "disguised")
      return (
        "The name says ." +
        ext +
        ", but the content is " +
        label +
        ", a program. Do not open it unless you know exactly where it came from."
      );
    if (status === "unknown")
      return "No known signature found. It may be a format this tool does not list, a plain data file, or a damaged file.";
    if (status === "empty") return "The file is empty (0 bytes).";
    if (status === "unreadable") return "This file could not be read. Pick it again, or tap Refresh page.";
    return "";
  },
  noteText: (code: string): string => {
    if (code === "double")
      return "The name has a double ending. It starts like a document or picture but really ends in a program type. This is a common trick.";
    if (code === "bidi")
      return "The name contains a hidden text-direction character. It can make the real ending look different.";
    if (code === "macro")
      return "This Office file holds a macro project. Macros can run code, so open it only if you trust the sender and expect macros.";
    if (code === "privkey") return "This file contains a private key marker. Never share it.";
    if (code === "junk")
      return "The PDF header does not start at the first byte. Some readers reject such files.";
    if (code === "program") return "Program files can run code. Open it only if you trust where it came from.";
    if (code === "utf16") return "The text is saved as UTF-16. Some tools expect UTF-8.";
    return "";
  },
  limitsTitle: "What this tool can do, and its limits",
  limits: [
    "It reads the first and last 64 KB of a file and compares them with known file signatures. It never changes your file.",
    "A matching signature does not prove a file is safe. This is not a virus scanner, and a file can be broken or harmful inside.",
    "Some formats look alike inside. Word, Excel and PowerPoint files, Android apps and Java files are all ZIP containers, so the tool looks at the names inside to tell them apart. Unusual files can be named wrongly.",
    "Plain text is recognised by its look (JSON, CSV, HTML and so on). A short text file can be read as a different kind than you meant.",
    "Formats this tool does not list show as Unknown format. That does not mean the file is bad.",
    "M4A audio and MP4 video share one container, so an .m4a name is accepted for a general MP4 header.",
    "Your files stay in this browser. Only the page settings are saved, never file names or content.",
  ],
  knownTitle: "Formats it knows",
  kinds: {
    png: "PNG image",
    jpg: "JPEG image",
    gif: "GIF image",
    webp: "WebP image",
    bmp: "BMP image",
    ico: "Icon file",
    tiff: "TIFF image",
    psd: "Photoshop file",
    heic: "HEIC photo",
    avif: "AVIF image",
    jxl: "JPEG XL image",
    svg: "SVG image",
    mp3: "MP3 audio",
    aac: "AAC audio",
    wav: "WAV audio",
    flac: "FLAC audio",
    ogg: "Ogg audio",
    m4a: "M4A audio",
    midi: "MIDI music",
    mp4: "MP4 video",
    mov: "QuickTime video",
    gp3: "3GP video",
    webm: "WebM video",
    mkv: "Matroska video",
    avi: "AVI video",
    pdf: "PDF document",
    docx: "Word document (DOCX)",
    xlsx: "Excel workbook (XLSX)",
    pptx: "PowerPoint file (PPTX)",
    odf: "OpenDocument file",
    epub: "EPUB book",
    rtf: "Rich Text document",
    ole: "Older Microsoft Office file",
    zip: "ZIP archive",
    rar: "RAR archive",
    sevenz: "7-Zip archive",
    gzip: "Gzip archive",
    bzip2: "Bzip2 archive",
    xz: "XZ archive",
    zstd: "Zstandard archive",
    tar: "TAR archive",
    cab: "CAB archive",
    iso: "Disc image (ISO)",
    jar: "Java program (JAR)",
    apk: "Android app (APK)",
    exe: "Windows program (EXE)",
    dll: "Windows library (DLL)",
    elf: "Linux program (ELF)",
    macho: "Mac program (Mach-O)",
    class: "Java class file",
    dex: "Android code (DEX)",
    lnk: "Windows shortcut (LNK)",
    shell: "Script starting with #!",
    bat: "Windows batch script",
    php: "PHP script",
    txt: "Plain text",
    json: "JSON data",
    xml: "XML data",
    html: "HTML page",
    csv: "CSV table",
    tsv: "Tab-separated table",
    pem: "PEM text (key or certificate)",
    vcf: "vCard contact",
    ics: "Calendar file (ICS)",
    srt: "SRT subtitles",
    vtt: "WebVTT subtitles",
    sqlite: "SQLite database",
    wasm: "WebAssembly module",
    woff: "WOFF font",
    woff2: "WOFF2 font",
    ttf: "TrueType font",
    otf: "OpenType font",
    ttc: "Font collection",
    empty: "Empty file",
    unknown: "Unknown format",
  } as Record<string, string>,
};
