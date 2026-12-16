export const T = {
  toolName: "Image Grid Splitter",
  loadExample: "Load example",
  reset: "Reset",
  resetArmed: "Tap again to clear",
  cleared: "Cleared.",
  refresh: "Refresh page",
  privacyNote:
    "Everything happens in this browser. Your picture and tiles are never uploaded and never saved.",
  savedAt: (t: string) => "Settings saved in this browser at " + t + ". Pictures are never saved.",
  headlineNone: "Choose a picture to split",
  headlineReady: (n: number) => n + (n === 1 ? " tile" : " tiles") + " planned. Tap Split into tiles",
  headlineDone: (n: number) => n + (n === 1 ? " tile" : " tiles") + " ready to save",
  picture: {
    title: "Your picture",
    choose: "Choose a picture",
    hint: "JPG, PNG or WebP. The picture stays on your phone.",
    none: "No picture yet. Choose one, or tap Load example.",
    info: (name: string, w: number, h: number, size: string) => name + ": " + w + " x " + h + " px, " + size,
    opened: (w: number, h: number) => "Picture opened, " + w + " x " + h + " px.",
  },
  grid: {
    title: "Grid",
    quick: "Quick layouts (across x down)",
    presetLabel: (cols: number, rows: number) => cols + " x " + rows,
    across: "Across",
    down: "Down",
    moreAcross: "More across",
    fewerAcross: "Fewer across",
    moreDown: "More down",
    fewerDown: "Fewer down",
    limit: (max: number) => "Most tiles at once: " + max + ".",
    shape: "Tile shape",
    shapes: ["Keep my picture's shape", "Square 1:1", "Portrait 4:5", "Portrait 3:4"],
    shapeHint:
      "A fixed shape trims the picture a little so the tiles fit it. Keeping the picture's shape trims nothing.",
    cropX: "Move the crop left or right",
    cropY: "Move the crop up or down",
  },
  output: {
    title: "Output",
    size: "Tile size",
    sizes: ["Original pixels", "Width 1080 px", "Width 720 px"],
    format: "File type",
    formats: ["JPG (smaller files)", "PNG (sharper, bigger)"],
    order: "Numbering",
    orders: ["Posting order", "Reading order"],
    orderPosting:
      "Number 1 is the tile to post first. Instagram shows the newest post at the top left, so posting 1, 2, 3 and so on builds the grid the right way round.",
    orderReading: "Numbers run left to right, then top to bottom, like reading a page.",
  },
  preview: {
    title: "Preview of the cuts",
    alt: (rows: number, cols: number) =>
      "The picture with a grid of " + cols + " across and " + rows + " down drawn on it",
    summary: (n: number, tw: number, th: number, ow: number, oh: number) =>
      n +
      (n === 1 ? " tile" : " tiles") +
      ". Each tile is " +
      tw +
      " x " +
      th +
      " px in the picture and is saved at " +
      ow +
      " x " +
      oh +
      " px.",
    upscaled: "The saved tiles are bigger than the picture, so they are enlarged and may look soft.",
    reduced: "The saved tiles are smaller than in the picture because one side is capped at 4096 px.",
    tiny: "This picture is too small for that grid. Each tile would be under 8 px. Use fewer tiles or a bigger picture.",
  },
  split: "Split into tiles",
  working: (i: number, n: number) => "Making tile " + i + " of " + n + "...",
  zipping: "Making the ZIP...",
  results: {
    title: "Your tiles",
    ready: (n: number) => n + (n === 1 ? " tile ready." : " tiles ready."),
    saveTitle: "Save one tile",
    saveLabel: (n: number, row: number, col: number) =>
      "Save tile " + n + ", row " + row + ", column " + col,
    thumbAlt: (n: number, row: number, col: number) => "Tile " + n + ", row " + row + ", column " + col,
    zip: "Download all as ZIP",
    zipDone: (n: number) => "ZIP saved with " + n + (n === 1 ? " tile." : " tiles."),
    share: "Share tiles",
    shareNo: "This browser cannot share these files. Use Save or the ZIP instead.",
    shareFail: "Sharing did not work. Use Save or the ZIP instead.",
    note: "If a save seems to do nothing, look in your Downloads folder.",
  },
  errors: {
    read: "The browser could not read that file. Tap Refresh page, then choose the picture again.",
    notImage: "That file is not a picture. Choose a JPG, PNG or WebP file.",
    tooBigFile: (mb: number) => "That file is over " + mb + " MB. Choose a smaller picture.",
    tooManyPixels: (mp: number) => "That picture has more than " + mp + " million pixels. Choose a smaller one.",
    decode:
      "This picture could not be opened. Try a JPG, PNG or WebP. For a HEIC photo, open it in your gallery and save a copy as JPG first.",
    make: "The browser could not make the tiles. Try fewer tiles or a smaller tile size, or reload the page.",
    zip: "The ZIP could not be made. Save the tiles one by one instead.",
    preview: "The preview could not be drawn. Try a smaller picture.",
    example: "The example could not be made. Reload the page and try again.",
  },
  limitsTitle: "What this tool can do, and its limits",
  limits: [
    "Cuts one picture into up to 50 equal tiles (up to 10 across and 10 down), in your browser. Nothing is uploaded.",
    "Tiles are saved as JPG or PNG, one by one or in a single ZIP. Pictures up to 30 MB and 80 million pixels are accepted.",
    "A GIF is cut from its first frame only. Camera details such as location are not copied into the tiles.",
    "Instagram has changed how profile thumbnails are cropped over time. Check how your first post looks in the app before you post the rest.",
    "The tile shapes are common ratios, not guaranteed app sizes. Tiles are cut edge to edge with no gaps.",
    "Choosing a tile size bigger than the picture enlarges the tiles and they can look soft.",
    "Settings are remembered in this browser. The picture and the tiles are not, so save them before you close the page.",
  ],
};
