/* Every user-facing string for the image to PDF tool lives here. */

function bytes(n: number): string {
  if (n < 1024) return String(n) + " B";
  if (n < 1048576) return (n / 1024).toFixed(0) + " KB";
  return (n / 1048576).toFixed(1) + " MB";
}

export const T = {
  lead: "Add photos or scans, put them in order, and get one PDF, or one PDF per image in a ZIP.",
  tabsLabel: "Tool sections",
  tabs: { images: "Images", setup: "Page setup" },

  imagesTitle: "Your images",
  imagesHint: "Add as many pictures as you like. Page 1 is the first one in the list. Use Up and Down to change the order.",
  loadExample: "Load example",
  addImages: "Add images",
  takePhoto: "Take photo",
  sortName: "Sort by name",
  removeAll: "Remove all",
  emptyList: "No images yet. Press Add images, or Load example to see a finished PDF at once.",

  pageTag: (n: number): string => "Page " + String(n),
  itemMeta: (w: number, h: number, size: number): string => String(w) + " \u00d7 " + String(h) + " px, " + bytes(size),
  btn: { up: "Up", down: "Down", rotate: "Rotate", remove: "Remove" },
  aria: {
    up: (name: string): string => "Move " + name + " up",
    down: (name: string): string => "Move " + name + " down",
    rotate: (name: string): string => "Rotate " + name + " by 90 degrees",
    remove: (name: string): string => "Remove " + name,
  },

  skippedTitle: "Some files were not added",

  outputTitle: "Make the PDF",
  outputLabel: "What to make",
  outputs: { one: "One PDF with all images", each: "A separate PDF for each image (ZIP)" },
  outputHint: {
    one: "All images become pages of one PDF, in the order shown above.",
    each: "Every image gets its own one-page PDF. All of them come in a single ZIP file.",
  },
  fileNameLabel: "File name",
  fileNameHint: "The extension is added for you.",
  createPdf: "Create PDF",
  createZip: "Create ZIP of PDFs",
  cancel: "Cancel",
  adding: (i: number, n: number): string => "Reading image " + String(i) + " of " + String(n) + "...",
  creating: (i: number, n: number): string => "Making page " + String(i) + " of " + String(n) + "...",

  resultTitle: "Your file is ready",
  resultMeta: (kind: string, pages: number, size: number): string =>
    (kind === "zip" ? String(pages) + " PDF files in a ZIP, " : String(pages) + (pages === 1 ? " page, " : " pages, ")) +
    bytes(size),
  download: "Download",
  shareFile: "Share file",
  resultHint: "The file is built in your browser. Changing the list or the settings clears it, so create it again.",

  setupTitle: "Page setup",
  sizeLabel: "Page size",
  sizes: { a4: "A4", letter: "US Letter", fit: "Fit to image" },
  sizeHint: "A4 and Letter fit each picture inside the page. Fit to image makes each page exactly as big as its picture.",
  orientLabel: "Page direction",
  orients: { auto: "Automatic", portrait: "Portrait", landscape: "Landscape" },
  orientFit: "Fit to image ignores the page direction, because every page already matches its picture.",
  orientHint: "Automatic gives wide pictures a landscape page and tall pictures a portrait page.",
  marginLabel: "Margin",
  margins: { none: "None", small: "Small", medium: "Medium" },
  sideLabel: "Image size inside the PDF",
  sides: { "1600": "Small (1600 px)", "2480": "Standard (2480 px)", "4000": "Large (4000 px)" },
  sideHint: "Pictures bigger than this are scaled down. Smaller pictures are never enlarged. Smaller means a smaller file.",
  qualityLabel: "Picture quality",
  qualities: { "60": "Smaller file", "80": "Balanced", "92": "Best quality" },
  qualityHint: "Every picture is saved as a JPEG inside the PDF. Higher quality makes a bigger file.",

  barNone: "No images yet",
  barHeadline: (n: number): string => String(n) + (n === 1 ? " image" : " images") + " ready",
  barResult: (name: string, size: string): string => name + ", " + size,
  undo: "Undo",
  reset: "Reset",
  resetArmed: "Tap again to reset",

  sizeText: bytes,

  n: {
    added: (n: number): string => (n === 1 ? "1 image added." : String(n) + " images added."),
    exampleDone: "Example loaded and the PDF is ready below.",
    undone: "Undone.",
    resetDone: "Everything was reset.",
    downloaded: "File downloaded.",
    cancelled: "Cancelled. Nothing was created.",
    ready: (name: string): string => name + " is ready. Press Download.",
    shareNo: "This browser cannot share files. Use Download instead.",
    removedAll: "All images removed. Undo brings them back.",
    sorted: "Sorted by file name.",
  },
  err: {
    noImages: "Add at least one image first.",
    createFail: (name: string): string =>
      "Something went wrong while making " +
      name +
      ". Try fewer images, or choose Small under Image size in Page setup, then press Create again.",
    exampleFail: "The example could not be made in this browser. Add your own images instead.",
  },
  skip: {
    limit: (name: string, n: number): string => name + ": the limit of " + String(n) + " images is reached.",
    big: (name: string, mb: number): string => name + ": larger than " + String(mb) + " MB.",
    total: (name: string, mb: number): string => name + ": the images together would be over " + String(mb) + " MB.",
    notImage: (name: string): string => name + ": this is not an image file.",
    read: (name: string): string => name + ": your phone would not let the page read this file. Pick it again, or use Refresh page.",
    decode: (name: string): string => name + ": this browser cannot open this picture. HEIC photos often cannot be read.",
    pixels: (name: string): string => name + ": the picture is too large to handle (over 100 megapixels).",
  },
  sample: {
    page: (n: number): string => "Sample " + String(n),
  },

  limitsTitle: "What this tool can do, and its limits",
  limits: [
    "Every picture is redrawn and saved as a JPEG inside the PDF. Transparent areas of PNG, WebP or GIF files become white.",
    "A PDF made here holds pictures only. There is no text layer, so the text in a scan cannot be selected or searched.",
    "The PDF has no password and no extra information such as title or author is added. The camera details of a photo are not copied into it.",
    "Pictures of types your browser cannot open are skipped with a message. HEIC photos from some phones often fall in this group.",
    "Up to 100 images, 40 MB each and 300 MB together. Large batches can be slow, or run out of memory on older phones.",
    "A GIF becomes one still page, using its first frame.",
    "Nothing is uploaded. Your files stay on this phone. Page settings are remembered in this browser, the images are not.",
  ],
};
