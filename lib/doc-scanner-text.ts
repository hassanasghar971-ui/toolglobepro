/* All user-facing text for the document scanner. */

const filters: Record<string, { label: string; hint: string }> = {
  original: {
    label: "Original colours",
    hint: "Only straightens the page. Colours and shadows stay as photographed.",
  },
  boost: {
    label: "Clear colour",
    hint: "Whitens the paper and deepens the ink. Keeps colours.",
  },
  grey: {
    label: "Grey",
    hint: "Clear grey-scale. A good default for forms and letters.",
  },
  bw: {
    label: "Black and white",
    hint: "Black ink on white paper. Smallest file for pages of text.",
  },
};

const pageSizes: Record<string, { label: string; hint: string }> = {
  fit: { label: "Same shape as the scan", hint: "No white margins. The page matches your photo." },
  a4: { label: "A4", hint: "Scan centred on an A4 page with a thin margin." },
  letter: { label: "US Letter", hint: "Scan centred on a Letter page with a thin margin." },
};

const qualities: Record<string, { label: string; hint: string }> = {
  small: { label: "Small file", hint: "Up to 1000 px on the long side. Good for sending by chat." },
  normal: { label: "Normal", hint: "Up to 1400 px on the long side. Good for reading." },
  sharp: { label: "Sharp", hint: "Up to 2000 px on the long side. Bigger file." },
};

const cornerNames: Record<string, string> = {
  tl: "Top left",
  tr: "Top right",
  br: "Bottom right",
  bl: "Bottom left",
};

export const T = {
  privacy:
    "Your photos stay on this phone. Nothing is uploaded, and the photos are not saved. Only your option choices are remembered in this browser.",
  photosTitle: "1. Add photos of your pages",
  loadExample: "Load example",
  addPhotos: "Add photos",
  takePhoto: "Take photo",
  emptyHint:
    "Add one or more photos of paper pages, or press Load example to see how it works. Photograph the page flat on a table with good light.",
  pagesLabel: "Pages",
  pageChip: (n: number, name: string) => "Page " + n + ": " + (name.length > 14 ? name.slice(0, 14) + "\u2026" : name),
  moveEarlier: "Move earlier",
  moveLater: "Move later",
  rotateLeft: "Rotate left",
  rotateRight: "Rotate right",
  removePage: "Remove page",
  tapAgain: "Tap again to confirm",
  reset: "Reset",
  editTitle: (n: number, total: number) => "Page " + n + " of " + total,
  tabsLabel: "Steps",
  tabs: { corners: "1 Corners", clean: "2 Clean-up", save: "3 Save" } as Record<string, string>,
  cornersHelp:
    "Drag each white dot onto a corner of the paper. To scroll the screen, swipe on the space around the picture. Prefer buttons? Choose a corner below and nudge it.",
  cornerCanvasLabel: "Your photo with four corner dots. Use the corner buttons below if you cannot drag.",
  cornerNames,
  pickCorner: "Corner to move",
  nudgeTitle: "Nudge the chosen corner",
  fine: "Small steps",
  coarse: "Big steps",
  left: "\u2190 Left",
  right: "Right \u2192",
  up: "\u2191 Up",
  down: "Down \u2193",
  resetCorners: "Reset corners",
  wholePhoto: "Use whole photo",
  cornerProblem: (code: string) => {
    if (code === "short") return "Two corners are too close together. Drag them further apart.";
    if (code === "shape") return "The corners cross over or fold. Keep them in order: top left, top right, bottom right, bottom left.";
    return "These corners cannot make a page. Press Reset corners.";
  },
  outInfo: (w: number, h: number, scaled: boolean) =>
    "Straightened page: about " + w + " \u00d7 " + h + " px" + (scaled ? " (reduced to fit the quality you chose)." : "."),
  cleanHelp: "Pick how the page should look. The preview below shows the straightened page.",
  filtersTitle: "Look",
  filters,
  sensLabel: (v: number) => "Ink strength: " + v,
  sensHint: "Higher keeps only the darkest ink. Lower keeps faint pencil and light print.",
  previewTitle: "Preview",
  previewWorking: "Updating the preview\u2026",
  previewBlocked: "Fix the corners first (step 1) to see the preview.",
  previewFail: "The preview could not be made. Go back to step 1 and check the corners.",
  saveTitle: "Page and file options",
  pageSizeTitle: "Page size",
  pageSizes,
  qualityTitle: "File size",
  qualities,
  summaryTitle: "Pages in the file",
  summaryLine: (i: number, w: number, h: number) => "Page " + i + ": " + w + " \u00d7 " + h + " px",
  makePdf: (n: number) => "Make PDF (" + n + (n === 1 ? " page)" : " pages)"),
  makeJpg: "Make JPG of this page",
  resultTitle: "Your files are ready",
  savePdf: (size: string) => "Save PDF (" + size + ")",
  saveJpg: (size: string) => "Save JPG (" + size + ")",
  share: "Share",
  headlineEmpty: "Add a photo to begin",
  headlinePages: (n: number, i: number) => (n === 1 ? "1 page ready" : n + " pages, editing page " + i),
  headlineMade: "Files ready to save",
  working: (i: number, n: number) => "Making page " + i + " of " + n + "\u2026",
  opening: (name: string) => "Opening " + name + "\u2026",
  addedNotice: (n: number) => (n === 1 ? "1 page added." : n + " pages added."),
  fileFail: (name: string, code: string) =>
    code === "pixels"
      ? name + " is too large to open on a phone. Take a normal photo instead."
      : name + " could not be opened. Use a JPG or PNG photo, then try again.",
  tooBig: (name: string) => name + " is over 25 MB and was skipped.",
  skipped: (n: number) => n + " photo(s) were skipped because the limit is 10 pages.",
  noRoom: "You already have 10 pages. Remove one first.",
  fixCorners: (n: number) => "Page " + n + " has corners that do not make a page. Fix them in step 1, then press Make again.",
  pdfDone: (n: number, size: string) => "PDF made: " + n + (n === 1 ? " page, " : " pages, ") + size + ".",
  jpgDone: (size: string) => "JPG made: " + size + ".",
  shareNo: "Sharing is not available here. Use Save instead.",
  errMake:
    "The file could not be made. What to do: choose Small file in step 3, or remove a page, then press Make again. If it keeps failing, press Refresh page.",
  errAdd: "Something went wrong while adding. What to do: press Refresh page and add the photos again.",
  refresh: "Refresh page",
  savedAt: (t: string) => "Options saved in this browser at " + t,
  exampleName: "example",
  exampleAdded: "Example added. The dots already sit on the page corners. Open step 2 to see it straightened.",
  resetDone: "Everything was cleared. Your options are kept.",
  removed: "Page removed.",
  limitsTitle: "What this tool can do, and its limits",
  limits: [
    "You place the four corners yourself. There is no automatic edge finding.",
    "The PDF holds pictures of pages. The text cannot be selected or searched, because nothing reads the letters.",
    "Photos are reduced to at most 2000 px on the long side. That suits reading and sharing, not print-quality archives.",
    "Black and white suits text pages. Photographs and large dark areas can turn out patchy.",
    "Up to 10 pages and 25 MB per photo. Some formats, such as HEIC, may not open in your browser.",
    "Pages are not saved. If you close the tab, add the photos again. Only your option choices are remembered.",
    "This is not a certified copy. Check what the office asking for the document accepts.",
  ],
};
