// File path: lib/photo-collage-text.ts (verify exact path in your repo)
export const T = {
  photosTitle: "Your photos",
  loadExample: "Load example",
  addPhotos: "Add photos",
  takePhoto: "Take photo",
  photosHint: "Pick up to 12 photos. They fill the spaces in order: photo 1 first, then 2, and so on.",
  noPhotos: "No photos yet. Tap Add photos, or Load example to see how it works.",
  chipPhoto: (n: number) => "Photo " + n,
  chipUnused: (n: number) => "Photo " + n + " (not used)",
  resultTitle: "Your collage",
  previewLabel: (w: number, h: number) => "Collage preview, " + w + " by " + h + " pixels",
  tapHint: "Tap a space in the preview to pick that photo, then adjust it below.",
  headEmpty: "Add photos to start your collage.",
  headline: (total: number, used: number, w: number, h: number, fmt: string) => {
    const what =
      used < total
        ? used + " of " + total + " photos used"
        : total + (total === 1 ? " photo" : " photos");
    return what + ", " + w + " by " + h + " px, " + fmt;
  },
  unusedWarn: (n: number) =>
    n +
    (n === 1 ? " photo is" : " photos are") +
    " not used by this layout. Pick a layout with more spaces, or remove photos.",
  emptyWarn: (n: number) =>
    n +
    (n === 1 ? " space is" : " spaces are") +
    " still empty. Add more photos, or pick a layout with fewer spaces.",
  bestLayout: "Pick the best layout",
  download: "Download",
  share: "Share",
  adjustTitle: (n: number) => "Adjust photo " + n,
  inSpace: (n: number) => "This photo is in space " + n + ".",
  notInLayout: "This photo is not in the layout, so it is not in the picture.",
  emptySpace: (n: number) => "Space " + n + " has no photo yet. Tap Add photos to fill it.",
  zoom: "Zoom",
  moveX: "Move left or right",
  moveY: "Move up or down",
  moveHint: "At 100% zoom a photo can only slide where part of it is cut off. Zoom in to slide it both ways.",
  turn: "Turn 90 degrees",
  earlier: "Move earlier",
  later: "Move later",
  resetPhoto: "Reset this photo",
  removePhoto: "Remove photo",
  layoutTitle: "Layout",
  layoutHint: "The number on each icon is how many photos it holds.",
  layoutNames: {
    one: "One photo",
    "two-side": "Two side by side",
    "two-stack": "Two stacked",
    "three-row": "Three in a row",
    "three-column": "Three in a column",
    "three-left": "One big on the left, two small",
    "three-top": "One big on top, two small",
    "four-grid": "Four in a 2 by 2 grid",
    "four-top": "One big on top, three small",
    "four-left": "One big on the left, three small",
    "five-mix": "Five photos, two over three",
    "six-wide": "Six photos, 3 by 2",
    "six-tall": "Six photos, 2 by 3",
    "eight-grid": "Eight photos, 4 by 2",
    "nine-grid": "Nine photos, 3 by 3",
    "twelve-grid": "Twelve photos, 3 by 4",
  },
  styleTitle: "Shape and style",
  aspectLabel: "Shape of the picture",
  aspectNames: {
    square: "Square 1:1",
    portrait: "Portrait 4:5",
    story: "Tall 9:16",
    wide: "Wide 16:9",
    classic: "Photo 3:2",
    page: "Page A4",
  },
  sizeLabel: "Picture size",
  sizeStd: "Standard",
  sizeBig: "Big (double)",
  gapLabel: "Gap between photos",
  padLabel: "Border around the collage",
  radiusLabel: "Rounded corners",
  bgLabel: "Background colour",
  ownColour: "Your own colour",
  swatches: ["White", "Black", "Light grey", "Dark blue", "Cream", "Light green"],
  fmtLabel: "File type",
  fmtPng: "PNG (sharpest)",
  fmtJpg: "JPG (smaller file)",
  px: (n: number) => n + " px",
  pct: (n: number) => n + "%",
  num: (n: number) => String(n),
  savedAt: (t: string) => "Style settings saved in this browser at " + t + ". Photos are never saved.",
  savedNone: "Style settings are saved in this browser when you change something. Photos are never saved.",
  limitsTitle: "What this tool can do, and its limits",
  limits: [
    "It puts up to 12 photos into one picture, using ready-made layouts. You cannot draw your own spaces.",
    "It does not add text, stickers, filters or frames. It only places, zooms, turns and rounds your photos.",
    "Each photo is kept at up to 2000 pixels on its longer side while you work, to protect your phone's memory. The Big size can look slightly soft for a single photo.",
    "A photo is fitted to fill its space, so edges may be cut off. Zoom out is not possible; use a different shape or layout if too much is cut.",
    "Some formats, such as HEIC from certain phones, may not open in Android Chrome. If a photo cannot be read, save it as JPG first.",
    "Very large pictures need a lot of memory. If saving fails, choose the Standard size or use fewer photos.",
    "Nothing is uploaded and nothing is stamped on your picture. Your style choices are saved in this browser, your photos are not.",
  ],
  privacy: "Your photos stay on your device. Nothing is uploaded.",
  undo: "Undo",
  reset: "Reset",
  tapAgain: "Tap again to clear all",
  busy: "Working...",
  addNote: (added: number, full: number, big: number, bad: number) => {
    const parts: string[] = [];
    if (added > 0) parts.push(added + (added === 1 ? " photo added." : " photos added."));
    if (full > 0) {
      parts.push(
        full +
          (full === 1 ? " photo was left out" : " photos were left out") +
          ": the limit is 12.",
      );
    }
    if (big > 0) {
      parts.push(big + (big === 1 ? " file is over 40 MB and was skipped." : " files are over 40 MB and were skipped."));
    }
    if (bad > 0) {
      parts.push(bad + (bad === 1 ? " file could not be read as a picture." : " files could not be read as pictures."));
    }
    return parts.join(" ");
  },
  exampleName: (n: number) => "Example " + n,
  exampleLoaded: "Example loaded: 4 coloured photos in a 2 by 2 layout. Select a photo and try Zoom or Turn.",
  needPhoto: "Add at least one photo first.",
  saved: (name: string, w: number, h: number) =>
    "Saved " + name + " (" + w + " by " + h + " px). Look in your Downloads folder.",
  shared: "Shared.",
  shareNo: "Sharing is not available for this picture here. Use Download instead.",
  exportFail:
    "The picture could not be made. It may be too big for this phone's memory. Choose the Standard size or fewer photos, then try again.",
  renderFail: "The preview could not be drawn. Choose the Standard size and try again.",
  undone: "Undone.",
  nothingUndo: "Nothing to undo.",
  resetDone: "Cleared. Tap Undo to bring it back.",
  readFail: "A photo could not be read. Tap Refresh page, then pick it again.",
  refresh: "Refresh page",
};
