/* All user-facing text for the signature maker lives here. */

export const T = {
  tabsLabel: "How do you want to make it?",
  tabNames: { draw: "Draw", type: "Type" } as Record<string, string>,
  loadExample: "Load example",

  drawTitle: "Draw your signature",
  padHint:
    "Sign above the dotted line with a finger, stylus or mouse. The page will not scroll while you touch the white box, so scroll by touching outside it.",
  padAria: "Signature drawing area",
  undo: "Undo",
  redo: "Redo",
  clearDrawing: "Clear drawing",
  colorLabel: "Ink colour",
  penLabel: "Pen thickness",
  colorNames: { black: "Black", blue: "Blue", navy: "Navy", red: "Dark red" } as Record<string, string>,
  penNames: { thin: "Thin", medium: "Medium", bold: "Bold" } as Record<string, string>,

  typeTitle: "Type your signature",
  typeLabel: "Your name",
  typePlaceholder: "For example: Alex Morgan",
  styleLabel: "Lettering style",
  styleNames: {
    script: "Script",
    boldscript: "Bold script",
    classic: "Classic",
    modern: "Modern",
  } as Record<string, string>,
  styleNote:
    "Lettering uses fonts already on your device, so the same style can look different on another phone or computer.",

  resultTitle: "Your signature",
  emptyDraw: "Nothing drawn yet. Draw in the white box above or tap Load example.",
  emptyType: "Type your name above and it appears here.",
  previewAria: "Preview of the finished signature image",
  previewLabel: "Preview background (preview only, not saved in the file)",
  bgNames: { checker: "Checkerboard", white: "White", dark: "Dark" } as Record<string, string>,
  sizeLine: (w: number, h: number, mode: string) => w + " \u00d7 " + h + " px, " + mode,
  downloadSvg: "Download SVG",
  svgNote: "SVG stays sharp at any size. It is only available for drawn signatures.",

  optionsTitle: "File options",
  formatLabel: "File type",
  modeNames: {
    "png-transparent": "PNG, transparent",
    "png-white": "PNG, white background",
    "jpg-white": "JPG, white background",
  } as Record<string, string>,
  widthLabel: "Width of the file",
  widthName: (w: number) => w + " px",
  trimLabel: "Cut away the empty space around the signature",
  trimHint: "Off keeps the full drawing box, which is always 5 : 2 wide.",

  backupTitle: "Keep or move your signature",
  keepLabel: "Remember my drawing in this browser",
  keepHint:
    "Off by default. When on, your drawn lines are stored in this browser only and are never uploaded. Typed text and options are always remembered.",
  savedAt: (t: string) => "Options saved in this browser at " + t + ".",
  notSavedYet: "Options are saved in this browser a moment after you change them.",
  saveFailed:
    "This browser would not save your options (private mode or full storage). Use Save backup file to keep your drawing.",
  backupBtn: "Save backup file",
  restoreBtn: "Open backup file",
  backupHint:
    "A backup file lets you move a drawn signature to another phone. It is plain text on your device, so keep it private.",
  reading: "Reading the file...",

  limitsTitle: "What this tool can do, and its limits",
  limits: [
    "It makes a picture of a signature. A picture is not a certified electronic or digital signature, and whether a form, employer, bank or court accepts it depends on their rules. This page is not legal advice.",
    "Drawn lines have one thickness, so the result is neat but does not copy the speed and pressure of a real pen.",
    "Typed lettering uses fonts that already exist on your device. They are not downloaded, so another device may show a different look.",
    "Transparent PNG shows a checkerboard in the preview only. Many apps show transparent areas as white or as the page colour. JPG cannot be transparent.",
    "Copy image and Share depend on your browser. Download always works.",
    "Your options are kept in this browser storage, which the browser or incognito mode can clear. Save a backup file if the drawing matters.",
    "It does not place the signature on a PDF. Insert the downloaded picture in your document or PDF editor.",
    "Making a signature from a photo of paper is not included.",
  ],
  howTitle: "Using your signature file",
  howSteps: [
    "Draw or type, then choose Transparent PNG if you want to place it over a document.",
    "Press Download, then insert the picture in your document, email or PDF editor.",
    "Resize it there. A wider file gives a sharper result when you make it bigger.",
  ],
  privacy:
    "Private by design: your signature is made in this page on your device and is not uploaded. Nothing is sent anywhere.",

  download: "Download",
  copyImage: "Copy image",
  share: "Share",
  reset: "Reset",
  resetArmed: "Tap again to reset",
  refresh: "Refresh page",

  barEmpty: "Draw or type a signature to begin",
  barReady: (w: number, h: number, mode: string) => "Ready: " + w + " \u00d7 " + h + " px, " + mode,
  barFailed: "Could not build the image",

  exampleLoaded: "Example loaded. You can undo it or draw over it.",
  cleared: "Drawing cleared. Undo brings it back.",
  limitReached: "The drawing is full. Undo a line or clear the drawing to add more.",
  nothingToExport: "Add a signature first.",
  copied: "Image copied. Paste it into a document or chat.",
  errCopyImage: "This browser could not copy the image. Use Download instead.",
  downloaded: (name: string) => "Saved " + name + " to your downloads.",
  errDownload: "The file could not be created. Refresh the page and try again.",
  errShare: "This browser cannot share the image. Use Download instead.",
  backupSaved: "Backup file saved as signature-backup.json.",
  errBackup: "The backup file could not be created. Try again.",
  restored: "Backup opened. Undo brings back your previous drawing.",
  restoreErrors: {
    notJson: "That file is not readable text. Pick the signature-backup.json file.",
    notBackup: "That file is not a ToolGlobe signature backup. Nothing was changed.",
    tooBig: "That file is too big to be a signature backup. Nothing was changed.",
  } as Record<string, string>,
  errRestore: "That file could not be opened. Nothing was changed.",
  errRead: "Your browser could not read that file.",
  errReadHelp:
    "Android sometimes blocks a picked file after the page has been idle. Refresh the page, then pick the file again.",
  tapAgain: "Tap Reset again within 5 seconds to clear everything, including saved options.",
  resetDone: "Everything was cleared.",
};
